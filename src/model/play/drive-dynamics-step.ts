// One integration step of the driving dynamics (docs/PHYSICS_PLAN.md, Fase 4b): automatic gearbox, axle and wheel loads, traction, brakes,
// a progressive tire with a friction ellipse per wheel, anti-lock brakes, traction control and a bicycle yaw with the real inertia.
// Pure and deterministic; knows no family and no track.
// The state travels in the car frame (ahead, side, yaw rate): the caller turns it into world velocity at the OLD heading, so the `v·r` and `u·r`
// terms of the body-frame equations come from that change of frame and are not written here (adding them would count them twice).
import { AIR_DENSITY_KILOGRAMS_PER_CUBIC_METER, curveRevolutionsPerMinute, engineRevolutionsPerMinute, nextGearIndex, overallGearRatio, wheelTorqueNewtonMetersAt } from '../physics/dyno';
import { rotationalMassFactor } from '../physics/rotating-mass';
import { GRAVITY_METERS_PER_SECOND_SQUARED } from '../physics/suspension';
import {
  ANTILOCK_MINIMUM_BRAKE_SHARE,
  ANTILOCK_MINIMUM_REAR_BRAKE_SHARE,
  BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND,
  DEFAULT_BRAKE_FRONT_BIAS_RATIO,
  ENGINE_BRAKING_TORQUE_FRACTION,
  FULL_BRAKE_FRICTION_DEMAND_FRACTION,
  GEAR_DOWNSHIFT_FORCE_MARGIN_FRACTION,
  HANDBRAKE_REAR_CORNERING_STIFFNESS_FRACTION,
  HANDBRAKE_REAR_FORCE_FRACTION,
  LOW_SPEED_LATERAL_DAMPING_RATE_PER_SECOND,
  LOW_SPEED_YAW_RECOVERY_RATE_PER_SECOND,
  MINIMUM_SLIP_SPEED_METERS_PER_SECOND,
  REAR_LATERAL_GRIP_FACTOR,
  REVERSE_FORCE_FRACTION,
  REVERSE_MAXIMUM_SPEED_METERS_PER_SECOND,
  SLIDING_GRIP_UTILIZATION,
  STABILITY_CONTROL_FULL_SIDESLIP_RADIANS,
  STABILITY_CONTROL_LOOKAHEAD_SECONDS,
  STABILITY_CONTROL_MINIMUM_SPEED_METERS_PER_SECOND,
  STABILITY_CONTROL_RATE_PER_SECOND,
  STABILITY_CONTROL_START_SIDESLIP_RADIANS,
  TIRE_SHAPE_FACTOR,
  TIRE_SLIP_ANGLE_AT_PEAK_RADIANS,
  TRACTION_CONTROL_MINIMUM_DRIVE_SHARE,
  type DriveDynamics,
  type DynamicsControls,
  type DynamicsMotion,
  type DynamicsStepInput,
  type DynamicsStepResult,
} from './drive-dynamics';

/** Telemetry cap: a wheel with no load that is still asked for force would otherwise report an infinite use of grip. */
const MAXIMUM_REPORTED_GRIP_UTILIZATION = 4;
/** HUD telemetry only: a force held back by less than this is rounding, not an assist acting. */
const FORCE_TOLERANCE_NEWTONS = 1;

type PedalMode = 'drive' | 'coast' | 'service-brake' | 'reverse';
type AxlePair = readonly [front: number, rear: number];
type WheelPair = readonly [left: number, right: number];

const clamp = (value: number, minimum: number, maximum: number): number => Math.min(maximum, Math.max(minimum, value));

/** Share of the engine force each axle gets; the all-wheel layout follows the dynamic axle loads. */
const DRIVEN_AXLE_SHARE: Readonly<Record<DriveDynamics['drivenAxles'], (loads: AxlePair) => AxlePair>> = {
  front: () => [1, 0],
  rear: () => [0, 1],
  all: ([front, rear]) => [front / (front + rear), rear / (front + rear)],
};

function pedalModeOf(controls: DynamicsControls, aheadSpeedMetersPerSecond: number): PedalMode {
  if (controls.brake) return aheadSpeedMetersPerSecond > BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND ? 'service-brake' : 'reverse';
  // Same dead band as the brake: on a slope gravity leaves the car creeping backwards every step, and a strict `< 0`
  // would turn the throttle into a brake forever and pin the car at a standstill.
  if (controls.throttle) return aheadSpeedMetersPerSecond < -BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND ? 'service-brake' : 'drive';
  return 'coast';
}

