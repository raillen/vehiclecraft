// Family-owned details of ground.car: bumpers, grille, plates, mirrors, door seams, liners, roof extras.
import { mergeMeshes, mirrorMeshX, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData } from '../../../model/assets/contract';
import type { CarLayout } from '../../../model/families/ground/car';
import { buildLatheMesh } from '../../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../../shared/panel';
import { greenhouseSideX, halfWidthAt, type CabinSplits } from './body';

export const BUMPER_HEIGHT = 0.2;
export const BUMPER_DEPTH = 0.1;
export const BUMPER_BOTTOM_OFFSET = 0.08;

/** Front fascia geometry shared by grille and headlamp sockets. */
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
  const lampMaxHeight = Math.max(0.06, Math.min(0.2, layout.yHoodFront - bumperTop - 0.06));
  const lampMaxWidth = Math.min(0.36, halfWidth * 0.5);
  return {
    halfWidth,
    lampCenterY: layout.yHoodFront - lampMaxHeight / 2 - 0.03,
    lampMaxWidth,
    lampMaxHeight,
    lampCenterX: halfWidth - lampMaxWidth / 2 - 0.03,
    grilleHalfWidth: Math.max(0.08, halfWidth - lampMaxWidth - 0.06),
  };
}

/** Rounded-profile bar extruded along X, centered on (0, centerY, centerZ). */
function buildBumperMesh(width: number, centerY: number, centerZ: number): MeshData {
  const frame = createSurfaceFrame([-width / 2, 0, 0], [1, 0, 0], [0, 1, 0]);
  // Frame right = −Z, so outline u = −z.
  const outline = roundedRectOutline(BUMPER_DEPTH, BUMPER_HEIGHT, 0.045, 3).map(([u, v]): OutlinePoint => [u - centerZ, v + centerY]);
  return buildExtrudedOutlineMesh({ outline, frame, depth: width, includeBack: true });
}

export function buildBumpers(layout: CarLayout): MeshData {
  const centerY = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT / 2;
  const front = buildBumperMesh(halfWidthAt(layout, layout.zNose, 0) * 2 + 0.08, centerY, layout.zNose + 0.01);
  const rear = buildBumperMesh(halfWidthAt(layout, layout.zTail, 0) * 2 + 0.08, centerY, layout.zTail - 0.01);
  return mergeMeshes([front, rear]);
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

export function buildPlates(layout: CarLayout): { plate: MeshData; band: MeshData } {
  const bumperCenterY = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT / 2;
  const plateWidth = 0.4;
  const plateHeight = 0.13;
  const outline = roundedRectOutline(plateWidth, plateHeight, 0.01, 2);
  const band = roundedRectOutline(plateWidth, 0.03, 0, 0).map(([u, v]): OutlinePoint => [u, v + plateHeight / 2 - 0.015]);
  const frontFrame = createSurfaceFrame([0, bumperCenterY, layout.zNose + 0.01 + BUMPER_DEPTH / 2], [0, 0, 1], [0, 1, 0]);
  const rearY = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT + plateHeight / 2 + 0.04;
  const rearFrame = createSurfaceFrame([0, rearY, layout.zTail], [0, 0, -1], [0, 1, 0]);
  return {
    plate: mergeMeshes([
      buildExtrudedOutlineMesh({ outline, frame: frontFrame, depth: 0.004 }),
      buildExtrudedOutlineMesh({ outline, frame: rearFrame, depth: 0.004 }),
    ]),
    band: mergeMeshes([
      buildExtrudedOutlineMesh({ outline: band, frame: frontFrame, depth: 0.001, backOffset: 0.004 }),
      buildExtrudedOutlineMesh({ outline: band, frame: rearFrame, depth: 0.001, backOffset: 0.004 }),
    ]),
  };
}

export function buildMirrors(layout: CarLayout, tumblehome: number): { housing: MeshData; stalk: MeshData } {
  const x = greenhouseSideX(layout, tumblehome, layout.yBelt) + 0.12;
  const y = layout.yBelt + 0.1;
  const z = layout.zCowl - 0.14;
  const housing = buildBoxMesh([x, y, z], [0.16, 0.1, 0.09], 0.5);
  const stalk = buildBoxMesh([x - 0.09, y - 0.04, z + 0.01], [0.06, 0.025, 0.04], 0.5);
  return { housing: mergeMeshes([housing, mirrorMeshX(housing)]), stalk: mergeMeshes([stalk, mirrorMeshX(stalk)]) };
}

/** Dark panel gaps and handles on the lower body side (vertical seams only). */
export function buildDoorTrim(layout: CarLayout, splits: CabinSplits): MeshData {
  const x = layout.halfWidth + 0.0015;
  const yBottom = layout.yFloor + 0.07;
  const height = layout.yBelt - yBottom - 0.01;
  const frontEdge = Math.min(layout.zCowl - 0.02, layout.zFrontAxle - layout.archRadius - 0.05);
  const rearClamp = layout.zRearAxle + layout.archRadius + 0.04;
  const seamZ = [frontEdge, Math.max(rearClamp, splits.doorSplitZ)];
  if (splits.quarterSplitZ !== null) seamZ.push(Math.max(rearClamp, splits.quarterSplitZ));
  const pieces: MeshData[] = [];
  for (const z of seamZ) pieces.push(buildBoxMesh([x, yBottom + height / 2, z], [0.003, height, 0.006]));
  const handleZ = [Math.max(rearClamp, splits.doorSplitZ) - 0.14];
  if (splits.quarterSplitZ !== null) handleZ.push(Math.max(rearClamp, splits.quarterSplitZ) - 0.14);
  for (const z of handleZ) pieces.push(buildBoxMesh([x + 0.006, layout.yBelt - 0.08, z], [0.012, 0.025, 0.12]));
  const left = mergeMeshes(pieces);
  return mergeMeshes([left, mirrorMeshX(left)]);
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
  const length = front - rear;
  const centerZ = (front + rear) / 2;
  const rail = buildBoxMesh([x, layout.yRoof + 0.055, centerZ], [0.03, 0.025, length]);
  const feet = [front - 0.03, rear + 0.03].map((z) => buildBoxMesh([x, layout.yRoof + 0.025, z], [0.03, 0.05, 0.05]));
  const left = mergeMeshes([rail, ...feet]);
  return mergeMeshes([left, mirrorMeshX(left)]);
}

export function buildSpoiler(layout: CarLayout, tumblehome: number, style: string): MeshData | null {
  const roofHalf = greenhouseSideX(layout, tumblehome, layout.yRoof) - 0.02;
  if (style === 'roof-lip') {
    return buildBoxMesh([0, layout.yRoof - 0.012, layout.zRoofRear - 0.05], [roofHalf * 2, 0.02, 0.14]);
  }
  if (style === 'wing') {
    const z = layout.zRoofRear + 0.06;
    const wing = buildBoxMesh([0, layout.yRoof + 0.085, z], [roofHalf * 1.9, 0.025, 0.2]);
    const stand = buildBoxMesh([roofHalf * 0.55, layout.yRoof + 0.04, z], [0.02, 0.075, 0.06]);
    return mergeMeshes([wing, stand, mirrorMeshX(stand)]);
  }
  return null;
}
