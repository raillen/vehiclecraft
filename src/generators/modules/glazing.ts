// Geometry of capability module `glazing` v5 (docs/vehicles/modules/glazing.md, ADR-08, ADR-09).
// Supports both planar apertures (side doors, quarter windows, sunroofs) and 3D crowned curved apertures
// (windshields & rear windows matching curved roof arches with zero gap).
// Glass on a movable panel is emitted in the panel's attach group with the panel hinge as node origin.
import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushVertex,
  recomputeSmoothNormals,
  relativeToOrigin,
  type MutableMeshBuilder,
} from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import { GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, type ApertureSocket } from '../../model/modules/glazing';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildExtrudedOutlineMesh, cross, normalize, toWorld, type OutlinePoint, type SurfaceFrame } from '../shared/panel';

function sub3(a: VectorTuple, b: VectorTuple): VectorTuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add3(a: VectorTuple, b: VectorTuple): VectorTuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale3(v: VectorTuple, s: number): VectorTuple {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function dot3(a: VectorTuple, b: VectorTuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function lerp3(a: VectorTuple, b: VectorTuple, t: number): VectorTuple {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function apertureFrame(socket: ApertureSocket): { frame: SurfaceFrame; outline: OutlinePoint[] } {
  const count = socket.corners.length;
  const mean = (axis: 0 | 1 | 2): number => socket.corners.reduce((sum, corner) => sum + corner[axis], 0) / count;
  const origin: VectorTuple = [mean(0), mean(1), mean(2)];
  const normal = normalize(socket.normal);
  const c0 = socket.corners[0] as VectorTuple;
  const c1 = socket.corners[1] as VectorTuple;
  const edge = normalize(sub3(c1, c0));
  const right = normalize(cross(cross(normal, edge), normal));
  const up = cross(normal, right);
  const frame: SurfaceFrame = { origin, right, up, normal };
  const outline = socket.corners.map((c): OutlinePoint => {
    const d = sub3(c, origin);
    return [dot3(d, right), dot3(d, up)];
  });
  let area = 0;
  for (let k = 0; k < outline.length; k += 1) {
    const [u0, v0] = outline[k] ?? [0, 0];
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [0, 0];
    area += u0 * v1 - u1 * v0;
  }
  return { frame, outline: area < 0 ? outline.reverse() : outline };
}

/** Edges shorter than this (meters) come from clipping round-off and fold the triangle fan of the pane. */
const MIN_OUTLINE_EDGE_METERS = 0.005;

/** Drops vertices closer than `minimum` to the previously kept one (keeps at least a triangle). */
function pruneShortEdges(outline: readonly OutlinePoint[], minimum: number): OutlinePoint[] {
  const kept: OutlinePoint[] = [];
  for (const point of outline) {
    const last = kept[kept.length - 1];
    if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) >= minimum) kept.push(point);
  }
  const first = kept[0];
  const last = kept[kept.length - 1];
  if (kept.length > 3 && first && last && Math.hypot(first[0] - last[0], first[1] - last[1]) < minimum) kept.pop();
  return kept.length >= 3 ? kept : [...outline];
}

/** True when every edge of `inset` keeps the direction of the matching edge of `outline` with cosine above 0.5 (no fold-over; a sharper turn collapses the edge and folds the bead ring built on it). */
function keepsShape(outline: readonly OutlinePoint[], inset: readonly OutlinePoint[]): boolean {
  return outline.every(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    const [a0, b0] = inset[k] ?? [u0, v0];
    const [a1, b1] = inset[(k + 1) % inset.length] ?? [u1, v1];
    const outerLength = Math.hypot(u1 - u0, v1 - v0);
    const insetLength = Math.hypot(a1 - a0, b1 - b0);
    const denominator = outerLength * insetLength;
    return denominator > 0 && ((u1 - u0) * (a1 - a0) + (v1 - v0) * (b1 - b0)) / denominator > 0.5;
  });
}

/**
 * Insets by `distance`, falling back to a 2 mm inset when the opening is too small for the requested one, and
 * to the bare outline when even that folds (very acute slivers, e.g. a door glass ahead of a raked A pillar).
 * Callers prune short edges first (once), so the pane and the frame keep the same vertex pairing.
 */
