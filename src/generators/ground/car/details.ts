// Family-owned details of ground.car: sculpted wrap-around bumpers, trapezoidal grille with emblem,
// plates, aerodynamic mirrors, contoured door handles, cladding, liners, wipers, antenna and roof extras.
// Parts on movable panels carry the panel's attach group and node origin.
import { mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../model/families/ground/car';
import { buildLatheMesh } from '../../shared/lathe';
import { buildStationLoftMesh, type LoftStation, type ProfilePoint } from '../../shared/loft';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, roundedRectOutline, type OutlinePoint } from '../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../shared/sweep';
import { cabinSection, cabinTopAt, greenhouseSideX, halfWidthAt, lowerTopAt, ROOF_CROWN, roofFilletRadii } from './sections';

export const BUMPER_HEIGHT = 0.18;
export const BUMPER_BOTTOM_OFFSET = 0.055;
/** How far the bumper face stands proud of the body (meters). */
export const BUMPER_PROUD = 0.014;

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
    grilleHalfWidth: Math.max(0.11, halfWidth - lampMaxWidth - 0.026),
  };
}

// Smooth, integrated automotive bumper cross-section: flush modern integration with subtle lower chin lip.
const FRONT_BUMPER_PROFILE: readonly (readonly [number, number])[] = [
  [-0.036, 0.004],
  [0.007, 0],
  [0.012, 0.026],
  [0.014, 0.088],
  [0.012, 0.148],
  [0.002, BUMPER_HEIGHT],
  [-0.036, BUMPER_HEIGHT],
];

const REAR_BUMPER_PROFILE: readonly (readonly [number, number])[] = [
  [-0.036, 0.006],
  [0.006, 0.002],
  [0.012, 0.032],
  [0.014, 0.1],
  [0.011, 0.152],
  [0.002, BUMPER_HEIGHT],
  [-0.036, BUMPER_HEIGHT],
];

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

export function buildBumpers(layout: CarLayout, cornerSteps: number): { shells: MeshData; intakes: MeshData } {
  const front = buildPathSweepMesh({ frames: bumperFrames(layout, 1, cornerSteps), profile: FRONT_BUMPER_PROFILE, capEnds: true });
  const rear = buildPathSweepMesh({ frames: bumperFrames(layout, -1, cornerSteps), profile: REAR_BUMPER_PROFILE, capEnds: true });
  const fascia = computeFascia(layout);
  const intakePieces: MeshData[] = [];

  // Front lower central air dam + subtle chin splitter lip
  const lowerY = layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.052;
  const damW = Math.min(fascia.halfWidth * 1.38, fascia.grilleHalfWidth * 2.55);
  const frontFrame = createSurfaceFrame([0, lowerY, layout.zNose + BUMPER_PROUD - 0.003], [0, 0, 1], [0, 1, 0]);
  const damOutline: OutlinePoint[] = [
    [-damW * 0.45, -0.032],
    [damW * 0.45, -0.032],
    [damW * 0.5, 0.032],
    [-damW * 0.5, 0.032],
  ];
  intakePieces.push(buildExtrudedOutlineMesh({ outline: damOutline, frame: frontFrame, depth: 0.006 }));
  intakePieces.push(buildBoxMesh([0, layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.003, layout.zNose + 0.002], [fascia.halfWidth * 1.82, 0.014, 0.046]));

  // Side air-curtain fog pods on left & right lower corners
  const podX = fascia.halfWidth - 0.14;
  if (podX > damW * 0.5 + 0.04) {
    for (const side of [1, -1] as const) {
      const podFrame = createSurfaceFrame([side * podX, lowerY + 0.01, layout.zNose + BUMPER_PROUD - 0.006], [side * 0.12, 0, 0.99], [0, 1, 0]);
      intakePieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.15, 0.068, 0.018, 2), frame: podFrame, depth: 0.006 }));
    }
  }

  // Rear lower aerodynamic diffuser valance + vertical strakes
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const diffW = tailHalf * 1.44;
  const diffY = layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.04;
  const rearFrame = createSurfaceFrame([0, diffY, layout.zTail - BUMPER_PROUD + 0.004], [0, 0, -1], [0, 1, 0]);
  intakePieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(diffW, 0.064, 0.016, 2), frame: rearFrame, depth: 0.006 }));
  for (const frac of [-0.3, -0.1, 0.1, 0.3]) {
    intakePieces.push(buildBoxMesh([diffW * frac, diffY - 0.004, layout.zTail - BUMPER_PROUD - 0.004], [0.014, 0.052, 0.014]));
  }

  return { shells: mergeMeshes([front, rear]), intakes: mergeMeshes(intakePieces) };
}

