// One integration step of the driving dynamics (docs/PHYSICS_PLAN.md, Fase 4b): automatic gearbox, axle and wheel loads, traction, brakes,
// a friction circle per wheel and a bicycle yaw with the real inertia. Pure and deterministic; knows no family and no track.
// The state travels in the car frame (ahead, side, yaw rate): the caller turns it into world velocity at the OLD heading, so the `v·r` and `u·r`
// terms of the body-frame equations come from that change of frame and are not written here (adding them would count them twice).
import { AIR_DENSITY_KILOGRAMS_PER_CUBIC_METER, curveRevolutionsPerMinute, engineRevolutionsPerMinute, nextGearIndex, overallGearRatio, wheelTorqueNewtonMetersAt } from '../physics/dyno';
import { rotationalMassFactor } from '../physics/rotating-mass';
import { GRAVITY_METERS_PER_SECOND_SQUARED } from '../physics/suspension';
import {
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
  REVERSE_FORCE_FRACTION,
  REVERSE_MAXIMUM_SPEED_METERS_PER_SECOND,
  type DriveDynamics,
  type DynamicsControls,
  type DynamicsMotion,
  type DynamicsStepInput,
  type DynamicsStepResult,
} from './drive-dynamics';

/** Telemetry cap: a wheel with no load that is still asked for force would otherwise report an infinite use of grip. */
const MAXIMUM_REPORTED_GRIP_UTILIZATION = 4;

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
  if (controls.throttle) return aheadSpeedMetersPerSecond < 0 ? 'service-brake' : 'drive';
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

interface LongitudinalDemand {
  /** Force asked of each axle in the car's forward direction (positive pushes forward), before the friction circle. */
  readonly axleNewtons: AxlePair;
  readonly isDriveForceApplied: boolean;
}