function safeInset(outline: readonly OutlinePoint[], distance: number): { readonly outline: OutlinePoint[]; readonly fitted: boolean } {
  const inset = insetConvexOutline(outline, distance);
  if (keepsShape(outline, inset)) return { outline: inset, fitted: true };
  const minimal = insetConvexOutline(outline, 0.002);
  return { outline: keepsShape(outline, minimal) ? minimal : [...outline], fitted: false };
}

/** Moves every edge of a convex CCW polygon inward by `distance`. */
export function insetConvexOutline(outline: readonly OutlinePoint[], distance: number): OutlinePoint[] {
  const count = outline.length;
  return outline.map(([u, v], k): OutlinePoint => {
    const [pu, pv] = outline[(k - 1 + count) % count] ?? [u, v];
    const [nu, nv] = outline[(k + 1) % count] ?? [u, v];
    const e1 = normalize([u - pu, v - pv, 0]);
    const e2 = normalize([nu - u, nv - v, 0]);
    const n1: readonly [number, number] = [-e1[1], e1[0]];
    const n2: readonly [number, number] = [-e2[1], e2[0]];
    const bisector = normalize([n1[0] + n2[0], n1[1] + n2[1], 0]);
    const cosine = Math.max(0.2, bisector[0] * n1[0] + bisector[1] * n1[1]);
    return [u + (bisector[0] * distance) / cosine, v + (bisector[1] * distance) / cosine];
  });
}