const weightNewtonsOf = (dynamics: DriveDynamics): number => dynamics.massKilograms * GRAVITY_METERS_PER_SECOND_SQUARED;

/** Static split of the weight with the longitudinal transfer `ΔN = m·a·h/L` moving load to the rear while accelerating. */
function axleLoadsOf(dynamics: DriveDynamics, longitudinalAccelerationMetersPerSecondSquared: number): AxlePair {
  const weightNewtons = weightNewtonsOf(dynamics);
  const transferNewtons = (dynamics.massKilograms * longitudinalAccelerationMetersPerSecondSquared * dynamics.centerOfMassHeightMeters) / dynamics.wheelbaseMeters;
  const front = clamp(weightNewtons * dynamics.frontWeightFraction - transferNewtons, 0, weightNewtons);
  return [front, weightNewtons - front];
}

/** Load of the left and right wheel of one axle; cornering to the left (positive) moves load to the right wheel. */
function wheelLoadsOf(axleLoadNewtons: number, lateralTransferNewtons: number): WheelPair {
  const half = axleLoadNewtons / 2;
  const shifted = clamp(lateralTransferNewtons, -half, half);
  return [half - shifted, half + shifted];
}

const forceAtGearNewtons = (dynamics: DriveDynamics, gearIndex: number, speedMetersPerSecond: number): number =>
  wheelTorqueNewtonMetersAt(dynamics.drivetrain, gearIndex, curveRevolutionsPerMinute(dynamics.drivetrain, gearIndex, speedMetersPerSecond)) / dynamics.drivetrain.tireRadiusMeters;

/** Shifts up at the redline (as the dyno run does) and down only when the lower gear pulls clearly harder, so the box does not hunt. */
function selectGear(dynamics: DriveDynamics, gearIndex: number, speedMetersPerSecond: number): number {
  const lastGearIndex = dynamics.drivetrain.gearing.gearRatios.length - 1;
  let selected = nextGearIndex(dynamics.drivetrain, clamp(gearIndex, 0, lastGearIndex), speedMetersPerSecond);
  while (selected > 0 && forceAtGearNewtons(dynamics, selected - 1, speedMetersPerSecond) > GEAR_DOWNSHIFT_FORCE_MARGIN_FRACTION * forceAtGearNewtons(dynamics, selected, speedMetersPerSecond)) {
    selected -= 1;
  }
  return selected;
}

interface SlipAngles {
  readonly front: number;
  readonly rear: number;
}

/** Slip angles seen in the direction of travel, so reversing gives the mirrored (and correct) signs; zero in the kinematic turn. */
function slipAnglesOf(dynamics: DriveDynamics, motion: DynamicsMotion): SlipAngles {
  const direction = motion.aheadSpeedMetersPerSecond < 0 ? -1 : 1;
  const referenceSpeed = Math.max(Math.abs(motion.aheadSpeedMetersPerSecond), MINIMUM_SLIP_SPEED_METERS_PER_SECOND);
  const frontSideSpeed = motion.sideSpeedMetersPerSecond + dynamics.centerOfMassToFrontAxleMeters * motion.yawRateRadiansPerSecond;
  const rearSideSpeed = motion.sideSpeedMetersPerSecond - dynamics.centerOfMassToRearAxleMeters * motion.yawRateRadiansPerSecond;
  return {
    front: motion.steerAngleRadians - Math.atan((direction * frontSideSpeed) / referenceSpeed),
    rear: -Math.atan((direction * rearSideSpeed) / referenceSpeed),
  };
}

/** Below the minimum slip speed the slip angle means nothing: the lateral forces fade out and the kinematic model takes over. */
const kinematicBlendOf = (aheadSpeedMetersPerSecond: number): number => clamp(Math.abs(aheadSpeedMetersPerSecond) / MINIMUM_SLIP_SPEED_METERS_PER_SECOND, 0, 1);

/** Lateral magic formula without the curvature term, as a share of the peak force: rises, peaks at the peak slip angle, settles at `sin(C·π/2)`. */
function lateralShareOf(slipAngleRadians: number, peakSlipAngleRadians: number): number {
  const stiffness = Math.tan(Math.PI / (2 * TIRE_SHAPE_FACTOR)) / peakSlipAngleRadians;
  return Math.sin(TIRE_SHAPE_FACTOR * Math.atan(stiffness * slipAngleRadians));
}

