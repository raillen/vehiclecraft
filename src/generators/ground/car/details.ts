// Family-owned details of ground.car: sculpted multi-profile wrap-around bumpers with recessed intakes/diffusers,
// 3D hollow-framed grilles with angled louvers & layered emblem, era-aware side moldings (frisos), plates,
// aerodynamic mirrors with turn repeaters, contoured door handles, cladding, liners, wipers, antenna and roof extras.
import { createMeshBuilder, finalizeMesh, mergeMeshes, mirrorMeshX, pushQuad, pushVertex, recomputeSmoothNormals, rotateMeshEulerXYZ, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../model/assets/contract';
import { frontSeatBackZ, TARGA_ARCH_HALF_WIDTH, targaArchZ, type CarLayout, type DoorSpan } from '../../../model/families/ground/car';
import type { RetractMount } from '../../../model/modules/lights';
import { buildLatheMesh, buildVerticalLatheMesh } from '../../shared/lathe';
import { buildStationLoftMesh, type LoftStation, type ProfilePoint } from '../../shared/loft';
import {
  buildBoxMesh,
  buildExtrudedOutlineMesh,
  counterClockwise,
  createSurfaceFrame,
  densifyOutline,
  ellipseOutline,
  normalize,
  roundedRectOutline,
  type OutlinePoint,
  type SurfaceFrame,
} from '../../shared/panel';
import { createHeightField, type ShellMesh } from '../../shared/surface-probe';
import { buildPathSweepMesh, type SweepFrame } from '../../shared/sweep';
import {
  BUMPER_BOTTOM_OFFSET,
  bumperBaseY,
  bumperHeightFor,
  cabinSection,
  cabinTopAt,
  deckDropAt,
  greenhouseSideX,
  halfWidthAt,
  innerShoulderX,
  lowerFloorAt,
  lowerTopAt,
  noseZAtHalfWidth,
  ROOF_CROWN,
  ROOF_CROWN_SEGMENTS,
  roofFilletRadii,
  shoulderStartAt,
  skinHalfWidthAt,
  skinTopAt,
  bumperTopY,
  underbodyRiseAt,
} from './sections';

export { BUMPER_BOTTOM_OFFSET, bumperHeightFor };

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

/** Reference bumper height (meters) the sculpted profiles below were drawn for; real heights scale them. */
const BUMPER_PROFILE_HEIGHT = 0.18;
/** How far the bumper face stands proud of the body (meters). */
export const BUMPER_PROUD = 0.018;

export interface FasciaLayout {
  /** Half width of the flat center of the nose (the grille and plate sit there). */
  readonly halfWidth: number;
  readonly lampCenterY: number;
  readonly lampMaxWidth: number;
  readonly lampMaxHeight: number;
  /** Left headlamp center (mirrored for the right): it spans a chord of the bowed plan outline. */
  readonly lampCenterX: number;
  readonly lampCenterZ: number;
  /** Plan-view outward normal of the left headlamp chord (x, z), unit length. */
  readonly lampNormal: readonly [number, number];
  readonly grilleHalfWidth: number;
  /** Vertical band the grille must stay in: above the bumper (and plate), below the nose roll. */
  readonly grilleBottomY: number;
  readonly grilleTopY: number;
  /** Zone of the front light bar (`light-bar` socket) between the headlamps, or null when there is none or no room. */
  readonly lightBar: LightBarZone | null;
}

/** The strip across the fascia the light bar may occupy (a socket offer): centered on the car, top flush with the lamps'. */
export interface LightBarZone {
  readonly centerY: number;
  readonly centerZ: number;
  /** Between the outer edges of the headlamp sockets; the module trims it to the gap between the lamps it builds. */
  readonly maxWidth: number;
  readonly maxHeight: number;
}

/** Height of the bar's zone: a 18 mm lens, its 4 mm bezel on each side and 2 mm of clearance. */
const LIGHT_BAR_ZONE_HEIGHT = 0.028;
/** A grille band shorter than this (a 5 cm grille plus its lip) cannot cede its top to the bar: no bar then. */
const GRILLE_MIN_HEIGHT = 0.06;
/** Clear skin between the bar's zone and the grille box (the grille lip is allowed on top of it). */
const LIGHT_BAR_GRILLE_GAP = 0.008;

export const PLATE_WIDTH = 0.4;
export const PLATE_HEIGHT = 0.13;
/** Gap between fascia elements stacked vertically (plate, intake, grille), meters. */
const FASCIA_GAP = 0.012;

/** Front plate center: in the top band of the bumper (2 cm under its edge), never below the bumper's lower edge. */
export function frontPlateCenterY(layout: CarLayout): number {
  const base = layout.yFloor + BUMPER_BOTTOM_OFFSET;
  return Math.max(base + PLATE_HEIGHT / 2 + 0.008, base + bumperHeightFor(layout, 1) - 0.02 - PLATE_HEIGHT / 2);
}

/** Rear plate center when the bumper is tall enough to carry it (modern cars, pickups); null = on the panel above. */
export function rearPlateCenterY(layout: CarLayout): number | null {
  const base = bumperBaseY(layout, -1);
  const height = bumperHeightFor(layout, -1);
  if (!layout.bed && height < 0.22) return null;
  return Math.max(base + PLATE_HEIGHT / 2 + 0.008, base + height - 0.014 - PLATE_HEIGHT / 2);
}

/** Rear plate center height: on the bumper when it is tall enough, otherwise on the panel above it (the lid). */
export function rearPlateY(layout: CarLayout): number {
  return rearPlateCenterY(layout) ?? bumperTopY(layout, -1) + 0.095;
}

export function computeFascia(layout: CarLayout): FasciaLayout {
  const halfWidth = halfWidthAt(layout, layout.zNose, layout.archFlare);
  const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + bumperHeightFor(layout, 1);
  // Headlamp chord on the bowed plan: from just inside the flat center out to ~82 % of the corner width.
  const outerX = halfWidth + layout.noseCornerWidth * 0.82;
  const innerX = Math.max(0.17, Math.min(halfWidth * 0.62, outerX - 0.12), outerX - 0.55);
  const zOuter = noseZAtHalfWidth(layout, outerX);
  const zInner = noseZAtHalfWidth(layout, innerX);
  const chordX = outerX - innerX;
  const chordZ = zOuter - zInner;
  const chord = Math.hypot(chordX, chordZ);
  const normal: readonly [number, number] = [-chordZ / chord, chordX / chord];
  // Flush lamp: the lens plane runs through the chord, 4 mm under the surface at its ends. The body bulging past
  // the chord is cut away by the opening (generate.ts), so its edge frames the lens like a real cutout.
  const lampCenterX = (innerX + outerX) / 2 - normal[0] * 0.004;
  const lampCenterZ = (zInner + zOuter) / 2 - normal[1] * 0.004;
  // The nose rolls down toward its tip: the lamp's inner (frontmost) end meets the lowest top edge, so the whole
  // housing must stay under it or it shows above the body there.
  // …and its outer end sits under the rounded shoulder, which is lower than the centerline top.
  const fasciaTop = Math.min(lowerTopAt(layout, zInner), skinTopAt(layout, zOuter, outerX), skinTopAt(layout, (zInner + zOuter) / 2, (innerX + outerX) / 2)) - 0.012;
  const lampMaxHeight = Math.max(0.075, Math.min(0.22, fasciaTop - bumperTop - 0.018));
  const lampCenterY = fasciaTop - lampMaxHeight * 0.52 - 0.008;
  const grilleBottomY = Math.max(bumperTop, frontPlateCenterY(layout) + PLATE_HEIGHT / 2) + FASCIA_GAP;
  let grilleTopY = lowerTopAt(layout, layout.zNose) - 0.01;
  // The bar runs along the top of the fascia, level with the lamps' top edge; the grille and whatever shares that band
  // give way below it.
  let lightBar: LightBarZone | null = null;
  if (layout.lightBarFront) {
    const barTop = lampCenterY + lampMaxHeight / 2;
    const grilleTopBelowBar = barTop - LIGHT_BAR_ZONE_HEIGHT - LIGHT_BAR_GRILLE_GAP;
    if (Math.min(grilleTopY, grilleTopBelowBar) - grilleBottomY >= GRILLE_MIN_HEIGHT) {
      grilleTopY = Math.min(grilleTopY, grilleTopBelowBar);
      lightBar = { centerY: barTop - LIGHT_BAR_ZONE_HEIGHT / 2, centerZ: layout.zNose, maxWidth: 2 * (lampCenterX + (chord * 0.96) / 2), maxHeight: LIGHT_BAR_ZONE_HEIGHT };
    }
  }
  return {
    halfWidth,
    lampCenterY,
    lampMaxWidth: chord * 0.96,
    lampMaxHeight,
    lampCenterX,
    lampCenterZ,
    lampNormal: normal,
    grilleHalfWidth: Math.max(0.11, Math.min(halfWidth, innerX - 0.035)),
    grilleBottomY,
    grilleTopY,
    lightBar,
  };
}

/** Era-tuned sculpted bumper cross-sections (outward distance vs vertical height above bumper base). */
function bumperProfile(layout: CarLayout, end: 1 | -1): readonly (readonly [number, number])[] {
  const k = bumperHeightFor(layout, end) / BUMPER_PROFILE_HEIGHT;
  return referenceBumperProfile(layout, end).map(([out, up]): readonly [number, number] => [out, up * k]);
}

function referenceBumperProfile(layout: CarLayout, end: 1 | -1): readonly (readonly [number, number])[] {
  const h = BUMPER_PROFILE_HEIGHT;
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

/**
 * Bumper path following the exact tapered plan outline (front: +1, rear: −1), from side wrap to side wrap.
 * Outward vectors come from the real outline tangent: the nose corner is an ellipse, so a circular
 * approximation would cross neighbouring offsets and fold thin strips swept along this path.
 */
function bumperFrames(layout: CarLayout, end: 1 | -1, cornerSteps: number): SweepFrame[] {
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

export interface BumperMeshes {
  readonly shells: MeshData;
  readonly intakes: MeshData;
  readonly accents: MeshData | null;
  readonly reflectors: MeshData | null;
}

export function buildBumpers(
  layout: CarLayout,
  cornerSteps: number,
  lod: 0 | 1 | 2 = 0,
  bumperStyle = 'body-color',
): BumperMeshes {
  const frontFrames = bumperFrames(layout, 1, cornerSteps);
  const rearFrames = bumperFrames(layout, -1, cornerSteps);
  const front = buildPathSweepMesh({ frames: frontFrames, profile: bumperProfile(layout, 1), capEnds: true });
  const rear = buildPathSweepMesh({ frames: rearFrames, profile: bumperProfile(layout, -1), capEnds: true });
  const fascia = computeFascia(layout);
  const intakePieces: MeshData[] = [];
  const accentPieces: MeshData[] = [];
  const reflectorPieces: MeshData[] = [];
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
  const frontZ = layout.zNose + (layout.era === 'eighties' ? 0.023 : BUMPER_PROUD);
  const rearZ = layout.zTail - (layout.era === 'eighties' ? 0.021 : BUMPER_PROUD - 0.002);

  // ---- Front lower air dam with hollow recessed surround + beveled horizontal louver slats + sculpted chin lip ----
  // The lower intake sits under the plate; short (80s) bumpers have no room and breathe through the grille only.
  const damBottom = yBase + 0.014;
  const damTop = Math.min(yBase + 0.056 * kFront + 0.039 * Math.min(1.7, kFront), frontPlateCenterY(layout) - PLATE_HEIGHT / 2 - FASCIA_GAP);
  const hasDam = damTop - damBottom >= 0.035;
  const damH = Math.max(0.035, damTop - damBottom);
  const lowerY = damBottom + damH / 2;
  const damW = Math.min(fascia.halfWidth * (layout.era === 'modern' ? 1.48 : 1.32), fascia.grilleHalfWidth * 2.65);
  const damOutline: OutlinePoint[] =
    layout.era === 'eighties'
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
  const slatCount = !hasDam ? 0 : lod === 2 ? 1 : layout.era === 'eighties' ? 2 : 3;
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
    const chromeStrip: readonly (readonly [number, number])[] = [[0.018, 0.132], [0.027, 0.134], [0.027, 0.152], [0.018, 0.154]];
    accentPieces.push(buildPathSweepMesh({ frames: frontFrames, profile: scaleStrip(chromeStrip, kFront), capEnds: true }));
    accentPieces.push(buildPathSweepMesh({ frames: rearFrames, profile: scaleStrip(chromeStrip, kRear), capEnds: true }));
    const rubStrip: readonly (readonly [number, number])[] = [[0.018, 0.072], [0.026, 0.074], [0.026, 0.118], [0.018, 0.12]];
    intakePieces.push(buildPathSweepMesh({ frames: frontFrames, profile: scaleStrip(rubStrip, kFront), capEnds: true }));
    intakePieces.push(buildPathSweepMesh({ frames: rearFrames, profile: scaleStrip(rubStrip, kRear), capEnds: true }));
    for (const side of [1, -1] as const) {
      const ovOutline: OutlinePoint[] = [[-0.018, -0.056], [0.024, -0.048], [0.022, 0.048], [-0.018, 0.058]];
      const fOv = createSurfaceFrame([side * 0.285 - 0.02, yBase + 0.095 * kFront, frontZ + 0.004], [1, 0, 0], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: fOv, depth: 0.04, includeBack: true }));
      const rOv = createSurfaceFrame([side * 0.285 - 0.02, yBaseRear + 0.095 * kRear, rearZ - 0.004], [-1, 0, 0], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: ovOutline, frame: rOv, depth: 0.04, includeBack: true }));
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
  const diffWanted = (bumperStyle === 'tuner-splitter' ? 0.084 : layout.era === 'modern' ? 0.074 : 0.062) * Math.min(1.4, kRear);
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
  for (const side of [1, -1] as const) {
    const cutX = side * tailHalf * 0.55;
    // Deep dark recessed pocket tunnel extending forward into the lower bumper skirt
    const pocketFrame = createSurfaceFrame([cutX, exhaustCutY, layout.zTail - 0.003], [0, 0, -1], [0, 1, 0]);
    intakePieces.push(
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

/** How far the grille sits back into its body opening (only the surround's lip stays proud, ~6–8 mm). */
const GRILLE_RECESS = 0.016;

/**
 * How far the grille's surround overshoots its box: era lips are up to 8 mm; twin kidneys have no inset and are 4 % taller,
 * so their 18 mm surround stands out. The room under a light bar is measured from the box top minus this.
 */
function grilleLipAllowance(style: string): number {
  return style === 'twin-kidney' ? 0.028 : 0.01;
}

/** Grille size and height, shared by the grille builder and the body opening it sits in. */
function grilleBox(layout: CarLayout, fascia: FasciaLayout, style: string): { readonly width: number; readonly height: number; readonly cy: number } {
  const widthScale = layout.era === 'modern' ? 2.12 : layout.era === 'eighties' ? 2.02 : 2.04;
  // Never wider than the space reserved between the headlamps (the surround adds ~2 cm around it).
  const width = Math.min(fascia.grilleHalfWidth * (style === 'vintage-vertical' ? 1.35 : widthScale), fascia.grilleHalfWidth * 2);
  // The grille lives in the lamp band: it never reaches down into the bumper or over the plate, nor up into the light bar.
  const top = fascia.grilleTopY - (fascia.lightBar ? grilleLipAllowance(style) : 0);
  const band = Math.max(0.05, top - fascia.grilleBottomY);
  const height = Math.min(
    band,
    Math.max(0.08, fascia.lampMaxHeight * (style === 'vintage-vertical' ? 1.28 : layout.era === 'modern' ? 1.02 : 0.92)),
  );
  const wanted = fascia.lampCenterY - (style === 'vintage-vertical' ? 0.016 : layout.era === 'modern' ? 0.008 : 0);
  return { width, height, cy: Math.min(top - height / 2, Math.max(fascia.grilleBottomY + height / 2, wanted)) };
}

/** Inner outline of the tall vintage grille: 10 cm at least, 4 cm when a light bar leaves less room. */
function vintageInnerOutline(fascia: FasciaLayout, width: number, height: number): OutlinePoint[] {
  const inner = Math.max(fascia.lightBar ? 0.04 : 0.1, height - 0.02);
  return roundedRectOutline(Math.max(0.12, width - 0.02), inner, Math.min(0.022, inner * 0.4), 2);
}

/**
 * Body openings for the grille (front plane at the nose, u = x, v = y): the family cuts them so the grille sits in
 * the fascia instead of standing on it. The surround hides the cut edge.
 */
export function grilleOpenings(layout: CarLayout, fascia: FasciaLayout, style: string): { readonly frame: SurfaceFrame; readonly outlines: OutlinePoint[][] } {
  const { width, height, cy } = grilleBox(layout, fascia, style);
  const frame = createSurfaceFrame([0, cy, layout.zNose], [0, 0, 1], [0, 1, 0]);
  if (style === 'twin-kidney') {
    const kidneyW = Math.max(0.12, width * 0.43);
    const kidneyH = height * 1.04;
    const kidneyGap = Math.max(0.028, width * 0.045);
    const kidney = roundedRectOutline(kidneyW, kidneyH, Math.min(0.026, kidneyH * 0.32), 2);
    return { frame, outlines: [1, -1].map((side) => kidney.map(([u, v]): OutlinePoint => [u + side * (kidneyW * 0.5 + kidneyGap), v])) };
  }
  const inner =
    style === 'vintage-vertical'
      ? vintageInnerOutline(fascia, width, height)
      : grilleOutline(layout, width, height, 0.012);
  return { frame, outlines: [inner] };
}

export function buildGrille(layout: CarLayout, fascia: FasciaLayout, style: string, lod: 0 | 1 | 2 = 0): GrilleMeshes {
  const { width, height, cy } = grilleBox(layout, fascia, style);
  const center: VectorTuple = [0, cy, layout.zNose];
  const frame = createSurfaceFrame(center, [0, 0, 1], [0, 1, 0]);
  const surroundProfile: readonly (readonly [number, number])[] =
    layout.era === 'modern'
      ? [[-0.006, 0], [0.016, 0.003], [0.018, 0.016], [0.01, 0.024], [-0.004, 0.022], [-0.008, 0.008]]
      : [[-0.005, 0], [0.013, 0.002], [0.014, 0.014], [0.008, 0.02], [-0.005, 0.018]];

  let frameMesh: MeshData;
  let insert: MeshData;
  const barPieces: MeshData[] = [];

  if (style === 'twin-kidney') {
    // Twin sculpted sporty kidney grilles flanking a central nose divider
    const kidneyW = Math.max(0.12, width * 0.43);
    const kidneyH = height * 1.04;
    const kidneyGap = Math.max(0.028, width * 0.045);
    const kidneyFrames: MeshData[] = [];
    const kidneyInserts: MeshData[] = [];
    for (const side of [1, -1] as const) {
      const kx = side * (kidneyW * 0.5 + kidneyGap);
      const kCenter: VectorTuple = [kx, cy, layout.zNose];
      const kOutline = roundedRectOutline(kidneyW, kidneyH, Math.min(0.026, kidneyH * 0.32), lod === 2 ? 1 : 2);
      const kFrame = createSurfaceFrame(kCenter, [0, 0, 1], [0, 1, 0]);
      kidneyFrames.push(
        lod < 2
          ? buildHollowFrameSweep(kOutline, kCenter, [0, 0, 1], surroundProfile)
          : buildExtrudedOutlineMesh({ outline: kOutline, frame: kFrame, depth: 0.014 }),
      );
      kidneyInserts.push(buildExtrudedOutlineMesh({ outline: kOutline, frame: kFrame, depth: 0.005, backOffset: 0.002 }));
      const vSlats = lod === 2 ? 3 : 5;
      for (let i = 0; i < vSlats; i += 1) {
        const frac = ((i + 1) / (vSlats + 1) - 0.5) * 0.78;
        barPieces.push(buildBoxMesh([kx + frac * kidneyW, cy, layout.zNose + 0.012], [0.007, kidneyH * 0.84, 0.014]));
      }
    }
    frameMesh = mergeMeshes(kidneyFrames);
    insert = mergeMeshes(kidneyInserts);
  } else {
    const inner =
      style === 'vintage-vertical'
        ? vintageInnerOutline(fascia, width, height)
        : grilleOutline(layout, width, height, 0.012);
    frameMesh =
      lod < 2
        ? buildHollowFrameSweep(inner, center, [0, 0, 1], surroundProfile)
        : buildExtrudedOutlineMesh({ outline: grilleOutline(layout, width, height, 0), frame, depth: 0.014 });
    insert = buildExtrudedOutlineMesh({
      outline: inner,
      frame,
      depth: style === 'closed' ? 0.016 : 0.005,
      backOffset: style === 'closed' ? 0.004 : 0.002,
    });
  }

  // Layered automotive emblem medallion (outer beveled ring + crisp center bar)
  // Under a light bar the twin-kidney emblem cannot ride above the inserts: it shrinks to fit the bridge between them.
  const barBridge = fascia.lightBar !== null && style === 'twin-kidney';
  const badgeR = Math.min(0.036, height * 0.34, barBridge ? 0.024 : Infinity);
  const emblemY = style === 'twin-kidney' && !barBridge ? cy + height * 0.58 : cy + height * 0.04;
  const emblemCenter: VectorTuple = [0, emblemY, layout.zNose + 0.021];
  const emblemBarFrame = createSurfaceFrame([0, emblemY, layout.zNose + 0.022], [0, 0, 1], [0, 1, 0]);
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

  if (style === 'slot') {
    const slatCount = layout.era === 'eighties' ? 5 : 4;
    const slatSection: OutlinePoint[] = [[-0.009, -0.0035], [0.011, -0.0015], [0.01, 0.0035], [-0.009, 0.0025]];
    for (let i = 0; i < slatCount; i += 1) {
      const t = ((i + 1) / (slatCount + 1) - 0.5) * 0.78;
      const slatW = width * (0.9 - Math.abs(t) * 0.14);
      const sf = createSurfaceFrame([-slatW / 2, cy + t * height, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
      barPieces.push(buildExtrudedOutlineMesh({ outline: slatSection, frame: sf, depth: slatW, includeBack: true }));
    }
    for (const frac of [-0.28, 0.28]) {
      barPieces.push(buildBoxMesh([width * frac, cy, layout.zNose + 0.01], [0.008, height * 0.86, 0.012]));
    }
  } else if (style === 'vintage-vertical') {
    const vCount = lod === 2 ? 5 : 9;
    for (let i = 0; i < vCount; i += 1) {
      const frac = ((i + 1) / (vCount + 1) - 0.5) * 0.84;
      barPieces.push(buildBoxMesh([width * frac, cy, layout.zNose + 0.013], [0.007, height * 0.88, 0.014]));
    }
  } else if (style === 'bar') {
    // The bright bar stays on the flat grille panel: it must not run over the headlamps (lamp inner edge = grille + 3,5 cm).
    const wingW = Math.min(width + fascia.lampMaxWidth * 0.45, 2 * (fascia.grilleHalfWidth + 0.02));
    const wingProfile: OutlinePoint[] = [[-0.006, -0.009], [0.012, -0.006], [0.014, 0.005], [-0.006, 0.009]];
    const wf = createSurfaceFrame([-wingW / 2, cy + height * 0.04, layout.zNose + 0.016], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: wingProfile, frame: wf, depth: wingW, includeBack: true }));
    const lowerWingW = width * 0.86;
    const lwf = createSurfaceFrame([-lowerWingW / 2, cy - height * 0.24, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: [[-0.004, -0.004], [0.009, -0.002], [0.009, 0.003], [-0.004, 0.004]], frame: lwf, depth: lowerWingW, includeBack: true }));
  } else if (style === 'mesh') {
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
    const barF = createSurfaceFrame([0, cy + height * 0.36, layout.zNose + 0.018], [0, 0, 1], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.92, 0.01, 0.004, 1), frame: barF, depth: 0.006 }));
  }

  // Sink the whole grille into its body opening (grilleOpenings).
  const sink = (mesh: MeshData): MeshData => translateMesh(mesh, 0, 0, -GRILLE_RECESS);
  return {
    frame: sink(frameMesh),
    insert: sink(insert),
    bar: barPieces.length > 0 ? sink(mergeMeshes(barPieces)) : null,
    emblem: sink(emblem),
  };
}

