// Numbers of one car for the driving dynamics (docs/PHYSICS_PLAN.md, Fase 4b), read from `metadata.physics`, and the constants of the model.
// Pure data, validation and the contract types of one step: the step itself lives in `drive-dynamics-step.ts`. Knows no family and imports nothing from `drive-physics.ts`.
import type { VehiclePhysicsSummary } from '../assets/contract';
import type { DrivetrainView } from '../physics/dyno';

const DEGREES_PER_HALF_TURN = 180;
const WATTS_PER_KILOWATT = 1000;
const MAXIMUM_FRICTION_COEFFICIENT = 2;

// Provenance of the constants below (the physics of the car itself comes from the summary and keeps the provenance it recorded).

/** `dossie`: slip angle of the lateral force peak of a passenger tire, the low end of the 9–11° measured band (Stanford/Pacejka, TU/e; gap 12 of docs/research/fisica-veicular.md). */
export const TIRE_SLIP_ANGLE_AT_PEAK_RADIANS = (9 * Math.PI) / DEGREES_PER_HALF_TURN;
/**
 * `dossie`: shape factor `C` of the lateral magic formula (Pacejka, typical 1.3 for the lateral force). Without the curvature term the force rises,
 * peaks at the peak slip angle and settles at `sin(C·π/2)` ≈ 0.89 of the peak once the tire slides: a slide keeps most of the grip, so it can be caught.
 */
export const TIRE_SHAPE_FACTOR = 1.3;
/**
 * `design-range`, no source: lateral grip of the rear axle over the front one. It stands for the front-heavy roll stiffness and the tire load
 * sensitivity of a road car, which make the front axle saturate first: the car pushes wide at the limit instead of spinning.
 */
export const REAR_LATERAL_GRIP_FACTOR = 1.08;
/** `design-range`, no source: the anti-lock brakes keep this share of the brake force even when the tire is at its lateral limit, so the car still slows. */
export const ANTILOCK_MINIMUM_BRAKE_SHARE = 0.3;
/**
 * `design-range`, no source (ADR-24): the rear axle keeps only this share, as the brake-force distribution of a road car does. A rear tire saturated
 * sideways under trail braking then gets its grip back instead of holding the car in a slide; the front axle takes the brake force it leaves.
 */
export const ANTILOCK_MINIMUM_REAR_BRAKE_SHARE = 0.1;
/** `design-range`, no source: the traction control keeps this share of the drive force at the lateral limit, so the car still pulls out of a corner. */
export const TRACTION_CONTROL_MINIMUM_DRIVE_SHARE = 0.2;
/** `design-range`, no source: body sideslip (rad) at which the stability control starts to brake a growing slide, and the one at which it acts in full. */
export const STABILITY_CONTROL_START_SIDESLIP_RADIANS = (8 * Math.PI) / DEGREES_PER_HALF_TURN;
export const STABILITY_CONTROL_FULL_SIDESLIP_RADIANS = (14 * Math.PI) / DEGREES_PER_HALF_TURN;
/** `design-range`, no source: the stability control judges the sideslip this many seconds ahead at its present rate, so it brakes a fast slide before it is large. */
export const STABILITY_CONTROL_LOOKAHEAD_SECONDS = 0.3;
/** `design-range`, no source: how fast (1/s) the stability control cancels the growth of the sideslip, before the cap of one braked front wheel. */
export const STABILITY_CONTROL_RATE_PER_SECOND = 8;
/** Below this forward speed (m/s) the stability control stays off: the sideslip of a crawling car means nothing. */
export const STABILITY_CONTROL_MINIMUM_SPEED_METERS_PER_SECOND = 5;
/** `design-range`: floor of the slip-angle denominator; below it the model mixes into the kinematic one (no division by speed). */
export const MINIMUM_SLIP_SPEED_METERS_PER_SECOND = 1;
/** `design-range`, no source: how fast the yaw rate relaxes to the kinematic one at a crawl. */
export const LOW_SPEED_YAW_RECOVERY_RATE_PER_SECOND = 10;
/** `derived`: the `GRIP` of the arcade model, kept for the sideways speed of a car that barely moves. */
export const LOW_SPEED_LATERAL_DAMPING_RATE_PER_SECOND = 9;
/** `design-range`: the pedal asks for the whole friction limit; each axle then caps it at `μ · N`. */
export const FULL_BRAKE_FRICTION_DEMAND_FRACTION = 0.95;
/** `design-range`: share of the pedal demand sent to the front axle (64–70 % in the secondary references). `VehiclePhysicsSummary` v1 has no `brake`. */
export const DEFAULT_BRAKE_FRONT_BIAS_RATIO = 0.65;
/** `design-range`, no source: rear-axle share of `μ · N_rear` the handbrake asks for. */
export const HANDBRAKE_REAR_FORCE_FRACTION = 0.85;

