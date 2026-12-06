// Surface probe: lets any part read the curvature of the body it is mounted on. Given finished shell meshes and a
// part's frame (u = right, v = up, w = outward normal), it answers "how far along w is the body at (u, v)?" by
// projecting the shell triangles onto the frame plane and interpolating their w (frontmost hit wins). Parts use it
// to follow the body instead of being flat slabs placed on a curved surface.
import { createMeshBuilder, finalizeMesh, pushVertex, recomputeSmoothNormals } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { counterClockwise, densifyOutline, toWorld, type OutlinePoint, type SurfaceFrame } from './panel';

/** Body height along the frame normal at (u, v), relative to the frame origin; null where no shell is there. */
export type HeightField = (u: number, v: number) => number | null;

export interface ShellMesh {
  readonly mesh: MeshData;
  readonly position: VectorTuple;
}

export interface ProbeWindow {
  readonly uMin: number;
  readonly uMax: number;
  readonly vMin: number;
  readonly vMax: number;
  /** Only shell faces within this depth band along w count (excludes the far side of the car). */
  readonly wMin: number;
  readonly wMax: number;
}

export function createHeightField(shells: readonly ShellMesh[], frame: SurfaceFrame, bounds: ProbeWindow): HeightField {
  const { origin, right, up, normal } = frame;
  const triangles: number[] = []; // u0 v0 w0 u1 v1 w1 u2 v2 w2 per face, pre-filtered to the window
  for (const { mesh, position } of shells) {
    const project = (index: number): [number, number, number] => {
      const dx = (mesh.positions[index * 3] ?? 0) + position[0] - origin[0];
      const dy = (mesh.positions[index * 3 + 1] ?? 0) + position[1] - origin[1];
      const dz = (mesh.positions[index * 3 + 2] ?? 0) + position[2] - origin[2];
      return [dx * right[0] + dy * right[1] + dz * right[2], dx * up[0] + dy * up[1] + dz * up[2], dx * normal[0] + dy * normal[1] + dz * normal[2]];
    };
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const a = project(mesh.indices[t] ?? 0);
      const b = project(mesh.indices[t + 1] ?? 0);
      const c = project(mesh.indices[t + 2] ?? 0);
      if (Math.max(a[2], b[2], c[2]) < bounds.wMin || Math.min(a[2], b[2], c[2]) > bounds.wMax) continue;
      if (Math.max(a[0], b[0], c[0]) < bounds.uMin || Math.min(a[0], b[0], c[0]) > bounds.uMax) continue;
      if (Math.max(a[1], b[1], c[1]) < bounds.vMin || Math.min(a[1], b[1], c[1]) > bounds.vMax) continue;
      triangles.push(...a, ...b, ...c);
    }
  }
  return (u, v) => {
    let best: number | null = null;
    for (let k = 0; k < triangles.length; k += 9) {
      const [u0, v0, w0, u1, v1, w1, u2, v2, w2] = triangles.slice(k, k + 9) as [number, number, number, number, number, number, number, number, number];
      const det = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2);
      if (Math.abs(det) < 1e-12) continue; // Edge-on face: no area in projection.
      const l0 = ((v1 - v2) * (u - u2) + (u2 - u1) * (v - v2)) / det;
      const l1 = ((v2 - v0) * (u - u2) + (u0 - u2) * (v - v2)) / det;
      const l2 = 1 - l0 - l1;
      if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue;
      const w = l0 * w0 + l1 * w1 + l2 * w2;
      if (best === null || w > best) best = w;
    }
    return best;
  };
}

export interface ConformalPatchOptions {
  /** Longest outline edge, meters (a patch needs samples to bend). */
  readonly step: number;
  /** Ring scales from the outline (1) toward its center. */
  readonly scales: readonly number[];
  /** How far under the surface the patch lies, meters. */
  readonly sink: number;
  /** Laplacian passes over the inner rings (outer ring fixed); 0 keeps the exact surface. */
  readonly relaxPasses: number;
  /**
   * `surface`: vertex normals from the height field's slope, so a part cut out of the body (a lid) shades exactly
   * like the skin around it; `mesh` (default): normals of the patch's own triangles.
   */
  readonly normals?: 'mesh' | 'surface';
  /**
   * `world`: texture coordinates in meters like the body loft (U = z / 2, V = x / 2), so paint wear continues from the
   * skin onto the part; `patch` (default): 0..1 across the patch (a lens).
   */
  readonly uv?: 'patch' | 'world';
}

