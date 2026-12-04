// Family-owned details of ground.car: sculpted multi-profile wrap-around bumpers with recessed intakes/diffusers,
// 3D hollow-framed grilles with angled louvers & layered emblem, era-aware side moldings (frisos), plates,
// aerodynamic mirrors with turn repeaters, contoured door handles, cladding, liners, wipers, antenna and roof extras.
import { mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../model/families/ground/car';
import { buildLatheMesh, buildVerticalLatheMesh } from '../../shared/lathe';
import { buildStationLoftMesh, type LoftStation, type ProfilePoint } from '../../shared/loft';
import {
  buildBoxMesh,
  buildExtrudedOutlineMesh,
  createSurfaceFrame,
  ellipseOutline,
  normalize,
  roundedRectOutline,
  type OutlinePoint,
} from '../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../shared/sweep';
import { cabinSection, cabinTopAt, greenhouseSideX, halfWidthAt, lowerTopAt, ROOF_CROWN, roofFilletRadii } from './sections';

export const BUMPER_HEIGHT = 0.18;
export const BUMPER_BOTTOM_OFFSET = 0.055;
/** How far the bumper face stands proud of the body (meters). */
export const BUMPER_PROUD = 0.018;

export interface FasciaLayout {
  readonly halfWidth: number;
  readonly lampCenterY: number;
  readonly lampMaxWidth: number;
  readonly lampMaxHeight: number;
  readonly lampCenterX: number;
  readonly grilleHalfWidth: number;
}

export function computeFascia(layout: CarLayout): FasciaLayout {
  const halfWidth = halfWidthAt(layout, layout.zNose, 0);
  const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT;
  const fasciaTop = lowerTopAt(layout, layout.zNose);
  const lampMaxHeight = Math.max(0.075, Math.min(0.155, fasciaTop - bumperTop - 0.014));
  const lampMaxWidth = Math.min(0.4, halfWidth * 0.48);
  return {
    halfWidth,
    lampCenterY: fasciaTop - lampMaxHeight * 0.52 - 0.01,
    lampMaxWidth,
    lampMaxHeight,
    lampCenterX: halfWidth - lampMaxWidth * 0.52 - 0.01,
    grilleHalfWidth: Math.max(0.11, halfWidth - lampMaxWidth - 0.024),
  };
}

/** Era-tuned sculpted bumper cross-sections (outward distance vs vertical height above bumper base). */
function bumperProfile(layout: CarLayout, end: 1 | -1): readonly (readonly [number, number])[] {
  const h = BUMPER_HEIGHT;
  if (layout.era === 'eighties') {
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

/** Bumper path following the exact tapered plan outline (front: +1, rear: −1), from side wrap to side wrap. */
function bumperFrames(layout: CarLayout, end: 1 | -1, cornerSteps: number): SweepFrame[] {
  const radius = end === 1 ? layout.noseCornerRadius : layout.tailCornerRadius;
  const zEnd = end === 1 ? layout.zNose : layout.zTail;
  const arch = end === 1 ? layout.zFrontAxle + layout.archRadius + 0.025 : layout.zRearAxle - layout.archRadius - 0.025;
  const center = zEnd - end * radius;
  const wrapStart =
    end === 1
      ? Math.min(Math.max(zEnd - radius - 0.16, arch), center - 0.015)
      : Math.max(Math.min(zEnd + radius + 0.16, arch), center + 0.015);
  const y = layout.yFloor + BUMPER_BOTTOM_OFFSET;
  const frames: SweepFrame[] = [];
  const add = (x: number, z: number, ox: number, oz: number): void => {
    frames.push({ point: [x, y, z], outward: [ox, 0, oz], up: [0, 1, 0] });
  };
  const sideW = halfWidthAt(layout, wrapStart, 0) - 0.008;
  add(sideW, wrapStart, 1, 0);
  const steps = Math.max(4, cornerSteps);
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const phi = t * (Math.PI / 2);
    const z = center + end * radius * Math.sin(phi);
    const x = halfWidthAt(layout, z, 0) - 0.004 * (1 - t);
    add(x, z, Math.cos(phi), end * Math.sin(phi));
  }
  add(0, zEnd, 0, end);
  for (let k = steps; k >= 0; k -= 1) {
    const t = k / steps;
    const phi = t * (Math.PI / 2);
    const z = center + end * radius * Math.sin(phi);
    const x = halfWidthAt(layout, z, 0) - 0.004 * (1 - t);
    add(-x, z, -Math.cos(phi), end * Math.sin(phi));
  }
  add(-sideW, wrapStart, -1, 0);
  return frames;
}

/** Builds a hollow 3D chamfered surround ring by sweeping a profile around a closed 2D outline on a surface frame. */
function buildHollowFrameSweep(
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

export interface BumperMeshes {
  readonly shells: MeshData;
  readonly intakes: MeshData;
  readonly accents: MeshData | null;
  readonly reflectors: MeshData | null;
}

export function buildBumpers(layout: CarLayout, cornerSteps: number, lod: 0 | 1 | 2 = 0): BumperMeshes {
  const frontFrames = bumperFrames(layout, 1, cornerSteps);
  const rearFrames = bumperFrames(layout, -1, cornerSteps);
  const front = buildPathSweepMesh({ frames: frontFrames, profile: bumperProfile(layout, 1), capEnds: true });
  const rear = buildPathSweepMesh({ frames: rearFrames, profile: bumperProfile(layout, -1), capEnds: true });
  const fascia = computeFascia(layout);
  const intakePieces: MeshData[] = [];
  const accentPieces: MeshData[] = [];
  const reflectorPieces: MeshData[] = [];
  const cornerArc = lod === 0 ? 2 : 1;

  const yBase = layout.yFloor + BUMPER_BOTTOM_OFFSET;
  const frontZ = layout.zNose + (layout.era === 'eighties' ? 0.023 : BUMPER_PROUD);
  const rearZ = layout.zTail - (layout.era === 'eighties' ? 0.021 : BUMPER_PROUD - 0.002);

  // ---- Front lower air dam with hollow recessed surround + beveled horizontal louver slats + sculpted chin lip ----
  const lowerY = yBase + 0.056;
  const damW = Math.min(fascia.halfWidth * (layout.era === 'modern' ? 1.48 : 1.32), fascia.grilleHalfWidth * 2.65);
  const damH = layout.era === 'modern' ? 0.078 : 0.064;
  const damOutline: OutlinePoint[] =
    layout.era === 'eighties'
      ? roundedRectOutline(damW, damH * 0.78, 0.012, cornerArc)
      : roundedRectOutline(damW, damH, Math.min(0.02, damH * 0.28), cornerArc);
  const damFrame = createSurfaceFrame([0, lowerY, frontZ - 0.006], [0, 0, 1], [0, 1, 0]);
  // Dark recessed backing + chamfered surround frame
  intakePieces.push(buildExtrudedOutlineMesh({ outline: damOutline, frame: damFrame, depth: 0.004 }));
  if (lod < 2) {
    intakePieces.push(
      buildHollowFrameSweep(
        damOutline,
        [0, lowerY, frontZ - 0.004],
        [0, 0, 1],
        [[0, 0], [0.009, 0.002], [0.009, 0.011], [0.002, 0.014], [0, 0.011]],
      ),
    );
  }
  // Sculpted angled horizontal intake slats inside the lower air dam
  const slatCount = lod === 2 ? 1 : layout.era === 'eighties' ? 2 : 3;
  const slatProfile: OutlinePoint[] = [[-0.007, -0.003], [0.008, -0.001], [0.007, 0.004], [-0.008, 0.002]];
  for (let i = 0; i < slatCount; i += 1) {
    const t = ((i + 1) / (slatCount + 1) - 0.5) * 0.78;
    const sw = damW * (0.86 - Math.abs(t) * 0.1);
    const sf = createSurfaceFrame([-sw / 2, lowerY + t * damH, frontZ + 0.002], [1, 0, 0], [0, 1, 0]);
    intakePieces.push(buildExtrudedOutlineMesh({ outline: slatProfile, frame: sf, depth: sw, includeBack: true }));
  }

  // Contoured front lower chin spoiler / aero splitter sweeping across the nose
  if (lod < 2) {
    const chinProfile: readonly (readonly [number, number])[] =
      layout.era === 'modern'
        ? [[-0.016, -0.006], [0.026, -0.008], [0.028, 0.004], [0.016, 0.014], [-0.016, 0.014]]
        : [[-0.016, -0.004], [0.014, -0.006], [0.016, 0.006], [-0.016, 0.01]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: chinProfile, capEnds: true }));
  }

  // ---- Corner fog-lamp air-curtain housings + era-specific brightwork ----
  const podX = fascia.halfWidth - 0.14;
  if (lod < 2 && podX > damW * 0.48 + 0.035) {
    for (const side of [1, -1] as const) {
      const podCenter: VectorTuple = [side * podX, lowerY + 0.01, frontZ - 0.005];
      const podNormal: VectorTuple = normalize([side * 0.14, 0, 0.99]);
      const podOutline: OutlinePoint[] =
        layout.era === 'modern'
          ? roundedRectOutline(0.148, 0.068, 0.018, cornerArc)
          : roundedRectOutline(0.145, 0.066, 0.018, cornerArc);
      const podFrame = createSurfaceFrame(podCenter, podNormal, [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: podOutline, frame: podFrame, depth: 0.005 }));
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
  if (layout.era === 'eighties') {
    // Classic bright chrome impact trim molding sweeping both front and rear bumpers + vertical black rubber overriders
    const chromeStrip: readonly (readonly [number, number])[] = [[0.018, 0.132], [0.027, 0.134], [0.027, 0.152], [0.018, 0.154]];
    accentPieces.push(buildPathSweepMesh({ frames: frontFrames, profile: chromeStrip, capEnds: true }));
    accentPieces.push(buildPathSweepMesh({ frames: rearFrames, profile: chromeStrip, capEnds: true }));
    const rubStrip: readonly (readonly [number, number])[] = [[0.018, 0.072], [0.026, 0.074], [0.026, 0.118], [0.018, 0.12]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: rubStrip, capEnds: true }));
    intakePieces.push(buildPathSweepMesh({ frames: rearFrames, profile: rubStrip, capEnds: true }));
    // Twin vertical rubber bumper overriders flanking front & rear license plates
    for (const side of [1, -1] as const) {
      const ovOutline: OutlinePoint[] = [[-0.018, -0.056], [0.024, -0.048], [0.022, 0.048], [-0.018, 0.058]];
      const fOv = createSurfaceFrame([side * 0.285 - 0.02, yBase + 0.095, frontZ + 0.004], [1, 0, 0], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: fOv, depth: 0.04, includeBack: true }));
      const rOv = createSurfaceFrame([side * 0.285 - 0.02, yBase + 0.095, rearZ - 0.004], [-1, 0, 0], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: rOv, depth: 0.04, includeBack: true }));
    }
  } else if (layout.era === 'nineties') {
    // Integrated recessed black rubber bumper rub-strip along the bumper midline
    const rubStrip: readonly (readonly [number, number])[] = [[0.012, 0.088], [0.02, 0.091], [0.02, 0.116], [0.012, 0.119]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: rubStrip, capEnds: true }));
    intakePieces.push(buildPathSweepMesh({ frames: rearFrames, profile: rubStrip, capEnds: true }));
  } else if (layout.era === 'modern') {
    // Crisp satin-chrome lower intake lip spear + rear diffuser upper accent bar
    const spearFrame = createSurfaceFrame([0, lowerY - damH * 0.52, frontZ + 0.004], [0, 0, 1], [0, 1, 0]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(damW * 0.96, 0.01, 0.004, 1), frame: spearFrame, depth: 0.009 }));
  }

  // ---- Rear sculpted aerodynamic diffuser valance + tapered fins + corner retroreflector strips ----
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const diffW = tailHalf * (layout.era === 'modern' ? 1.54 : 1.4);
  const diffH = layout.era === 'modern' ? 0.076 : 0.062;
  const diffY = yBase + 0.044;
  const diffOutline: OutlinePoint[] = roundedRectOutline(diffW, diffH, Math.min(0.018, diffH * 0.28), cornerArc);
  const rearFrame = createSurfaceFrame([0, diffY, rearZ + 0.005], [0, 0, -1], [0, 1, 0]);
  intakePieces.push(buildExtrudedOutlineMesh({ outline: diffOutline, frame: rearFrame, depth: 0.006 }));
  if (lod < 2) {
    intakePieces.push(
      buildHollowFrameSweep(diffOutline, [0, diffY, rearZ + 0.004], [0, 0, -1], [[0, 0], [0.008, 0.002], [0.008, 0.011], [0, 0.009]]),
    );
  }
  // Sculpted tapered aerodynamic diffuser fins
  const finCount = lod === 2 ? 2 : layout.era === 'modern' ? 6 : 4;
  const finOutline: OutlinePoint[] = [[-0.008, -diffH * 0.46], [0.016, -diffH * 0.42], [0.008, diffH * 0.42], [-0.008, diffH * 0.46]];
  for (let i = 0; i < finCount; i += 1) {
    const frac = ((i + 0.5) / finCount - 0.5) * 0.74;
    const fx = diffW * frac;
    const finFrame = createSurfaceFrame([fx - 0.005, diffY - 0.002, rearZ - 0.002], [1, 0, 0], [0, 1, 0]);
    intakePieces.push(buildExtrudedOutlineMesh({ outline: finOutline, frame: finFrame, depth: 0.01, includeBack: true }));
  }
  if (layout.era === 'modern' || layout.era === 'two-thousands') {
    const rearBarFrame = createSurfaceFrame([0, diffY + diffH * 0.54, rearZ - 0.002], [0, 0, -1], [0, 1, 0]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(diffW * 0.94, 0.011, 0.004, 1), frame: rearBarFrame, depth: 0.008 }));
  }

  // Rear bumper recessed red retroreflector strips at outer corners
  const refX = Math.max(diffW * 0.38, tailHalf - 0.17);
  for (const side of [1, -1] as const) {
    const refFrame = createSurfaceFrame([side * refX, yBase + 0.118, rearZ - 0.001], normalize([side * 0.1, 0, -0.995]), [0, 1, 0]);
    reflectorPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.115, 0.02, 0.007, 2), frame: refFrame, depth: 0.006 }));
  }

  return {
    shells: mergeMeshes([front, rear]),
    intakes: mergeMeshes(intakePieces),
    accents: accentPieces.length > 0 ? mergeMeshes(accentPieces) : null,
    reflectors: reflectorPieces.length > 0 ? mergeMeshes(reflectorPieces) : null,
  };
}