interface DemandInput {
  readonly dynamics: DriveDynamics;
  readonly controls: DynamicsControls;
  readonly mode: PedalMode;
  readonly aheadSpeedMetersPerSecond: number;
  readonly gearIndex: number;
  readonly axleLoadsNewtons: AxlePair;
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
 * Brake force asked of each axle: the pedal demand split by the fixed bias, with what one axle cannot hold (`μ · load`) handed to the other,
 * as a brake-force distribution does. shortcut: sem ABS nem pedal analógico (a tecla é tudo ou nada); trocar quando houver freio proporcional.
 */
function brakeSplitNewtons(dynamics: DriveDynamics, axleLoadsNewtons: AxlePair): AxlePair {
  const demandNewtons = FULL_BRAKE_FRICTION_DEMAND_FRACTION * dynamics.frictionCoefficient * weightNewtonsOf(dynamics);
  const frontCapacityNewtons = dynamics.frictionCoefficient * axleLoadsNewtons[0];
  const rearCapacityNewtons = dynamics.frictionCoefficient * axleLoadsNewtons[1];
  const front = demandNewtons * DEFAULT_BRAKE_FRONT_BIAS_RATIO;
  const rear = demandNewtons - front;
  if (rear > rearCapacityNewtons) return [front + rear - rearCapacityNewtons, rearCapacityNewtons];
  if (front > frontCapacityNewtons) return [frontCapacityNewtons, rear + front - frontCapacityNewtons];
  return [front, rear];
}

function longitudinalDemandOf(input: DemandInput): LongitudinalDemand {
  const { dynamics, controls, mode, axleLoadsNewtons } = input;
  const travelDirection = input.aheadSpeedMetersPerSecond < 0 ? -1 : 1;
  const powertrainNewtons = powertrainForceNewtons(input);
  const [frontShare, rearShare] = DRIVEN_AXLE_SHARE[dynamics.drivenAxles](axleLoadsNewtons);
  const [frontBrakeNewtons, rearBrakeNewtons] = mode === 'service-brake' ? brakeSplitNewtons(dynamics, axleLoadsNewtons) : [0, 0];
  const handbrakeNewtons = controls.handbrake ? HANDBRAKE_REAR_FORCE_FRACTION * dynamics.frictionCoefficient * axleLoadsNewtons[1] : 0;
  const front = powertrainNewtons * frontShare - travelDirection * frontBrakeNewtons;
  const rear = powertrainNewtons * rearShare - travelDirection * rearBrakeNewtons - Math.sign(input.aheadSpeedMetersPerSecond) * handbrakeNewtons;
  return { axleNewtons: [front, rear], isDriveForceApplied: (mode === 'drive' || mode === 'reverse') && powertrainNewtons !== 0 };
}

interface AxleResult {
  /** Along the wheel plane, summed over the two wheels. */
  readonly longitudinalNewtons: number;
  readonly lateralNewtons: number;
  readonly gripUtilization: number;
}

interface AxleInput {
  readonly wheelLoadsNewtons: WheelPair;
  readonly longitudinalDemandNewtons: number;
  /** Linear lateral force of the whole axle (stiffness × slip angle), before the friction circle. */
  readonly lateralDemandNewtons: number;
  readonly frictionCoefficient: number;
}

/** Friction circle per wheel: the longitudinal force gets the grip first, the lateral force keeps what is left. */
function axleForcesOf(input: AxleInput): AxleResult {
  let longitudinalNewtons = 0;
  let lateralNewtons = 0;
  let gripUtilization = 0;
  for (const loadNewtons of input.wheelLoadsNewtons) {
    const limitNewtons = input.frictionCoefficient * loadNewtons;
    const longitudinalDemand = input.longitudinalDemandNewtons / 2;
    const lateralDemand = input.lateralDemandNewtons / 2;
    const longitudinal = clamp(longitudinalDemand, -limitNewtons, limitNewtons);
    const lateralLimit = Math.sqrt(Math.max(0, limitNewtons * limitNewtons - longitudinal * longitudinal));
    longitudinalNewtons += longitudinal;
    lateralNewtons += clamp(lateralDemand, -lateralLimit, lateralLimit);
    const demandNewtons = Math.hypot(longitudinalDemand, lateralDemand);
    const wheelUtilization = limitNewtons > 0 ? demandNewtons / limitNewtons : demandNewtons > 0 ? MAXIMUM_REPORTED_GRIP_UTILIZATION : 0;
    gripUtilization = Math.max(gripUtilization, Math.min(wheelUtilization, MAXIMUM_REPORTED_GRIP_UTILIZATION));
  }
  return { longitudinalNewtons, lateralNewtons, gripUtilization };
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
  readonly controls: DynamicsControls;
  readonly motion: DynamicsMotion;
  readonly demand: LongitudinalDemand;
  readonly axleLoadsNewtons: AxlePair;
  /** Friction share each axle keeps on its surface (front, rear). */
  readonly frictionFactors: WheelPair;
}

/** Forces of both axles: the lateral load transfer is split by the static weight of each axle and the handbrake softens the rear tires. */
function axleSetOf({ dynamics, controls, motion, demand, axleLoadsNewtons, frictionFactors }: AxleSetInput): AxleSet {
  const rollTransferNewtons = (dynamics.massKilograms * motion.previousLateralAccelerationMetersPerSecondSquared * dynamics.centerOfMassHeightMeters) / dynamics.averageTrackMeters;
  const slip = slipAnglesOf(dynamics, motion);
  const cornering = (motion.aheadSpeedMetersPerSecond < 0 ? -1 : 1) * kinematicBlendOf(motion.aheadSpeedMetersPerSecond);
  const rearStiffnessScale = controls.handbrake ? HANDBRAKE_REAR_CORNERING_STIFFNESS_FRACTION : 1;
  return {
    front: axleForcesOf({
      wheelLoadsNewtons: wheelLoadsOf(axleLoadsNewtons[0], rollTransferNewtons * dynamics.frontWeightFraction),
      longitudinalDemandNewtons: demand.axleNewtons[0],
      lateralDemandNewtons: cornering * dynamics.frontCorneringStiffnessNewtonsPerRadian * slip.front,
      frictionCoefficient: dynamics.frictionCoefficient * frictionFactors[0],
    }),
    rear: axleForcesOf({
      wheelLoadsNewtons: wheelLoadsOf(axleLoadsNewtons[1], rollTransferNewtons * (1 - dynamics.frontWeightFraction)),
      longitudinalDemandNewtons: demand.axleNewtons[1],
      lateralDemandNewtons: cornering * rearStiffnessScale * dynamics.rearCorneringStiffnessNewtonsPerRadian * slip.rear,
      frictionCoefficient: dynamics.frictionCoefficient * frictionFactors[1],
    }),
  };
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
}

/** The front wheel plane is turned by the steering, so its forces reach the body rotated by that angle. */
function bodyForcesOf({ dynamics, axles, motion, axleLoadsNewtons, rollingResistanceFactors }: BodyForcesInput): BodyForces {
  const steerCosine = Math.cos(motion.steerAngleRadians);
  const steerSine = Math.sin(motion.steerAngleRadians);
  const frontForwardNewtons = axles.front.longitudinalNewtons * steerCosine - axles.front.lateralNewtons * steerSine;
  const frontLeftNewtons = axles.front.longitudinalNewtons * steerSine + axles.front.lateralNewtons * steerCosine;
  return {
    forwardNewtons:
      frontForwardNewtons +
      axles.rear.longitudinalNewtons +
      resistanceNewtonsOf(dynamics, motion.aheadSpeedMetersPerSecond, axleLoadsNewtons, rollingResistanceFactors),
    leftNewtons: frontLeftNewtons + axles.rear.lateralNewtons,
    yawMomentNewtonMeters: dynamics.centerOfMassToFrontAxleMeters * frontLeftNewtons - dynamics.centerOfMassToRearAxleMeters * axles.rear.lateralNewtons,
  };
}

interface IntegrationInput {
  readonly dynamics: DriveDynamics;
  readonly motion: DynamicsMotion;
  readonly forces: BodyForces;
  readonly equivalentMassKilograms: number;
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
function integrateMotion({ dynamics, motion, forces, equivalentMassKilograms, isDriveForceApplied, dtSeconds }: IntegrationInput): IntegratedMotion {
  const ahead = motion.aheadSpeedMetersPerSecond;
  const longitudinalAcceleration = forces.forwardNewtons / equivalentMassKilograms;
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

/** Only a connected engine drags its spinning parts along: braking decouples it, so the car weighs just its mass. */
function equivalentMassOf(dynamics: DriveDynamics, mode: PedalMode, gearIndex: number): number {
  if (mode === 'service-brake') return dynamics.massKilograms;
  return dynamics.massKilograms * rotationalMassFactor(overallGearRatio(dynamics.drivetrain.gearing, mode === 'reverse' ? 0 : gearIndex));
}

export function stepDriveDynamics({ dynamics, controls, motion, dtSeconds, surface }: DynamicsStepInput): DynamicsStepResult {
  const ahead = motion.aheadSpeedMetersPerSecond;
  const speed = Math.abs(ahead);
  const mode = pedalModeOf(controls, ahead);
  const gearIndex = selectGear(dynamics, motion.gearIndex, speed);
  const axleLoadsNewtons = axleLoadsOf(dynamics, motion.previousLongitudinalAccelerationMetersPerSecondSquared);
  const demand = longitudinalDemandOf({ dynamics, controls, mode, aheadSpeedMetersPerSecond: ahead, gearIndex, axleLoadsNewtons });
  const frictionFactors: WheelPair = surface?.frictionFactors ?? [1, 1];
  const rollingResistanceFactors: WheelPair = surface?.rollingResistanceFactors ?? [1, 1];
  const axles = axleSetOf({ dynamics, controls, motion, demand, axleLoadsNewtons, frictionFactors });
  const next = integrateMotion({
    dynamics,
    motion,
    forces: bodyForcesOf({ dynamics, axles, motion, axleLoadsNewtons, rollingResistanceFactors }),
    equivalentMassKilograms: equivalentMassOf(dynamics, mode, gearIndex),
    isDriveForceApplied: demand.isDriveForceApplied,
    dtSeconds,
  });
  const gripUtilization = Math.max(axles.front.gripUtilization, axles.rear.gripUtilization);
  return {
    ...next,
    gearIndex,
    engineRevolutionsPerMinute: revolutionsForDisplay(dynamics, mode, gearIndex, speed),
    gripUtilization,
    slipping: gripUtilization > 1 || (controls.handbrake && speed > MINIMUM_SLIP_SPEED_METERS_PER_SECOND),
  };
}
