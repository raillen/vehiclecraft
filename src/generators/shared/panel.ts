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

function toWorld(frame: SurfaceFrame, u: number, v: number, w: number): VectorTuple {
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

  const addCap = (w: number, facing: 1 | -1): void => {
    const normal: VectorTuple = [frame.normal[0] * facing, frame.normal[1] * facing, frame.normal[2] * facing];
    let cu = 0;
    let cv = 0;
    for (const [u, v] of outline) {
      cu += u;
      cv += v;
    }
    cu /= outline.length;
    cv /= outline.length;
    const centerUv = uvOf(cu, cv);
    const center = pushVertex(builder, ...toWorld(frame, cu, cv, w), ...normal, centerUv[0], centerUv[1]);
    const ring = outline.map(([u, v]) => {
      const uv = uvOf(u, v);
      return pushVertex(builder, ...toWorld(frame, u, v, w), ...normal, uv[0], uv[1]);
    });
    for (let k = 0; k < ring.length; k += 1) {
      const current = ring[k] ?? center;
      const next = ring[(k + 1) % ring.length] ?? center;
      if (facing === 1) pushTriangle(builder, center, current, next);
      else pushTriangle(builder, center, next, current);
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
