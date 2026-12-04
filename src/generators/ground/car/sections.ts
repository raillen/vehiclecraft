// Cross-sections of ground.car (ADR-08, ADR-11). Every lower-body station has the same point layout, so
// doors, hood, trunk and bed are index ranges of one surface:
//   floor center, floor at well, well top, sill arc, door bottom, crease, crease top, shoulder arc,
//   T1 (greenhouse base / bed rail inner), T2 (crown / bed wall bottom), T3 (crown / bed floor mid), T4 (center top).
import { computeHoodHeightAt, rollAt, type CarLayout } from '../../../model/families/ground/car';
import type { ProfilePoint } from '../../shared/loft';

export const SILL_RADIUS = 0.048;
export const SHOULDER_RADIUS = 0.028;
export const ROOF_CROWN = 0.02;
const HOOD_CROWN = 0.034;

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
  // Automotive plan-view taper: nose narrows gracefully forward, tail tapers subtly without undercutting greenhouse.
  const noseTaperFactor =
    layout.noseShape === 'aero-formula'
      ? 0.24
      : layout.noseShape === 'wedge'
        ? 0.052
        : layout.noseShape === 'boxy' || layout.noseShape === 'vintage-brass'
          ? 0.012
          : 0.034;
  if (z > layout.zCowl) {
    const t = Math.min(1, (z - layout.zCowl) / Math.max(0.2, layout.zNose - layout.zCowl));
    width -= layout.halfWidth * noseTaperFactor * t * t;
  }
  const tailTaperFactor = layout.bodyStyle === 'pickup' || layout.noseShape === 'boxy' ? 0.008 : 0.012;
  if (z < layout.zRearAxle) {
    const t = Math.min(1, (layout.zRearAxle - z) / Math.max(0.2, layout.zRearAxle - layout.zTail));
    width -= layout.halfWidth * tailTaperFactor * t * t;
  }
  const rf = layout.noseCornerRadius;
  const rr = layout.tailCornerRadius;
  if (z > layout.zNose - rf) {
    const d = z - (layout.zNose - rf);
    width -= rf - Math.sqrt(Math.max(0, rf * rf - d * d));
  } else if (z < layout.zTail + rr) {
    const d = layout.zTail + rr - z;
    width -= rr - Math.sqrt(Math.max(0, rr * rr - d * d));
  }
  for (const axle of [layout.zFrontAxle, layout.zRearAxle]) {
    const reach = layout.archRadius * 1.32;
    const d = Math.abs(z - axle);
    if (d < reach) width += flare * (0.5 + 0.5 * Math.cos((Math.PI * d) / reach));
  }
  return Math.max(0.24, width);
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
  return layout.yFloor + rollAt(layout.zNose - z, layout.chinRoll) + rollAt(z - layout.zTail, 0.065);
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

/** Outer taillamp socket max width on the rear fascia (leaves a wide central trunk/liftgate portal). */
export function rearTaillampMaxWidth(layout: CarLayout): number {
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  return Math.min(0.20, tailHalf * 0.25);
}

