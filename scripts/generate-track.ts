// Generates src/model/play/track-layout.ts, the play circuit (ADR-18): a closed centripetal Catmull–Rom
// centerline through hand-placed control points, resampled until no segment turns more than a few degrees,
// then offset into the asphalt edges (constant half-width) and the gravel rings (narrowed only where another
// stretch or a tight turn leaves no room). Fails instead of writing when a ring would cross itself or another.
// Usage: npx tsx scripts/generate-track.ts
import { writeFileSync } from 'node:fs';

type Point = readonly [x: number, z: number];

const ARC_STEP_DEGREES = 20;

/** Control points along a circle, angles in degrees as atan2(z, x); increasing angles turn right. */
function arc(center: Point, radius: number, fromDegrees: number, toDegrees: number): Point[] {
  const steps = Math.max(1, Math.round(Math.abs(toDegrees - fromDegrees) / ARC_STEP_DEGREES));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = ((fromDegrees + ((toDegrees - fromDegrees) * step) / steps) * Math.PI) / 180;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)] as const;
  });
}

/**
 * Control polygon of the centerline in driving order, meters (world X = right of the reference drawing, Z = down).
 * Interlagos traced from docs/research/pista, scaled 1.25× over the 13/12 layout; the infield section was redrawn
 * as arcs so every two stretches that are not neighbors keep 30 m between centerlines (two asphalt half-widths,
 * two gravel bands and a strip of grass) and no turn is tighter than the edge offsets allow.
 */
const CONTROL_POINTS: readonly Point[] = [
  [49.3, -118.5], [34.7, -115.2], [21.1, -109.0], [7.8, -102.0], [-5.5, -95.0], [-18.7, -87.8], [-31.3, -79.8],
  [-42.5, -69.8], [-51.6, -58.0], [-60.5, -45.0], [-69.5, -31.5],
  // Start/finish straight (collinear down-left into Senna S).
  [-77.2, -19.2], [-84.9, -6.9], [-92.6, 5.4], [-100.3, 17.7], [-108.0, 30.0], [-114.5, 42.5],
  // S do Senna and Curva do Sol.
  [-117.8, 56.9], [-113.3, 71.0], [-105.3, 83.7], [-97.6, 96.5], [-88.0, 108.0], [-75.3, 115.8], [-60.6, 118.0],
  [-45.9, 115.1],
  // Reta Oposta, Descida do Lago.
  [-32.1, 109.3], [-18.7, 102.5], [-5.3, 95.8], [8.1, 89.1], [21.5, 82.4], [34.9, 75.6], [48.3, 68.8], [61.6, 62.0],
  [75.0, 55.2], [87.9, 47.6], [97.7, 36.5], [97.9, 21.8], [91.6, 8.2], [81.6, -2.9], [68.2, -9.2], [53.2, -10.3],
  [38.3, -9.1], [23.4, -7.5], [8.4, -6.4], [-6.6, -5.9],
  // Ferradura, Laranjinha, Pinheirinho, Bico de Pato and Mergulho as arcs (centers and radii in meters).
  ...arc([-18, -23], 16, 90, 219),
  [-26.6, -37.8],
  ...arc([-12.6, -26.5], 18, -141, -50),
  ...arc([8, -50], 14, 130, 0),
  [24, -64],
  ...arc([38, -66], 14, 180, 360),
  ...arc([66, -54], 14, 180, 90),
  // Junção and the climb back to the top.
  [78.7, -44.7], [93.6, -46.5], [108.0, -50.7], [117.8, -61.4], [116.2, -76.1],
  [108.5, -88.9], [97.7, -99.2], [85.2, -107.5], [71.7, -114.1], [57.3, -118.1],
];