/** Probe sampling distance for slopes and for bridging panel gaps, meters. */
const PROBE_STEP = 0.006;

export interface ConformalPatch {
  readonly mesh: MeshData;
  /** Lowest patch height along the frame normal. */
  readonly minW: number;
  /** Surface height where the probe has no hit falls back to the median of the outline hits. */
  readonly heightAt: (u: number, v: number) => number;
}

/**
 * A height field that always answers: a panel gap (hood shut line) has no skin, so it is bridged with the nearest hits
 * along v; past the skin's edge it falls back to the median of the hits at `reference` points, never a jump to 0.
 */
export function bridgeSurfaceGaps(surface: HeightField, reference: readonly OutlinePoint[]): (u: number, v: number) => number {
  const hits = reference.map(([u, v]) => surface(u, v)).filter((w): w is number => w !== null).sort((a, b) => a - b);
  const fallback = hits.length > 0 ? (hits[Math.floor(hits.length / 2)] ?? 0) : 0;
  return (u, v) => {
    const direct = surface(u, v);
    if (direct !== null) return direct;
    for (let k = 1; k <= 4; k += 1) {
      const before = surface(u, v - PROBE_STEP * k);
      const after = surface(u, v + PROBE_STEP * k);
      if (before !== null && after !== null) return (before + after) / 2;
      if (before !== null || after !== null) return (before ?? after) as number;
    }
    return fallback;
  };
}

/**
 * A sheet laid on the body inside `outline` (a lens, a lid): rings from the outline to its center, sampled from the
 * height field. Relaxing smooths a lens into one glass instead of copying every loft facet; a lid keeps the surface.
 */
export function buildConformalPatch(outline: readonly OutlinePoint[], frame: SurfaceFrame, surface: HeightField, options: ConformalPatchOptions): ConformalPatch {
  const ring = counterClockwise(densifyOutline(outline, options.step));
  const us = ring.map(([u]) => u);
  const vs = ring.map(([, v]) => v);
  const cu = (Math.min(...us) + Math.max(...us)) / 2;
  const cv = (Math.min(...vs) + Math.max(...vs)) / 2;
  const width = Math.max(1e-6, Math.max(...us) - Math.min(...us));
  const height = Math.max(1e-6, Math.max(...vs) - Math.min(...vs));
  const heightAt = bridgeSurfaceGaps(surface, ring);
  const points = options.scales.map((s) => ring.map(([u, v]): [number, number] => [cu + (u - cu) * s, cv + (v - cv) * s]));
  const heights = points.map((row) => row.map(([u, v]) => heightAt(u, v) - options.sink));
  let centerHeight = heightAt(cu, cv) - options.sink;
  const n = ring.length;
  for (let pass = 0; pass < options.relaxPasses; pass += 1) {
    const next = heights.map((row) => [...row]);
    for (let r = 1; r < heights.length; r += 1) {
      for (let k = 0; k < n; k += 1) {
        const outer = heights[r - 1]?.[k] ?? 0;
        const inner = r + 1 < heights.length ? (heights[r + 1]?.[k] ?? 0) : centerHeight;
        const sides = (heights[r]?.[(k + 1) % n] ?? 0) + (heights[r]?.[(k - 1 + n) % n] ?? 0);
        (next[r] as number[])[k] = ((heights[r]?.[k] ?? 0) + (outer + inner + sides) / 4) / 2;
      }
    }
    const innermost = heights[heights.length - 1] ?? [];
    centerHeight = (centerHeight + innermost.reduce((sum, w) => sum + w, 0) / Math.max(1, innermost.length)) / 2;
    heights.splice(0, heights.length, ...next);
  }
  const builder = createMeshBuilder();
  let minW = centerHeight;
  const rings = points.map((row, r) =>
    row.map(([pu, pv], k) => {
      const w = heights[r]?.[k] ?? 0;
      minW = Math.min(minW, w);
      const point = toWorld(frame, pu, pv, w);
      const [tu, tv] = options.uv === 'world' ? [point[2] / 2, point[0] / 2] : [(pu - cu) / width + 0.5, (pv - cv) / height + 0.5];
      return pushVertex(builder, ...point, 0, 0, 1, tu, tv);
    }),
  );
  const centerPoint = toWorld(frame, cu, cv, centerHeight);
  const center = pushVertex(builder, ...centerPoint, 0, 0, 1, options.uv === 'world' ? centerPoint[2] / 2 : 0.5, options.uv === 'world' ? centerPoint[0] / 2 : 0.5);
  for (let r = 0; r + 1 < rings.length; r += 1) {
    const outer = rings[r] as number[];
    const inner = rings[r + 1] as number[];
    for (let k = 0; k < n; k += 1) {
      const a = outer[k] ?? 0;
      const b = outer[(k + 1) % n] ?? 0;
      const c = inner[(k + 1) % n] ?? 0;
      const d = inner[k] ?? 0;
      builder.indices.push(a, b, c, a, c, d);
    }
  }
  const last = rings[rings.length - 1] as number[];
  for (let k = 0; k < n; k += 1) builder.indices.push(last[k] ?? 0, last[(k + 1) % n] ?? 0, center);
  recomputeSmoothNormals(builder);
  if (options.normals === 'surface') {
    const samples: [number, number][] = [...points.flat(), [cu, cv]];
    samples.forEach(([u, v], index) => {
      const du = (heightAt(u + PROBE_STEP, v) - heightAt(u - PROBE_STEP, v)) / (2 * PROBE_STEP);
      const dv = (heightAt(u, v + PROBE_STEP) - heightAt(u, v - PROBE_STEP)) / (2 * PROBE_STEP);
      const normal = [0, 1, 2].map((axis) => -du * (frame.right[axis] ?? 0) - dv * (frame.up[axis] ?? 0) + (frame.normal[axis] ?? 0));
      const length = Math.hypot(normal[0] ?? 0, normal[1] ?? 0, normal[2] ?? 1) || 1;
      for (let axis = 0; axis < 3; axis += 1) builder.normals[index * 3 + axis] = (normal[axis] ?? 0) / length;
    });
  }
  return { mesh: finalizeMesh(builder), minW, heightAt };
}