/** Adds an extruded 3D curved quad strip between two paired polylines `bottom[0..n-1]` and `top[0..n-1]`. */
function pushCurvedRibbon(
  builder: MutableMeshBuilder,
  bottom: readonly VectorTuple[],
  top: readonly VectorTuple[],
  normal: VectorTuple,
  backOffset: number,
  depth: number,
  closedSideCaps: boolean,
): void {
  const n = Math.min(bottom.length, top.length);
  if (n < 2) return;
  const frontShift = scale3(normal, backOffset + depth);
  const backShift = scale3(normal, backOffset);
  const fBot: number[] = [];
  const fTop: number[] = [];
  const bBot: number[] = [];
  const bTop: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1);
    const bp = bottom[i] as VectorTuple;
    const tp = top[i] as VectorTuple;
    const fb = add3(bp, frontShift);
    const ft = add3(tp, frontShift);
    fBot.push(pushVertex(builder, fb[0], fb[1], fb[2], normal[0], normal[1], normal[2], u, 0));
    fTop.push(pushVertex(builder, ft[0], ft[1], ft[2], normal[0], normal[1], normal[2], u, 1));
    if (depth > 0) {
      const bb = add3(bp, backShift);
      const bt = add3(tp, backShift);
      bBot.push(pushVertex(builder, bb[0], bb[1], bb[2], -normal[0], -normal[1], -normal[2], u, 0));
      bTop.push(pushVertex(builder, bt[0], bt[1], bt[2], -normal[0], -normal[1], -normal[2], u, 1));
    }
  }
  for (let i = 0; i < n - 1; i += 1) {
    // Front face (outward normal)
    pushQuad(builder, fBot[i]!, fBot[i + 1]!, fTop[i + 1]!, fTop[i]!);
    if (depth > 0) {
      // Back face (inward normal)
      pushQuad(builder, bBot[i]!, bTop[i]!, bTop[i + 1]!, bBot[i + 1]!);
      // Top & bottom edge skirts
      const p0 = add3(top[i] as VectorTuple, frontShift);
      const p1 = add3(top[i + 1] as VectorTuple, frontShift);
      const q0 = add3(top[i] as VectorTuple, backShift);
      const q1 = add3(top[i + 1] as VectorTuple, backShift);
      const nTop = normalize(cross(sub3(p1, p0), sub3(q0, p0)));
      const t0 = pushVertex(builder, p0[0], p0[1], p0[2], nTop[0], nTop[1], nTop[2], i / (n - 1), 1);
      const t1 = pushVertex(builder, p1[0], p1[1], p1[2], nTop[0], nTop[1], nTop[2], (i + 1) / (n - 1), 1);
      const t2 = pushVertex(builder, q1[0], q1[1], q1[2], nTop[0], nTop[1], nTop[2], (i + 1) / (n - 1), 0);
      const t3 = pushVertex(builder, q0[0], q0[1], q0[2], nTop[0], nTop[1], nTop[2], i / (n - 1), 0);
      pushQuad(builder, t0, t1, t2, t3);

      const bp0 = add3(bottom[i] as VectorTuple, backShift);
      const bp1 = add3(bottom[i + 1] as VectorTuple, backShift);
      const bq0 = add3(bottom[i] as VectorTuple, frontShift);
      const bq1 = add3(bottom[i + 1] as VectorTuple, frontShift);
      const nBot = normalize(cross(sub3(bp1, bp0), sub3(bq0, bp0)));
      const d0 = pushVertex(builder, bp0[0], bp0[1], bp0[2], nBot[0], nBot[1], nBot[2], i / (n - 1), 0);
      const d1 = pushVertex(builder, bp1[0], bp1[1], bp1[2], nBot[0], nBot[1], nBot[2], (i + 1) / (n - 1), 0);
      const d2 = pushVertex(builder, bq1[0], bq1[1], bq1[2], nBot[0], nBot[1], nBot[2], (i + 1) / (n - 1), 1);
      const d3 = pushVertex(builder, bq0[0], bq0[1], bq0[2], nBot[0], nBot[1], nBot[2], i / (n - 1), 1);
      pushQuad(builder, d0, d1, d2, d3);
    }
  }
  if (depth > 0 && closedSideCaps) {
    // Left cap (i = 0)
    const l0 = add3(bottom[0] as VectorTuple, backShift);
    const l1 = add3(bottom[0] as VectorTuple, frontShift);
    const l2 = add3(top[0] as VectorTuple, frontShift);
    const l3 = add3(top[0] as VectorTuple, backShift);
    const nl = normalize(cross(sub3(l1, l0), sub3(l3, l0)));
    pushQuad(
      builder,
      pushVertex(builder, l0[0], l0[1], l0[2], nl[0], nl[1], nl[2], 0, 0),
      pushVertex(builder, l1[0], l1[1], l1[2], nl[0], nl[1], nl[2], 1, 0),
      pushVertex(builder, l2[0], l2[1], l2[2], nl[0], nl[1], nl[2], 1, 1),
      pushVertex(builder, l3[0], l3[1], l3[2], nl[0], nl[1], nl[2], 0, 1),
    );
    // Right cap (i = n - 1)
    const r0 = add3(bottom[n - 1] as VectorTuple, frontShift);
    const r1 = add3(bottom[n - 1] as VectorTuple, backShift);
    const r2 = add3(top[n - 1] as VectorTuple, backShift);
    const r3 = add3(top[n - 1] as VectorTuple, frontShift);
    const nr = normalize(cross(sub3(r1, r0), sub3(r3, r0)));
    pushQuad(
      builder,
      pushVertex(builder, r0[0], r0[1], r0[2], nr[0], nr[1], nr[2], 0, 0),
      pushVertex(builder, r1[0], r1[1], r1[2], nr[0], nr[1], nr[2], 1, 0),
      pushVertex(builder, r2[0], r2[1], r2[2], nr[0], nr[1], nr[2], 1, 1),
      pushVertex(builder, r3[0], r3[1], r3[2], nr[0], nr[1], nr[2], 0, 1),
    );
  }
}

/** One cross-section sample of a gasket: `s` 0 = outer edge of the opening, 1 = inner edge; `h` = height along the normal. */
interface BeadSample {
  readonly s: number;
  readonly h: number;
}

/** How the trim of the style stands off the glass: peak of the rounded bead, and the inner lip that meets the glass. */
interface TrimSpec {
  readonly peak: number;
  readonly lip: number;
  readonly buried: number;
  /** Raises the seal lip (canopies sit 5 mm higher than side glass); peak, lip and buried already include it. */
  readonly lift: number;
  readonly lod: number;
  /** A rubber lip beyond the inner edge, for styles whose frame is not rubber itself (chrome, body colour). */
  readonly seal: boolean;
}

