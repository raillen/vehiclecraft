// The Pirulito circuit (ADR-27): a closed lap around Praça Sete, replacing the open street square as the
// driving map. Pure geometry, no rendering: a closed Catmull-Rom centreline through hand-placed control
// points, resampled evenly, with its edges, kerbs and collision walls derived from it. The Pirulito obelisk
// stands at the origin (Praça Sete), inside the infield. The lap is not a plain oval: from the east side it
// stretches south-east along Avenida Afonso Pena — the real BHMap ground there falls about 6.5 m to the
// hairpin at the far end (sampled height at the apex ≈ −6 m) — and climbs the parallel return leg back
// toward the square, so the lap has a genuine descent, a tight hairpin and a climb. The scene
// (rendering/play/circuit-scene.ts) drapes the asphalt on the same samples, and ground heights still come
// from the BHMap terrain (drive-physics groundHeight), so the elevation is the real ground, not painted on.
import type { TrackPoint } from './track-layout';

/** Asphalt width of the lap. */
export const CIRCUIT_WIDTH_METERS = 13;
/** Painted kerb strip outside each asphalt edge; the inner collision wall sits on the kerb's outer line. */
export const CIRCUIT_KERB_WIDTH_METERS = 1.4;
/** The outer guardrail stands this far beyond the outer kerb, and the outer collision wall on its line. */
export const CIRCUIT_GUARDRAIL_OFFSET_METERS = 0.8;
/** Centreline samples taken from each control segment; denser keeps nearest-sample lap tracking smooth. */
const SAMPLES_PER_CONTROL_SEGMENT = 36;
/** Where the Pirulito stands: Praça Sete, the terrain origin of the BHMap slice. */
export const CIRCUIT_PIRULITO_POSITION: TrackPoint = [0, 0];
/**
 * Control points of the lap in driving order (x east, z south), about 885 m: east curve, the Afonso Pena
 * descent heading south-east, a 40 m-radius hairpin arc at the far end (points every 45° so the spline
 * follows the arc), the climbing return leg, then a sweep west and north back to the east curve. Keep every
 * turn radius above ~20 m so the 13 m width never folds on the inside edge.
 */
const CONTROL_POINTS: readonly TrackPoint[] = [
  [105, 45],
  [155, 99],
  [192, 136],
  [204, 164],
  [192, 192],
  [164, 204],
  [136, 192],
  [99, 155],
  [62, 98],
  [10, 80],
  [-55, 60],
  [-95, 15],
  [-85, -50],
  [-35, -80],
  [30, -72],
  [70, -46],
  [88, -5],
];
/** The start/finish line stands on the Afonso Pena climb back toward Praça Sete, at the nearest sample. */
const START_REFERENCE_POINT: TrackPoint = [88, 122];

interface CircuitSample {
  readonly center: TrackPoint;
  readonly tangent: readonly [number, number];
  readonly outwardNormal: readonly [number, number];
}

const catmullRomPoint = (pointBefore: TrackPoint, pointStart: TrackPoint, pointEnd: TrackPoint, pointAfter: TrackPoint, fraction: number): TrackPoint => {
  const fractionSquared = fraction * fraction;
  const fractionCubed = fractionSquared * fraction;
  const axis = (before: number, start: number, end: number, after: number): number =>
    0.5 * (2 * start + (-before + end) * fraction + (2 * before - 5 * start + 4 * end - after) * fractionSquared + (-before + 3 * start - 3 * end + after) * fractionCubed);
  return [
    axis(pointBefore[0], pointStart[0], pointEnd[0], pointAfter[0]),
    axis(pointBefore[1], pointStart[1], pointEnd[1], pointAfter[1]),
  ];
};

function buildSamples(): readonly CircuitSample[] {
  const dense: TrackPoint[] = [];
  CONTROL_POINTS.forEach((pointStart, index) => {
    const pointBefore = CONTROL_POINTS[(index + CONTROL_POINTS.length - 1) % CONTROL_POINTS.length] as TrackPoint;
    const pointEnd = CONTROL_POINTS[(index + 1) % CONTROL_POINTS.length] as TrackPoint;
    const pointAfter = CONTROL_POINTS[(index + 2) % CONTROL_POINTS.length] as TrackPoint;
    for (let sample = 0; sample < SAMPLES_PER_CONTROL_SEGMENT; sample += 1) {
      dense.push(catmullRomPoint(pointBefore, pointStart, pointEnd, pointAfter, sample / SAMPLES_PER_CONTROL_SEGMENT));
    }
  });
  const sampleCount = dense.length;
  const nearestToStart = dense.reduce(
    (nearest, point, index) => {
      const distance = Math.hypot(point[0] - START_REFERENCE_POINT[0], point[1] - START_REFERENCE_POINT[1]);
      return distance < nearest.distance ? { index, distance } : nearest;
    },
    { index: 0, distance: Number.POSITIVE_INFINITY },
  );
  const ordered = dense.map((_, index) => dense[(nearestToStart.index + index) % sampleCount] as TrackPoint);
  // Outward is a fixed rotational side of the tangent, chosen once from the polygon's signed area. (Picking
  // the side per sample by "away from the Pirulito" flips on the Afonso Pena legs, whose tangents run
  // near-radial to the origin, twisting the edges there.)
  const signedAreaDoubled = ordered.reduce((total, point, index) => {
    const next = ordered[(index + 1) % sampleCount] as TrackPoint;
    return total + point[0] * next[1] - next[0] * point[1];
  }, 0);
  return ordered.map((center, index) => {
    const previous = ordered[(index + sampleCount - 1) % sampleCount] as TrackPoint;
    const next = ordered[(index + 1) % sampleCount] as TrackPoint;
    const rawTangent: readonly [number, number] = [next[0] - previous[0], next[1] - previous[1]];
    const tangentLength = Math.hypot(rawTangent[0], rawTangent[1]) || 1;
    const tangent: readonly [number, number] = [rawTangent[0] / tangentLength, rawTangent[1] / tangentLength];
    const outwardNormal: readonly [number, number] = signedAreaDoubled > 0 ? [tangent[1], -tangent[0]] : [-tangent[1], tangent[0]];
    return { center, tangent, outwardNormal };
  });
}