/** How hard the slip angle works the tire: the force share up to the peak, then the slip angle over the peak one (above 1 the tire slides). */
function lateralUseOf(slipAngleRadians: number, peakSlipAngleRadians: number): number {
  const ratio = Math.abs(slipAngleRadians) / peakSlipAngleRadians;
  return ratio <= 1 ? Math.abs(lateralShareOf(slipAngleRadians, peakSlipAngleRadians)) : ratio;
}

interface AxleLateral {
  /** Signed share of the axle's lateral grip the slip angle asks for (positive to the left), after the low-speed blend. */
  readonly share: number;
  /** Unsigned demand for the telemetry: above 1 the tire is past its peak and slides. */
  readonly use: number;
}

/** What the slip angles ask of each axle; the handbrake locks the rear, which then needs a much larger slip angle to grip. */
function axleLateralsOf(dynamics: DriveDynamics, controls: DynamicsControls, motion: DynamicsMotion): readonly [front: AxleLateral, rear: AxleLateral] {
  const slip = slipAnglesOf(dynamics, motion);
  const blend = kinematicBlendOf(motion.aheadSpeedMetersPerSecond);
  const direction = motion.aheadSpeedMetersPerSecond < 0 ? -1 : 1;
  const rearPeakSlipAngleRadians = TIRE_SLIP_ANGLE_AT_PEAK_RADIANS / (controls.handbrake ? HANDBRAKE_REAR_CORNERING_STIFFNESS_FRACTION : 1);
  const lateralOf = (slipAngleRadians: number, peakSlipAngleRadians: number): AxleLateral => ({
    share: direction * blend * lateralShareOf(slipAngleRadians, peakSlipAngleRadians),
    use: blend * lateralUseOf(slipAngleRadians, peakSlipAngleRadians),
  });
  return [lateralOf(slip.front, TIRE_SLIP_ANGLE_AT_PEAK_RADIANS), lateralOf(slip.rear, rearPeakSlipAngleRadians)];
}

/** Share of an axle's longitudinal grip an assist leaves beside the lateral demand (friction ellipse), never below the assist's floor. */
const longitudinalReserveOf = (lateralShare: number, minimumShare: number): number => Math.max(minimumShare, Math.sqrt(Math.max(0, 1 - lateralShare * lateralShare)));

interface LongitudinalDemand {
  /** Force asked of each axle in the car's forward direction (positive pushes forward), before the friction ellipse. */
  readonly axleNewtons: AxlePair;
  readonly isDriveForceApplied: boolean;
  /** Service brake force on the front axle, which the stability control can move from one wheel to the other. */
  readonly frontBrakeNewtons: number;
  readonly frontDriveShare: number;
  readonly isAntilockActive: boolean;
  readonly isTractionControlActive: boolean;
}

interface DemandInput {
  readonly dynamics: DriveDynamics;
  readonly controls: DynamicsControls;
  readonly mode: PedalMode;
  readonly aheadSpeedMetersPerSecond: number;
  readonly gearIndex: number;
  readonly axleLoadsNewtons: AxlePair;
  /** Longitudinal grip of each axle on its surface, `μ · factor · N` (front, rear). */
  readonly axleGripNewtons: AxlePair;
  readonly laterals: readonly [front: AxleLateral, rear: AxleLateral];
}

/** Signed force of the powertrain at the driven axle(s): positive in drive, negative in reverse and when lifting off. */
function powertrainForceNewtons(input: DemandInput): number {
  const { dynamics, mode, gearIndex } = input;
  const speed = Math.abs(input.aheadSpeedMetersPerSecond);
  if (mode === 'drive') return forceAtGearNewtons(dynamics, gearIndex, speed);
  if (mode === 'reverse') {
    return input.aheadSpeedMetersPerSecond > -REVERSE_MAXIMUM_SPEED_METERS_PER_SECOND ? -REVERSE_FORCE_FRACTION * forceAtGearNewtons(dynamics, 0, speed) : 0;
  }
  if (mode === 'coast' && input.aheadSpeedMetersPerSecond > 0) return -ENGINE_BRAKING_TORQUE_FRACTION * forceAtGearNewtons(dynamics, gearIndex, speed);
  return 0;
}

/**
 * Brake force asked of each axle: the pedal demand split by the fixed bias, with what one axle cannot hold handed to the other, as a brake-force
 * distribution does. The capacities come from the anti-lock brakes, so a car braking in a turn keeps the grip it needs to turn.
 */
