// Cross-sections of ground.car (ADR-08, ADR-11). Every lower-body station has the same point layout, so
// doors, hood, trunk and bed are index ranges of one surface:
//   floor center, floor at well, well top, sill arc, door bottom, crease, crease top, shoulder arc,
//   then the top, `crownSegments + 1` points: T1 (greenhouse base / bed rail inner), T2 (rear portal seam on the deck, first
//   crown point on the hood / bed wall bottom), … down to the center top (the bed's floor center) — the crown of ADR-08, emenda 5.
import { computeHoodHeightAt, effectiveCreaseDepth, ellipseRollAt, halfWidthAt, rollAt, SHOULDER_TUCK_METERS, type CarLayout } from '../../../model/families/ground/car';
import {
  ERA_BUMPER_HEIGHT_FRONT,
  ERA_BUMPER_HEIGHT_REAR,
  ERA_ROOF_CORNER_DROP_SCALE,
  ERA_ROOF_FILLET_SCALE,
  ERA_SILL_RADIUS_SCALE,
  ERA_TUCK_SCALE,
  NOSE_BUMPER_HEIGHT_SCALE,
} from '../../../model/families/ground/car/tables';
import type { ProfilePoint } from '../../shared/loft';
import { crownDrop, crownSamples, HOOD_CROWN_SHAPE, ROOF_CROWN_SHAPE } from './crown';

export const SILL_RADIUS = 0.048;
export const ROOF_CROWN = 0.02;
const HOOD_CROWN = 0.034;
/**
 * Segments of the transverse crown at full detail (ADR-08, emenda 5). They come from the sample table of `crown.ts`: at 10 the
 * hood's segments bend at most 1,33° and sit within 0,42 mm of the curve; at 6 the roof's bend 1,26° and sit within 0,34 mm.
 * Lower LODs pass fewer through `crownSegments`.
 */
export const HOOD_CROWN_SEGMENTS = 10;
export const ROOF_CROWN_SEGMENTS = 6;

// The plan outline lives with the layout (ADR-14: validation reads it too); consumers keep importing it from here.
export { halfWidthAt };

/** Height of the bumper's lower edge above the floor line (meters). */
export const BUMPER_BOTTOM_OFFSET = 0.055;

export interface LowerIndices {
  readonly doorBottom: number;
  readonly shoulderEnd: number;
  readonly greenhouseBase: number;
  readonly last: number;
}

export function lowerIndices(arcSegments: number, crownSegments = HOOD_CROWN_SEGMENTS): LowerIndices {
  const doorBottom = 4 + arcSegments;
  const shoulderEnd = doorBottom + 3 + arcSegments;
  return { doorBottom, shoulderEnd, greenhouseBase: shoulderEnd + 1, last: shoulderEnd + 1 + crownSegments };
}

/** z where the plan outline at the nose (fender offset included) reaches half width `x` (inverse of halfWidthAt over the nose corner). */
export function noseZAtHalfWidth(layout: CarLayout, x: number): number {
  let low = layout.zNose - layout.noseCornerRadius;
  let high = layout.zNose;
  if (halfWidthAt(layout, high, layout.archFlare) >= x) return high;
  for (let k = 0; k < 40; k += 1) {
    const mid = (low + high) / 2;
    if (halfWidthAt(layout, mid, layout.archFlare) >= x) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/**
 * Bumper (fascia cover) height in meters. 80s cars carried a separate ~0,17 m impact bar; from the 90s the bumper
 * grows into the whole lower fascia (~0,30 m on a modern hatch, top at ~0,55–0,62 m) and the lamps fill the band
 * between it and the hood edge. Always leaves at least 0,12 m of fascia above it for lamps or the tail panel.
 */
export function bumperHeightFor(layout: CarLayout, end: 1 | -1): number {
  const byEra = end === 1 ? ERA_BUMPER_HEIGHT_FRONT : ERA_BUMPER_HEIGHT_REAR;
  const shape = NOSE_BUMPER_HEIGHT_SCALE[layout.noseShape];
  const scale = Math.min(1.25, Math.max(0.9, layout.yRoof / 1.45));
  const top = end === 1 ? lowerTopAt(layout, layout.zNose) : lowerTopAt(layout, layout.zTail);
  const room = top - (layout.yFloor + BUMPER_BOTTOM_OFFSET) - 0.12;
  const height = Math.max(0.12, Math.min(byEra[layout.era] * shape * scale, room));
  // A rear ramp lifts the lower edge only: the top line of the bumper stays put.
  return end === 1 ? height : Math.max(0.1, height - (bumperBaseY(layout, -1) - layout.yFloor - BUMPER_BOTTOM_OFFSET));
}

/**
 * Outer x of anything built inside the body near its top (engine bay, cargo walls, wheel houses): just inboard
 * of the shoulder arc, on the flat top. Hugging halfWidthAt instead pokes through rounded shoulders.
 */
export function innerShoulderX(layout: CarLayout, z: number): number {
  return halfWidthAt(layout, z, 0) - layout.greenhouseInset - 0.004;
}

/** Top y of inner parts under the hood/deck: below the centerline by the deepest hood crown plus a margin. */
export function innerShoulderTopY(layout: CarLayout, z: number): number {
  return lowerTopAt(layout, z) - HOOD_CROWN - 0.02;
}

/**
 * Half width of the outer body skin at station z and height y, read from the real section (barrel tuck, shoulder,
 * plan rounding). Interior parts that sit behind the skin (seals, floors, bulkheads) must stay inboard of this:
 * a constant `halfWidth − k` pokes through wherever the side tucks in or the nose narrows.
 */
export function skinHalfWidthAt(layout: CarLayout, z: number, y: number): number {
  const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null });
  let outer = 0;
  for (let k = 2; k < points.length - 1; k += 1) {
    const [x0, y0] = points[k] as ProfilePoint;
    const [x1, y1] = points[k + 1] as ProfilePoint;
    if (y0 === y1 || (y0 - y) * (y1 - y) > 0) continue;
    outer = Math.max(outer, x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
  }
  return outer > 0 ? outer : halfWidthAt(layout, z, 0) - 0.05;
}

/** Height of the body's top surface at station z and half width x (shoulder arc and crown included). */
export function skinTopAt(layout: CarLayout, z: number, x: number): number {
  const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null });
  let top = -Infinity;
  for (let k = 2; k < points.length - 1; k += 1) {
    const [x0, y0] = points[k] as ProfilePoint;
    const [x1, y1] = points[k + 1] as ProfilePoint;
    if (x0 === x1 || (x0 - x) * (x1 - x) > 0) continue;
    top = Math.max(top, y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  }
  return Number.isFinite(top) ? top : lowerTopAt(layout, z);
}