/** Half-width of the central rear trunk / hatchback liftgate portal between the fixed outer taillamps. */
export function rearPortalHalfWidth(layout: CarLayout): number {
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const greenhouseBaseX = layout.halfWidth - layout.greenhouseInset;
  const raw = tailHalf - rearTaillampMaxWidth(layout) - 0.022;
  return Math.max(0.26, Math.min(greenhouseBaseX - 0.02, raw));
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
  const hoodT = z > layout.zCowl ? Math.min(1, (z - layout.zCowl) / Math.max(0.2, layout.zNose - layout.zCowl)) : 0;
  const crown = bed ? 0 : HOOD_CROWN * Math.sin(Math.PI * hoodT) * Math.min(1, Math.max(0.2, (yTop - yFloor) / 0.48));
  const yShoulder = yTop - crown;
  const sideBottom = Math.max(options.sideBottom, yFloor);
  const availH = Math.max(0.04, yShoulder - sideBottom);
  const eraShoulderScale = layout.era === 'eighties' ? 0.62 : layout.era === 'modern' ? 0.7 : layout.era === 'two-thousands' ? 0.86 : 1.0;
  const sillR = Math.min(SILL_RADIUS * (layout.era === 'eighties' ? 0.72 : 1), availH * 0.2);
  const shoulderR = Math.min(SHOULDER_RADIUS * eraShoulderScale, availH * 0.22);
  const sillTop = sideBottom + sillR;
  const sideTop = Math.max(sillTop + 0.02, yShoulder - shoulderR);

  // Smooth automotive rocker tuck-in & body-side barreling (independent of bed.yRail so cab/bed seam shares exact X).
  const refSideTop = Math.max(sillTop + 0.02, lowerTopAt(layout, z) - crown - shoulderR);
  const barrel = Math.min(1, Math.max(0, (refSideTop - sillTop - 0.08) / 0.18));
  const tuckScale = layout.era === 'eighties' ? 0.65 : layout.era === 'modern' ? 1.15 : 1.0;
  const isChannel = layout.creaseDepth < 0;
  const sillHw = Math.max(0.18, hw - (isChannel ? 0.032 : 0.024) * barrel * tuckScale);
  const lowerDoorHw = Math.max(0.18, hw - (isChannel ? 0.024 : 0.014) * barrel * tuckScale);
  const creaseOutX = hw;
  const effectiveCrease = isChannel ? 0.018 : layout.creaseDepth > 0 ? layout.creaseDepth : 0.003;
  const midInX = Math.max(0.18, hw - effectiveCrease * barrel);
  const shoulderHw = Math.max(0.18, midInX - 0.002 * barrel);

  const wellX = Math.min(layout.halfTrack - layout.wheel.tireWidth / 2 - 0.035, sillHw - sillR - 0.01);
  const creaseY = layout.yBelt - 0.16;
  const [doorBottom, crease, creaseTop] = ascending([layout.yFloor + 0.13, creaseY, creaseY + 0.065], sillTop, sideTop, 0.004) as [number, number, number];
  const shoulder = arcPoints(shoulderHw - shoulderR, sideTop, shoulderR, 0, Math.PI / 2, options.arcSegments).map(
    ([x, y]): ProfilePoint => [x, Math.min(y, yShoulder)],
  );
  const shoulderEndX = shoulderHw - shoulderR;

  let top: ProfilePoint[];
  if (bed) {
    const inner = hw - bed.wall;
    const wallBottom = options.bedTubTop !== null ? Math.max(bed.yFloor, options.bedTubTop) : bed.yFloor;
    const midX = Math.min(inner * 0.5, wellX - 0.02);
    top = [[inner, yTop], [inner, wallBottom], [midX, options.bedTubTop !== null ? wallBottom : bed.yFloor], [0, bed.yFloor]];
  } else {
    // Keep baseX strictly monotone inward from shoulderEndX while landing on exact greenhouseSideX(yBelt) along cabin.
    // On the rear deck (z <= zCowl), place T2 (index greenhouseBase + 1) at rearPortalHalfWidth so the trunk/hatch deck
    // and fixed outer rear fender top split at the exact same X coordinate as the vertical rear portal between taillamps.
    const greenhouseBaseX = layout.halfWidth - layout.greenhouseInset;
    const baseX = Math.max(0.05, Math.min(greenhouseBaseX, shoulderEndX - 0.002));
    const portalHalf = rearPortalHalfWidth(layout);
    const p1X = z <= layout.zCowl ? Math.min(baseX - 0.012, Math.max(0.14, portalHalf)) : baseX * 0.68;
    const p2X = p1X * 0.5;
    top = [
      [baseX, yTop - crown * 0.72],
      [p1X, yTop - crown * 0.3],
      [p2X, yTop - crown * 0.07],
      [0, yTop],
    ];
  }
  return [
    [0, yFloor],
    [wellX, yFloor],
    [wellX, sideBottom],
    ...arcPoints(sillHw - sillR, sillTop, sillR, -Math.PI / 2, 0, options.arcSegments),
    [lowerDoorHw, doorBottom],
    [creaseOutX, crease],
    [midInX, creaseTop],
    ...shoulder,
    ...top,
  ];
}

/** Plane of the greenhouse side: half width as a function of height (tumblehome). */
export function greenhouseSideX(layout: CarLayout, tumblehome: number, y: number): number {
  const base = layout.halfWidth - layout.greenhouseInset;
  const roof = base * (1 - tumblehome);
  const t = Math.max(0, Math.min(1, (y - layout.yBelt) / Math.max(1e-6, layout.yRoof - layout.yBelt)));
  // Keep linear tumblehome so planar window glazing aligns cleanly with zero Z-fighting.
  return base + (roof - base) * t;
}

