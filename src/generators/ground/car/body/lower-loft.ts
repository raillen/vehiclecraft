// Lower body loft of ground.car: station z values (uniform + plan corners + arches + panel boundaries), sections and slicing helpers.
import { SHUT_LINE_GAP_METERS as GAP, type CarLayout } from '../../../../model/families/ground/car';
import { profileArcLength, trimProfile, type LoftStation, type ProfilePoint } from '../../../shared/loft';
import { archEdgeAt, halfWidthAt, lowerSection } from '../sections';
import {
  MIN_STATION_GAP_METERS,
  FULL_CORNER_STATIONS,
  FACET_SAGITTA_METERS,
  FACET_SAG_SAMPLES,
  MIN_END_SLICE_METERS,
  CROWDED_STATION_METERS,
  CROWDED_STATION_STEP_SHARE,
} from './constants';
import type { BodyResolution, Kind, StationEntry } from './types';

function inArch(layout: CarLayout, z: number): number | null {
  for (const axle of [layout.zRearAxle, layout.zFrontAxle]) {
    if (Math.abs(z - axle) < layout.archRadius) return axle;
  }
  return null;
}

/** A plan corner of the outline: it starts to turn `reach` before the fixed station `zEnd` (a nose or a tail: `direction` +1 or −1). */
interface PlanCorner {
  readonly zEnd: number;
  readonly direction: 1 | -1;
  readonly reach: number;
}

/**
 * z of the stations that keep the plan outline of a corner within a sag of its chords: the first where the corner starts,
 * then each as far on as one straight facet can reach without leaving the real half width (taper, bow and fender offset
 * included) by more than `FACET_SAGITTA_METERS`, scaled to the LOD's station count (`FULL_CORNER_STATIONS` at full detail).
 * The march stops where one facet reaches the end (a fixed station). Round corners come out in equal turns of about 7°,
 * a flat bow gets the extra stations its long chords need, a tiny corner needs few.
 */
function cornerZs(corner: PlanCorner, halfWidth: (z: number) => number, count: number): number[] {
  const { zEnd, direction, reach } = corner;
  const sag = FACET_SAGITTA_METERS * (FULL_CORNER_STATIONS / count) ** 2;
  const zAt = (distance: number): number => zEnd - direction * distance;
  /** Largest distance (m) between the outline and the chord from `from` to `to` (distances before the end), seen from above. */
  const deviation = (from: number, to: number): number => {
    const [az, ax, bz, bx] = [zAt(from), halfWidth(zAt(from)), zAt(to), halfWidth(zAt(to))];
    const length = Math.hypot(bz - az, bx - ax);
    let worst = 0;
    for (let k = 1; k < FACET_SAG_SAMPLES; k += 1) {
      const t = k / FACET_SAG_SAMPLES;
      for (const d of [from + (to - from) * t, to + (from - to) * (1 - t) ** 2]) {
        const [pz, px] = [zAt(d), halfWidth(zAt(d))];
        worst = Math.max(worst, Math.abs((bz - az) * (px - ax) - (bx - ax) * (pz - az)) / length);
      }
    }
    return worst;
  };
  const distances = [reach];
  for (let from = reach; distances.length < FULL_CORNER_STATIONS * 4 && deviation(from, 0) > sag; ) {
    // Bisect the farthest station one facet reaches: the chord's sag only grows as it lengthens.
    let [reached, beyond] = [from, 0];
    for (let iteration = 0; iteration < 40; iteration += 1) {
      const middle = (reached + beyond) / 2;
      if (deviation(from, middle) <= sag) reached = middle;
      else beyond = middle;
    }
    from = reached;
    distances.push(from);
  }
  return distances.map(zAt);
}