const HALF_WIDTH_METERS = 9;
const GRAVEL_WIDTH_METERS = 5;
/** Grass left between two gravel bands that face each other. */
const GRASS_GAP_METERS = 2;
/** Narrowest edge radius on the inside of a turn, so an offset ring never folds. */
const MIN_EDGE_RADIUS_METERS = 3;
const MAX_TURN_PER_SEGMENT_RADIANS = (4 * Math.PI) / 180;
const MAX_SEGMENT_METERS = 5;
const MIN_SEGMENT_METERS = 0.75;
/** Each sample is spaced by the tightest radius this far around it, so spacing never jumps ahead of a corner. */
const RADIUS_WINDOW_METERS = 6;
const SPLINE_SAMPLES_PER_SPAN = 64;
/** Spacing of the polyline the tight turns are relaxed on, and the stencil (in points each way) that measures a radius. */
const RELAX_SPACING_METERS = 1;
const RADIUS_STENCIL = 2;
/** Points each side of a tight one that are relaxed with it. */
const RELAX_REACH = 6;
const RELAX_MAX_ITERATIONS = 40000;
/** Relaxation target over the fold limit, because the adaptive resampling measures radii a little differently. */
const RADIUS_MARGIN_METERS = 1;
/** Two samples closer than this along the track are the same stretch, not a neighbor across the grass. */
const SAME_STRETCH_METERS = 20;
/** A neighbor counts as "beside" a sample when it lies within this angle of the sample's normal. */
const BESIDE_CONE_RADIANS = Math.PI / 3;
/** Gravel width changes are spread over this length (each way) so the ring never kinks. */
const GRAVEL_SMOOTHING_METERS = 15;
const START_HINT: Point = [-101.5, 23.7];
const BUMP_HINTS: readonly Point[] = [[1.2, -98.5], [11.5, 87.4], [27.1, -7.9]];
const BUMP_SPAN_METERS = 2 * HALF_WIDTH_METERS - 1;
const OUTPUT_PATH = new URL('../src/model/play/track-layout.ts', import.meta.url);

const at = <T>(list: readonly T[], index: number): T => list[((index % list.length) + list.length) % list.length] as T;
const subtract = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const lengthOf = (v: Point): number => Math.hypot(v[0], v[1]);
const cross = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1];

/**
 * Closed uniform cubic B-spline: it does not pass through the control points but its curvature is continuous,
 * where an interpolating spline (Catmull–Rom) bunches the turning at each control point and folds the offsets.
 */
function sampleClosedSpline(controls: readonly Point[]): Point[] {
  const samples: Point[] = [];
  for (let span = 0; span < controls.length; span += 1) {
    const [p0, p1, p2, p3] = [at(controls, span - 1), at(controls, span), at(controls, span + 1), at(controls, span + 2)];
    for (let step = 0; step < SPLINE_SAMPLES_PER_SPAN; step += 1) {
      const t = step / SPLINE_SAMPLES_PER_SPAN;
      const weights = [(1 - t) ** 3, 3 * t ** 3 - 6 * t ** 2 + 4, -3 * t ** 3 + 3 * t ** 2 + 3 * t + 1, t ** 3];
      const [w0, w1, w2, w3] = weights as [number, number, number, number];
      samples.push([(w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0]) / 6, (w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1]) / 6]);
    }
  }
  return samples;
}

/** Evenly spaced points along a closed polyline. */
function resampleUniform(dense: readonly Point[], spacing: number): Point[] {
  const points: Point[] = [dense[0] as Point];
  let carried = 0;
  for (let index = 0; index < dense.length; index += 1) {
    const from = dense[index] as Point;
    const to = at(dense, index + 1);
    const segment = lengthOf(subtract(to, from));
    let along = spacing - carried;
    while (along <= segment) {
      points.push([from[0] + ((to[0] - from[0]) * along) / segment, from[1] + ((to[1] - from[1]) * along) / segment]);
      along += spacing;
    }
    carried = segment - (along - spacing);
  }
  if (lengthOf(subtract(points[points.length - 1] as Point, points[0] as Point)) < spacing / 2) points.pop();
  return points;
}