/** Gentle longitudinal roof arch drop at zRoofFront/zRoofRear (peaks at exact layout.yRoof at roof midpoint). */
export function roofArchDrop(layout: CarLayout): number {
  const roofHalfSpan = Math.max(0.05, (layout.zRoofFront - layout.zRoofRear) / 2);
  const eraScale = layout.era === 'eighties' ? 0.42 : layout.era === 'modern' ? 1.2 : layout.era === 'two-thousands' ? 1.05 : 1.0;
  const baseDrop = (layout.noseShape === 'boxy' && layout.rearShape === 'upright' ? 0.005 : 0.022) * eraScale;
  return Math.min(baseDrop, roofHalfSpan * 0.05, (layout.yRoof - layout.yBelt) * 0.065);
}

/** C1 quadratic fillet half-widths around zRoofFront and zRoofRear for smooth modern hatchback roof arches. */
export function roofFilletRadii(layout: CarLayout): { readonly front: number; readonly rear: number } {
  const roofSpan = Math.max(0.05, layout.zRoofFront - layout.zRoofRear);
  const wsSpan = Math.max(0.05, layout.zCowl - layout.zRoofFront);
  const rearSpan = Math.max(0.02, layout.zRoofRear - layout.zCabinRearBase);
  const eraFillet = layout.era === 'eighties' ? 0.45 : layout.era === 'modern' ? 1.05 : 1.0;
  const target = (layout.noseShape === 'boxy' && layout.rearShape === 'upright' ? 0.035 : 0.115) * eraFillet;
  return {
    front: Math.min(target, roofSpan * 0.22, wsSpan * 0.2),
    rear: Math.min(target, roofSpan * 0.22, rearSpan * 0.26),
  };
}

function unroundedRoofY(layout: CarLayout, z: number): number {
  const drop = roofArchDrop(layout);
  const yCorner = layout.yRoof - drop;
  if (z >= layout.zRoofFront) {
    const span = Math.max(1e-5, layout.zCowl - layout.zRoofFront);
    const t = Math.max(0, Math.min(1, (layout.zCowl - z) / span));
    return layout.yBelt + (yCorner - layout.yBelt) * t;
  }
  if (z <= layout.zRoofRear) {
    const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
    const span = Math.max(1e-5, layout.zRoofRear - layout.zCabinRearBase);
    const t = Math.max(0, Math.min(1, (z - layout.zCabinRearBase) / span));
    return vertical + (yCorner - vertical) * t;
  }
  const mid = (layout.zRoofFront + layout.zRoofRear) / 2;
  const half = Math.max(1e-5, (layout.zRoofFront - layout.zRoofRear) / 2);
  const u = (z - mid) / half;
  return layout.yRoof - drop * u * u;
}