export interface GrilleMeshes {
  readonly frame: MeshData;
  readonly insert: MeshData;
  readonly bar: MeshData | null;
  readonly emblem: MeshData;
}

/** Era-tuned grille silhouette: classic rectangular (80s), rounded oval/trapezoid (90s), hexagonal shield (00s/modern). */
function grilleOutline(layout: CarLayout, width: number, height: number, inset = 0): OutlinePoint[] {
  const hw = Math.max(0.03, width / 2 - inset);
  const hh = Math.max(0.02, height / 2 - inset);
  if (layout.era === 'eighties') {
    return roundedRectOutline(hw * 2, hh * 2, Math.min(0.01, hh * 0.18), 1);
  }
  if (layout.era === 'nineties') {
    return roundedRectOutline(hw * 2, hh * 1.92, Math.min(0.024, hh * 0.42), 2);
  }
  // 2000s / modern sculpted 6-point hexagonal cascading grille
  const topW = hw;
  const botW = hw * (layout.era === 'modern' ? 0.82 : 0.88);
  const midY = hh * (layout.era === 'modern' ? 0.22 : 0.12);
  return [
    [-botW, -hh],
    [botW, -hh],
    [topW, midY],
    [topW * 0.93, hh],
    [-topW * 0.93, hh],
    [-topW, midY],
  ];
}