/** Lower body station z values: uniform + plan-corner and nose/tail refinements + exact arch ends + every panel boundary. */
export function lowerStations(layout: CarLayout, resolution: BodyResolution): StationEntry[] {
  const axles = [layout.zRearAxle, layout.zFrontAxle];
  const margin = 0.02;
  const nearArch = (z: number): boolean => axles.some((axle) => Math.abs(z - axle) < layout.archRadius + margin);
  // The tail and nose stations are where the end caps attach: they are fixed, so a crowding corner station is the
  // one dropped (dropping the nose station left a 9 mm open band between the loft and the front cap).
  const fixed: StationEntry[] = [
    { z: layout.zTail, kind: 'key', order: 1 },
    { z: layout.zNose, kind: 'key', order: 1 },
  ];
  for (const axle of axles) {
    const start = axle - layout.archRadius;
    const end = axle + layout.archRadius;
    fixed.push({ z: start, kind: 'outside', order: 0 }, { z: start, kind: 'inside', order: 1 });
    for (let k = 1; k < resolution.archStations; k += 1) fixed.push({ z: start + ((end - start) * k) / resolution.archStations, kind: 'inside', order: 1 });
    fixed.push({ z: end, kind: 'inside', order: 0 }, { z: end, kind: 'outside', order: 1 });
  }
  const keys = [layout.zCowl, layout.zHoodEnd, layout.zCabinRearBase, ...layout.doors.flatMap((door) => [door.zFront, door.zRear])];
  if (layout.rearOpening === 'trunk' || layout.rearOpening === 'hatch') keys.push(layout.zTail + layout.tailRoll);
  // Both sides' doors (and the B pillar) repeat a z: one station each, or the loft gets zero-length slices.
  for (const z of uniqueZs(keys)) if (!nearArch(z)) fixed.push({ z, kind: 'key', order: 1 });
  if (layout.bed) fixed.push({ z: layout.bed.zFront, kind: 'bed-start', order: 0 }, { z: layout.bed.zFront, kind: 'cab-start', order: 1 });

  // The plan outline turns fastest near the very end: space the corner stations by turn, not by distance, starting
  // where the corner starts. The uniform stations stop there, so the two sets never fight over the same stretch.
  const noseCornerStart = layout.zNose - layout.noseCornerRadius;
  const tailCornerStart = layout.zTail + layout.tailCornerRadius;
  const halfWidth = (z: number): number => halfWidthAt(layout, z, layout.archFlare);
  const corner = [
    ...cornerZs({ zEnd: layout.zNose, direction: 1, reach: layout.noseCornerRadius }, halfWidth, resolution.cornerStations),
    ...cornerZs({ zEnd: layout.zTail, direction: -1, reach: layout.tailCornerRadius }, halfWidth, resolution.cornerStations),
  ];
  const uniform = Array.from({ length: resolution.lengthStations - 1 }, (_, k) => layout.zTail + ((layout.zNose - layout.zTail) * (k + 1)) / resolution.lengthStations)
    .filter((z) => z < noseCornerStart && z > tailCornerStart);

  // Fixed stations always stay; a corner station yields only to a sliver, a uniform one to anything that crowds it.
  const kept = [...fixed];
  const crowds = (z: number, distance: number): boolean => kept.some((other) => Math.abs(other.z - z) < distance);
  // Within 12 mm of an end cap the plan outline turns across the car, and only slices down to 2 mm keep its last facet
  // from chamfering the corner; everywhere else the 5 mm slice rule holds.
  const gapAt = (z: number): number => (layout.zNose - z < CROWDED_STATION_METERS || z - layout.zTail < CROWDED_STATION_METERS ? MIN_END_SLICE_METERS : MIN_STATION_GAP_METERS);
  for (const z of corner) if (!nearArch(z) && !crowds(z, gapAt(z))) kept.push({ z, kind: 'regular', order: 1 });
  const crowdedDistance = Math.max(CROWDED_STATION_METERS, (CROWDED_STATION_STEP_SHARE * (layout.zNose - layout.zTail)) / resolution.lengthStations);
  for (const z of uniform) if (!nearArch(z) && !crowds(z, crowdedDistance)) kept.push({ z, kind: 'regular', order: 1 });
  return kept.sort((a, b) => a.z - b.z || a.order - b.order);
}