/**
 * Grip use past which the car counts as sliding (`design-range`): the assisted steering parks the front tire at its
 * peak (use 1), so a clean turn at the limit reads 1 to 1.05; only a tire 10 % past its peak slip angle is a slide.
 */
export const SLIDING_GRIP_UTILIZATION = 1.1;
/** `derived`: `HANDBRAKE_GRIP / GRIP` of the arcade model (1.6 / 9). A locked rear axle keeps this share of its cornering stiffness. */
export const HANDBRAKE_REAR_CORNERING_STIFFNESS_FRACTION = 1.6 / 9;
/** `design-range`, no source (gap in docs/research/fisica-veicular.md): lift-off drag as a share of the engine torque at the same speed. */
export const ENGINE_BRAKING_TORQUE_FRACTION = 0.15;
/** `design-range`: a lower gear is chosen only when it pulls this much harder than the current one (avoids hunting). */
export const GEAR_DOWNSHIFT_FORCE_MARGIN_FRACTION = 1.05;
/** `derived`: `REVERSE / ENGINE` of the arcade model (3 / 7): reverse pulls with this share of the first-gear force. */
export const REVERSE_FORCE_FRACTION = 3 / 7;
/** `derived`: the `REVERSE_TOP` of the arcade model. */
export const REVERSE_MAXIMUM_SPEED_METERS_PER_SECOND = 6;
/** The brake pedal brakes above this forward speed and reverses below it (the arcade rule). */
export const BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND = 0.3;
/**
 * `design-range`: drag area of a car whose summary has no `aero` (the estimator refuses it); the same middle of the 0.62–0.72 m² band the dyno uses.
 * shortcut: valor repetido porque `model/play` não importa a família, trocar quando o resumo trouxer sempre a área de arrasto.
 */
export const FALLBACK_DRAG_AREA_SQUARE_METERS = 0.67;

export interface DriveDynamics {
  readonly massKilograms: number;
  readonly centerOfMassHeightMeters: number;
  readonly wheelbaseMeters: number;
  readonly frontWeightFraction: number;
  readonly centerOfMassToFrontAxleMeters: number;
  readonly centerOfMassToRearAxleMeters: number;
  readonly yawInertiaKilogramSquareMeters: number;
  /** Mean of the front and rear track: the lateral load transfer is `m · a · h / track`, split by the static axle loads. */
  readonly averageTrackMeters: number;
  readonly frictionCoefficient: number;
  readonly rollingResistanceCoefficient: number;
  readonly dragAreaSquareMeters: number;
  readonly drivenAxles: VehiclePhysicsSummary['drivenAxles'];
  /** Engine, gearbox and the tire of the driven axle, in the shape `dyno.ts` helpers read. */
  readonly drivetrain: DrivetrainView;
}

const isPositive = (value: number): boolean => Number.isFinite(value) && value > 0;

function isValidTorqueCurve(curve: VehiclePhysicsSummary['engine']['torqueCurve']): boolean {
  if (curve.length === 0) return false;
  return curve.every((point, index) => {
    const previous = curve[index - 1];
    const isSorted = previous === undefined || point.revolutionsPerMinute >= previous.revolutionsPerMinute;
    return isSorted && Number.isFinite(point.revolutionsPerMinute) && point.revolutionsPerMinute >= 0 && Number.isFinite(point.torqueNewtonMeters) && point.torqueNewtonMeters >= 0;
  });
}

