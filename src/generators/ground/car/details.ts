// Family-owned details of ground.car: wrap-around bumpers, grille, plates, mirrors, handles, cladding,
// liners and roof extras. Parts on movable panels carry the panel's attach group and node origin.
import { mergeMeshes, mirrorMeshX, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../model/families/ground/car';
import { buildLatheMesh } from '../../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../shared/sweep';
import { greenhouseSideX, halfWidthAt, lowerTopAt } from './sections';

export const BUMPER_HEIGHT = 0.2;
export const BUMPER_BOTTOM_OFFSET = 0.08;
/** How far the bumper face stands proud of the body (meters). */
export const BUMPER_PROUD = 0.065;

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
  const lampMaxHeight = Math.max(0.06, Math.min(0.2, fasciaTop - bumperTop - 0.05));
  const lampMaxWidth = Math.min(0.36, halfWidth * 0.5);
  return {
    halfWidth,
    lampCenterY: fasciaTop - lampMaxHeight / 2 - 0.025,
    lampMaxWidth,
    lampMaxHeight,
    lampCenterX: halfWidth - lampMaxWidth / 2 - 0.03,
    grilleHalfWidth: Math.max(0.08, halfWidth - lampMaxWidth - 0.06),
  };
}

const BUMPER_PROFILE: readonly (readonly [number, number])[] = [
  [-0.05, 0], [0, 0], [0.022, 0.018], [0.03, 0.07], [0.028, 0.15], [0.012, 0.19], [-0.05, BUMPER_HEIGHT],
];

/** Bumper path around one end of the plan outline (front: +1, rear: −1), from side wrap to side wrap. */
function bumperFrames(layout: CarLayout, end: 1 | -1, cornerSteps: number): SweepFrame[] {
  const radius = end === 1 ? layout.noseCornerRadius : layout.tailCornerRadius;
  const zEnd = end === 1 ? layout.zNose : layout.zTail;
  const arch = end === 1 ? layout.zFrontAxle + layout.archRadius + 0.04 : layout.zRearAxle - layout.archRadius - 0.04;
  const center = zEnd - end * radius;
  // The arch clamp must never push the side wrap past the corner start, or the sweep path doubles back.
  const wrapStart = end === 1 ? Math.min(Math.max(zEnd - radius - 0.18, arch), center - 0.02) : Math.max(Math.min(zEnd + radius + 0.18, arch), center + 0.02);
  const y = layout.yFloor + BUMPER_BOTTOM_OFFSET;
  const half = layout.halfWidth;
  const frames: SweepFrame[] = [];
  const add = (x: number, z: number, ox: number, oz: number): void => {
    frames.push({ point: [x, y, z], outward: [ox, 0, oz], up: [0, 1, 0] });
  };
  add(half, wrapStart, 1, 0);
  for (let k = 0; k <= cornerSteps; k += 1) {
    const phi = (k / cornerSteps) * (Math.PI / 2);
    add(half - radius + radius * Math.cos(phi), center + end * radius * Math.sin(phi), Math.cos(phi), end * Math.sin(phi));
  }
  add(0, zEnd, 0, end);
  for (let k = cornerSteps; k >= 0; k -= 1) {
    const phi = (k / cornerSteps) * (Math.PI / 2);
    add(-(half - radius + radius * Math.cos(phi)), center + end * radius * Math.sin(phi), -Math.cos(phi), end * Math.sin(phi));
  }
  add(-half, wrapStart, -1, 0);
  return frames;
}

export function buildBumpers(layout: CarLayout, cornerSteps: number): { shells: MeshData; intakes: MeshData } {
  const front = buildPathSweepMesh({ frames: bumperFrames(layout, 1, cornerSteps), profile: BUMPER_PROFILE, capEnds: true });
  const rear = buildPathSweepMesh({ frames: bumperFrames(layout, -1, cornerSteps), profile: BUMPER_PROFILE, capEnds: true });
  const fascia = computeFascia(layout);
  const intakeY = layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.06;
  const frame = createSurfaceFrame([0, intakeY, layout.zNose + 0.03], [0, 0, 1], [0, 1, 0]);
  const intake = buildExtrudedOutlineMesh({ outline: roundedRectOutline(fascia.grilleHalfWidth * 2.2, 0.05, 0.02, 2), frame, depth: 0.004 });
  return { shells: mergeMeshes([front, rear]), intakes: intake };
}

export interface GrilleMeshes {
  readonly frame: MeshData;
  readonly insert: MeshData;
  readonly bar: MeshData | null;
}

