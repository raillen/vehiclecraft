// Lathe (revolution) Engine around the +X axis: tires, rims, hubs, exhaust tips, wheel-well liners.
// A profile point is (x, r). Traverse a solid cross-section CLOCKWISE in the (x right, r up) plane so
// faces point away from the material: e.g. the tread is walked toward +x at the outer radius.
import {
  createMeshBuilder,
  finalizeMesh,
  pushQuad,
  pushVertex,
  recomputeSmoothNormals,
  rotateMeshEulerXYZ,
} from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';

export type LatheProfilePoint = readonly [x: number, radius: number];

export interface LatheOptions {
  readonly profile: readonly LatheProfilePoint[];
  readonly segments: number;
  /** Angle measured from +Y toward +Z. Defaults to a full turn. */
  readonly startAngle?: number;
  readonly endAngle?: number;
}

export function buildLatheMesh(options: LatheOptions): MeshData {
  const builder = createMeshBuilder();
  const segments = Math.max(3, Math.round(options.segments));
  const start = options.startAngle ?? 0;
  const end = options.endAngle ?? Math.PI * 2;
  const profile = options.profile;
  const arc = [0];
  for (let i = 1; i < profile.length; i += 1) {
    const a = profile[i - 1] ?? [0, 0];
    const b = profile[i] ?? [0, 0];
    arc.push((arc[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = Math.max(1e-9, arc[arc.length - 1] ?? 1);
  for (let i = 0; i < profile.length; i += 1) {
    const [x, radius] = profile[i] ?? [0, 0];
    for (let j = 0; j <= segments; j += 1) {
      const t = j / segments;
      const angle = start + (end - start) * t;
      pushVertex(builder, x, radius * Math.cos(angle), radius * Math.sin(angle), 0, 0, 0, t, (arc[i] ?? 0) / total);
    }
  }
  const ringSize = segments + 1;
  for (let i = 0; i < profile.length - 1; i += 1) {
    for (let j = 0; j < segments; j += 1) {
      const a = i * ringSize + j;
      pushQuad(builder, a, a + 1, a + ringSize + 1, a + ringSize);
    }
  }
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}

/**
 * Lathe revolving around the +Y axis. Profile points are `[y, radius]` walked with monotonically
 * increasing `y` along the outer wall so faces point strictly outward.
 */
export function buildVerticalLatheMesh(profile: readonly LatheProfilePoint[], segments: number): MeshData {
  return rotateMeshEulerXYZ(buildLatheMesh({ profile, segments }), 0, 0, Math.PI / 2);
}
