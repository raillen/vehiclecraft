// Panel Engine: extrudes convex outlines on an oriented frame (lamps, glass, trims, plates, grilles)
// and builds axis-aligned boxes. Flat-shaded: every face owns its vertices.
import { createMeshBuilder, finalizeMesh, pushTriangle, pushVertex, type MutableMeshBuilder } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';

export type OutlinePoint = readonly [u: number, v: number];

/** Right-handed surface frame: `normal` = right × up points out of the surface. */
export interface SurfaceFrame {
  readonly origin: VectorTuple;
  readonly right: VectorTuple;
  readonly up: VectorTuple;
  readonly normal: VectorTuple;
}

export function cross(a: VectorTuple, b: VectorTuple): VectorTuple {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function normalize(v: VectorTuple): VectorTuple {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

export function addScaled(a: VectorTuple, b: VectorTuple, k: number): VectorTuple {
  return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
}

/** Builds a frame from an outward normal and an approximate up vector. */
export function createSurfaceFrame(origin: VectorTuple, normal: VectorTuple, approximateUp: VectorTuple): SurfaceFrame {
  const n = normalize(normal);
  const right = normalize(cross(approximateUp, n));
  const up = cross(n, right);
  return { origin, right, up, normal: n };
}

export function toWorld(frame: SurfaceFrame, u: number, v: number, w: number): VectorTuple {
  return [
    frame.origin[0] + frame.right[0] * u + frame.up[0] * v + frame.normal[0] * w,
    frame.origin[1] + frame.right[1] * u + frame.up[1] * v + frame.normal[1] * w,
    frame.origin[2] + frame.right[2] * u + frame.up[2] * v + frame.normal[2] * w,
  ];
}

function pushFlatQuad(builder: MutableMeshBuilder, corners: readonly VectorTuple[], normal: VectorTuple, uvScale: number): void {
  const [a, b, c, d] = corners;
  if (!a || !b || !c || !d) return;
  const ia = pushVertex(builder, ...a, ...normal, 0, 0);
  const ib = pushVertex(builder, ...b, ...normal, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / uvScale, 0);
  const ic = pushVertex(builder, ...c, ...normal, Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / uvScale, 1);
  const id = pushVertex(builder, ...d, ...normal, 0, 1);
  pushTriangle(builder, ia, ib, ic);
  pushTriangle(builder, ia, ic, id);
}

export interface ExtrudedOutlineOptions {
  /** Convex outline, counter-clockwise when seen from outside (u = right, v = up), in meters. */
  readonly outline: readonly OutlinePoint[];
  readonly frame: SurfaceFrame;
  readonly depth: number;
  /** Offset of the back face along the normal (front face = backOffset + depth). */
  readonly backOffset?: number;
  readonly includeBack?: boolean;
}

/**
 * Triangulates a simple polygon (convex or concave) by ear clipping. Returns index triples into `outline`, each
 * counter-clockwise in (u, v) so the cap faces +normal. Falls back to a fan only if the polygon self-intersects.
 */
export function triangulateOutline(outline: readonly OutlinePoint[]): (readonly [number, number, number])[] {
  const count = outline.length;
  if (count < 3) return [];
  let area = 0;
  for (let k = 0; k < count; k += 1) {
    const [u0, v0] = outline[k] as OutlinePoint;
    const [u1, v1] = outline[(k + 1) % count] as OutlinePoint;
    area += u0 * v1 - u1 * v0;
  }
  const ccw = area >= 0;
  const remaining = Array.from({ length: count }, (_, k) => k);
  const at = (index: number): OutlinePoint => outline[index] as OutlinePoint;
  const cross = (a: OutlinePoint, b: OutlinePoint, c: OutlinePoint): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const triangles: (readonly [number, number, number])[] = [];
  let guard = count * count;
  while (remaining.length > 3 && guard > 0) {
    guard -= 1;
    let clipped = false;
    for (let k = 0; k < remaining.length; k += 1) {
      const ia = remaining[(k - 1 + remaining.length) % remaining.length] as number;
      const ib = remaining[k] as number;
      const ic = remaining[(k + 1) % remaining.length] as number;
      const turn = cross(at(ia), at(ib), at(ic)) * (ccw ? 1 : -1);
      if (turn <= 1e-12) continue; // Reflex or collinear vertex: not an ear.
      const blocked = remaining.some((other) => {
        if (other === ia || other === ib || other === ic) return false;
        const p = at(other);
        const s = ccw ? 1 : -1;
        return cross(at(ia), at(ib), p) * s >= 0 && cross(at(ib), at(ic), p) * s >= 0 && cross(at(ic), at(ia), p) * s >= 0;
      });
      if (blocked) continue;
      triangles.push(ccw ? [ia, ib, ic] : [ia, ic, ib]);
      remaining.splice(k, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (remaining.length === 3) {
    const [a, b, c] = remaining as [number, number, number];
    if (Math.abs(cross(at(a), at(b), at(c))) > 1e-12) triangles.push(ccw ? [a, b, c] : [a, c, b]);
  } else if (remaining.length > 3) {
    // Self-intersecting input: keep the old fan for what is left rather than dropping faces.
    for (let k = 1; k + 1 < remaining.length; k += 1) {
      const a = remaining[0] as number;
      const b = remaining[k] as number;
      const c = remaining[k + 1] as number;
      triangles.push(ccw ? [a, b, c] : [a, c, b]);
    }
  }
  return triangles;
}

export function buildExtrudedOutlineMesh(options: ExtrudedOutlineOptions): MeshData {
  const builder = createMeshBuilder();
  const { frame, outline } = options;
  const back = options.backOffset ?? 0;
  const front = back + options.depth;
  let minU = Infinity;
  let minV = Infinity;
  let spanU = 0;
  let spanV = 0;
  for (const [u, v] of outline) {
    minU = Math.min(minU, u);
    minV = Math.min(minV, v);
  }
  for (const [u, v] of outline) {
    spanU = Math.max(spanU, u - minU);
    spanV = Math.max(spanV, v - minV);
  }
  const uvOf = (u: number, v: number): readonly [number, number] => [(u - minU) / (spanU || 1), (v - minV) / (spanV || 1)];

  // Ear clipping, not a centroid fan: concave outlines (body sections, swept lamps) would fold and leave holes.
  const capTriangles = triangulateOutline(outline);
  const addCap = (w: number, facing: 1 | -1): void => {
    const normal: VectorTuple = [frame.normal[0] * facing, frame.normal[1] * facing, frame.normal[2] * facing];
    const ring = outline.map(([u, v]) => {
      const uv = uvOf(u, v);
      return pushVertex(builder, ...toWorld(frame, u, v, w), ...normal, uv[0], uv[1]);
    });
    for (const [a, b, c] of capTriangles) {
      const ia = ring[a] ?? 0;
      const ib = ring[b] ?? 0;
      const ic = ring[c] ?? 0;
      if (facing === 1) pushTriangle(builder, ia, ib, ic);
      else pushTriangle(builder, ia, ic, ib);
    }
  };

  addCap(front, 1);
  if (options.includeBack) addCap(back, -1);
  if (options.depth > 0) {
    for (let k = 0; k < outline.length; k += 1) {
      const [u0, v0] = outline[k] ?? [0, 0];
      const [u1, v1] = outline[(k + 1) % outline.length] ?? [0, 0];
      const edgeU = u1 - u0;
      const edgeV = v1 - v0;
      // A repeated outline point makes a side with no area and no direction: skip it (glTF wants unit normals).
      if (Math.hypot(edgeU, edgeV) < 1e-9) continue;
      // Outward side normal of a CCW outline edge in (u, v): rotate the edge by −90°.
      const sideNormal = normalize(addScaled(addScaled([0, 0, 0], frame.right, edgeV), frame.up, -edgeU));
      pushFlatQuad(
        builder,
        [toWorld(frame, u0, v0, back), toWorld(frame, u1, v1, back), toWorld(frame, u1, v1, front), toWorld(frame, u0, v0, front)],
        sideNormal,
        Math.max(1e-6, options.depth),
      );
    }
  }
  return finalizeMesh(builder);
}

/** Axis-aligned box centered at `center` with full `size`. UVs in meters / `uvScale`. */
export function buildBoxMesh(center: VectorTuple, size: VectorTuple, uvScale = 1): MeshData {
  const builder = createMeshBuilder();
  const [cx, cy, cz] = center;
  const hx = size[0] / 2;
  const hy = size[1] / 2;
  const hz = size[2] / 2;
  const p = (sx: number, sy: number, sz: number): VectorTuple => [cx + sx * hx, cy + sy * hy, cz + sz * hz];
  pushFlatQuad(builder, [p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], [1, 0, 0], uvScale);
  pushFlatQuad(builder, [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], [-1, 0, 0], uvScale);
  pushFlatQuad(builder, [p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], [0, 1, 0], uvScale);
  pushFlatQuad(builder, [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], [0, -1, 0], uvScale);
  pushFlatQuad(builder, [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], [0, 0, 1], uvScale);
  pushFlatQuad(builder, [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], [0, 0, -1], uvScale);
  return finalizeMesh(builder);
}

/** Convex outlines shared by lamps, plates and trims (counter-clockwise, centered at 0). */
export function roundedRectOutline(width: number, height: number, radius: number, cornerSegments: number): OutlinePoint[] {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const hw = width / 2 - r;
  const hh = height / 2 - r;
  const points: OutlinePoint[] = [];
  const corners: readonly (readonly [number, number, number])[] = [
    [hw, -hh, -Math.PI / 2],
    [hw, hh, 0],
    [-hw, hh, Math.PI / 2],
    [-hw, -hh, Math.PI],
  ];
  const steps = r > 0 ? Math.max(1, cornerSegments) : 0;
  for (const [cx, cy, startAngle] of corners) {
    for (let k = 0; k <= steps; k += 1) {
      const angle = startAngle + (Math.PI / 2) * (steps === 0 ? 0 : k / steps);
      points.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
    }
  }
  return points;
}

export function ellipseOutline(width: number, height: number, segments: number): OutlinePoint[] {
  const count = Math.max(6, Math.round(segments));
  return Array.from({ length: count }, (_, k): OutlinePoint => {
    const angle = (k / count) * Math.PI * 2;
    return [(width / 2) * Math.cos(angle), (height / 2) * Math.sin(angle)];
  });
}

export function offsetOutline(outline: readonly OutlinePoint[], du: number, dv: number): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => [u + du, v + dv]);
}

/** Scales about the frame origin and pushes every point `margin` meters further out (negative = inward). */
export function scaleOutline(outline: readonly OutlinePoint[], factor: number, margin = 0): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => {
    const length = Math.hypot(u, v) || 1;
    return [u * factor + (u / length) * margin, v * factor + (v / length) * margin];
  });
}

/** Splits outline edges so no segment exceeds `maxStep` meters (a conformal part needs samples to bend). */
export function densifyOutline(outline: readonly OutlinePoint[], maxStep: number): OutlinePoint[] {
  const result: OutlinePoint[] = [];
  outline.forEach(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    // Sharp-corner outlines repeat points; a zero-length edge would make zero-width wall faces.
    if (Math.hypot(u1 - u0, v1 - v0) < 1e-5) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / maxStep));
    for (let i = 0; i < steps; i += 1) result.push([u0 + ((u1 - u0) * i) / steps, v0 + ((v1 - v0) * i) / steps]);
  });
  return result;
}

export function counterClockwise(outline: readonly OutlinePoint[]): OutlinePoint[] {
  let area = 0;
  outline.forEach(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    area += u0 * v1 - u1 * v0;
  });
  return area < 0 ? [...outline].reverse() : [...outline];
}
