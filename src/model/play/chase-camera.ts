// Racing-game chase camera (ADR-16): a critically damped spring on the heading, looking where the car is going,
// pulling back and widening with speed, with free look that recentres. Pure: previous state + car + dt → camera.

export interface ChaseCar {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly vx: number;
  readonly vz: number;
}

export interface ChaseLook {
  /** Mouse look offsets in radians, and whether the user is dragging right now. */
  readonly yaw: number;
  readonly pitch: number;
  readonly dragging: boolean;
}

export interface ChaseState {
  readonly yaw: number;
  readonly yawVelocity: number;
  /** Smoothed 0..1 share of top speed: drives distance, look-ahead and field of view. */
  readonly pace: number;
  readonly paceVelocity: number;
  /** Smoothed ground height, so bumps do not shake the view. */
  readonly height: number;
  readonly look: ChaseLook;
  /** Seconds since the user last dragged. */
  readonly idle: number;
}

export interface ChaseView {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

const YAW_SMOOTH_SECONDS = 0.32;
const PACE_SMOOTH_SECONDS = 0.55;
const RECENTRE_AFTER_SECONDS = 1.2;
const FAST = 28;
/** Below this forward speed (m/s) the camera stays behind the nose; above it, leans toward the motion. */
const LEAN_SPEED = 4;

const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/**
 * Critically damped spring (Game Programming Gems 4, 1.10): starts gently, never overshoots and gives the same
 * path at any frame rate. Returns [value, velocity].
 */
export function smoothDamp(current: number, target: number, velocity: number, smoothTime: number, dt: number): [number, number] {
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dt;
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}

export function startChase(car: ChaseCar): ChaseState {
  return { yaw: car.heading, yawVelocity: 0, pace: 0, paceVelocity: 0, height: car.y, look: { yaw: 0, pitch: 0, dragging: false }, idle: RECENTRE_AFTER_SECONDS };
}

export function updateChase(state: ChaseState, car: ChaseCar, look: ChaseLook, dt: number, followHeading = true): ChaseState {
  const ahead = car.vx * Math.sin(car.heading) + car.vz * Math.cos(car.heading);
  // In a drift the nose and the motion differ: the camera sits between them, which is what shows the slide.
  const lean = ahead > LEAN_SPEED ? wrap(Math.atan2(car.vx, car.vz) - car.heading) * 0.5 : 0;
  const wanted = followHeading ? state.yaw + wrap(car.heading + lean - state.yaw) : state.yaw;
  const [yaw, yawVelocity] = smoothDamp(state.yaw, wanted, state.yawVelocity, YAW_SMOOTH_SECONDS, dt);
  const [pace, paceVelocity] = smoothDamp(state.pace, Math.min(1, Math.hypot(car.vx, car.vz) / FAST), state.paceVelocity, PACE_SMOOTH_SECONDS, dt);
  const idle = look.dragging ? 0 : state.idle + dt;
  const back = !look.dragging && idle > RECENTRE_AFTER_SECONDS ? 1 - Math.exp(-3 * dt) : 0;
  return {
    yaw,
    yawVelocity,
    pace,
    paceVelocity,
    height: mix(state.height, car.y, 1 - Math.exp(-6 * dt)),
    look: { yaw: mix(wrap(look.yaw), 0, back), pitch: mix(look.pitch, 0, back), dragging: look.dragging },
    idle,
  };
}

export function chaseView(state: ChaseState, car: ChaseCar): ChaseView {
  const heading = state.yaw + state.look.yaw;
  const [fx, fz] = [Math.sin(heading), Math.cos(heading)];
  const distance = mix(8, 9.5, state.pace);
  const elevation = Math.min(1.2, Math.max(0.05, 0.36 + state.look.pitch));
  // Looks down the road ahead, unless the user turned to look around the car.
  const reach = mix(3, 6.5, state.pace) * Math.max(0, Math.cos(state.look.yaw));
  return {
    position: [car.x - fx * distance * Math.cos(elevation), state.height + 0.6 + distance * Math.sin(elevation), car.z - fz * distance * Math.cos(elevation)],
    target: [car.x + fx * reach, state.height + 1, car.z + fz * reach],
    fov: mix(52, 66, state.pace),
  };
}