const SAMPLES = buildSamples();

const offsetFromCenter = (sample: CircuitSample, outwardMeters: number): TrackPoint => [
  sample.center[0] + sample.outwardNormal[0] * outwardMeters,
  sample.center[1] + sample.outwardNormal[1] * outwardMeters,
];

/** Centreline samples in driving order; sample 0 is the start/finish line. */
export const CIRCUIT_CENTERLINE: readonly TrackPoint[] = SAMPLES.map((sample) => sample.center);
/** Unit tangents at each centreline sample, in driving order. */
export const CIRCUIT_TANGENTS: readonly (readonly [number, number])[] = SAMPLES.map((sample) => sample.tangent);
/** Unit normals at each sample pointing away from the Pirulito (out of the infield). */
export const CIRCUIT_OUTWARD_NORMALS: readonly (readonly [number, number])[] = SAMPLES.map((sample) => sample.outwardNormal);
export const CIRCUIT_SAMPLE_COUNT = SAMPLES.length;
export const CIRCUIT_HALF_WIDTH_METERS = CIRCUIT_WIDTH_METERS / 2;
/** Asphalt edges: centreline ± half width along the outward normal. */
export const CIRCUIT_INNER_EDGE: readonly TrackPoint[] = SAMPLES.map((sample) => offsetFromCenter(sample, -CIRCUIT_HALF_WIDTH_METERS));
export const CIRCUIT_OUTER_EDGE: readonly TrackPoint[] = SAMPLES.map((sample) => offsetFromCenter(sample, CIRCUIT_HALF_WIDTH_METERS));
/** Outer lines of the kerbs: asphalt edge plus the kerb width, on both sides. */
export const CIRCUIT_INNER_KERB_EDGE: readonly TrackPoint[] = SAMPLES.map((sample) => offsetFromCenter(sample, -CIRCUIT_HALF_WIDTH_METERS - CIRCUIT_KERB_WIDTH_METERS));
export const CIRCUIT_OUTER_KERB_EDGE: readonly TrackPoint[] = SAMPLES.map((sample) => offsetFromCenter(sample, CIRCUIT_HALF_WIDTH_METERS + CIRCUIT_KERB_WIDTH_METERS));
/** The guardrail line outside the outer kerb; the outer collision wall sits on it. */
export const CIRCUIT_GUARDRAIL_LINE: readonly TrackPoint[] = SAMPLES.map((sample) =>
  offsetFromCenter(sample, CIRCUIT_HALF_WIDTH_METERS + CIRCUIT_KERB_WIDTH_METERS + CIRCUIT_GUARDRAIL_OFFSET_METERS),
);
/** Collision rings for the car: the inner kerb line inside, the guardrail line outside. Closed rings. */
export const CIRCUIT_WALLS: readonly (readonly TrackPoint[])[] = [CIRCUIT_INNER_KERB_EDGE, CIRCUIT_GUARDRAIL_LINE];

const PERIMETER_METERS = SAMPLES.reduce((total, sample, index) => {
  const next = SAMPLES[(index + 1) % SAMPLES.length] as CircuitSample;
  return total + Math.hypot(next.center[0] - sample.center[0], next.center[1] - sample.center[1]);
}, 0);
export const CIRCUIT_LENGTH_METERS = PERIMETER_METERS;

const START_SAMPLE = SAMPLES[0] as CircuitSample;
/** Spawn point: on the start/finish line, heading along the tangent (heading 0 = +Z, π/2 = +X). */
export const CIRCUIT_START = {
  x: START_SAMPLE.center[0],
  z: START_SAMPLE.center[1],
  heading: Math.atan2(START_SAMPLE.tangent[0], START_SAMPLE.tangent[1]),
} as const;

/** Index of the centreline sample nearest a world point (brute force; a few hundred samples). */
export function nearestCircuitSampleIndex(x: number, z: number): number {
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  SAMPLES.forEach((sample, index) => {
    const distance = Math.hypot(sample.center[0] - x, sample.center[1] - z);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}

/** Signed steps from one sample to the next around the loop, wrapped to the shorter way round. */
export function circuitSampleDelta(previousIndex: number, nextIndex: number, sampleCount: number): number {
  let delta = nextIndex - previousIndex;
  if (delta > sampleCount / 2) delta -= sampleCount;
  if (delta < -sampleCount / 2) delta += sampleCount;
  return delta;
}
