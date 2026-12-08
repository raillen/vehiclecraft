// Special bodies of ground.car: pop-up headlamp pocket, convertible/targa roofs, monoposto and 1900 pioneer details.
import { mergeMeshes, translateMesh } from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import { TARGA_ARCH_HALF_WIDTH, targaArchZ, type CarLayout } from '../../../../model/families/ground/car';
import type { RetractMount } from '../../../../model/modules/lights';
import { buildVerticalLatheMesh } from '../../../shared/lathe';
import {
  buildBoxMesh,
  buildExtrudedOutlineMesh,
  createSurfaceFrame,
  ellipseOutline,
  normalize,
  roundedRectOutline,
} from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { cabinTopAt, greenhouseSideX, innerShoulderX, lowerTopAt, skinTopAt } from '../sections';
import { buildRearDeckCover } from './rear';

/**
 * Pocket a pop-up headlamp stows in (lights module): on top of the nose where the hood meets the roll, its outer
 * edge just inboard of the shoulder so it narrows with the plan corner. The frame tilts only fore/aft (the surface
 * slope along the car), so the pod can hinge about the x axis; the lid itself follows the real surface (probe).
 */
export function popupPocketMount(layout: CarLayout, sign: 1 | -1): RetractMount {
  const zFront = layout.zHoodEnd + (layout.zNose - layout.zHoodEnd) * 0.55;
  const length = Math.min(0.26, Math.max(0.2, (layout.zNose - layout.zTail) * 0.055));
  const zRear = zFront - length;
  const outerAt = (z: number): number => innerShoulderX(layout, z) - 0.02;
  const zs = Array.from({ length: 6 }, (_, i) => zRear + (length * i) / 5);
  const width = Math.min(0.34, Math.max(0.24, layout.halfWidth * 0.38));
  const xIn = Math.max(0.12, Math.min(...zs.map(outerAt)) - width);
  const zCenter = (zRear + zFront) / 2;
  const xCenter = (xIn + outerAt(zCenter)) / 2;
  const slope = (skinTopAt(layout, zCenter + 0.02, xCenter) - skinTopAt(layout, zCenter - 0.02, xCenter)) / 0.04;
  const position: VectorTuple = [sign * xCenter, skinTopAt(layout, zCenter, xCenter), zCenter];
  const normal = normalize([0, 1, -slope]);
  const frame = createSurfaceFrame(position, normal, [0, 0, 1]);
  const project = (x: number, z: number): readonly [number, number] => {
    const d: VectorTuple = [sign * x - position[0], skinTopAt(layout, z, x) - position[1], z - position[2]];
    const onto = (axis: VectorTuple): number => d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
    return [onto(frame.right), onto(frame.up)];
  };
  const outline = [project(xIn, zRear), ...zs.map((z) => project(outerAt(z), z)), project(xIn, zFront)];
  return { position, normal, forward: [0, 0, 1], outline };
}

/**
 * Structural details for convertible roofs, targa bars, Formula 1 monoposto front wing / airbox, and 1900 pioneer horseless carriage.
 */