/**
 * Era-driven or user-selected side door moldings (frisos laterais) mounted directly on each door so they swing open cleanly with the door!
 */
export function buildDoorMolding(
  layout: CarLayout,
  door: DoorSpan,
  flare: number,
  moldingStyle = 'era-default',
): { readonly trim: MeshData | null; readonly bright: MeshData | null } {
  if (moldingStyle === 'none') return { trim: null, bright: null };
  const z0 = door.zRear + 0.025;
  const z1 = door.zFront - 0.025;
  const steps = 4;
  const effectiveMode =
    moldingStyle === 'black-rub'
      ? 'eighties'
      : moldingStyle === 'sport-blade'
        ? 'modern'
        : moldingStyle === 'chrome-spear'
          ? 'chrome-spear'
          : layout.era;
  const yMolding =
    effectiveMode === 'eighties'
      ? layout.yFloor + 0.255
      : effectiveMode === 'nineties'
        ? layout.yFloor + 0.235
        : effectiveMode === 'two-thousands' || effectiveMode === 'chrome-spear'
          ? layout.yFloor + 0.21
          : layout.yFloor + 0.175;

  const frames: SweepFrame[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const z = z0 + (z1 - z0) * t;
    const xSurface = halfWidthAt(layout, z, flare) - 0.007;
    frames.push({ point: [door.side * xSurface, yMolding, z], outward: [door.side, 0, 0], up: [0, 1, 0] });
  }

  if (effectiveMode === 'chrome-spear') {
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.011], [0.008, -0.009], [0.008, 0.009], [-0.004, 0.011]],
      capEnds: true,
    });
    const bright = buildPathSweepMesh({
      frames,
      profile: [[0.006, -0.008], [0.015, -0.006], [0.015, 0.006], [0.006, 0.008]],
      capEnds: true,
    });
    return { trim, bright };
  }
  if (effectiveMode === 'eighties') {
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.022], [0.013, -0.019], [0.014, 0.019], [-0.004, 0.022]],
      capEnds: true,
    });
    const bright =
      moldingStyle === 'black-rub'
        ? null
        : buildPathSweepMesh({
            frames,
            profile: [[0.01, -0.005], [0.016, -0.004], [0.016, 0.004], [0.01, 0.005]],
            capEnds: true,
          });
    return { trim, bright };
  }
  if (effectiveMode === 'modern') {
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
  const plateWidth = PLATE_WIDTH;
  const plateHeight = PLATE_HEIGHT;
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
    front: build([0, frontPlateCenterY(layout), frontZ], [0, 0, 1]),
    rear: build(rearCenter, [0, 0, -1]),
  };
}

