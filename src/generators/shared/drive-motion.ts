// Choreography of the `drive` clip (ADR-17): weaves to one side and the other, runs straight, drifts through a
// half turn, drives back and turns round to park where it started, facing the way it started.
// Pure and deterministic: no inputs, a table of samples out. Paths are in meters for a 2.65 m wheelbase and are
// scaled to the car by the clip builder.

/** Wheelbase the plan was written for (a Lancer Evolution X). */
export const DRIVE_REFERENCE_WHEELBASE = 2.65;
/** Samples per second; no wheel turns half a revolution between two of them. */
export const DRIVE_KEY_RATE = 30;

/** Distance (m) of the weaving leg, and the lateral reach of each weave. */
const WEAVE_LENGTH = 36;
const WEAVE_REACH = 2;
const STRAIGHT_LENGTH = 8;
const TURN_RADIUS = 7;
const DEGREES_PER_HALF_TURN = 180;
const DRIFT_SLIP = (38 * Math.PI) / DEGREES_PER_HALF_TURN;
/** Target speeds (m/s) on each part of the route, and the push of the engine and brakes (m/s²). */
const SPEEDS = { weave: 8, straight: 12, drift: 10, back: 13, park: 8 } as const;
const ACCELERATE = 4;
const BRAKE = 6;
const STOP_BRAKE = 3;

type Point = readonly [x: number, y: number];

export interface DriveSample {
  /** Position of the car's center, meters from where it started: x ahead, y to the left. */
  readonly x: number;
  readonly y: number;
  /** Heading of the body, radians, unwrapped (a lap and a half-turn each way ends at 2π). */
  readonly yaw: number;
  /** Heading of the path; the body leads it by `slip` in the drift. */
  readonly heading: number;
  readonly slip: number;
  /** Front wheel angle, radians, positive to the left (opposite lock in the drift). */
  readonly steer: number;
  readonly speed: number;
  /** Meters rolled so far by a front and by a rear tire; the rears also spin up in the drift. */
  readonly rollFront: number;
  readonly rollRear: number;
}

export interface DrivePlan {
  readonly samples: readonly DriveSample[];
  readonly seconds: number;
  /** Total route length in meters. */
  readonly length: number;
}

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** The route as a dense polyline, with where each part starts (m along the route). */
function buildRoute(): { points: Point[]; starts: Record<'weave' | 'straight' | 'drift' | 'back' | 'park', number> } {
  const points: Point[] = [];
  const mark: number[] = [];
  const step = 0.02;
  const centerX = WEAVE_LENGTH + STRAIGHT_LENGTH;
  // Two lateral weaves, left then right, that start and end parallel to the route.
  const weaveAt = (x: number): number => {
    const u = x / WEAVE_LENGTH;
    return (WEAVE_REACH / 0.66) * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u) ** 2;
  };
  for (let x = 0; x < WEAVE_LENGTH; x += step) points.push([x, weaveAt(x)]);
  mark.push(points.length);
  for (let x = WEAVE_LENGTH; x < centerX; x += step) points.push([x, 0]);
  mark.push(points.length);
  // Half turn to the left around (centerX, R): starts at the bottom, heading east, ends at the top, heading west.
  for (let angle = -Math.PI / 2; angle < Math.PI / 2; angle += step / TURN_RADIUS) points.push([centerX + TURN_RADIUS * Math.cos(angle), TURN_RADIUS + TURN_RADIUS * Math.sin(angle)]);
  mark.push(points.length);
  for (let x = centerX; x > 0; x -= step) points.push([x, 2 * TURN_RADIUS]);
  mark.push(points.length);
  // Second half turn to the left around (0, R): back to the start, heading east again.
  for (let angle = Math.PI / 2; angle < (3 * Math.PI) / 2; angle += step / TURN_RADIUS) points.push([TURN_RADIUS * Math.cos(angle), TURN_RADIUS + TURN_RADIUS * Math.sin(angle)]);
  points.push([0, 0]);
  const [straight, drift, back, park] = mark as [number, number, number, number];
  return { points, starts: { weave: 0, straight, drift, back, park } };
}

export function clampSteerDegrees(degrees: number, limits: readonly [number, number]): number {
  return Math.max(limits[0], Math.min(limits[1], degrees));
}

