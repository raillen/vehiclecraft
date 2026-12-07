// Aerodynamic add-ons of ground.car: diffuser strakes, spoilers and wings, side skirts.
import { mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../../core/geometry/mesh-math';
import type { MeshData } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import {
  buildBoxMesh,
  buildExtrudedOutlineMesh,
  counterClockwise,
  createSurfaceFrame,
  normalize,
  type OutlinePoint,
} from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { cabinTopAt, deckDropAt, greenhouseSideX, halfWidthAt, lowerFloorAt, ROOF_CROWN } from '../sections';

/**
 * Vertical strakes under a raised diffuser (ADR-14): thin fins from the flat floor line up to the climbing underbody,
 * between the rear wheels. Null when the diffuser is under 2° (nothing to fill) or at LOD2.
 */
export function buildDiffuserStrakes(layout: CarLayout, lod: 0 | 1 | 2): MeshData | null {
  if (lod === 2 || layout.diffuserSlope < Math.tan((2 * Math.PI) / 180)) return null;
  const inner = Math.max(0.2, layout.wheelInnerFaceX - 0.05);
  const xs = lod === 0 ? [inner * 0.3, inner * 0.75] : [inner * 0.5];
  const steps = lod === 0 ? 10 : 5;
  const zStart = layout.zRearAxle - 0.04;
  const zEnd = layout.zTail + 0.04;
  // Real strakes are 5–8 cm deep: each fin hangs that far under the climbing diffuser (never below the flat floor),
  // 3 mm under its skin so it never pokes through.
  const top: OutlinePoint[] = [];
  const bottom: OutlinePoint[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const z = zStart + ((zEnd - zStart) * k) / steps;
    const skin = lowerFloorAt(layout, z) - 0.003;
    const depth = Math.min(0.08, Math.max(0, skin - layout.yFloor - 0.006));
    if (depth < 0.008) continue;
    top.push([-z, skin]);
    bottom.push([-z, skin - depth]);
  }
  if (top.length < 2) return null;
  const outline = counterClockwise([...top, ...bottom.reverse()]);
  const pieces = xs.flatMap((x) => [x, -x]).map((x) =>
    buildExtrudedOutlineMesh({ outline, frame: createSurfaceFrame([x - 0.003, 0, 0], [1, 0, 0], [0, 1, 0]), depth: 0.006, includeBack: true }),
  );
  return mergeMeshes(pieces);
}

export interface SpoilerBuild {
  readonly mesh: MeshData;
  /** Panel the spoiler rides on, if any. */
  readonly attach: 'hatch' | 'trunk' | null;
}

export function buildSpoiler(layout: CarLayout, tumblehome: number, style: string, roofType = 'hardtop'): SpoilerBuild | null {
  if (style === 'none' || layout.rearOpening === 'tailgate') return null;
  const openRoof = roofType === 'convertible-open' || roofType === 'open-cockpit';
  const roofRearY = cabinTopAt(layout, layout.zRoofRear);
  const roofHalf = greenhouseSideX(layout, tumblehome, roofRearY) - 0.03;
  // Airfoil cross-section in (u = backwards, v = up), strictly counter-clockwise (CCW) and convex
  const airfoil: OutlinePoint[] = [[-0.08, -0.01], [0.09, 0.002], [0.095, 0.026], [-0.09, 0.004]];
  const gtAirfoil: OutlinePoint[] = [[-0.12, -0.014], [0.12, 0.004], [0.13, 0.038], [0.11, 0.052], [-0.11, 0.006]];

  if (style === 'formula-wing') {
    // High-downforce Formula 1 multi-element rear wing with upper DRS flap, central twin pylons & tall slotted endplates
    const wingHalf = Math.min(layout.halfWidth * 0.94, halfWidthAt(layout, layout.zTail, 0) * 1.02);
    const baseZ = layout.zTail + 0.06;
    const baseY = layout.yBelt - deckDropAt(layout, baseZ) + 0.24;
    const mainFrame = createSurfaceFrame([-wingHalf, baseY, baseZ], [1, 0, 0], [0, 1, 0]);
    const mainPlane = buildExtrudedOutlineMesh({
      outline: [[-0.14, -0.016], [0.12, 0.0], [0.125, 0.026], [-0.13, 0.008]],
      frame: mainFrame,
      depth: wingHalf * 2,
      includeBack: true,
    });
    const drsFrame = createSurfaceFrame([-wingHalf * 0.97, baseY + 0.072, baseZ - 0.055], [1, 0, 0], [0, 1, 0]);
    const drsFlap = buildExtrudedOutlineMesh({
      outline: [[-0.075, -0.012], [0.085, 0.022], [0.082, 0.056], [-0.07, 0.008]],
      frame: drsFrame,
      depth: wingHalf * 1.94,
      includeBack: true,
    });
    const endplateFrame = createSurfaceFrame([wingHalf - 0.008, baseY - 0.06, baseZ - 0.01], [1, 0, 0], [0, 1, 0]);
    const endplate = buildExtrudedOutlineMesh({
      outline: [[-0.16, -0.19], [0.16, -0.15], [0.18, 0.16], [-0.17, 0.15]],
      frame: endplateFrame,
      depth: 0.016,
      includeBack: true,
    });
    const pylon = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.018, 0.28, 0.11]), -0.22, 0, 0);
    const leftPylon = translateMesh(pylon, 0.075, layout.yBelt - deckDropAt(layout, baseZ) + 0.11, baseZ + 0.04);
    return {
      mesh: mergeMeshes([mainPlane, drsFlap, endplate, mirrorMeshX(endplate), leftPylon, mirrorMeshX(leftPylon)]),
      attach: layout.rearOpening === 'trunk' ? 'trunk' : null,
    };
  }

  if (layout.rearOpening === 'trunk' || openRoof) {
    const deckHalf = halfWidthAt(layout, layout.zTail + layout.tailRoll, 0) - 0.09;
    const z = layout.zTail + layout.tailRoll + 0.06;
    // Everything rides the deck, which a trunk-lid angle tilts below the belt.
    const deckY = layout.yBelt - deckDropAt(layout, z);
    const attachTarget: 'hatch' | 'trunk' | null = layout.rearOpening === 'trunk' ? 'trunk' : layout.rearOpening === 'hatch' ? 'hatch' : null;
    if (style === 'roof-lip') {
      const lipFrame = createSurfaceFrame([-deckHalf, deckY + 0.006, z], [1, 0, 0], [0, 1, 0]);
      return {
        mesh: buildExtrudedOutlineMesh({ outline: [[-0.05, -0.008], [0.065, 0.005], [0.06, 0.036], [-0.05, 0]], frame: lipFrame, depth: deckHalf * 2, includeBack: true }),
        attach: attachTarget,
      };
    }
    if (style === 'ducktail') {
      const duckFrame = createSurfaceFrame([-deckHalf * 0.98, deckY + 0.004, z - 0.01], [1, 0, 0], [0, 1, 0]);
      const duckOutline: OutlinePoint[] = [[-0.085, -0.01], [0.07, -0.004], [0.115, 0.068], [0.088, 0.082], [-0.085, 0.002]];
      return {
        mesh: buildExtrudedOutlineMesh({ outline: duckOutline, frame: duckFrame, depth: deckHalf * 1.96, includeBack: true }),
        attach: attachTarget,
      };
    }
    const isGt = style === 'gt-wing';
    const wingY = deckY + (isGt ? 0.21 : 0.125);
    const wingSpanHalf = deckHalf * (isGt ? 1.04 : 0.94);
    const wingFrame = createSurfaceFrame([-wingSpanHalf, wingY, z + (isGt ? 0.0 : 0.02)], [1, 0, 0], [0, 1, 0]);
    const wing = buildExtrudedOutlineMesh({ outline: isGt ? gtAirfoil : airfoil, frame: wingFrame, depth: wingSpanHalf * 2, includeBack: true });
    const epFrame = createSurfaceFrame([wingSpanHalf - 0.006, wingY, z + (isGt ? 0.0 : 0.02)], [1, 0, 0], [0, 1, 0]);
    const endplate = buildExtrudedOutlineMesh({
      outline: isGt
        ? [[-0.14, -0.055], [0.13, -0.035], [0.15, 0.068], [-0.13, 0.058]]
        : [[-0.1, -0.032], [0.1, -0.032], [0.1, 0.034], [-0.1, 0.034]],
      frame: epFrame,
      depth: 0.012,
      includeBack: true,
    });
    const standH = isGt ? 0.215 : 0.125;
    const stand = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.016, standH, isGt ? 0.095 : 0.065]), isGt ? -0.26 : -0.18, 0, 0);
    const leftStand = translateMesh(stand, deckHalf * (isGt ? 0.44 : 0.56), deckY + standH * 0.48, z + 0.02);
    return {
      mesh: mergeMeshes([wing, endplate, mirrorMeshX(endplate), leftStand, mirrorMeshX(leftStand)]),
      attach: attachTarget,
    };
  }

  if (style === 'roof-lip') {
    const lipFrame = createSurfaceFrame([-roofHalf * 0.96, roofRearY - ROOF_CROWN * 0.5, layout.zRoofRear - 0.03], [1, 0, 0], [0, 1, 0]);
    const lip = buildExtrudedOutlineMesh({ outline: [[-0.06, -0.014], [0.088, -0.012], [0.095, 0.016], [-0.06, 0.004]], frame: lipFrame, depth: roofHalf * 1.92, includeBack: true });
    return { mesh: lip, attach: 'hatch' };
  }
  if (style === 'ducktail') {
    const duckFrame = createSurfaceFrame([-roofHalf * 0.96, roofRearY - ROOF_CROWN * 0.4, layout.zRoofRear - 0.035], [1, 0, 0], [0, 1, 0]);
    const duck = buildExtrudedOutlineMesh({
      outline: [[-0.08, -0.016], [0.08, -0.012], [0.125, 0.058], [0.098, 0.072], [-0.06, 0.008]],
      frame: duckFrame,
      depth: roofHalf * 1.92,
      includeBack: true,
    });
    return { mesh: duck, attach: 'hatch' };
  }
  const isGt = style === 'gt-wing';
  const z = layout.zRoofRear + (isGt ? 0.02 : 0.04);
  const wingY = roofRearY + (isGt ? 0.145 : 0.072);
  const wingSpanHalf = roofHalf * (isGt ? 1.04 : 0.94);
  const wingFrame = createSurfaceFrame([-wingSpanHalf, wingY, z], [1, 0, 0], [0, 1, 0]);
  const wing = buildExtrudedOutlineMesh({ outline: isGt ? gtAirfoil : airfoil, frame: wingFrame, depth: wingSpanHalf * 2, includeBack: true });
  const endplate = buildBoxMesh([wingSpanHalf, wingY + 0.003, z], [0.012, isGt ? 0.095 : 0.062, isGt ? 0.25 : 0.2]);
  const standH = isGt ? 0.155 : 0.082;
  const stand = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.018, standH, isGt ? 0.088 : 0.065]), -0.24, 0, 0);
  const leftStand = translateMesh(stand, roofHalf * (isGt ? 0.46 : 0.52), roofRearY + standH * 0.44, z);
  return { mesh: mergeMeshes([wing, endplate, mirrorMeshX(endplate), leftStand, mirrorMeshX(leftStand)]), attach: null };
}