export function buildGrille(layout: CarLayout, fascia: FasciaLayout, style: string, lod: 0 | 1 | 2 = 0): GrilleMeshes {
  const widthScale = layout.era === 'modern' ? 2.12 : layout.era === 'eighties' ? 2.02 : 2.04;
  const width = fascia.grilleHalfWidth * widthScale;
  const height = Math.max(0.08, fascia.lampMaxHeight * (layout.era === 'modern' ? 1.02 : 0.92));
  const cy = fascia.lampCenterY - (layout.era === 'modern' ? 0.008 : 0);
  const center: VectorTuple = [0, cy, layout.zNose];
  const frame = createSurfaceFrame(center, [0, 0, 1], [0, 1, 0]);
  const inner = grilleOutline(layout, width, height, 0.012);

  // Genuine hollow 3D chamfered surround frame (creates visible recessed cavity depth!)
  const surroundProfile: readonly (readonly [number, number])[] =
    layout.era === 'modern'
      ? [[-0.006, 0], [0.016, 0.003], [0.018, 0.016], [0.01, 0.024], [-0.004, 0.022], [-0.008, 0.008]]
      : [[-0.005, 0], [0.013, 0.002], [0.014, 0.014], [0.008, 0.02], [-0.005, 0.018]];
  const frameMesh =
    lod < 2
      ? buildHollowFrameSweep(inner, center, [0, 0, 1], surroundProfile)
      : buildExtrudedOutlineMesh({ outline: grilleOutline(layout, width, height, 0), frame, depth: 0.014 });

  // Recessed backing plane (deep inside the hollow frame, or flush sculpted shield for EV 'closed')
  const insert = buildExtrudedOutlineMesh({
    outline: inner,
    frame,
    depth: style === 'closed' ? 0.016 : 0.005,
    backOffset: style === 'closed' ? 0.004 : 0.002,
  });

  // Layered automotive emblem medallion (outer beveled ring + crisp center bar)
  const badgeR = Math.min(0.036, height * 0.34);
  const emblemCenter: VectorTuple = [0, cy + height * 0.04, layout.zNose + 0.021];
  const emblemBarFrame = createSurfaceFrame([0, cy + height * 0.04, layout.zNose + 0.022], [0, 0, 1], [0, 1, 0]);
  const emblemCore = buildExtrudedOutlineMesh({ outline: roundedRectOutline(badgeR * 1.55, badgeR * 0.36, 0.003, 1), frame: emblemBarFrame, depth: 0.006 });
  const emblem =
    lod === 0
      ? mergeMeshes([
          buildHollowFrameSweep(
            ellipseOutline(badgeR * 1.9, badgeR * 1.7, 12),
            emblemCenter,
            [0, 0, 1],
            [[-0.003, 0], [0.005, 0.001], [0.005, 0.007], [0, 0.009], [-0.004, 0.007]],
          ),
          emblemCore,
        ])
      : mergeMeshes([
          buildExtrudedOutlineMesh({ outline: ellipseOutline(badgeR * 1.9, badgeR * 1.7, 8), frame: createSurfaceFrame(emblemCenter, [0, 0, 1], [0, 1, 0]), depth: 0.006 }),
          emblemCore,
        ]);

  // Style-specific 3D louver slats, wing bars, or EV fascia groove
  const barPieces: MeshData[] = [];
  if (style === 'slot') {
    // 4 sculpted angled 3D radiator louver slats with beveled aerodynamic leading edges + vertical support ribs
    const slatCount = layout.era === 'eighties' ? 5 : 4;
    const slatSection: OutlinePoint[] = [[-0.009, -0.0035], [0.011, -0.0015], [0.01, 0.0035], [-0.009, 0.0025]];
    for (let i = 0; i < slatCount; i += 1) {
      const t = ((i + 1) / (slatCount + 1) - 0.5) * 0.78;
      const slatW = width * (0.9 - Math.abs(t) * 0.14);
      const sf = createSurfaceFrame([-slatW / 2, cy + t * height, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
      barPieces.push(buildExtrudedOutlineMesh({ outline: slatSection, frame: sf, depth: slatW, includeBack: true }));
    }
    // Subtle vertical structural ribs behind the louvers
    for (const frac of [-0.28, 0.28]) {
      barPieces.push(buildBoxMesh([width * frac, cy, layout.zNose + 0.01], [0.008, height * 0.86, 0.012]));
    }
  } else if (style === 'bar') {
    // Twin sculpted chrome wing bars tapering slightly at outer tips + upper hood-edge accent spear
    const wingW = width + fascia.lampMaxWidth * 0.45;
    const wingProfile: OutlinePoint[] = [[-0.006, -0.009], [0.012, -0.006], [0.014, 0.005], [-0.006, 0.009]];
    const wf = createSurfaceFrame([-wingW / 2, cy + height * 0.04, layout.zNose + 0.016], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: wingProfile, frame: wf, depth: wingW, includeBack: true }));
    const lowerWingW = width * 0.86;
    const lwf = createSurfaceFrame([-lowerWingW / 2, cy - height * 0.24, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: [[-0.004, -0.004], [0.009, -0.002], [0.009, 0.003], [-0.004, 0.004]], frame: lwf, depth: lowerWingW, includeBack: true }));
  } else if (style === 'mesh') {
    // Sleek twin chrome/satin "wing" spears extending from the central emblem across the honeycomb
    const wingSpan = width * 0.44;
    for (const side of [1, -1] as const) {
      const wf = createSurfaceFrame([side * (badgeR + wingSpan * 0.48), cy + height * 0.04, layout.zNose + 0.014], [0, 0, 1], [0, 1, 0]);
      const wingOutline: OutlinePoint[] =
        side > 0
          ? [[-wingSpan * 0.48, -0.006], [wingSpan * 0.48, -0.003], [wingSpan * 0.48, 0.004], [-wingSpan * 0.48, 0.007]]
          : [[-wingSpan * 0.48, -0.003], [wingSpan * 0.48, -0.006], [wingSpan * 0.48, 0.007], [-wingSpan * 0.48, 0.004]];
      barPieces.push(buildExtrudedOutlineMesh({ outline: wingOutline, frame: wf, depth: 0.009 }));
    }
  } else if (style === 'closed') {
    // EV sculpted aero nose: subtle upper bright accent bar + recessed geometric lower crease trim
    const barF = createSurfaceFrame([0, cy + height * 0.36, layout.zNose + 0.018], [0, 0, 1], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.92, 0.01, 0.004, 1), frame: barF, depth: 0.006 }));
  }

  return {
    frame: frameMesh,
    insert,
    bar: barPieces.length > 0 ? mergeMeshes(barPieces) : null,
    emblem,
  };
}