function brakeSplitNewtons(dynamics: DriveDynamics, capacitiesNewtons: AxlePair): AxlePair {
  const demandNewtons = FULL_BRAKE_FRICTION_DEMAND_FRACTION * dynamics.frictionCoefficient * weightNewtonsOf(dynamics);
  const [frontCapacityNewtons, rearCapacityNewtons] = capacitiesNewtons;
  const front = demandNewtons * DEFAULT_BRAKE_FRONT_BIAS_RATIO;
  const rear = demandNewtons - front;
  if (rear > rearCapacityNewtons) return [Math.min(frontCapacityNewtons, front + rear - rearCapacityNewtons), rearCapacityNewtons];
  if (front > frontCapacityNewtons) return [frontCapacityNewtons, Math.min(rearCapacityNewtons, rear + front - frontCapacityNewtons)];
  return [front, rear];
}

/** Traction control: the drive (or reverse) force of an axle never takes more than the grip its lateral demand leaves. */
const tractionCappedNewtons = (forceNewtons: number, capacityNewtons: number): number => Math.sign(forceNewtons) * Math.min(Math.abs(forceNewtons), capacityNewtons);

function longitudinalDemandOf(input: DemandInput): LongitudinalDemand {
  const { dynamics, controls, mode, axleLoadsNewtons, axleGripNewtons, laterals } = input;
  const travelDirection = input.aheadSpeedMetersPerSecond < 0 ? -1 : 1;
  // The engine spins the wheels, gearbox and flywheel up with the car, so only this share of its force reaches the road (Gillespie): a tire at
  // its limit then still accelerates the car by its mass alone, the extra torque spinning the wheels. In a held drift (ADR-28) the driven
  // wheels already spin at a steady overspeed, nothing speeds up with the car, and the whole force reaches the sliding tire.
  const rotatingMassFactor = controls.isDriftHeld ? 1 : rotationalMassFactor(overallGearRatio(dynamics.drivetrain.gearing, mode === 'reverse' ? 0 : input.gearIndex));
  const powertrainNewtons = powertrainForceNewtons(input) / rotatingMassFactor;
  const [frontShare, rearShare] = DRIVEN_AXLE_SHARE[dynamics.drivenAxles](axleLoadsNewtons);
  const capacityOf = (axle: 0 | 1, minimumShare: number): number => axleGripNewtons[axle] * longitudinalReserveOf(laterals[axle].share, minimumShare);
  const isPowered = mode === 'drive' || mode === 'reverse';
  // A held drift lets only the rear wheels spin (ADR-28): spun front wheels would only take the steering away.
  const isRearTractionCapped = isPowered && !controls.isDriftHeld;
  const frontDriveNewtons = isPowered ? tractionCappedNewtons(powertrainNewtons * frontShare, capacityOf(0, TRACTION_CONTROL_MINIMUM_DRIVE_SHARE)) : powertrainNewtons * frontShare;
  const rearDriveNewtons = isRearTractionCapped ? tractionCappedNewtons(powertrainNewtons * rearShare, capacityOf(1, TRACTION_CONTROL_MINIMUM_DRIVE_SHARE)) : powertrainNewtons * rearShare;
  const [frontBrakeNewtons, rearBrakeNewtons] =
    mode === 'service-brake' ? brakeSplitNewtons(dynamics, [capacityOf(0, ANTILOCK_MINIMUM_BRAKE_SHARE), capacityOf(1, ANTILOCK_MINIMUM_REAR_BRAKE_SHARE)]) : [0, 0];
  const handbrakeNewtons = controls.handbrake ? HANDBRAKE_REAR_FORCE_FRACTION * axleGripNewtons[1] : 0;
  const front = frontDriveNewtons - travelDirection * frontBrakeNewtons;
  const rear = rearDriveNewtons - travelDirection * rearBrakeNewtons - Math.sign(input.aheadSpeedMetersPerSecond) * handbrakeNewtons;
  const isAntilockActive = mode === 'service-brake' && frontBrakeNewtons + rearBrakeNewtons < FULL_BRAKE_FRICTION_DEMAND_FRACTION * dynamics.frictionCoefficient * weightNewtonsOf(dynamics) - FORCE_TOLERANCE_NEWTONS;
  const isTractionControlActive = isPowered && Math.abs(frontDriveNewtons) + Math.abs(rearDriveNewtons) < Math.abs(powertrainNewtons) - FORCE_TOLERANCE_NEWTONS;
  return { axleNewtons: [front, rear], isDriveForceApplied: isPowered && powertrainNewtons !== 0, frontBrakeNewtons, frontDriveShare: frontShare, isAntilockActive, isTractionControlActive };
}

