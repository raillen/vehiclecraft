// The play city (ADR-18, ADR-26): a 700 m square of downtown Belo Horizonte centred on Praça Sete, from the
// city's BHMap survey. World X = east, world Z = south, origin at Praça Sete; scripts/generate-track.ts writes the
// curbs, medians, boundary, start, terrain, street-light and traffic-light points and lane markings into
// track-layout.ts and the buildings into track-buildings.ts.
// Every street is open, and the car stays on it: inside a curb ring is sidewalk and inside a median is grass, so
// both are walls, as are the buildings. Where a street runs out of the square a barrier stands half a block
// (50 m) inside the edge, closing that street before the drivable square ends.
import { segmentsAcross } from './ring-index';
import { TRACK_BUILDINGS } from './track-buildings';
import { TRACK_BOUNDARY, TRACK_CURBS, TRACK_MEDIANS, type TrackPoint } from './track-layout';

export {
  TRACK_BOUNDARY,
  TRACK_BUMPS,
  TRACK_CURBS,
  TRACK_LANE_MARKINGS,
  TRACK_MEDIANS,
  TRACK_START,
  TRACK_STREET_LIGHT_POINTS,
  TRACK_TERRAIN,
  TRACK_TRAFFIC_LIGHT_POINTS,
  type TrackBump,
  type TrackPoint,
} from './track-layout';

const footprintRing = (footprint: readonly number[]): TrackPoint[] =>
  Array.from({ length: footprint.length / 2 }, (_, index): TrackPoint => [footprint[index * 2] ?? 0, footprint[index * 2 + 1] ?? 0]);

const buildingRings: readonly (readonly TrackPoint[])[] = TRACK_BUILDINGS.map(({ footprint }) => footprintRing(footprint));

/** Surface kinds the car can be over; each carries the factors the driving dynamics multiply in. */
export type TrackSurfaceKind = 'asphalt' | 'sidewalk' | 'grass';

export interface TrackSurface {
  readonly kind: TrackSurfaceKind;
  /** Share of the tire's asphalt friction coefficient this surface keeps. */
  readonly frictionFactor: number;
  /** Multiplier of the tire rolling resistance coefficient (off-road drag). */
  readonly rollingResistanceFactor: number;
}

// Provenance (deep research 13/12/2026, docs/research/fisica-veicular.md): factors are ratios to dry
// asphalt (peak μ 0.90, dossie). Sidewalk: broom-finished concrete or Portuguese stone → 1.0, Crr 0.012 → 1.3
// (design-range). Grass: sliding μ 0.38 on short rye-grass measured with an instrumented car (Cenek et al.,
// dossie) → 0.42, Crr 0.050 → 6 (design-range).
const SURFACES: Readonly<Record<TrackSurfaceKind, TrackSurface>> = {
  asphalt: { kind: 'asphalt', frictionFactor: 1, rollingResistanceFactor: 1 },
  sidewalk: { kind: 'sidewalk', frictionFactor: 1, rollingResistanceFactor: 1.3 },
  grass: { kind: 'grass', frictionFactor: 0.42, rollingResistanceFactor: 6 },
};