function isValidSummary(physics: VehiclePhysicsSummary, centerOfMassHeightMeters: number, dragAreaSquareMeters: number): boolean {
  const { engine, gearing, tire } = physics;
  const numbersThatMustBePositive = [
    physics.massKilograms,
    physics.wheelbaseMeters,
    physics.frontTrackMeters,
    physics.rearTrackMeters,
    physics.yawInertiaKilogramSquareMeters,
    tire.frictionCoefficient,
    tire.frontRadiusMeters,
    tire.rearRadiusMeters,
    engine.redlineRevolutionsPerMinute,
    gearing.finalDriveRatio,
    gearing.efficiency,
    ...gearing.gearRatios,
  ];
  return (
    numbersThatMustBePositive.every(isPositive) &&
    gearing.gearRatios.length > 0 &&
    gearing.efficiency <= 1 &&
    tire.frictionCoefficient <= MAXIMUM_FRICTION_COEFFICIENT &&
    Number.isFinite(tire.rollingResistanceCoefficient) &&
    tire.rollingResistanceCoefficient >= 0 &&
    physics.frontWeightFraction > 0 &&
    physics.frontWeightFraction < 1 &&
    Number.isFinite(centerOfMassHeightMeters) &&
    centerOfMassHeightMeters >= 0 &&
    Number.isFinite(dragAreaSquareMeters) &&
    dragAreaSquareMeters >= 0 &&
    Number.isFinite(engine.idleRevolutionsPerMinute) &&
    engine.idleRevolutionsPerMinute >= 0 &&
    (engine.constantPowerKilowatts === null || isPositive(engine.constantPowerKilowatts)) &&
    isValidTorqueCurve(engine.torqueCurve)
  );
}

/**
 * The dynamics of a car from its `metadata.physics`, or `null` when any number is unusable (the car then drives with the arcade model:
 * the viewport has no error channel, and the summary comes from our own generator, so this is a cheap second line of defense).
 * `groundLevelMeters` is the ground in the frame of `centerOfMassMeters` (0 unless `base.pivotMode` moves the origin).
 */
export function driveDynamicsFromPhysicsSummary(physics: VehiclePhysicsSummary, groundLevelMeters = 0): DriveDynamics | null {
  const centerOfMassHeightMeters = physics.centerOfMassMeters[1] - groundLevelMeters;
  const dragAreaSquareMeters = physics.aero?.dragAreaSquareMeters ?? FALLBACK_DRAG_AREA_SQUARE_METERS;
  if (!isValidSummary(physics, centerOfMassHeightMeters, dragAreaSquareMeters)) return null;
  const { engine, gearing, tire, frontWeightFraction } = physics;
  const drivenTireRadiusMeters = physics.drivenAxles === 'rear' ? tire.rearRadiusMeters : tire.frontRadiusMeters;
  return {
    massKilograms: physics.massKilograms,
    centerOfMassHeightMeters,
    wheelbaseMeters: physics.wheelbaseMeters,
    frontWeightFraction,
    centerOfMassToFrontAxleMeters: (1 - frontWeightFraction) * physics.wheelbaseMeters,
    centerOfMassToRearAxleMeters: frontWeightFraction * physics.wheelbaseMeters,
    yawInertiaKilogramSquareMeters: physics.yawInertiaKilogramSquareMeters,
    averageTrackMeters: (physics.frontTrackMeters + physics.rearTrackMeters) / 2,
    frictionCoefficient: tire.frictionCoefficient,
    rollingResistanceCoefficient: tire.rollingResistanceCoefficient,
    dragAreaSquareMeters,
    drivenAxles: physics.drivenAxles,
    drivetrain: {
      engine: {
        powertrainType: engine.type,
        torqueCurve: engine.torqueCurve,
        constantPowerWatts: engine.constantPowerKilowatts === null ? null : engine.constantPowerKilowatts * WATTS_PER_KILOWATT,
        idleRevolutionsPerMinute: engine.idleRevolutionsPerMinute,
        redlineRevolutionsPerMinute: engine.redlineRevolutionsPerMinute,
      },
      gearing: { gearRatios: gearing.gearRatios, finalDriveRatio: gearing.finalDriveRatio },
      tireRadiusMeters: drivenTireRadiusMeters,
      drivetrainEfficiency: gearing.efficiency,
    },
  };
}