export interface GrilleMeshes {
  readonly frame: MeshData;
  readonly insert: MeshData;
  readonly bar: MeshData | null;
}

/** Trapezoidal hexagonal automotive grille outline (wider at top for sleek modern proportions). */
function grilleOutline(width: number, height: number, inset = 0): OutlinePoint[] {
  const hw = Math.max(0.03, width / 2 - inset);
  const hh = Math.max(0.02, height / 2 - inset);
  const topW = hw;
  const botW = hw * 0.86;
  const midY = hh * 0.12;
  return [
    [-botW, -hh],
    [botW, -hh],
    [topW, midY],
    [topW * 0.94, hh],
    [-topW * 0.94, hh],
    [-topW, midY],
  ];
}

export function buildGrille(layout: CarLayout, fascia: FasciaLayout, style: string): GrilleMeshes {
  const width = fascia.grilleHalfWidth * 2.04;
  const height = Math.max(0.075, fascia.lampMaxHeight * 0.92);
  const frame = createSurfaceFrame([0, fascia.lampCenterY, layout.zNose], [0, 0, 1], [0, 1, 0]);
  const outer = grilleOutline(width, height, 0);
  const inner = grilleOutline(width, height, 0.016);
  const frameMesh = buildExtrudedOutlineMesh({ outline: outer, frame, depth: 0.018 });
  const insert = buildExtrudedOutlineMesh({ outline: inner, frame, depth: style === 'closed' ? 0.01 : 0.005, backOffset: 0.016 });

  // Central automotive emblem medallion on every grille style
  const badgeR = Math.min(0.036, height * 0.34);
  const emblemFrame = createSurfaceFrame([0, fascia.lampCenterY + height * 0.04, layout.zNose + 0.024], [0, 0, 1], [0, 1, 0]);
  const emblem = buildExtrudedOutlineMesh({ outline: ellipseOutline(badgeR * 2, badgeR * 1.8, 12), frame: emblemFrame, depth: 0.008 });

  if (style === 'slot') {
    const slats = [0.28, 0, -0.28].map((t) => buildBoxMesh([0, fascia.lampCenterY + t * height, layout.zNose + 0.022], [width * (0.9 - Math.abs(t) * 0.12), 0.012, 0.012]));
    return { frame: frameMesh, insert, bar: mergeMeshes([...slats, emblem]) };
  }
  if (style === 'bar') {
    const mainBar = buildBoxMesh([0, fascia.lampCenterY + height * 0.04, layout.zNose + 0.024], [width + fascia.lampMaxWidth * 0.55, 0.022, 0.014]);
    const upperAccent = buildBoxMesh([0, fascia.lampCenterY + height * 0.38, layout.zNose + 0.02], [width * 0.96, 0.009, 0.01]);
    return { frame: frameMesh, insert, bar: mergeMeshes([mainBar, upperAccent, emblem]) };
  }
  return { frame: frameMesh, insert, bar: emblem };
}

export interface PlateMeshes {
  readonly front: { plate: MeshData; band: MeshData };
  readonly rear: { plate: MeshData; band: MeshData };
}

