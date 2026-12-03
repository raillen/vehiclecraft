// Cross-sections of ground.car (ADR-08, ADR-11). Every lower-body station has the same point layout, so
// doors, hood, trunk and bed are index ranges of one surface:
//   floor center, floor at well, well top, sill arc, door bottom, crease, crease top, shoulder arc,
//   T1 (greenhouse base / bed rail inner), T2 (crown / bed wall bottom), T3 (crown / bed floor mid), T4 (center top).
import { computeHoodHeightAt, rollAt, type CarLayout } from '../../../model/families/ground/car';
import type { ProfilePoint } from '../../shared/loft';

export const SILL_RADIUS = 0.04;
export const SHOULDER_RADIUS = 0.045;
const HOOD_CROWN = 0.018;

export interface LowerIndices {
  readonly doorBottom: number;
  readonly shoulderEnd: number;
  readonly greenhouseBase: number;
  readonly last: number;
}

export function lowerIndices(arcSegments: number): LowerIndices {
  const doorBottom = 4 + arcSegments;
  const shoulderEnd = doorBottom + 3 + arcSegments;
  return { doorBottom, shoulderEnd, greenhouseBase: shoulderEnd + 1, last: shoulderEnd + 4 };
}

export function halfWidthAt(layout: CarLayout, z: number, flare: number): number {
  let width = layout.halfWidth;
  const rf = layout.noseCornerRadius;
  const rr = layout.tailCornerRadius;
  if (z > layout.zNose - rf) {
    const d = z - (layout.zNose - rf);
    width = layout.halfWidth - rf + Math.sqrt(Math.max(0, rf * rf - d * d));
  } else if (z < layout.zTail + rr) {
    const d = layout.zTail + rr - z;
    width = layout.halfWidth - rr + Math.sqrt(Math.max(0, rr * rr - d * d));
  }
  for (const axle of [layout.zFrontAxle, layout.zRearAxle]) {
    const reach = layout.archRadius * 1.3;
    const d = Math.abs(z - axle);
    if (d < reach) width += flare * (0.5 + 0.5 * Math.cos((Math.PI * d) / reach));
  }
  return width;
}

/** Height of the lower edge of the side skin inside an arch (the arch curve), or the floor elsewhere. */
export function archEdgeAt(layout: CarLayout, z: number, axle: number): number {
  const d = Math.min(Math.abs(z - axle), layout.archRadius - 1e-6);
  return Math.max(layout.yFloor, layout.wheel.tireRadius + Math.sqrt(layout.archRadius ** 2 - d * d));
}

/** Top centerline of the lower body at z, including the nose and tail rolls and the sedan deck. */
export function lowerTopAt(layout: CarLayout, z: number): number {
  const base = z < layout.zCabinRearBase ? layout.yBelt : computeHoodHeightAt(layout, z);
  return base - rollAt(layout.zNose - z, layout.noseRoll) - rollAt(z - layout.zTail, layout.tailRoll);
}

export function lowerFloorAt(layout: CarLayout, z: number): number {
  return layout.yFloor + rollAt(layout.zNose - z, layout.chinRoll) + rollAt(z - layout.zTail, 0.06);
}

function arcPoints(cx: number, cy: number, radius: number, from: number, to: number, segments: number): ProfilePoint[] {
  return Array.from({ length: segments + 1 }, (_, k): ProfilePoint => {
    const a = from + ((to - from) * k) / segments;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  });
}

/** Ascending y values with at least `gap` between them, squeezed evenly when there is no room. */
function ascending(values: readonly number[], low: number, high: number, gap: number): number[] {
  const result: number[] = [];
  let previous = low;
  values.forEach((value, index) => {
    const remaining = values.length - index;
    const ceiling = high - gap * remaining;
    const next = Math.min(Math.max(value, previous + gap), Math.max(previous + gap * 0.25, ceiling));
    result.push(next);
    previous = next;
  });
  return result;
}

export interface SectionOptions {
  readonly sideBottom: number;
  readonly flare: number;
  readonly arcSegments: number;
  /** Pickup bed zone: the top becomes a U (rail, inner wall, floor). */
  readonly bed: boolean;
  /** Inside the rear arch the bed floor rises over the wheel tub. */
  readonly bedTubTop: number | null;
}