export interface MirrorPose {
  /** Swing of the head about the vertical axis of its hinge, radians; positive = the tip folds toward the rear. */
  readonly yaw: number;
  /** Head shift along the car, meters; positive = forward. */
  readonly forward: number;
  /** Head shift up, meters (the schema's range keeps a lowered head clear of the door; tests pin it). */
  readonly up: number;
}

export const NEUTRAL_MIRROR_POSE: MirrorPose = { yaw: 0, forward: 0, up: 0 };

function swingAboutY(mesh: MeshData, angle: number, pivotX: number, pivotZ: number): MeshData {
  return translateMesh(rotateMeshEulerXYZ(translateMesh(mesh, -pivotX, 0, -pivotZ), 0, angle, 0), pivotX, 0, pivotZ);
}

/** How far the mirror's foot stands off the glass plane, meters: a hair of overlap with the sill trim, a hair of gap over the skin. */
const MIRROR_FOOT_STANDOFF = 0.001;
/** How far the foot's bottom edge stands over the belt (the door's top lip): it rests on it. */
const MIRROR_FOOT_LIFT = 0.0005;
/** Thickness of the foot along the glass plane's normal, meters (the arm's root is buried in it). */
const MIRROR_FOOT_DEPTH = 0.024;
/** Height of the pad an open car's mirror stands on, meters (the arm's root starts 13 mm over the belt). */
const MIRROR_FOOT_PAD_HEIGHT = 0.02;