const circumradius = (a: Point, b: Point, c: Point): number => {
  const twiceArea = Math.abs(cross(subtract(b, a), subtract(c, a)));
  return twiceArea < 1e-12 ? Infinity : (lengthOf(subtract(b, a)) * lengthOf(subtract(c, b)) * lengthOf(subtract(a, c))) / (2 * twiceArea);
};

/**
 * Spreads every turn tighter than `minRadius` over a longer arc: Laplacian smoothing, but only around the tight
 * spots, so the rest of the traced shape stays put. Catmull–Rom bunches curvature at the control points; this
 * evens it out without hand-tuning each corner.
 */
function relaxTightTurns(points: readonly Point[], minRadius: number): Point[] {
  let current = [...points];
  for (let iteration = 0; iteration < RELAX_MAX_ITERATIONS; iteration += 1) {
    const tight = current.flatMap((point, index) => (circumradius(at(current, index - RADIUS_STENCIL), point, at(current, index + RADIUS_STENCIL)) < minRadius ? [index] : []));
    if (tight.length === 0) return current;
    const relaxed = new Set(tight.flatMap((index) => Array.from({ length: 2 * RELAX_REACH + 1 }, (_, offset) => (index + offset - RELAX_REACH + current.length) % current.length)));
    current = current.map((point, index) => {
      if (!relaxed.has(index)) return point;
      const previous = at(current, index - 1);
      const next = at(current, index + 1);
      return [(point[0] + (previous[0] + next[0]) / 2) / 2, (point[1] + (previous[1] + next[1]) / 2) / 2];
    });
  }
  throw new Error(`Some turns stay tighter than ${minRadius} m after ${RELAX_MAX_ITERATIONS} relaxations: open the control points up.`);
}

const headingOf = (from: Point, to: Point): number => Math.atan2(to[1] - from[1], to[0] - from[0]);
const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * Spacing follows the local radius, so every segment turns about the same small angle: an offset ring then stays
 * parallel to the centerline, where a short segment between two sharp vertices would collapse into a fold.
 */
function resampleByCurvature(points: readonly Point[]): Point[] {
  const radii = points.map((point, index) => circumradius(at(points, index - RADIUS_STENCIL), point, at(points, index + RADIUS_STENCIL)));
  const reach = Math.round(RADIUS_WINDOW_METERS / RELAX_SPACING_METERS);
  const localRadius = radii.map((_, index) => Math.min(...Array.from({ length: 2 * reach + 1 }, (_, offset) => at(radii, index + offset - reach))));
  const arcs = [0];
  points.forEach((point, index) => arcs.push((arcs[index] as number) + lengthOf(subtract(at(points, index + 1), point))));
  const lap = arcs[points.length] as number;
  const wanted: number[] = [];
  let segment = 0;
  for (let arc = 0; arc < lap; ) {
    while ((arcs[segment + 1] as number) < arc) segment += 1;
    wanted.push(arc);
    arc += Math.min(MAX_SEGMENT_METERS, Math.max(MIN_SEGMENT_METERS, (localRadius[segment] as number) * MAX_TURN_PER_SEGMENT_RADIANS));
  }
  // The last step overshoots the lap; shrinking every step a hair closes the loop with an even segment.
  const shrink = lap / ((wanted[wanted.length - 1] as number) + Math.min(MAX_SEGMENT_METERS, Math.max(MIN_SEGMENT_METERS, (localRadius[segment] as number) * MAX_TURN_PER_SEGMENT_RADIANS)));
  segment = 0;
  return wanted.map((target) => {
    const arc = target * shrink;
    while ((arcs[segment + 1] as number) < arc) segment += 1;
    const from = points[segment] as Point;
    const to = at(points, segment + 1);
    const fraction = (arc - (arcs[segment] as number)) / ((arcs[segment + 1] as number) - (arcs[segment] as number));
    return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
  });
}

