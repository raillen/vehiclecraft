// Wrap-around front and rear bumpers with recessed intakes, plates seats, exhaust cutouts and accents.
import { mergeMeshes, rotateMeshEulerXYZ, translateMesh } from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import type { ExhaustSlot } from '../../../../model/modules/powertrain';
import {
  ERA_BUMPER_FRONT_OFFSET,
  ERA_BUMPER_REAR_OFFSET,
  ERA_DAM_SLAT_COUNT,
  ERA_DAM_WIDTH_FACTOR,
  ERA_DIFFUSER_HEIGHT,
  TUNER_DIFFUSER_HEIGHT,
} from '../../../../model/families/ground/car/tables';
import { buildVerticalLatheMesh } from '../../../shared/lathe';
import {
  buildExtrudedOutlineMesh,
  createSurfaceFrame,
  ellipseOutline,
  normalize,
  roundedRectOutline,
  toWorld,
  type OutlinePoint,
} from '../../../shared/panel';
import { carveMesh, type SolidPrismCut } from '../../../shared/solid';
import { buildPathSweepMesh } from '../../../shared/sweep';
import { bumperBaseY, bumperHeightFor, halfWidthAt, underbodyRiseAt } from '../sections';
import { BUMPER_PROUD, buildHollowFrameSweep } from './shared';
import { FASCIA_GAP, computeFascia } from './fascia';
import { PLATE_HEIGHT, frontPlateCenterY, rearPlateCenterY } from './rear';
import { BUMPER_PROFILE_HEIGHT, bumperFrames, bumperProfile } from './bumper-profile';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

export interface BumperMeshes {
  readonly shells: MeshData;
  readonly intakes: MeshData;
  readonly accents: MeshData | null;
  readonly reflectors: MeshData | null;
}

/** How far in front of the body line (zNose/zTail) the floor of a carved recess stays, so the body never shows through. */
const RECESS_FLOOR_OUT = 0.002;
/** Carving prisms reach this far outward: well past any bumper face. */
const RECESS_CUT_HEIGHT = 0.2;
/** Lateral position of the side exhaust sockets as a fraction of the tail half-width (sockets.ts). */
const SIDE_EXHAUST_FRACTION = 0.55;