/**
 * Era-driven side door moldings (frisos laterais) mounted directly on each door so they swing open cleanly with the door!
 */
export function buildDoorMolding(
  layout: CarLayout,
  door: DoorSpan,
  flare: number,
): { readonly trim: MeshData; readonly bright: MeshData | null } {
  const z0 = door.zRear + 0.025;
  const z1 = door.zFront - 0.025;
  const steps = 4;
  const yMolding =
    layout.era === 'eighties'
      ? layout.yFloor + 0.255
      : layout.era === 'nineties'
        ? layout.yFloor + 0.235
        : layout.era === 'two-thousands'
          ? layout.yFloor + 0.21
          : layout.yFloor + 0.175;

  const frames: SweepFrame[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const z = z0 + (z1 - z0) * t;
    const xSurface = halfWidthAt(layout, z, flare) - 0.007;
    frames.push({ point: [door.side * xSurface, yMolding, z], outward: [door.side, 0, 0], up: [0, 1, 0] });
  }

  if (layout.era === 'eighties') {
    // Bold classic black rub-strip with recessed chrome inlay strip
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.022], [0.013, -0.019], [0.014, 0.019], [-0.004, 0.022]],
      capEnds: true,
    });
    const bright = buildPathSweepMesh({
      frames,
      profile: [[0.01, -0.005], [0.016, -0.004], [0.016, 0.004], [0.01, 0.005]],
      capEnds: true,
    });
    return { trim, bright };
  }
  if (layout.era === 'modern') {
    // Sculpted lower rocker aero accent blade + crisp bright chrome spear along top edge
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.016], [0.011, -0.012], [0.014, 0.006], [0.004, 0.014], [-0.004, 0.014]],
      capEnds: true,
    });
    const bright = buildPathSweepMesh({
      frames,
      profile: [[0.006, 0.006], [0.015, 0.008], [0.014, 0.014], [0.004, 0.014]],
      capEnds: true,
    });
    return { trim, bright };
  }
  // 90s / 2000s contoured beveled body-side molding (with subtle bright highlight on 2000s)
  const trim = buildPathSweepMesh({
    frames,
    profile: [[-0.004, -0.015], [0.009, -0.011], [0.011, 0.002], [0.008, 0.012], [-0.004, 0.015]],
    capEnds: true,
  });
  const bright =
    layout.era === 'two-thousands'
      ? buildPathSweepMesh({
          frames,
          profile: [[0.007, 0.004], [0.012, 0.006], [0.011, 0.011], [0.005, 0.011]],
          capEnds: true,
        })
      : null;
  return { trim, bright };
}

