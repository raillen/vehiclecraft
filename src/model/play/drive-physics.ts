// Driving on the play streets (ADR-18, ADR-26). Pure and deterministic: state + input + time step → state.
// A car whose asset carries `metadata.physics` drives with the dynamics of Fase 4b (`drive-dynamics-step.ts`); any other car, and any summary the
// dynamics refuses, keeps the arcade model below, unchanged (bit for bit) in position, velocity, heading and steering.
import type { AssetMetadata, AxisConvention } from '../assets/contract';
import { GRAVITY_METERS_PER_SECOND_SQUARED } from '../physics/suspension';
import { BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND, driveDynamicsFromPhysicsSummary, TIRE_SLIP_ANGLE_AT_PEAK_RADIANS, type DriveDynamics } from './drive-dynamics';
import { stepDriveDynamics } from './drive-dynamics-step';
import { segmentsNear } from './ring-index';
import { sampleTerrainHeight, type TerrainGrid } from './terrain';
import { surfaceAt, TRACK_BUMPS, TRACK_TERRAIN, type TrackBump, type TrackPoint, type TrackSurface } from './track';

export interface DriveInput {
  readonly throttle: boolean;
  /** Brakes while rolling forward; held at a standstill it reverses. */
  readonly brake: boolean;
  readonly left: boolean;
  readonly right: boolean;
  readonly handbrake: boolean;
}

export const NO_DRIVE_INPUT: DriveInput = { throttle: false, brake: false, left: false, right: false, handbrake: false };

export interface DriveState {
  readonly x: number;
  readonly z: number;
  /** Radians about +Y: 0 faces +Z, π/2 faces +X; turning left increases it. */
  readonly heading: number;
  readonly vx: number;
  readonly vz: number;
  /** Front wheel angle in radians, positive to the left. */
  readonly steer: number;
  /** Rotation speed about +Y in rad/s (positive turning left); the arcade model has none and keeps 0. */
  readonly yawRateRadiansPerSecond: number;
  /** Gearbox gear, 0 being the first; the arcade model has no gearbox and keeps 0. */
  readonly gearIndex: number;
  /** Accelerations of the previous step, which the dynamics read to move load between the wheels. */
  readonly previousLongitudinalAccelerationMetersPerSecondSquared: number;
  readonly previousLateralAccelerationMetersPerSecondSquared: number;
  /** Engine speed for the HUD; 0 in the arcade model. */
  readonly engineRevolutionsPerMinute: number;
  /** Largest demanded share of the tire grip over the wheels (above 1 a wheel slides); 0 in the arcade model. */
  readonly gripUtilization: number;
  readonly slipping: boolean;
}

/** The telemetry fields of a car that stands still (and of every car in the arcade model). */
export const AT_REST_DRIVE_TELEMETRY = {
  yawRateRadiansPerSecond: 0,
  gearIndex: 0,
  previousLongitudinalAccelerationMetersPerSecondSquared: 0,
  previousLateralAccelerationMetersPerSecondSquared: 0,
  engineRevolutionsPerMinute: 0,
  gripUtilization: 0,
  slipping: false,
} as const;

export interface DriveBody {
  readonly wheelbase: number;
  readonly halfLength: number;
  readonly halfWidth: number;
  /** Maximum front inner wheel angle in radians, read from the asset's `wheel-steer` pivot limits. */
  readonly maxSteerRadians: number;
  /** Null when the asset has no physics summary or the dynamics refuse it: the car then drives with the arcade model. */
  readonly dynamics: DriveDynamics | null;
}

export const PHYSICS_STEP = 1 / 120;
/** Barriers are centered on the wall lines: the car stops at their face, half a thickness before. */
export const BARRIER_THICKNESS = 0.5;
/** Speed bump profile: a smooth hump this long (travel direction) and high. */
export const BUMP_LENGTH = 3.2;
export const BUMP_HEIGHT = 0.16;
/** Extra drag (m/s²) while a wheel axle is on a bump. */
const BUMP_DRAG = 2.2;