/** Height where the door side stops being a wall and starts curling into the shoulder at z (start of the shoulder arc). */
export function shoulderStartAt(layout: CarLayout, z: number): number {
  const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null });
  return (points[lowerIndices(4).doorBottom + 3] as ProfilePoint)[1];
}

/** Outer half width of the lower body's belt shelf (T1, where the greenhouse base stands) at station z. */
export function beltShelfHalfWidthAt(layout: CarLayout, z: number): number {
  const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null });
  return (points[lowerIndices(4).greenhouseBase] as ProfilePoint)[0];
}

/** Narrowest skin half width over a vertical span at z (for boxes that cover the whole span). */
export function minSkinHalfWidth(layout: CarLayout, z: number, yLow: number, yHigh: number): number {
  let narrowest = Infinity;
  for (let k = 0; k <= 6; k += 1) narrowest = Math.min(narrowest, skinHalfWidthAt(layout, z, yLow + ((yHigh - yLow) * k) / 6));
  return narrowest;
}

/** Share of the fender offset the shoulder is pulled in by (full at the crease, fading out across the shoulder arc). */
const SHOULDER_FENDER_PULL = 0.75;

/** Thickness (m) of the pickup bed's side wall at station z: `bed.wall` plus the pull the fender offset puts on the shoulder. */
export function bedWallAt(layout: CarLayout, z: number): number {
  const fenderOffset = halfWidthAt(layout, z, layout.archFlare) - halfWidthAt(layout, z, 0);
  return (layout.bed?.wall ?? 0) + fenderOffset * SHOULDER_FENDER_PULL;
}

/** Height of the lower edge of the side skin inside an arch (the arch curve), or the floor elsewhere. */
export function archEdgeAt(layout: CarLayout, z: number, axle: number): number {
  const d = Math.min(Math.abs(z - axle), layout.archRadius - 1e-6);
  return Math.max(layout.yFloor, layout.wheel.tireRadius + Math.sqrt(layout.archRadius ** 2 - d * d));
}

/** Smooth onset: `slope · d` once past `ease` meters, a parabola (C1 at 0) before that. */
function easedRise(d: number, slope: number, ease: number): number {
  if (d <= 0 || slope === 0) return 0;
  return d >= ease ? slope * (d - ease / 2) : (slope * d * d) / (2 * ease);
}

/**
 * How far the sedan deck has fallen below the belt at z (ADR-14): the trunk-lid angle (DrivAerNet B) plus a crown along
 * the lid (DrivAerNet G curvature, 12 % of the lid length at +1). Never more than 0,22 m down or 0,08 m up.
 */
export function deckDropAt(layout: CarLayout, z: number): number {
  const length = Math.max(0.05, layout.zCabinRearBase - layout.zTail);
  const s = Math.max(0, layout.zCabinRearBase - z);
  const t = Math.min(1, s / length);
  const crown = layout.trunkLidCurvature * 0.12 * length * 4 * t * (1 - t);
  return Math.max(-0.08, Math.min(0.22, s * layout.trunkLidSlope - crown)) + fastbackLidDomeAt(layout, s, length);
}

/**
 * A fastback sedan's lid (ADR-20): it leaves the belt along the rear glass (same slope, no fold) and bends down to fall
 * `fastbackLidDrop` by the tail. 0 on every other body.
 */