export interface PlateMeshes {
  readonly front: { plate: MeshData; band: MeshData };
  readonly rear: { plate: MeshData; band: MeshData };
}

/** Mercosul plates (400 × 130 mm) with subtle dark outer backing rim. */
export function buildPlates(layout: CarLayout, rearCenter: VectorTuple): PlateMeshes {
  const plateWidth = 0.4;
  const plateHeight = 0.13;
  const outline = roundedRectOutline(plateWidth, plateHeight, 0.008, 2);
  const band = roundedRectOutline(plateWidth, 0.028, 0, 0).map(([u, v]): OutlinePoint => [u, v + plateHeight / 2 - 0.014]);
  const frontZ = layout.zNose + (layout.era === 'eighties' ? 0.025 : BUMPER_PROUD) - 0.001;
  const build = (center: VectorTuple, normal: VectorTuple): { plate: MeshData; band: MeshData } => {
    const frame = createSurfaceFrame(center, normal, [0, 1, 0]);
    return {
      plate: buildExtrudedOutlineMesh({ outline, frame, depth: 0.005 }),
      band: buildExtrudedOutlineMesh({ outline: band, frame, depth: 0.0015, backOffset: 0.005 }),
    };
  };
  return {
    front: build([0, layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.15, frontZ], [0, 0, 1]),
    rear: build(rearCenter, [0, 0, -1]),
  };
}

/** Sculpted wing mirror with tapered housing, subtle LED turn-signal repeater strip, and swept stalk. */
export function buildMirror(
  layout: CarLayout,
  tumblehome: number,
  door: DoorSpan,
  style: string,
  lod: 0 | 1 | 2 = 0,
): { housing: MeshData; glass: MeshData; stalk: MeshData; repeater: MeshData | null } {
  const side = door.side;
  const baseX = greenhouseSideX(layout, tumblehome, layout.yBelt);
  const y = layout.yBelt + 0.068;
  const z = door.zFront - 0.075;
  const classic = style === 'classic';
  const width = classic ? 0.135 : 0.168;
  const height = classic ? 0.088 : 0.094;
  const depth = classic ? 0.056 : 0.088;
  const reach = classic ? 0.092 : 0.052;
  const centerX = side * (baseX + reach + width * 0.45);
  const cornerSegs = lod === 2 ? 0 : 2;

  const capOutline: OutlinePoint[] = classic || lod === 2
    ? roundedRectOutline(depth, height, 0.014, cornerSegs)
    : [
        [-depth * 0.46, -height * 0.3],
        [depth * 0.44, -height * 0.38],
        [depth * 0.5, height * 0.4],
        [depth * 0.08, height * 0.52],
        [-depth * 0.44, height * 0.32],
        [-depth * 0.58, 0.02],
      ];
  const capFrame = createSurfaceFrame([centerX - width / 2, y + (classic ? 0 : 0.008), z], [1, 0, 0], [0, 1, 0]);
  const capMain = buildExtrudedOutlineMesh({ outline: capOutline, frame: capFrame, depth: width, includeBack: true });
  const housing =
    lod === 2
      ? capMain
      : (() => {
          const tipX = centerX + side * (width * 0.5);
          const tipFrame = createSurfaceFrame([tipX - (side === 1 ? 0 : 0.02), y + (classic ? 0 : 0.005), z - 0.008], [1, 0, 0], [0, 1, 0]);
          const tipOutline = capOutline.map(([u, v]): OutlinePoint => [u * 0.68, v * 0.72]);
          const tip = buildExtrudedOutlineMesh({ outline: tipOutline, frame: tipFrame, depth: 0.02, includeBack: true });
          return mergeMeshes([capMain, tip]);
        })();

  // Inset reflective mirror glass facing rearward inside housing rim
  const glassFrame = createSurfaceFrame([centerX, y + 0.004, z - depth * 0.46], [0, 0, -1], [0, 1, 0]);
  const glass = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.86, height * 0.76, 0.014, cornerSegs), frame: glassFrame, depth: 0.003 });

  // Sculpted sail-mount base triangle + tapered diagonal swept arm + dark lower skirt
  const sailOutline: OutlinePoint[] = [[-0.048, -0.032], [0.052, -0.028], [0.038, 0.04], [-0.032, 0.022]];
  const sailFrame = createSurfaceFrame([side * (baseX + 0.002), y - 0.036, z + 0.032], [side, 0, 0], [0, 1, 0]);
  const sailBase = buildExtrudedOutlineMesh({ outline: sailOutline, frame: sailFrame, depth: 0.02 });
  const armFrames: SweepFrame[] = [
    { point: [side * (baseX + 0.016), y - 0.044, z + 0.024], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [side * (baseX + reach * 0.72), y - height * 0.34, z + 0.008], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [centerX, y - height * 0.36, z], outward: [0, 0, 1], up: [0, 1, 0] },
  ];
  const arm = buildPathSweepMesh({ frames: armFrames, profile: roundedRectOutline(0.042, 0.022, 0.008, lod === 2 ? 0 : 1), capEnds: true });
  const stalk =
    lod === 2
      ? mergeMeshes([sailBase, arm])
      : (() => {
          const lowerSkirtFrame = createSurfaceFrame([centerX - width * 0.44, y - height * 0.35, z - 0.002], [1, 0, 0], [0, 1, 0]);
          const lowerSkirt = buildExtrudedOutlineMesh({ outline: roundedRectOutline(depth * 0.78, 0.02, 0.007, 1), frame: lowerSkirtFrame, depth: width * 0.88, includeBack: true });
          return mergeMeshes([sailBase, arm, lowerSkirt]);
        })();

  // Integrated forward-facing LED turn-signal repeater strip on modern / 2000s aero mirrors
  let repeater: MeshData | null = null;
  if (!classic && (layout.era === 'modern' || layout.era === 'two-thousands')) {
    const repFrame = createSurfaceFrame([centerX + side * 0.012, y - 0.002, z + depth * 0.49], [0, 0, 1], [0, 1, 0]);
    repeater = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.62, 0.011, 0.004, 1), frame: repFrame, depth: 0.005 });
  }
  return { housing, glass, stalk, repeater };
}