/**
 * The mirror's foot (sail): a plate lying on the glass plane (tilted with the tumblehome, `greenhouseSideX`), standing
 * on the belt at the front of the front door. Where the windshield rakes back the cabin side ends: a foot that kept its
 * full outline would hang in the air ahead of the glass, so its front edge follows the pillar (`cabin` are the door,
 * pillar and greenhouse shells the body built, probed for where the side exists) and its top drops until it fits.
 */
function buildMirrorFoot(layout: CarLayout, tumblehome: number, door: DoorSpan, cabin: readonly ShellMesh[]): MeshData {
  const side = door.side;
  const plane = (yy: number): number => greenhouseSideX(layout, tumblehome, yy);
  const field = cabin.length === 0
    ? null
    : createHeightField(cabin, createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]), {
        uMin: -side * door.zFront - 0.3, uMax: -side * door.zFront + 0.3, vMin: layout.yBelt - 0.02, vMax: layout.yBelt + 0.12, wMin: 0.3, wMax: 1.3,
      });
  const covered = (z: number, yy: number): boolean => field === null || field(-side * z, yy) !== null;
  const yBottom = layout.yBelt + MIRROR_FOOT_LIFT;
  const zRear = door.zFront - 0.095;
  /** Frontmost z up to which the cabin side is unbroken from the rear edge at height yy, 16 mm short of its end (the pillar rounds off there). */
  const frontLimit = (yy: number, nominal: number): number => {
    let zz = zRear;
    while (zz + 0.002 <= nominal && covered(zz + 0.002, yy)) zz += 0.002;
    return zz - 0.016;
  };
  const zA = Math.max(zRear + 0.03, frontLimit(yBottom + 0.002, door.zFront + 0.005));
  let top = 0;
  let zD = zRear + 0.035;
  for (const candidate of [0.054, 0.042, 0.03, 0.02]) {
    const limit = frontLimit(yBottom + candidate - 0.002, door.zFront - 0.011);
    if (covered(zRear, yBottom + candidate - 0.002) && limit - zRear >= 0.035) {
      top = candidate;
      zD = limit;
      break;
    }
  }
  if (top === 0) {
    // An open car (pioneer, open cockpit): no glass or pillar stands there, so the foot is a pad on the door's top lip.
    const [xIn, xOut] = [plane(yBottom) + MIRROR_FOOT_STANDOFF, plane(yBottom) + MIRROR_FOOT_DEPTH];
    // Frame facing up: u runs against world x, v along z.
    const pad = createSurfaceFrame([0, yBottom, 0], [0, 1, 0], [0, 0, 1]);
    const outline = counterClockwise([[xIn, zA], [xIn, zRear], [xOut, zRear], [xOut, zA]].map(([xx, zz]): OutlinePoint => [-side * (xx as number), zz as number]));
    return buildExtrudedOutlineMesh({ outline, frame: pad, depth: MIRROR_FOOT_PAD_HEIGHT });
  }
  const zC = Math.min(zD - 0.03, door.zFront - 0.081);
  // Front-bottom, rear-bottom, rear-top, front-top. Each inner corner lands on what is really there (trim stands proud of the
  // glass plane, pillars round off, the coarse LODs facet it); the outer face is the glass plane pushed out by the depth.
  const corners: readonly (readonly [number, number])[] = [[zA, yBottom], [zRear, yBottom], [zC, yBottom + top], [zD, yBottom + top]];
  const inner = corners.map(([zz, yy]): VectorTuple => {
    // The bottom corners stand on the belt's lip: read the cabin side just above it.
    const found = field?.(-side * zz, yy + (yy === yBottom ? 0.006 : 0)) ?? null;
    return [side * (found !== null && Math.abs(found - plane(yy)) < 0.01 ? found + MIRROR_FOOT_STANDOFF / 3 : plane(yy) + MIRROR_FOOT_STANDOFF), yy, zz];
  });
  const outer = corners.map(([zz, yy]): VectorTuple => [side * (plane(yy) + MIRROR_FOOT_DEPTH), yy, zz]);
  const center = inner.reduce<VectorTuple>((sum, point) => [sum[0] + point[0] / 4, sum[1] + point[1] / 4, sum[2] + point[2] / 4], [0, 0, 0]);
  const builder = createMeshBuilder();
  /** A flat-shaded quad whose normal faces away from the foot's middle (the foot is convex): vertices first, then two triangles. */
  const face = (ring: readonly VectorTuple[]): void => {
    const [p0, p1, p2, p3] = ring as readonly [VectorTuple, VectorTuple, VectorTuple, VectorTuple];
    const [d1, d2] = [[p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]], [p3[0] - p1[0], p3[1] - p1[1], p3[2] - p1[2]]] as const;
    const n: VectorTuple = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
    const outward = n[0] * (p0[0] - center[0]) + n[1] * (p0[1] - center[1]) + n[2] * (p0[2] - center[2]) >= 0 ? 1 : -1;
    const ids = ring.map((point, k) => pushVertex(builder, point[0], point[1], point[2], n[0] * outward, n[1] * outward, n[2] * outward, k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0));
    const [i0, i1, i2, i3] = ids as [number, number, number, number];
    if (outward > 0) pushQuad(builder, i0, i1, i2, i3);
    else pushQuad(builder, i0, i3, i2, i1);
  };
  // The outer face first, then one wall per edge; the inner face stays against the cabin, unseen.
  face(outer);
  for (let k = 0; k < 4; k += 1) face([inner[k], inner[(k + 1) % 4], outer[(k + 1) % 4], outer[k]] as VectorTuple[]);
  return finalizeMesh(builder);
}

