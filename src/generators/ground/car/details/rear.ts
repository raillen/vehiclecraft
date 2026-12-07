// Rear end of ground.car: license plates (front and rear seats) and the stowed-top deck cover.
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import { frontSeatBackZ, type CarLayout } from '../../../../model/families/ground/car';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../../../shared/panel';
import { BUMPER_BOTTOM_OFFSET, bumperBaseY, bumperHeightFor, greenhouseSideX, bumperTopY } from '../sections';
import { ERA_PLATE_FRONT_OFFSET } from '../../../../model/families/ground/car/tables';

export const PLATE_WIDTH = 0.4;
export const PLATE_HEIGHT = 0.13;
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
  const frontZ = layout.zNose + ERA_PLATE_FRONT_OFFSET[layout.era] - 0.001;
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