/** Sculpted ergonomic pull-grip or flush door handle with contoured recessed pocket. */
export function buildDoorHandle(layout: CarLayout, door: DoorSpan, style: string, lod: 0 | 1 | 2 = 0): { handle: MeshData; recess: MeshData } {
  const z = door.zRear + 0.16;
  const y = layout.yBelt - 0.095;
  const surfaceX = halfWidthAt(layout, z, 0) - 0.006;
  const x = door.side * (surfaceX + 0.002);
  const frame = createSurfaceFrame([x, y, z], [door.side, 0, 0], [0, 1, 0]);
  const recess = buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.16, 0.046, 0.021, lod === 2 ? 0 : 2), frame, depth: 0.0025 });
  if (style === 'flush' || lod === 2) {
    const bar = buildExtrudedOutlineMesh({
      outline: roundedRectOutline(0.138, 0.022, 0.01, lod === 2 ? 0 : 2),
      frame,
      depth: style === 'flush' ? 0.0045 : 0.018,
      backOffset: 0.002,
    });
    return { handle: bar, recess };
  }
  // Curved arched ergonomic pull handle swept smoothly from front pivot boss to rear key-lock cap
  const gripFrames: SweepFrame[] = [
    { point: [door.side * (surfaceX + 0.002), y, z - 0.068], outward: [door.side, 0, 0], up: [0, 1, 0] },
    { point: [door.side * (surfaceX + 0.017), y, z - 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
    { point: [door.side * (surfaceX + 0.021), y, z], outward: [door.side, 0, 0], up: [0, 1, 0] },
    { point: [door.side * (surfaceX + 0.017), y, z + 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
    { point: [door.side * (surfaceX + 0.002), y, z + 0.066], outward: [door.side, 0, 0], up: [0, 1, 0] },
  ];
  const handle = buildPathSweepMesh({
    frames: gripFrames,
    profile: [[-0.005, -0.011], [0.006, -0.009], [0.008, 0], [0.006, 0.009], [-0.005, 0.011]],
    capEnds: true,
  });
  return { handle, recess };
}

/** Black plastic cladding: contoured rockers along the sill and arched moldings around each wheel arch. */
export function buildCladding(layout: CarLayout, flare: number, style: string, segments: number): MeshData | null {
  if (style === 'none') return null;
  const pieces: MeshData[] = [];
  for (const side of [1, -1] as const) {
    const rockerFrames: SweepFrame[] = [];
    const from = layout.zRearAxle + layout.archRadius + 0.01;
    const to = layout.zFrontAxle - layout.archRadius - 0.01;
    for (let k = 0; k <= 5; k += 1) {
      const z = from + ((to - from) * k) / 5;
      rockerFrames.push({ point: [side * (halfWidthAt(layout, z, flare) - 0.022), layout.yFloor + 0.06, z], outward: [side, 0, 0], up: [0, 1, 0] });
    }
    pieces.push(buildPathSweepMesh({ frames: rockerFrames, profile: [[0, -0.05], [0.026, -0.044], [0.028, 0.036], [0, 0.05]], capEnds: true }));
    if (style !== 'full') continue;
    for (const axle of [layout.zFrontAxle, layout.zRearAxle]) {
      const radius = layout.archRadius + 0.004;
      const frames: SweepFrame[] = [];
      for (let k = 0; k <= segments; k += 1) {
        const phi = -Math.PI / 2 + (k / segments) * Math.PI;
        const z = axle + radius * Math.sin(phi);
        const y = layout.wheel.tireRadius + radius * Math.cos(phi);
        frames.push({ point: [side * (halfWidthAt(layout, z, flare) - 0.004), y, z], outward: [side, 0, 0], up: [0, Math.cos(phi), Math.sin(phi)] });
      }
      pieces.push(buildPathSweepMesh({ frames, profile: [[0, -0.004], [0.024, 0.0], [0.02, 0.055], [0, 0.06]], capEnds: true }));
    }
  }
  return mergeMeshes(pieces);
}

/** Dark wheel-well liners: sealed half-cylinder barrel + inner bulkhead disk so zero daylight leaks behind tires. */
export function buildWheelLiners(layout: CarLayout, segments: number): MeshData {
  const inner = Math.max(0.18, Math.min(layout.halfTrack - layout.wheel.tireWidth / 2 - 0.14, layout.halfWidth - 0.34));
  const outer = layout.halfWidth - 0.008;
  const radius = layout.archRadius + 0.014;
  const left = buildLatheMesh({ profile: [[outer, radius], [inner, radius], [inner, 0.01]], segments, startAngle: -Math.PI / 2, endAngle: Math.PI / 2 });
  const both = mergeMeshes([left, mirrorMeshX(left)]);
  const y = layout.wheel.tireRadius;
  return mergeMeshes([translateMesh(both, 0, y, layout.zFrontAxle), translateMesh(both, 0, y, layout.zRearAxle)]);
}

/** Crowned two-tone roof cap matching the exact curved longitudinal & lateral roof camber. */
export function buildRoofCap(layout: CarLayout, tumblehome: number): MeshData {
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const z0 = layout.zRoofRear + Math.max(0.05, rR * 0.55);
  const z1 = layout.zRoofFront - Math.max(0.05, rF * 0.55);
  const stations: LoftStation[] = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const z = z0 + (z1 - z0) * t;
    const sec = cabinSection(layout, tumblehome, cabinTopAt(layout, z) + 0.004, 2);
    return { z, points: sec.slice(-3) as ProfilePoint[] };
  });
  return buildStationLoftMesh({ stations, uScaleMeters: 2 });
}

export function buildRoofRails(layout: CarLayout, tumblehome: number, lod: 0 | 1 | 2 = 0): MeshData {
  const x = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - 0.02;
  const front = layout.zRoofFront - 0.12;
  const rear = layout.zRoofRear + 0.12;
  const mid = (rear + front) / 2;
  const yAt = (z: number): number => cabinTopAt(layout, z) - ROOF_CROWN * 0.85;
  const frames: SweepFrame[] =
    lod === 2
      ? [
          { point: [x, yAt(rear) + 0.036, rear], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(mid) + 0.05, mid], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front) + 0.036, front], outward: [1, 0, 0], up: [0, 1, 0] },
        ]
      : [
          { point: [x, yAt(rear) + 0.02, rear], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(rear + 0.12) + 0.046, rear + 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(mid) + 0.05, mid], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front - 0.12) + 0.046, front - 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front) + 0.02, front], outward: [1, 0, 0], up: [0, 1, 0] },
        ];
  const rail = buildPathSweepMesh({ frames, profile: roundedRectOutline(0.028, 0.022, 0.009, lod === 2 ? 0 : 2), capEnds: true });
  const footZs = lod === 2 ? [front - 0.06, rear + 0.06] : [front - 0.04, mid, rear + 0.04];
  const feet = footZs.map((z) => {
    const footFrame = createSurfaceFrame([x - 0.015, yAt(z) + 0.02, z], [1, 0, 0], [0, 1, 0]);
    return buildExtrudedOutlineMesh({ outline: [[-0.036, -0.022], [0.036, -0.022], [0.024, 0.022], [-0.024, 0.022]], frame: footFrame, depth: 0.03, includeBack: true });
  });
  const left = mergeMeshes([rail, ...feet]);
  return mergeMeshes([left, mirrorMeshX(left)]);
}