interface CenterSample {
  readonly point: Point;
  /** Unit normal toward the infield. */
  readonly infieldNormal: Point;
  /** Signed curvature, positive when the turn bends toward the infield. */
  readonly curvature: number;
  readonly arc: number;
}

function describeCenterline(points: readonly Point[]): CenterSample[] {
  const signedArea = points.reduce((sum, point, index) => sum + cross(point, at(points, index + 1)), 0);
  // Positive shoelace area in X-right/Z-down means the loop turns toward +90° (left normal) on average.
  const infieldSide = signedArea > 0 ? 1 : -1;
  let arc = 0;
  return points.map((point, index) => {
    const previous = at(points, index - 1);
    const next = at(points, index + 1);
    const incoming = subtract(point, previous);
    const outgoing = subtract(next, point);
    // Bisector of the two segment normals: a chord normal leans toward the longer segment and folds offsets.
    const tangent: Point = [incoming[0] / lengthOf(incoming) + outgoing[0] / lengthOf(outgoing), incoming[1] / lengthOf(incoming) + outgoing[1] / lengthOf(outgoing)];
    const tangentLength = lengthOf(tangent);
    const left: Point = [-tangent[1] / tangentLength, tangent[0] / tangentLength];
    const turn = wrapAngle(Math.atan2(outgoing[1], outgoing[0]) - Math.atan2(incoming[1], incoming[0]));
    const curvature = (turn / ((lengthOf(incoming) + lengthOf(outgoing)) / 2)) * infieldSide;
    if (index > 0) arc += lengthOf(incoming);
    return { point, infieldNormal: [left[0] * infieldSide, left[1] * infieldSide], curvature, arc };
  });
}

/** Gravel width one side can take: room to the stretch beside it, and room inside a tight turn. */
function gravelRoom(samples: readonly CenterSample[], index: number, side: 1 | -1, lapLength: number): number {
  const sample = samples[index] as CenterSample;
  const normal: Point = [sample.infieldNormal[0] * side, sample.infieldNormal[1] * side];
  let clearance = Infinity;
  for (const other of samples) {
    const along = Math.abs(other.arc - sample.arc);
    if (Math.min(along, lapLength - along) < SAME_STRETCH_METERS) continue;
    const offset = subtract(other.point, sample.point);
    const distance = lengthOf(offset);
    if (dot(offset, normal) > distance * Math.cos(BESIDE_CONE_RADIANS)) clearance = Math.min(clearance, distance);
  }
  let room = Math.min(GRAVEL_WIDTH_METERS, (clearance - 2 * HALF_WIDTH_METERS - GRASS_GAP_METERS) / 2);
  const bendsTowardSide = sample.curvature * side > 0;
  if (bendsTowardSide) room = Math.min(room, 1 / Math.abs(sample.curvature) - HALF_WIDTH_METERS - MIN_EDGE_RADIUS_METERS);
  return Math.max(0.5, room);
}

/** Erosion then triangular-weighted smoothing over arc length: transitions spread cleanly without exceeding the room it had. */
function smoothAlongTrack(values: readonly number[], samples: readonly CenterSample[], lapLength: number): number[] {
  const radius = GRAVEL_SMOOTHING_METERS;
  const minInWindow = (source: readonly number[], index: number): number => {
    const center = (samples[index] as CenterSample).arc;
    let best = Infinity;
    for (let other = 0; other < source.length; other += 1) {
      const along = Math.abs((samples[other] as CenterSample).arc - center);
      if (Math.min(along, lapLength - along) <= radius) best = Math.min(best, source[other] as number);
    }
    return best;
  };
  const blurPass = (source: readonly number[]): number[] =>
    source.map((_, index) => {
      const center = (samples[index] as CenterSample).arc;
      let weightedSum = 0;
      let weightTotal = 0;
      for (let other = 0; other < source.length; other += 1) {
        const along = Math.abs((samples[other] as CenterSample).arc - center);
        const distance = Math.min(along, lapLength - along);
        if (distance <= radius) {
          const weight = 1 - distance / (radius + 1);
          weightedSum += (source[other] as number) * weight;
          weightTotal += weight;
        }
      }
      return weightedSum / Math.max(1e-9, weightTotal);
    });
  const eroded = values.map((_, index) => minInWindow(values, index));
  return blurPass(blurPass(eroded));
}