/**
 * Custom aerodynamic side skirts under the door rockers (sport blade, tuner with rear brake cooling duct, or F1 flat-floor bargeboards).
 */
export function buildSideSkirts(
  layout: CarLayout,
  flare: number,
  style: string,
): { readonly primary: MeshData | null; readonly dark: MeshData | null } {
  if (style === 'none') return { primary: null, dark: null };
  const from = layout.zRearAxle + layout.archRadius + 0.008;
  const to = layout.zFrontAxle - layout.archRadius - 0.008;
  if (to - from < 0.25) return { primary: null, dark: null };

  const primaryPieces: MeshData[] = [];
  const darkPieces: MeshData[] = [];
  const ySill = layout.yFloor + 0.036;

  for (const side of [1, -1] as const) {
    const frames: SweepFrame[] = [];
    for (let k = 0; k <= 6; k += 1) {
      const z = from + ((to - from) * k) / 6;
      const x = halfWidthAt(layout, z, flare) - 0.016;
      frames.push({ point: [side * x, ySill, z], outward: [side, 0, 0], up: [0, 1, 0] });
    }

    if (style === 'wide-aero') {
      // Wide ground-effect flat floor plank + front & rear vertical bargeboard end-plates (Formula 1 / time-attack)
      darkPieces.push(
        buildPathSweepMesh({
          frames,
          profile: [[-0.08, -0.024], [0.072, -0.024], [0.074, -0.008], [-0.08, -0.004]],
          capEnds: true,
        }),
      );
      for (const bz of [from + 0.08, to - 0.08]) {
        const bx = side * (halfWidthAt(layout, bz, flare) + 0.048);
        const bFrame = createSurfaceFrame([bx, ySill + 0.048, bz], [side, 0, 0], [0, 1, 0]);
        darkPieces.push(
          buildExtrudedOutlineMesh({
            outline: [[-0.11, -0.068], [0.11, -0.068], [0.07, 0.075], [-0.09, 0.055]],
            frame: bFrame,
            depth: 0.01,
            includeBack: true,
          }),
        );
      }
      continue;
    }

    const isTuner = style === 'tuner-vented';
    primaryPieces.push(
      buildPathSweepMesh({
        frames,
        profile: isTuner
          ? [[-0.018, -0.024], [0.036, -0.022], [0.038, 0.024], [0.014, 0.058], [-0.016, 0.058]]
          : [[-0.016, -0.016], [0.024, -0.014], [0.026, 0.028], [0.006, 0.048], [-0.016, 0.048]],
        capEnds: true,
      }),
    );
    // Lower dark aero splitter lip along the bottom edge of the side skirt
    darkPieces.push(
      buildPathSweepMesh({
        frames,
        profile: [[-0.01, -0.028], [isTuner ? 0.048 : 0.034, -0.028], [isTuner ? 0.048 : 0.034, -0.016], [-0.01, -0.016]],
        capEnds: true,
      }),
    );

    if (isTuner) {
      // Recessed dark rear brake-cooling intake scoop ahead of the rear wheel arch
      const scoopZ = from + 0.16;
      const scoopX = side * (halfWidthAt(layout, scoopZ, flare) + 0.014);
      const scoopFrame = createSurfaceFrame([scoopX, ySill + 0.012, scoopZ], normalize([side * 0.92, 0, 0.38]), [0, 1, 0]);
      darkPieces.push(
        buildExtrudedOutlineMesh({
          outline: [[-0.09, -0.026], [0.09, -0.022], [0.07, 0.028], [-0.08, 0.022]],
          frame: scoopFrame,
          depth: 0.016,
          includeBack: true,
        }),
      );
    }
  }

  return {
    primary: primaryPieces.length > 0 ? mergeMeshes(primaryPieces) : null,
    dark: darkPieces.length > 0 ? mergeMeshes(darkPieces) : null,
  };
}
