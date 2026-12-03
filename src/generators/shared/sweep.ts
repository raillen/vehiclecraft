// Path Sweep Engine: sweeps a closed 2D profile along a 3D path with an explicit frame per point.
// Used for wrap-around bumpers, arch moldings, rocker cladding and roof rails (ADR-11).
// Profile coordinates: u along the frame's `outward` vector, v along its `up` vector.
import { createMeshBuilder, finalizeMesh, pushQuad, pushTriangle, pushVertex, recomputeSmoothNormals } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';

export interface SweepFrame {
  readonly point: VectorTuple;
  readonly outward: VectorTuple;
  readonly up: VectorTuple;
}

export interface PathSweepOptions {
  readonly frames: readonly SweepFrame[];
  /** Closed profile (do not repeat the first point). */
  readonly profile: readonly (readonly [u: number, v: number])[];
  readonly capEnds: boolean;
  readonly uScaleMeters?: number;
}

function at(frame: SweepFrame, u: number, v: number): VectorTuple {
  return [
    frame.point[0] + frame.outward[0] * u + frame.up[0] * v,
    frame.point[1] + frame.outward[1] * u + frame.up[1] * v,
    frame.point[2] + frame.outward[2] * u + frame.up[2] * v,
  ];
}

export function buildPathSweepMesh(options: PathSweepOptions): MeshData {
  const { frames, profile } = options;
  const builder = createMeshBuilder();
  const scale = options.uScaleMeters ?? 1;
  const n = profile.length;
  let traveled = 0;
  const rings: number[][] = [];
  frames.forEach((frame, i) => {
    const previous = frames[i - 1];
    if (previous) traveled += Math.hypot(frame.point[0] - previous.point[0], frame.point[1] - previous.point[1], frame.point[2] - previous.point[2]);
    rings.push(profile.map(([u, v], k) => pushVertex(builder, ...at(frame, u, v), 0, 0, 0, traveled / scale, k / n)));
  });

  // Decide winding once: the first face must point away from the profile centroid.
  let cu = 0;
  let cv = 0;
  for (const [u, v] of profile) {
    cu += u / n;
    cv += v / n;
  }
  const first = frames[0];
  const second = frames[1];
  let flip = false;
  if (first && second && n > 1) {
    const a = at(first, ...(profile[0] ?? [0, 0]));
    const b = at(first, ...(profile[1] ?? [0, 0]));
    const c = at(second, ...(profile[1] ?? [0, 0]));
    const normal = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ];
    const mid = at(first, ((profile[0]?.[0] ?? 0) + (profile[1]?.[0] ?? 0)) / 2, ((profile[0]?.[1] ?? 0) + (profile[1]?.[1] ?? 0)) / 2);
    const center = at(first, cu, cv);
    const away = [mid[0] - center[0], mid[1] - center[1], mid[2] - center[2]];
    flip = (normal[0] ?? 0) * (away[0] ?? 0) + (normal[1] ?? 0) * (away[1] ?? 0) + (normal[2] ?? 0) * (away[2] ?? 0) < 0;
  }

  for (let i = 0; i < rings.length - 1; i += 1) {
    const ring = rings[i] ?? [];
    const next = rings[i + 1] ?? [];
    for (let k = 0; k < n; k += 1) {
      const a = ring[k] ?? 0;
      const b = ring[(k + 1) % n] ?? 0;
      const c = next[(k + 1) % n] ?? 0;
      const d = next[k] ?? 0;
      if (flip) pushQuad(builder, a, d, c, b);
      else pushQuad(builder, a, b, c, d);
    }
  }
  recomputeSmoothNormals(builder);

  if (options.capEnds && frames.length > 1) {
    const caps = createMeshBuilder();
    const ends: readonly [SweepFrame, SweepFrame][] = [
      [frames[0] as SweepFrame, frames[1] as SweepFrame],
      [frames[frames.length - 1] as SweepFrame, frames[frames.length - 2] as SweepFrame],
    ];
    for (const [frame, neighbor] of ends) {
      // Desired cap normal: along the path tangent, away from the neighbor ring.
      const tangent: VectorTuple = [
        (frame.point[0] - neighbor.point[0]),
        (frame.point[1] - neighbor.point[1]),
        (frame.point[2] - neighbor.point[2]),
      ];
      const ring = profile.map(([u, v]) => pushVertex(caps, ...at(frame, u, v), 0, 0, 0, u, v));
      const center = pushVertex(caps, ...at(frame, cu, cv), 0, 0, 0, cu, cv);
      const a = at(frame, ...(profile[0] ?? [0, 0]));
      const b = at(frame, ...(profile[1] ?? [0, 0]));
      const c = at(frame, cu, cv);
      const fan = [
        (a[1] - c[1]) * (b[2] - c[2]) - (a[2] - c[2]) * (b[1] - c[1]),
        (a[2] - c[2]) * (b[0] - c[0]) - (a[0] - c[0]) * (b[2] - c[2]),
        (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]),
      ];
      const forward = (fan[0] ?? 0) * tangent[0] + (fan[1] ?? 0) * tangent[1] + (fan[2] ?? 0) * tangent[2] >= 0;
      for (let k = 0; k < n; k += 1) {
        const p0 = ring[k] ?? center;
        const p1 = ring[(k + 1) % n] ?? center;
        if (forward) pushTriangle(caps, center, p0, p1);
        else pushTriangle(caps, center, p1, p0);
      }
    }
    recomputeSmoothNormals(caps);
    const offset = builder.positions.length / 3;
    builder.positions.push(...caps.positions);
    builder.normals.push(...caps.normals);
    builder.uvs.push(...caps.uvs);
    builder.indices.push(...caps.indices.map((index) => index + offset));
  }
  return finalizeMesh(builder);
}
