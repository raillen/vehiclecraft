// Station Loft Engine (FOUNDATION §Motores, ADR-08, ADR-11). Sweeps half cross-sections (x ≥ 0) along +Z and
// mirrors them to -X. Stations may repeat a z value to create vertical faces (wheel-arch ends, cab walls).
// A classifier splits faces into named groups (body, door skins…) or drops them (holes behind openings),
// so movable panels are cut from the very same surface and line up exactly with the body.
import {
  createMeshBuilder,
  finalizeMesh,
  pushQuad,
  pushVertex,
  recomputeSmoothNormals,
  type MutableMeshBuilder,
} from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';

export type ProfilePoint = readonly [x: number, y: number];

export interface LoftStation {
  readonly z: number;
  /** Half profile from the bottom centerline (x = 0) to the top centerline (x = 0). Same count for every station. */
  readonly points: readonly ProfilePoint[];
  /**
   * Texture V of this profile: V = vStart + arc × vPerMeter. Panels cut from a larger profile pass the parent's
   * mapping so liveries and wear stay continuous across shut lines. Default: V spans 0..1 over this profile.
   */
  readonly vStart?: number;
  readonly vPerMeter?: number;
}

/** Which half to build: both (mirrored), only +X (vehicle left) or only −X. */
export type LoftSides = 'both' | 'positive' | 'negative';

/**
 * Group of the quad between stations s..s+1 and profile points i..i+1 on a side (+1 or −1).
 * `null` drops the quad (a hole). Default: everything in group `main`.
 */
export type LoftClassifier = (stationIndex: number, pointIndex: number, side: 1 | -1) => string | null;

export interface StationLoftOptions {
  readonly stations: readonly LoftStation[];
  /** World meters per texture tile along U (the loft axis). */
  readonly uScaleMeters: number;
  readonly sides?: LoftSides;
  readonly classify?: LoftClassifier;
}

