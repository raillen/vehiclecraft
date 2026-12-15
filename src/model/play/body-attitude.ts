// How far the sprung body rolls and pitches on its springs while driving (ADR-29). Pure and deterministic: the viewport only draws it.
// The body is a spring and damper about each axis, tuned to the car's own ride frequency and damping ratio, pulled towards the static lean
// that the tire accelerations ask for. It never feeds back into the drive physics, which already moves the load between the wheels.
import type { VehiclePhysicsSummary } from '../assets/contract';
import type { DriveDynamics } from './drive-dynamics';

/**
 * Roll center height above the ground. design-range: road suspensions put it between about 50 and 150 mm; the body rolls about it, so only
 * the CG height above it makes roll moment.
 */
export const ROLL_CENTER_HEIGHT_METERS = 0.1;
/** Share of the roll stiffness the anti-roll bars add over the springs. design-range: with 0.4 a hatch leans about 3°/g, inside road cars' 2–6°/g. */
export const ANTI_ROLL_BAR_STIFFNESS_SHARE = 0.4;

const MILLIMETERS_PER_METER = 1000;
const FULL_CIRCLE_RADIANS = 2 * Math.PI;

export interface BodyAttitudeSpec {
  /** Static roll per m/s² of lateral acceleration (positive left), in radians: positive raises the left side. */
  readonly rollRadiansPerLateralAcceleration: number;
  /** Static pitch per m/s² of forward acceleration, in radians: positive lowers the nose, so braking (negative) dives. */
  readonly pitchRadiansPerLongitudinalAcceleration: number;
  readonly angularFrequencyRadiansPerSecond: number;
  readonly dampingRatio: number;
  readonly frontHalfTrackMeters: number;
  readonly rearHalfTrackMeters: number;
  readonly centerOfMassToFrontAxleMeters: number;
  readonly centerOfMassToRearAxleMeters: number;
  readonly frontVisualJounceMeters: number;
  readonly rearVisualJounceMeters: number;
}

export interface BodyAttitude {
  readonly rollRadians: number;
  readonly rollRateRadiansPerSecond: number;
  readonly pitchRadians: number;
  readonly pitchRateRadiansPerSecond: number;
}

export const LEVEL_BODY_ATTITUDE: BodyAttitude = { rollRadians: 0, rollRateRadiansPerSecond: 0, pitchRadians: 0, pitchRateRadiansPerSecond: 0 };

const isPositive = (value: number): boolean => Number.isFinite(value) && value > 0;

/** Null when the summary cannot give a body that leans (no spring, no travel): the car is then drawn level, as before. */
export function bodyAttitudeSpecOf(physics: VehiclePhysicsSummary, dynamics: DriveDynamics): BodyAttitudeSpec | null {
  const { front, rear } = physics.suspension;
  const frontHalfTrackMeters = physics.frontTrackMeters / 2;
  const rearHalfTrackMeters = physics.rearTrackMeters / 2;
  const springRollStiffness = front.springRateNewtonsPerMeter * 2 * frontHalfTrackMeters ** 2 + rear.springRateNewtonsPerMeter * 2 * rearHalfTrackMeters ** 2;
  const rollStiffness = springRollStiffness / (1 - ANTI_ROLL_BAR_STIFFNESS_SHARE);
  const a = dynamics.centerOfMassToFrontAxleMeters;
  const b = dynamics.centerOfMassToRearAxleMeters;
  const pitchStiffness = 2 * (front.springRateNewtonsPerMeter * a ** 2 + rear.springRateNewtonsPerMeter * b ** 2);
  const rollArmMeters = Math.max(0, dynamics.centerOfMassHeightMeters - ROLL_CENTER_HEIGHT_METERS);
  const spec: BodyAttitudeSpec = {
    rollRadiansPerLateralAcceleration: (dynamics.massKilograms * rollArmMeters) / rollStiffness,
    pitchRadiansPerLongitudinalAcceleration: -(dynamics.massKilograms * dynamics.centerOfMassHeightMeters) / pitchStiffness,
    angularFrequencyRadiansPerSecond: FULL_CIRCLE_RADIANS * (front.rideFrequencyHertz + rear.rideFrequencyHertz) / 2,
    dampingRatio: (front.dampingRatio + rear.dampingRatio) / 2,
    frontHalfTrackMeters,
    rearHalfTrackMeters,
    centerOfMassToFrontAxleMeters: a,
    centerOfMassToRearAxleMeters: b,
    frontVisualJounceMeters: front.visualJounceMillimeters / MILLIMETERS_PER_METER,
    rearVisualJounceMeters: rear.visualJounceMillimeters / MILLIMETERS_PER_METER,
  };
  const mustBePositive = [rollStiffness, pitchStiffness, spec.angularFrequencyRadiansPerSecond, spec.dampingRatio, a, b, spec.frontVisualJounceMeters, spec.rearVisualJounceMeters];
  return mustBePositive.every(isPositive) && Number.isFinite(spec.rollRadiansPerLateralAcceleration) ? spec : null;
}