/**
 * Housing of a flush part: walls from `ring` (counter-clockwise, just outside the body opening) 2 mm under the surface
 * straight back to a flat plate at depth `backW`, so whatever the curvature the opening closes up to its edge.
 */
export function buildConformalHousing(ring: readonly OutlinePoint[], frame: SurfaceFrame, heightAt: (u: number, v: number) => number, backW: number): MeshData {
  const housing = createMeshBuilder();
  const world = (u: number, v: number, w: number): VectorTuple => toWorld(frame, u, v, w);
  const front = ring.map(([u, v]) => {
    const [x, y, z] = world(u, v, heightAt(u, v) - 0.002);
    return pushVertex(housing, x, y, z, 0, 0, 1, 0, 1);
  });
  const back = ring.map(([u, v]) => {
    const [x, y, z] = world(u, v, backW);
    return pushVertex(housing, x, y, z, 0, 0, 1, 0, 0);
  });
  for (let k = 0; k < ring.length; k += 1) {
    const k1 = (k + 1) % ring.length;
    housing.indices.push(front[k] ?? 0, front[k1] ?? 0, back[k1] ?? 0, front[k] ?? 0, back[k1] ?? 0, back[k] ?? 0);
  }
  const plate = ring.map(([u, v]) => {
    const [x, y, z] = world(u, v, backW);
    return pushVertex(housing, x, y, z, 0, 0, 1, 0, 0);
  });
  const us = ring.map(([u]) => u);
  const vs = ring.map(([, v]) => v);
  const [px, py, pz] = world((Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2, backW);
  const plateCenter = pushVertex(housing, px, py, pz, 0, 0, 1, 0.5, 0.5);
  for (let k = 0; k < plate.length; k += 1) housing.indices.push(plateCenter, plate[k] ?? 0, plate[(k + 1) % plate.length] ?? 0);
  recomputeSmoothNormals(housing);
  return finalizeMesh(housing);
}
