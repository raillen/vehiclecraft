// Interior of ground.car: floor, firewall, dashboard, steering wheel, engine bay and trunk tubs. Seats come
// from the `seating` module. Everything here is seen through tinted glass or when a panel opens.
import { buildInnerShell, mergeMeshes, rotateMeshEulerXYZ, translateMesh } from '../../../core/geometry/mesh-math';
import type { MeshData } from '../../../model/assets/contract';
import type { CarLayout } from '../../../model/families/ground/car';
import { buildLatheMesh, type LatheProfilePoint } from '../../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, type OutlinePoint } from '../../shared/panel';
import { normalizePolygon } from '../../shared/polygon';
import { greenhouseSideX, halfWidthAt, lowerTopAt } from './sections';

export interface InteriorMeshes {
  readonly carpet: MeshData;
  readonly trim: MeshData;
  readonly dashboard: MeshData;
  readonly steeringWheel: MeshData;
  readonly bays: MeshData;
}

/** Inside-out box: faces point inward, so it reads as a cavity from above. */
function cavity(center: readonly [number, number, number], size: readonly [number, number, number]): MeshData {
  return buildInnerShell(buildBoxMesh(center, size), 0);
}

function torus(major: number, minor: number, segments: number): MeshData {
  // Clockwise circle in (x, r) so the faces point out of the tube.
  const ring: LatheProfilePoint[] = Array.from({ length: 9 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    return [minor * Math.sin(a), major + minor * Math.cos(a)];
  });
  return buildLatheMesh({ profile: ring, segments });
}

export function buildInterior(layout: CarLayout, tumblehome: number, segments: number): InteriorMeshes {
  const floorY = layout.yFloor + 0.1;
  const inner = layout.halfWidth - 0.08;
  const cabinRear = layout.bed ? layout.zCabinRearBase + 0.03 : layout.rearOpening === 'trunk' ? layout.zCabinRearBase : layout.zTail + 0.08;
  const carpet = buildBoxMesh([0, floorY, (cabinRear + layout.zCowl) / 2], [inner * 2, 0.02, layout.zCowl - cabinRear - 0.02]);
  const firewall = buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCowl - 0.03], [inner * 2, layout.yBelt - floorY, 0.02]);
  const cabBack = layout.bed ? buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCabinRearBase + 0.02], [inner * 2, layout.yBelt - floorY, 0.02]) : null;

  // Dashboard: side profile (u = backwards, v = up) extruded across the cabin.
  const dashHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.03;
  const profile = normalizePolygon(
    [[layout.zCowl - 0.03, layout.yBelt + 0.02], [layout.zCowl - 0.36, layout.yBelt + 0.05], [layout.zCowl - 0.42, layout.yBelt - 0.2], [layout.zCowl - 0.06, layout.yBelt - 0.3]].map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  const dashFrame = createSurfaceFrame([-dashHalf, 0, 0], [1, 0, 0], [0, 1, 0]);
  const dashboard = buildExtrudedOutlineMesh({ outline: profile, frame: dashFrame, depth: dashHalf * 2, includeBack: true });

  // Steering wheel on the driver side (+X, left-hand drive), tilted 25° toward the driver.
  const driverX = dashHalf * 0.5;
  const wheelZ = layout.zCowl - 0.5;
  const wheelY = layout.yBelt + 0.02;
  const rim = rotateMeshEulerXYZ(torus(0.18, 0.017, segments), 0, (65 * Math.PI) / 180, Math.PI / 2);
  const hub = rotateMeshEulerXYZ(buildLatheMesh({ profile: [[-0.03, 0.05], [0.02, 0.05], [0.025, 0]], segments: 12 }), 0, (65 * Math.PI) / 180, Math.PI / 2);
  const spoke = buildBoxMesh([0, -0.08, 0], [0.03, 0.16, 0.02]);
  const column = buildBoxMesh([driverX, wheelY - 0.09, wheelZ + 0.16], [0.05, 0.05, 0.3]);
  const steeringWheel = mergeMeshes([
    translateMesh(rim, driverX, wheelY, wheelZ),
    translateMesh(hub, driverX, wheelY, wheelZ),
    translateMesh(rotateMeshEulerXYZ(spoke, (-25 * Math.PI) / 180, 0, 0), driverX, wheelY, wheelZ),
    column,
  ]);

  // Engine bay and trunk cavities (seen when the hood or the trunk opens).
  const bayBottom = layout.yFloor + 0.16;
  const bayTop = lowerTopAt(layout, layout.zCowl) - 0.03;
  const bayHalf = halfWidthAt(layout, (layout.zCowl + layout.zHoodEnd) / 2, 0) - 0.09;
  const bays: MeshData[] = [cavity([0, (bayBottom + bayTop) / 2, (layout.zCowl + layout.zHoodEnd) / 2], [bayHalf * 2, bayTop - bayBottom, layout.zHoodEnd - layout.zCowl - 0.03])];
  if (layout.rearOpening === 'trunk') {
    const top = layout.yBelt - 0.02;
    const bottom = layout.yFloor + 0.2;
    bays.push(cavity([0, (top + bottom) / 2, (layout.zTail + 0.08 + layout.zCabinRearBase) / 2], [inner * 2, top - bottom, layout.zCabinRearBase - layout.zTail - 0.1]));
  }

  return {
    carpet,
    trim: mergeMeshes([firewall, ...(cabBack ? [cabBack] : [])]),
    dashboard,
    steeringWheel,
    bays: mergeMeshes(bays),
  };
}