/** Bead peak (m over the aperture plane) per frame style. */
const BEAD_PEAK: Readonly<Record<string, number>> = { 'rubber-black': 0.008, 'chrome-trim': 0.0055, 'body-color': 0.0065, flush: 0.003 };
/** Rubber seal lip reaches this far (m) past the inner edge of a chrome / body-colour frame. */
const SEAL_EXTRA = 0.006;
/** Fraction of the frame width the seal starts at, so it tucks under the trim. */
const SEAL_START = 0.75;

/** Rounded gasket section, outer edge to inner lip (LOD1 keeps 4 samples, LOD2 a single bevel). */
function beadProfile(trim: TrimSpec): BeadSample[] {
  const { peak, lip, buried, lod } = trim;
  const mid = (t: number): number => lip + (peak - lip) * t;
  if (lod >= 2) return [{ s: 0, h: peak * 0.8 }, { s: 1, h: lip }];
  if (lod === 1) return [{ s: 0, h: buried }, { s: 0.12, h: peak * 0.85 }, { s: 0.45, h: peak }, { s: 1, h: lip }];
  return [
    { s: 0, h: buried }, { s: 0.04, h: peak * 0.3 }, { s: 0.12, h: peak * 0.75 }, { s: 0.28, h: peak * 0.97 }, { s: 0.45, h: peak },
    { s: 0.65, h: peak * 0.9 }, { s: 0.82, h: mid(0.45) }, { s: 0.93, h: mid(0.15) }, { s: 1, h: lip },
  ];
}

/** Low rubber lip of the seal; `trimShare` is where the trim's inner edge falls along the seal's own width. */
function sealProfile(trim: TrimSpec, trimShare: number): BeadSample[] {
  const { lift, lip } = trim;
  if (trim.lod === 1) return [{ s: 0, h: 0.0012 + lift }, { s: trimShare, h: 0.002 + lift }, { s: 1, h: lip }];
  return [{ s: 0, h: 0.0012 + lift }, { s: trimShare, h: 0.002 + lift }, { s: trimShare + (1 - trimShare) * 0.5, h: 0.0023 + lift }, { s: 1, h: lip }];
}

/** True when any triangle of the builder faces against its own vertex normals (a corner the inset folded over). */
function hasFoldedFaces(builder: MutableMeshBuilder): boolean {
  const { positions: p, normals: n, indices: ix } = builder;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i]! * 3, ix[i + 1]! * 3, ix[i + 2]! * 3];
    const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!;
    const vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!;
    const side = (uy * vz - uz * vy) * (n[a]! + n[b]! + n[c]!) + (uz * vx - ux * vz) * (n[a + 1]! + n[b + 1]! + n[c + 1]!) + (ux * vy - uy * vx) * (n[a + 2]! + n[b + 2]! + n[c + 2]!);
    if (side < 0) return true;
  }
  return false;
}

/**
 * Closed strip between two paired loops of world points (outer edge of the opening, inner edge), shaped by
 * `samples`. Faces look toward `normal` whichever way the loops run; smooth normals give the bead its roundness.
 */
function pushBeadRing(builder: MutableMeshBuilder, outerLoop: readonly VectorTuple[], innerLoop: readonly VectorTuple[], normal: VectorTuple, samples: readonly BeadSample[], smooth = true): void {
  const count = Math.min(outerLoop.length, innerLoop.length);
  if (count < 3 || samples.length < 2) return;
  let area: VectorTuple = [0, 0, 0];
  for (let j = 0; j < count; j += 1) area = add3(area, cross(outerLoop[j] as VectorTuple, outerLoop[(j + 1) % count] as VectorTuple));
  const order = Array.from({ length: count }, (_, j) => (dot3(area, normal) < 0 ? count - 1 - j : j));
  const rows = samples.map((sample) =>
    order.map((j, column) => {
      const p = add3(lerp3(outerLoop[j] as VectorTuple, innerLoop[j] as VectorTuple, sample.s), scale3(normal, sample.h));
      return pushVertex(builder, p[0], p[1], p[2], normal[0], normal[1], normal[2], column / count, sample.s);
    }),
  );
  for (let r = 0; r < rows.length - 1; r += 1) {
    const here = rows[r] as number[];
    const next = rows[r + 1] as number[];
    for (let j = 0; j < count; j += 1) {
      const k = (j + 1) % count;
      pushQuad(builder, here[j]!, here[k]!, next[k]!, next[j]!);
    }
  }
  // The low seal lip keeps the flat plane normal: smoothing across its tiny corner quads can tip them past the winding check.
  if (smooth) recomputeSmoothNormals(builder);
}

