// Bounding region of a subset of parts, shared by inspection areas (core) and camera focus (ui).
import type { AssetPart, VectorTuple } from '../model/assets/contract';

export interface PartBoundsRegion {
  readonly center: VectorTuple;
  readonly radius: number;
  readonly minimum: VectorTuple;
  readonly maximum: VectorTuple;
}

const DEFAULT_MINIMUM_RADIUS_METERS = 0.28;

/** Union bounds of the parts matching `predicate`; radius is floored so tiny parts still frame sensibly. */
export function boundsForParts(
  parts: readonly AssetPart[],
  predicate: (part: AssetPart) => boolean,
  minimumRadiusMeters: number = DEFAULT_MINIMUM_RADIUS_METERS,
): PartBoundsRegion | null {
  let minimumX = Infinity;
  let minimumY = Infinity;
  let minimumZ = Infinity;
  let maximumX = -Infinity;
  let maximumY = -Infinity;
  let maximumZ = -Infinity;
  let foundAnyPart = false;

  for (const part of parts) {
    if (!predicate(part)) continue;
    const { min, max } = part.bounds;
    if (min[0] < minimumX) minimumX = min[0];
    if (min[1] < minimumY) minimumY = min[1];
    if (min[2] < minimumZ) minimumZ = min[2];
    if (max[0] > maximumX) maximumX = max[0];
    if (max[1] > maximumY) maximumY = max[1];
    if (max[2] > maximumZ) maximumZ = max[2];
    foundAnyPart = true;
  }

  if (!foundAnyPart) return null;
  const sizeX = maximumX - minimumX;
  const sizeY = maximumY - minimumY;
  const sizeZ = maximumZ - minimumZ;
  return {
    center: [(minimumX + maximumX) / 2, (minimumY + maximumY) / 2, (minimumZ + maximumZ) / 2],
    radius: Math.max(minimumRadiusMeters, Math.hypot(sizeX, sizeY, sizeZ) / 2),
    minimum: [minimumX, minimumY, minimumZ],
    maximum: [maximumX, maximumY, maximumZ],
  };
}