interface AxleResult {
  /** Along the wheel plane, summed over the two wheels. */
  readonly longitudinalNewtons: number;
  readonly lateralNewtons: number;
  readonly gripUtilization: number;
  readonly wheelGripUtilizations: WheelPair;
}

interface AxleInput {
  readonly wheelLoadsNewtons: WheelPair;
  readonly longitudinalDemandNewtons: number;
  readonly lateral: AxleLateral;
  readonly frictionCoefficient: number;
  /** Lateral grip of this axle over its longitudinal grip: the semi-axis ratio of its friction ellipse. */
  readonly lateralGripFactor: number;
}

/**
 * Friction ellipse per wheel. The axle force is shared by wheel load, and a demand beyond the ellipse is scaled back in proportion, so neither
 * direction starves the other: a car on full throttle still turns, and one braking still steers.
 */
function axleForcesOf({ wheelLoadsNewtons, longitudinalDemandNewtons, lateral, frictionCoefficient, lateralGripFactor }: AxleInput): AxleResult {
  const axleLoadNewtons = wheelLoadsNewtons[0] + wheelLoadsNewtons[1];
  let longitudinalNewtons = 0;
  let lateralNewtons = 0;
  let gripUtilization = 0;
  const wheelGripUtilizations: number[] = [];
  for (const loadNewtons of wheelLoadsNewtons) {
    const limitNewtons = frictionCoefficient * loadNewtons;
    const longitudinalDemand = axleLoadNewtons > 0 ? (longitudinalDemandNewtons * loadNewtons) / axleLoadNewtons : longitudinalDemandNewtons / 2;
    if (limitNewtons <= 0) {
      if (longitudinalDemand !== 0 || lateral.use > 0) gripUtilization = MAXIMUM_REPORTED_GRIP_UTILIZATION;
      wheelGripUtilizations.push(gripUtilization);
      continue;
    }
    const longitudinalUse = longitudinalDemand / limitNewtons;
    const excess = Math.hypot(longitudinalUse, lateral.share);
    const scale = excess > 1 ? 1 / excess : 1;
    longitudinalNewtons += longitudinalDemand * scale;
    lateralNewtons += lateral.share * lateralGripFactor * limitNewtons * scale;
    const wheelUse = Math.min(Math.hypot(longitudinalUse, lateral.use), MAXIMUM_REPORTED_GRIP_UTILIZATION);
    wheelGripUtilizations.push(wheelUse);
    gripUtilization = Math.max(gripUtilization, wheelUse);
  }
  return { longitudinalNewtons, lateralNewtons, gripUtilization, wheelGripUtilizations: [wheelGripUtilizations[0] ?? 0, wheelGripUtilizations[1] ?? 0] };
}

/** Air drag on the whole car plus rolling resistance summed per axle, each with its surface multiplier. */
function resistanceNewtonsOf(
  dynamics: DriveDynamics,
  aheadSpeedMetersPerSecond: number,
  axleLoadsNewtons: AxlePair,
  rollingResistanceFactors: WheelPair,
): number {
  const rollingNewtons =
    (axleLoadsNewtons[0] * rollingResistanceFactors[0] + axleLoadsNewtons[1] * rollingResistanceFactors[1]) *
    dynamics.rollingResistanceCoefficient *
    Math.sign(aheadSpeedMetersPerSecond);
  return -(
    0.5 * AIR_DENSITY_KILOGRAMS_PER_CUBIC_METER * dynamics.dragAreaSquareMeters * aheadSpeedMetersPerSecond * Math.abs(aheadSpeedMetersPerSecond) +
    rollingNewtons
  );
}

function revolutionsForDisplay(dynamics: DriveDynamics, mode: PedalMode, gearIndex: number, speedMetersPerSecond: number): number {
  const { idleRevolutionsPerMinute, redlineRevolutionsPerMinute } = dynamics.drivetrain.engine;
  const isEngineLoaded = mode === 'drive' || mode === 'reverse';
  const revolutions = isEngineLoaded ? curveRevolutionsPerMinute(dynamics.drivetrain, gearIndex, speedMetersPerSecond) : engineRevolutionsPerMinute(dynamics.drivetrain, gearIndex, speedMetersPerSecond);
  return clamp(revolutions, idleRevolutionsPerMinute, redlineRevolutionsPerMinute);
}