/**
 * Sculpted wing mirror with tapered housing, subtle LED turn-signal repeater strip, and swept stalk (DrivAerNet++ group C,
 * ADR-17). The base plate stays on the glass where it was drawn; the head and its arm are what the pose moves: the whole
 * head shifts, then swings as one piece about a vertical hinge inside the base (the way a folding mirror does).
 */
export function buildMirror(
  layout: CarLayout,
  tumblehome: number,
  door: DoorSpan,
  style: string,
  lod: 0 | 1 | 2 = 0,
  pose: MirrorPose = NEUTRAL_MIRROR_POSE,
  cabin: readonly ShellMesh[] = [],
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
  // The arm's middle frame moves by the share of the head shift that matches its place along the arm.
  const armShare = (reach * 0.72 - 0.016) / (reach + width * 0.45 - 0.016);

  const hy = y + pose.up;
  const hz = z + pose.forward;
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
  const capFrame = createSurfaceFrame([centerX - width / 2, hy + (classic ? 0 : 0.008), hz], [1, 0, 0], [0, 1, 0]);
  const capMain = buildExtrudedOutlineMesh({ outline: capOutline, frame: capFrame, depth: width, includeBack: true });
  const housing =
    lod === 2
      ? capMain
      : (() => {
          const tipX = centerX + side * (width * 0.5);
          const tipFrame = createSurfaceFrame([tipX - (side === 1 ? 0 : 0.02), hy + (classic ? 0 : 0.005), hz - 0.008], [1, 0, 0], [0, 1, 0]);
          const tipOutline = capOutline.map(([u, v]): OutlinePoint => [u * 0.68, v * 0.72]);
          const tip = buildExtrudedOutlineMesh({ outline: tipOutline, frame: tipFrame, depth: 0.02, includeBack: true });
          return mergeMeshes([capMain, tip]);
        })();

  // Inset reflective mirror glass facing rearward inside housing rim
  const glassFrame = createSurfaceFrame([centerX, hy + 0.004, hz - depth * 0.46], [0, 0, -1], [0, 1, 0]);
  const glass = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.86, height * 0.76, 0.014, cornerSegs), frame: glassFrame, depth: 0.003 });

  // Sculpted sail-mount base triangle + tapered diagonal swept arm + dark lower skirt
  const sail = buildMirrorFoot(layout, tumblehome, door, cabin);
  const armFrames: SweepFrame[] = [
    { point: [side * (baseX + 0.016), y - 0.044, z + 0.024], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [side * (baseX + reach * 0.72), y - height * 0.34 + pose.up * armShare, z + 0.008 + pose.forward * armShare], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [centerX, hy - height * 0.36, hz], outward: [0, 0, 1], up: [0, 1, 0] },
  ];
  const arm = buildPathSweepMesh({ frames: armFrames, profile: roundedRectOutline(0.042, 0.022, 0.008, lod === 2 ? 0 : 1), capEnds: true });
  const skirt =
    lod === 2
      ? null
      : buildExtrudedOutlineMesh({
          outline: roundedRectOutline(depth * 0.78, 0.02, 0.007, 1),
          frame: createSurfaceFrame([centerX - width * 0.44, hy - height * 0.35, hz - 0.002], [1, 0, 0], [0, 1, 0]),
          depth: width * 0.88,
          includeBack: true,
        });

  // Integrated forward-facing LED turn-signal repeater strip on modern / 2000s aero mirrors
  let repeater: MeshData | null = null;
  if (!classic && (layout.era === 'modern' || layout.era === 'two-thousands')) {
    const repFrame = createSurfaceFrame([centerX + side * 0.012, hy - 0.002, hz + depth * 0.49], [0, 0, 1], [0, 1, 0]);
    repeater = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.62, 0.011, 0.004, 1), frame: repFrame, depth: 0.005 });
  }
  const hinge = { x: side * (baseX + 0.016), z: z + 0.024 };
  const swing = (mesh: MeshData): MeshData => (pose.yaw === 0 ? mesh : swingAboutY(mesh, side * pose.yaw, hinge.x, hinge.z));
  const stalk = mergeMeshes([sail, swing(arm), ...(skirt ? [swing(skirt)] : [])]);
  return {
    housing: swing(housing),
    glass: swing(glass),
    stalk,
    repeater: repeater ? swing(repeater) : null,
  };
}