/** Height a speed bump adds at (x, z): zero away from every bump. */
export function bumpHeight(x: number, z: number, bumps: readonly TrackBump[] = TRACK_BUMPS): number {
  for (const bump of bumps) {
    const along = (x - bump.x) * Math.sin(bump.heading) + (z - bump.z) * Math.cos(bump.heading);
    const across = (x - bump.x) * Math.cos(bump.heading) - (z - bump.z) * Math.sin(bump.heading);
    if (Math.abs(along) < BUMP_LENGTH / 2 && Math.abs(across) < bump.span / 2) {
      return (BUMP_HEIGHT / 2) * (1 + Math.cos((along / BUMP_LENGTH) * Math.PI * 2));
    }
  }
  return 0;
}

/** Height of the ground at (x, z): the terrain plus any speed bump on it. */
export function groundHeight(x: number, z: number, bumps: readonly TrackBump[] = TRACK_BUMPS, terrain: TerrainGrid = TRACK_TERRAIN): number {
  return sampleTerrainHeight(terrain, x, z) + bumpHeight(x, z, bumps);
}

export interface GroundUnderAxles {
  readonly heightMeters: number;
  /** Rise over wheelbase, positive nose up. */
  readonly slope: number;
  readonly isOnBump: boolean;
}

/** Ground under the two axles: body height, slope and whether an axle sits on a speed bump. */
export function groundHeightAtAxles(x: number, z: number, heading: number, wheelbase: number): GroundUnderAxles {
  const [dx, dz] = [(Math.sin(heading) * wheelbase) / 2, (Math.cos(heading) * wheelbase) / 2];
  const front = groundHeight(x + dx, z + dz);
  const rear = groundHeight(x - dx, z - dz);
  const isOnBump = bumpHeight(x + dx, z + dz) > 0 || bumpHeight(x - dx, z - dz) > 0;
  return { heightMeters: (front + rear) / 2, slope: (front - rear) / wheelbase, isOnBump };
}

// shortcut: feel constants tuned by hand, same for every car; derive from powertrain/weight when cars must differ.
const ENGINE = 7;
const TOP_SPEED = 30;
const BRAKE = 16;
const REVERSE = 3;
const REVERSE_TOP = 6;
const HANDBRAKE = 8;
const ROLLING_DRAG = 0.5;
const AIR_DRAG = 0.0025;
const GRIP = 9;
const HANDBRAKE_GRIP = 1.6;
const DEGREES_PER_HALF_TURN = 180;
/** Speed (m/s) at which the steering range is half of the parked one. */
const STEER_FADE_SPEED = 14;
const STEER_RATE = 2.5;
/** Forward speeds (m/s) over which the dynamic steering hands over from the key angle of the arcade to the slip-angle assist. */
const STEER_ASSIST_START_SPEED = 3;
const STEER_ASSIST_FULL_SPEED = 8;
/** `design-range`, no source: seconds a held key takes to bring the front tires from straight to their peak slip angle (keyboard smoothing). */
const STEER_ASSIST_RAMP_SECONDS = 0.2;
/** `design-range`, no source: the wheels unwind (back toward straight or into a counter-steer) this many times faster than they wind in. */
const STEER_ASSIST_UNWIND_RATE_FACTOR = 3;
/** `design-range`, no source: share of its peak slip angle at which a rear tire starts to take the front's slip target away, and the share at which none is left. */
const STEER_ASSIST_REAR_SLIP_START_SHARE = 0.6;
const STEER_ASSIST_REAR_SLIP_END_SHARE = 1;
/**
 * `design-range`, no source (ADR-24): the catch only counter-steers while the car turns faster than its grip carries (`r·u` over `μ·g`), from this
 * share to the next. A rear stepping out under trail braking then rotates the car into the turn, as in Forza's standard steering, instead of
 * having its rotation cancelled while the key still asks for the turn.
 */
const STEER_ASSIST_YAW_USE_START_SHARE = 0.7;
const STEER_ASSIST_YAW_USE_END_SHARE = 1;
/** `design-range`, no source (ADR-24): body sideslip at which the catch counter-steers whatever the rotation, and the one at which it does in full. */
const STEER_ASSIST_SIDESLIP_START_RADIANS = (10 * Math.PI) / DEGREES_PER_HALF_TURN;
const STEER_ASSIST_SIDESLIP_END_RADIANS = (18 * Math.PI) / DEGREES_PER_HALF_TURN;
const BOUNCE = 0.25;
const SCRAPE = 1.5;
/** Contacts shallower than this turn the car along the wall (share of the difference per step). */
const SLIDE_ANGLE = (50 * Math.PI) / 180;
const SLIDE_ALIGN = 0.3;

