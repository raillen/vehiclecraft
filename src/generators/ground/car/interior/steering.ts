// Steering wheel parts of the interior.
import type { MeshData } from '../../../../model/assets/contract';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';

/** Steering wheel rim swept in the wheel's local XY plane (supports flat-bottom sport contour on modern era). */
export function steeringRim(radius: number, tubeRadius: number, segments: number, flatBottom: boolean): MeshData {
  const steps = Math.max(8, segments);
  const frames: SweepFrame[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const a = (k / steps) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    let y = Math.sin(a) * radius;
    if (flatBottom && y < -radius * 0.78) {
      y = -radius * 0.78 - (y + radius * 0.78) * 0.18;
    }
    const len = Math.hypot(x, y) || 1;
    frames.push({
      point: [x, y, 0],
      outward: [x / len, y / len, 0],
      up: [0, 0, 1],
    });
  }
  const tubeSteps = segments >= 16 ? 8 : 5;
  const profile: [number, number][] = Array.from({ length: tubeSteps }, (_, i) => {
    const phi = (i / tubeSteps) * Math.PI * 2;
    return [tubeRadius * Math.cos(phi), tubeRadius * Math.sin(phi)];
  });
  return buildPathSweepMesh({ frames, profile, capEnds: false });
}