function fastbackLidDomeAt(layout: CarLayout, s: number, length: number): number {
  if (layout.fastbackLidDrop <= 0) return 0;
  const glassSlope = rearGlassSlope(layout);
  const t = Math.min(1, s / length);
  return glassSlope * Math.min(s, length) + Math.max(0, layout.fastbackLidDrop - glassSlope * length) * t * t;
}

/** Fall per meter of the rear glass's straight part, from the roof corner to the belt; for a domed ramp, its slope at the belt. */
function rearGlassSlope(layout: CarLayout): number {
  if (layout.rearRampDome) {
    const ramp = domedRamp(layout);
    return ramp.topSlope + 2 * ramp.bend * ramp.run;
  }
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  return Math.max(0, roofCornerHeights(layout).rear - vertical) / Math.max(0.05, layout.zRoofRear - layout.zCabinRearBase);
}

/** Length (m) of the rear bumper's underside ramp: the last part of the rear overhang. */
function rampLength(layout: CarLayout): number {
  return Math.min(0.38, Math.max(0.12, (layout.zRearAxle - layout.archRadius - layout.zTail) * 0.75));
}

/**
 * Rise (m) of the underbody above the floor line at z (ADR-14): the diffuser climbs from the rear axle to the tail
 * (DrivAerNet "diffusor angle") and the bumper's underside ramps up over its last stretch ("ramp angle"). Both start
 * with a parabolic onset (no kink), together never more than 0,2 m or half the height left under the deck.
 */
export function underbodyRiseAt(layout: CarLayout, z: number): number {
  if (z >= layout.zRearAxle) return 0;
  const diffuser = easedRise(layout.zRearAxle - z, layout.diffuserSlope, 0.15);
  const ramp = easedRise(layout.zTail + rampLength(layout) - z, layout.rampSlope, 0.08);
  const room = (layout.yBelt - deckDropAt(layout, z) - layout.yFloor) * 0.5;
  return Math.min(0.2, room, diffuser + ramp);
}

/** Top centerline of the lower body at z, including the nose and tail rolls and the sedan deck. */
export function lowerTopAt(layout: CarLayout, z: number): number {
  const base = z < layout.zCabinRearBase ? layout.yBelt - deckDropAt(layout, z) : computeHoodHeightAt(layout, z);
  return base - ellipseRollAt(layout.zNose - z, layout.noseRoll, layout.noseRollDrop) - rollAt(z - layout.zTail, layout.tailRoll);
}

export function lowerFloorAt(layout: CarLayout, z: number): number {
  return layout.yFloor + underbodyRiseAt(layout, z) + rollAt(layout.zNose - z, layout.chinRoll) + rollAt(z - layout.zTail, 0.065);
}

/** Top line of the bumper at an end (unchanged by a rear ramp, which only lifts the lower edge). */
export function bumperTopY(layout: CarLayout, end: 1 | -1): number {
  return bumperBaseY(layout, end) + bumperHeightFor(layout, end);
}

/** Lower edge of the bumper at an end: the rear one rides the underbody ramp/diffuser at the tail. */
export function bumperBaseY(layout: CarLayout, end: 1 | -1): number {
  return layout.yFloor + BUMPER_BOTTOM_OFFSET + (end === 1 ? 0 : underbodyRiseAt(layout, layout.zTail + 0.02));
}

function arcPoints(cx: number, cy: number, radius: number, from: number, to: number, segments: number): ProfilePoint[] {
  return Array.from({ length: segments + 1 }, (_, k): ProfilePoint => {
    const a = from + ((to - from) * k) / segments;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  });
}

/** Ascending y values with at least `gap` between them, squeezed evenly when there is no room (last-resort guard of the upper profile). */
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

/** Clear height (m) kept between the top of the crease band and where the shoulder starts: with the 16 mm shoulder tuck it keeps that segment under 45° from the vertical. */
const MIN_CREASE_CLEARANCE_METERS = 0.02;
/** Height (m) over which the crease band eases onto that clearance instead of meeting it at a kink; below every era's nominal clearance (31 mm and up), so the doors keep their line. */
const CREASE_CLEARANCE_KNEE_METERS = 0.01;
/** Nominal heights (m): the lower door edge above the floor, the crease under the belt and the crease band's height (crease to crease top). */
const DOOR_BOTTOM_ABOVE_FLOOR_METERS = 0.13;
const CREASE_BELOW_BELT_METERS = 0.16;
const CREASE_BAND_METERS = 0.065;
/** Shortest crease band (m): the segment across it turns inward by at most the 18 mm crease depth, so it stays within 45° of the vertical. */
const MIN_CREASE_BAND_METERS = 0.022;

/** `value` held under `ceiling` with a C1 knee: untouched up to `ceiling − knee`, then it eases in and never reaches the ceiling. */
function easeUnderCeiling(value: number, ceiling: number, knee: number): number {
  const over = value - (ceiling - knee);
  return over <= 0 ? value : ceiling - knee + (over * knee) / (over + knee);
}