interface AxleSet {
  readonly front: AxleResult;
  readonly rear: AxleResult;
}

interface AxleSetInput {
  readonly dynamics: DriveDynamics;
  readonly motion: DynamicsMotion;
  readonly demand: LongitudinalDemand;
  readonly laterals: readonly [front: AxleLateral, rear: AxleLateral];
  readonly axleLoadsNewtons: AxlePair;
  /** Friction share each axle keeps on its surface (front, rear). */
  readonly frictionFactors: WheelPair;
}

/** Forces of both axles: the lateral load transfer is split by the static weight of each axle. */
function axleSetOf({ dynamics, motion, demand, laterals, axleLoadsNewtons, frictionFactors }: AxleSetInput): AxleSet {
  const rollTransferNewtons = (dynamics.massKilograms * motion.previousLateralAccelerationMetersPerSecondSquared * dynamics.centerOfMassHeightMeters) / dynamics.averageTrackMeters;
  return {
    front: axleForcesOf({
      wheelLoadsNewtons: wheelLoadsOf(axleLoadsNewtons[0], rollTransferNewtons * dynamics.frontWeightFraction),
      longitudinalDemandNewtons: demand.axleNewtons[0],
      lateral: laterals[0],
      frictionCoefficient: dynamics.frictionCoefficient * frictionFactors[0],
      lateralGripFactor: 1,
    }),
    rear: axleForcesOf({
      wheelLoadsNewtons: wheelLoadsOf(axleLoadsNewtons[1], rollTransferNewtons * (1 - dynamics.frontWeightFraction)),
      longitudinalDemandNewtons: demand.axleNewtons[1],
      lateral: laterals[1],
      frictionCoefficient: dynamics.frictionCoefficient * frictionFactors[1],
      lateralGripFactor: REAR_LATERAL_GRIP_FACTOR,
    }),
  };
}

interface StabilityAction {
  readonly yawMomentNewtonMeters: number;
  /** Brake force of the braked wheel, against the travel. */
  readonly dragNewtons: number;
}

const NO_STABILITY_ACTION: StabilityAction = { yawMomentNewtonMeters: 0, dragNewtons: 0 };

/**
 * Stability control: once the body sideslip, judged a moment ahead at its present rate, passes its threshold and keeps growing, brake the outer
 * front wheel to cancel that growth (the sideslip rate is `a_y / u − r`). The cap is what that one wheel can brake. The handbrake and a held drift switch it off.
 * Under braking it first moves the brake force already on the front axle from the inner wheel to the outer one (ADR-24): that turns the car
 * without slowing it more, so only the moment beyond it adds drag and the car never decelerates past what the tires hold.
 */
function stabilityActionOf(dynamics: DriveDynamics, controls: DynamicsControls, motion: DynamicsMotion, front: { gripNewtons: number; brakeNewtons: number }, rearGripNewtons: number): StabilityAction {
  const ahead = motion.aheadSpeedMetersPerSecond;
  if (ahead < STABILITY_CONTROL_MINIMUM_SPEED_METERS_PER_SECOND) return NO_STABILITY_ACTION;
  if (controls.isDriftHeld) return driftYawGuardOf(dynamics, controls, motion, rearGripNewtons);
  if (controls.handbrake) return NO_STABILITY_ACTION;
  const sideslipRadians = Math.atan2(motion.sideSpeedMetersPerSecond, ahead);
  const sideslipRate = motion.previousLateralAccelerationMetersPerSecondSquared / ahead - motion.yawRateRadiansPerSecond;
  const predictedSideslipRadians = sideslipRadians + sideslipRate * STABILITY_CONTROL_LOOKAHEAD_SECONDS;
  if (Math.sign(sideslipRate) !== Math.sign(predictedSideslipRadians)) return NO_STABILITY_ACTION;
  // Sideslip on the side of the yaw is the geometry of a slow tight turn, not a spin: only the tail stepping out is corrected.
  if (Math.sign(predictedSideslipRadians) === Math.sign(motion.yawRateRadiansPerSecond)) return NO_STABILITY_ACTION;
  const weight = clamp(
    (Math.abs(predictedSideslipRadians) - STABILITY_CONTROL_START_SIDESLIP_RADIANS) / (STABILITY_CONTROL_FULL_SIDESLIP_RADIANS - STABILITY_CONTROL_START_SIDESLIP_RADIANS),
    0,
    1,
  );
  const leverMeters = dynamics.averageTrackMeters / 2;
  const maximumMomentNewtonMeters = (front.gripNewtons / 2) * leverMeters;
  const wantedMomentNewtonMeters = weight * dynamics.yawInertiaKilogramSquareMeters * STABILITY_CONTROL_RATE_PER_SECOND * sideslipRate;
  const yawMomentNewtonMeters = clamp(wantedMomentNewtonMeters, -maximumMomentNewtonMeters, maximumMomentNewtonMeters);
  return { yawMomentNewtonMeters, dragNewtons: Math.max(0, Math.abs(yawMomentNewtonMeters) / leverMeters - front.brakeNewtons) };
}

