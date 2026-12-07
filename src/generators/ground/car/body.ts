// Body of ground.car (ADR-08, ADR-11): lower body and greenhouse lofts with holes where movable panels
// are cut out; each panel is rebuilt from the same sections with a 5 mm shut-line gap, an inner shell and
// a hinge pivot. Window apertures are genuinely hollow (no solid painted metal behind glass) and attached
// to the movable panel they ride on.
import {
  buildInnerShell,
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushTriangle,
  pushVertex,
  relativeToOrigin,
} from '../../../core/geometry/mesh-math';
import type { MeshData, NamedPivot, PartMaterialSpec, VectorTuple } from '../../../model/assets/contract';
import { SHUT_LINE_GAP_METERS as GAP, TARGA_ARCH_HALF_WIDTH, targaArchZ, type CarLayout, type DoorSpan } from '../../../model/families/ground/car';
import type { ApertureSocket } from '../../../model/modules/glazing';
import type { AddPartInput } from '../../shared/assembly';
import { buildStationLoftGroups, compactUnusedVertices, profileArcLength, trimProfile, type LoftStation, type ProfilePoint } from '../../shared/loft';
import { buildBoxMesh, buildExtrudedOutlineMesh, counterClockwise, createSurfaceFrame, normalize, type OutlinePoint } from '../../shared/panel';
import { clipPolygonHalfPlane, normalizePolygon, type Point2 } from '../../shared/polygon';
import { weldSeamNormals } from '../../shared/seam-normals';
import {
  archEdgeAt,
  bedWallAt,
  beltShelfHalfWidthAt,
  bumperTopY,
  cabinSection,
  cabinSideTopY,
  cabinTopAt,
  deckDropAt,
  greenhouseSideX,
  greenhouseWallX,
  halfWidthAt,
  lowerIndices,
  lowerSection,
  lowerTopAt,
  minSkinHalfWidth,
  rearPortalHalfWidth,
  rearZAt,
  ROOF_CROWN,
  roofCrownDropAt,
  roofFilletRadii,
  skinHalfWidthAt,
  skinTopAt,
} from './sections';

export interface BodyResolution {
  readonly lengthStations: number;
  readonly archStations: number;
  readonly cornerStations: number;
  readonly arcSegments: number;
  /** Segments of the transverse crown of the hood, the deck and the bed floor (ADR-08, emenda 5). */
  readonly hoodCrownSegments: number;
  /** Segments of the roof's transverse crown. */
  readonly roofCrownSegments: number;
  readonly cabinStations: number;
  readonly panelStations: number;
}

export interface BodyMaterials {
  readonly lower: PartMaterialSpec;
  readonly upper: PartMaterialSpec;
  readonly inner: PartMaterialSpec;
  readonly jamb: PartMaterialSpec;
  readonly pillarTrim: PartMaterialSpec;
  readonly brightTrim: PartMaterialSpec;
}

export interface BodyBuild {
  readonly parts: AddPartInput[];
  readonly pivots: { readonly pivot: NamedPivot; readonly groups: readonly string[] }[];
  readonly apertures: ApertureSocket[];
  /** Node origin of every movable group, for anything else that rides on it (mirrors, handles, plates…). */
  readonly groupOrigins: ReadonlyMap<string, VectorTuple>;
  readonly hatchInnerHalfWidth: number;
}

const OWNER = 'ground.car';
const INNER_SHELL = 0.024;
/** Outward offset (meters) for gloss-black beltline & pillar appliques so they never Z-fight with body paint. */
const TRIM_NORMAL_OFFSET = 0.0045;
/** Vertices of different body panels closer than this share one normal: wider than any shut line (one gap, up to 4,2 mm on the diagonal of the curved hood corner). */
const SEAM_WELD_DISTANCE_METERS = 2 * GAP + 0.0002;
/** Neighbors turned more than this are a real edge (the belt, the wheel-well walls) and keep their own normals. */
const SEAM_WELD_MAX_ANGLE_RADIANS = (25 * Math.PI) / 180;
/** Closest two stations of one skin may sit (m): a thinner slice is a sliver whose normals the shading cannot follow (ADR-08, emenda 4). */
const MIN_STATION_GAP_METERS = 0.005;
/** The roof crown's normal may stray this far (radians) from the surface: 0,25°, under the hood's 0,3° limit. */
const ROOF_NORMAL_TOLERANCE_RADIANS = (0.25 * Math.PI) / 180;
/** Half-width (m) of the window the roof curvature is read over. */
const CROWN_PROBE_METERS = 0.01;
/** Stations per corner at full detail (LOD 0): a coarser LOD with fewer lets its facets sag with the square of the ratio. */
const FULL_CORNER_STATIONS = 8;
/** A plan-corner facet (chord) may sag this far (m) from the ideal outline at full detail. */
const FACET_SAGITTA_METERS = 0.00055;
/** Samples taken along a facet to measure its sag (twice: evenly in z and crowded toward the end, where the outline runs across z). */
const FACET_SAG_SAMPLES = 16;
/** Closest a plan-corner station may sit to another or to an end cap, within 12 mm of the cap (m): the last slice of a corner is thin by nature. */
const MIN_END_SLICE_METERS = 0.003;
/** A uniform body station this close to a fixed one only crowds a shut line and is dropped (m), or within this share of the uniform step. */
const CROWDED_STATION_METERS = 0.012;
const CROWDED_STATION_STEP_SHARE = 0.25;

type Kind = 'regular' | 'outside' | 'inside' | 'key' | 'bed-start' | 'cab-start';

/** A skin of a movable panel; `flat` ones (closure panels cut from a plane) keep their exact face normals at the seams. */
interface PanelSkin {
  readonly mesh: MeshData;
  readonly material: PartMaterialSpec;
  readonly slot: string;
  readonly flat?: boolean;
}