/**
 * Watertight 3D curved aperture builder for crowned windshields & rear windows:
 * receives an even-count paired loop `[B0, T0..T_{k-1}, B_{k-1}..B1]` (k >= 3) matching exact
 * crowned roof & cowl vertices, producing a smoothly curved glass sheet + overlapping perimeter seal
 * with zero gap along the arched roof header.
 */
function buildCurvedAperture(
  aperture: ApertureSocket,
  trim: TrimSpec,
  trimWidth: number,
  group: GroupMeshes,
): boolean {
  const c = aperture.corners;
  if (c.length < 6 || c.length % 2 !== 0) return false;
  const k = c.length / 2;
  let top = c.slice(1, k + 1) as VectorTuple[];
  let bottom: VectorTuple[] = [c[0] as VectorTuple];
  for (let i = c.length - 1; i >= k + 1; i -= 1) {
    bottom.push(c[i] as VectorTuple);
  }
  const normal = normalize(aperture.normal);
  // Ensure (bottom[1]-bottom[0]) x (top[0]-bottom[0]) aligns with outward normal.
  const eU = sub3(bottom[k - 1]!, bottom[0]!);
  const eV = sub3(top[0]!, bottom[0]!);
  if (dot3(cross(eU, eV), normal) < 0) {
    bottom = [...bottom].reverse();
    top = [...top].reverse();
  }

  // Slight outward expansion (+5 mm) seats glass & rubber seal tightly under the painted roof & pillar flanges.
  const expandCurve = (b: readonly VectorTuple[], t: readonly VectorTuple[], marginU: number, marginV: number): { bOut: VectorTuple[]; tOut: VectorTuple[] } => {
    const bOut: VectorTuple[] = [];
    const tOut: VectorTuple[] = [];
    for (let i = 0; i < k; i += 1) {
      const bp = b[i]!;
      const tp = t[i]!;
      const vDir = normalize(sub3(tp, bp));
      const uDir = i === 0 ? normalize(sub3(b[0]!, b[1]!)) : i === k - 1 ? normalize(sub3(b[k - 1]!, b[k - 2]!)) : ([0, 0, 0] as VectorTuple);
      const uDirTop = i === 0 ? normalize(sub3(t[0]!, t[1]!)) : i === k - 1 ? normalize(sub3(t[k - 1]!, t[k - 2]!)) : ([0, 0, 0] as VectorTuple);
      bOut.push(add3(add3(bp, scale3(vDir, -marginV)), scale3(uDir, marginU)));
      tOut.push(add3(add3(tp, scale3(vDir, marginV)), scale3(uDirTop, marginU)));
    }
    return { bOut, tOut };
  };

  const { bOut: glassB, tOut: glassT } = expandCurve(bottom, top, 0.004, 0.005);
  const glassBuilder = createMeshBuilder();
  pushCurvedRibbon(glassBuilder, glassB, glassT, normal, -0.0025, 0.004, true);
  recomputeSmoothNormals(glassBuilder);
  group.glass.push(finalizeMesh(glassBuilder));

  // Perimeter gasket: one closed bead along the exact 3D roof arch, cowl and pillars (outer loop = the expanded opening).
  const spanV = Math.max(0.15, Math.hypot(...sub3(top[0]!, bottom[0]!)));
  const spanU = Math.max(0.25, Math.hypot(...sub3(bottom[k - 1]!, bottom[0]!)));
  const tV = Math.min(0.18, trimWidth / spanV);
  const tU = Math.min(0.14, trimWidth / spanU);
  const { bOut: outerB, tOut: outerT } = expandCurve(bottom, top, 0.006, 0.007);
  const insetB = bottom.map((bp, i) => lerp3(bp, top[i]!, tV));
  const insetT = top.map((tp, i) => lerp3(tp, bottom[i]!, tV));
  // The pillar edges step inward by `tU` of the opening width.
  const innerB = insetB.map((p, i) => (i === 0 ? lerp3(p, insetB[k - 1]!, tU) : i === k - 1 ? lerp3(p, insetB[0]!, tU) : p));
  const innerT = insetT.map((p, i) => (i === 0 ? lerp3(p, insetT[k - 1]!, tU) : i === k - 1 ? lerp3(p, insetT[0]!, tU) : p));
  const loop = (b: readonly VectorTuple[], t: readonly VectorTuple[]): VectorTuple[] => [b[0]!, ...t, ...b.slice(1).reverse()];
  const outerLoop = loop(outerB, outerT);
  const innerLoop = loop(innerB, innerT);
  const frameBuilder = createMeshBuilder();
  pushBeadRing(frameBuilder, outerLoop, innerLoop, normal, beadProfile(trim));
  if (!hasFoldedFaces(frameBuilder)) group.frames.push(finalizeMesh(frameBuilder));
  if (trim.seal) {
    const sealEnd = 1 + SEAL_EXTRA / trimWidth;
    const sealBuilder = createMeshBuilder();
    pushBeadRing(
      sealBuilder,
      outerLoop.map((p, j) => lerp3(p, innerLoop[j]!, SEAL_START)),
      outerLoop.map((p, j) => lerp3(p, innerLoop[j]!, sealEnd)),
      normal,
      sealProfile(trim, (1 - SEAL_START) / (sealEnd - SEAL_START)),
      false,
    );
    if (!hasFoldedFaces(sealBuilder)) group.seals.push(finalizeMesh(sealBuilder));
  }
  return true;
}