/**
 * In a held drift (ADR-28) the stability control lets the car slide, and only stops it rotating against the held key: when the rear grips again
 * at a large slip angle it swings the nose back past the path, the pendulum that threw the car to the other side. Braking the rear wheel on
 * the inside of the key's turn cancels that rotation, so the path curves to meet the nose instead. The cap is what that one wheel can brake.
 */
function driftYawGuardOf(dynamics: DriveDynamics, controls: DynamicsControls, motion: DynamicsMotion, rearGripNewtons: number): StabilityAction {
  const key = Number(controls.left) - Number(controls.right);
  if (key * motion.yawRateRadiansPerSecond >= 0) return NO_STABILITY_ACTION;
  const leverMeters = dynamics.averageTrackMeters / 2;
  const maximumMomentNewtonMeters = (rearGripNewtons / 2) * leverMeters;
  const wantedMomentNewtonMeters = -dynamics.yawInertiaKilogramSquareMeters * STABILITY_CONTROL_RATE_PER_SECOND * motion.yawRateRadiansPerSecond;
  const yawMomentNewtonMeters = clamp(wantedMomentNewtonMeters, -maximumMomentNewtonMeters, maximumMomentNewtonMeters);
  return { yawMomentNewtonMeters, dragNewtons: Math.abs(yawMomentNewtonMeters) / leverMeters };
}

interface BodyForces {
  readonly forwardNewtons: number;
  readonly leftNewtons: number;
  readonly yawMomentNewtonMeters: number;
}

interface BodyForcesInput {
  readonly dynamics: DriveDynamics;
  readonly axles: AxleSet;
  readonly motion: DynamicsMotion;
  readonly axleLoadsNewtons: AxlePair;
  readonly rollingResistanceFactors: WheelPair;
  readonly stability: StabilityAction;
}

/** The front wheel plane is turned by the steering, so its forces reach the body rotated by that angle. */
function bodyForcesOf({ dynamics, axles, motion, axleLoadsNewtons, rollingResistanceFactors, stability }: BodyForcesInput): BodyForces {
  const steerCosine = Math.cos(motion.steerAngleRadians);
  const steerSine = Math.sin(motion.steerAngleRadians);
  const frontForwardNewtons = axles.front.longitudinalNewtons * steerCosine - axles.front.lateralNewtons * steerSine;
  const frontLeftNewtons = axles.front.longitudinalNewtons * steerSine + axles.front.lateralNewtons * steerCosine;
  return {
    forwardNewtons:
      frontForwardNewtons +
      axles.rear.longitudinalNewtons -
      stability.dragNewtons +
      resistanceNewtonsOf(dynamics, motion.aheadSpeedMetersPerSecond, axleLoadsNewtons, rollingResistanceFactors),
    leftNewtons: frontLeftNewtons + axles.rear.lateralNewtons,
    yawMomentNewtonMeters:
      dynamics.centerOfMassToFrontAxleMeters * frontLeftNewtons - dynamics.centerOfMassToRearAxleMeters * axles.rear.lateralNewtons + stability.yawMomentNewtonMeters,
  };
}

interface IntegrationInput {
  readonly dynamics: DriveDynamics;
  readonly motion: DynamicsMotion;
  readonly forces: BodyForces;
  readonly isDriveForceApplied: boolean;
  readonly dtSeconds: number;
}

interface IntegratedMotion {
  readonly aheadSpeedMetersPerSecond: number;
  readonly sideSpeedMetersPerSecond: number;
  readonly yawRateRadiansPerSecond: number;
  readonly longitudinalAccelerationMetersPerSecondSquared: number;
  readonly lateralAccelerationMetersPerSecondSquared: number;
}