export function buildGrille(layout: CarLayout, fascia: FasciaLayout, style: string): GrilleMeshes {
  const width = fascia.grilleHalfWidth * 2;
  const height = fascia.lampMaxHeight * 0.85;
  const frame = createSurfaceFrame([0, fascia.lampCenterY, layout.zNose], [0, 0, 1], [0, 1, 0]);
  const outer = roundedRectOutline(width, height, Math.min(0.03, height * 0.3), 3);
  const inner = roundedRectOutline(width - 0.03, height - 0.03, Math.min(0.02, height * 0.25), 3);
  const frameMesh = buildExtrudedOutlineMesh({ outline: outer, frame, depth: 0.012 });
  const insert = buildExtrudedOutlineMesh({ outline: inner, frame, depth: style === 'closed' ? 0.006 : 0.004, backOffset: 0.012 });
  if (style === 'slot') {
    const slats = [0.3, 0, -0.3].map((t) => buildBoxMesh([0, fascia.lampCenterY + t * height, layout.zNose + 0.02], [width - 0.05, 0.014, 0.012]));
    return { frame: frameMesh, insert, bar: mergeMeshes(slats) };
  }
  if (style === 'bar') {
    return { frame: frameMesh, insert, bar: buildBoxMesh([0, fascia.lampCenterY, layout.zNose + 0.024], [width + fascia.lampMaxWidth * 0.6, 0.03, 0.014]) };
  }
  return { frame: frameMesh, insert, bar: null };
}

export interface PlateMeshes {
  readonly front: { plate: MeshData; band: MeshData };
  readonly rear: { plate: MeshData; band: MeshData };
}

/** Mercosul plates (400 × 130 mm). Rear plate center returned so the caller can attach it to the hatch. */
export function buildPlates(layout: CarLayout, rearCenter: VectorTuple): PlateMeshes {
  const plateWidth = 0.4;
  const plateHeight = 0.13;
  const outline = roundedRectOutline(plateWidth, plateHeight, 0.01, 2);
  const band = roundedRectOutline(plateWidth, 0.03, 0, 0).map(([u, v]): OutlinePoint => [u, v + plateHeight / 2 - 0.015]);
  const build = (center: VectorTuple, normal: VectorTuple): { plate: MeshData; band: MeshData } => {
    const frame = createSurfaceFrame(center, normal, [0, 1, 0]);
    return {
      plate: buildExtrudedOutlineMesh({ outline, frame, depth: 0.004 }),
      band: buildExtrudedOutlineMesh({ outline: band, frame, depth: 0.001, backOffset: 0.004 }),
    };
  };
  return {
    front: build([0, layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.105, layout.zNose + BUMPER_PROUD - 0.002], [0, 0, 1]),
    rear: build(rearCenter, [0, 0, -1]),
  };
}

/** Mirror on the front door, near its front upper corner. Returns world meshes (caller attaches them). */
export function buildMirror(layout: CarLayout, tumblehome: number, door: DoorSpan, style: string): { housing: MeshData; glass: MeshData; stalk: MeshData } {
  const side = door.side;
  const baseX = greenhouseSideX(layout, tumblehome, layout.yBelt);
  const y = layout.yBelt + 0.07;
  const z = door.zFront - 0.11;
  const classic = style === 'classic';
  const width = classic ? 0.13 : 0.17;
  const height = classic ? 0.09 : 0.1;
  const depth = classic ? 0.06 : 0.09;
  const reach = classic ? 0.11 : 0.06;
  const centerX = side * (baseX + reach + width / 2);
  // Side profile (u = backwards, v = up): a teardrop for aero, a slab for classic, extruded across the width.
  const outline: OutlinePoint[] = classic
    ? roundedRectOutline(depth, height, 0.015, 2)
    : [[-depth / 2, -height / 2 + 0.01], [depth / 2, -height / 2], [depth / 2, height / 2], [-depth / 2 + 0.01, height / 2], [-depth / 2 - 0.015, 0.0]];
  const frame = createSurfaceFrame([centerX - width / 2, y, z], [1, 0, 0], [0, 1, 0]);
  const housing = buildExtrudedOutlineMesh({ outline, frame, depth: width, includeBack: true });
  const glassFrame = createSurfaceFrame([centerX, y, z - depth / 2 - 0.001], [0, 0, -1], [0, 1, 0]);
  const glass = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width - 0.02, height - 0.02, 0.012, 2), frame: glassFrame, depth: 0.002 });
  const stalkLength = reach + 0.01;
  const stalk = buildBoxMesh([side * (baseX + stalkLength / 2), y - height * 0.25, z + 0.01], [stalkLength, 0.025, 0.04]);
  return { housing, glass, stalk };
}

export function buildDoorHandle(layout: CarLayout, door: DoorSpan, style: string): { handle: MeshData; recess: MeshData } {
  const x = door.side * (layout.halfWidth + 0.002);
  const y = layout.yBelt - 0.09;
  const z = door.zRear + 0.15;
  const frame = createSurfaceFrame([x, y, z], [door.side, 0, 0], [0, 1, 0]);
  const recess = buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.15, 0.045, 0.02, 2), frame, depth: 0.001 });
  const handle =
    style === 'flush'
      ? buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.13, 0.022, 0.011, 2), frame, depth: 0.003, backOffset: 0.001 })
      : buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.13, 0.026, 0.012, 2), frame, depth: 0.022, backOffset: 0.001 });
  return { handle, recess };
}