/**
 * Door handle placement (DrivAerNet++ group F, ADR-17). The rest pose is the original one: centered 0,16 m from the
 * door's rear edge and 0,095 m under the belt, inside a 0,16 × 0,046 m recess. The three poses of `HandlePose` are
 * measured from it, so zero reproduces the original geometry.
 */
const HANDLE_FROM_REAR = 0.16;
const HANDLE_BELOW_BELT = 0.095;
const HANDLE_HALF_LENGTH = 0.08;
const HANDLE_HALF_HEIGHT = 0.023;
/** Thinnest the handle may get above its recess floor, meters. */
const HANDLE_MIN_PROJECTION = 0.0015;
/** How far the pull grip's arch stands above its posts at rest (the posts sit at +0,002 from the frame). */
const GRIP_ARCH_RISE = 0.019;

export interface HandlePose {
  /** Added to how far the handle projects from the door, meters (never below `HANDLE_MIN_PROJECTION`). */
  readonly thickness: number;
  /** Along the door, meters; positive = toward the front of the car. */
  readonly forward: number;
  /** Up the door, meters. Capped where the shoulder starts (`handleUpLimit`). */
  readonly up: number;
}

export const NEUTRAL_HANDLE_POSE: HandlePose = { thickness: 0, forward: 0, up: 0 };

/** Farthest the schema lets a handle slide along its door (`car.handleShiftForwardMm`), meters. */
const HANDLE_MAX_SLIDE = 0.05;

/**
 * Highest `up` that keeps the recess's top edge on the flat of the door, below where the shoulder arc starts, measured
 * over everywhere that door's handle can stand (its rest spot, its footprint and the whole slide). Without a door it is
 * the lowest limit of all of them, so every handle rises by the same amount and the row stays level.
 */
export function handleUpLimit(layout: CarLayout, door?: DoorSpan): number {
  const limitOf = (own: DoorSpan): number => {
    const reach = HANDLE_HALF_LENGTH + HANDLE_MAX_SLIDE;
    const center = own.zRear + HANDLE_FROM_REAR;
    let shoulder = Infinity;
    for (const dz of [-reach, -reach / 2, 0, reach / 2, reach]) shoulder = Math.min(shoulder, shoulderStartAt(layout, center + dz));
    // Never negative: the rest pose is always allowed.
    return Math.max(0, shoulder - HANDLE_HALF_HEIGHT - (layout.yBelt - HANDLE_BELOW_BELT));
  };
  if (door) return limitOf(door);
  return layout.doors.length > 0 ? Math.min(...layout.doors.map(limitOf)) : 0;
}

/** Half width (m) of the door's outer skin at (z, y). */
type SkinReader = (z: number, y: number) => number;

/**
 * Reads the door's real skin: the mesh the body built (the loft only follows the analytic section at its stations, and
 * between them, along a door where the fender offset fades, it runs a few millimeters off it). Where the mesh does not
 * cover a point, or the body did not hand it over, it falls back to the section (`skinHalfWidthAt`).
 */
function doorSkinReader(layout: CarLayout, door: DoorSpan, skin: ShellMesh | undefined, z: number, y: number): SkinReader {
  const section: SkinReader = (zz, yy) => skinHalfWidthAt(layout, zz, yy);
  if (!skin) return section;
  const reach = HANDLE_HALF_LENGTH + 0.06;
  const frame = createSurfaceFrame([0, 0, 0], [door.side, 0, 0], [0, 1, 0]);
  const field = createHeightField([skin], frame, {
    uMin: -door.side * z - reach, uMax: -door.side * z + reach, vMin: y - HANDLE_HALF_HEIGHT - 0.04, vMax: y + HANDLE_HALF_HEIGHT + 0.04, wMin: 0.3, wMax: 1.3,
  });
  return (zz, yy) => field(-door.side * zz, yy) ?? section(zz, yy);
}

/** Least and most the middle of the recess's back may sink behind the skin, meters. */
const HANDLE_MIN_SINK = 0.0005;
const HANDLE_MAX_SINK = 0.0005;

/**
 * Best-fit plane of the skin under a handle footprint centered at (z, y), left-side convention: the roll and yaw
 * (radians) that lay a flat plate on it, and how deep (m) the middle of the plate sinks. The skin is not flat under the
 * recess (the door's crease runs through its middle and the fender offset bends it along the car), so a plate touching
 * at the middle would float at its edges: the sink splits the difference between the highest and the lowest sample.
 */