/** Mercosul plates (400 × 130 mm). Rear plate center returned so the caller can attach it to the hatch. */
export function buildPlates(layout: CarLayout, rearCenter: VectorTuple): PlateMeshes {
  const plateWidth = 0.4;
  const plateHeight = 0.13;
  const outline = roundedRectOutline(plateWidth, plateHeight, 0.008, 2);
  const band = roundedRectOutline(plateWidth, 0.028, 0, 0).map(([u, v]): OutlinePoint => [u, v + plateHeight / 2 - 0.014]);
  const build = (center: VectorTuple, normal: VectorTuple): { plate: MeshData; band: MeshData } => {
    const frame = createSurfaceFrame(center, normal, [0, 1, 0]);
    return {
      plate: buildExtrudedOutlineMesh({ outline, frame, depth: 0.005 }),
      band: buildExtrudedOutlineMesh({ outline: band, frame, depth: 0.0015, backOffset: 0.005 }),
    };
  };
  return {
    front: build([0, layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.125, layout.zNose + BUMPER_PROUD - 0.001], [0, 0, 1]),
    rear: build(rearCenter, [0, 0, -1]),
  };
}

/** Aerodynamic sculpted wing mirror on the front door's A-pillar sail corner. */
export function buildMirror(layout: CarLayout, tumblehome: number, door: DoorSpan, style: string): { housing: MeshData; glass: MeshData; stalk: MeshData } {
  const side = door.side;
  const baseX = greenhouseSideX(layout, tumblehome, layout.yBelt);
  const y = layout.yBelt + 0.068;
  const z = door.zFront - 0.075;
  const classic = style === 'classic';
  const width = classic ? 0.135 : 0.165;
  const height = classic ? 0.088 : 0.095;
  const depth = classic ? 0.055 : 0.085;
  const reach = classic ? 0.095 : 0.052;
  const centerX = side * (baseX + reach + width * 0.46);

  // Swept-back aerodynamic upper painted cap (multi-point teardrop side profile)
  const capOutline: OutlinePoint[] = classic
    ? roundedRectOutline(depth, height, 0.014, 2)
    : [
        [-depth * 0.48, -height * 0.34],
        [depth * 0.45, -height * 0.42],
        [depth * 0.5, height * 0.42],
        [depth * 0.08, height * 0.52],
        [-depth * 0.42, height * 0.34],
        [-depth * 0.56, 0.02],
      ];
  const capFrame = createSurfaceFrame([centerX - width / 2, y + (classic ? 0 : 0.008), z], [1, 0, 0], [0, 1, 0]);
  const capMain = buildExtrudedOutlineMesh({ outline: capOutline, frame: capFrame, depth: width, includeBack: true });
  // Tapered outer winglet tip so the mirror reads sculpted instead of a flat cylinder extrusion
  const tipX = centerX + side * (width * 0.5);
  const tipFrame = createSurfaceFrame([tipX - (side === 1 ? 0 : 0.018), y + (classic ? 0 : 0.006), z - 0.006], [1, 0, 0], [0, 1, 0]);
  const tipOutline = capOutline.map(([u, v]): OutlinePoint => [u * 0.72, v * 0.76]);
  const tip = buildExtrudedOutlineMesh({ outline: tipOutline, frame: tipFrame, depth: 0.018, includeBack: true });
  const housing = mergeMeshes([capMain, tip]);

  // Inset reflective glass facing rearward
  const glassFrame = createSurfaceFrame([centerX, y + 0.004, z - depth * 0.46], [0, 0, -1], [0, 1, 0]);
  const glass = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.88, height * 0.78, 0.014, 2), frame: glassFrame, depth: 0.003 });

  // Sail-mount triangle + sculpted dark lower base arm
  const sailBase = buildBoxMesh([side * (baseX + 0.012), y - 0.04, z + 0.032], [0.024, 0.068, 0.095]);
  const arm = buildBoxMesh([side * (baseX + reach * 0.65), y - height * 0.34, z + 0.01], [reach + width * 0.45, 0.024, 0.046]);
  const lowerSkirt = buildBoxMesh([centerX, y - height * 0.42, z], [width * 0.92, 0.018, depth * 0.78]);
  const stalk = mergeMeshes([sailBase, arm, lowerSkirt]);
  return { housing, glass, stalk };
}