/** Exact cabin roof centerline height at z: smooth C1-filleted concave roof arch + straight windshield & hatch planes. */
export function cabinTopAt(layout: CarLayout, z: number): number {
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const yCorner = layout.yRoof - roofArchDrop(layout);
  if (rF > 1e-4 && z > layout.zRoofFront - rF && z < layout.zRoofFront + rF) {
    const t = (z - (layout.zRoofFront - rF)) / (2 * rF);
    const y0 = unroundedRoofY(layout, layout.zRoofFront - rF);
    const y2 = unroundedRoofY(layout, layout.zRoofFront + rF);
    return (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * yCorner + t * t * y2;
  }
  if (rR > 1e-4 && z > layout.zRoofRear - rR && z < layout.zRoofRear + rR) {
    const t = (z - (layout.zRoofRear - rR)) / (2 * rR);
    const y0 = unroundedRoofY(layout, layout.zRoofRear - rR);
    const y2 = unroundedRoofY(layout, layout.zRoofRear + rR);
    return (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * yCorner + t * t * y2;
  }
  return unroundedRoofY(layout, z);
}

export function windshieldZAt(layout: CarLayout, y: number): number {
  const yCorner = layout.yRoof - roofArchDrop(layout);
  const t = (y - layout.yBelt) / Math.max(1e-5, yCorner - layout.yBelt);
  return layout.zCowl - t * (layout.zCowl - layout.zRoofFront);
}

export function rearZAt(layout: CarLayout, y: number): number {
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  if (y <= vertical) return layout.zCabinRearBase;
  const yCorner = layout.yRoof - roofArchDrop(layout);
  const t = (y - vertical) / Math.max(1e-5, yCorner - vertical);
  return layout.zCabinRearBase + t * (layout.zRoofRear - layout.zCabinRearBase);
}

/** Exact Y of the bottom of the cant-rail arc (`cabinSection(...)[1][1]`) for a given roof centerline height `yTop`. */
export function cabinSideTopY(layout: CarLayout, yTop: number): number {
  const fullHeight = Math.max(0.08, layout.yRoof - layout.yBelt);
  const heightSpan = Math.max(0, yTop - layout.yBelt);
  const t = Math.min(1, heightSpan / fullHeight);
  const crown = Math.min(ROOF_CROWN * t, heightSpan * 0.14);
  const yCantTop = yTop - crown;
  // Scale cant-rail radius linearly with heightSpan so cabinSideTopY(z) is strictly concave everywhere (straight on A/C pillars).
  const radius = Math.min(layout.roofCornerRadius * t, Math.max(0, (yCantTop - layout.yBelt) * 0.48));
  return yCantTop - radius;
}

/**
 * Greenhouse section: [belt point, side top (arc start), …roof corner arc…, roof crown mid / inner glass edge, center].
 * When `rearPortalHalf` and `rearBlend > 0` are provided (on the hatchback rear slope), the inner C-pillar cant-rail seam
 * (`index = arcSegments + 1`) lands at `rearPortalHalf` at the beltline (matching the lower rear portal width with zero step)
 * and `index = arcSegments + 2` forms a 5.6 cm wide painted liftgate side pillar framing the rear glass.
 */
export function cabinSection(
  layout: CarLayout,
  tumblehome: number,
  yTop: number,
  arcSegments: number,
  rearPortalHalf?: number,
  rearBlend = 0,
): ProfilePoint[] {
  const fullHeight = Math.max(0.08, layout.yRoof - layout.yBelt);
  const heightSpan = Math.max(0, yTop - layout.yBelt);
  const t = Math.min(1, heightSpan / fullHeight);
  const crown = Math.min(ROOF_CROWN * t, heightSpan * 0.14);
  const yCantTop = yTop - crown;
  const radius = Math.min(layout.roofCornerRadius * t, Math.max(0, (yCantTop - layout.yBelt) * 0.48));
  const sideTopY = yCantTop - radius;
  const sideTopX = greenhouseSideX(layout, tumblehome, sideTopY);
  const stdCornerX = Math.max(0.04, sideTopX - radius);

  if (rearPortalHalf === undefined || rearBlend <= 1e-5) {
    return [
      [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
      ...arcPoints(stdCornerX, sideTopY, radius, 0, Math.PI / 2, arcSegments),
      [stdCornerX * 0.5, yTop - crown * 0.25],
      [0, yTop],
    ];
  }

  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const yCorner = layout.yRoof - roofArchDrop(layout);
  const tSlope = Math.max(0, Math.min(1, (yTop - vertical) / Math.max(1e-5, yCorner - vertical)));
  const roofCantTop = yCorner - ROOF_CROWN;
  const roofRadius = Math.min(layout.roofCornerRadius, Math.max(0, (roofCantTop - layout.yBelt) * 0.48));
  const roofCornerX = Math.max(0.04, greenhouseSideX(layout, tumblehome, roofCantTop - roofRadius) - roofRadius);
  const baseOuterX = Math.min(greenhouseSideX(layout, tumblehome, layout.yBelt), rearPortalHalf);
  const rearOuterX = Math.min(stdCornerX, baseOuterX + (roofCornerX - baseOuterX) * tSlope);
  const xOuter = stdCornerX + (rearOuterX - stdCornerX) * rearBlend;
  const xSpan = Math.max(0, sideTopX - xOuter);
  const cantArc: ProfilePoint[] = Array.from({ length: arcSegments + 1 }, (_, k): ProfilePoint => {
    const a = (k / arcSegments) * (Math.PI / 2);
    return [xOuter + xSpan * Math.cos(a), sideTopY + radius * Math.sin(a)];
  });
  const pillarWidth = Math.min(0.056, xOuter * 0.22);
  const rearWinX = Math.max(0.12, xOuter - pillarWidth);
  const xMid = stdCornerX * 0.5 + (rearWinX - stdCornerX * 0.5) * rearBlend;
  const uMid = xMid / Math.max(1e-4, xOuter);
  const yMid = yTop - crown * (0.25 * (1 - rearBlend) + uMid * 0.85 * rearBlend);
  return [
    [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
    ...cantArc,
    [xMid, yMid],
    [0, yTop],
  ];
}