/** Moves `value` toward 0 by at most `amount`. */
const slow = (value: number, amount: number): number => (Math.abs(value) <= amount ? 0 : value - Math.sign(value) * amount);

/** Signed speed along the heading (m/s, negative in reverse). */
export function forwardSpeed(state: DriveState): number {
  return state.vx * Math.sin(state.heading) + state.vz * Math.cos(state.heading);
}

/** Ground level in the frame of `physics.centerOfMassMeters`: the lowest ground contact, taken back to scale 1 (the summary does not scale). */
function groundLevelOf(metadata: Pick<AssetMetadata, 'groundContacts' | 'physics'>, wheelbase: number): number {
  const { physics, groundContacts } = metadata;
  if (!physics || groundContacts.length === 0) return 0;
  const scale = wheelbase / physics.wheelbaseMeters;
  if (!Number.isFinite(scale) || scale <= 0) return 0;
  return Math.min(...groundContacts.map((contact) => contact[1])) / scale;
}

/** Physics size of a car, read from its asset (any forward axis, pivot mode or scale). */
export function driveBodyOf(metadata: Pick<AssetMetadata, 'bounds' | 'pivots' | 'axes' | 'groundContacts' | 'physics'>): DriveBody {
  const [fx, fz] = FORWARD_VECTORS[metadata.axes.forward];
  const { min, max } = metadata.bounds;
  const size: readonly [number, number] = [max[0] - min[0], max[2] - min[2]];
  const length = Math.abs(fx) * size[0] + Math.abs(fz) * size[1];
  const width = Math.abs(fz) * size[0] + Math.abs(fx) * size[1];
  const along = metadata.pivots.filter((pivot) => pivot.role === 'wheel-spin').map((pivot) => pivot.origin[0] * fx + pivot.origin[2] * fz);
  const wheelbase = along.length > 1 ? Math.max(...along) - Math.min(...along) : length * 0.6;
  const steerDegrees = metadata.pivots
    .filter((pivot) => pivot.role === 'wheel-steer')
    .map((pivot) => Math.max(Math.abs(pivot.limits[0]), Math.abs(pivot.limits[1])));
  const maxSteerDegrees = steerDegrees.length > 0 ? Math.max(...steerDegrees) : 0;
  // shortcut: oversized cars (scaleMultiplier up to 4) collide as at most 5 × 12 m, so they can still move.
  return {
    wheelbase,
    halfLength: Math.min(6, length / 2),
    halfWidth: Math.min(2.5, width / 2),
    maxSteerRadians: (maxSteerDegrees * Math.PI) / DEGREES_PER_HALF_TURN,
    dynamics: metadata.physics ? driveDynamicsFromPhysicsSummary(metadata.physics, groundLevelOf(metadata, wheelbase)) : null,
  };
}

export const FORWARD_VECTORS: Readonly<Record<AxisConvention['forward'], readonly [number, number]>> = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] };

/** Closest point of segment a→b to (x, z). */
function closest(x: number, z: number, a: TrackPoint, b: TrackPoint): TrackPoint {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = dx * dx + dz * dz;
  const t = length > 0 ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / length)) : 0;
  return [a[0] + dx * t, a[1] + dz * t];
}