/**
 * Width of the fixed outer taillamp on the rear fascia. Real tail units are 250–450 mm per side, but on hatches
 * and sedans part of that sits on the lid (dossier Apêndice B.2); the fixed body keeps ≤ 0,22 m so the
 * liftgate/trunk portal — and the rear glass above it — stay as wide as on real cars.
 * shortcut: no split lamp on the lid yet; add a lid-mounted lamp socket when lights v3 lands.
 */
export function rearTaillampMaxWidth(layout: CarLayout): number {
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  return Math.min(0.22, tailHalf * 0.28) * layout.taillampWidthFrac;
}

/** Half-width of the central rear trunk / hatchback liftgate portal between the fixed outer taillamps. */
export function rearPortalHalfWidth(layout: CarLayout): number {
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  const greenhouseBaseX = layout.halfWidth - layout.greenhouseInset;
  const raw = tailHalf - rearTaillampMaxWidth(layout) - 0.022;
  return Math.max(0.26, Math.min(greenhouseBaseX - 0.02, raw));
}

export interface SectionOptions {
  readonly sideBottom: number;
  readonly arcSegments: number;
  /** Pickup bed zone: the top becomes a U (rail, inner wall, floor). */
  readonly bed: boolean;
  /** Inside the rear arch the bed floor rises over the wheel tub. */
  readonly bedTubTop: number | null;
  /** Segments of the top crown (hood, deck, bed floor), at least 3; the full-detail count when left out. */
  readonly crownSegments?: number;
}