function skinPlane(half: SkinReader, z: number, y: number): { readonly roll: number; readonly yaw: number; readonly sink: number } {
  const middle = half(z, y);
  const samples: { dz: number; dy: number; rise: number }[] = [];
  for (const dz of [-HANDLE_HALF_LENGTH, -HANDLE_HALF_LENGTH / 2, 0, HANDLE_HALF_LENGTH / 2, HANDLE_HALF_LENGTH]) {
    for (const dy of [-HANDLE_HALF_HEIGHT, 0, HANDLE_HALF_HEIGHT]) samples.push({ dz, dy, rise: half(z + dz, y + dy) - middle });
  }
  // Least-squares slopes of the skin under the footprint (the grid is symmetric, so each axis fits on its own).
  const slopeForward = samples.reduce((sum, s) => sum + s.dz * s.rise, 0) / samples.reduce((sum, s) => sum + s.dz * s.dz, 0);
  const slopeUp = samples.reduce((sum, s) => sum + s.dy * s.rise, 0) / samples.reduce((sum, s) => sum + s.dy * s.dy, 0);
  let floatMost = 0;
  let sinkMost = 0;
  for (const s of samples) {
    const apart = slopeForward * s.dz + slopeUp * s.dy - s.rise;
    floatMost = Math.max(floatMost, apart);
    sinkMost = Math.min(sinkMost, apart);
  }
  const sink = Math.min(HANDLE_MAX_SINK, Math.max(HANDLE_MIN_SINK, (floatMost + sinkMost) / 2));
  return { roll: Math.atan(-slopeUp), yaw: Math.atan(slopeForward), sink };
}

/**
 * Seats finished handle meshes on the door skin at (z1, y1) as one rigid piece: the middle of the recess's back lands
 * a little behind the real skin there (`skinHalfWidthAt` reads the barrel, the crease and the fender offset) and the
 * piece turns to the skin's best-fit plane (`skinPlane`), so no edge lifts off the door. The rest pose goes through here
 * too: the old fixed stand-off left the handle floating wherever the skin curves away (2000s and modern shoulders).
 */
function seatOnSkin(half: SkinReader, side: 1 | -1, meshes: readonly MeshData[], rest: VectorTuple, z1: number, y1: number): { readonly meshes: MeshData[]; readonly sink: number; readonly normal: VectorTuple } {
  const [x0, y0, z0] = rest;
  const { roll, yaw, sink } = skinPlane(half, z1, y1);
  const x1 = side * (half(z1, y1) - sink);
  const seat = (mesh: MeshData): MeshData => translateMesh(rotateMeshEulerXYZ(translateMesh(mesh, -x0, -y0, -z0), 0, side * yaw, side * roll), x1, y1, z1);
  // The plate's outward normal after the same turn: how far a point stood off the plate's back moves sideways along the door.
  const probe = seat({ positions: new Float32Array([x0, y0, z0, x0 + side, y0, z0]), normals: new Float32Array(6), uvs: new Float32Array(4), indices: new Uint32Array(0) });
  const at = (k: number): number => probe.positions[k] ?? 0;
  const normal: VectorTuple = [at(3) - at(0), at(4) - at(1), at(5) - at(2)];
  return { meshes: meshes.map(seat), sink, normal };
}

/** Longest edge (m) of the recess outline: a chord between two of its vertices must stay on the skin, which bends under it. */
const RECESS_EDGE_STEP = 0.04;

/** The recess plate's face: how many outline vertices lead its mesh, and the (z, y) of the vertex its fan starts from. */
interface RecessFace {
  readonly ring: number;
  readonly middle: readonly [z: number, y: number];
}

/**
 * Bends a seated piece onto the door (ADR-17): the flat fit leaves the recess plate's edges floating or buried wherever the
 * skin bends under it (the crease runs through its middle, the fender offset along it), and the grip floats by the same
 * amount over the plate. Every vertex keeps its place on the door (z, y) and its height over the plate's back (read from the
 * unseated `rest` mesh: 0 at the back ring, the plate depth at the front ring), but x is now the skin's own at that place,
 * `sink` behind it, so the back ring of the plate hugs the skin all around. With `face`, the plate's cap is refanned from a
 * vertex in its middle that sits on the skin too (the crease ridge runs through the middle: a chord between the edges would
 * pass under it) and its normals follow the bent plate; the grip keeps its own normals (it bends by 2° at most).
 */
function bendOntoSkin(half: SkinReader, side: 1 | -1, seated: MeshData, rest: MeshData, restX: number, sink: number, normal: VectorTuple, face?: RecessFace): MeshData {
  const builder = createMeshBuilder();
  const lift = (i: number): number => side * ((rest.positions[i] ?? 0) - restX);
  for (let i = 0; i < seated.positions.length; i += 3) {
    const y = seated.positions[i + 1] ?? 0;
    const z = seated.positions[i + 2] ?? 0;
    // The skin is read where the vertex stands over the plate's back, and the vertex rides its own lift out along the plate's (leaning) normal.
    builder.positions.push(side * (half(z - lift(i) * normal[2], y - lift(i) * normal[1]) - sink) + lift(i) * normal[0], y, z);
  }
  builder.normals.push(...seated.normals);
  builder.uvs.push(...seated.uvs);
  if (!face) {
    builder.indices.push(...seated.indices);
    return finalizeMesh(builder);
  }
  const { ring, middle: [cz, cy] } = face;
  const centerIndex = builder.positions.length / 3;
  builder.positions.push(side * (half(cz, cy) - sink) + lift(0) * normal[0], cy + lift(0) * normal[1], cz + lift(0) * normal[2]);
  builder.normals.push(normal[0], normal[1], normal[2]);
  builder.uvs.push(0.5, 0.5);
  for (let k = 0; k < ring; k += 1) builder.indices.push(centerIndex, k, (k + 1) % ring);
  // The walls keep their triangles; the cap (all three corners among the first `ring` vertices) is the fan above.
  for (let t = 0; t < seated.indices.length; t += 3) {
    const corners = [seated.indices[t] ?? 0, seated.indices[t + 1] ?? 0, seated.indices[t + 2] ?? 0] as const;
    if (corners.some((corner) => corner >= ring)) builder.indices.push(...corners);
  }
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}

