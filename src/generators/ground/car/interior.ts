// Interior of ground.car: multi-tier dashboard, instrument binnacle, infotainment display, center console
// with shifter & armrest, 3-spoke steering wheel with stalks, rearview mirror, sun visors, door cards,
// parcel shelf, floor carpet, firewall, engine bay and trunk tubs.
import { buildInnerShell, mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData } from '../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../model/families/ground/car';
import { buildLatheMesh, type LatheProfilePoint } from '../../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../../shared/panel';
import { normalizePolygon } from '../../shared/polygon';
import { cabinTopAt, greenhouseSideX, halfWidthAt, lowerTopAt, ROOF_CROWN } from './sections';

export interface InteriorMeshes {
  readonly carpet: MeshData;
  readonly trim: MeshData;
  readonly dashboard: MeshData;
  readonly screens: MeshData;
  readonly steeringWheel: MeshData;
  readonly bays: MeshData;
}

/** Inside-out box: faces point inward, so it reads as a cavity from above. */
function cavity(center: readonly [number, number, number], size: readonly [number, number, number]): MeshData {
  return buildInnerShell(buildBoxMesh(center, size), 0);
}

function torus(major: number, minor: number, segments: number): MeshData {
  const ring: LatheProfilePoint[] = Array.from({ length: 9 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    return [minor * Math.sin(a), major + minor * Math.cos(a)];
  });
  return buildLatheMesh({ profile: ring, segments });
}

/** Sculpted inner door card with padded armrest & pull pocket (rides on each movable door). */
export function buildDoorCard(layout: CarLayout, door: DoorSpan): MeshData {
  const zMid = (door.zFront + door.zRear) / 2;
  const doorLen = Math.max(0.32, Math.abs(door.zFront - door.zRear) - 0.1);
  const innerX = door.side * (halfWidthAt(layout, zMid, 0) - 0.056);
  const armrestY = layout.yBelt - 0.2;
  const panelHeight = Math.max(0.22, layout.yBelt - layout.yFloor - 0.14);
  const card = buildBoxMesh([innerX, layout.yBelt - panelHeight * 0.52, zMid], [0.024, panelHeight, doorLen]);
  const armrest = buildBoxMesh([innerX - door.side * 0.032, armrestY, zMid - 0.02], [0.058, 0.042, doorLen * 0.62]);
  const pullGrip = buildBoxMesh([innerX - door.side * 0.026, armrestY + 0.065, zMid + doorLen * 0.16], [0.036, 0.026, 0.14]);
  const speaker = buildBoxMesh([innerX - door.side * 0.014, layout.yFloor + 0.22, zMid + doorLen * 0.24], [0.012, 0.12, 0.12]);
  return mergeMeshes([card, armrest, pullGrip, speaker]);
}

