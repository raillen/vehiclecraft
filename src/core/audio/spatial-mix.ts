// Where the exhaust sits against the listener (ADR-23 spatialisation): pure pan/gain math shared by the
// player (which applies it to StereoPanner/Gain nodes) and the tests. No DOM, no Web Audio types here.
export interface SpatialVector {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SpatialMix {
  readonly pan: number;
  readonly gain: number;
}

const MAXIMUM_PAN = 0.75;
const DISTANCE_GAIN_METERS = 14;
const MINIMUM_SPATIAL_GAIN = 0.3;

/** Pan/gain of a source heard from a listener: sideways component of the direction, 1/(1+d/14) bounded below. */
export function spatialMixFor(source: SpatialVector | null, listener: SpatialVector, right: SpatialVector): SpatialMix {
  if (!source) return { pan: 0, gain: 1 };
  const dx = source.x - listener.x;
  const dy = source.y - listener.y;
  const dz = source.z - listener.z;
  const distance = Math.hypot(dx, dy, dz);
  if (distance < 1e-6) return { pan: 0, gain: 1 };
  const rightLength = Math.hypot(right.x, right.y, right.z);
  const sideComponent = rightLength > 0 ? (dx * right.x + dy * right.y + dz * right.z) / (distance * rightLength) : 0;
  return {
    pan: Math.max(-MAXIMUM_PAN, Math.min(MAXIMUM_PAN, sideComponent * MAXIMUM_PAN)),
    gain: Math.max(MINIMUM_SPATIAL_GAIN, 1 / (1 + distance / DISTANCE_GAIN_METERS)),
  };
}
