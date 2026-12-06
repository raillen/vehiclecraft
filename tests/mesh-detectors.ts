// Geometry detectors shared by the roof regressions (tests/roof-types.test.ts): welded connected components of a
// part and their distance to the rest of the car. Headless, no Three.js.
import type { AssetPart, MeshData, VectorTuple } from '../src/model/assets/contract';

export interface Triangle {
  readonly a: VectorTuple;
  readonly b: VectorTuple;
  readonly c: VectorTuple;
}

export interface Component {
  readonly triangles: readonly Triangle[];
  readonly min: VectorTuple;
  readonly max: VectorTuple;
}

type Placement = (point: VectorTuple) => VectorTuple;

/** Part node position added to every vertex (parts carry translation only; rotation and scale stay identity). */
export const placeAt = (part: AssetPart): Placement => {
  const [px, py, pz] = part.transform.position;
  return ([x, y, z]) => [x + px, y + py, z + pz];
};

/** Rotation of `angleDeg` about the axis through `origin` (Rodrigues), the way a consumer turns a pivot node. */
export function rotateAbout(origin: VectorTuple, axis: VectorTuple, angleDeg: number): Placement {
  const length = Math.hypot(axis[0], axis[1], axis[2]);
  const [kx, ky, kz] = [axis[0] / length, axis[1] / length, axis[2] / length];
  const cos = Math.cos((angleDeg * Math.PI) / 180);
  const sin = Math.sin((angleDeg * Math.PI) / 180);
  return ([x, y, z]) => {
    const [vx, vy, vz] = [x - origin[0], y - origin[1], z - origin[2]];
    const dot = kx * vx + ky * vy + kz * vz;
    const cx = ky * vz - kz * vy;
    const cy = kz * vx - kx * vz;
    const cz = kx * vy - ky * vx;
    return [
      origin[0] + vx * cos + cx * sin + kx * dot * (1 - cos),
      origin[1] + vy * cos + cy * sin + ky * dot * (1 - cos),
      origin[2] + vz * cos + cz * sin + kz * dot * (1 - cos),
    ];
  };
}

export function trianglesOf(mesh: MeshData, place: Placement): Triangle[] {
  const point = (index: number): VectorTuple => place([mesh.positions[index * 3] ?? 0, mesh.positions[index * 3 + 1] ?? 0, mesh.positions[index * 3 + 2] ?? 0]);
  const out: Triangle[] = [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) out.push({ a: point(mesh.indices[t] ?? 0), b: point(mesh.indices[t + 1] ?? 0), c: point(mesh.indices[t + 2] ?? 0) });
  return out;
}

/** Connected components of the triangles, vertices welded on a 1 mm grid (duplicated normals/uv seams do not split a shell). */
export function componentsOf(triangles: readonly Triangle[]): Component[] {
  const key = (p: VectorTuple): string => `${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)},${Math.round(p[2] * 1000)}`;
  const parent: number[] = triangles.map((_, index) => index);
  const find = (i: number): number => {
    let root = i;
    while (parent[root] !== root) root = parent[root] as number;
    while (parent[i] !== root) {
      const next = parent[i] as number;
      parent[i] = root;
      i = next;
    }
    return root;
  };
  const owner = new Map<string, number>();
  triangles.forEach((triangle, index) => {
    for (const p of [triangle.a, triangle.b, triangle.c]) {
      const k = key(p);
      const seen = owner.get(k);
      if (seen === undefined) owner.set(k, index);
      else parent[find(index)] = find(seen);
    }
  });
  const groups = new Map<number, Triangle[]>();
  triangles.forEach((triangle, index) => {
    const root = find(index);
    const list = groups.get(root);
    if (list) list.push(triangle);
    else groups.set(root, [triangle]);
  });
  return [...groups.values()].map((list) => {
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    for (const triangle of list) {
      for (const p of [triangle.a, triangle.b, triangle.c]) {
        for (let axis = 0; axis < 3; axis += 1) {
          min[axis] = Math.min(min[axis] as number, p[axis] as number);
          max[axis] = Math.max(max[axis] as number, p[axis] as number);
        }
      }
    }
    return { triangles: list, min, max };
  });
}

