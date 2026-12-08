// Helpers shared by the detail features of ground.car (bumper face offset, hollow frame sweep).
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import { createSurfaceFrame, normalize, type OutlinePoint } from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';

// How far the bumper face stands proud of the body (meters) lives with the other bumper tables.
export { BUMPER_PROUD } from '../../../../model/families/ground/car/tables';

/** Builds a hollow 3D chamfered surround ring by sweeping a profile around a closed 2D outline on a surface frame. */
export function buildHollowFrameSweep(
  outline: readonly OutlinePoint[],
  center: VectorTuple,
  normal: VectorTuple,
  profile: readonly (readonly [number, number])[],
): MeshData {
  const frame = createSurfaceFrame(center, normal, [0, 1, 0]);
  const n = outline.length;
  const frames: SweepFrame[] = [];
  const point3D = (u: number, v: number): VectorTuple => [
    frame.origin[0] + frame.right[0] * u + frame.up[0] * v,
    frame.origin[1] + frame.right[1] * u + frame.up[1] * v,
    frame.origin[2] + frame.right[2] * u + frame.up[2] * v,
  ];
  for (let i = 0; i <= n; i += 1) {
    const prev = outline[(i - 1 + n) % n] as OutlinePoint;
    const curr = outline[i % n] as OutlinePoint;
    const next = outline[(i + 1) % n] as OutlinePoint;
    const e0 = normalize([curr[0] - prev[0], curr[1] - prev[1], 0]);
    const e1 = normalize([next[0] - curr[0], next[1] - curr[1], 0]);
    // Outward normal for CCW outline in (u, v) is (ey, -ex)
    const n0: readonly [number, number] = [e0[1], -e0[0]];
    const n1: readonly [number, number] = [e1[1], -e1[0]];
    const sumU = n0[0] + n1[0];
    const sumV = n0[1] + n1[1];
    const len = Math.hypot(sumU, sumV) || 1;
    const miterU = sumU / len;
    const miterV = sumV / len;
    const outward = normalize([
      frame.right[0] * miterU + frame.up[0] * miterV,
      frame.right[1] * miterU + frame.up[1] * miterV,
      frame.right[2] * miterU + frame.up[2] * miterV,
    ]);
    frames.push({ point: point3D(curr[0], curr[1]), outward, up: frame.normal });
  }
  return buildPathSweepMesh({ frames, profile, capEnds: false });
}
