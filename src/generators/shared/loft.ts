// Station Loft Engine (docs/vehicles/FOUNDATION.md §Motores). Sweeps half cross-sections (x ≥ 0) along +Z
// and mirrors them to -X. Stations may repeat a z value to create vertical faces (wheel-arch ends,
// kammback cuts). Vertices of each half are smooth-shaded; creases come from the profile shape.
import {
  createMeshBuilder,
  finalizeMesh,
  pushQuad,
  pushTriangle,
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
}

export interface StationLoftOptions {
  readonly stations: readonly LoftStation[];
  readonly capStart: boolean;
  readonly capEnd: boolean;
  /** World meters per texture tile along U (the loft axis). */
  readonly uScaleMeters: number;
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

function buildHalf(builder: MutableMeshBuilder, options: StationLoftOptions, side: 1 | -1): void {
  const stations = options.stations;
  const first = stations[0];
  if (!first) return;
  const pointCount = first.points.length;
  const base = builder.positions.length / 3;
  for (const station of stations) {
    if (station.points.length !== pointCount) {
      throw new RangeError('Every loft station must have the same number of profile points.');
    }
    const arc = profileArcLengths(station.points);
    const total = Math.max(1e-9, arc[arc.length - 1] ?? 1);
    station.points.forEach((point, index) => {
      pushVertex(builder, point[0] * side, point[1], station.z, 0, 0, 0, station.z / options.uScaleMeters, (arc[index] ?? 0) / total);
    });
  }
  for (let s = 0; s < stations.length - 1; s += 1) {
    for (let i = 0; i < pointCount - 1; i += 1) {
      const a = base + s * pointCount + i;
      const b = a + 1;
      const c = a + pointCount + 1;
      const d = a + pointCount;
      // +X half: profile tangent × station tangent points outward; the mirrored half reverses winding.
      if (side === 1) pushQuad(builder, a, b, c, d);
      else pushQuad(builder, a, d, c, b);
    }
  }
}

function buildCap(builder: MutableMeshBuilder, station: LoftStation, facing: 1 | -1, uScaleMeters: number): void {
  const half = station.points;
  const loop: ProfilePoint[] = [...half, ...half.slice(1, -1).reverse().map((p): ProfilePoint => [-p[0], p[1]])];
  let cx = 0;
  let cy = 0;
  for (const point of loop) {
    cx += point[0];
    cy += point[1];
  }
  cx /= loop.length;
  cy /= loop.length;
  const center = pushVertex(builder, cx, cy, station.z, 0, 0, facing, cx / uScaleMeters, cy / uScaleMeters);
  const ring = loop.map((point) =>
    pushVertex(builder, point[0], point[1], station.z, 0, 0, facing, point[0] / uScaleMeters, point[1] / uScaleMeters),
  );
  for (let k = 0; k < ring.length; k += 1) {
    const current = ring[k] ?? center;
    const next = ring[(k + 1) % ring.length] ?? center;
    if (facing === 1) pushTriangle(builder, center, current, next);
    else pushTriangle(builder, center, next, current);
  }
}

export function buildStationLoftMesh(options: StationLoftOptions): MeshData {
  const surface = createMeshBuilder();
  buildHalf(surface, options, 1);
  buildHalf(surface, options, -1);
  recomputeSmoothNormals(surface);
  const caps = createMeshBuilder();
  const first = options.stations[0];
  const last = options.stations[options.stations.length - 1];
  if (options.capStart && first) buildCap(caps, first, -1, options.uScaleMeters);
  if (options.capEnd && last) buildCap(caps, last, 1, options.uScaleMeters);
  // Caps keep flat normals so the fascia does not smear into the sides.
  const offset = surface.positions.length / 3;
  surface.positions.push(...caps.positions);
  surface.normals.push(...caps.normals);
  surface.uvs.push(...caps.uvs);
  surface.indices.push(...caps.indices.map((index) => index + offset));
  return finalizeMesh(surface);
}