/** Pushes the car (three circles along its axis) out of every wall it touches. */
function collide(state: DriveState, body: DriveBody, walls: readonly (readonly TrackPoint[])[], dt: number): DriveState {
  let { x, z, heading, vx, vz } = state;
  const radius = body.halfWidth + BARRIER_THICKNESS / 2;
  const reach = Math.max(0, body.halfLength - body.halfWidth);
  /** Normal of the last wall touched. */
  let hit: readonly [number, number] | null = null;
  for (const offset of [reach, 0, -reach]) {
    for (const wall of walls) {
      for (const index of segmentsNear(wall, x + Math.sin(heading) * offset, z + Math.cos(heading) * offset, radius)) {
        const cx = x + Math.sin(heading) * offset;
        const cz = z + Math.cos(heading) * offset;
        const [px, pz] = closest(cx, cz, wall[index] as TrackPoint, wall[(index + 1) % wall.length] as TrackPoint);
        const distance = Math.hypot(cx - px, cz - pz);
        if (distance >= radius || distance < 1e-9) continue;
        const nx = (cx - px) / distance;
        const nz = (cz - pz) / distance;
        const push = radius - distance;
        x += nx * push;
        z += nz * push;
        // A hit away from the middle also turns the car, so it slides along the wall instead of pinning its nose.
        heading += ((nx * Math.cos(heading) - nz * Math.sin(heading)) * push * offset) / (body.halfLength * body.halfLength);
        const into = vx * nx + vz * nz;
        if (into < 0) {
          vx -= (1 + BOUNCE) * into * nx;
          vz -= (1 + BOUNCE) * into * nz;
        }
        hit = [nx, nz];
      }
    }
  }
  if (hit) {
    // Point the car along the wall; otherwise it keeps driving into it and loses its speed step by step.
    const side = -hit[1] * Math.sin(heading) + hit[0] * Math.cos(heading) < 0 ? -1 : 1;
    const along = Math.atan2(-hit[1] * side, hit[0] * side);
    const off = Math.atan2(Math.sin(along - heading), Math.cos(along - heading));
    if (Math.abs(off) < SLIDE_ANGLE) heading += off * SLIDE_ALIGN;
    const keep = Math.max(0, 1 - SCRAPE * dt);
    vx *= keep;
    vz *= keep;
  }
  return { ...state, x, z, heading, vx, vz };
}

export interface StepDriveInput {
  readonly state: DriveState;
  readonly input: DriveInput;
  readonly body: DriveBody;
  readonly walls: readonly (readonly TrackPoint[])[];
  readonly dtSeconds?: number;
  /** Surface sampler by world position; defaults to the city's surfaces. Tests inject a constant one. */
  readonly surfaceOf?: (x: number, z: number) => TrackSurface;
  /** Ground under the axles; defaults to the city's terrain. Tests of flat-ground behaviour inject FLAT_GROUND. */
  readonly groundOf?: (x: number, z: number, heading: number, wheelbase: number) => GroundUnderAxles;
}

/** Level ground with no bump, for driving tests that must not depend on the city's relief. */
export const FLAT_GROUND = (): GroundUnderAxles => ({ heightMeters: 0, slope: 0, isOnBump: false });

interface SteerInput {
  readonly state: DriveState;
  readonly input: DriveInput;
  readonly body: DriveBody;
  readonly aheadSpeed: number;
  readonly dtSeconds: number;
}

const clamp = (value: number, minimum: number, maximum: number): number => Math.min(maximum, Math.max(minimum, value));

/** Wheel angle (rad) a held key asks for in the arcade model: it shrinks with speed so the car does not spin out at the top. */
export function steerRangeRadians(body: Pick<DriveBody, 'maxSteerRadians'>, aheadSpeed: number): number {
  return body.maxSteerRadians / (1 + (aheadSpeed / STEER_FADE_SPEED) ** 2);
}

/** The wheel angle follows the key at a fixed rate. */
function nextSteer({ state, input, body, aheadSpeed, dtSeconds }: SteerInput): number {
  const range = steerRangeRadians(body, aheadSpeed);
  const wanted = (Number(input.left) - Number(input.right)) * range;
  return state.steer + Math.max(-STEER_RATE * dtSeconds, Math.min(STEER_RATE * dtSeconds, wanted - state.steer));
}

interface RearSlipInput {
  readonly sideSpeed: number;
  readonly referenceSpeed: number;
  readonly key: number;
  readonly handbrake: boolean;
  /** Friction share of the surface under the car, so the rotation the grip carries is judged on grass as on asphalt. */
  readonly surfaceFrictionFactor: number;
}

/** 0 → 1 as `value` goes from `start` to `end`. */
const rampOf = (value: number, start: number, end: number): number => clamp((value - start) / (end - start), 0, 1);

