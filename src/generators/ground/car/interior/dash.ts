// Dashboard controls of the interior.
import type { MeshData } from '../../../../model/assets/contract';
import { rotateMeshEulerXYZ } from '../../../../core/geometry/mesh-math';
import { buildVerticalLatheMesh, type LatheProfilePoint } from '../../../shared/lathe';

/** Lathe-revolved cylindrical knob/bezel pointing toward the driver (-Z). */
export function knobAlongZ(radius: number, length: number, segments: number): MeshData {
  const profile: LatheProfilePoint[] = [
    [0, 0.001],
    [0, radius * 1.08],
    [length * 0.25, radius * 1.08],
    [length * 0.3, radius],
    [length * 0.92, radius],
    [length, radius * 0.85],
    [length, 0.001],
  ];
  return rotateMeshEulerXYZ(buildVerticalLatheMesh(profile, segments), -Math.PI / 2, 0, 0);
}