/** Ergonomic pull-grip or flush door handle aligned cleanly to the barreled door surface. */
export function buildDoorHandle(layout: CarLayout, door: DoorSpan, style: string): { handle: MeshData; recess: MeshData } {
  const z = door.zRear + 0.16;
  const y = layout.yBelt - 0.095;
  const surfaceX = halfWidthAt(layout, z, 0) - 0.006;
  const x = door.side * (surfaceX + 0.002);
  const frame = createSurfaceFrame([x, y, z], [door.side, 0, 0], [0, 1, 0]);
  const recess = buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.155, 0.044, 0.02, 2), frame, depth: 0.002 });
  if (style === 'flush') {
    const bar = buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.135, 0.022, 0.01, 2), frame, depth: 0.004, backOffset: 0.002 });
    return { handle: bar, recess };
  }
  // Real pull handle: front pivot boss + rear keylock cap + ergonomic offset grip bar
  const grip = buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.115, 0.024, 0.011, 2), frame, depth: 0.012, backOffset: 0.015 });
  const frontPost = buildBoxMesh([door.side * (surfaceX + 0.011), y, z + 0.052], [0.02, 0.024, 0.022]);
  const rearPost = buildBoxMesh([door.side * (surfaceX + 0.011), y, z - 0.052], [0.02, 0.024, 0.024]);
  return { handle: mergeMeshes([grip, frontPost, rearPost]), recess };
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

export function buildRoofRails(layout: CarLayout, tumblehome: number): MeshData {
  const x = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - 0.02;
  const front = layout.zRoofFront - 0.12;
  const rear = layout.zRoofRear + 0.12;
  const mid = (rear + front) / 2;
  const yAt = (z: number): number => cabinTopAt(layout, z) - ROOF_CROWN * 0.85;
  const frames: SweepFrame[] = [
    { point: [x, yAt(rear) + 0.02, rear], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [x, yAt(rear + 0.12) + 0.046, rear + 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [x, yAt(mid) + 0.05, mid], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [x, yAt(front - 0.12) + 0.046, front - 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [x, yAt(front) + 0.02, front], outward: [1, 0, 0], up: [0, 1, 0] },
  ];
  const rail = buildPathSweepMesh({ frames, profile: roundedRectOutline(0.028, 0.022, 0.009, 2), capEnds: true });
  const feet = [front - 0.04, mid, rear + 0.04].map((z) => buildBoxMesh([x, yAt(z) + 0.02, z], [0.032, 0.044, 0.065]));
  const left = mergeMeshes([rail, ...feet]);
  return mergeMeshes([left, mirrorMeshX(left)]);
}

/** Parked windshield wipers at the cowl + sleek roof shark-fin antenna (trim accents). */
export function buildExteriorAccents(layout: CarLayout, tumblehome: number): MeshData {
  const pieces: MeshData[] = [];
  // Twin parked windshield wipers resting along the cowl
  const cowlY = layout.yBelt + 0.016;
  const cowlZ = layout.zCowl - 0.02;
  const halfSpan = greenhouseSideX(layout, tumblehome, layout.yBelt) - layout.roofCornerRadius - 0.06;
  for (const offset of [0.06, -halfSpan * 0.72]) {
    const bladeLen = Math.min(0.46, halfSpan * 0.85);
    const arm = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [bladeLen, 0.012, 0.018]), 0.12, -0.06, 0.08);
    pieces.push(translateMesh(arm, offset + bladeLen * 0.38, cowlY, cowlZ));
  }
  // Roof shark-fin antenna near the rear centerline of the roof
  const roofSpan = layout.zRoofFront - layout.zRoofRear;
  if (roofSpan > 0.4) {
    const finZ = layout.zRoofRear + Math.min(0.22, roofSpan * 0.2);
    const finY = cabinTopAt(layout, finZ) - 0.002;
    const finFrame = createSurfaceFrame([-0.012, finY, finZ], [1, 0, 0], [0, 1, 0]);
    const finOutline: OutlinePoint[] = [[-0.085, 0], [0.075, 0], [0.065, 0.054], [-0.01, 0.032]];
    pieces.push(buildExtrudedOutlineMesh({ outline: finOutline, frame: finFrame, depth: 0.024, includeBack: true }));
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
