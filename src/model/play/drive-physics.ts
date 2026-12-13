// Arcade driving on the play circuit (ADR-18). Pure and deterministic: state + input + time step → state.
import type { AssetMetadata, AxisConvention } from '../assets/contract';
import { TRACK_BUMPS, type TrackBump, type TrackPoint } from './track';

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
}

export interface DriveBody {
  readonly wheelbase: number;
  readonly halfLength: number;
  readonly halfWidth: number;
  /** Maximum front inner wheel angle in radians, read from the asset's `wheel-steer` pivot limits. */
  readonly maxSteerRadians: number;
}

export const PHYSICS_STEP = 1 / 120;
/** Barriers are centered on the wall lines: the car stops at their face, half a thickness before. */
export const BARRIER_THICKNESS = 0.5;
/** Speed bump profile: a smooth hump this long (travel direction) and high. */
export const BUMP_LENGTH = 3.2;
export const BUMP_HEIGHT = 0.16;
/** Extra drag (m/s²) while a wheel axle is on a bump. */
const BUMP_DRAG = 2.2;
const GRAVITY = 9.81;

/** Height of the ground at (x, z): zero except on a speed bump. */
export function groundHeight(x: number, z: number, bumps: readonly TrackBump[] = TRACK_BUMPS): number {
  for (const bump of bumps) {
    const along = (x - bump.x) * Math.sin(bump.heading) + (z - bump.z) * Math.cos(bump.heading);
    const across = (x - bump.x) * Math.cos(bump.heading) - (z - bump.z) * Math.sin(bump.heading);
    if (Math.abs(along) < BUMP_LENGTH / 2 && Math.abs(across) < bump.span / 2) {
      return (BUMP_HEIGHT / 2) * (1 + Math.cos((along / BUMP_LENGTH) * Math.PI * 2));
    }
  }
  return 0;
}

/** Ground under the two axles: body height and slope (rise over wheelbase, positive nose up). */
export function rideHeight(x: number, z: number, heading: number, wheelbase: number): { readonly height: number; readonly slope: number } {
  const [dx, dz] = [(Math.sin(heading) * wheelbase) / 2, (Math.cos(heading) * wheelbase) / 2];
  const front = groundHeight(x + dx, z + dz);
  const rear = groundHeight(x - dx, z - dz);
  return { height: (front + rear) / 2, slope: (front - rear) / wheelbase };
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

/** Physics size of a car, read from its asset (any forward axis, pivot mode or scale). */
export function driveBodyOf(metadata: Pick<AssetMetadata, 'bounds' | 'pivots' | 'axes'>): DriveBody {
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
      for (let index = 0; index < wall.length; index += 1) {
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

export function stepDrive(
  state: DriveState,
  input: DriveInput,
  body: DriveBody,
  walls: readonly (readonly TrackPoint[])[],
  dt: number = PHYSICS_STEP,
): DriveState {
  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  // Left of the car, in the same convention as the wheel steering (+ = toward +X when facing +Z).
  const lx = fz;
  const lz = -fx;
  let ahead = state.vx * fx + state.vz * fz;
  let side = state.vx * lx + state.vz * lz;

  if (input.brake) {
    if (ahead > 0.3) ahead = Math.max(0, ahead - BRAKE * dt);
    else ahead = Math.max(-REVERSE_TOP, ahead - REVERSE * dt);
  } else if (input.throttle) {
    ahead += (ahead < 0 ? BRAKE : ENGINE * Math.max(0, 1 - ahead / TOP_SPEED)) * dt;
  }
  if (input.handbrake) ahead = slow(ahead, HANDBRAKE * dt);
  const ride = rideHeight(state.x, state.z, state.heading, body.wheelbase);
  if (ride.height > 0) {
    // Climbing slows, descending gives some of it back; the hump itself costs a little.
    ahead -= GRAVITY * ride.slope * dt;
    ahead = slow(ahead, BUMP_DRAG * dt);
  }
  ahead = slow(ahead, (ROLLING_DRAG + AIR_DRAG * ahead * ahead) * dt);
  side *= Math.exp(-(input.handbrake ? HANDBRAKE_GRIP : GRIP) * dt);

  const range = body.maxSteerRadians / (1 + (ahead / STEER_FADE_SPEED) ** 2);
  const wanted = (Number(input.left) - Number(input.right)) * range;
  const steer = state.steer + Math.max(-STEER_RATE * dt, Math.min(STEER_RATE * dt, wanted - state.steer));
  const turn = ((ahead * Math.tan(steer)) / body.wheelbase) * (input.handbrake ? 1.5 : 1);

  // Velocity keeps its world direction while the body turns: that difference is the slip the grip eats next step.
  const vx = fx * ahead + lx * side;
  const vz = fz * ahead + lz * side;
  return collide({ x: state.x + vx * dt, z: state.z + vz * dt, heading: state.heading + turn * dt, vx, vz, steer }, body, walls, dt);
}