/** Sculpted ergonomic pull-grip or flush door handle with contoured recessed pocket. */
export function buildDoorHandle(
  layout: CarLayout,
  door: DoorSpan,
  style: string,
  lod: 0 | 1 | 2 = 0,
  pose: HandlePose = NEUTRAL_HANDLE_POSE,
  skin?: ShellMesh,
): { handle: MeshData; recess: MeshData; upApplied: number } {
  const z = door.zRear + HANDLE_FROM_REAR;
  const y = layout.yBelt - HANDLE_BELOW_BELT;
  const surfaceX = halfWidthAt(layout, z, layout.archFlare) - 0.006;
  const x = door.side * (surfaceX + 0.002);
  const frame = createSurfaceFrame([x, y, z], [door.side, 0, 0], [0, 1, 0]);
  const recessOutline = densifyOutline(roundedRectOutline(0.16, 0.046, 0.021, lod === 2 ? 0 : 2), RECESS_EDGE_STEP);
  const recess = buildExtrudedOutlineMesh({ outline: recessOutline, frame, depth: 0.0025 });
  const projection = (rest: number): number => Math.max(HANDLE_MIN_PROJECTION, rest + pose.thickness);
  let handle: MeshData;
  if (style === 'flush' || lod === 2) {
    handle = buildExtrudedOutlineMesh({
      outline: roundedRectOutline(0.138, 0.022, 0.01, lod === 2 ? 0 : 2),
      frame,
      depth: projection(style === 'flush' ? 0.0045 : 0.018),
      backOffset: 0.002,
    });
  } else {
    // Curved arched ergonomic pull handle swept smoothly from front pivot boss to rear key-lock cap; the arch rise scales.
    const grow = projection(GRIP_ARCH_RISE) / GRIP_ARCH_RISE;
    const out = (offset: number): number => door.side * (surfaceX + (grow === 1 ? offset : 0.002 + (offset - 0.002) * grow));
    const gripFrames: SweepFrame[] = [
      { point: [out(0.002), y, z - 0.068], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.017), y, z - 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.021), y, z], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.017), y, z + 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.002), y, z + 0.066], outward: [door.side, 0, 0], up: [0, 1, 0] },
    ];
    handle = buildPathSweepMesh({
      frames: gripFrames,
      profile: [[-0.005, -0.011], [0.006, -0.009], [0.008, 0], [0.006, 0.009], [-0.005, 0.011]],
      capEnds: true,
    });
  }
  const upApplied = Math.min(pose.up, handleUpLimit(layout));
  const [z1, y1] = [z + pose.forward, y + upApplied];
  const half = doorSkinReader(layout, door, skin, z1, y1);
  const seated = seatOnSkin(half, door.side, [handle, recess], [x, y, z], z1, y1);
  const [movedHandle, movedRecess] = seated.meshes as [MeshData, MeshData];
  return {
    handle: bendOntoSkin(half, door.side, movedHandle, handle, x, seated.sink, seated.normal),
    recess: bendOntoSkin(half, door.side, movedRecess, recess, x, seated.sink, seated.normal, { ring: recessOutline.length, middle: [z1, y1] }),
    upApplied,
  };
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
  const inner = Math.max(0.18, Math.min(layout.wheelInnerFaceX - 0.14, layout.halfWidth - 0.34));
  const outer = layout.halfWidth - 0.008;
  const radius = layout.archRadius + 0.014;
  const left = buildLatheMesh({ profile: [[outer, radius], [inner, radius], [inner, 0.01]], segments, startAngle: -Math.PI / 2, endAngle: Math.PI / 2 });
  const both = mergeMeshes([left, mirrorMeshX(left)]);
  const y = layout.wheel.tireRadius;
  return mergeMeshes([translateMesh(both, 0, y, layout.zFrontAxle), translateMesh(both, 0, y, layout.zRearAxle)]);
}

/** Crowned two-tone roof cap matching the exact curved longitudinal & lateral roof camber. */
export function buildRoofCap(layout: CarLayout, tumblehome: number, crownSegments = ROOF_CROWN_SEGMENTS): MeshData {
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const z0 = layout.zRoofRear + Math.max(0.05, rR * 0.55);
  const z1 = layout.zRoofFront - Math.max(0.05, rF * 0.55);
  const stations: LoftStation[] = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const z = z0 + (z1 - z0) * t;
    // From the end of the cant-rail arc (the last of its 3 points) to the center: the same crown samples as the roof under it.
    const sec = cabinSection(layout, tumblehome, cabinTopAt(layout, z) + 0.004, 2, undefined, 0, crownSegments);
    return { z, points: sec.slice(1 + 2) as ProfilePoint[] };
  });
  return buildStationLoftMesh({ stations, uScaleMeters: 2 });
}

export function buildRoofRails(layout: CarLayout, tumblehome: number, lod: 0 | 1 | 2 = 0): MeshData {
  const x = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - 0.02;
  const front = layout.zRoofFront - 0.12;
  const rear = layout.zRoofRear + 0.12;
  const mid = (rear + front) / 2;
  const yAt = (z: number): number => cabinTopAt(layout, z) - ROOF_CROWN * 0.85;
  // Short roofs (a pickup cab is 0,45 m minimum) leave no room for the inner pair of frames: they would cross the
  // middle one and fold the sweep, so the rail keeps only its three main frames.
  const frames: SweepFrame[] =
    lod === 2 || front - rear < 0.3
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
export function buildExteriorAccents(layout: CarLayout, tumblehome: number, roofType = 'hardtop'): MeshData {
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
  // Era-driven antenna (roof antennas only on hardtop roofs so convertibles never have a floating antenna)
  const roofSpan = layout.zRoofFront - layout.zRoofRear;
  const hasHardRoof = roofType === 'hardtop';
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
  } else if (hasHardRoof && roofSpan > 0.4 && (layout.era === 'nineties' || layout.era === 'two-thousands')) {
    // Raked 42° rear bee-sting roof antenna with teardrop pod base
    const antZ = layout.zRoofRear + Math.min(0.2, roofSpan * 0.18);
    const antY = cabinTopAt(layout, antZ) - 0.002;
    const baseFrame = createSurfaceFrame([-0.014, antY, antZ], [1, 0, 0], [0, 1, 0]);
    pieces.push(buildExtrudedOutlineMesh({ outline: [[-0.036, 0], [0.036, 0], [0.022, 0.018], [-0.028, 0.014]], frame: baseFrame, depth: 0.028, includeBack: true }));
    const whip = buildVerticalLatheMesh([[0, 0.005], [0.24, 0.003], [0.244, 0.001]], 6);
    pieces.push(translateMesh(rotateMeshEulerXYZ(whip, -0.72, 0, 0), 0, antY + 0.012, antZ - 0.01));
  } else if (hasHardRoof && roofSpan > 0.4) {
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

/** Slab that covers everything behind the front seats: it rests on the belt walls, between the seat backs and the trunk line. */
interface RearDeckCover {
  readonly zFront: number;
  readonly zRear: number;
  /** Top face of the slab, where hoops, humps and the airbox stand. */
  readonly topY: number;
  readonly mesh: MeshData;
}

/**
 * The stowed top of an open convertible (and the engine cover of the single-seater) lies behind the last seat, on the
 * belt walls, up to the trunk line: nothing sits on a seat, and the opening behind the seats is not left hollow.
 * Null when the cabin is too short to cover (no seat clearance left).
 */
export function buildRearDeckCover(layout: CarLayout, tumblehome: number): RearDeckCover | null {
  const zFront = frontSeatBackZ(layout) - 0.02;
  const zRear = layout.zCabinRearBase + 0.006;
  if (zFront - zRear < 0.12) return null;
  const half = greenhouseSideX(layout, tumblehome, layout.yBelt) + 0.04;
  const topY = layout.yBelt + 0.02;
  return { zFront, zRear, topY, mesh: buildBoxMesh([0, layout.yBelt + 0.005, (zFront + zRear) / 2], [half * 2, 0.03, zFront - zRear]) };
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