export interface DynamicsControls {
  readonly throttle: boolean;
  readonly brake: boolean;
  readonly handbrake: boolean;
  /** The steering keys: a held drift guards the rotation they ask for. */
  readonly left: boolean;
  readonly right: boolean;
  /**
   * A drift the handbrake started and the car still holds (ADR-28): the stability control only stops the car rotating against the held key,
   * and the traction control lets the driven rear wheels spin, so the throttle feeds the slide through the friction ellipse of the rear axle as
   * far as the drivetrain sends power there: fully in rear-wheel drive, by its share in all-wheel drive, not at all in front-wheel drive.
   */
  readonly isDriftHeld: boolean;
}

/** State in the car frame: `ahead` along the heading (negative in reverse), `side` to the left, yaw positive turning left. */
export interface DynamicsMotion {
  readonly aheadSpeedMetersPerSecond: number;
  readonly sideSpeedMetersPerSecond: number;
  readonly yawRateRadiansPerSecond: number;
  readonly steerAngleRadians: number;
  readonly gearIndex: number;
  /** Accelerations of the previous step: the load transfer uses them so the force does not depend on itself inside one explicit step. */
  readonly previousLongitudinalAccelerationMetersPerSecondSquared: number;
  readonly previousLateralAccelerationMetersPerSecondSquared: number;
}

/** Per-axle surface multipliers sampled by the caller (the dynamics know no track): front first, rear second. */
export interface DynamicsSurface {
  /** Share of the tire friction coefficient each axle keeps on its surface (1 on asphalt). */
  readonly frictionFactors: readonly [number, number];
  /** Rolling-resistance multiplier of each axle's surface (1 on asphalt). */
  readonly rollingResistanceFactors: readonly [number, number];
}

export interface DynamicsStepInput {
  readonly dynamics: DriveDynamics;
  readonly controls: DynamicsControls;
  readonly motion: DynamicsMotion;
  readonly dtSeconds: number;
  /** Surfaces under the axles; absent means asphalt everywhere (every factor 1). */
  readonly surface?: DynamicsSurface;
}

export interface DynamicsStepResult {
  readonly aheadSpeedMetersPerSecond: number;
  readonly sideSpeedMetersPerSecond: number;
  readonly yawRateRadiansPerSecond: number;
  readonly gearIndex: number;
  readonly longitudinalAccelerationMetersPerSecondSquared: number;
  readonly lateralAccelerationMetersPerSecondSquared: number;
  readonly engineRevolutionsPerMinute: number;
  /** Largest `|demanded force| / (μ · load)` over the four wheels, before the friction circle clips it; above 1 a wheel slides. */
  readonly gripUtilization: number;
  readonly slipping: boolean;
  readonly telemetry: DriveTelemetry;
}

/** What one step did, read for the driving HUD only: nothing in the physics reads it back. */
export interface DriveTelemetry {
  /** Grip use of each wheel on the same scale as `gripUtilization`: front-left, front-right, rear-left, rear-right. */
  readonly wheelGripUtilizations: readonly [number, number, number, number];
  /** Share of the drive force sent to the front axle: 0 rear-wheel drive, 1 front-wheel drive, the load share in all-wheel drive. */
  readonly frontDriveShare: number;
  /** The anti-lock brakes held the brake force below what the pedal asked. */
  readonly isAntilockActive: boolean;
  /** The traction control held the drive force below what the engine gave. */
  readonly isTractionControlActive: boolean;
  /** The stability control braked a front wheel to stop the tail stepping out. */
  readonly isStabilityControlActive: boolean;
}

export const AT_REST_TELEMETRY: DriveTelemetry = {
  wheelGripUtilizations: [0, 0, 0, 0],
  frontDriveShare: 0,
  isAntilockActive: false,
  isTractionControlActive: false,
  isStabilityControlActive: false,
};
