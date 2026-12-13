// Sculpted bumper side profiles and the sweep frames that wrap them around the car corners.
import type { CarLayout } from '../../../../model/families/ground/car';
import type { SweepFrame } from '../../../shared/sweep';
import { bumperBaseY, bumperHeightFor, halfWidthAt } from '../sections';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

/** Reference bumper height (meters) the sculpted profiles below were drawn for; real heights scale them. */
export const BUMPER_PROFILE_HEIGHT = 0.18;
/** Era-tuned sculpted bumper cross-sections (outward distance vs vertical height above bumper base). */
export function bumperProfile(layout: CarLayout, end: 1 | -1): readonly (readonly [number, number])[] {
  const k = bumperHeightFor(layout, end) / BUMPER_PROFILE_HEIGHT;
  return referenceBumperProfile(layout, end).map(([out, up]): readonly [number, number] => [out, up * k]);
}

function referenceBumperProfile(layout: CarLayout, end: 1 | -1): readonly (readonly [number, number])[] {
  const h = BUMPER_PROFILE_HEIGHT;
  if (isClassicEra(layout.era)) {
    // Classic bold proud impact bumper with broad flat face and crisp top/bottom chamfers
    const p = end === 1 ? 0.024 : 0.022;
    return [
      [-0.014, 0.004],
      [0.01, 0.004],
      [p, 0.022],
      [p, 0.156],
      [0.008, h],
      [-0.014, h],
    ];
  }
  if (layout.era === 'modern') {
    // Sculpted modern aero fascia: pronounced forward lower lip tapering cleanly into upper bumper brow
    const p = end === 1 ? 0.021 : 0.018;
    return [
      [-0.016, 0.002],
      [p, 0.0],
      [p + 0.003, 0.026],
      [p + 0.001, 0.088],
      [p - 0.003, 0.146],
      [0.002, h],
      [-0.016, h],
    ];
  }
  // Smooth contoured 90s / 2000s integrated wrap-around bumper with gentle tuck-under valance
  const p = end === 1 ? 0.017 : 0.015;
  return [
    [-0.016, 0.004],
    [0.005, 0.002],
    [p - 0.003, 0.026],
    [p, 0.068],
    [p, 0.112],
    [p - 0.003, 0.152],
    [0.002, h],
    [-0.016, h],
  ];
}

/**
 * Bumper path following the exact tapered plan outline (front: +1, rear: −1), from side wrap to side wrap.
 * Outward vectors come from the real outline tangent: the nose corner is an ellipse, so a circular
 * approximation would cross neighbouring offsets and fold thin strips swept along this path.
 */
export function bumperFrames(layout: CarLayout, end: 1 | -1, cornerSteps: number): SweepFrame[] {
  const radius = end === 1 ? layout.noseCornerRadius : layout.tailCornerRadius;
  const zEnd = end === 1 ? layout.zNose : layout.zTail;
  const arch = end === 1 ? layout.zFrontAxle + layout.archRadius + 0.025 : layout.zRearAxle - layout.archRadius - 0.025;
  const center = zEnd - end * radius;
  const wrapStart =
    end === 1
      ? Math.min(Math.max(zEnd - radius - 0.16, arch), center - 0.015)
      : Math.max(Math.min(zEnd + radius + 0.16, arch), center + 0.015);
  const y = bumperBaseY(layout, end);
  // A constant 4 mm tuck keeps the path parallel to the body even around 3 cm vintage corners.
  const tuck = 0.004;
  const half: [number, number][] = [[halfWidthAt(layout, wrapStart, layout.archFlare) - tuck, wrapStart]];
  // Tight (vintage/boxy) corners get fewer samples: dense points on a 3 cm radius make sliver faces that flip.
  const steps = Math.max(2, Math.round(Math.max(4, cornerSteps) * Math.min(1, radius / 0.15)));
  for (let k = 0; k <= steps; k += 1) {
    const z = center + end * radius * Math.sin(((k / steps) * Math.PI) / 2);
    half.push([halfWidthAt(layout, z, layout.archFlare) - tuck, z]);
  }
  half.push([0, zEnd]);
  const outwardAt = (k: number): [number, number] => {
    const [x0, z0] = half[Math.max(0, k - 1)] as [number, number];
    const [x1, z1] = half[Math.min(half.length - 1, k + 1)] as [number, number];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const length = Math.hypot(dx, dz) || 1;
    return end === 1 ? [dz / length, -dx / length] : [-dz / length, dx / length];
  };
  const frames: SweepFrame[] = [];
  half.forEach(([x, z], k) => {
    const [ox, oz] = k === half.length - 1 ? [0, end] : outwardAt(k);
    frames.push({ point: [x, y, z], outward: [ox, 0, oz], up: [0, 1, 0] });
  });
  for (let k = half.length - 2; k >= 0; k -= 1) {
    const [x, z] = half[k] as [number, number];
    const [ox, oz] = outwardAt(k);
    frames.push({ point: [-x, y, z], outward: [-ox, 0, oz], up: [0, 1, 0] });
  }
  return frames;
}