export function lowerSection(layout: CarLayout, z: number, options: SectionOptions): ProfilePoint[] {
  // Fender arch offset (DrivAerNet E, ADR-14): full from the sill to the crease, fading out across the shoulder.
  const hw = halfWidthAt(layout, z, layout.archFlare);
  const fenderOffset = hw - halfWidthAt(layout, z, 0);
  const bed = options.bed && layout.bed ? layout.bed : null;
  const yTop = bed ? bed.yRail : lowerTopAt(layout, z);
  const yFloor = lowerFloorAt(layout, z);
  const hoodT = z > layout.zCowl ? Math.min(1, (z - layout.zCowl) / Math.max(0.2, layout.zNose - layout.zCowl)) : 0;
  const crown = bed ? 0 : HOOD_CROWN * Math.sin(Math.PI * hoodT) * Math.min(1, Math.max(0.2, (yTop - yFloor) / 0.48));
  const yShoulder = yTop - crown;
  const sideBottom = Math.max(options.sideBottom, yFloor);
  const availH = Math.max(0.04, yShoulder - sideBottom);
  const sillR = Math.min(SILL_RADIUS * ERA_SILL_RADIUS_SCALE[layout.era], availH * 0.2);
  const shoulderR = Math.min(layout.shoulderRadius, availH * 0.22);
  const sillTop = sideBottom + sillR;
  const sideTop = Math.max(sillTop + 0.02, yShoulder - shoulderR);

  // Smooth automotive rocker tuck-in & body-side barreling (independent of bed.yRail so cab/bed seam shares exact X).
  const refSideTop = Math.max(sillTop + 0.02, lowerTopAt(layout, z) - crown - shoulderR);
  const barrel = Math.min(1, Math.max(0, (refSideTop - sillTop - 0.08) / 0.18));
  // Barrel side: widest at the crease, tucking under toward the sill (~4–5 cm on modern cars) and in toward the shoulder.
  const tuckScale = ERA_TUCK_SCALE[layout.era];
  const isChannel = layout.creaseDepth < 0;
  const sillHw = Math.max(0.18, hw - (isChannel ? 0.05 : 0.042) * barrel * tuckScale);
  const lowerDoorHw = Math.max(0.18, hw - (isChannel ? 0.03 : 0.022) * barrel * tuckScale);
  const creaseOutX = hw;
  const effectiveCrease = effectiveCreaseDepth(layout.creaseDepth);
  const midInX = Math.max(0.18, hw - effectiveCrease * barrel);
  const shoulderHw = Math.max(0.18, midInX - SHOULDER_TUCK_METERS * barrel);

  const wellX = Math.min(layout.halfTrack - layout.wheel.tireWidth / 2 - 0.035, sillHw - sillR - 0.01);
  // Where the hood or deck falls (fender, nose, tail) the shoulder drops below the nominal crease band: the band follows
  // it down at a clear height instead of being squeezed flat against it, which used to leave a near-horizontal ledge.
  const creaseNominalY = layout.yBelt - CREASE_BELOW_BELT_METERS;
  const creaseTopY = easeUnderCeiling(creaseNominalY + CREASE_BAND_METERS, sideTop - MIN_CREASE_CLEARANCE_METERS, CREASE_CLEARANCE_KNEE_METERS);
  const creaseY = easeUnderCeiling(creaseNominalY, creaseTopY - MIN_CREASE_BAND_METERS, CREASE_CLEARANCE_KNEE_METERS);
  const [doorBottom, crease, creaseTop] = ascending([layout.yFloor + DOOR_BOTTOM_ABOVE_FLOOR_METERS, creaseY, creaseTopY], sillTop, sideTop, 0.004) as [number, number, number];
  const shoulderPull = fenderOffset * SHOULDER_FENDER_PULL;
  const shoulder = arcPoints(shoulderHw - shoulderR, sideTop, shoulderR, 0, Math.PI / 2, options.arcSegments).map(
    ([x, y], k): ProfilePoint => [x - shoulderPull * (k / Math.max(1, options.arcSegments)), Math.min(y, yShoulder)],
  );
  const shoulderEndX = shoulderHw - shoulderR - shoulderPull;

  const crownSegments = options.crownSegments ?? HOOD_CROWN_SEGMENTS;
  let top: ProfilePoint[];
  if (bed) {
    // The inner wall follows the pulled-in shoulder, so the rail keeps its width (a fender offset reaches the tail).
    const inner = hw - bed.wall - shoulderPull;
    const wallBottom = options.bedTubTop !== null ? Math.max(bed.yFloor, options.bedTubTop) : bed.yFloor;
    const midX = Math.min(inner * 0.5, wellX - 0.02);
    const floorMid: ProfilePoint = [midX, options.bedTubTop !== null ? wallBottom : bed.yFloor];
    // The loft keeps one point layout: the floor's straight runs (wall foot to mid, mid to center) take the extra points,
    // a fixed share each, so none jumps from one run to the other between stations.
    const extra = Math.max(0, crownSegments - 3);
    const onWall = Math.ceil(extra / 2);
    const lerpX = (from: number, to: number, k: number, of: number): number => from + ((to - from) * k) / of;
    top = [
      [inner, yTop],
      [inner, wallBottom],
      ...Array.from({ length: onWall }, (_, k): ProfilePoint => [lerpX(inner, midX, k + 1, onWall + 1), wallBottom + ((floorMid[1] - wallBottom) * (k + 1)) / (onWall + 1)]),
      floorMid,
      ...Array.from({ length: extra - onWall }, (_, k): ProfilePoint => [lerpX(midX, 0, k + 1, extra - onWall + 1), floorMid[1] + ((bed.yFloor - floorMid[1]) * (k + 1)) / (extra - onWall + 1)]),
      [0, bed.yFloor],
    ];
  } else {
    // Keep baseX strictly monotone inward from shoulderEndX while landing on exact greenhouseSideX(yBelt) along cabin.
    // On the rear deck (z <= zCowl), place T2 (index greenhouseBase + 1) at rearPortalHalfWidth so the trunk/hatch deck
    // and fixed outer rear fender top split at the exact same X coordinate as the vertical rear portal between taillamps.
    const greenhouseBaseX = layout.halfWidth - layout.greenhouseInset;
    const baseX = Math.max(0.05, Math.min(greenhouseBaseX, shoulderEndX - 0.002));
    const portalHalf = rearPortalHalfWidth(layout);
    // The crown samples run from the edge (u = 1, the shoulder) to the center (u = 0). The hood edge starts flush with the
    // fender crest (yShoulder): starting it higher left the hood standing proud of the fender and showed its dark inner shell
    // from the side. The deck has no crown (`crown` is 0 there): its points only carry the same layout, T2 on the portal seam.
    const samples = crownSamples(HOOD_CROWN_SHAPE, crownSegments);
    const reach = z <= layout.zCowl ? Math.min(baseX - 0.012, Math.max(0.14, portalHalf)) / (samples[1] as number) : baseX;
    top = [
      [baseX, yShoulder],
      ...samples.slice(1).map((u): ProfilePoint => [reach * u, yTop - crown * crownDrop(HOOD_CROWN_SHAPE, u)]),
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

/**
 * Half width of the painted greenhouse wall at (z, y): the glass plane (`greenhouseSideX`) held inside the body's belt
 * shelf under it (ADR-08, emenda 3). The two coincide along the whole cabin; only the last centimeters behind the C pillar
 * differ, where the plan's tail corner narrows the shelf (up to 11 mm) and the wall tucks in with it instead of overhanging.
 * Side glass is built on the bare plane: none of it reaches that zone (tests/plan-taper.test.ts).
 */
export function greenhouseWallX(layout: CarLayout, tumblehome: number, z: number, y: number): number {
  return Math.min(greenhouseSideX(layout, tumblehome, y), beltShelfHalfWidthAt(layout, z));
}

/** Deepest corner drop the roof arch may reach, as a fraction of the cabin height: past it the glass turns into a sliver. */
const MAX_ARCH_FRONT_DROP = 0.3;
const MAX_ARCH_REAR_DROP = 0.45;

/**
 * Roof height at the windshield header (`front`) and at the rear header (`rear`). The roof peaks at exactly yRoof at
 * `layout.zRoofApex` (ADR-13); the front keeps the gentle era/nose drop, the rear falls by the body style's ratio.
 * Slopes at the headers stay under 0,1 (front) and 0,2 (rear) so the C1 fillets stay shallow; `roofArch` deepens both.
 */
export function roofCornerHeights(layout: CarLayout): { readonly front: number; readonly rear: number } {
  const cabin = layout.yRoof - layout.yBelt;
  const frontSpan = Math.max(0.05, layout.zRoofFront - layout.zRoofApex);
  const rearSpan = Math.max(0.05, layout.zRoofApex - layout.zRoofRear);
  const eraScale = ERA_ROOF_CORNER_DROP_SCALE[layout.era];
  const baseDrop = (layout.noseShape === 'boxy' && layout.rearShape === 'upright' ? 0.005 : 0.022) * eraScale;
  const front = Math.min(baseDrop, frontSpan * 0.05, cabin * 0.065);
  const rear = Math.min(Math.max(front, cabin * layout.roofRearDropRatio), rearSpan * 0.1);
  if (layout.roofArch <= 0) return { front: layout.yRoof - front, rear: layout.yRoof - rear };
  // The roof parabola meets each glass plane with the same slope when the corner sits at these drops (ADR-20).
  const windshieldRun = Math.max(0.05, layout.zCowl - layout.zRoofFront);
  const rearGlassRun = Math.max(0.05, layout.zRoofRear - layout.zCabinRearBase);
  const rearGlassRise = cabin * (1 - layout.rearVerticalFraction);
  const frontTangent = Math.min(cabin * MAX_ARCH_FRONT_DROP, (cabin * frontSpan) / (2 * windshieldRun + frontSpan));
  const rearTangent = Math.min(cabin * MAX_ARCH_REAR_DROP, (rearGlassRise * rearSpan) / (2 * rearGlassRun + rearSpan));
  const archedFront = front + Math.max(0, frontTangent - front) * layout.roofArch;
  // A domed rear has no glass plane to meet: its ramp is tangent to the roof by construction (`domedRamp`).
  const archedRear = layout.rearRampDome ? rear : rear + Math.max(0, rearTangent - rear) * layout.roofArch;
  return { front: layout.yRoof - archedFront, rear: layout.yRoof - archedRear };
}

/** C1 quadratic fillet half-widths around zRoofFront and zRoofRear for smooth modern hatchback roof arches. */
export function roofFilletRadii(layout: CarLayout): { readonly front: number; readonly rear: number } {
  const roofSpan = Math.max(0.05, layout.zRoofFront - layout.zRoofRear);
  const wsSpan = Math.max(0.05, layout.zCowl - layout.zRoofFront);
  const rearSpan = Math.max(0.02, layout.zRoofRear - layout.zCabinRearBase);
  const eraFillet = ERA_ROOF_FILLET_SCALE[layout.era];
  const target = (layout.noseShape === 'boxy' && layout.rearShape === 'upright' ? 0.035 : 0.115) * eraFillet;
  return {
    front: Math.min(target, roofSpan * 0.22, wsSpan * 0.2),
    rear: Math.min(target, roofSpan * 0.22, rearSpan * 0.26),
  };
}

/**
 * The domed fastback's rear ramp (ERA_DOMED_FASTBACK_SEDAN) as a parabola in d = zRoofRear − z: y = top − topSlope·d − bend·d².
 * At the roof header it leaves with the roof arc's own slope (C1, the dome reads as one surface); at the belt it ends
 * steepest, where the engine lid takes over (`rearGlassSlope`).
 */
function domedRamp(layout: CarLayout): { readonly run: number; readonly topSlope: number; readonly bend: number } {
  const top = roofCornerHeights(layout).rear;
  const run = Math.max(0.05, layout.zRoofRear - layout.zCabinRearBase);
  const fall = Math.max(0, top - layout.yBelt);
  const roofArcSlope = (2 * (layout.yRoof - top)) / Math.max(0.05, layout.zRoofApex - layout.zRoofRear);
  const topSlope = Math.min(roofArcSlope, fall / run);
  return { run, topSlope, bend: (fall - topSlope * run) / (run * run) };
}

function unroundedRoofY(layout: CarLayout, z: number): number {
  const corner = roofCornerHeights(layout);
  if (z >= layout.zRoofFront) {
    const span = Math.max(1e-5, layout.zCowl - layout.zRoofFront);
    const t = Math.max(0, Math.min(1, (layout.zCowl - z) / span));
    return layout.yBelt + (corner.front - layout.yBelt) * t;
  }
  if (z <= layout.zRoofRear && layout.rearRampDome) {
    const ramp = domedRamp(layout);
    const d = Math.max(0, Math.min(ramp.run, layout.zRoofRear - z));
    return corner.rear - ramp.topSlope * d - ramp.bend * d * d;
  }
  if (z <= layout.zRoofRear) {
    const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
    const span = Math.max(1e-5, layout.zRoofRear - layout.zCabinRearBase);
    const t = Math.max(0, Math.min(1, (z - layout.zCabinRearBase) / span));
    return vertical + (corner.rear - vertical) * t;
  }
  // Two parabolic arcs meeting with zero slope at the apex: C1 everywhere, peak exactly yRoof.
  const ahead = z >= layout.zRoofApex;
  const end = ahead ? layout.zRoofFront : layout.zRoofRear;
  const u = (z - layout.zRoofApex) / (end - layout.zRoofApex || 1e-5);
  return layout.yRoof - (layout.yRoof - (ahead ? corner.front : corner.rear)) * u * u;
}

/**
 * Cubic Hermite blend over [z0, z1] matching height and slope of the unrounded profile at both ends: exactly C1. Between
 * two planes it equals the old quadratic corner fillet; next to the roof arcs it also matches their curved tangent.
 */
function roofFillet(layout: CarLayout, z0: number, z1: number, z: number): number {
  const h = 1e-6;
  const y0 = unroundedRoofY(layout, z0);
  const y1 = unroundedRoofY(layout, z1);
  const s0 = (unroundedRoofY(layout, z0) - unroundedRoofY(layout, z0 - h)) / h;
  const s1 = (unroundedRoofY(layout, z1 + h) - unroundedRoofY(layout, z1)) / h;
  const w = z1 - z0;
  const t = (z - z0) / w;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * w * s0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * w * s1;
}

/** Exact cabin roof centerline height at z: two roof arcs meeting at the apex, C1 Hermite fillets into the planar glass. */
export function cabinTopAt(layout: CarLayout, z: number): number {
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  if (rF > 1e-4 && z > layout.zRoofFront - rF && z < layout.zRoofFront + rF) return roofFillet(layout, layout.zRoofFront - rF, layout.zRoofFront + rF, z);
  if (rR > 1e-4 && z > layout.zRoofRear - rR && z < layout.zRoofRear + rR) return roofFillet(layout, layout.zRoofRear - rR, layout.zRoofRear + rR, z);
  return unroundedRoofY(layout, z);
}

export function windshieldZAt(layout: CarLayout, y: number): number {
  const yCorner = roofCornerHeights(layout).front;
  const t = (y - layout.yBelt) / Math.max(1e-5, yCorner - layout.yBelt);
  return layout.zCowl - t * (layout.zCowl - layout.zRoofFront);
}

export function rearZAt(layout: CarLayout, y: number): number {
  if (layout.rearRampDome) {
    const ramp = domedRamp(layout);
    const below = Math.max(0, roofCornerHeights(layout).rear - y);
    const d = ramp.bend > 1e-9 ? (-ramp.topSlope + Math.sqrt(ramp.topSlope ** 2 + 4 * ramp.bend * below)) / (2 * ramp.bend) : below / Math.max(1e-5, ramp.topSlope);
    return layout.zRoofRear - Math.min(ramp.run, d);
  }
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  if (y <= vertical) return layout.zCabinRearBase;
  const yCorner = roofCornerHeights(layout).rear;
  const t = (y - vertical) / Math.max(1e-5, yCorner - vertical);
  return layout.zCabinRearBase + t * (layout.zRoofRear - layout.zCabinRearBase);
}

/** Exact Y of the bottom of the cant-rail arc (`cabinSection(...)[1][1]`) for a given roof centerline height `yTop`. */
export function cabinSideTopY(layout: CarLayout, yTop: number): number {
  const fullHeight = Math.max(0.08, layout.yRoof - layout.yBelt);
  const heightSpan = Math.max(0, yTop - layout.yBelt);
  const t = Math.min(1, heightSpan / fullHeight);
  // The dome cabin's elliptic corners already make the roof one arch; a 2 cm crown over the 13 cm left between them is a bump.
  const crown = layout.rearRampDome ? 0 : Math.min(ROOF_CROWN * t, heightSpan * 0.14);
  const yCantTop = yTop - crown;
  // Scale cant-rail radius linearly with heightSpan so cabinSideTopY(z) is strictly concave everywhere (straight on A/C pillars).
  const radius = Math.min(layout.roofCornerRadius * t, Math.max(0, (yCantTop - layout.yBelt) * 0.48));
  return yCantTop - radius;
}

/** Roof crown points for the sample positions `nu` (share of `xOuter`, 1 = the cant-rail arc end): the crown function sampled there. */
function roofCrownPoints(xOuter: number, yTop: number, crown: number, nu: readonly number[]): ProfilePoint[] {
  return nu.map((u): ProfilePoint => [xOuter * u, yTop - crown * crownDrop(ROOF_CROWN_SHAPE, u)]);
}

/** Width over height of the cant-rail corner arc: 1 is a circle, more is the dome cabin's ellipse. */
function cornerAspect(layout: CarLayout): number {
  return layout.roofCornerWidth / Math.max(1e-6, layout.roofCornerRadius);
}

/** Crown depth and the end of the cant-rail corner arc of the roof section whose center is at `yTop`. */
function roofCrownGeometry(layout: CarLayout, tumblehome: number, yTop: number) {
  const fullHeight = Math.max(0.08, layout.yRoof - layout.yBelt);
  const heightSpan = Math.max(0, yTop - layout.yBelt);
  const t = Math.min(1, heightSpan / fullHeight);
  const crown = layout.rearRampDome ? 0 : Math.min(ROOF_CROWN * t, heightSpan * 0.14); // same as cabinSideTopY
  const yCantTop = yTop - crown;
  const radius = Math.min(layout.roofCornerRadius * t, Math.max(0, (yCantTop - layout.yBelt) * 0.48));
  const sideTopY = yCantTop - radius;
  const sideTopX = greenhouseSideX(layout, tumblehome, sideTopY);
  const width = radius * cornerAspect(layout);
  return { t, crown, radius, width, sideTopY, sideTopX, stdCornerX: Math.max(0.04, sideTopX - width) };
}

/** How far the roof surface lies below its centerline height `yTop` at half width `x` (m): the crown curve, flat past the corner arc. */
export function roofCrownDropAt(layout: CarLayout, tumblehome: number, yTop: number, x: number): number {
  const { crown, stdCornerX } = roofCrownGeometry(layout, tumblehome, yTop);
  return crown * crownDrop(ROOF_CROWN_SHAPE, Math.min(1, Math.max(0, x / stdCornerX)));
}

/**
 * Greenhouse section: [belt point, side top (arc start), …roof corner arc…, then `crownSegments` crown points down to the
 * center]. The roof crown (ADR-08, emenda 5) is one smooth curve from the end of the corner arc (horizontal tangent) to the
 * centerline (zero slope); the points after the arc are samples of it, so every station keeps the same layout.
 * When `rearPortalHalf` and `rearBlend > 0` are provided (on the hatchback rear slope), the inner C-pillar cant-rail seam
 * (`index = arcSegments + 1`) lands at `rearPortalHalf` at the beltline (matching the lower rear portal width with zero step)
 * and `index = arcSegments + 2` forms a 5.6 cm wide painted liftgate side pillar framing the rear glass; the crown then
 * spans the rest of the width (the same curve, sampled between the pillar and the center).
 */
export function cabinSection(
  layout: CarLayout,
  tumblehome: number,
  yTop: number,
  arcSegments: number,
  rearPortalHalf?: number,
  rearBlend = 0,
  crownSegments = ROOF_CROWN_SEGMENTS,
): ProfilePoint[] {
  const { crown, radius, width, sideTopY, sideTopX, stdCornerX } = roofCrownGeometry(layout, tumblehome, yTop);
  const stdSamples = crownSamples(ROOF_CROWN_SHAPE, crownSegments).slice(1);

  if (rearPortalHalf === undefined || rearBlend <= 1e-5) {
    return [
      [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
      ...(width === radius
        ? arcPoints(stdCornerX, sideTopY, radius, 0, Math.PI / 2, arcSegments)
        : arcPoints(0, sideTopY, radius, 0, Math.PI / 2, arcSegments).map(([x, y]): ProfilePoint => [stdCornerX + (x * width) / radius, y])),
      ...roofCrownPoints(stdCornerX, yTop, crown, stdSamples),
    ];
  }

  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const yCorner = roofCornerHeights(layout).rear;
  const tSlope = Math.max(0, Math.min(1, (yTop - vertical) / Math.max(1e-5, yCorner - vertical)));
  const roofCantTop = yCorner - ROOF_CROWN;
  const roofRadius = Math.min(layout.roofCornerRadius, Math.max(0, (roofCantTop - layout.yBelt) * 0.48));
  const roofCornerX = Math.max(0.04, greenhouseSideX(layout, tumblehome, roofCantTop - roofRadius) - roofRadius * cornerAspect(layout));
  const baseOuterX = Math.min(greenhouseSideX(layout, tumblehome, layout.yBelt), rearPortalHalf);
  // Rear glass never widens upward: real liftgate glass follows the tumblehome, as wide at its base as the portal.
  const rearOuterX = Math.min(stdCornerX, baseOuterX + (Math.min(roofCornerX, baseOuterX) - baseOuterX) * tSlope);
  const xOuter = stdCornerX + (rearOuterX - stdCornerX) * rearBlend;
  const xSpan = Math.max(0, sideTopX - xOuter);
  const cantArc: ProfilePoint[] = Array.from({ length: arcSegments + 1 }, (_, k): ProfilePoint => {
    const a = (k / arcSegments) * (Math.PI / 2);
    return [xOuter + xSpan * Math.cos(a), sideTopY + radius * Math.sin(a)];
  });
  const pillarWidth = Math.min(0.056, xOuter * 0.22);
  const rearWinX = Math.max(0.12, xOuter - pillarWidth);
  // Sample positions as shares of xOuter: the standard table with no pillar, the table squeezed between the pillar's inner
  // edge and the center (one segment fewer: the pillar takes the first) with it; the same curve either way.
  const glassSamples = crownSamples(ROOF_CROWN_SHAPE, Math.max(1, crownSegments - 1));
  const pillarShare = Math.min(1, rearWinX / Math.max(1e-4, xOuter));
  const blended = stdSamples.map((u, k) => u * (1 - rearBlend) + (glassSamples[Math.min(k, glassSamples.length - 1)] as number) * pillarShare * rearBlend);
  return [
    [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
    ...cantArc,
    ...roofCrownPoints(xOuter, yTop, crown, blended),
  ];
}