const offsetRing = (samples: readonly CenterSample[], distances: readonly number[], side: 1 | -1): Point[] =>
  samples.map(({ point, infieldNormal }, index) => [
    point[0] + infieldNormal[0] * side * (distances[index] as number),
    point[1] + infieldNormal[1] * side * (distances[index] as number),
  ]);

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const ab = subtract(b, a);
  const cd = subtract(d, c);
  const side1 = cross(ab, subtract(c, a));
  const side2 = cross(ab, subtract(d, a));
  const side3 = cross(cd, subtract(a, c));
  const side4 = cross(cd, subtract(b, c));
  return side1 * side2 < 0 && side3 * side4 < 0;
}

/** Every pair of rings (a ring with itself included) must not cross; adjacent segments of one ring share a vertex. */
function findCrossing(rings: Readonly<Record<string, readonly Point[]>>): string | undefined {
  const entries = Object.entries(rings);
  for (let first = 0; first < entries.length; first += 1) {
    for (let second = first; second < entries.length; second += 1) {
      const [nameA, ringA] = entries[first] as [string, readonly Point[]];
      const [nameB, ringB] = entries[second] as [string, readonly Point[]];
      for (let i = 0; i < ringA.length; i += 1) {
        for (let j = first === second ? i + 2 : 0; j < ringB.length; j += 1) {
          if (first === second && i === 0 && j === ringB.length - 1) continue;
          if (segmentsCross(at(ringA, i), at(ringA, i + 1), at(ringB, j), at(ringB, j + 1))) return `${nameA}[${i}] × ${nameB}[${j}]`;
        }
      }
    }
  }
  return undefined;
}

const maxTurnDegrees = (ring: readonly Point[]): number =>
  Math.max(...ring.map((point, index) => Math.abs(wrapAngle(headingOf(point, at(ring, index + 1)) - headingOf(at(ring, index - 1), point))))) * (180 / Math.PI);

function nearestSample(samples: readonly CenterSample[], hint: Point): { readonly point: Point; readonly heading: number } {
  let best = 0;
  samples.forEach((sample, index) => {
    if (lengthOf(subtract(sample.point, hint)) < lengthOf(subtract((samples[best] as CenterSample).point, hint))) best = index;
  });
  const before = at(samples, best - 1).point;
  const after = at(samples, best + 1).point;
  // Heading convention of the play mode: 0 = +Z, π/2 = +X.
  return { point: (samples[best] as CenterSample).point, heading: Math.atan2(after[0] - before[0], after[1] - before[1]) };
}

const formatRing = (ring: readonly Point[]): string => {
  const cells = ring.map(([x, z]) => `[${x.toFixed(2)}, ${z.toFixed(2)}]`);
  const lines: string[] = [];
  for (let index = 0; index < cells.length; index += 6) lines.push(`  ${cells.slice(index, index + 6).join(', ')},`);
  return `[\n${lines.join('\n')}\n]`;
};

