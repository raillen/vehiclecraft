// Prism cut of a surface mesh: the "boolean" that opens a hole for a flush part (a lamp sunk into the body).
// The loft stays booleans-free (ADR-08); only the finished shell is trimmed. Each triangle that crosses the
// prism is split exactly on the outline (Sutherland–Hodgman against every edge), with position, normal and UV
// interpolated, so the hole edge follows the part's outline instead of the loft's triangle grid.
import type { MeshData } from '../../model/assets/contract';
import type { OutlinePoint, SurfaceFrame } from './panel';

export interface PrismCut {
  /** u = frame.right, v = frame.up, w = frame.normal (the prism runs along w). */
  readonly frame: SurfaceFrame;
  /** Hole outline in (u, v); the convex hull is used. */
  readonly outline: readonly OutlinePoint[];
  /** Only triangles reaching this depth window along w are cut (keeps the far side of the car intact). */
  readonly wMin: number;
  readonly wMax: number;
}

/** Twice-area below which a split face is a sliver (core/diagnostics flags ≤ 1e-10 as degenerate). */
const MIN_TWICE_AREA = 1e-8;

type Weights = readonly [number, number, number];
interface ClipVertex {
  readonly u: number;
  readonly v: number;
  readonly weights: Weights;
}

/** Counter-clockwise convex hull (monotone chain). */
export function convexHull(points: readonly OutlinePoint[]): OutlinePoint[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const turn = (o: OutlinePoint, a: OutlinePoint, b: OutlinePoint): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly OutlinePoint[]): OutlinePoint[] => {
    const chain: OutlinePoint[] = [];
    for (const point of list) {
      while (chain.length >= 2 && turn(chain[chain.length - 2] as OutlinePoint, chain[chain.length - 1] as OutlinePoint, point) <= 0) chain.pop();
      chain.push(point);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

function clipHalfPlane(polygon: readonly ClipVertex[], distance: (vertex: ClipVertex) => number): ClipVertex[] {
  const result: ClipVertex[] = [];
  for (let k = 0; k < polygon.length; k += 1) {
    const a = polygon[k] as ClipVertex;
    const b = polygon[(k + 1) % polygon.length] as ClipVertex;
    const da = distance(a);
    const db = distance(b);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push({
        u: a.u + (b.u - a.u) * t,
        v: a.v + (b.v - a.v) * t,
        weights: [0, 1, 2].map((i) => (a.weights[i] ?? 0) + ((b.weights[i] ?? 0) - (a.weights[i] ?? 0)) * t) as unknown as Weights,
      });
    }
  }
  return result;
}

export function cutMeshWithPrism(mesh: MeshData, cut: PrismCut): MeshData {
  const hull = convexHull(cut.outline);
  if (hull.length < 3) return mesh;
  const { origin, right, up, normal } = cut.frame;
  const project = (index: number): [number, number, number] => {
    const dx = (mesh.positions[index * 3] ?? 0) - origin[0];
    const dy = (mesh.positions[index * 3 + 1] ?? 0) - origin[1];
    const dz = (mesh.positions[index * 3 + 2] ?? 0) - origin[2];
    return [dx * right[0] + dy * right[1] + dz * right[2], dx * up[0] + dy * up[1] + dz * up[2], dx * normal[0] + dy * normal[1] + dz * normal[2]];
  };
  // Inside of edge k = left of a CCW edge.
  const edgeDistance = (k: number, u: number, v: number): number => {
    const [au, av] = hull[k] as OutlinePoint;
    const [bu, bv] = hull[(k + 1) % hull.length] as OutlinePoint;
    return (bu - au) * (v - av) - (bv - av) * (u - au);
  };

  const positions = Array.from(mesh.positions);
  const normals = Array.from(mesh.normals);
  const uvs = Array.from(mesh.uvs);
  const indices: number[] = [];
  let changed = false;
  const emit = (corners: readonly [number, number, number], polygon: readonly ClipVertex[]): void => {
    const base = positions.length / 3;
    for (const vertex of polygon) {
      let nx = 0;
      let ny = 0;
      let nz = 0;
      for (let i = 0; i < 3; i += 1) {
        const weight = vertex.weights[i] ?? 0;
        const corner = corners[i] ?? 0;
        nx += weight * (mesh.normals[corner * 3] ?? 0);
        ny += weight * (mesh.normals[corner * 3 + 1] ?? 0);
        nz += weight * (mesh.normals[corner * 3 + 2] ?? 0);
      }
      const point = [0, 1, 2].map((axis) => corners.reduce((sum, corner, i) => sum + (vertex.weights[i] ?? 0) * (mesh.positions[corner * 3 + axis] ?? 0), 0));
      const uv = [0, 1].map((axis) => corners.reduce((sum, corner, i) => sum + (vertex.weights[i] ?? 0) * (mesh.uvs[corner * 2 + axis] ?? 0), 0));
      const length = Math.hypot(nx, ny, nz) || 1;
      positions.push(point[0] ?? 0, point[1] ?? 0, point[2] ?? 0);
      normals.push(nx / length, ny / length, nz / length);
      uvs.push(uv[0] ?? 0, uv[1] ?? 0);
    }
    // Clipping keeps the triangle's vertex order, so a fan keeps its winding. Slivers (collinear clip points)
    // carry no area: drop them instead of emitting degenerate faces. The area is measured on the Float32 corners the
    // mesh will store: corners 1e-7 apart pass a float64 test and then collapse to one point.
    const at = (index: number): [number, number, number] => [Math.fround(positions[index * 3] ?? 0), Math.fround(positions[index * 3 + 1] ?? 0), Math.fround(positions[index * 3 + 2] ?? 0)];
    for (let k = 1; k + 1 < polygon.length; k += 1) {
      const [a, b, c] = [at(base), at(base + k), at(base + k + 1)];
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const twiceArea = Math.hypot(
        (e1[1] ?? 0) * (e2[2] ?? 0) - (e1[2] ?? 0) * (e2[1] ?? 0),
        (e1[2] ?? 0) * (e2[0] ?? 0) - (e1[0] ?? 0) * (e2[2] ?? 0),
        (e1[0] ?? 0) * (e2[1] ?? 0) - (e1[1] ?? 0) * (e2[0] ?? 0),
      );
      if (twiceArea > MIN_TWICE_AREA) indices.push(base, base + k, base + k + 1);
    }
  };

  for (let t = 0; t < mesh.indices.length; t += 3) {
    const corners = [mesh.indices[t] ?? 0, mesh.indices[t + 1] ?? 0, mesh.indices[t + 2] ?? 0] as const;
    const projected = corners.map(project);
    const ws = projected.map((p) => p[2]);
    const keep = (): void => {
      indices.push(corners[0], corners[1], corners[2]);
    };
    if (Math.max(...ws) < cut.wMin || Math.min(...ws) > cut.wMax) {
      keep();
      continue;
    }
    const [p0, p1, p2] = projected as [number, number, number][];
    const area = ((p1?.[0] ?? 0) - (p0?.[0] ?? 0)) * ((p2?.[1] ?? 0) - (p0?.[1] ?? 0)) - ((p1?.[1] ?? 0) - (p0?.[1] ?? 0)) * ((p2?.[0] ?? 0) - (p0?.[0] ?? 0));
    if (Math.abs(area) < 1e-10) {
      // Edge-on to the prism (a wall parallel to it): drop it when it stands wholly inside the opening, else keep it.
      if (!projected.every((p) => hull.every((_, k) => edgeDistance(k, p[0], p[1]) > 1e-9))) keep();
      else changed = true;
      continue;
    }
    let subject: ClipVertex[] = projected.map((p, i) => ({ u: p[0], v: p[1], weights: [i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0] as const }));
    if (hull.some((_, k) => subject.every((vertex) => edgeDistance(k, vertex.u, vertex.v) <= 0))) {
      keep();
      continue;
    }
    changed = true;
    // Outside of a convex polygon = ⋃ₖ (outside edge k ∩ inside edges 0..k−1): disjoint convex pieces.
    for (let k = 0; k < hull.length && subject.length >= 3; k += 1) {
      const piece = clipHalfPlane(subject, (vertex) => -edgeDistance(k, vertex.u, vertex.v));
      if (piece.length >= 3) emit(corners, piece);
      subject = clipHalfPlane(subject, (vertex) => edgeDistance(k, vertex.u, vertex.v));
    }
  }
  return changed ? compactMesh(positions, normals, uvs, indices) : mesh;
}

/** Drops vertices no face uses any more (cut-away ones), so bounds and probes see only the kept surface. */
function compactMesh(positions: readonly number[], normals: readonly number[], uvs: readonly number[], indices: readonly number[]): MeshData {
  const remap = new Map<number, number>();
  const kept: number[] = [];
  const out = { positions: [] as number[], normals: [] as number[], uvs: [] as number[] };
  for (const index of indices) {
    let next = remap.get(index);
    if (next === undefined) {
      next = remap.size;
      remap.set(index, next);
      out.positions.push(positions[index * 3] ?? 0, positions[index * 3 + 1] ?? 0, positions[index * 3 + 2] ?? 0);
      out.normals.push(normals[index * 3] ?? 0, normals[index * 3 + 1] ?? 0, normals[index * 3 + 2] ?? 0);
      out.uvs.push(uvs[index * 2] ?? 0, uvs[index * 2 + 1] ?? 0);
    }
    kept.push(next);
  }
  return { positions: new Float32Array(out.positions), normals: new Float32Array(out.normals), uvs: new Float32Array(out.uvs), indices: new Uint32Array(kept) };
}