export function planDrive(maxSteerDegrees?: number): DrivePlan {
  const { points, starts } = buildRoute();
  const along: number[] = [0];
  for (let index = 1; index < points.length; index += 1) {
    const [ax, ay] = points[index - 1] as Point;
    const [bx, by] = points[index] as Point;
    along.push((along[index - 1] ?? 0) + Math.hypot(bx - ax, by - ay));
  }
  const length = along[along.length - 1] ?? 0;
  const partStart = (key: keyof typeof starts): number => along[starts[key]] ?? 0;
  // Unwrapped path heading: +π after each half turn.
  const heading: number[] = [];
  let turned = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [ax, ay] = points[index] as Point;
    const [bx, by] = (points[index + 1] ?? points[index]) as Point;
    const raw = index === points.length - 1 ? (heading[index - 1] ?? 0) : Math.atan2(by - ay, bx - ax);
    turned = index === 0 ? raw : turned + Math.atan2(Math.sin(raw - turned), Math.cos(raw - turned));
    heading.push(turned);
  }
  // Both ends close the lap exactly: parked facing the way it started.
  heading[0] = 0;
  heading[heading.length - 1] = 2 * Math.PI;
  const window = 25;
  const curvature = (index: number): number => {
    const from = Math.max(0, index - window);
    const to = Math.min(points.length - 1, index + window);
    return ((heading[to] ?? 0) - (heading[from] ?? 0)) / Math.max(1e-6, (along[to] ?? 0) - (along[from] ?? 0));
  };

  const targetSpeed = (s: number): number => {
    const part = s < partStart('straight') ? SPEEDS.weave : s < partStart('drift') ? SPEEDS.straight : s < partStart('back') ? SPEEDS.drift : s < partStart('park') ? SPEEDS.back : SPEEDS.park;
    // Brake so as to stop right at the end of the route.
    return Math.min(part, Math.sqrt(2 * STOP_BRAKE * Math.max(0, length - s)));
  };
  const driftSlip = (s: number): number => {
    const sigma = (s - partStart('drift')) / (partStart('back') - partStart('drift'));
    return sigma <= 0 || sigma >= 1 ? 0 : DRIFT_SLIP * smoothstep(0, 0.18, sigma) * smoothstep(0, 0.25, 1 - sigma);
  };

  const maxSteerRadians = maxSteerDegrees === undefined ? Infinity : (Math.max(0, maxSteerDegrees) * Math.PI) / DEGREES_PER_HALF_TURN;
  const samples: DriveSample[] = [];
  const dt = 1 / 240;
  let s = 0;
  let speed = 0;
  let index = 0;
  let rollFront = 0;
  let rollRear = 0;
  for (let tick = 0; s < length - 0.02 || speed > 0.05; tick += 1) {
    while (index < points.length - 1 && (along[index + 1] ?? 0) <= s) index += 1;
    if (tick % (240 / DRIVE_KEY_RATE) === 0) {
      const [x, y] = points[index] as Point;
      const slip = driftSlip(s);
      const lock = Math.atan(DRIVE_REFERENCE_WHEELBASE * curvature(index)) - 1.1 * slip;
      samples.push({
        x, y, heading: heading[index] ?? 0, yaw: (heading[index] ?? 0) + slip, slip,
        steer: Math.max(-maxSteerRadians, Math.min(maxSteerRadians, lock)), speed, rollFront, rollRear,
      });
    }
    const wanted = targetSpeed(s);
    speed = Math.min(Math.max(0, speed + Math.max(-BRAKE * dt, Math.min(ACCELERATE * dt, wanted - speed))), Math.max(wanted, 0.0001) + 1);
    s += speed * dt;
    rollFront += speed * dt;
    rollRear += speed * dt * (1 + (0.5 * driftSlip(s)) / DRIFT_SLIP);
    // The brake curve only creeps to the end: park the last few centimeters.
    if (length - s < 0.02 || (speed < 0.05 && length - s < 0.4)) break;
  }
  // Last sample: exactly home, facing the way it started, stopped.
  samples.push({ x: 0, y: 0, heading: 2 * Math.PI, yaw: 2 * Math.PI, slip: 0, steer: 0, speed: 0, rollFront, rollRear });
  return { samples, seconds: (samples.length - 1) / DRIVE_KEY_RATE, length };
}

export const DRIVE_PLAN = planDrive();
export const DRIVE_SECONDS = DRIVE_PLAN.seconds;