export function buildSpecialBodyDetails(
  layout: CarLayout,
  tumblehome: number,
  roofType: string,
  noseShape: string,
): { readonly trim: MeshData | null; readonly bright: MeshData | null; readonly paint: MeshData | null } {
  const trimPieces: MeshData[] = [];
  const brightPieces: MeshData[] = [];
  const paintPieces: MeshData[] = [];

  const beltHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.02;
  const cover = roofType === 'convertible-open' || (roofType === 'open-cockpit' && noseShape === 'aero-formula') ? buildRearDeckCover(layout, tumblehome) : null;

  if (roofType === 'convertible-open') {
    if (cover) {
      const tLen = cover.zFront - cover.zRear;
      trimPieces.push(cover.mesh);
      // Twin sculpted speedster cowling humps right behind the headrests, standing on the cover
      const humpLen = Math.min(0.5, tLen * 0.5);
      for (const side of [1, -1] as const) {
        const humpX = side * Math.min(0.34, beltHalf * 0.52);
        const humpFrame = createSurfaceFrame([humpX - 0.13, cover.topY - 0.004, cover.zFront], [1, 0, 0], [0, 1, 0]);
        paintPieces.push(
          buildExtrudedOutlineMesh({
            outline: [[0, 0], [humpLen, 0], [humpLen * 0.85, 0.045], [humpLen * 0.1, 0.06]],
            frame: humpFrame,
            depth: 0.26,
            includeBack: true,
          }),
        );
      }
      // Twin tubular chrome roll-over hoops (santantônio): legs planted in the cover, just behind the headrests
      const hoopZ = cover.zFront - 0.035;
      const hoopY0 = cover.topY - 0.008;
      const hoopTopY = Math.min(layout.yRoof - 0.08, layout.yBelt + 0.28);
      for (const side of [1, -1] as const) {
        const cx = side * Math.min(0.34, beltHalf * 0.52);
        const hw = 0.13;
        const hoopFrames: SweepFrame[] = [
          { point: [cx - hw, hoopY0, hoopZ], outward: [0, 0, 1], up: [0, 1, 0] },
          { point: [cx - hw * 0.86, hoopTopY - 0.03, hoopZ - 0.015], outward: [0, 0, 1], up: [0, 1, 0] },
          { point: [cx, hoopTopY, hoopZ - 0.02], outward: [0, 0, 1], up: [0, 1, 0] },
          { point: [cx + hw * 0.86, hoopTopY - 0.03, hoopZ - 0.015], outward: [0, 0, 1], up: [0, 1, 0] },
          { point: [cx + hw, hoopY0, hoopZ], outward: [0, 0, 1], up: [0, 1, 0] },
        ];
        brightPieces.push(buildPathSweepMesh({ frames: hoopFrames, profile: ellipseOutline(0.016, 0.016, 8), capEnds: true }));
      }
    }
  } else if (roofType === 'targa') {
    // Structural brushed metallic Targa B/C-pillar roll-over arch behind the front seats
    const barZ = targaArchZ(layout);
    const topY = cabinTopAt(layout, barZ) + 0.008;
    const topHalf = greenhouseSideX(layout, tumblehome, topY) - layout.roofCornerRadius;
    const archFrames: SweepFrame[] = [
      { point: [beltHalf, layout.yBelt, barZ], outward: [0, 0, 1], up: [1, 0, 0] },
      { point: [topHalf + 0.03, topY - 0.03, barZ], outward: [0, 0, 1], up: [0.5, 0.86, 0] },
      { point: [0, topY + 0.006, barZ], outward: [0, 0, 1], up: [0, 1, 0] },
      { point: [-(topHalf + 0.03), topY - 0.03, barZ], outward: [0, 0, 1], up: [-0.5, 0.86, 0] },
      { point: [-beltHalf, layout.yBelt, barZ], outward: [0, 0, 1], up: [-1, 0, 0] },
    ];
    brightPieces.push(buildPathSweepMesh({ frames: archFrames, profile: roundedRectOutline(TARGA_ARCH_HALF_WIDTH * 2, 0.022, 0.006, 1), capEnds: true }));
  } else if (cover) {
    // Single-seater: the engine cover runs from the driver's seat back to the tail; the airbox rises right behind the
    // helmet (tall, intake facing forward) and the dorsal fin falls toward the rear, both standing on the cover.
    const coverLen = cover.zFront - cover.zRear;
    trimPieces.push(cover.mesh);
    const airLen = Math.min(0.5, coverLen * 0.4);
    const airFrontZ = cover.zFront - 0.01;
    const airH = Math.min(layout.yRoof + 0.04, layout.yBelt + 0.34) - cover.topY;
    // Top edge of the airbox, from its peak above the helmet (u = 0) down to its tail at 30 % of the height.
    const airTail = airH * 0.3;
    const airTop = (u: number): number => airH - (airH - airTail) * Math.min(1, u / (airLen * 0.9));
    paintPieces.push(
      buildExtrudedOutlineMesh({
        outline: [[0, 0], [airLen, 0], [airLen * 0.9, airTail], [0, airH]],
        frame: createSurfaceFrame([-0.14, cover.topY - 0.004, airFrontZ], [1, 0, 0], [0, 1, 0]),
        depth: 0.28,
        includeBack: true,
      }),
    );
    // Dark intake mouth on the airbox front face, above the helmet
    trimPieces.push(
      buildExtrudedOutlineMesh({
        outline: roundedRectOutline(0.18, 0.12, 0.04, 2),
        frame: createSurfaceFrame([0, cover.topY + airH - 0.075, airFrontZ - 0.004], [0, 0, 1], [0, 1, 0]),
        depth: 0.018,
        includeBack: true,
      }),
    );
    // The fin leaves the airbox top (2 mm inside it, no step) and only goes down toward the rear wing: the airbox is
    // the highest point and nothing behind it rises again (the 2008-2010 "shark fin" profile).
    const finFrom = airLen * 0.8;
    const finTo = coverLen - 0.12;
    if (finTo > finFrom + 0.1) {
      const finStart = airTop(finFrom) - 0.002;
      paintPieces.push(
        buildExtrudedOutlineMesh({
          outline: [[finFrom, 0], [finTo, 0], [finTo, finStart * 0.3], [finFrom, finStart]],
          frame: createSurfaceFrame([-0.01, cover.topY - 0.004, airFrontZ], [1, 0, 0], [0, 1, 0]),
          depth: 0.02,
          includeBack: true,
        }),
      );
    }
  }

  if (noseShape === 'aero-formula') {
    // Multi-element Formula 1 front wing spanning across the nosecone ahead of the front wheels + aero wishbone arms
    const fwHalf = layout.halfWidth * 0.96;
    const fwZ = layout.zNose - 0.04;
    const fwY = layout.yFloor + 0.035;
    const fwMainFrame = createSurfaceFrame([-fwHalf, fwY, fwZ], [1, 0, 0], [0, 1, 0]);
    paintPieces.push(
      buildExtrudedOutlineMesh({
        outline: [[-0.14, -0.012], [0.11, -0.008], [0.115, 0.018], [-0.13, 0.026]],
        frame: fwMainFrame,
        depth: fwHalf * 2,
        includeBack: true,
      }),
    );
    const fwFlapFrame = createSurfaceFrame([-fwHalf * 0.96, fwY + 0.036, fwZ - 0.06], [1, 0, 0], [0, 1, 0]);
    trimPieces.push(
      buildExtrudedOutlineMesh({
        outline: [[-0.09, -0.008], [0.08, 0.004], [0.082, 0.024], [-0.085, 0.032]],
        frame: fwFlapFrame,
        depth: fwHalf * 1.92,
        includeBack: true,
      }),
    );
    for (const side of [1, -1] as const) {
      const epX = side * fwHalf - 0.007;
      const epFrame = createSurfaceFrame([epX, fwY + 0.035, fwZ - 0.02], [1, 0, 0], [0, 1, 0]);
      paintPieces.push(
        buildExtrudedOutlineMesh({
          outline: [[-0.18, -0.042], [0.15, -0.042], [0.13, 0.095], [-0.17, 0.075]],
          frame: epFrame,
          depth: 0.014,
          includeBack: true,
        }),
      );
      // Exposed F1 double-wishbone aero suspension struts connecting nose/chassis to front & rear hubs
      for (const axleZ of [layout.zFrontAxle, layout.zRearAxle]) {
        const hubY = layout.wheel.tireRadius;
        for (const dy of [-0.05, 0.055]) {
          trimPieces.push(buildBoxMesh([side * (layout.halfWidth * 0.56), hubY + dy, axleZ + 0.04], [layout.halfWidth * 0.48, 0.014, 0.026]));
          trimPieces.push(buildBoxMesh([side * (layout.halfWidth * 0.56), hubY + dy, axleZ - 0.04], [layout.halfWidth * 0.48, 0.014, 0.026]));
        }
      }
    }
  } else if (noseShape === 'vintage-brass') {
    // 1900 Pioneer Horseless Carriage: brass/chrome radiator filler cap + carriage step running-boards + brass headlamp cowls
    const capY = lowerTopAt(layout, layout.zNose - 0.06);
    const cap = buildVerticalLatheMesh([[0, 0.026], [0.035, 0.022], [0.042, 0.034], [0.058, 0.034], [0.064, 0.012], [0.068, 0.001]], 10);
    brightPieces.push(translateMesh(cap, 0, capY - 0.004, layout.zNose - 0.06));
    const stepFrom = layout.zRearAxle + layout.archRadius + 0.04;
    const stepTo = layout.zFrontAxle - layout.archRadius - 0.04;
    if (stepTo > stepFrom + 0.2) {
      const stepLen = stepTo - stepFrom;
      const stepMidZ = (stepFrom + stepTo) * 0.5;
      for (const side of [1, -1] as const) {
        const sx = side * (layout.halfWidth + 0.035);
        trimPieces.push(buildBoxMesh([sx, layout.yFloor + 0.015, stepMidZ], [0.11, 0.018, stepLen]));
        brightPieces.push(buildBoxMesh([side * (layout.halfWidth + 0.088), layout.yFloor + 0.018, stepMidZ], [0.008, 0.022, stepLen]));
      }
    }
  }

  return {
    trim: trimPieces.length > 0 ? mergeMeshes(trimPieces) : null,
    bright: brightPieces.length > 0 ? mergeMeshes(brightPieces) : null,
    paint: paintPieces.length > 0 ? mergeMeshes(paintPieces) : null,
  };
}