function profileArcLengths(points: readonly ProfilePoint[]): number[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] ?? [0, 0];
    const b = points[i] ?? [0, 0];
    lengths.push((lengths[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return lengths;
}

/**
 * Sub-curve of a profile between two arc-length positions (meters from the first point). Used to inset
 * movable panels by a shut-line gap so they never touch the body edges.
 */
export function trimProfile(points: readonly ProfilePoint[], fromArc: number, toArc: number): ProfilePoint[] {
  const arc = profileArcLengths(points);
  const at = (distance: number): ProfilePoint => {
    for (let i = 1; i < points.length; i += 1) {
      const end = arc[i] ?? 0;
      if (distance <= end || i === points.length - 1) {
        const start = arc[i - 1] ?? 0;
        const t = end - start > 1e-9 ? Math.min(1, Math.max(0, (distance - start) / (end - start))) : 0;
        const a = points[i - 1] ?? [0, 0];
        const b = points[i] ?? [0, 0];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
    }
    return points[points.length - 1] ?? [0, 0];
  };
  const inner = points.filter((_, i) => (arc[i] ?? 0) > fromArc + 1e-6 && (arc[i] ?? 0) < toArc - 1e-6);
  return [at(fromArc), ...inner, at(toArc)];
}

export function profileArcLength(points: readonly ProfilePoint[], uptoIndex = points.length - 1): number {
  return profileArcLengths(points)[uptoIndex] ?? 0;
}

/** Resamples every profile to `count` points by arc length, so lofts can mix profiles of different sizes. */
export function resampleProfile(points: readonly ProfilePoint[], count: number): ProfilePoint[] {
  const total = profileArcLength(points);
  return Array.from({ length: count }, (_, k) => trimProfile(points, 0, (total * k) / (count - 1)).at(-1) ?? [0, 0]);
}

/**
 * Drops the vertices no triangle uses and renumbers the rest in their original order. A loft creates the corners of
 * every quad before the zero-area ones (coincident wall rows, a wall between two identical profile points) are rejected.
 */
export function compactUnusedVertices(mesh: MeshData): MeshData {
  const count = mesh.positions.length / 3;
  const used = new Uint8Array(count);
  for (const index of mesh.indices) used[index] = 1;
  const renumbered = new Uint32Array(count);
  let kept = 0;
  for (let v = 0; v < count; v += 1) if (used[v]) renumbered[v] = kept++;
  if (kept === count) return mesh;
  const positions = new Float32Array(kept * 3);
  const normals = new Float32Array(kept * 3);
  const uvs = new Float32Array(kept * 2);
  for (let v = 0; v < count; v += 1) {
    if (!used[v]) continue;
    const to = renumbered[v] as number;
    positions.set(mesh.positions.subarray(v * 3, v * 3 + 3), to * 3);
    normals.set(mesh.normals.subarray(v * 3, v * 3 + 3), to * 3);
    uvs.set(mesh.uvs.subarray(v * 2, v * 2 + 2), to * 2);
  }
  return { positions, normals, uvs, indices: mesh.indices.map((index) => renumbered[index] as number) };
}

function buildHalf(
  builders: Map<string, MutableMeshBuilder>,
  options: StationLoftOptions,
  side: 1 | -1,
): void {
  const stations = options.stations;
  const first = stations[0];
  if (!first) return;
  const pointCount = first.points.length;
  const vertexIndex = new Map<string, number[]>();
  const builderFor = (group: string): { builder: MutableMeshBuilder; indices: number[] } => {
    let builder = builders.get(group);
    if (!builder) {
      builder = createMeshBuilder();
      builders.set(group, builder);
    }
    let indices = vertexIndex.get(group);
    if (!indices) {
      indices = new Array<number>(3 * stations.length * pointCount).fill(-1);
      vertexIndex.set(group, indices);
    }
    return { builder, indices };
  };
  const arcs = stations.map((station) => {
    if (station.points.length !== pointCount) throw new RangeError('Every loft station must have the same number of profile points.');
    const arc = profileArcLengths(station.points);
    const total = Math.max(1e-9, arc[arc.length - 1] ?? 1);
    const start = station.vStart ?? 0;
    const perMeter = station.vPerMeter ?? 1 / total;
    return arc.map((length) => start + length * perMeter);
  });
  // Wall segments (two stations at the same z) get their own vertices: the crease stays sharp and the
  // neighbors' smooth normals are not averaged across 90°.
  const vertex = (group: string, s: number, i: number, slot: 0 | 1 | 2): number => {
    const { builder, indices } = builderFor(group);
    const key = (slot * stations.length + s) * pointCount + i;
    const existing = indices[key] ?? -1;
    if (existing >= 0) return existing;
    const station = stations[s] as LoftStation;
    const point = station.points[i] ?? [0, 0];
    const created = pushVertex(builder, point[0] * side, point[1], station.z, 0, 0, 0, station.z / options.uScaleMeters, arcs[s]?.[i] ?? 0);
    indices[key] = created;
    return created;
  };
  for (let s = 0; s < stations.length - 1; s += 1) {
    for (let i = 0; i < pointCount - 1; i += 1) {
      const group = options.classify ? options.classify(s, i, side) : 'main';
      if (group === null) continue;
      const wall = Math.abs((stations[s + 1]?.z ?? 0) - (stations[s]?.z ?? 0)) < 1e-6;
      const near: 0 | 1 = wall ? 1 : 0;
      const far: 0 | 2 = wall ? 2 : 0;
      const a = vertex(group, s, i, near);
      const b = vertex(group, s, i + 1, near);
      const c = vertex(group, s + 1, i + 1, far);
      const d = vertex(group, s + 1, i, far);
      const { builder } = builderFor(group);
      // +X half: profile tangent × station tangent points outward; the mirrored half reverses winding.
      if (side === 1) pushQuad(builder, a, b, c, d);
      else pushQuad(builder, a, d, c, b);
    }
  }
}

/** Builds the loft and returns one mesh per classifier group (groups without faces are omitted). */
export function buildStationLoftGroups(options: StationLoftOptions): Map<string, MeshData> {
  const builders = new Map<string, MutableMeshBuilder>();
  const sides = options.sides ?? 'both';
  if (sides !== 'negative') buildHalf(builders, options, 1);
  if (sides !== 'positive') buildHalf(builders, options, -1);
  const meshes = new Map<string, MeshData>();
  for (const [group, builder] of builders) {
    if (builder.indices.length === 0) continue;
    recomputeSmoothNormals(builder);
    if (sides === 'both') {
      for (let v = 0; v < builder.positions.length; v += 3) {
        if (Math.abs(builder.positions[v] ?? 1) < 1e-5) {
          const ny = builder.normals[v + 1] ?? 1;
          const nz = builder.normals[v + 2] ?? 0;
          const len = Math.hypot(ny, nz) || 1;
          builder.normals[v] = 0;
          builder.normals[v + 1] = ny / len;
          builder.normals[v + 2] = nz / len;
        }
      }
    }
    meshes.set(group, compactUnusedVertices(finalizeMesh(builder)));
  }
  return meshes;
}

export function buildStationLoftMesh(options: StationLoftOptions): MeshData {
  return buildStationLoftGroups({ ...options, classify: () => 'main' }).get('main') ?? finalizeMesh(createMeshBuilder());
}