function closestOnTriangle(p: VectorTuple, { a, b, c }: Triangle): number {
  const sub = (u: VectorTuple, v: VectorTuple): VectorTuple => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const dot = (u: VectorTuple, v: VectorTuple): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a);
  const ac = sub(c, a);
  const ap = sub(p, a);
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  const at = (q: VectorTuple): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (d1 <= 0 && d2 <= 0) return at(a);
  const bp = sub(p, b);
  const d3 = dot(ab, bp);
  const d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return at(b);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return at([a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v]);
  }
  const cp = sub(p, c);
  const d5 = dot(ab, cp);
  const d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return at(c);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return at([a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w]);
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6);
    return at([b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w]);
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  return at([a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
}

/** Distance from a point to the closest triangle of a set, searched through a uniform grid (cell 4 cm, a bit more than the contact limit). */
export class TriangleIndex {
  private readonly cells = new Map<string, Triangle[]>();
  private readonly vertexCells = new Map<string, VectorTuple[]>();
  private readonly cell = 0.04;

  constructor(triangles: readonly Triangle[] = []) {
    this.add(triangles);
  }

  add(triangles: readonly Triangle[]): void {
    const key = (x: number, y: number, z: number): string => `${x},${y},${z}`;
    const at = (p: VectorTuple): [number, number, number] => [Math.floor(p[0] / this.cell), Math.floor(p[1] / this.cell), Math.floor(p[2] / this.cell)];
    for (const triangle of triangles) {
      for (const p of [triangle.a, triangle.b, triangle.c]) {
        const k = key(...at(p));
        const list = this.vertexCells.get(k);
        if (list) list.push(p);
        else this.vertexCells.set(k, [p]);
      }
      const lo = [0, 1, 2].map((axis) => Math.min(triangle.a[axis] as number, triangle.b[axis] as number, triangle.c[axis] as number));
      const hi = [0, 1, 2].map((axis) => Math.max(triangle.a[axis] as number, triangle.b[axis] as number, triangle.c[axis] as number));
      const [x0, y0, z0] = lo.map((v) => Math.floor(v / this.cell)) as [number, number, number];
      const [x1, y1, z1] = hi.map((v) => Math.floor(v / this.cell)) as [number, number, number];
      for (let x = x0; x <= x1; x += 1) {
        for (let y = y0; y <= y1; y += 1) {
          for (let z = z0; z <= z1; z += 1) {
            const k = key(x, y, z);
            const list = this.cells.get(k);
            if (list) list.push(triangle);
            else this.cells.set(k, [triangle]);
          }
        }
      }
    }
  }

  /** Triangle corners inside the box (cell-granular: callers filter exactly). */
  verticesNear(lo: readonly number[], hi: readonly number[]): VectorTuple[] {
    const out: VectorTuple[] = [];
    const c = (v: number | undefined): number => Math.floor((v ?? 0) / this.cell);
    for (let x = c(lo[0]); x <= c(hi[0]); x += 1) {
      for (let y = c(lo[1]); y <= c(hi[1]); y += 1) {
        for (let z = c(lo[2]); z <= c(hi[2]); z += 1) out.push(...(this.vertexCells.get(`${x},${y},${z}`) ?? []));
      }
    }
    return out;
  }

  /** Closest distance up to `limit` (returns `limit` when nothing is nearer). */
  distance(p: VectorTuple, limit: number): number {
    const reach = Math.ceil(limit / this.cell);
    const [cx, cy, cz] = p.map((v) => Math.floor(v / this.cell)) as [number, number, number];
    let best = limit;
    for (let x = cx - reach; x <= cx + reach; x += 1) {
      for (let y = cy - reach; y <= cy + reach; y += 1) {
        for (let z = cz - reach; z <= cz + reach; z += 1) {
          for (const triangle of this.cells.get(`${x},${y},${z}`) ?? []) best = Math.min(best, closestOnTriangle(p, triangle));
        }
      }
    }
    return best;
  }
}

/**
 * How far a component floats: the smallest distance between it and the support triangles, measured both ways (its
 * vertices to the support surface and the support vertices to its own surface, so a long box resting on a few
 * vertices still counts as touching). Capped at `limit`, which means "no contact within the limit".
 */
export function floatingDistance(component: Component, support: TriangleIndex, limit: number, stopBelow = 0): number {
  let best = limit;
  const seen = new Set<string>();
  // Edge samples every ~2 cm: a strut that pierces a big sidewall triangle has no vertex near it, but its edges cross it.
  const probe = (p: VectorTuple): void => {
    const k = `${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2].toFixed(3)}`;
    if (seen.has(k)) return;
    seen.add(k);
    best = Math.min(best, support.distance(p, best));
  };
  for (const { a, b, c } of component.triangles) {
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
      const steps = Math.min(60, Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 0.02)));
      for (let i = 0; i < steps; i += 1) probe([p[0] + ((q[0] - p[0]) * i) / steps, p[1] + ((q[1] - p[1]) * i) / steps, p[2] + ((q[2] - p[2]) * i) / steps]);
      if (best < stopBelow || best === 0) return best;
    }
  }
  const own = new TriangleIndex(component.triangles);
  const lo = component.min.map((v) => v - best);
  const hi = component.max.map((v) => v + best);
  for (const p of support.verticesNear(lo, hi)) {
    if (p[0] < (lo[0] as number) || p[0] > (hi[0] as number) || p[1] < (lo[1] as number) || p[1] > (hi[1] as number) || p[2] < (lo[2] as number) || p[2] > (hi[2] as number)) continue;
    best = Math.min(best, own.distance(p, best));
    if (best < stopBelow || best === 0) return best;
  }
  return best;
}