export function buildInterior(layout: CarLayout, tumblehome: number, segments: number): InteriorMeshes {
  const floorY = layout.yFloor + 0.1;
  const inner = layout.halfWidth - 0.08;
  const cabinRear = layout.bed ? layout.zCabinRearBase + 0.03 : layout.rearOpening === 'trunk' ? layout.zCabinRearBase : layout.zTail + 0.08;
  const carpet = buildBoxMesh([0, floorY, (cabinRear + layout.zCowl) / 2], [inner * 2, 0.02, layout.zCowl - cabinRear - 0.02]);
  const firewall = buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCowl - 0.03], [inner * 2, layout.yBelt - floorY, 0.02]);
  const cabBack = layout.bed ? buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCabinRearBase + 0.02], [inner * 2, layout.yBelt - floorY, 0.02]) : null;

  // ---- Multi-tier sculpted dashboard ----
  const dashHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.035;
  const dashBaseZ = layout.zCowl - 0.03;
  const upperPadProfile = normalizePolygon(
    [
      [dashBaseZ, layout.yBelt + 0.015],
      [dashBaseZ - 0.34, layout.yBelt + 0.035],
      [dashBaseZ - 0.39, layout.yBelt - 0.035],
      [dashBaseZ - 0.33, layout.yBelt - 0.12],
      [dashBaseZ - 0.06, layout.yBelt - 0.14],
    ].map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  const dashFrame = createSurfaceFrame([-dashHalf, 0, 0], [1, 0, 0], [0, 1, 0]);
  const upperDash = buildExtrudedOutlineMesh({ outline: upperPadProfile, frame: dashFrame, depth: dashHalf * 2, includeBack: true });
  // Lower dash / glovebox tier recessed slightly for real knee room
  const lowerDash = buildBoxMesh([0, layout.yBelt - 0.21, dashBaseZ - 0.18], [dashHalf * 1.92, 0.15, 0.24]);
  // Driver instrument cluster binnacle hood (+X left-hand drive)
  const driverX = dashHalf * 0.5;
  const binnacleProfile = normalizePolygon(
    [
      [dashBaseZ - 0.12, layout.yBelt + 0.03],
      [dashBaseZ - 0.37, layout.yBelt + 0.095],
      [dashBaseZ - 0.4, layout.yBelt + 0.02],
      [dashBaseZ - 0.12, layout.yBelt + 0.01],
    ].map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  const binnacleFrame = createSurfaceFrame([driverX - 0.17, 0, 0], [1, 0, 0], [0, 1, 0]);
  const binnacle = buildExtrudedOutlineMesh({ outline: binnacleProfile, frame: binnacleFrame, depth: 0.34, includeBack: true });

  // Central floating infotainment display bezel + center HVAC stack
  const infotainY = layout.yBelt + 0.065;
  const infotainZ = dashBaseZ - 0.37;
  const infotainBezel = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.24, 0.135, 0.022]), 0.14, 0, 0);
  const centerStack = buildBoxMesh([0, layout.yBelt - 0.16, dashBaseZ - 0.34], [0.22, 0.26, 0.16]);

  // Raised center console tunnel running between front seats with shifter & padded armrest
  const consoleRearZ = Math.max(cabinRear + 0.35, layout.zBPillar + 0.02);
  const consoleFrontZ = dashBaseZ - 0.32;
  const consoleLen = Math.max(0.35, consoleFrontZ - consoleRearZ);
  const consoleMidZ = (consoleFrontZ + consoleRearZ) / 2;
  const consoleH = Math.max(0.18, layout.yBelt - floorY - 0.24);
  const consoleTunnel = buildBoxMesh([0, floorY + consoleH / 2 + 0.01, consoleMidZ], [0.21, consoleH, consoleLen]);
  const armrestLen = Math.min(0.32, consoleLen * 0.42);
  const armrest = buildBoxMesh([0, floorY + consoleH + 0.045, consoleRearZ + armrestLen / 2 + 0.02], [0.19, 0.065, armrestLen]);
  // Sculpted gear shifter stalk + knob
  const shiftZ = consoleFrontZ - 0.16;
  const shiftY = floorY + consoleH + 0.02;
  const shiftBoot = buildBoxMesh([0, shiftY + 0.02, shiftZ], [0.085, 0.04, 0.095]);
  const shiftStalk = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.018, 0.1, 0.018]), -0.14, 0, 0);
  const shiftKnob = buildBoxMesh([0, shiftY + 0.11, shiftZ - 0.012], [0.044, 0.046, 0.05]);
  // Air vents left/right on dashboard ends
  const ventLeft = buildBoxMesh([dashHalf - 0.08, layout.yBelt - 0.05, dashBaseZ - 0.37], [0.095, 0.048, 0.02]);
  const ventRight = mirrorMeshX(ventLeft);

  const dashboard = mergeMeshes([
    upperDash,
    lowerDash,
    binnacle,
    translateMesh(infotainBezel, 0, infotainY, infotainZ),
    centerStack,
    consoleTunnel,
    armrest,
    shiftBoot,
    translateMesh(shiftStalk, 0, shiftY + 0.065, shiftZ - 0.005),
    shiftKnob,
    ventLeft,
    ventRight,
  ]);

  // Illuminated instrument cluster & infotainment display faces
  const clusterScreen = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.28, 0.078, 0.008]), 0.16, 0, 0);
  const infotainScreen = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.215, 0.112, 0.006]), 0.14, 0, 0);
  const screens = mergeMeshes([
    translateMesh(clusterScreen, driverX, layout.yBelt + 0.04, dashBaseZ - 0.368),
    translateMesh(infotainScreen, 0, infotainY, infotainZ - 0.012),
  ]);

  // ---- 3-spoke sculpted steering wheel + column + twin stalks ----
  const wheelZ = dashBaseZ - 0.49;
  const wheelY = layout.yBelt + 0.025;
  const tilt = (-24 * Math.PI) / 180;
  const rim = rotateMeshEulerXYZ(torus(0.175, 0.018, segments), 0, (66 * Math.PI) / 180, Math.PI / 2);
  const hub = rotateMeshEulerXYZ(
    buildLatheMesh({ profile: [[-0.032, 0.056], [0.018, 0.054], [0.028, 0.032], [0.03, 0]], segments: 12 }),
    0,
    (66 * Math.PI) / 180,
    Math.PI / 2,
  );
  // 3 spokes (bottom + left + right) angled cleanly in the tilted wheel plane
  const spokeBottom = rotateMeshEulerXYZ(buildBoxMesh([0, -0.09, 0], [0.032, 0.145, 0.02]), tilt, 0, 0);
  const spokeLeft = rotateMeshEulerXYZ(buildBoxMesh([0.092, -0.01, 0], [0.13, 0.028, 0.02]), tilt, 0, -0.14);
  const spokeRight = rotateMeshEulerXYZ(buildBoxMesh([-0.092, -0.01, 0], [0.13, 0.028, 0.02]), tilt, 0, 0.14);
  const column = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.062, 0.062, 0.28]), tilt, 0, 0);
  const stalkLeft = rotateMeshEulerXYZ(buildBoxMesh([0.085, 0.01, 0.06], [0.12, 0.012, 0.012]), tilt, 0, 0.18);
  const stalkRight = rotateMeshEulerXYZ(buildBoxMesh([-0.085, 0.01, 0.06], [0.12, 0.012, 0.012]), tilt, 0, -0.18);
  const steeringWheel = mergeMeshes([
    translateMesh(rim, driverX, wheelY, wheelZ),
    translateMesh(hub, driverX, wheelY, wheelZ),
    translateMesh(spokeBottom, driverX, wheelY, wheelZ),
    translateMesh(spokeLeft, driverX, wheelY, wheelZ),
    translateMesh(spokeRight, driverX, wheelY, wheelZ),
    translateMesh(column, driverX, wheelY - 0.06, wheelZ + 0.14),
    translateMesh(stalkLeft, driverX, wheelY - 0.02, wheelZ + 0.04),
    translateMesh(stalkRight, driverX, wheelY - 0.02, wheelZ + 0.04),
  ]);

  // ---- Overhead cabin trim: rearview mirror, sun visors, pedals, and hatchback parcel shelf ----
  const trimPieces: MeshData[] = [firewall];
  if (cabBack) trimPieces.push(cabBack);
  // Interior rearview mirror suspended cleanly inside the windshield top header
  const mirrorZ = layout.zRoofFront - 0.08;
  const roofFrontY = cabinTopAt(layout, mirrorZ);
  const mirrorY = roofFrontY - ROOF_CROWN - 0.115;
  const mirrorFrame = createSurfaceFrame([0, mirrorY, mirrorZ], [0, 0, -1], [0, 1, 0]);
  trimPieces.push(
    buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.2, 0.052, 0.015, 2), frame: mirrorFrame, depth: 0.022, includeBack: true }),
    buildBoxMesh([0, mirrorY + 0.044, mirrorZ + 0.01], [0.014, 0.052, 0.016]),
  );
  // Twin sun visors tucked neatly at the windshield header
  const visorHalf = Math.min(0.36, greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - 0.06);
  if (visorHalf > 0.18) {
    const visorL = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [visorHalf * 0.78, 0.016, 0.12]), 0.25, 0, 0);
    trimPieces.push(
      translateMesh(visorL, visorHalf * 0.52, roofFrontY - ROOF_CROWN - 0.042, layout.zRoofFront - 0.07),
      translateMesh(visorL, -visorHalf * 0.52, roofFrontY - ROOF_CROWN - 0.042, layout.zRoofFront - 0.07),
    );
  }
  // Driver pedals tucked inside the footwell (rotate around local center BEFORE translating!)
  for (const px of [driverX - 0.07, driverX, driverX + 0.075]) {
    const pedal = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [0.04, 0.075, 0.014]), 0.35, 0, 0);
    trimPieces.push(translateMesh(pedal, px, floorY + 0.13, dashBaseZ - 0.14));
  }
  // Hatchback rear parcel shelf / luggage cover behind rear seat
  if (layout.rearOpening === 'hatch') {
    const shelfRear = layout.zTail + 0.14;
    const shelfFront = Math.min(layout.zBPillar - 0.55, layout.zRearAxle + 0.12);
    if (shelfFront - shelfRear > 0.15) {
      const shelfHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.06;
      trimPieces.push(buildBoxMesh([0, layout.yBelt - 0.04, (shelfFront + shelfRear) / 2], [shelfHalf * 2, 0.022, shelfFront - shelfRear]));
    }
  }

  // ---- Engine bay and trunk cavities (strictly inside sloped hoods and tapered fenders) ----
  const bayBottom = layout.yFloor + 0.16;
  const bayFrontZ = Math.max(layout.zCowl + 0.18, layout.zHoodEnd - 0.08);
  const bayTop = Math.max(
    bayBottom + 0.08,
    Math.min(lowerTopAt(layout, bayFrontZ) - 0.1, layout.yHoodFront - 0.06, layout.yBelt - 0.18),
  );
  const bayHalf = Math.max(0.2, halfWidthAt(layout, bayFrontZ, 0) - 0.14);
  const bayLen = Math.max(0.16, bayFrontZ - layout.zCowl - 0.04);
  const bays: MeshData[] = [
    cavity([0, (bayBottom + bayTop) / 2, (layout.zCowl + 0.02 + bayFrontZ) / 2], [bayHalf * 2, bayTop - bayBottom, bayLen]),
  ];
  if (layout.rearOpening === 'trunk') {
    const top = Math.min(lowerTopAt(layout, layout.zTail + layout.tailRoll) - 0.06, layout.yBelt - 0.06);
    const bottom = layout.yFloor + 0.2;
    const trunkHalf = Math.max(0.22, halfWidthAt(layout, layout.zTail + layout.tailRoll, 0) - 0.1);
    bays.push(cavity([0, (top + bottom) / 2, (layout.zTail + 0.08 + layout.zCabinRearBase) / 2], [trunkHalf * 2, Math.max(0.12, top - bottom), layout.zCabinRearBase - layout.zTail - 0.1]));
  }

  return {
    carpet,
    trim: mergeMeshes(trimPieces),
    dashboard,
    screens,
    steeringWheel,
    bays: mergeMeshes(bays),
  };
}
