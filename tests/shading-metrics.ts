// Shading metrics shared by the surface regressions (tests/seam-shading.test.ts, tests/crease-profile.test.ts):
// how far a vertex normal is from the surface it sits on, and how well the normals agree where body panels meet.
// Headless, no Three.js.
import type { AssetPart, VectorTuple } from '../src/model/assets/contract';

const RAD_TO_DEG = 180 / Math.PI;

export interface CenterlineRow {
  readonly z: number;
  readonly y: number;
  /** Pitch of the vertex normal in the y–z plane, degrees (0 = straight up, positive = leaning toward +z). */
  readonly pitch: number;
}

/** Vertices on the x = 0 line of a part, one per z (sorted): the hood and roof crown, where the normals must run smoothly. */
export function centerlineRows(part: AssetPart): CenterlineRow[] {
  const { positions, normals } = part.mesh;
  const rows = new Map<number, CenterlineRow>();
  for (let v = 0; v < positions.length; v += 3) {
    if (Math.abs(positions[v] ?? 1) > 1e-5) continue;
    const [nx, ny, nz] = [normals[v] ?? 0, normals[v + 1] ?? 0, normals[v + 2] ?? 0];
    if (Math.hypot(nx, ny, nz) < 0.5) continue;
    const z = (positions[v + 2] ?? 0) + part.transform.position[2];
    rows.set(Math.round(z * 1e6), { z, y: (positions[v + 1] ?? 0) + part.transform.position[1], pitch: Math.atan2(nz, ny) * RAD_TO_DEG });
  }
  return [...rows.values()].sort((a, b) => a.z - b.z);
}

export interface NormalDeviation {
  readonly degrees: number;
  readonly z: number;
}

/**
 * Largest angle between a centerline vertex normal and the surface normal read from the geometry: the slope of the
 * three-point central difference at non-uniform spacing (shorter neighbor weighs more). Only rows whose neighbors both
 * lie in [from, to] count, so the ends of a panel and the roof header fillets (real curvature, coarse stations) stay out.
 */
export function maxCenterlineNormalDeviation(rows: readonly CenterlineRow[], from: number, to: number): NormalDeviation {
  let worst: NormalDeviation = { degrees: 0, z: 0 };
  for (let k = 1; k + 1 < rows.length; k += 1) {
    const [before, row, after] = [rows[k - 1], rows[k], rows[k + 1]] as [CenterlineRow, CenterlineRow, CenterlineRow];
    if (before.z < from - 1e-9 || after.z > to + 1e-9) continue;
    const [h1, h2] = [row.z - before.z, after.z - row.z];
    if (h1 < 1e-6 || h2 < 1e-6) continue;
    const slope = (((row.y - before.y) / h1) * h2 + ((after.y - row.y) / h2) * h1) / (h1 + h2);
    const degrees = Math.abs(row.pitch + Math.atan(slope) * RAD_TO_DEG);
    if (degrees > worst.degrees) worst = { degrees, z: row.z };
  }
  return worst;
}

export interface SeamVertex {
  readonly partId: string;
  readonly position: VectorTuple;
  readonly normal: VectorTuple;
}

/** World vertices (translation applied) of parts that carry a real normal. */
export function seamVertices(parts: readonly AssetPart[]): SeamVertex[] {
  const out: SeamVertex[] = [];
  for (const part of parts) {
    const [px, py, pz] = part.transform.position;
    const { positions, normals } = part.mesh;
    for (let v = 0; v < positions.length; v += 3) {
      const normal: VectorTuple = [normals[v] ?? 0, normals[v + 1] ?? 0, normals[v + 2] ?? 0];
      if (Math.hypot(...normal) < 0.5) continue;
      out.push({ partId: part.partId, position: [(positions[v] ?? 0) + px, (positions[v + 1] ?? 0) + py, (positions[v + 2] ?? 0) + pz], normal });
    }
  }
  return out;
}

export interface SeamPair {
  readonly a: SeamVertex;
  readonly b: SeamVertex;
  readonly distance: number;
  readonly degrees: number;
}

/**
 * Every pair of vertices closer than `maxDistance` that belong to different parts, plus same-part pairs that sit on the
 * same spot (the loft's wall duplicates). Each pair once.
 */
export function seamPairs(vertices: readonly SeamVertex[], maxDistance: number, coincident = 1e-4): SeamPair[] {
  const cell = (value: number): number => Math.floor(value / maxDistance);
  const grid = new Map<string, number[]>();
  const keyOf = (x: number, y: number, z: number): string => `${x},${y},${z}`;
  vertices.forEach((vertex, index) => {
    const key = keyOf(cell(vertex.position[0]), cell(vertex.position[1]), cell(vertex.position[2]));
    grid.set(key, [...(grid.get(key) ?? []), index]);
  });
  const pairs: SeamPair[] = [];
  vertices.forEach((a, i) => {
    const [cx, cy, cz] = [cell(a.position[0]), cell(a.position[1]), cell(a.position[2])];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          for (const j of grid.get(keyOf(cx + dx, cy + dy, cz + dz)) ?? []) {
            if (j <= i) continue;
            const b = vertices[j] as SeamVertex;
            const distance = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1], a.position[2] - b.position[2]);
            if (distance > (a.partId === b.partId ? coincident : maxDistance)) continue;
            const dot = a.normal[0] * b.normal[0] + a.normal[1] * b.normal[1] + a.normal[2] * b.normal[2];
            pairs.push({ a, b, distance, degrees: Math.acos(Math.max(-1, Math.min(1, dot / (Math.hypot(...a.normal) * Math.hypot(...b.normal))))) * RAD_TO_DEG });
          }
        }
      }
    }
  });
  return pairs;
}

/** A part whose every normal points the same way (a planar closure panel): its edge normals are exact and must not be welded. */
export function isPlanarPart(part: AssetPart, toleranceDegrees = 0.5): boolean {
  const vertices = seamVertices([part]);
  const first = vertices[0];
  if (!first) return false;
  const reference = first.normal;
  return vertices.every((vertex) => {
    const dot = vertex.normal[0] * reference[0] + vertex.normal[1] * reference[1] + vertex.normal[2] * reference[2];
    return Math.acos(Math.max(-1, Math.min(1, dot))) * RAD_TO_DEG <= toleranceDegrees;
  });
}