/**
 * How far the body drops at its lowest wheel, as a share of that axle's visible travel: the outer side in roll plus the nose (braking) or the
 * tail (accelerating) in pitch. Linear in the angles (an angle is never below its sine), so scaling both by `1/share` lands exactly on the stop.
 */
function deepestCornerShare(rollRadians: number, pitchRadians: number, spec: BodyAttitudeSpec): number {
  const noseDrop = spec.centerOfMassToFrontAxleMeters * pitchRadians;
  const tailDrop = -spec.centerOfMassToRearAxleMeters * pitchRadians;
  const frontShare = (spec.frontHalfTrackMeters * Math.abs(rollRadians) + noseDrop) / spec.frontVisualJounceMeters;
  const rearShare = (spec.rearHalfTrackMeters * Math.abs(rollRadians) + tailDrop) / spec.rearVisualJounceMeters;
  return Math.max(frontShare, rearShare);
}

/**
 * Share of each wheel's visible travel the body uses, in the order front-left, front-right, rear-left, rear-right: 0 at rest or extended,
 * 1 on the bump stop. Same geometry as the stop in `stepBodyAttitude` (roll positive raises the left side, pitch positive lowers the nose).
 */
export function wheelTravelSharesOf(attitude: BodyAttitude, spec: BodyAttitudeSpec): readonly [number, number, number, number] {
  const noseDrop = spec.centerOfMassToFrontAxleMeters * attitude.pitchRadians;
  const tailDrop = -spec.centerOfMassToRearAxleMeters * attitude.pitchRadians;
  const frontRoll = spec.frontHalfTrackMeters * attitude.rollRadians;
  const rearRoll = spec.rearHalfTrackMeters * attitude.rollRadians;
  const shareOf = (dropMeters: number, travelMeters: number): number => Math.min(1, Math.max(0, dropMeters / travelMeters));
  return [
    shareOf(noseDrop - frontRoll, spec.frontVisualJounceMeters),
    shareOf(noseDrop + frontRoll, spec.frontVisualJounceMeters),
    shareOf(tailDrop - rearRoll, spec.rearVisualJounceMeters),
    shareOf(tailDrop + rearRoll, spec.rearVisualJounceMeters),
  ];
}

/** One spring and damper step (semi-implicit Euler): the rate first, then the angle with the new rate. */
function springStep(angle: number, rate: number, target: number, spec: BodyAttitudeSpec, dtSeconds: number): readonly [number, number] {
  const omega = spec.angularFrequencyRadiansPerSecond;
  const nextRate = rate + (omega ** 2 * (target - angle) - 2 * spec.dampingRatio * omega * rate) * dtSeconds;
  return [angle + nextRate * dtSeconds, nextRate];
}

/**
 * Moves the body towards the lean the accelerations ask for. A wheel that would rise past its visible travel stops the body there, as a
 * bump stop does, so the tire never goes through the arch.
 */
export function stepBodyAttitude(
  attitude: BodyAttitude,
  spec: BodyAttitudeSpec,
  lateralAccelerationMetersPerSecondSquared: number,
  longitudinalAccelerationMetersPerSecondSquared: number,
  dtSeconds: number,
): BodyAttitude {
  const rollTarget = spec.rollRadiansPerLateralAcceleration * lateralAccelerationMetersPerSecondSquared;
  const pitchTarget = spec.pitchRadiansPerLongitudinalAcceleration * longitudinalAccelerationMetersPerSecondSquared;
  const [roll, rollRate] = springStep(attitude.rollRadians, attitude.rollRateRadiansPerSecond, rollTarget, spec, dtSeconds);
  const [pitch, pitchRate] = springStep(attitude.pitchRadians, attitude.pitchRateRadiansPerSecond, pitchTarget, spec, dtSeconds);
  const share = deepestCornerShare(roll, pitch, spec);
  if (share <= 1) return { rollRadians: roll, rollRateRadiansPerSecond: rollRate, pitchRadians: pitch, pitchRateRadiansPerSecond: pitchRate };
  const scale = 1 / share;
  return { rollRadians: roll * scale, rollRateRadiansPerSecond: rollRate * scale, pitchRadians: pitch * scale, pitchRateRadiansPerSecond: pitchRate * scale };
}
