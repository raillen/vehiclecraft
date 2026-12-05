// Geometry of capability module `glazing` v2 (docs/vehicles/modules/glazing.md, ADR-08, ADR-09).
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
import { buildExtrudedOutlineMesh, cross, normalize, type OutlinePoint, type SurfaceFrame } from '../shared/panel';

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

/** True when every edge of `inset` keeps the direction of the matching edge of `outline` (no fold-over). */
function keepsShape(outline: readonly OutlinePoint[], inset: readonly OutlinePoint[]): boolean {
  return outline.every(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    const [a0, b0] = inset[k] ?? [u0, v0];
    const [a1, b1] = inset[(k + 1) % inset.length] ?? [u1, v1];
    return (u1 - u0) * (a1 - a0) + (v1 - v0) * (b1 - b0) > 0;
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

/**
 * Watertight 3D curved aperture builder for crowned windshields & rear windows:
 * receives an even-count paired loop `[B0, T0..T_{k-1}, B_{k-1}..B1]` (k >= 3) matching exact
 * crowned roof & cowl vertices, producing a smoothly curved glass sheet + overlapping perimeter seal
 * with zero gap along the arched roof header.
 */
function buildCurvedAperture(
  aperture: ApertureSocket,
  isFlush: boolean,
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

  // Perimeter rubber/ceramic frit gasket following the exact 3D curved roof arch and cowl
  const spanV = Math.max(0.15, Math.hypot(...sub3(top[0]!, bottom[0]!)));
  const spanU = Math.max(0.25, Math.hypot(...sub3(bottom[k - 1]!, bottom[0]!)));
  const tV = Math.min(0.18, trimWidth / spanV);
  const tU = Math.min(0.14, trimWidth / spanU);
  const { bOut: outerB, tOut: outerT } = expandCurve(bottom, top, 0.006, 0.007);
  const innerB = bottom.map((bp, i) => lerp3(bp, top[i]!, tV));
  const innerT = top.map((tp, i) => lerp3(tp, bottom[i]!, tV));
  const trimDepth = isFlush ? 0.003 : 0.0055;
  const trimBack = -0.001;

  const frameBuilder = createMeshBuilder();
  // Top & bottom curved gasket bands
  pushCurvedRibbon(frameBuilder, innerT, outerT, normal, trimBack, trimDepth, true);
  pushCurvedRibbon(frameBuilder, outerB, innerB, normal, trimBack, trimDepth, true);
  // Left & right pillar gasket bands
  const leftInnerB = lerp3(innerB[0]!, innerB[k - 1]!, tU);
  const leftInnerT = lerp3(innerT[0]!, innerT[k - 1]!, tU);
  pushCurvedRibbon(frameBuilder, [outerB[0]!, leftInnerB], [outerT[0]!, leftInnerT], normal, trimBack, trimDepth, true);
  const rightInnerB = lerp3(innerB[k - 1]!, innerB[0]!, tU);
  const rightInnerT = lerp3(innerT[k - 1]!, innerT[0]!, tU);
  pushCurvedRibbon(frameBuilder, [rightInnerB, outerB[k - 1]!], [rightInnerT, outerT[k - 1]!], normal, trimBack, trimDepth, true);
  group.frames.push(finalizeMesh(frameBuilder));
  return true;
}

const FRAME_WIDTH: Readonly<Record<string, number>> = { 'rubber-black': 0.022, 'chrome-trim': 0.013, 'body-color': 0.028, flush: 0.015 };

interface GroupMeshes {
  readonly origin: VectorTuple;
  readonly glass: MeshData[];
  readonly backing: MeshData[];
  readonly frames: MeshData[];
}

export function buildGlazing(context: BuildContext, apertures: readonly ApertureSocket[]): ModuleBuildOutput {
  const frameStyle = readString(context.parameters, 'glazing.frameStyle');
  const isFlush = frameStyle === 'flush';
  const frameWidth = FRAME_WIDTH[frameStyle] ?? 0.015;
  const seed = (component: string): number => deriveComponentSeed(context, GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, component);
  const groups = new Map<string, GroupMeshes>();
  for (const aperture of apertures) {
    const key = aperture.attachGroup ?? 'fixed';
    const group = groups.get(key) ?? { origin: aperture.attachOrigin ?? [0, 0, 0], glass: [], backing: [], frames: [] };
    groups.set(key, group);
    const trimWidth = aperture.role === 'windshield' || aperture.role === 'rear' ? Math.max(frameWidth, 0.022) : frameWidth;
    if ((aperture.role === 'windshield' || aperture.role === 'rear') && aperture.corners.length >= 6 && buildCurvedAperture(aperture, isFlush, trimWidth, group)) {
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
      const inner = innerFit.outline;
      const trimDepth = isFlush ? 0.0025 : 0.005;
      const trimBack = baseOffset + 0.0005;
      for (let k = 0; k < outline.length; k += 1) {
        const next = (k + 1) % outline.length;
        const quad = [outline[k], outline[next], inner[next], inner[k]].filter((p): p is OutlinePoint => p !== undefined);
        group.frames.push(buildExtrudedOutlineMesh({ outline: quad, frame, depth: trimDepth, backOffset: trimBack }));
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
  }
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: apertures.map((aperture) => aperture.id), groundContacts: [] };
}