/** Multi-piece parked windshield wipers + era-driven antenna (80s whip mast, 90s/00s bee-sting, modern shark-fin). */
export function buildExteriorAccents(layout: CarLayout, tumblehome: number): MeshData {
  const pieces: MeshData[] = [];
  const cowlY = layout.yBelt + 0.015;
  const cowlZ = layout.zCowl - 0.018;
  const halfSpan = greenhouseSideX(layout, tumblehome, layout.yBelt) - layout.roofCornerRadius - 0.06;
  // Twin 2-piece windshield wipers: pivot cap + arm + separate angled rubber wiper blade
  for (const offset of [0.06, -halfSpan * 0.72]) {
    const bladeLen = Math.min(0.45, halfSpan * 0.84);
    const pivot = translateMesh(buildVerticalLatheMesh([[0, 0.014], [0.014, 0.014], [0.018, 0.007], [0.018, 0.001]], 8), offset, cowlY, cowlZ);
    const arm = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [bladeLen * 0.56, 0.008, 0.012]), 0.14, -0.06, 0.08);
    const blade = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [bladeLen, 0.011, 0.008]), 0.2, -0.05, 0.07);
    pieces.push(
      pivot,
      translateMesh(arm, offset + bladeLen * 0.26, cowlY + 0.008, cowlZ - 0.002),
      translateMesh(blade, offset + bladeLen * 0.44, cowlY + 0.012, cowlZ - 0.014),
    );
  }
  // Era-driven antenna
  const roofSpan = layout.zRoofFront - layout.zRoofRear;
  if (layout.era === 'eighties') {
    // Classic slender upright whip mast mounted on the front cowl right fender corner
    const mastX = -(layout.halfWidth - layout.greenhouseInset - 0.04);
    const mastZ = layout.zCowl + 0.08;
    const mastY = lowerTopAt(layout, mastZ);
    const mast = buildVerticalLatheMesh(
      [[0, 0.012], [0.016, 0.01], [0.02, 0.004], [0.46, 0.003], [0.468, 0.006], [0.474, 0.001]],
      8,
    );
    pieces.push(translateMesh(rotateMeshEulerXYZ(mast, -0.18, 0, 0), mastX, mastY - 0.004, mastZ));
  } else if (roofSpan > 0.4 && (layout.era === 'nineties' || layout.era === 'two-thousands')) {
    // Raked 42° rear bee-sting roof antenna with teardrop pod base
    const antZ = layout.zRoofRear + Math.min(0.2, roofSpan * 0.18);
    const antY = cabinTopAt(layout, antZ) - 0.002;
    const baseFrame = createSurfaceFrame([-0.014, antY, antZ], [1, 0, 0], [0, 1, 0]);
    pieces.push(buildExtrudedOutlineMesh({ outline: [[-0.036, 0], [0.036, 0], [0.022, 0.018], [-0.028, 0.014]], frame: baseFrame, depth: 0.028, includeBack: true }));
    const whip = buildVerticalLatheMesh([[0, 0.005], [0.24, 0.003], [0.244, 0.001]], 6);
    pieces.push(translateMesh(rotateMeshEulerXYZ(whip, -0.72, 0, 0), 0, antY + 0.012, antZ - 0.01));
  } else if (roofSpan > 0.4) {
    // Modern sculpted aerodynamic shark-fin antenna
    const finZ = layout.zRoofRear + Math.min(0.22, roofSpan * 0.2);
    const finY = cabinTopAt(layout, finZ) - 0.002;
    const finFrames: SweepFrame[] = [
      { point: [0, finY, finZ + 0.088], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.006, finZ + 0.02], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.014, finZ - 0.05], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.008, finZ - 0.082], outward: [1, 0, 0], up: [0, 1, 0] },
    ];
    pieces.push(
      buildPathSweepMesh({
        frames: finFrames,
        profile: [[-0.016, 0], [0.016, 0], [0.006, 0.048], [0, 0.056], [-0.006, 0.048]],
        capEnds: true,
      }),
    );
  }
  return mergeMeshes(pieces);
}