const minCenterRadius = HALF_WIDTH_METERS + MIN_EDGE_RADIUS_METERS;
const relaxed = relaxTightTurns(resampleUniform(sampleClosedSpline(CONTROL_POINTS), RELAX_SPACING_METERS), minCenterRadius + RADIUS_MARGIN_METERS);
const centerline = resampleByCurvature(relaxed);
const samples = describeCenterline(centerline);
const lapLength = (samples[samples.length - 1] as CenterSample).arc + lengthOf(subtract(centerline[0] as Point, centerline[centerline.length - 1] as Point));
const tightest = Math.min(...samples.map((sample) => 1 / Math.max(1e-9, Math.abs(sample.curvature))));
const halfWidths = samples.map(() => HALF_WIDTH_METERS);
const infieldGravel = smoothAlongTrack(samples.map((_, index) => gravelRoom(samples, index, 1, lapLength)), samples, lapLength);
const outerGravel = smoothAlongTrack(samples.map((_, index) => gravelRoom(samples, index, -1, lapLength)), samples, lapLength);
const rings = {
  outer: offsetRing(samples, halfWidths, -1),
  infield: offsetRing(samples, halfWidths, 1),
  gravelOuter: offsetRing(samples, outerGravel.map((width) => HALF_WIDTH_METERS + width), -1),
  gravelInner: offsetRing(samples, infieldGravel.map((width) => HALF_WIDTH_METERS + width), 1),
};
/** An offset segment that points against its centerline segment is a fold: the offset outran the turn radius. */
const folds = Object.entries(rings).flatMap(([name, ring]) =>
  ring.flatMap((point, index) => (dot(subtract(at(ring, index + 1), point), subtract(at(centerline, index + 1), centerline[index] as Point)) > 0 ? [] : [`${name}[${index}] at ${point.map((value) => value.toFixed(0)).join(', ')}`])),
);
if (folds.length > 0) throw new Error(`Turns too tight for the offset rings: ${folds.join('; ')}. Widen the control points there.`);
const crossing = findCrossing(rings);
if (crossing) throw new Error(`Rings cross at ${crossing}: move the control points apart there.`);
const start = nearestSample(samples, START_HINT);
const bumps = BUMP_HINTS.map((hint) => nearestSample(samples, hint));

writeFileSync(
  OUTPUT_PATH,
  `// Generated by scripts/generate-track.ts; edit the control points there and run it again, never this file.
// ${samples.length} samples, lap ${lapLength.toFixed(0)} m, tightest centerline radius ${tightest.toFixed(1)} m.
export type TrackPoint = readonly [x: number, z: number];

/** A speed bump across the track: \`heading\` is the direction of travel over it, \`span\` its width. */
export interface TrackBump {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly span: number;
}

export const TRACK_OUTER: readonly TrackPoint[] = ${formatRing(rings.outer)};

export const TRACK_INFIELD: readonly TrackPoint[] = ${formatRing(rings.infield)};

export const TRACK_GRAVEL_OUTER: readonly TrackPoint[] = ${formatRing(rings.gravelOuter)};

export const TRACK_GRAVEL_INNER: readonly TrackPoint[] = ${formatRing(rings.gravelInner)};

/** On the start/finish straight, heading along the straight (heading 0 = +Z, π/2 = +X). */
export const TRACK_START = { x: ${start.point[0].toFixed(2)}, z: ${start.point[1].toFixed(2)}, heading: ${start.heading.toFixed(4)} } as const;

export const TRACK_BUMPS: readonly TrackBump[] = [
${bumps.map((bump) => `  { x: ${bump.point[0].toFixed(2)}, z: ${bump.point[1].toFixed(2)}, heading: ${bump.heading.toFixed(4)}, span: ${BUMP_SPAN_METERS.toFixed(1)} },`).join('\n')}
];
`,
);
const gravelSummary = (widths: readonly number[]): string => `${Math.min(...widths).toFixed(1)}–${Math.max(...widths).toFixed(1)} m`;
console.log(`samples ${samples.length}, lap ${lapLength.toFixed(0)} m, tightest radius ${tightest.toFixed(1)} m`);
console.log(`gravel outer ${gravelSummary(outerGravel)}, infield ${gravelSummary(infieldGravel)}`);
console.log(`max turn per segment: ${Object.entries(rings).map(([name, ring]) => `${name} ${maxTurnDegrees(ring).toFixed(1)}°`).join(', ')}`);