export function sectionAt(layout: CarLayout, z: number, kind: Kind, arcSegments: number, crownSegments: number): ProfilePoint[] {
  const axle = inArch(layout, z);
  const nearestAxle = Math.abs(z - layout.zFrontAxle) < Math.abs(z - layout.zRearAxle) ? layout.zFrontAxle : layout.zRearAxle;
  const inside = kind === 'inside' || (kind !== 'outside' && axle !== null);
  const sideBottom = inside ? archEdgeAt(layout, z, axle ?? nearestAxle) : layout.yFloor;
  const bed = layout.bed !== null && (z < layout.bed.zFront - 1e-6 || kind === 'bed-start');
  const bedTubTop = bed && inside ? sideBottom + 0.04 : null;
  return lowerSection(layout, z, { sideBottom, arcSegments, bed, bedTubTop, crownSegments });
}

export function within(z: number, a: number, b: number): boolean {
  return z > Math.min(a, b) + 1e-6 && z < Math.max(a, b) - 1e-6;
}

export function linspace(from: number, to: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
}

/** The values without repeats: two z closer than a micrometer are the same station (both sides' doors repeat their z). */
export function uniqueZs(values: readonly number[]): number[] {
  const seen = new Set<number>();
  return values.filter((z) => {
    const id = Math.round(z * 1e6);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/**
 * Adds stations where two neighboring slices differ too much for the angle-weighted vertex normal between them: at a
 * station with slices `h1` and `h2` on a curve of curvature `k` (the largest of the three stations) the normal is off by about `k·|h2 − h1| / 4`, so the
 * difference may not exceed `4·tolerance / k`. The longer slice is split at the distance the shorter one allows, so
 * the slices grow gradually away from a sliver (a shut-line gap) or a short sample. Only stations inside [from, to].
 */
export function gradeStations(zs: readonly number[], curvatureAt: (z: number) => number, from: number, to: number, tolerance: number): number[] {
  const graded = [...zs];
  for (let guard = 0; guard < 256; guard += 1) {
    let inserted = false;
    for (let k = 1; k + 1 < graded.length && !inserted; k += 1) {
      const [before, at, after] = [graded[k - 1], graded[k], graded[k + 1]] as [number, number, number];
      if (before < from || after > to) continue;
      const [behind, ahead] = [at - before, after - at];
      const allowed = (4 * tolerance) / Math.max(curvatureAt(before), curvatureAt(at), curvatureAt(after), 1e-6);
      if (Math.abs(ahead - behind) <= allowed) continue;
      // The new station keeps `MIN_STATION_GAP_METERS` from the far end of the slice it splits.
      const split = Math.min(Math.min(ahead, behind) + 0.9 * allowed, Math.max(ahead, behind) - MIN_STATION_GAP_METERS);
      if (split < MIN_STATION_GAP_METERS) continue;
      graded.splice(ahead > behind ? k + 1 : k, 0, ahead > behind ? at + split : at - split);
      inserted = true;
    }
    if (!inserted) break;
  }
  return graded;
}

/**
 * Sorted union of the station groups. The first group stays whole (the stations that define shut lines and openings,
 * some of them a gap apart on purpose); every later group only adds a station that keeps `MIN_STATION_GAP_METERS`
 * from everything kept so far, so an earlier group wins a crowded spot.
 */
export function mergeStations(...groups: readonly (readonly number[])[]): number[] {
  const [first = [], ...rest] = groups;
  const kept = [...first];
  for (const group of rest) {
    for (const z of group) if (kept.every((other) => Math.abs(other - z) >= MIN_STATION_GAP_METERS)) kept.push(z);
  }
  return kept.sort((a, b) => a - b);
}

/** Panel cut from a profile index range, inset by the shut-line gap, with the parent's texture mapping. */
export function panelStations(
  zs: readonly number[],
  sectionFor: (z: number) => ProfilePoint[],
  from: number,
  to: number,
  gapAtStart: boolean,
  gapAtEnd: boolean,
): LoftStation[] {
  return zs.map((z) => {
    const points = sectionFor(z);
    const total = profileArcLength(points);
    const start = profileArcLength(points, from) + (gapAtStart ? GAP : 0);
    const end = profileArcLength(points, to) - (gapAtEnd ? GAP : 0);
    return { z, points: trimProfile(points, start, end), vStart: start / total, vPerMeter: 1 / total };
  });
}