export interface SpoilerBuild {
  readonly mesh: MeshData;
  /** Panel the spoiler rides on, if any. */
  readonly attach: 'hatch' | 'trunk' | null;
}

export function buildSpoiler(layout: CarLayout, tumblehome: number, style: string): SpoilerBuild | null {
  if (style === 'none' || layout.rearOpening === 'tailgate') return null;
  const roofRearY = cabinTopAt(layout, layout.zRoofRear);
  const roofHalf = greenhouseSideX(layout, tumblehome, roofRearY) - 0.03;
  // Airfoil cross-section in (u = backwards, v = up), strictly counter-clockwise (CCW)
  const airfoil: OutlinePoint[] = [[-0.08, -0.01], [0.09, 0.002], [0.095, 0.026], [-0.09, 0.004]];
  if (layout.rearOpening === 'trunk') {
    const deckHalf = halfWidthAt(layout, layout.zTail + layout.tailRoll, 0) - 0.1;
    const z = layout.zTail + layout.tailRoll + 0.06;
    if (style === 'roof-lip') {
      const lipFrame = createSurfaceFrame([-deckHalf, layout.yBelt + 0.006, z], [1, 0, 0], [0, 1, 0]);
      return { mesh: buildExtrudedOutlineMesh({ outline: [[-0.05, -0.008], [0.065, 0.005], [0.06, 0.036], [-0.05, 0]], frame: lipFrame, depth: deckHalf * 2, includeBack: true }), attach: 'trunk' };
    }
    const wingFrame = createSurfaceFrame([-deckHalf * 0.94, layout.yBelt + 0.125, z + 0.02], [1, 0, 0], [0, 1, 0]);
    const wing = buildExtrudedOutlineMesh({ outline: airfoil, frame: wingFrame, depth: deckHalf * 1.88, includeBack: true });
    const endplate = buildBoxMesh([deckHalf * 0.94, layout.yBelt + 0.128, z + 0.02], [0.012, 0.065, 0.2]);
    const stand = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.018, 0.125, 0.065]), -0.18, 0, 0);
    const leftStand = translateMesh(stand, deckHalf * 0.56, layout.yBelt + 0.062, z + 0.02);
    return { mesh: mergeMeshes([wing, endplate, mirrorMeshX(endplate), leftStand, mirrorMeshX(leftStand)]), attach: 'trunk' };
  }
  if (style === 'roof-lip') {
    const lipFrame = createSurfaceFrame([-roofHalf * 0.96, roofRearY - ROOF_CROWN * 0.5, layout.zRoofRear - 0.03], [1, 0, 0], [0, 1, 0]);
    const lip = buildExtrudedOutlineMesh({ outline: [[-0.06, -0.014], [0.088, -0.012], [0.095, 0.016], [-0.06, 0.004]], frame: lipFrame, depth: roofHalf * 1.92, includeBack: true });
    return { mesh: lip, attach: 'hatch' };
  }
  const z = layout.zRoofRear + 0.04;
  const wingFrame = createSurfaceFrame([-roofHalf * 0.94, roofRearY + 0.072, z], [1, 0, 0], [0, 1, 0]);
  const wing = buildExtrudedOutlineMesh({ outline: airfoil, frame: wingFrame, depth: roofHalf * 1.88, includeBack: true });
  const endplate = buildBoxMesh([roofHalf * 0.94, roofRearY + 0.075, z], [0.012, 0.062, 0.2]);
  const stand = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.018, 0.082, 0.065]), -0.22, 0, 0);
  const leftStand = translateMesh(stand, roofHalf * 0.52, roofRearY + 0.034, z);
  return { mesh: mergeMeshes([wing, endplate, mirrorMeshX(endplate), leftStand, mirrorMeshX(leftStand)]), attach: null };
}