/** Even-odd ray cast toward +X: is (x, z) inside the ring? Only segments spanning z can cross the ray. */
export function insideRing(x: number, z: number, ring: readonly TrackPoint[]): boolean {
  let inside = false;
  for (const segment of segmentsAcross(ring, z)) {
    const [xi, zi] = ring[segment] as TrackPoint;
    const [xj, zj] = ring[(segment + 1) % ring.length] as TrackPoint;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The surface under a point. Rings are tested one by one and joined (inside any curb ring is sidewalk), never
 * even-odd across rings: a plaza curb inside a park curb is still sidewalk, not a hole of street.
 */
export function surfaceAt(x: number, z: number): TrackSurface {
  if (TRACK_MEDIANS.some((ring) => insideRing(x, z, ring))) return SURFACES.grass;
  if (TRACK_CURBS.some((ring) => insideRing(x, z, ring))) return SURFACES.sidewalk;
  return SURFACES.asphalt;
}

/** How far inside the square every street-closing barrier stands: half a downtown block (~100 m). */
export const TRACK_STREET_BARRIER_INSET_METERS = 50;
/** Along-edge sampling step when looking for the streets that leave the square. */
const BARRIER_EDGE_SAMPLE_METERS = 2;
/** Narrowest gap at the edge that still counts as a street worth closing. */
const BARRIER_MINIMUM_STREET_WIDTH_METERS = 8;
/** Barrier ends reach this far past the street gap, into the corner curb, so no gap is left beside a barrier. */
const BARRIER_END_OVERLAP_METERS = 4;
/** The inward walk follows a bending street in steps of this length, searching this far along the edge each step. */
const BARRIER_WALK_STEP_METERS = 5;
const BARRIER_WALK_SEARCH_METERS = 24;
/**
 * Diagonals that bend away from the inward normal (the avenues at the corners) can leave the walk before the
 * full inset; the last asphalt centre found closes the street where it was lost, provided the walk got this far.
 */
const BARRIER_WALK_MINIMUM_DEPTH_METERS = 15;
/** Two edge runs that belong to one avenue converge on the same crossing; midpoints this close count as one barrier. */
const BARRIER_DEDUPE_DISTANCE_METERS = 14;

const isStreetAtEdge = (x: number, z: number): boolean =>
  surfaceAt(x, z).kind === 'asphalt' && !buildingRings.some((ring) => insideRing(x, z, ring));

/** The barrier closing one street gap along one edge of the square, inset toward the centre. */
function barrierSegmentsAlongEdge(from: TrackPoint, to: TrackPoint): (readonly TrackPoint[])[] {
  const edgeLength = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const direction: TrackPoint = [(to[0] - from[0]) / edgeLength, (to[1] - from[1]) / edgeLength];
  const middle: TrackPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  // The inward normal points back toward Praça Sete (the origin).
  const inwardCandidate: TrackPoint = [-direction[1], direction[0]];
  const inward: TrackPoint =
    inwardCandidate[0] * -middle[0] + inwardCandidate[1] * -middle[1] > 0 ? inwardCandidate : [-inwardCandidate[0], -inwardCandidate[1]];
  const pointAt = (alongMeters: number): TrackPoint => {
    const clamped = Math.min(edgeLength, Math.max(0, alongMeters));
    return [from[0] + direction[0] * clamped, from[1] + direction[1] * clamped];
  };
  const pointInsideAt = (alongMeters: number, depthMeters: number): TrackPoint => {
    const [x, z] = pointAt(alongMeters);
    return [x + inward[0] * depthMeters, z + inward[1] * depthMeters];
  };
  /**
   * The street's own path inward: streets bend (the diagonal avenues), so the barrier centre walks inward in
   * short steps, each time staying on the asphalt closest to where it already is, until it stands the full
   * inset inside. A street that bends away faster than the walk can follow (the corner avenues) is closed at
   * the last asphalt centre found instead of being left open at the edge.
   */
  const streetCentreInside = (centreAlongMeters: number): TrackPoint | undefined => {
    let currentAlong = centreAlongMeters;
    let centrePoint: TrackPoint | undefined;
    for (let depth = BARRIER_WALK_STEP_METERS; depth <= TRACK_STREET_BARRIER_INSET_METERS; depth += BARRIER_WALK_STEP_METERS) {
      let bestAlong: number | undefined;
      let bestOffset = Number.POSITIVE_INFINITY;
      for (let offset = -BARRIER_WALK_SEARCH_METERS; offset <= BARRIER_WALK_SEARCH_METERS; offset += BARRIER_EDGE_SAMPLE_METERS) {
        const candidateAlong = Math.min(edgeLength, Math.max(0, currentAlong + offset));
        const candidate = pointInsideAt(candidateAlong, depth);
        if (Math.abs(offset) < bestOffset && isStreetAtEdge(candidate[0], candidate[1])) {
          bestAlong = candidateAlong;
          bestOffset = Math.abs(offset);
          centrePoint = candidate;
        }
      }
      if (bestAlong === undefined) return depth >= BARRIER_WALK_MINIMUM_DEPTH_METERS ? centrePoint : undefined;
      currentAlong = bestAlong;
    }
    return centrePoint;
  };
  const sampleCount = Math.floor(edgeLength / BARRIER_EDGE_SAMPLE_METERS);
  const segments: (readonly TrackPoint[])[] = [];
  let streetRunStart: number | undefined;
  const closeRun = (endSample: number): void => {
    if (streetRunStart === undefined) return;
    const startMeters = streetRunStart * BARRIER_EDGE_SAMPLE_METERS;
    const endMeters = endSample * BARRIER_EDGE_SAMPLE_METERS;
    streetRunStart = undefined;
    if (endMeters - startMeters < BARRIER_MINIMUM_STREET_WIDTH_METERS) return;
    const centrePoint = streetCentreInside((startMeters + endMeters) / 2);
    if (centrePoint === undefined) return;
    const halfWidth = (endMeters - startMeters) / 2 + BARRIER_END_OVERLAP_METERS;
    segments.push([
      [centrePoint[0] - direction[0] * halfWidth, centrePoint[1] - direction[1] * halfWidth],
      [centrePoint[0] + direction[0] * halfWidth, centrePoint[1] + direction[1] * halfWidth],
    ]);
  };
  for (let sample = 0; sample <= sampleCount; sample += 1) {
    const [x, z] = pointAt(sample * BARRIER_EDGE_SAMPLE_METERS);
    if (isStreetAtEdge(x, z)) {
      streetRunStart ??= sample;
    } else {
      closeRun(sample - 1);
    }
  }
  closeRun(sampleCount);
  return segments;
}

const allStreetBarriers: readonly (readonly TrackPoint[])[] = TRACK_BOUNDARY.flatMap((from, index) =>
  barrierSegmentsAlongEdge(from, TRACK_BOUNDARY[(index + 1) % TRACK_BOUNDARY.length] as TrackPoint),
);

const barrierMidpointOf = (barrier: readonly TrackPoint[]): TrackPoint => {
  const from = barrier[0] as TrackPoint;
  const to = barrier[barrier.length - 1] as TrackPoint;
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
};

/**
 * One barrier segment across every street that leaves the square, half a block inside the edge (or where a
 * bending street was lost, see streetCentreInside). Edge runs belonging to one avenue converge on the same
 * crossing inside; duplicates within BARRIER_DEDUPE_DISTANCE_METERS of an earlier midpoint are dropped, so no
 * street gets two rows of boards a few metres apart.
 */
export const TRACK_STREET_BARRIERS: readonly (readonly TrackPoint[])[] = allStreetBarriers.filter(
  (barrier, index) =>
    !allStreetBarriers
      .slice(0, index)
      .some((earlier) => Math.hypot(barrierMidpointOf(barrier)[0] - barrierMidpointOf(earlier)[0], barrierMidpointOf(barrier)[1] - barrierMidpointOf(earlier)[1]) < BARRIER_DEDUPE_DISTANCE_METERS),
);

/**
 * What the car collides with: the edge of the square, every sidewalk and median ring (the car never climbs the
 * curb), every street barrier and every building footprint.
 */
export const TRACK_WALLS: readonly (readonly TrackPoint[])[] = [
  TRACK_BOUNDARY,
  ...TRACK_CURBS,
  ...TRACK_MEDIANS,
  ...TRACK_STREET_BARRIERS,
  ...buildingRings,
];