/**
 * 0 while the rear tires hold, 1 once they are past their peak sliding toward the turn the key asks for. The steering assist then stops
 * asking the front for more yaw, so a car that steps out is caught instead of spun. The handbrake turns it off: that slide is wanted.
 * It catches only a car that over-rotates or slides deep (ADR-24): a rear that steps out while the car turns no faster than its grip carries
 * is the rotation of trail braking, and taking the front's slip target away there stopped the car turning while the key still asked for it.
 */
function oversteerShareOf(state: DriveState, dynamics: DriveDynamics, { sideSpeed, referenceSpeed, key, handbrake, surfaceFrictionFactor }: RearSlipInput): number {
  if (handbrake || key === 0) return 0;
  const rearSlipRadians = -Math.atan((sideSpeed - dynamics.centerOfMassToRearAxleMeters * state.yawRateRadiansPerSecond) / referenceSpeed);
  const towardTurn = (key * rearSlipRadians) / TIRE_SLIP_ANGLE_AT_PEAK_RADIANS;
  const rearShare = rampOf(towardTurn, STEER_ASSIST_REAR_SLIP_START_SHARE, STEER_ASSIST_REAR_SLIP_END_SHARE);
  const yawUse = (key * state.yawRateRadiansPerSecond * referenceSpeed) / (dynamics.frictionCoefficient * surfaceFrictionFactor * GRAVITY_METERS_PER_SECOND_SQUARED);
  const overRotation = rampOf(yawUse, STEER_ASSIST_YAW_USE_START_SHARE, STEER_ASSIST_YAW_USE_END_SHARE);
  const deepSlide = rampOf(Math.abs(Math.atan2(sideSpeed, referenceSpeed)), STEER_ASSIST_SIDESLIP_START_RADIANS, STEER_ASSIST_SIDESLIP_END_RADIANS);
  return rearShare * Math.max(overRotation, deepSlide);
}

interface AssistedSteerInput extends SteerInput {
  readonly dynamics: DriveDynamics;
  readonly sideSpeed: number;
  readonly surfaceFrictionFactor: number;
}

/**
 * Steering of the dynamic car, as the standard steering of a racing game: at speed a held key aims the front tires at their peak slip angle,
 * measured from where the front axle is really going, and a released key lines them up with it. The wheels never ask for more than the tire
 * gives, and in a slide they counter-steer by themselves. At a crawl the key angle of the arcade takes over (there the slip angle means little).
 */
function nextAssistedSteer({ state, input, body, dynamics, aheadSpeed, sideSpeed, surfaceFrictionFactor, dtSeconds }: AssistedSteerInput): number {
  const key = Number(input.left) - Number(input.right);
  const keyAngle = key * steerRangeRadians(body, aheadSpeed);
  const referenceSpeed = Math.max(aheadSpeed, STEER_ASSIST_START_SPEED);
  // The front axle is taken at the yaw rate of the path (`a_y / u`), not the measured one: rotation beyond the path then lowers the front
  // slip angle, which is the yaw damping of the front tire; aiming at the measured rate would cancel it and let the car swing like a pendulum.
  const pathYawRate = state.previousLateralAccelerationMetersPerSecondSquared / referenceSpeed;
  const frontTravelRadians = Math.atan2(sideSpeed + dynamics.centerOfMassToFrontAxleMeters * pathYawRate, referenceSpeed);
  const frontSlipTarget = key * TIRE_SLIP_ANGLE_AT_PEAK_RADIANS * (1 - oversteerShareOf(state, dynamics, { sideSpeed, referenceSpeed, key, handbrake: input.handbrake, surfaceFrictionFactor }));
  const assistedAngle = clamp(frontTravelRadians + frontSlipTarget, -body.maxSteerRadians, body.maxSteerRadians);
  const assistWeight = clamp((aheadSpeed - STEER_ASSIST_START_SPEED) / (STEER_ASSIST_FULL_SPEED - STEER_ASSIST_START_SPEED), 0, 1);
  const wanted = keyAngle + (assistedAngle - keyAngle) * assistWeight;
  const windRate = Math.max(STEER_RATE / (1 + (aheadSpeed / STEER_FADE_SPEED) ** 2), TIRE_SLIP_ANGLE_AT_PEAK_RADIANS / STEER_ASSIST_RAMP_SECONDS);
  const unwindRate = windRate * (1 + (STEER_ASSIST_UNWIND_RATE_FACTOR - 1) * assistWeight);
  return rateLimitedSteer(state.steer, wanted, { windRate, unwindRate, dtSeconds });
}

