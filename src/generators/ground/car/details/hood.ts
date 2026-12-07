// Custom hood details: power dome, ram-air scoops and heat-extractor vents.
import { mergeMeshes } from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import { buildStationLoftMesh, type LoftStation } from '../../../shared/loft';
import { buildExtrudedOutlineMesh, createSurfaceFrame, normalize, roundedRectOutline } from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { halfWidthAt, lowerTopAt } from '../sections';

/**
 * Custom hood details (Need for Speed / Juiced 2 style): V8 power dome, twin ram-air scoops, or tuner heat-extractor vents.
 * Built in world coordinates on the hood contour so `generate.ts` attaches them directly to the `'hood'` pivot group.
 */
export function buildHoodDetails(
  layout: CarLayout,
  hoodStyle: string,
): { readonly primary: MeshData | null; readonly dark: MeshData | null } {
  if (hoodStyle === 'stock') return { primary: null, dark: null };
  const hoodSpan = layout.zHoodEnd - layout.zCowl;
  if (hoodSpan < 0.28) return { primary: null, dark: null };

  const zRear = layout.zCowl + hoodSpan * 0.12;
  const zFront = layout.zCowl + hoodSpan * 0.78;
  const zMid = (zRear + zFront) * 0.5;
  const yRear = lowerTopAt(layout, zRear);
  const yMid = lowerTopAt(layout, zMid);
  const yFront = lowerTopAt(layout, zFront);
  const hoodW = Math.max(0.32, halfWidthAt(layout, zMid, 0) - layout.greenhouseInset - 0.06);

  if (hoodStyle === 'power-dome') {
    const domeW = Math.min(0.46, hoodW * 0.64);
    const stations: LoftStation[] = [
      { z: zRear, points: [[domeW * 0.92, yRear - 0.008], [domeW * 0.72, yRear + 0.012], [0, yRear + 0.018]] },
      { z: zMid, points: [[domeW, yMid - 0.008], [domeW * 0.78, yMid + 0.036], [0, yMid + 0.046]] },
      { z: zFront, points: [[domeW * 0.84, yFront - 0.008], [domeW * 0.66, yFront + 0.028], [0, yFront + 0.034]] },
      { z: zFront + 0.045, points: [[domeW * 0.72, yFront - 0.012], [domeW * 0.45, yFront - 0.002], [0, yFront + 0.002]] },
    ];
    const dome = buildStationLoftMesh({ stations, uScaleMeters: 1.5 });
    const intakeFrame = createSurfaceFrame([0, yFront + 0.016, zFront + 0.005], [0, 0.18, 0.98], [0, 1, 0]);
    const intake = buildExtrudedOutlineMesh({
      outline: roundedRectOutline(domeW * 1.18, 0.026, 0.007, 1),
      frame: intakeFrame,
      depth: 0.018,
      includeBack: true,
    });
    return { primary: dome, dark: intake };
  }

  if (hoodStyle === 'twin-scoop') {
    const scoopX = Math.min(0.22, hoodW * 0.34);
    const scoopW = Math.min(0.16, hoodW * 0.24);
    const scoopLen = Math.min(0.48, hoodSpan * 0.56);
    const sZ0 = zMid - scoopLen * 0.45;
    const sZ1 = zMid + scoopLen * 0.55;
    const primaryPieces: MeshData[] = [];
    const darkPieces: MeshData[] = [];
    for (const side of [1, -1] as const) {
      const cx = side * scoopX;
      const frames: SweepFrame[] = [
        { point: [cx, lowerTopAt(layout, sZ0) - 0.008, sZ0], outward: [1, 0, 0], up: [0, 1, 0] },
        { point: [cx, lowerTopAt(layout, (sZ0 + sZ1) * 0.5) + 0.016, (sZ0 + sZ1) * 0.5], outward: [1, 0, 0], up: [0, 1, 0] },
        { point: [cx, lowerTopAt(layout, sZ1) + 0.022, sZ1], outward: [1, 0, 0], up: [0, 1, 0] },
      ];
      primaryPieces.push(
        buildPathSweepMesh({
          frames,
          profile: [[-scoopW * 0.5, -0.012], [scoopW * 0.5, -0.012], [scoopW * 0.42, 0.018], [-scoopW * 0.42, 0.018]],
          capEnds: true,
        }),
      );
      const mouthFrame = createSurfaceFrame([cx, lowerTopAt(layout, sZ1) + 0.018, sZ1 + 0.003], [0, 0.16, 0.98], [0, 1, 0]);
      darkPieces.push(
        buildExtrudedOutlineMesh({
          outline: roundedRectOutline(scoopW * 0.78, 0.022, 0.005, 1),
          frame: mouthFrame,
          depth: 0.012,
          includeBack: true,
        }),
      );
    }
    return { primary: mergeMeshes(primaryPieces), dark: mergeMeshes(darkPieces) };
  }

  // 'vented-tuner' and 'carbon-tuner': angled left & right recessed heat-extractor louver vents
  const ventPieces: MeshData[] = [];
  const trimPieces: MeshData[] = [];
  const ventX = Math.min(0.27, hoodW * 0.44);
  const ventW = Math.min(0.15, hoodW * 0.24);
  const ventL = Math.min(0.42, hoodSpan * 0.48);
  const slopeVec = normalize([0, yRear - yFront, zRear - zFront]);
  const hoodNormal: VectorTuple = normalize([0, -slopeVec[2], slopeVec[1]]);
  for (const side of [1, -1] as const) {
    const cx = side * ventX;
    const baseFrame = createSurfaceFrame([cx, yMid - 0.001, zMid], hoodNormal, [side * 0.16, slopeVec[1], slopeVec[2]]);
    const ventOutline = roundedRectOutline(ventW, ventL, 0.016, 1);
    trimPieces.push(buildExtrudedOutlineMesh({ outline: ventOutline, frame: baseFrame, depth: 0.007, includeBack: true }));
    for (let k = 0; k < 4; k += 1) {
      const frac = ((k + 0.5) / 4 - 0.5) * 0.74;
      const lz = zMid + frac * ventL;
      const ly = lowerTopAt(layout, lz) + 0.005;
      const louverFrame = createSurfaceFrame([cx - ventW * 0.42, ly, lz], [1, 0, 0], [0, 1, 0]);
      ventPieces.push(
        buildExtrudedOutlineMesh({
          outline: [[-0.014, -0.004], [0.014, 0.002], [0.012, 0.009], [-0.016, 0.002]],
          frame: louverFrame,
          depth: ventW * 0.84,
          includeBack: true,
        }),
      );
    }
  }
  return {
    primary: ventPieces.length > 0 ? mergeMeshes(ventPieces) : null,
    dark: trimPieces.length > 0 ? mergeMeshes(trimPieces) : null,
  };
}