export function buildBumpers(
  layout: CarLayout,
  cornerSteps: number,
  lod: 0 | 1 | 2,
  bumperStyle: string,
  exhaustSlots: readonly ExhaustSlot[],
): BumperMeshes {
  const frontFrames = bumperFrames(layout, 1, cornerSteps);
  const rearFrames = bumperFrames(layout, -1, cornerSteps);
  const front = buildPathSweepMesh({ frames: frontFrames, profile: bumperProfile(layout, 1), capEnds: true });
  const rear = buildPathSweepMesh({ frames: rearFrames, profile: bumperProfile(layout, -1), capEnds: true });
  const fascia = computeFascia(layout);
  const intakePieces: MeshData[] = [];
  const accentPieces: MeshData[] = [];
  const reflectorPieces: MeshData[] = [];
  // LOD0 carves real recesses in the shells (ADR-35); LOD1/2 keep the flat dark plates that stand in for them.
  const carves = lod === 0;
  const frontCuts: SolidPrismCut[] = [];
  const rearCuts: SolidPrismCut[] = [];
  const cornerArc = lod === 0 ? 2 : 1;

  const yBase = bumperBaseY(layout, 1);
  // The rear bumper rides the underbody ramp/diffuser (ADR-14): its lower edge, strips and valance move up with it.
  const yBaseRear = bumperBaseY(layout, -1);
  const kFront = bumperHeightFor(layout, 1) / BUMPER_PROFILE_HEIGHT;
  const kRear = bumperHeightFor(layout, -1) / BUMPER_PROFILE_HEIGHT;
  // Thin trim strips keep their section and only move to the scaled height: stretching an 8 mm strip
  // tilts its top face until smoothed normals flip it (GEOM_WINDING_MISMATCH).
  const scaleStrip = (strip: readonly (readonly [number, number])[], k: number): (readonly [number, number])[] => {
    const middle = strip.reduce((sum, [, up]) => sum + up, 0) / strip.length;
    return strip.map(([out, up]): readonly [number, number] => [out, up + middle * (k - 1)]);
  };
  const frontZ = layout.zNose + ERA_BUMPER_FRONT_OFFSET[layout.era];
  const rearZ = layout.zTail - ERA_BUMPER_REAR_OFFSET[layout.era];

  // ---- Front lower air dam with hollow recessed surround + beveled horizontal louver slats + sculpted chin lip ----
  // The lower intake sits under the plate; short (80s) bumpers have no room and breathe through the grille only.
  const damBottom = yBase + 0.014;
  const damTop = Math.min(yBase + 0.056 * kFront + 0.039 * Math.min(1.7, kFront), frontPlateCenterY(layout) - PLATE_HEIGHT / 2 - FASCIA_GAP);
  // 60s blade bumpers have no lower intake nor fog pods: the chrome bar is the whole nose (Beetle, Mini, Opala).
  const hasLowerIntake = layout.era !== 'sixties';
  const hasDam = hasLowerIntake && damTop - damBottom >= 0.035;
  const damH = Math.max(0.035, damTop - damBottom);
  const lowerY = damBottom + damH / 2;
  const damW = Math.min(fascia.halfWidth * ERA_DAM_WIDTH_FACTOR[layout.era], fascia.grilleHalfWidth * 2.65);
  const damOutline: OutlinePoint[] =
    isClassicEra(layout.era)
      ? roundedRectOutline(damW, damH * 0.78, 0.012, cornerArc)
      : roundedRectOutline(damW, damH, Math.min(0.02, damH * 0.28), cornerArc);
  const damFrame = createSurfaceFrame([0, lowerY, frontZ - 0.006], [0, 0, 1], [0, 1, 0]);
  if (hasDam) intakePieces.push(buildExtrudedOutlineMesh({ outline: damOutline, frame: damFrame, depth: 0.004 }));
  if (hasDam && lod < 2) {
    intakePieces.push(
      buildHollowFrameSweep(
        damOutline,
        [0, lowerY, frontZ - 0.004],
        [0, 0, 1],
        [[0, 0], [0.009, 0.002], [0.009, 0.011], [0.002, 0.014], [0, 0.011]],
      ),
    );
  }
  const slatCount = !hasDam ? 0 : lod === 2 ? 1 : ERA_DAM_SLAT_COUNT[layout.era];
  const slatProfile: OutlinePoint[] = [[-0.007, -0.003], [0.008, -0.001], [0.007, 0.004], [-0.008, 0.002]];
  for (let i = 0; i < slatCount; i += 1) {
    const t = ((i + 1) / (slatCount + 1) - 0.5) * 0.78;
    const sw = damW * (0.86 - Math.abs(t) * 0.1);
    const sf = createSurfaceFrame([-sw / 2, lowerY + t * damH, frontZ + 0.002], [1, 0, 0], [0, 1, 0]);
    intakePieces.push(buildExtrudedOutlineMesh({ outline: slatProfile, frame: sf, depth: sw, includeBack: true }));
  }

  // Contoured front lower chin spoiler / aero splitter sweeping across the nose
  if (lod < 2) {
    const isTuner = bumperStyle === 'tuner-splitter';
    const chinProfile: readonly (readonly [number, number])[] = isTuner
      ? [[-0.018, -0.014], [0.052, -0.014], [0.056, -0.002], [0.028, 0.014], [-0.018, 0.014]]
      : layout.era === 'modern'
        ? [[-0.016, -0.006], [0.026, -0.008], [0.028, 0.004], [0.016, 0.014], [-0.016, 0.014]]
        : [[-0.016, -0.004], [0.014, -0.006], [0.016, 0.006], [-0.016, 0.01]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: chinProfile, capEnds: true }));
    if (isTuner) {
      // Twin metallic splitter tie-rod support struts + corner aero dive-plane canards (Need for Speed / Juiced 2 style)
      for (const side of [1, -1] as const) {
        const rodX = side * Math.min(damW * 0.34, 0.32);
        const rod = rotateMeshEulerXYZ(buildVerticalLatheMesh([[0, 0.004], [0.068, 0.004], [0.072, 0.001]], 6), 0.35, 0, 0);
        accentPieces.push(translateMesh(rod, rodX, yBase - 0.006, frontZ + 0.024));
        const canardZ = frontZ - layout.noseCornerRadius * 0.45;
        const canardX = side * (halfWidthAt(layout, canardZ, layout.archFlare) + 0.008);
        const canardFrame = createSurfaceFrame([canardX, yBase + 0.052, canardZ], [0, 1, 0], [0, 0, 1]);
        intakePieces.push(
          buildExtrudedOutlineMesh({
            outline: [[-0.028, -0.06], [0.028, -0.03], [0.024, 0.05], [-0.028, 0.06]],
            frame: canardFrame,
            depth: 0.008,
            includeBack: true,
          }),
        );
      }
    }
  }

  if (bumperStyle === 'vintage-bar' && lod < 2) {
    // Classic offset tubular chrome bumper bars front & rear with mounting brackets
    const barProfile = ellipseOutline(0.018, 0.024, 8);
    const fBar = buildPathSweepMesh({
      frames: frontFrames.map((f) => ({
        point: [f.point[0] * 0.96, yBase + 0.095 * kFront, f.point[2] + f.outward[2] * 0.032],
        outward: f.outward,
        up: f.up,
      })),
      profile: barProfile,
      capEnds: true,
    });
    const rBar = buildPathSweepMesh({
      frames: rearFrames.map((f) => ({
        point: [f.point[0] * 0.96, yBaseRear + 0.095 * kRear, f.point[2] + f.outward[2] * 0.032],
        outward: f.outward,
        up: f.up,
      })),
      profile: barProfile,
      capEnds: true,
    });
    accentPieces.push(fBar, rBar);
  }

  // ---- Corner fog-lamp air-curtain housings + era-specific brightwork ----
  const podX = fascia.halfWidth - 0.14;
  if (hasLowerIntake && lod < 2 && podX > damW * 0.48 + 0.035) {
    for (const side of [1, -1] as const) {
      const podCenter: VectorTuple = [side * podX, lowerY + 0.01, frontZ - 0.005];
      const podNormal: VectorTuple = normalize([side * 0.14, 0, 0.99]);
      const podOutline: OutlinePoint[] =
        layout.era === 'modern'
          ? roundedRectOutline(0.148, 0.068, 0.018, cornerArc)
          : roundedRectOutline(0.145, 0.066, 0.018, cornerArc);
      const podFrame = createSurfaceFrame(podCenter, podNormal, [0, 1, 0]);
      if (carves) {
        const floor = -(podCenter[2] - layout.zNose - RECESS_FLOOR_OUT) / podNormal[2];
        frontCuts.push({ outline: podOutline, frame: podFrame, floor, height: RECESS_CUT_HEIGHT });
        const backFrame = createSurfaceFrame(toWorld(podFrame, 0, 0, floor - 0.002), podNormal, [0, 1, 0]);
        intakePieces.push(buildExtrudedOutlineMesh({ outline: podOutline, frame: backFrame, depth: 0.003 }));
      } else {
        intakePieces.push(buildExtrudedOutlineMesh({ outline: podOutline, frame: podFrame, depth: 0.005 }));
      }
      if (lod === 0) {
        intakePieces.push(
          buildHollowFrameSweep(podOutline, podCenter, podNormal, [[0, 0], [0.008, 0.002], [0.007, 0.01], [0, 0.009]]),
        );
      }
      const bladeFrame = createSurfaceFrame([side * podX, lowerY + 0.012, frontZ + 0.002], podNormal, [0, 1, 0]);
      if (layout.era === 'modern' || layout.era === 'two-thousands') {
        accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.11, 0.011, 0.004, 1), frame: bladeFrame, depth: 0.009 }));
      }
    }
  }

  // ---- Era-specific bumper detailing (80s overriders + chrome blade; 90s rub-strip; modern bright chin spear) ----
  if (isClassicEra(layout.era)) {
    const chromeStrip: readonly (readonly [number, number])[] = [[0.018, 0.132], [0.027, 0.134], [0.027, 0.152], [0.018, 0.154]];
    accentPieces.push(buildPathSweepMesh({ frames: frontFrames, profile: scaleStrip(chromeStrip, kFront), capEnds: true }));
    accentPieces.push(buildPathSweepMesh({ frames: rearFrames, profile: scaleStrip(chromeStrip, kRear), capEnds: true }));
    // 60s overriders and blade are chrome; the 80s rubber rub strip and plastic overriders are black.
    const trimPieces = layout.era === 'sixties' ? accentPieces : intakePieces;
    const rubStrip: readonly (readonly [number, number])[] = [[0.018, 0.072], [0.026, 0.074], [0.026, 0.118], [0.018, 0.12]];
    trimPieces.push(buildPathSweepMesh({ frames: frontFrames, profile: scaleStrip(rubStrip, kFront), capEnds: true }));
    trimPieces.push(buildPathSweepMesh({ frames: rearFrames, profile: scaleStrip(rubStrip, kRear), capEnds: true }));
    for (const side of [1, -1] as const) {
      const ovOutline: OutlinePoint[] = [[-0.018, -0.056], [0.024, -0.048], [0.022, 0.048], [-0.018, 0.058]];
      const fOv = createSurfaceFrame([side * 0.285 - 0.02, yBase + 0.095 * kFront, frontZ + 0.004], [1, 0, 0], [0, 1, 0]);
      trimPieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: fOv, depth: 0.04, includeBack: true }));
      const rOv = createSurfaceFrame([side * 0.285 - 0.02, yBaseRear + 0.095 * kRear, rearZ - 0.004], [-1, 0, 0], [0, 1, 0]);
      trimPieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: rOv, depth: 0.04, includeBack: true }));
    }
  } else if (layout.era === 'nineties') {
    const rubStrip: readonly (readonly [number, number])[] = [[0.012, 0.088], [0.02, 0.091], [0.02, 0.116], [0.012, 0.119]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: scaleStrip(rubStrip, kFront), capEnds: true }));
    intakePieces.push(buildPathSweepMesh({ frames: rearFrames, profile: scaleStrip(rubStrip, kRear), capEnds: true }));
  } else if (layout.era === 'modern') {
    const spearFrame = createSurfaceFrame([0, Math.max(yBase + 0.008, lowerY - damH * 0.52), frontZ + 0.004], [0, 0, 1], [0, 1, 0]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(damW * 0.96, 0.01, 0.004, 1), frame: spearFrame, depth: 0.009 }));
  }

  // ---- Rear sculpted aerodynamic diffuser valance + recessed exhaust cutout pockets + corner retroreflector strips ----
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  // Keep central diffuser valance strictly inside ±tailHalf * 0.42 so left & right exhaust cutout bays (±tailHalf * 0.55) flank it cleanly!
  const diffW = tailHalf * 0.84;
  const rearPlateY = rearPlateCenterY(layout);
  const diffCeiling = rearPlateY === null ? Infinity : rearPlateY - PLATE_HEIGHT / 2 - FASCIA_GAP - 0.014;
  const diffWanted = (bumperStyle === 'tuner-splitter' ? TUNER_DIFFUSER_HEIGHT : ERA_DIFFUSER_HEIGHT[layout.era]) * Math.min(1.4, kRear);
  const diffBottom = yBaseRear + 0.042 * Math.min(1.4, kRear) - diffWanted / 2;
  // The diffuser (and its bright bar) stays under a bumper-mounted plate.
  const diffH = Math.max(0.03, Math.min(diffWanted, diffCeiling - diffBottom));
  const diffY = diffBottom + diffH / 2;
  const diffOutline: OutlinePoint[] = roundedRectOutline(diffW, diffH, Math.min(0.016, diffH * 0.26), cornerArc);
  const rearFrame = createSurfaceFrame([0, diffY, rearZ + 0.005], [0, 0, -1], [0, 1, 0]);
  intakePieces.push(buildExtrudedOutlineMesh({ outline: diffOutline, frame: rearFrame, depth: 0.008 }));
  if (lod < 2) {
    intakePieces.push(
      buildHollowFrameSweep(diffOutline, [0, diffY, rearZ + 0.004], [0, 0, -1], [[0, 0], [0.008, 0.002], [0.008, 0.012], [0, 0.01]]),
    );
  }

  // Recessed dark exhaust cutout bays with 3D chamfered arch surrounds & heat-shield trim lips at left/right (±tailHalf * 0.55)
  const exhaustCutW = 0.215;
  const exhaustCutH = 0.078;
  const exhaustCutY = layout.yFloor + 0.052 + underbodyRiseAt(layout, layout.zTail + 0.02);
  const exhaustCutOutline: OutlinePoint[] = [
    [-exhaustCutW * 0.5, -exhaustCutH * 0.46],
    [exhaustCutW * 0.5, -exhaustCutH * 0.46],
    [exhaustCutW * 0.46, exhaustCutH * 0.18],
    [exhaustCutW * 0.34, exhaustCutH * 0.48],
    [-exhaustCutW * 0.34, exhaustCutH * 0.48],
    [-exhaustCutW * 0.46, exhaustCutH * 0.18],
  ];
  const cutXOf: Readonly<Record<ExhaustSlot, number>> = { left: tailHalf * SIDE_EXHAUST_FRACTION, center: 0, right: -tailHalf * SIDE_EXHAUST_FRACTION };
  for (const slot of exhaustSlots) {
    const cutX = cutXOf[slot];
    const pocketFrame = createSurfaceFrame([cutX, exhaustCutY, layout.zTail - 0.003], [0, 0, -1], [0, 1, 0]);
    if (carves) {
      // The recess floor stays just proud of the body line; a dark lining covers it.
      const floor = RECESS_FLOOR_OUT - 0.003;
      rearCuts.push({ outline: exhaustCutOutline, frame: pocketFrame, floor, height: RECESS_CUT_HEIGHT });
      const liningFrame = createSurfaceFrame(toWorld(pocketFrame, 0, 0, floor - 0.002), [0, 0, -1], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: exhaustCutOutline, frame: liningFrame, depth: 0.003 }));
    } else intakePieces.push(
      buildExtrudedOutlineMesh({
        outline: exhaustCutOutline,
        frame: pocketFrame,
        depth: BUMPER_PROUD + 0.014,
        backOffset: -0.008,
        includeBack: true,
      }),
    );
    if (lod === 0) {
      // 3D chamfered cutout surround bezel + metallic upper heat-shield arch
      intakePieces.push(
        buildHollowFrameSweep(
          exhaustCutOutline,
          [cutX, exhaustCutY, rearZ + 0.002],
          [0, 0, -1],
          [[-0.006, -0.004], [0.009, 0.001], [0.009, 0.012], [0, 0.015], [-0.006, 0.01]],
        ),
      );
      const shieldFrame = createSurfaceFrame([cutX, exhaustCutY + exhaustCutH * 0.48, rearZ - 0.001], [0, 0, -1], [0, 1, 0]);
      accentPieces.push(
        buildExtrudedOutlineMesh({
          outline: roundedRectOutline(exhaustCutW * 0.72, 0.008, 0.003, 1),
          frame: shieldFrame,
          depth: 0.01,
        }),
      );
    }
  }

  // Sculpted tapered aerodynamic diffuser fins (placed flanking the central exhaust zone)
  const finFracs = lod === 2 ? [-0.28, 0.28] : [-0.36, -0.2, 0.2, 0.36];
  const finDepth = bumperStyle === 'tuner-splitter' ? 0.022 : 0.012;
  const finOutline: OutlinePoint[] = [[-0.01, -diffH * 0.48], [finDepth, -diffH * 0.42], [finDepth * 0.65, diffH * 0.42], [-0.01, diffH * 0.46]];
  for (const frac of finFracs) {
    const fx = diffW * frac;
    const finFrame = createSurfaceFrame([fx - 0.005, diffY - 0.002, rearZ - 0.002], [1, 0, 0], [0, 1, 0]);
    intakePieces.push(buildExtrudedOutlineMesh({ outline: finOutline, frame: finFrame, depth: 0.01, includeBack: true }));
  }
  if (layout.era === 'modern' || layout.era === 'two-thousands' || bumperStyle === 'tuner-splitter') {
    const rearBarFrame = createSurfaceFrame([0, diffY + diffH * 0.5 + 0.004, rearZ - 0.002], [0, 0, -1], [0, 1, 0]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(diffW * 0.96, 0.011, 0.004, 1), frame: rearBarFrame, depth: 0.008 }));
  }

  // Rear bumper recessed red retroreflector strips at outer corners
  const refX = Math.max(tailHalf * 0.52, tailHalf - 0.17);
  for (const side of [1, -1] as const) {
    const refFrame = createSurfaceFrame([side * refX, yBaseRear + 0.118 * kRear, rearZ - 0.001], normalize([side * 0.1, 0, -0.995]), [0, 1, 0]);
    reflectorPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.115, 0.02, 0.007, 2), frame: refFrame, depth: 0.006 }));
  }

  return {
    shells: mergeMeshes([
      frontCuts.length > 0 ? carveMesh(front, frontCuts) : front,
      rearCuts.length > 0 ? carveMesh(rear, rearCuts) : rear,
    ]),
    intakes: mergeMeshes(intakePieces),
    accents: accentPieces.length > 0 ? mergeMeshes(accentPieces) : null,
    reflectors: reflectorPieces.length > 0 ? mergeMeshes(reflectorPieces) : null,
  };
}

