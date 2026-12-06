// Motion of the `drive` clip (ADR-15): the vehicle pulls away, drives a full circle and brakes back at home.
// Pure and deterministic: time in, fraction of the lap out.

export const DRIVE_SECONDS = 8;

/**
 * Distance covered (0..1) at `progress` (0..1) of the lap. Must start at 0, end at 1 and never go back.
 * Today it accelerates and brakes symmetrically (smoothstep); change this to alter the feel of the launch.
 */
export function launchCurve(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

/** Fraction of the lap driven at `seconds`. */
export function driveProgress(seconds: number): number {
  return launchCurve(Math.min(1, Math.max(0, seconds / DRIVE_SECONDS)));
}