export function lowerSection(layout: CarLayout, z: number, options: SectionOptions): ProfilePoint[] {
  const hw = halfWidthAt(layout, z, options.flare);
  const bed = options.bed && layout.bed ? layout.bed : null;
  const yTop = bed ? bed.yRail : lowerTopAt(layout, z);
  const yFloor = lowerFloorAt(layout, z);
  const yShoulder = yTop - (bed ? 0 : HOOD_CROWN);
  const wellX = Math.min(layout.halfTrack - layout.wheel.tireWidth / 2 - 0.04, hw - SILL_RADIUS - 0.01);
  const sideBottom = Math.max(options.sideBottom, yFloor);
  const sillTop = sideBottom + SILL_RADIUS;
  const sideTop = Math.max(sillTop + 0.02, yShoulder - SHOULDER_RADIUS);
  const creaseY = layout.yBelt - 0.17;
  const [doorBottom, crease, creaseTop] = ascending([layout.yFloor + 0.12, creaseY, creaseY + 0.06], sillTop, sideTop, 0.004) as [number, number, number];
  const shoulder = arcPoints(hw - SHOULDER_RADIUS, sideTop, SHOULDER_RADIUS, 0, Math.PI / 2, options.arcSegments).map(
    ([x, y]): ProfilePoint => [x, Math.min(y, yShoulder)],
  );
  const shoulderEndX = hw - SHOULDER_RADIUS;
  let top: ProfilePoint[];
  if (bed) {
    const inner = hw - bed.wall;
    const wallBottom = options.bedTubTop !== null ? Math.max(bed.yFloor, options.bedTubTop) : bed.yFloor;
    const midX = Math.min(inner * 0.5, wellX - 0.02);
    top = [[inner, yTop], [inner, wallBottom], [midX, options.bedTubTop !== null ? wallBottom : bed.yFloor], [0, bed.yFloor]];
  } else {
    const baseX = Math.min(layout.halfWidth - layout.greenhouseInset, shoulderEndX - 0.012);
    top = [[baseX, yTop - HOOD_CROWN * 0.6], [baseX * 0.6, yTop - HOOD_CROWN * 0.22], [baseX * 0.3, yTop - HOOD_CROWN * 0.05], [0, yTop]];
  }
  return [
    [0, yFloor],
    [wellX, yFloor],
    [wellX, sideBottom],
    ...arcPoints(hw - SILL_RADIUS, sillTop, SILL_RADIUS, -Math.PI / 2, 0, options.arcSegments),
    [hw, doorBottom],
    [hw + layout.creaseDepth, crease],
    [hw, creaseTop],
    ...shoulder,
    ...top,
  ];
}

/** Plane of the greenhouse side: half width as a function of height (tumblehome). */
export function greenhouseSideX(layout: CarLayout, tumblehome: number, y: number): number {
  const base = layout.halfWidth - layout.greenhouseInset;
  const roof = base * (1 - tumblehome);
  return base + ((roof - base) * (y - layout.yBelt)) / (layout.yRoof - layout.yBelt);
}

export function windshieldZAt(layout: CarLayout, y: number): number {
  return layout.zCowl - (y - layout.yBelt) * Math.tan(layout.windshieldRakeRadians);
}

export function rearZAt(layout: CarLayout, y: number): number {
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  if (y <= vertical) return layout.zCabinRearBase;
  return layout.zCabinRearBase + (y - vertical) * Math.tan(layout.rearAngleRadians);
}

export function cabinTopAt(layout: CarLayout, z: number): number {
  const fromWindshield = layout.yBelt + (layout.zCowl - z) / Math.tan(layout.windshieldRakeRadians);
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const fromRear = vertical + (z - layout.zCabinRearBase) / Math.tan(layout.rearAngleRadians);
  return Math.max(layout.yBelt, Math.min(layout.yRoof, fromWindshield, fromRear));
}

/** Greenhouse section: [belt point, side top (arc start), …roof corner arc…, center]. */
export function cabinSection(layout: CarLayout, tumblehome: number, yTop: number, arcSegments: number): ProfilePoint[] {
  const radius = Math.min(layout.roofCornerRadius, (yTop - layout.yBelt) * 0.5);
  const sideTopY = yTop - radius;
  const cornerX = greenhouseSideX(layout, tumblehome, sideTopY) - radius;
  return [
    [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
    ...arcPoints(cornerX, sideTopY, radius, 0, Math.PI / 2, arcSegments),
    [0, yTop],
  ];
}