interface StationEntry {
  readonly z: number;
  readonly kind: Kind;
  readonly order: number;
}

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
function lowerStations(layout: CarLayout, resolution: BodyResolution): StationEntry[] {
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

function sectionAt(layout: CarLayout, z: number, kind: Kind, arcSegments: number, crownSegments: number): ProfilePoint[] {
  const axle = inArch(layout, z);
  const nearestAxle = Math.abs(z - layout.zFrontAxle) < Math.abs(z - layout.zRearAxle) ? layout.zFrontAxle : layout.zRearAxle;
  const inside = kind === 'inside' || (kind !== 'outside' && axle !== null);
  const sideBottom = inside ? archEdgeAt(layout, z, axle ?? nearestAxle) : layout.yFloor;
  const bed = layout.bed !== null && (z < layout.bed.zFront - 1e-6 || kind === 'bed-start');
  const bedTubTop = bed && inside ? sideBottom + 0.04 : null;
  return lowerSection(layout, z, { sideBottom, arcSegments, bed, bedTubTop, crownSegments });
}

function within(z: number, a: number, b: number): boolean {
  return z > Math.min(a, b) + 1e-6 && z < Math.max(a, b) - 1e-6;
}

function linspace(from: number, to: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
}

/** The values without repeats: two z closer than a micrometer are the same station (both sides' doors repeat their z). */
function uniqueZs(values: readonly number[]): number[] {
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
function gradeStations(zs: readonly number[], curvatureAt: (z: number) => number, from: number, to: number, tolerance: number): number[] {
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
function mergeStations(...groups: readonly (readonly number[])[]): number[] {
  const [first = [], ...rest] = groups;
  const kept = [...first];
  for (const group of rest) {
    for (const z of group) if (kept.every((other) => Math.abs(other - z) >= MIN_STATION_GAP_METERS)) kept.push(z);
  }
  return kept.sort((a, b) => a - b);
}

/** Panel cut from a profile index range, inset by the shut-line gap, with the parent's texture mapping. */
function panelStations(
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

/** Half-plane a·z + b·y + c ≥ 0 in the side-view plane (z forward, y up). */
type Bound = readonly [a: number, b: number, c: number];

const zAtMost = (value: number): Bound => [-1, 0, value];
const zAtLeast = (value: number): Bound => [1, 0, -value];

/** Linearly rising automotive beltline from `yFront` at zCowl to `yFront + rise` at zCabinRearBase. */
function aboveBeltline(layout: CarLayout, yFront: number, rise: number): Bound {
  const span = Math.max(0.4, layout.zCowl - layout.zCabinRearBase);
  const slope = -rise / span; // negative: rises as z moves rearward
  return [-slope, 1, -(yFront - slope * layout.zCowl)];
}

/** Below the same rising beltline (for the sleek beltline weatherstrip molding). */
function belowBeltline(layout: CarLayout, yFront: number, rise: number): Bound {
  const [a, b, c] = aboveBeltline(layout, yFront, rise);
  return [-a, -b, -c];
}

/** Exact cant-rail bottom height at z (matches `cabinSection(z).points[1][1]` to 0.000 mm). */
function sideTopAt(layout: CarLayout, z: number): number {
  return cabinSideTopY(layout, cabinTopAt(layout, z));
}

/**
 * Builds the exact watertight outer polygon in (z, y) for a greenhouse side segment `[zRear, zFront]`.
 * Its upper boundary uses the exact `(z, sideTopAt(z))` points from `sampleZs` so every edge matches
 * `roofLoft`'s `points[1]` cant-rail vertices with zero gap and guaranteed convexity.
 */
function buildSideSpanOuter(layout: CarLayout, zRear: number, zFront: number, sampleZs: readonly number[]): Point2[] {
  if (zFront - zRear < 1e-4) return [];
  const zs: number[] = [zRear];
  for (const z of sampleZs) {
    if (z > zRear + 1e-4 && z < zFront - 1e-4) zs.push(z);
  }
  zs.push(zFront);

  const pts: Point2[] = [[zRear, layout.yBelt], [zFront, layout.yBelt]];
  for (let k = zs.length - 1; k >= 0; k -= 1) {
    const z = zs[k] as number;
    const y = sideTopAt(layout, z);
    if (y > layout.yBelt + 1e-4) pts.push([z, y]);
  }
  return normalizePolygon(pts);
}

/**
 * Generates inward half-plane bounds parallel to every segment of the exact cant-rail curve `(z, sideTopAt(z))`.
 * Because `sideTopAt(z)` is strictly concave down, clipping any side span against these bounds produces a
 * strictly convex, smoothly arched window opening that stays strictly inside the watertight outer frame.
 */
function cantRailInsetBounds(
  layout: CarLayout,
  sampleZs: readonly number[],
  insets: { readonly aPillar: number; readonly roof: number; readonly cPillar: number },
): Bound[] {
  const bounds: Bound[] = [];
  for (let k = 0; k < sampleZs.length - 1; k += 1) {
    const z0 = sampleZs[k] as number;
    const z1 = sampleZs[k + 1] as number;
    const dz = z1 - z0;
    if (dz < 1e-4) continue;
    const y0 = sideTopAt(layout, z0);
    const y1 = sideTopAt(layout, z1);
    const dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    if (len < 1e-5) continue;
    const zMid = (z0 + z1) / 2;
    const inset =
      zMid >= layout.zRoofFront - 1e-4
        ? insets.aPillar
        : zMid <= layout.zRoofRear + 1e-4
          ? insets.cPillar
          : insets.roof;
    // Inward unit normal pointing down/into cabin from the top boundary segment (z0,y0)->(z1,y1).
    const nx = dy / len;
    const ny = -dz / len;
    bounds.push([nx, ny, -(nx * z0 + ny * y0 + inset)]);
  }
  return bounds;
}

/** Clips an initial CCW convex polygon by every half-plane bound in (z, y). */
function clipPolygonByBounds(initial: readonly Point2[], bounds: readonly Bound[]): Point2[] {
  let polygon: Point2[] = [...initial];
  for (const [a, b, c] of bounds) {
    if (polygon.length < 3) return [];
    polygon = clipPolygonHalfPlane(polygon, a, b, c);
  }
  return normalizePolygon(polygon);
}

/** Exact convex window polygon in 2D (z, y) side-view space; null when too small. */
function windowPolygon2D(outer: readonly Point2[], bounds: readonly Bound[], minSpan = 0.12): Point2[] | null {
  if (outer.length < 3) return null;
  const cleaned = clipPolygonByBounds(outer, bounds);
  for (;;) {
    const index = cleaned.findIndex((p, i) => {
      const next = cleaned[(i + 1) % cleaned.length] as Point2;
      return Math.hypot(next[0] - p[0], next[1] - p[1]) < 0.025;
    });
    if (index < 0 || cleaned.length <= 3) break;
    cleaned.splice((index + 1) % cleaned.length, 1);
  }
  if (cleaned.length < 3) return null;
  const zs = cleaned.map(([z]) => z);
  const ys = cleaned.map(([, y]) => y);
  if (Math.max(...zs) - Math.min(...zs) < minSpan) return null;
  if (Math.max(...ys) - Math.min(...ys) < 0.08) return null;
  return cleaned;
}

function sidePolygonTo3D(side: 1 | -1, layout: CarLayout, tumblehome: number, poly: readonly Point2[]): VectorTuple[] {
  return poly.map(([z, y]): VectorTuple => [side * greenhouseSideX(layout, tumblehome, y), y, z]);
}

function greenhouseSideNormal(side: 1 | -1, layout: CarLayout, tumblehome: number): VectorTuple {
  const slope = (greenhouseSideX(layout, tumblehome, layout.yRoof) - greenhouseSideX(layout, tumblehome, layout.yBelt)) / Math.max(1e-6, layout.yRoof - layout.yBelt);
  return normalize([side, -slope, 0]);
}

/** Intersects ray C + t * dir (t > 0) with CCW convex polygon `outer`, returning hit point and edge coordinate [0..N). */
function rayHitConvex(origin: Point2, dir: Point2, outer: readonly Point2[]): { readonly point: Point2; readonly coord: number } | null {
  const n = outer.length;
  let bestT = Infinity;
  let bestPoint: Point2 | null = null;
  let bestCoord = 0;
  for (let j = 0; j < n; j += 1) {
    const a = outer[j] as Point2;
    const b = outer[(j + 1) % n] as Point2;
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const denom = dir[0] * ey - dir[1] * ex;
    if (Math.abs(denom) < 1e-10) continue;
    const qx = a[0] - origin[0];
    const qy = a[1] - origin[1];
    const t = (qx * ey - qy * ex) / denom;
    const u = (qx * dir[1] - qy * dir[0]) / denom;
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && t < bestT) {
      bestT = t;
      const clampedU = Math.max(0, Math.min(1, u));
      bestPoint = [a[0] + ex * clampedU, a[1] + ey * clampedU];
      bestCoord = j + clampedU;
    }
  }
  return bestPoint ? { point: bestPoint, coord: bestCoord } : null;
}

/**
 * Builds a single-sided mesh on the greenhouse side plane covering `outer` minus an optional convex `hole`.
 * Optional `normalOffset` shifts the mesh outward along the plane normal (eliminating Z-fighting on trim overlays).
 */
function buildSideFrameMesh(
  side: 1 | -1,
  layout: CarLayout,
  tumblehome: number,
  outer: readonly Point2[],
  hole: readonly Point2[] | null,
  normalOffset = 0,
): MeshData | null {
  if (outer.length < 3) return null;
  const builder = createMeshBuilder();
  const normal = greenhouseSideNormal(side, layout, tumblehome);
  const ySpan = Math.max(0.1, layout.yRoof - layout.yBelt);

  const emitVertex = (p: Point2): number => {
    const x = side * greenhouseWallX(layout, tumblehome, p[0], p[1]) + normal[0] * normalOffset;
    const y = p[1] + normal[1] * normalOffset;
    return pushVertex(builder, x, y, p[0], normal[0], normal[1], normal[2], p[0] / 2, (p[1] - layout.yBelt) / ySpan);
  };
  const emitTri = (a: Point2, b: Point2, c: Point2): void => {
    // (+Z) × (+Y) = -X, so CCW in (z,y) faces -X (side === -1); side === +1 reverses to (a, c, b).
    const area2 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area2) < 1e-8) return;
    const ia = emitVertex(a);
    const ib = emitVertex(b);
    const ic = emitVertex(c);
    if (side === -1) pushTriangle(builder, ia, ib, ic);
    else pushTriangle(builder, ia, ic, ib);
  };

  if (!hole || hole.length < 3) {
    let cz = 0;
    let cy = 0;
    for (const p of outer) {
      cz += p[0];
      cy += p[1];
    }
    const center: Point2 = [cz / outer.length, cy / outer.length];
    for (let k = 0; k < outer.length; k += 1) {
      emitTri(center, outer[k] as Point2, outer[(k + 1) % outer.length] as Point2);
    }
    return builder.indices.length > 0 ? finalizeMesh(builder) : null;
  }

  // Hollow surround: project rays from hole centroid through each hole vertex to outer perimeter.
  let cz = 0;
  let cy = 0;
  for (const p of hole) {
    cz += p[0];
    cy += p[1];
  }
  const centroid: Point2 = [cz / hole.length, cy / hole.length];
  const hits: { readonly point: Point2; readonly coord: number }[] = [];
  for (const p of hole) {
    const hit = rayHitConvex(centroid, [p[0] - centroid[0], p[1] - centroid[1]], outer);
    if (!hit) return null;
    hits.push(hit);
  }

  const outerCount = outer.length;
  for (let k = 0; k < hole.length; k += 1) {
    const p0 = hole[k] as Point2;
    const p1 = hole[(k + 1) % hole.length] as Point2;
    const h0 = hits[k]!;
    const h1 = hits[(k + 1) % hole.length]!;

    const chain: Point2[] = [h0.point];
    let stepCoord = Math.floor(h0.coord) + 1;
    let targetCoord = h1.coord;
    if (targetCoord < h0.coord - 1e-6) targetCoord += outerCount;
    for (let guard = 0; guard < outerCount && stepCoord < targetCoord - 1e-5; guard += 1) {
      chain.push(outer[stepCoord % outerCount] as Point2);
      stepCoord += 1;
    }
    chain.push(h1.point);

    for (let r = 0; r < chain.length - 1; r += 1) {
      emitTri(p0, chain[r] as Point2, chain[r + 1] as Point2);
    }
    emitTri(p0, chain[chain.length - 1] as Point2, p1);
  }

  return builder.indices.length > 0 ? finalizeMesh(builder) : null;
}

/**
 * Clear gap a door leaves at each of its edges: a full shut line against the body, half of it against the neighboring
 * door (both doors give way), so the B-pillar seam is as wide as every other one instead of twice as wide.
 */
function doorEdgeGaps(layout: CarLayout, door: DoorSpan): { readonly rear: number; readonly front: number } {
  return { rear: door.row === 'front' && layout.sideDoorCount === 4 ? GAP / 2 : GAP, front: door.row === 'rear' ? GAP / 2 : GAP };
}

export function doorHingeOrigin(layout: CarLayout, door: DoorSpan): VectorTuple {
  return [door.side * (layout.halfWidth - 0.01), (layout.yFloor + layout.yBelt) / 2, door.zFront - doorEdgeGaps(layout, door).front];
}

/**
 * Corner loop of a crowned glass: the right half of the crown at the low edge (`low`, at z `zLow`) and at the high edge
 * (`high`, at `zHigh`), each running from the outer corner to the centerline. The glazing module reads the loop as
 * `[B0, T0…T(k-1), B(k-1)…B1]` (paired strips); `side` 1 starts on +x (the windshield), -1 on −x (the rear glass).
 */
function apertureLoop(low: readonly ProfilePoint[], high: readonly ProfilePoint[], zLow: number, zHigh: number, side: 1 | -1): VectorTuple[] {
  const signed = (x: number, sign: 1 | -1): number => (x === 0 ? 0 : sign * x);
  const around = (half: readonly ProfilePoint[], z: number): VectorTuple[] => [
    ...half.map(([x, y]): VectorTuple => [signed(x, side), y, z]),
    ...half.slice(0, -1).reverse().map(([x, y]): VectorTuple => [signed(x, side === 1 ? -1 : 1), y, z]),
  ];
  const [bottom, top] = [around(low, zLow), around(high, zHigh)];
  return [bottom[0] as VectorTuple, ...top, ...bottom.slice(1).reverse()];
}

export function buildCarBody(
  layout: CarLayout,
  tumblehome: number,
  resolution: BodyResolution,
  materials: BodyMaterials,
  sunroof: string,
  roofSurfaceY: number,
  roofType = 'hardtop',
): BodyBuild {
  const isOpenRoof = roofType === 'convertible-open' || roofType === 'open-cockpit';
  const isOpenCockpit = roofType === 'open-cockpit';
  const isTarga = roofType === 'targa';
  const ix = lowerIndices(resolution.arcSegments, resolution.hoodCrownSegments);
  const parts: AddPartInput[] = [];
  const pivots: { pivot: NamedPivot; groups: string[] }[] = [];
  const groupOrigins = new Map<string, VectorTuple>();
  const lowerFor = (z: number): ProfilePoint[] => sectionAt(layout, z, 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  // Curved skins whose normals are welded across the shut lines at the end (weldSeamNormals).
  const weldable = new Set<string>();

  // ---- Lower body with genuine cabin, hood, trunk & door openings (no solid tabletop cutting through interior!) ----
  const entries = lowerStations(layout, resolution);
  // Panels reuse every body station inside their span: a sparser panel loft would cut chords across the plan
  // corners and open wedge-shaped gaps against the fixed body (hood/fender, trunk/quarter).
  const panelZs = (from: number, to: number, count: number): number[] =>
    resolution.panelStations < 8
      ? linspace(from, to, count)
      : mergeStations([from, to], entries.map((entry) => entry.z).filter((z) => z > from && z < to), linspace(from, to, count));
  const stations: LoftStation[] = entries.map((entry) => ({ z: entry.z, points: sectionAt(layout, entry.z, entry.kind, resolution.arcSegments, resolution.hoodCrownSegments) }));
  const hasTrunk = layout.rearOpening === 'trunk';
  const hasHatchLower = layout.rearOpening === 'hatch';
  const trunkStart = layout.zTail + layout.tailRoll;
  const lowerGroups = buildStationLoftGroups({
    stations,
    uScaleMeters: 2,
    classify: (s, i, side) => {
      const zMid = ((stations[s]?.z ?? 0) + (stations[s + 1]?.z ?? 0)) / 2;
      for (const door of layout.doors) {
        if (door.side === side && within(zMid, door.zRear, door.zFront) && i >= ix.doorBottom && i < ix.greenhouseBase) return null;
      }
      // Omit the top horizontal sheet across the entire passenger cabin (keeps pickup bed floor intact!).
      if (within(zMid, layout.zCabinRearBase, layout.zCowl) && i >= ix.greenhouseBase) return null;
      if (within(zMid, layout.zCowl, layout.zHoodEnd) && i >= ix.greenhouseBase) return null;
      // Open the central rear portal deck between the fixed outer rear quarter fender tops for both hatch liftgates and L-shaped sedan trunks.
      if ((hasTrunk || hasHatchLower) && zMid < layout.zCabinRearBase - 1e-6 && i >= ix.greenhouseBase + 1) return null;
      return 'body';
    },
  });
  const lowerBody = lowerGroups.get('body');
  if (lowerBody) {
    parts.push({ partId: 'body.lower', label: 'Carroceria', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: lowerBody });
    weldable.add('body.lower');
  }

  // ---- Greenhouse stations, smooth C1 roof header fillets, framed windshield & rear window openings ----
  const n = resolution.cabinStations;
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const roofRearY = cabinTopAt(layout, layout.zRoofRear - rR);
  const rearLow = Math.max(vertical, layout.yBelt) + 0.055;
  const rearHigh = roofRearY - 0.025;
  const hasRearWindow = rearHigh - rearLow > 0.12;
  const rearWinZLow = rearZAt(layout, rearLow);
  const rearWinZHigh = Math.min(rearZAt(layout, rearHigh), layout.zRoofRear - Math.max(0.04, rR + 0.005));

  const wsSpan = Math.max(0.05, layout.zCowl - layout.zRoofFront);
  const wsZHigh = Math.min(layout.zCowl - 0.08, layout.zRoofFront + Math.max(0.045, rF + 0.005));
  const wsZLow = layout.zCowl - Math.min(0.024, wsSpan * 0.05);
  const roofMidZ = (layout.zRoofFront + layout.zRoofRear) / 2;

  // Cabin stations by priority (see mergeStations): what defines an opening or a shut line stays whole, the shape samples
  // (fillets, apex, uniform) only fill where they keep their distance. A 9 mm sliver at the roof apex bent its normals.
  const inCabin = (z: number): boolean => z > layout.zCabinRearBase + 0.002 && z < layout.zCowl - 0.002;
  const openingZs: number[] = [layout.zCabinRearBase, layout.zRoofRear, layout.zRoofFront, layout.zCowl];
  for (const z of [wsZHigh, wsZLow]) {
    if (z > layout.zRoofFront + 0.002 && z < layout.zCowl - 0.002) openingZs.push(z);
  }
  if (hasRearWindow) {
    for (const z of [rearWinZLow, rearWinZHigh]) {
      if (z > layout.zCabinRearBase + 0.002 && z < layout.zRoofRear - 0.002) openingZs.push(z);
    }
  }
  for (const door of layout.doors) {
    const gaps = doorEdgeGaps(layout, door);
    for (const z of [door.zRear, door.zRear + gaps.rear, Math.min(door.zFront, layout.zCowl), Math.min(door.zFront, layout.zCowl) - gaps.front]) {
      if (z > layout.zCabinRearBase + 1e-4 && z < layout.zCowl - 1e-4) openingZs.push(z);
    }
  }
  // The targa panel is cut along exact stations: front edge under the header, rear edge where the arch begins.
  if (isTarga) {
    for (const z of [targaArchZ(layout) + TARGA_ARCH_HALF_WIDTH, layout.zRoofFront - 0.04]) {
      if (inCabin(z)) openingZs.push(z);
    }
  }
  // Sample the front & rear roof header fillets smoothly so roofLoft and side frames share the exact arched curve.
  const filletZs =
    resolution.cabinStations >= 4
      ? [
          layout.zRoofFront - rF, layout.zRoofFront - rF * 0.5, layout.zRoofFront + rF * 0.5, layout.zRoofFront + rF,
          layout.zRoofRear - rR, layout.zRoofRear - rR * 0.5, layout.zRoofRear + rR * 0.5, layout.zRoofRear + rR,
        ]
      : [layout.zRoofFront - rF, layout.zRoofFront + rF, layout.zRoofRear - rR, layout.zRoofRear + rR];
  const uniformZs: number[] = [];
  for (const [from, to] of [[layout.zCabinRearBase, layout.zRoofRear], [layout.zRoofRear, layout.zRoofFront], [layout.zRoofFront, layout.zCowl]] as const) {
    for (let k = 1; k <= n; k += 1) uniformZs.push(from + ((to - from) * k) / n);
  }
  const cabinMerged = mergeStations(uniqueZs(openingZs), [...filletZs.filter(inCabin), layout.zRoofApex, roofMidZ], uniformZs);
  // The roof crown between the two header fillets keeps its normals on the surface: grade the slices there (full detail only).
  // Curvature read 10 mm either side, never reaching into a header fillet (whose own, much tighter, curvature would leak in).
  const crownFrom = layout.zRoofRear + rR;
  const crownTo = layout.zRoofFront - rF;
  const roofCurvatureAt = (z: number): number => {
    const at = Math.min(Math.max(z, crownFrom + CROWN_PROBE_METERS), crownTo - CROWN_PROBE_METERS);
    return Math.abs(cabinTopAt(layout, at - CROWN_PROBE_METERS) - 2 * cabinTopAt(layout, at) + cabinTopAt(layout, at + CROWN_PROBE_METERS)) / CROWN_PROBE_METERS ** 2;
  };
  const cabinUnique = resolution.cabinStations >= 8
    ? gradeStations(cabinMerged, roofCurvatureAt, crownFrom, crownTo, ROOF_NORMAL_TOLERANCE_RADIANS)
    : cabinMerged;
  // The window openings (and the appliques inset from the same rail) are clipped against the cant rail sampled at every candidate station, merged or not:
  // the glazing module picks its frame style by the corner count of an opening, so the stations the loft keeps (or grades)
  // must not change that count (the door frames came and went on six presets). The shape differs by microns.
  const railSampleZs = Array.from(new Set([...openingZs, ...filletZs.filter(inCabin), layout.zRoofApex, roofMidZ, ...uniformZs].map((z) => Math.round(z * 1e5) / 1e5))).sort((a, b) => a - b);
  const hasHatch = layout.rearOpening === 'hatch';
  const hatchInnerHalfWidth = rearPortalHalfWidth(layout);
  const cabinFor = (z: number, yTopOverride?: number): ProfilePoint[] => {
    const top = yTopOverride ?? cabinTopAt(layout, z);
    const blendSpan = Math.max(0.06, (layout.zRoofFront - layout.zRoofRear) * 0.45);
    const rearBlend = z <= layout.zRoofRear ? 1 : z >= layout.zRoofRear + blendSpan ? 0 : 1 - (z - layout.zRoofRear) / blendSpan;
    const section = hasHatch
      ? cabinSection(layout, tumblehome, top, resolution.arcSegments, hatchInnerHalfWidth - GAP, rearBlend, resolution.roofCrownSegments)
      : cabinSection(layout, tumblehome, top, resolution.arcSegments, undefined, 0, resolution.roofCrownSegments);
    // Same hold as the side frames (greenhouseWallX): behind the C pillar the base tucks in with the body's belt shelf.
    const shelf = beltShelfHalfWidthAt(layout, z);
    return section.map(([x, y]): ProfilePoint => [Math.min(x, shelf), y]);
  };
  const cabinStations: LoftStation[] = [];
  if (layout.rearVerticalFraction > 0) cabinStations.push({ z: layout.zCabinRearBase, points: cabinFor(layout.zCabinRearBase, layout.yBelt) });
  for (const z of cabinUnique) {
    const top = z <= layout.zCabinRearBase + 1e-6 ? (layout.rearVerticalFraction > 0 ? vertical : layout.yBelt) : cabinTopAt(layout, z);
    cabinStations.push({ z, points: cabinFor(z, top) });
  }
  const flatTop = resolution.arcSegments + 1;
  const onWindshield = (z: number): boolean => z > wsZHigh + 1e-5 && z < wsZLow - 1e-5;
  const onRearGlass = (z: number): boolean => hasRearWindow && z > rearWinZLow + 1e-5 && z < rearWinZHigh - 1e-5;

  // ---- Side window design: era-driven beltline, arched DLO following cant-rail, muscular C-pillar ----
  const isBoxyClassic = (layout.noseShape === 'boxy' && layout.rearShape === 'upright') || layout.era === 'eighties';
  const beltRise = Math.max(0, layout.beltRiseDelta + (
    isBoxyClassic || layout.bodyStyle === 'pickup'
      ? 0.005
      : layout.era === 'modern'
        ? 0.054
        : layout.era === 'two-thousands'
          ? 0.04
          : 0.024));
  const beltFrontY = layout.yBelt + 0.026;
  const windowBottomBound = aboveBeltline(layout, beltFrontY, beltRise);
  // Crisp weatherstrip / chrome beltline ribbon hugging the rising window sill (body paint shows cleanly below!).
  const beltTrimBounds: readonly Bound[] = [
    aboveBeltline(layout, beltFrontY - 0.02, beltRise),
    belowBeltline(layout, beltFrontY - 0.001, beltRise),
  ];
  const useChromeBelt = layout.era === 'eighties' || layout.era === 'modern' || layout.era === 'two-thousands';
  const useBlackoutPillars = layout.era === 'modern' || layout.era === 'two-thousands';
  // Pillar thickness (DrivAerNet E) scales the A pillar, the B pillar gap between door windows and the C pillar.
  const windowGap = 0.03 * layout.pillarScale;
  const aPillarInset = (layout.era === 'eighties' ? 0.06 : 0.054) * layout.pillarScale;
  const roofFrameInset = 0.034;

  // Hatchbacks have a bold, wide solid painted C-pillar (like Peugeot 308 / Fiat Argo / VW Golf) so the rear
  // quarter window reads as a sleek compact tapered opera window rather than a long rectangular bus pane.
  const targetCPillarInset = Math.max(0.05, layout.pillarScale *
    (layout.bodyStyle === 'hatch'
      ? layout.sideDoorCount === 4
        ? 0.22
        : 0.17
      : layout.bodyStyle === 'wagon' || layout.bodyStyle === 'suv'
        ? 0.13
        : layout.bodyStyle === 'sedan'
          ? 0.12
          : 0.085));

  const doorRailBounds = cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: 0.085 * layout.pillarScale });

  const apertures: ApertureSocket[] = [];
  const fixedSideMeshes: MeshData[] = [];
  const fixedPillarTrimMeshes: MeshData[] = [];
  const fixedBrightTrimMeshes: MeshData[] = [];
  let hasQuarterWindow = false;

  for (const side of [1, -1] as const) {
    const sideName = side === 1 ? 'left' : 'right';
    const normal = greenhouseSideNormal(side, layout, tumblehome);

    if (!isOpenRoof) {
      // Rear quarter fixed greenhouse side (behind the last door) — exact watertight match to cant-rail & C-pillar!
      const rearOuter = buildSideSpanOuter(layout, layout.zCabinRearBase, layout.zDoorsRear, cabinUnique);
      let quarter2D: Point2[] | null = null;
      for (const cInset of [targetCPillarInset, Math.min(targetCPillarInset, 0.16), 0.075]) {
        const qBounds: Bound[] = [
          zAtMost(layout.zDoorsRear - windowGap),
          zAtLeast(layout.zCabinRearBase + Math.max(0.08, cInset * 0.72)),
          windowBottomBound,
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: cInset }),
        ];
        quarter2D = windowPolygon2D(buildSideSpanOuter(layout, layout.zCabinRearBase, layout.zDoorsRear, railSampleZs), qBounds, 0.12);
        if (quarter2D) break;
      }
      if (quarter2D) {
        hasQuarterWindow = true;
        apertures.push({ id: `window.quarter.${sideName}`, role: 'side', corners: sidePolygonTo3D(side, layout, tumblehome, quarter2D), normal, darkBacking: false });
      }
      const rearFrame = buildSideFrameMesh(side, layout, tumblehome, rearOuter, quarter2D);
      if (rearFrame) fixedSideMeshes.push(rearFrame);

      // Beltline weatherstrip ribbon under the quarter window + C-divider blackout on modern/00s
      if (quarter2D) {
        const qMaxZ = Math.max(...quarter2D.map(([z]) => z));
        const qMinZ = Math.min(...quarter2D.map(([z]) => z));
        const rearStrip = clipPolygonByBounds(rearOuter, [zAtLeast(qMinZ - 0.02), ...beltTrimBounds]);
        const rearStripMesh = buildSideFrameMesh(side, layout, tumblehome, rearStrip, null, TRIM_NORMAL_OFFSET);
        if (rearStripMesh) {
          if (layout.era === 'eighties') fixedBrightTrimMeshes.push(rearStripMesh);
          else fixedPillarTrimMeshes.push(rearStripMesh);
        }
        if (useChromeBelt && layout.era !== 'eighties') {
          const chromeSpear = clipPolygonByBounds(rearOuter, [
            zAtLeast(qMinZ - 0.02),
            aboveBeltline(layout, beltFrontY - 0.022, beltRise),
            belowBeltline(layout, beltFrontY - 0.011, beltRise),
          ]);
          const spearMesh = buildSideFrameMesh(side, layout, tumblehome, chromeSpear, null, TRIM_NORMAL_OFFSET + 0.0012);
          if (spearMesh) fixedBrightTrimMeshes.push(spearMesh);
        }
        if (useBlackoutPillars && layout.zDoorsRear - qMaxZ > 0.008) {
          const cDivPoly = clipPolygonByBounds(rearOuter, [
            zAtLeast(qMaxZ - 0.002),
            zAtMost(layout.zDoorsRear),
            aboveBeltline(layout, beltFrontY - 0.008, beltRise),
            ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
          ]);
          const cDivMesh = buildSideFrameMesh(side, layout, tumblehome, cDivPoly, null, TRIM_NORMAL_OFFSET);
          if (cDivMesh) fixedPillarTrimMeshes.push(cDivMesh);
        }
      }
    }

    // Front A-pillar sail ahead of the front door: watertight painted A-pillar + sleek gloss-black mirror gusset
    const firstDoorFront = layout.doors.find((door) => door.side === side && door.row === 'front')?.zFront ?? layout.zCowl;
    if (!isOpenCockpit && firstDoorFront < layout.zCowl - 0.01) {
      const sailOuter = buildSideSpanOuter(layout, firstDoorFront, layout.zCowl, cabinUnique);
      const sailFrame = buildSideFrameMesh(side, layout, tumblehome, sailOuter, null);
      if (sailFrame) fixedSideMeshes.push(sailFrame);
      const sailGusset = clipPolygonByBounds(sailOuter, [
        zAtLeast(firstDoorFront + 0.004),
        aboveBeltline(layout, beltFrontY - 0.02, beltRise),
        ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: 0.08 * layout.pillarScale }),
      ]);
      const sailGussetMesh = buildSideFrameMesh(side, layout, tumblehome, sailGusset, null, TRIM_NORMAL_OFFSET);
      if (sailGussetMesh) fixedPillarTrimMeshes.push(sailGussetMesh);
    }
  }

  // ---- Fixed greenhouse roof & continuous cant-rails (adapts for convertible, targa, and open-cockpit) ----
  // The removable panel ends where the arch begins: right behind the front seat backs (docs: ground.car.md §4.6).
  const targaOpenRearZ = targaArchZ(layout) + TARGA_ARCH_HALF_WIDTH;
  const targaOpenFrontZ = layout.zRoofFront - 0.04;
  const greenhouseGroups = buildStationLoftGroups({
    stations: cabinStations,
    uScaleMeters: 2,
    classify: (s, i) => {
      const zMid = ((cabinStations[s]?.z ?? 0) + (cabinStations[s + 1]?.z ?? 0)) / 2;
      if (i === 0) return null;
      if (isOpenCockpit) return null;
      if (roofType === 'convertible-open' && zMid < layout.zRoofFront - 0.02) return null;
      if (isTarga && zMid > targaOpenRearZ && zMid < targaOpenFrontZ) return null;
      if (i >= flatTop && onWindshield(zMid)) return null;
      if (hasHatch && i >= flatTop && zMid < layout.zRoofRear - 1e-6) return null;
      if (!hasHatch && i >= flatTop && onRearGlass(zMid)) return null;
      return 'body';
    },
  });
  const roofLoft = greenhouseGroups.get('body');
  const greenhouseParts = [...(roofLoft ? [roofLoft] : []), ...fixedSideMeshes];
  if (greenhouseParts.length > 0) {
    const greenhouse = mergeMeshes(greenhouseParts);
    parts.push({ partId: 'body.greenhouse', label: 'Cabine', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint-upper', material: materials.upper, mesh: greenhouse });
    weldable.add('body.greenhouse');
    parts.push({ partId: 'interior.headliner', label: 'Forro interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: materials.inner, mesh: buildInnerShell(greenhouse, INNER_SHELL) });
  }
  if (fixedPillarTrimMeshes.length > 0) {
    parts.push({
      partId: 'body.greenhouse-trim', label: 'Friso de janela', ownerModule: OWNER, tags: ['body', 'trim'],
      materialSlot: 'pillar-trim', material: materials.pillarTrim, mesh: mergeMeshes(fixedPillarTrimMeshes),
    });
  }
  if (fixedBrightTrimMeshes.length > 0) {
    parts.push({
      partId: 'body.greenhouse-bright-trim', label: 'Friso cromado de janela', ownerModule: OWNER, tags: ['body', 'trim'],
      materialSlot: 'bright-trim', material: materials.brightTrim, mesh: mergeMeshes(fixedBrightTrimMeshes),
    });
  }

  const addPanel = (
    group: string,
    label: string,
    skins: readonly PanelSkin[],
    origin: VectorTuple,
    tags: readonly string[],
    extraTrim?: MeshData | null,
    extraBrightTrim?: MeshData | null,
  ): void => {
    groupOrigins.set(group, origin);
    skins.forEach((skin, index) => {
      const partId = `${group}.skin${index === 0 ? '' : `-${index}`}`;
      parts.push({
        partId, label, ownerModule: OWNER, tags: ['body', ...tags], materialSlot: skin.slot, material: skin.material,
        mesh: relativeToOrigin(skin.mesh, origin), position: origin, attachGroup: group,
      });
      if (!skin.flat) weldable.add(partId);
    });
    if (extraTrim) {
      parts.push({
        partId: `${group}.pillar-trim`, label: `${label} (acabamento de coluna)`, ownerModule: OWNER, tags: ['body', 'trim', ...tags],
        materialSlot: 'pillar-trim', material: materials.pillarTrim,
        mesh: relativeToOrigin(extraTrim, origin), position: origin, attachGroup: group,
      });
    }
    if (extraBrightTrim) {
      parts.push({
        partId: `${group}.bright-trim`, label: `${label} (friso cromado)`, ownerModule: OWNER, tags: ['body', 'trim', ...tags],
        materialSlot: 'bright-trim', material: materials.brightTrim,
        mesh: relativeToOrigin(extraBrightTrim, origin), position: origin, attachGroup: group,
      });
    }
    // The offset drops the faces it flips (tight corners), which leaves their vertices unused.
    const inner = compactUnusedVertices(mergeMeshes(skins.map((skin) => buildInnerShell(skin.mesh, INNER_SHELL))));
    parts.push({
      partId: `${group}.inner`, label: `${label} (lado interno)`, ownerModule: OWNER, tags: ['interior', ...tags], materialSlot: 'interior', material: materials.inner,
      mesh: relativeToOrigin(inner, origin), position: origin, attachGroup: group,
    });
  };

  // ---- Doors (watertight cant-rail fit, arched DLO windows, frameless on convertibles/targa/open-cockpit) ----
  for (const door of layout.doors) {
    const sides = door.side === 1 ? 'positive' : 'negative';
    const gaps = doorEdgeGaps(layout, door);
    const lowerZs = linspace(door.zRear + gaps.rear, door.zFront - gaps.front, resolution.panelStations);
    const lowerSkin = buildStationLoftGroups({
      stations: panelStations(lowerZs, lowerFor, ix.doorBottom, ix.greenhouseBase, true, false), uScaleMeters: 2, sides,
    }).get('main');

    const frameStart = door.zRear + gaps.rear;
    const frameEnd = Math.min(door.zFront, layout.zCowl) - gaps.front;
    const doorOuter = buildSideSpanOuter(layout, frameStart, frameEnd, cabinUnique);
    const doorWin2D = isOpenRoof
      ? null
      : windowPolygon2D(
          buildSideSpanOuter(layout, frameStart, frameEnd, railSampleZs),
          [zAtLeast(door.zRear + windowGap), zAtMost(door.zFront - windowGap), windowBottomBound, ...doorRailBounds],
          0.12,
        );
    const origin = doorHingeOrigin(layout, door);
    if (doorWin2D) {
      apertures.push({
        id: `window.${door.id}`, role: 'side',
        corners: sidePolygonTo3D(door.side, layout, tumblehome, doorWin2D),
        normal: greenhouseSideNormal(door.side, layout, tumblehome),
        attachGroup: door.id, attachOrigin: origin, darkBacking: false,
      });
    }
    const frameSkin = isOpenRoof || (isTarga && door.row === 'front') ? null : buildSideFrameMesh(door.side, layout, tumblehome, doorOuter, doorWin2D);

    // Beltline weatherstrip ribbon, bright era window spear, & B-pillar / C-divider blackout appliques
    const trimPieces: MeshData[] = [];
    const brightPieces: MeshData[] = [];
    const beltStrip = clipPolygonByBounds(doorOuter, beltTrimBounds);
    const beltMesh = buildSideFrameMesh(door.side, layout, tumblehome, beltStrip, null, TRIM_NORMAL_OFFSET);
    if (beltMesh) {
      if (layout.era === 'eighties') brightPieces.push(beltMesh);
      else trimPieces.push(beltMesh);
    }
    if (useChromeBelt && layout.era !== 'eighties') {
      const spearPoly = clipPolygonByBounds(doorOuter, [
        aboveBeltline(layout, beltFrontY - 0.022, beltRise),
        belowBeltline(layout, beltFrontY - 0.011, beltRise),
      ]);
      const spearMesh = buildSideFrameMesh(door.side, layout, tumblehome, spearPoly, null, TRIM_NORMAL_OFFSET + 0.0012);
      if (spearMesh) brightPieces.push(spearMesh);
    }

    if (useBlackoutPillars && !isOpenRoof && !(isTarga && door.row === 'front')) {
      const bPillarZ0 = door.row === 'front' ? frameStart : door.zFront - windowGap + 0.002;
      const bPillarZ1 = door.row === 'front' ? door.zRear + windowGap - 0.002 : frameEnd;
      if (bPillarZ1 > bPillarZ0 + 0.006) {
        const bPoly = clipPolygonByBounds(doorOuter, [
          zAtLeast(bPillarZ0),
          zAtMost(bPillarZ1),
          aboveBeltline(layout, beltFrontY - 0.008, beltRise),
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
        ]);
        const bMesh = buildSideFrameMesh(door.side, layout, tumblehome, bPoly, null, TRIM_NORMAL_OFFSET);
        if (bMesh) trimPieces.push(bMesh);
      }
      if (door.row === 'rear' && hasQuarterWindow) {
        const rearDivPoly = clipPolygonByBounds(doorOuter, [
          zAtLeast(frameStart),
          zAtMost(door.zRear + windowGap - 0.002),
          aboveBeltline(layout, beltFrontY - 0.008, beltRise),
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
        ]);
        const rearDivMesh = buildSideFrameMesh(door.side, layout, tumblehome, rearDivPoly, null, TRIM_NORMAL_OFFSET);
        if (rearDivMesh) trimPieces.push(rearDivMesh);
      }
    }

    const skins: PanelSkin[] = [
      ...(lowerSkin ? [{ mesh: lowerSkin, material: materials.lower, slot: 'paint' }] : []),
      ...(frameSkin ? [{ mesh: frameSkin, material: materials.upper, slot: 'paint-upper' }] : []),
    ];
    const doorTrim = trimPieces.length > 0 ? mergeMeshes(trimPieces) : null;
    const doorBright = brightPieces.length > 0 ? mergeMeshes(brightPieces) : null;
    addPanel(door.id, door.row === 'front' ? 'Porta dianteira' : 'Porta traseira', skins, origin, ['door'], doorTrim, doorBright);
    pivots.push({
      pivot: {
        id: door.id, label: `${door.row === 'front' ? 'Porta dianteira' : 'Porta traseira'} ${door.side === 1 ? 'esquerda' : 'direita'}`, parentPivotId: null,
        kind: 'rotation', role: 'door-hinge', ownerModule: OWNER, origin, axis: [0, -door.side, 0], limits: [0, 68], partIds: [],
      },
      groups: [door.id],
    });
    // Low door sill kick-plate at the bottom of the doorway (leaves cabin unobstructed when doors open).
    const jambX = door.side * (layout.halfWidth - 0.068);
    const w = Math.abs(door.zFront - door.zRear);
    const sillH = 0.09;
    const jambFrame = createSurfaceFrame([jambX, layout.yFloor + sillH * 0.5 + 0.03, (door.zFront + door.zRear) / 2], [door.side, 0, 0], [0, 1, 0]);
    parts.push({
      partId: `interior.jamb.${door.id}`, label: 'Soleira da porta', ownerModule: OWNER, tags: ['interior'], materialSlot: 'jamb', material: materials.jamb,
      mesh: buildExtrudedOutlineMesh({ outline: [[-w / 2, -sillH / 2], [w / 2, -sillH / 2], [w / 2, sillH / 2], [-w / 2, sillH / 2]], frame: jambFrame, depth: 0 }),
    });
  }

  // ---- Recessed dark aperture weatherstrip seals behind door, hood & trunk seams (LOD0 & LOD1) ----
  const apertureSeals: MeshData[] = [];
  if (resolution.panelStations > 3) {
    const sillTopY = layout.yFloor + 0.132;
    const lowerDoorH = Math.max(0.18, layout.yBelt - sillTopY);
    const sealDepth = 0.024;
    for (const side of [1, -1] as const) {
      const frontDoor = layout.doors.find((d) => d.side === side && d.row === 'front');
      if (frontDoor) {
        // Seals sit 1,2 cm behind the narrowest skin of their span (the barrel side tucks in at sill and shoulder).
        const sealX = (z: number): number => minSkinHalfWidth(layout, z, sillTopY, sillTopY + lowerDoorH) - 0.012 - sealDepth / 2;
        const xSkin = sealX(frontDoor.zFront);
        const xMid = sealX(layout.zBPillar);
        const xRear = sealX(layout.zDoorsRear);
        apertureSeals.push(buildBoxMesh([side * xSkin, sillTopY + lowerDoorH * 0.5, frontDoor.zFront], [sealDepth, lowerDoorH, 0.022]));
        apertureSeals.push(buildBoxMesh([side * xMid, sillTopY + lowerDoorH * 0.5, layout.zBPillar], [sealDepth, lowerDoorH, 0.026]));
        const bTopY = sideTopAt(layout, layout.zBPillar) - 0.02;
        if (!isOpenRoof && !isTarga && bTopY > layout.yBelt + 0.08) {
          const bMidY = (layout.yBelt + bTopY) * 0.5;
          const bGlassX = greenhouseSideX(layout, tumblehome, bMidY) - 0.032;
          apertureSeals.push(buildBoxMesh([side * bGlassX, bMidY, layout.zBPillar], [0.022, bTopY - layout.yBelt, 0.024]));
        }
        if (layout.sideDoorCount === 4) {
          apertureSeals.push(buildBoxMesh([side * xRear, sillTopY + lowerDoorH * 0.5, layout.zDoorsRear], [sealDepth, lowerDoorH, 0.022]));
        }
        const doorSpanLen = frontDoor.zFront - layout.zDoorsRear + 0.01;
        const doorMidZ = (frontDoor.zFront + layout.zDoorsRear) * 0.5;
        const sillSealX = Math.min(...[frontDoor.zFront, doorMidZ, layout.zDoorsRear].map((z) => skinHalfWidthAt(layout, z, sillTopY - 0.015))) - 0.024;
        apertureSeals.push(buildBoxMesh([side * sillSealX, sillTopY - 0.004, doorMidZ], [0.024, 0.022, doorSpanLen]));
      }
    }
    // Sloped hood perimeter drip rails strictly tucked UNDER the curved hood-fender shut line (never poking above the hood!).
    const hoodZ0 = layout.zCowl + 0.015;
    const hoodZ1 = layout.zHoodEnd - 0.035;
    if (hoodZ1 > hoodZ0 + 0.1) {
      // Centre the rail on the real shut line (the hood cut-out ends at the greenhouse-base point), so the gap shows the dark jamb.
      const hoodEdgeX = Math.max(0.22, (lowerFor(hoodZ1)[ix.greenhouseBase] as ProfilePoint)[0]);
      // The rail is straight; the body top at its x dips at the front corner (shoulder + plan rounding). Read the
      // real top along the rail and lower the whole rail by its worst overshoot so it never pokes through.
      const railX = hoodEdgeX + 0.014;
      let yRear = skinTopAt(layout, hoodZ0, railX) - 0.034;
      let yFront = skinTopAt(layout, hoodZ1, railX) - 0.038;
      let overshoot = 0;
      for (let k = 0; k <= 8; k += 1) {
        const z = hoodZ0 + ((hoodZ1 - hoodZ0) * k) / 8;
        const lineY = yRear + ((yFront - yRear) * k) / 8;
        overshoot = Math.max(overshoot, lineY - (skinTopAt(layout, z, railX) - 0.02));
      }
      yRear -= overshoot;
      yFront -= overshoot;
      const railOutline: OutlinePoint[] = [
        [-hoodZ1, yFront - 0.014],
        [-hoodZ0, yRear - 0.014],
        [-hoodZ0, yRear],
        [-hoodZ1, yFront],
      ];
      for (const side of [1, -1] as const) {
        const rx = side * hoodEdgeX - 0.014;
        apertureSeals.push(
          buildExtrudedOutlineMesh({
            outline: railOutline,
            frame: createSurfaceFrame([rx, 0, 0], [1, 0, 0], [0, 1, 0]),
            depth: 0.028,
            includeBack: true,
          }),
        );
      }
      apertureSeals.push(buildBoxMesh([0, yFront - 0.008, hoodZ1], [hoodEdgeX * 2, 0.016, 0.026]));
      apertureSeals.push(buildBoxMesh([0, yRear - 0.006, hoodZ0], [hoodEdgeX * 2, 0.016, 0.026]));
    }

    if (hasTrunk) {
      const trunkLen = Math.max(0.18, layout.zCabinRearBase - trunkStart);
      const trunkEdgeX = Math.max(0.22, halfWidthAt(layout, trunkStart, 0) - layout.greenhouseInset - 0.032);
      const flatDeck = layout.trunkLidSlope === 0 && layout.trunkLidCurvature === 0;
      for (const side of [1, -1] as const) {
        if (flatDeck) {
          apertureSeals.push(buildBoxMesh([side * trunkEdgeX, layout.yBelt - 0.026, trunkStart + trunkLen / 2], [0.028, 0.016, trunkLen]));
          continue;
        }
        // A tilted or crowned lid (ADR-14): the rail follows the deck, 26 mm under it, instead of staying at the belt.
        const top: OutlinePoint[] = [];
        for (let k = 0; k <= 8; k += 1) {
          const z = trunkStart + (trunkLen * k) / 8;
          top.push([-z, layout.yBelt - deckDropAt(layout, z) - 0.018]);
        }
        const outline = counterClockwise([...top, ...top.map(([u, v]): OutlinePoint => [u, v - 0.016]).reverse()]);
        apertureSeals.push(buildExtrudedOutlineMesh({ outline, frame: createSurfaceFrame([side * trunkEdgeX - 0.014, 0, 0], [1, 0, 0], [0, 1, 0]), depth: 0.028, includeBack: true }));
      }
      apertureSeals.push(buildBoxMesh([0, layout.yBelt - 0.022, layout.zCabinRearBase - 0.015], [trunkEdgeX * 2, 0.016, 0.026]));
    }
    if (hasHatch && !isOpenRoof) {
      // Continuous rear portal EPDM rubber weatherstrip flange along the roof header & C-pillar jambs (no roof, no header: it would hang in the air)
      const hdrY = cabinTopAt(layout, layout.zRoofRear) - ROOF_CROWN - 0.022;
      const hdrHalf = Math.max(0.24, greenhouseSideX(layout, tumblehome, hdrY) - layout.roofCornerRadius - 0.012);
      apertureSeals.push(buildBoxMesh([0, hdrY, layout.zRoofRear - 0.01], [hdrHalf * 2, 0.016, 0.022]));
    }
  }
  if (apertureSeals.length > 0) {
    parts.push({
      partId: 'interior.aperture-seals', label: 'Vedações e batentes de painéis', ownerModule: OWNER, tags: ['interior'],
      materialSlot: 'jamb', material: materials.jamb, mesh: mergeMeshes(apertureSeals),
    });
  }

  // ---- Hood ----
  const hoodZs = panelZs(layout.zCowl + GAP, layout.zHoodEnd - GAP, resolution.panelStations);
  const hoodSkin = buildStationLoftGroups({ stations: panelStations(hoodZs, lowerFor, ix.greenhouseBase, ix.last, true, false), uScaleMeters: 2 }).get('main');
  if (hoodSkin) {
    const origin: VectorTuple = [0, lowerTopAt(layout, layout.zCowl), layout.zCowl + GAP];
    addPanel('hood', 'Capô', [{ mesh: hoodSkin, material: materials.lower, slot: 'paint' }], origin, ['hood']);
    pivots.push({
      pivot: { id: 'hood', label: 'Capô', parentPivotId: null, kind: 'rotation', role: 'hood-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 58], partIds: [] },
      groups: ['hood'],
    });
  }

  // ---- Front and rear faces (full-height low-sill rear portal for both hatch liftgates and L-shaped sedan trunks) ----
  const toOuterLoop = (points: readonly ProfilePoint[]): Point2[] => {
    const clean = [points[0] as ProfilePoint, ...points.slice(3)];
    return normalizePolygon([...clean, ...clean.slice(1, -1).reverse().map(([x, y]): Point2 => [-x, y])]);
  };
  const flatCap = (polygon: readonly Point2[], z: number, facing: 1 | -1): MeshData => {
    const frame = createSurfaceFrame([0, 0, z], [0, 0, facing], [0, 1, 0]);
    const outline = normalizePolygon(polygon.map(([x, y]): Point2 => [x * facing, y])) as OutlinePoint[];
    return buildExtrudedOutlineMesh({ outline, frame, depth: 0 });
  };
  const noseSection = sectionAt(layout, layout.zNose, 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  parts.push({ partId: 'body.front-face', label: 'Frente', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: flatCap(toOuterLoop(noseSection), layout.zNose, 1) });

  const tailSection = sectionAt(layout, layout.zTail, layout.bed ? 'bed-start' : 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  const tailLoop = layout.bed
    ? normalizePolygon([...tailSection, ...tailSection.slice(1, -1).reverse().map(([x, y]): Point2 => [-x, y])])
    : toOuterLoop(tailSection);
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  const bumperTop = bumperTopY(layout, -1);
  const splitY = layout.bed ? layout.bed.yFloor : bumperTop + 0.018;
  const lowerFace = normalizePolygon(clipPolygonHalfPlane(tailLoop, 0, -1, splitY));
  const rearFaces: MeshData[] = [flatCap(lowerFace, layout.zTail, -1)];
  const upperFace = clipPolygonHalfPlane(tailLoop, 0, 1, -splitY);
  if (layout.bed) {
    for (const sign of [1, -1]) {
      const railEnd = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -(tailHalf - bedWallAt(layout, layout.zTail) + 0.001)));
      if (railEnd.length >= 3) rearFaces.push(flatCap(railEnd, layout.zTail, -1));
    }
  } else if (hasHatch || hasTrunk) {
    for (const sign of [1, -1]) {
      const sidePiece = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -hatchInnerHalfWidth));
      if (sidePiece.length >= 3) rearFaces.push(flatCap(sidePiece, layout.zTail, -1));
    }
  } else if (upperFace.length >= 3) {
    rearFaces.push(flatCap(normalizePolygon(upperFace), layout.zTail, -1));
  }
  parts.push({ partId: 'body.rear-face', label: 'Traseira', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: mergeMeshes(rearFaces) });

  // Center rear vertical fascia panel shared by L-shaped sedan trunk lids and monolithic hatchback liftgates
  const middleRearPoly = normalizePolygon(
    clipPolygonHalfPlane(clipPolygonHalfPlane(upperFace, 1, 0, hatchInnerHalfWidth - GAP), -1, 0, hatchInnerHalfWidth - GAP),
  );
  const buildRearLowerClosurePanel = (): MeshData | null =>
    middleRearPoly.length >= 3 ? flatCap(middleRearPoly.map(([x, y]): Point2 => [x, Math.max(y, splitY + GAP)]), layout.zTail, -1) : null;

  // ---- Sedan L-shaped trunk lid (continuous horizontal deck + curved tail roll + vertical rear fascia between fixed quarter fenders) ----
  if (hasTrunk) {
    const trunkZs = panelZs(layout.zTail, layout.zCabinRearBase - GAP, Math.max(4, Math.round(resolution.panelStations * 0.8)));
    const trunkDeck = buildStationLoftGroups({ stations: panelStations(trunkZs, lowerFor, ix.greenhouseBase + 1, ix.last, true, false), uScaleMeters: 2 }).get('main');
    const trunkRearPanel = buildRearLowerClosurePanel();
    const trunkSkins: PanelSkin[] = [
      ...(trunkDeck ? [{ mesh: trunkDeck, material: materials.lower, slot: 'paint' }] : []),
      ...(trunkRearPanel ? [{ mesh: trunkRearPanel, material: materials.lower, slot: 'paint', flat: true }] : []),
    ];
    if (trunkSkins.length > 0) {
      const origin: VectorTuple = [0, layout.yBelt, layout.zCabinRearBase - GAP];
      addPanel('trunk', 'Tampa do porta-malas', trunkSkins, origin, ['trunk']);
      pivots.push({
        pivot: { id: 'trunk', label: 'Porta-malas', parentPivotId: null, kind: 'rotation', role: 'trunk-hinge', ownerModule: OWNER, origin, axis: [1, 0, 0], limits: [0, 74], partIds: [] },
        groups: ['trunk'],
      });
    }
  }

  // ---- Monolithic Hatchback / Wagon / SUV Liftgate (continuous roof-to-bumper closure: 4-sided framed upper glass surround + curved beltline tail-roll + lower fascia) ----
  if (hasHatch) {
    const hatchTopZ = Math.max(layout.zCabinRearBase + 0.002, layout.zRoofRear - GAP);
    const hatchStations: LoftStation[] = cabinStations.filter((station) => station.z < hatchTopZ - MIN_STATION_GAP_METERS);
    hatchStations.push({ z: hatchTopZ, points: cabinFor(hatchTopZ) });
    const hatchSkin =
      !isOpenRoof && hatchStations.length >= 2
        ? buildStationLoftGroups({
            stations: hatchStations,
            uScaleMeters: 2,
            classify: (s, i) => {
              const zMid = ((hatchStations[s]?.z ?? 0) + (hatchStations[s + 1]?.z ?? 0)) / 2;
              if (i < flatTop) return null;
              // Keep i === flatTop (solid painted left & right liftgate side pillars!) and cut out only i > flatTop for the rear glass!
              if (onRearGlass(zMid) && i > flatTop) return null;
              return 'main';
            },
          }).get('main')
        : undefined;
    // Seamless curved beltline transition joining the bottom of hatchSkin (zCabinRearBase) straight into the vertical lower panel (zTail) at exact width ±(hatchInnerHalfWidth - GAP).
    const hatchDeck =
      layout.zCabinRearBase - layout.zTail > 0.003
        ? buildStationLoftGroups({
            stations: panelStations(panelZs(layout.zTail, layout.zCabinRearBase, resolution.panelStations > 6 ? 4 : 2), lowerFor, ix.greenhouseBase + 1, ix.last, true, false),
            uScaleMeters: 2,
          }).get('main')
        : undefined;
    const panel = buildRearLowerClosurePanel();
    const origin: VectorTuple = isOpenRoof
      ? [0, layout.yBelt, layout.zCabinRearBase - GAP]
      : [0, cabinTopAt(layout, layout.zRoofRear), layout.zRoofRear];
    const skins: PanelSkin[] = [
      ...(hatchSkin ? [{ mesh: hatchSkin, material: materials.upper, slot: 'paint-upper' }] : []),
      ...(hatchDeck ? [{ mesh: hatchDeck, material: materials.lower, slot: 'paint' }] : []),
      ...(panel ? [{ mesh: panel, material: materials.lower, slot: 'paint', flat: true }] : []),
    ];
    addPanel('hatch', 'Tampa traseira', skins, origin, ['hatch']);
    pivots.push({
      pivot: { id: 'hatch', label: 'Tampa traseira', parentPivotId: null, kind: 'rotation', role: 'hatch-hinge', ownerModule: OWNER, origin, axis: [1, 0, 0], limits: [0, 82], partIds: [] },
      groups: ['hatch'],
    });
  }

  // ---- Pickup tailgate ----
  if (layout.bed) {
    const inner = tailHalf - bedWallAt(layout, layout.zTail);
    const frame = createSurfaceFrame([0, 0, layout.zTail], [0, 0, -1], [0, 1, 0]);
    const outline: OutlinePoint[] = [[-inner + GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yRail - GAP], [-inner + GAP, layout.bed.yRail - GAP]];
    const gate = buildExtrudedOutlineMesh({ outline, frame, depth: 0.05, backOffset: -0.05, includeBack: true });
    const origin: VectorTuple = [0, layout.bed.yFloor, layout.zTail + 0.025];
    groupOrigins.set('tailgate', origin);
    parts.push({ partId: 'tailgate.skin', label: 'Tampa da caçamba', ownerModule: OWNER, tags: ['body', 'tailgate'], materialSlot: 'paint', material: materials.lower, mesh: relativeToOrigin(gate, origin), position: origin, attachGroup: 'tailgate' });
    pivots.push({
      pivot: { id: 'tailgate', label: 'Tampa da caçamba', parentPivotId: null, kind: 'rotation', role: 'tailgate-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 90], partIds: [] },
      groups: ['tailgate'],
    });
  }

  // ---- Exact crowned 3D windshield & rear window apertures matching the curved roof arch with zero gap ----
  const wsZHighEffective = isOpenCockpit ? wsZLow - (wsZLow - wsZHigh) * 0.36 : wsZHigh;
  const wsLowSec = cabinFor(wsZLow);
  const wsHighSec = cabinFor(wsZHighEffective);
  const wL0 = wsLowSec[flatTop] ?? [0.4, layout.yBelt];
  const wH0 = wsHighSec[flatTop] ?? [0.35, roofRearY];
  const wsNormal = normalize([0, wsZLow - wsZHighEffective, wH0[1] - wL0[1]]);
  // The glass follows the roof crown point for point: its upper edge takes the crown samples of the section at the header,
  // its lower edge those at the cowl, sample k paired with sample k (the curved glass is a strip between the two).
  apertures.push({
    id: 'window.windshield', role: 'windshield', darkBacking: false,
    corners: apertureLoop(wsLowSec.slice(flatTop), wsHighSec.slice(flatTop), wsZLow, wsZHighEffective, 1),
    normal: wsNormal,
  });

  if (hasRearWindow && !isOpenRoof) {
    const rLowSec = cabinFor(rearWinZLow);
    const rHighSec = cabinFor(rearWinZHigh);
    const rL0 = rLowSec[flatTop] ?? [greenhouseSideX(layout, tumblehome, rearLow) - layout.roofCornerRadius, rearLow];
    const rH0 = rHighSec[flatTop] ?? [greenhouseSideX(layout, tumblehome, rearHigh) - layout.roofCornerRadius, rearHigh];
    const rearNormal = normalize([0, rearWinZHigh - rearWinZLow, -(rH0[1] - rL0[1])]);
    // The hatch glass starts inside the painted liftgate pillar (one sample in); the sedan's reaches the cant-rail arc.
    const rearFrom = hasHatch ? flatTop + 1 : flatTop;
    apertures.push({
      id: 'window.rear', role: 'rear', darkBacking: false,
      corners: apertureLoop(rLowSec.slice(rearFrom), rHighSec.slice(rearFrom), rearWinZLow, rearWinZHigh, -1),
      normal: rearNormal,
      ...(hasHatch ? { attachGroup: 'hatch', attachOrigin: groupOrigins.get('hatch') ?? [0, 0, 0] } : {}),
    });
  }

  // ---- Sunroof ----
  if (sunroof !== 'none' && roofType === 'hardtop') {
    const { front: rF, rear: rR } = roofFilletRadii(layout);
    const roofLength = layout.zRoofFront - layout.zRoofRear;
    const frontMargin = Math.max(0.16, rF + 0.045);
    const rearMargin = Math.max(0.16, rR + 0.045);
    const front = layout.zRoofFront - frontMargin;
    const maxPanoLen = Math.max(0.24, roofLength - frontMargin - rearMargin);
    const length = sunroof === 'sliding' ? Math.min(0.68, roofLength * 0.42, maxPanoLen) : maxPanoLen;
    const half = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - (sunroof === 'sliding' ? 0.12 : 0.07);
    const midZ = front - length / 2;
    const apexInside = Math.min(front, Math.max(front - length, layout.zRoofApex));
    const yPeak = Math.max(cabinTopAt(layout, midZ), cabinTopAt(layout, front), cabinTopAt(layout, front - length), cabinTopAt(layout, apexInside));
    const yEnds = Math.min(cabinTopAt(layout, front), cabinTopAt(layout, front - length));
    const y = Math.max(roofSurfaceY + 0.004, yPeak + 0.007);
    // The frame reaches down to the crown at its outer edge (the roof falls away from the centerline there), plus a hair.
    const seatBottom = yEnds - roofCrownDropAt(layout, tumblehome, yEnds, half + 0.006) - 0.004;
    const seatTop = y - 0.004;
    const seatHeight = Math.max(0.01, seatTop - seatBottom);
    const origin: VectorTuple = [0, y, front];
    const seatMesh = buildBoxMesh([0, seatBottom + seatHeight / 2, midZ], [half * 2 + 0.012, seatHeight, length + 0.012]);
    parts.push({
      partId: 'body.sunroof-frame',
      label: 'Moldura do teto solar',
      ownerModule: OWNER,
      tags: ['body', 'trim', 'sunroof'],
      materialSlot: 'trim',
      material: materials.pillarTrim,
      mesh: seatMesh,
    });
    apertures.push({
      id: 'window.sunroof', role: 'canopy', darkBacking: sunroof === 'sliding', normal: [0, 1, 0],
      corners: [[half, y, front - length], [-half, y, front - length], [-half, y, front], [half, y, front]],
      ...(sunroof === 'sliding' ? { attachGroup: 'sunroof', attachOrigin: origin } : {}),
    });
    if (sunroof === 'sliding') {
      groupOrigins.set('sunroof', origin);
      pivots.push({
        pivot: { id: 'sunroof', label: 'Teto solar', parentPivotId: null, kind: 'translation', role: 'sunroof-slide', ownerModule: OWNER, origin, axis: [0, 0, -1], limits: [0, Math.max(0.1, length * 0.75)], partIds: [] },
        groups: ['sunroof'],
      });
    }
  }

  const weldedParts = weldSeamNormals(parts, {
    includes: (partId) => weldable.has(partId),
    maxDistanceMeters: SEAM_WELD_DISTANCE_METERS,
    maxAngleRadians: SEAM_WELD_MAX_ANGLE_RADIANS,
  });
  return { parts: weldedParts, pivots, apertures, groupOrigins, hatchInnerHalfWidth };
}