/** Black plastic cladding: rockers along the sill and moldings following each wheel arch. */
export function buildCladding(layout: CarLayout, flare: number, style: string, segments: number): MeshData | null {
  if (style === 'none') return null;
  const pieces: MeshData[] = [];
  for (const side of [1, -1] as const) {
    const rockerFrames: SweepFrame[] = [];
    const from = layout.zRearAxle + layout.archRadius + 0.01;
    const to = layout.zFrontAxle - layout.archRadius - 0.01;
    for (let k = 0; k <= 4; k += 1) {
      const z = from + ((to - from) * k) / 4;
      rockerFrames.push({ point: [side * (halfWidthAt(layout, z, flare) - 0.004), layout.yFloor + 0.065, z], outward: [side, 0, 0], up: [0, 1, 0] });
    }
    pieces.push(buildPathSweepMesh({ frames: rockerFrames, profile: [[0, -0.05], [0.022, -0.045], [0.022, 0.04], [0, 0.048]], capEnds: true }));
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

/** Dark wheel-well liners: half cylinders over each wheel facing the axle. */
export function buildWheelLiners(layout: CarLayout, segments: number): MeshData {
  const inner = layout.halfTrack - layout.wheel.tireWidth / 2 - 0.04;
  const outer = layout.halfWidth - 0.012;
  const radius = layout.archRadius - 0.004;
  const left = buildLatheMesh({ profile: [[outer, radius], [inner, radius]], segments, startAngle: -Math.PI / 2, endAngle: Math.PI / 2 });
  const both = mergeMeshes([left, mirrorMeshX(left)]);
  const y = layout.wheel.tireRadius;
  return mergeMeshes([translateMesh(both, 0, y, layout.zFrontAxle), translateMesh(both, 0, y, layout.zRearAxle)]);
}

export function buildRoofCap(layout: CarLayout, tumblehome: number): MeshData {
  const width = (greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius) * 2;
  const length = layout.zRoofFront - layout.zRoofRear - 0.08;
  return buildBoxMesh([0, layout.yRoof + 0.002, (layout.zRoofFront + layout.zRoofRear) / 2], [width, 0.004, length], 2);
}

export function buildRoofRails(layout: CarLayout, tumblehome: number): MeshData {
  const x = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - 0.04;
  const front = layout.zRoofFront - 0.12;
  const rear = layout.zRoofRear + 0.12;
  const frames: SweepFrame[] = [rear, (rear + front) / 2, front].map((z) => ({ point: [x, layout.yRoof + 0.045, z], outward: [1, 0, 0], up: [0, 1, 0] }));
  const rail = buildPathSweepMesh({ frames, profile: roundedRectOutline(0.03, 0.022, 0.009, 2), capEnds: true });
  const feet = [front - 0.03, rear + 0.03].map((z) => buildBoxMesh([x, layout.yRoof + 0.022, z], [0.032, 0.044, 0.06]));
  const left = mergeMeshes([rail, ...feet]);
  return mergeMeshes([left, mirrorMeshX(left)]);
}

export interface SpoilerBuild {
  readonly mesh: MeshData;
  /** Panel the spoiler rides on, if any. */
  readonly attach: 'hatch' | 'trunk' | null;
}

export function buildSpoiler(layout: CarLayout, tumblehome: number, style: string): SpoilerBuild | null {
  if (style === 'none' || layout.rearOpening === 'tailgate') return null;
  const roofHalf = greenhouseSideX(layout, tumblehome, layout.yRoof) - 0.02;
  if (layout.rearOpening === 'trunk') {
    const deckHalf = layout.halfWidth - 0.12;
    const z = layout.zTail + layout.tailRoll + 0.07;
    if (style === 'roof-lip') return { mesh: buildBoxMesh([0, layout.yBelt + 0.012, z], [deckHalf * 2, 0.022, 0.12]), attach: 'trunk' };
    const wing = buildBoxMesh([0, layout.yBelt + 0.13, z + 0.02], [deckHalf * 1.9, 0.024, 0.18]);
    const stand = buildBoxMesh([deckHalf * 0.6, layout.yBelt + 0.065, z + 0.02], [0.02, 0.12, 0.06]);
    return { mesh: mergeMeshes([wing, stand, mirrorMeshX(stand)]), attach: 'trunk' };
  }
  if (style === 'roof-lip') return { mesh: buildBoxMesh([0, layout.yRoof - 0.012, layout.zRoofRear - 0.05], [roofHalf * 2, 0.02, 0.14]), attach: 'hatch' };
  const z = layout.zRoofRear + 0.06;
  const wing = buildBoxMesh([0, layout.yRoof + 0.085, z], [roofHalf * 1.9, 0.025, 0.2]);
  const stand = buildBoxMesh([roofHalf * 0.55, layout.yRoof + 0.04, z], [0.02, 0.075, 0.06]);
  return { mesh: mergeMeshes([wing, stand, mirrorMeshX(stand)]), attach: null };
}
