// Optics of a headlamp (module `lights`, docs/vehicles/modules/lights.md): reflector bowls, domed emitters, collars and a
// lens bulge, all in the lamp's surface frame (u = right, v = up, w = outward). Pure geometry, no family knowledge.
import { createMeshBuilder, finalizeMesh, pushQuad, pushTriangle, pushVertex, recomputeSmoothNormals, type MutableMeshBuilder } from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';
import { counterClockwise, toWorld, type OutlinePoint, type SurfaceFrame } from '../shared/panel';

function centerOf(outline: readonly OutlinePoint[]): readonly [number, number] {
  const us = outline.map(([u]) => u);
  const vs = outline.map(([, v]) => v);
  return [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2];
}

/** Scales a convex outline about its own center. */
export function shrinkAround(outline: readonly OutlinePoint[], factor: number): OutlinePoint[] {
  const [cu, cv] = centerOf(outline);
  return outline.map(([u, v]): OutlinePoint => [cu + (u - cu) * factor, cv + (v - cv) * factor]);
}

/** One vertex ring of an outline at height `w`; the normal is a placeholder the caller's smoothing replaces. */
function ringOf(builder: MutableMeshBuilder, outline: readonly OutlinePoint[], frame: SurfaceFrame, w: number, center: readonly [number, number], span: number): number[] {
  return outline.map(([u, v]) => pushVertex(builder, ...toWorld(frame, u, v, w), ...frame.normal, 0.5 + (u - center[0]) / span, 0.5 + (v - center[1]) / span));
}

/**
 * A dome (bulge > 0) or a parabolic dish (bulge < 0) over a convex outline, open at its rim: ring k sits at the outline
 * scaled by 1 - k/rings and at height base + bulge * (1 - s²), so the rim is at `base` and the center at base + bulge.
 * Faces look toward +w either way (a dish is seen from the front). Needs `rings` ≥ 1.
 */
export function buildCap(outline: readonly OutlinePoint[], frame: SurfaceFrame, base: number, bulge: number, rings: number): MeshData {
  const builder = createMeshBuilder();
  const ccw = counterClockwise(outline);
  const center = centerOf(ccw);
  const span = Math.max(1e-6, ...ccw.map(([u, v]) => Math.max(Math.abs(u - center[0]), Math.abs(v - center[1])) * 2));
  const ringVertices: number[][] = [];
  for (let k = 0; k < rings; k += 1) {
    const s = 1 - k / rings;
    ringVertices.push(ringOf(builder, shrinkAround(ccw, s), frame, base + bulge * (1 - s * s), center, span));
  }
  const apex = pushVertex(builder, ...toWorld(frame, center[0], center[1], base + bulge), ...frame.normal, 0.5, 0.5);
  const n = ccw.length;
  for (let k = 0; k < rings; k += 1) {
    const outer = ringVertices[k] ?? [];
    const inner = ringVertices[k + 1];
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      if (inner) pushQuad(builder, outer[i] ?? 0, outer[j] ?? 0, inner[j] ?? 0, inner[i] ?? 0);
      else pushTriangle(builder, outer[i] ?? 0, outer[j] ?? 0, apex);
    }
  }
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}

/**
 * A raised band between two outlines with the same point count (`inner` inside `outer`): the front face at `wFront` and the
 * two walls down to `wBack`. Each face group has its own vertices, so the edges stay crisp.
 */
export function buildBand(outer: readonly OutlinePoint[], inner: readonly OutlinePoint[], frame: SurfaceFrame, wFront: number, wBack: number): MeshData {
  const builder = createMeshBuilder();
  const out = counterClockwise(outer);
  // Reversing the outer ring reverses the inner too, so the two stay aligned point for point.
  const inn = out[0] === outer[0] ? [...inner] : [...inner].reverse();
  const center = centerOf(out);
  const span = Math.max(1e-6, ...out.map(([u, v]) => Math.max(Math.abs(u - center[0]), Math.abs(v - center[1])) * 2));
  const n = out.length;
  const group = (rings: readonly (readonly [readonly OutlinePoint[], number])[], flip: boolean): void => {
    const ids = rings.map(([ring, w]) => ringOf(builder, ring, frame, w, center, span));
    const [a, b] = ids;
    if (!a || !b) return;
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      if (flip) pushQuad(builder, a[i] ?? 0, a[j] ?? 0, b[j] ?? 0, b[i] ?? 0);
      else pushQuad(builder, b[i] ?? 0, b[j] ?? 0, a[j] ?? 0, a[i] ?? 0);
    }
    recomputeSmoothNormals(builder);
  };
  group([[out, wFront], [inn, wFront]], true); // top face, looking out
  group([[out, wFront], [out, wBack]], false); // outer wall, looking away from the center
  group([[inn, wBack], [inn, wFront]], false); // inner wall, looking at the center
  return finalizeMesh(builder);
}

/** Distance from (u, v) to the closest edge of a closed outline. */
function edgeDistance(outline: readonly OutlinePoint[], u: number, v: number): number {
  let best = Infinity;
  outline.forEach(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    const du = u1 - u0;
    const dv = v1 - v0;
    const t = Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / (du * du + dv * dv || 1)));
    best = Math.min(best, Math.hypot(u - (u0 + du * t), v - (v0 + dv * t)));
  });
  return best;
}

/**
 * Raises a lens toward +w by up to `height` in the middle of `outlines`, keeping its edge where it was: the push eases in
 * over `reach` meters from the nearest edge, so the lens meets the body flush and bulges like molded glass. The whole lens
 * first drops `sink` meters, so the bulge crowns near the old surface instead of standing proud of the body.
 */
export function bulgeLens(lens: MeshData, frame: SurfaceFrame, outlines: readonly (readonly OutlinePoint[])[], height: number, reach: number, sink: number): MeshData {
  const builder = createMeshBuilder();
  for (let i = 0; i < lens.positions.length; i += 3) {
    const p: [number, number, number] = [lens.positions[i] ?? 0, lens.positions[i + 1] ?? 0, lens.positions[i + 2] ?? 0];
    const d: [number, number, number] = [p[0] - frame.origin[0], p[1] - frame.origin[1], p[2] - frame.origin[2]];
    const u = d[0] * frame.right[0] + d[1] * frame.right[1] + d[2] * frame.right[2];
    const v = d[0] * frame.up[0] + d[1] * frame.up[1] + d[2] * frame.up[2];
    const near = Math.min(...outlines.map((outline) => edgeDistance(outline, u, v)));
    const t = Math.min(1, near / reach);
    const lift = height * Math.sin((t * Math.PI) / 2) - sink;
    builder.positions.push(p[0] + frame.normal[0] * lift, p[1] + frame.normal[1] * lift, p[2] + frame.normal[2] * lift);
  }
  builder.normals.push(...lens.normals);
  builder.uvs.push(...lens.uvs);
  builder.indices.push(...lens.indices);
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}
