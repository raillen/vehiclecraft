// Rotating parts (wheels, axles, gearbox, flywheel) must be spun up together with the car. Seen from the road, their
// inertia grows with the square of the overall ratio, so a car feels heavier in first gear than in top gear.
// Pure, no family: the straight-line run in `dyno.ts` divides the net force by `mass × factor`.
import type { ProvenanceLabel } from './mass';

export const ROTATING_MASS_PROVENANCE: ProvenanceLabel = 'design-range';

/**
 * Equivalent-mass factor for one gear: the car accelerates as if it weighed `massKilograms × factor`.
 * `overallRatio` is gear ratio × final drive (about 14,4 in a `medium` first gear and 3,1 in fifth); an electric uses 9,0.
 */
export function rotationalMassFactor(overallRatio: number): number {
  // TODO(human)
  void overallRatio;
  return 1;
}