interface SteerRates {
  readonly windRate: number;
  readonly unwindRate: number;
  readonly dtSeconds: number;
}

/**
 * Moves the wheels toward `wanted`, back toward the center at the unwind rate and away from it at the wind rate. A step that crosses the
 * center is split there: deciding by the sign alone let a 1e-15 rad residual of a straight run turn one side faster than the other.
 */
function rateLimitedSteer(steer: number, wanted: number, { windRate, unwindRate, dtSeconds }: SteerRates): number {
  const crossesCenter = wanted * steer < 0;
  if (!crossesCenter) {
    const rate = Math.abs(wanted) < Math.abs(steer) ? unwindRate : windRate;
    return steer + clamp(wanted - steer, -rate * dtSeconds, rate * dtSeconds);
  }
  const secondsToCenter = Math.abs(steer) / unwindRate;
  if (secondsToCenter >= dtSeconds) return steer - Math.sign(steer) * unwindRate * dtSeconds;
  const windLimit = windRate * (dtSeconds - secondsToCenter);
  return clamp(wanted, -windLimit, windLimit);
}

/** Climbing slows and descending speeds up (gravity along the slope); a speed bump's hump also costs a little. */
function aheadSpeedOnGround(aheadSpeed: number, ground: GroundUnderAxles, dtSeconds: number): number {
  const afterGravity = aheadSpeed - GRAVITY_METERS_PER_SECOND_SQUARED * ground.slope * dtSeconds;
  return ground.isOnBump ? slow(afterGravity, BUMP_DRAG * dtSeconds) : afterGravity;
}

function stepArcade({ state, input, body, walls, dtSeconds, surfaceOf, groundOf }: Required<StepDriveInput>): DriveState {
  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  // Left of the car, in the same convention as the wheel steering (+ = toward +X when facing +Z).
  const lx = fz;
  const lz = -fx;
  let ahead = state.vx * fx + state.vz * fz;
  let side = state.vx * lx + state.vz * lz;

  if (input.brake) {
    if (ahead > BRAKE_PEDAL_REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND) ahead = Math.max(0, ahead - BRAKE * dtSeconds);
    else ahead = Math.max(-REVERSE_TOP, ahead - REVERSE * dtSeconds);
  } else if (input.throttle) {
    ahead += (ahead < 0 ? BRAKE : ENGINE * Math.max(0, 1 - ahead / TOP_SPEED)) * dtSeconds;
  }
  if (input.handbrake) ahead = slow(ahead, HANDBRAKE * dtSeconds);
  ahead = aheadSpeedOnGround(ahead, groundOf(state.x, state.z, state.heading, body.wheelbase), dtSeconds);
  const halfWheelbase = body.wheelbase / 2;
  const frontSurface = surfaceOf(state.x + fx * halfWheelbase, state.z + fz * halfWheelbase);
  const rearSurface = surfaceOf(state.x - fx * halfWheelbase, state.z - fz * halfWheelbase);
  const surfaceFrictionFactor = (frontSurface.frictionFactor + rearSurface.frictionFactor) / 2;
  const surfaceRollingFactor = (frontSurface.rollingResistanceFactor + rearSurface.rollingResistanceFactor) / 2;
  ahead = slow(ahead, (ROLLING_DRAG * surfaceRollingFactor + AIR_DRAG * ahead * ahead) * dtSeconds);
  side *= Math.exp(-(input.handbrake ? HANDBRAKE_GRIP : GRIP) * surfaceFrictionFactor * dtSeconds);

  const steer = nextSteer({ state, input, body, aheadSpeed: ahead, dtSeconds });
  const turn = ((ahead * Math.tan(steer)) / body.wheelbase) * (input.handbrake ? 1.5 : 1);

  // Velocity keeps its world direction while the body turns: that difference is the slip the grip eats next step.
  const vx = fx * ahead + lx * side;
  const vz = fz * ahead + lz * side;
  return collide({ ...state, ...AT_REST_DRIVE_TELEMETRY, x: state.x + vx * dtSeconds, z: state.z + vz * dtSeconds, heading: state.heading + turn * dtSeconds, vx, vz, steer }, body, walls, dtSeconds);
}