/** Semi-implicit Euler in the car frame, with the low-speed mix that hands the car over to the kinematic model. */
function integrateMotion({ dynamics, motion, forces, isDriveForceApplied, dtSeconds }: IntegrationInput): IntegratedMotion {
  const ahead = motion.aheadSpeedMetersPerSecond;
  const longitudinalAcceleration = forces.forwardNewtons / dynamics.massKilograms;
  const lateralAcceleration = forces.leftNewtons / dynamics.massKilograms;
  // Resistances and brakes stop the car; they never push it backwards.
  const integratedAhead = ahead + longitudinalAcceleration * dtSeconds;
  const nextAhead = !isDriveForceApplied && ahead !== 0 && Math.sign(integratedAhead) !== Math.sign(ahead) ? 0 : integratedAhead;
  const lowSpeedWeight = 1 - kinematicBlendOf(ahead);
  const nextSide = (motion.sideSpeedMetersPerSecond + lateralAcceleration * dtSeconds) * Math.exp(-LOW_SPEED_LATERAL_DAMPING_RATE_PER_SECOND * lowSpeedWeight * dtSeconds);
  const dynamicYaw = motion.yawRateRadiansPerSecond + (forces.yawMomentNewtonMeters / dynamics.yawInertiaKilogramSquareMeters) * dtSeconds;
  const kinematicYaw = (ahead * Math.tan(motion.steerAngleRadians)) / dynamics.wheelbaseMeters;
  return {
    aheadSpeedMetersPerSecond: nextAhead,
    sideSpeedMetersPerSecond: nextSide,
    yawRateRadiansPerSecond: dynamicYaw + (kinematicYaw - dynamicYaw) * Math.min(1, LOW_SPEED_YAW_RECOVERY_RATE_PER_SECOND * lowSpeedWeight * dtSeconds),
    longitudinalAccelerationMetersPerSecondSquared: longitudinalAcceleration,
    lateralAccelerationMetersPerSecondSquared: lateralAcceleration,
  };
}

export function stepDriveDynamics({ dynamics, controls, motion, dtSeconds, surface }: DynamicsStepInput): DynamicsStepResult {
  const ahead = motion.aheadSpeedMetersPerSecond;
  const speed = Math.abs(ahead);
  const mode = pedalModeOf(controls, ahead);
  const gearIndex = selectGear(dynamics, motion.gearIndex, speed);
  const axleLoadsNewtons = axleLoadsOf(dynamics, motion.previousLongitudinalAccelerationMetersPerSecondSquared);
  const frictionFactors: WheelPair = surface?.frictionFactors ?? [1, 1];
  const rollingResistanceFactors: WheelPair = surface?.rollingResistanceFactors ?? [1, 1];
  const axleGripNewtons: AxlePair = [dynamics.frictionCoefficient * frictionFactors[0] * axleLoadsNewtons[0], dynamics.frictionCoefficient * frictionFactors[1] * axleLoadsNewtons[1]];
  const laterals = axleLateralsOf(dynamics, controls, motion);
  const demand = longitudinalDemandOf({ dynamics, controls, mode, aheadSpeedMetersPerSecond: ahead, gearIndex, axleLoadsNewtons, axleGripNewtons, laterals });
  const axles = axleSetOf({ dynamics, motion, demand, laterals, axleLoadsNewtons, frictionFactors });
  const stability = stabilityActionOf(dynamics, controls, motion, { gripNewtons: axleGripNewtons[0], brakeNewtons: demand.frontBrakeNewtons }, axleGripNewtons[1]);
  const next = integrateMotion({
    dynamics,
    motion,
    forces: bodyForcesOf({ dynamics, axles, motion, axleLoadsNewtons, rollingResistanceFactors, stability }),
    isDriveForceApplied: demand.isDriveForceApplied,
    dtSeconds,
  });
  const gripUtilization = Math.max(axles.front.gripUtilization, axles.rear.gripUtilization);
  return {
    ...next,
    gearIndex,
    engineRevolutionsPerMinute: revolutionsForDisplay(dynamics, mode, gearIndex, speed),
    gripUtilization,
    slipping: gripUtilization > SLIDING_GRIP_UTILIZATION || (controls.handbrake && speed > MINIMUM_SLIP_SPEED_METERS_PER_SECOND),
    telemetry: {
      wheelGripUtilizations: [...axles.front.wheelGripUtilizations, ...axles.rear.wheelGripUtilizations],
      frontDriveShare: demand.frontDriveShare,
      isAntilockActive: demand.isAntilockActive,
      isTractionControlActive: demand.isTractionControlActive,
      isStabilityControlActive: stability.yawMomentNewtonMeters !== 0,
    },
  };
}