const FRAME_WIDTH: Readonly<Record<string, number>> = { 'rubber-black': 0.022, 'chrome-trim': 0.013, 'body-color': 0.028, flush: 0.015 };

interface GroupMeshes {
  readonly origin: VectorTuple;
  readonly glass: MeshData[];
  readonly backing: MeshData[];
  readonly frames: MeshData[];
  /** Rubber lip under chrome / body-colour trim (empty for rubber and flush frames). */
  readonly seals: MeshData[];
}

export function buildGlazing(context: BuildContext, apertures: readonly ApertureSocket[]): ModuleBuildOutput {
  const frameStyle = readString(context.parameters, 'glazing.frameStyle');
  const isFlush = frameStyle === 'flush';
  const frameWidth = FRAME_WIDTH[frameStyle] ?? 0.015;
  const needsSeal = (frameStyle === 'chrome-trim' || frameStyle === 'body-color') && context.lod <= 1;
  const peak = BEAD_PEAK[frameStyle] ?? 0.004;
  // Glass front sits 1 mm (flat openings) or 1.5 mm (crowned ones) over the aperture plane; the lip stops just above it.
  const trimFor = (curved: boolean, lift = 0): TrimSpec => ({
    peak: peak + (curved ? 0.0005 : 0) + lift, lip: (curved ? 0.0019 : 0.0014) + lift, buried: -0.002 + lift, lift, lod: context.lod, seal: needsSeal,
  });
  const seed = (component: string): number => deriveComponentSeed(context, GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, component);
  const groups = new Map<string, GroupMeshes>();
  for (const aperture of apertures) {
    const key = aperture.attachGroup ?? 'fixed';
    const group = groups.get(key) ?? { origin: aperture.attachOrigin ?? [0, 0, 0], glass: [], backing: [], frames: [], seals: [] };
    groups.set(key, group);
    const trimWidth = aperture.role === 'windshield' || aperture.role === 'rear' ? Math.max(frameWidth, 0.022) : frameWidth;
    if ((aperture.role === 'windshield' || aperture.role === 'rear') && aperture.corners.length >= 6 && buildCurvedAperture(aperture, trimFor(true), trimWidth, group)) {
      continue;
    }
    const apertureLayout = apertureFrame(aperture);
    const frame = apertureLayout.frame;
    const outline = pruneShortEdges(apertureLayout.outline, MIN_OUTLINE_EDGE_METERS);
    const isCanopy = aperture.role === 'canopy';
    const baseOffset = isCanopy ? 0.002 : -0.003;
    if (aperture.darkBacking) group.backing.push(buildExtrudedOutlineMesh({ outline, frame, depth: 0, backOffset: baseOffset }));
    const pane = safeInset(outline, isFlush ? 0.002 : frameWidth * 0.45);
    // The pane pairs with nothing, so it may drop edges the inset collapsed (the frame below keeps its pairing).
    group.glass.push(buildExtrudedOutlineMesh({ outline: pruneShortEdges(pane.outline, MIN_OUTLINE_EDGE_METERS), frame, depth: 0.004, backOffset: baseOffset }));
    const innerFit = safeInset(outline, trimWidth);
    if (trimWidth > 0 && innerFit.fitted) {
      const trim = trimFor(false, isCanopy ? 0.005 : 0);
      const world = (loop: readonly OutlinePoint[]): VectorTuple[] => loop.map(([u, v]) => toWorld(frame, u, v, 0));
      const outer = world(outline);
      const inner = world(innerFit.outline);
      const frameBuilder = createMeshBuilder();
      pushBeadRing(frameBuilder, outer, inner, frame.normal, beadProfile(trim));
      if (!hasFoldedFaces(frameBuilder)) group.frames.push(finalizeMesh(frameBuilder));
      const sealEnd = 1 + SEAL_EXTRA / trimWidth;
      const sealFit = trim.seal ? safeInset(outline, trimWidth + SEAL_EXTRA) : undefined;
      if (sealFit?.fitted && sealFit.outline.length === outline.length) {
        const sealBuilder = createMeshBuilder();
        const sealInner = world(sealFit.outline);
        pushBeadRing(
          sealBuilder,
          outer.map((p, j) => lerp3(p, inner[j]!, SEAL_START)),
          sealInner,
          frame.normal,
          sealProfile(trim, (1 - SEAL_START) / (sealEnd - SEAL_START)),
          false,
        );
        if (!hasFoldedFaces(sealBuilder)) group.seals.push(finalizeMesh(sealBuilder));
      }
    }
  }

  const glassMaterial = createMaterial(context, {
    preset: 'glass-tinted', textureSeed: seed('glass'), color: readString(context.parameters, 'glazing.tintColor'),
    opacity: readNumber(context.parameters, 'glazing.opacity'), agingScale: 0.5,
  });
  const frameMaterial =
    frameStyle === 'chrome-trim'
      ? createMaterial(context, { preset: 'chrome', textureSeed: seed('frame') })
      : frameStyle === 'body-color'
        ? createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed('frame'), applyWrap: false })
        : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('frame'), color: '#111317' });
  const backingMaterial = createMaterial(context, { preset: 'interior-dark', textureSeed: seed('backing'), agingScale: 0 });
  const sealMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('seal'), color: '#0c0d10' });

  const parts: AddPartInput[] = [];
  for (const [key, group] of groups) {
    const attach = key === 'fixed' ? {} : { attachGroup: key };
    const add = (suffix: string, label: string, slot: string, material: AddPartInput['material'], meshes: readonly MeshData[]): void => {
      if (meshes.length === 0) return;
      parts.push({
        partId: `glazing.${key}.${suffix}`, label, ownerModule: GLAZING_MODULE_ID, tags: ['glazing'], materialSlot: slot, material,
        mesh: relativeToOrigin(mergeMeshes(meshes), group.origin), position: group.origin, ...attach,
      });
    };
    add('backing', 'Fundo dos vidros', 'glass-backing', backingMaterial, group.backing);
    add('glass', `Vidros (${key})`, 'glass', glassMaterial, group.glass);
    add('frame', `Molduras (${key})`, 'glass-frame', frameMaterial, group.frames);
    add('seal', `Borrachas de vedação (${key})`, 'glass-seal', sealMaterial, group.seals);
  }
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: apertures.map((aperture) => aperture.id), groundContacts: [] };
}