function stepDynamic(input: Required<StepDriveInput>, dynamics: DriveDynamics): DriveState {
  const { state, body, walls, dtSeconds } = input;
  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  const lx = fz;
  const lz = -fx;
  const aheadSpeed = state.vx * fx + state.vz * fz;
  const sideSpeed = state.vx * lx + state.vz * lz;
  const frontSurface = input.surfaceOf(state.x + fx * dynamics.centerOfMassToFrontAxleMeters, state.z + fz * dynamics.centerOfMassToFrontAxleMeters);
  const rearSurface = input.surfaceOf(state.x - fx * dynamics.centerOfMassToRearAxleMeters, state.z - fz * dynamics.centerOfMassToRearAxleMeters);
  const surfaceFrictionFactor = (frontSurface.frictionFactor + rearSurface.frictionFactor) / 2;
  const steer = nextAssistedSteer({ state, input: input.input, body, dynamics, aheadSpeed, sideSpeed, surfaceFrictionFactor, dtSeconds });
  const result = stepDriveDynamics({
    dynamics,
    controls: input.input,
    surface: {
      frictionFactors: [frontSurface.frictionFactor, rearSurface.frictionFactor],
      rollingResistanceFactors: [frontSurface.rollingResistanceFactor, rearSurface.rollingResistanceFactor],
    },
    motion: {
      aheadSpeedMetersPerSecond: aheadSpeed,
      sideSpeedMetersPerSecond: sideSpeed,
      yawRateRadiansPerSecond: state.yawRateRadiansPerSecond,
      steerAngleRadians: steer,
      gearIndex: state.gearIndex,
      previousLongitudinalAccelerationMetersPerSecondSquared: state.previousLongitudinalAccelerationMetersPerSecondSquared,
      previousLateralAccelerationMetersPerSecondSquared: state.previousLateralAccelerationMetersPerSecondSquared,
    },
    dtSeconds,
  });
  const ahead = aheadSpeedOnGround(result.aheadSpeedMetersPerSecond, input.groundOf(state.x, state.z, state.heading, body.wheelbase), dtSeconds);
  // The velocity is rebuilt at the OLD heading and the body turns afterwards: that change of frame is the `v·r`/`u·r` coupling.
  const vx = fx * ahead + lx * result.sideSpeedMetersPerSecond;
  const vz = fz * ahead + lz * result.sideSpeedMetersPerSecond;
  return collide(
    {
      x: state.x + vx * dtSeconds,
      z: state.z + vz * dtSeconds,
      heading: state.heading + result.yawRateRadiansPerSecond * dtSeconds,
      vx,
      vz,
      steer,
      yawRateRadiansPerSecond: result.yawRateRadiansPerSecond,
      gearIndex: result.gearIndex,
      previousLongitudinalAccelerationMetersPerSecondSquared: result.longitudinalAccelerationMetersPerSecondSquared,
      previousLateralAccelerationMetersPerSecondSquared: result.lateralAccelerationMetersPerSecondSquared,
      engineRevolutionsPerMinute: result.engineRevolutionsPerMinute,
      gripUtilization: result.gripUtilization,
      slipping: result.slipping,
    },
    body,
    walls,
    dtSeconds,
  );
}

/** One physics step. Dynamics when the body has them, the arcade model otherwise. */
export function stepDrive(request: StepDriveInput): DriveState {
  const input = { ...request, dtSeconds: request.dtSeconds ?? PHYSICS_STEP, surfaceOf: request.surfaceOf ?? surfaceAt, groundOf: request.groundOf ?? groundHeightAtAxles };
  return input.body.dynamics ? stepDynamic(input, input.body.dynamics) : stepArcade(input);
}
