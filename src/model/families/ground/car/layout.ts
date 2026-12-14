// Pure dimensional layout of ground.car shared by validation and geometry (meters, unscaled vehicle frame:
// +Y up, +Z forward, +X left, origin on the ground at the wheelbase center). ADR-08, ADR-11.
import type { ParameterRecord } from '../../../assets/contract';
import { readBoolean, readNumber, readString } from '../../../assets/parameter-schema';
import { computeWheelDimensions, wheelOutboardShift, type WheelDimensions } from '../../../modules/wheel-set';
import type { CarBodyStyle, CarEra } from './archetypes';
import { roofApexZ, roofProfilePoint, roofRearDropRatio } from './profile';
import { hasRearHatch } from './schema';
import {
  CHIN_ROLL,
  ERA_CORNER_SCALE,
  ERA_CREASE,
  ERA_ROLL_SCALE,
  ERA_ROOF_CORNER,
  DOMED_CABIN_SECTION,
  ERA_SHOULDER_RADIUS,
  HOOD_DROP_FRACTION,
  NOSE_CORNER_RADIUS,
  NOSE_CORNER_WIDTH_FRACTION,
  NOSE_ROLL,
  NOSE_ROLL_DROP,
  NOSE_TAPER,
  FASTBACK_SEDAN_LID_DROP_RATIO,
  ERA_REAR_ANGLE_OVERRIDES,
  ERA_DOMED_FASTBACK_SEDAN,
  REAR_ANGLES,
} from './tables';
import type { NoseShape, RearShape } from './tables/types';

export type { NoseShape, RearShape } from './tables/types';
export type RearOpening = 'hatch' | 'trunk' | 'tailgate';
/** How a rear hatch opens: one roof-hinged lid, a side-hinged door, or a glass lid over a drop-down lower gate. */
export type HatchStyle = 'liftgate' | 'side-swing' | 'split';
export type FenderStyle = 'integrated' | 'pontoon';

export interface DoorSpan {
  /** `door.<row>.<left|right>`; also the pivot id and the attach group of every part on the door. */
  readonly id: string;
  readonly row: 'front' | 'rear';
  readonly side: 1 | -1;
  readonly zFront: number;
  readonly zRear: number;
}

export interface BedLayout {
  readonly zFront: number;
  readonly yFloor: number;
  readonly yRail: number;
  readonly wall: number;
}

export interface CarLayout {
  readonly bodyStyle: CarBodyStyle;
  readonly era: CarEra;
  readonly wheel: WheelDimensions;
  readonly halfWidth: number;
  /** `pontoon`: the body is `PONTOON_BODY_INSET` narrower per side and separate fenders carry the full width (ADR-20). */
  readonly fenderStyle: FenderStyle;
  /** Outer face of the fenders: `halfWidth` on an integrated body, the overall half width with pontoon fenders. */
  readonly fenderHalfWidth: number;
  readonly halfTrack: number;
  /** Staggered rear tire (same diameter as `wheel`, possibly wider). */
  readonly rearWheel: WheelDimensions;
  /** Rear hub plane: the wider rear tire keeps the same 12 mm inset from the body side as the front. */
  readonly rearHalfTrack: number;
  /** Outboard shift of both wheels from the hub planes, from the offset (ET); negative = tucked in. */
  readonly wheelShift: number;
  /** Innermost tire face of either axle (m from the centerline): wheel tubs and floors stay inboard of it. */
  readonly wheelInnerFaceX: number;
  /** Outermost tire face of either axle: past `halfWidth` the tire pokes out of the arch. */
  readonly wheelOuterFaceX: number;
  readonly archRadius: number;
  /** Tire-to-arch gap (m), from `car.archClearanceMm`. */
  readonly archClearance: number;
  /** Requested H-point height above the ground in meters (0 = automatic), from `seating.hPointHeightMm`. */
  readonly seatHPoint: number;
  /** Fixed rear taillamp width relative to the default (`lights.taillampWidthFrac`). */
  readonly taillampWidthFrac: number;
  /** Taillamp style (`lights.taillampShape`): tall and full-width styles ask the rear for a different place (TAIL_LAMP_PROFILES). */
  readonly taillampShape: string;
  /** A front light bar is requested (`lights.lightBarFront`) and this nose and headlamp can carry it. */
  readonly lightBarFront: boolean;
  /** Body morphs (ADR-14, DrivAerNet groups B/E/G): 0 = the base shape. */
  /** tan of the sedan trunk-lid slope (down toward the tail). */
  readonly trunkLidSlope: number;
  /** Trunk-lid crown along the car (DrivAerNet G curvature, −0,4…0,8). */
  readonly trunkLidCurvature: number;
  /** Extra fall (m) of a fastback sedan's lid by the tail: the lid continues the rear glass down to there (ADR-20); 0 elsewhere. */
  readonly fastbackLidDrop: number;
  /** The fastback sedan is one dome (ERA_DOMED_FASTBACK_SEDAN): the rear ramp is a parabola tangent to the roof, not a plane. */
  readonly rearRampDome: boolean;
  /** tan of the underbody diffuser between the rear wheels. */
  readonly diffuserSlope: number;
  /** tan of the rear bumper's underside ramp. */
  readonly rampSlope: number;
  /** Fender arch offset (m): lateral bulge around each wheel, negative tucks it in. */
  readonly archFlare: number;
  /**
   * Plan-view teardrop (ADR-14, DrivAerNet "boat tail"). `*TaperFactor` is the standard taper (fraction of the half width
   * lost at the end, quadratic from the cowl / rear axle), eased by a negative `car.noseTaperPct` / `car.tailTaperPct`.
   * `*Taper` (m per side, ≥ 0) is the extra narrowing of a positive value: quadratic from `z*TaperStart`, which lies
   * `TAPER_ARCH_MARGIN` past the arch, so no taper ever narrows the body over a tire.
   */
  readonly noseTaperFactor: number;
  readonly noseTaper: number;
  readonly zNoseTaperStart: number;
  readonly tailTaperFactor: number;
  readonly tailTaper: number;
  readonly zTailTaperStart: number;
  /** Multiplier on the A, B and C pillar widths (1 = base). */
  readonly pillarScale: number;
  /** Hand adjustment (m) added to the era's beltline rise. */
  readonly beltRiseDelta: number;
  readonly zNose: number;
  readonly zTail: number;
  readonly zFrontAxle: number;
  readonly zRearAxle: number;
  readonly zCowl: number;
  readonly zRoofFront: number;
  readonly zRoofRear: number;
  /** Highest point of the roof (exactly yRoof), ADR-13 control point. */
  readonly zRoofApex: number;
  /** Roof fall from the apex to the rear header, fraction of the cabin height (ADR-13). */
  readonly roofRearDropRatio: number;
  /** 0–1 (`car.roofArchPct`): how far the roof corners sink toward the windshield and rear-glass tangents (ADR-20). */
  readonly roofArch: number;
  readonly zCabinRearBase: number;
  readonly zHoodEnd: number;
  readonly yFloor: number;
  readonly yBelt: number;
  readonly yRoof: number;
  readonly yHoodFront: number;
  /** Side-view rounding radii of the nose top, chin and tail (meters). */
  readonly noseRoll: number;
  /** Vertical drop of the elliptical nose roll (meters). */
  readonly noseRollDrop: number;
  readonly chinRoll: number;
  readonly tailRoll: number;
  /** Plan-view nose corner: reach along z (meters) of the quarter ellipse that rounds the front. */
  readonly noseCornerRadius: number;
  /** Plan-view nose corner: width (meters, per side) the quarter ellipse removes at the very front. */
  readonly noseCornerWidth: number;
  readonly tailCornerRadius: number;
  readonly greenhouseInset: number;
  /** Shoulder radius of the lower-body section (meters). */
  readonly shoulderRadius: number;
  /** Height (m) of the cant-rail corner arc of the cabin section. */
  readonly roofCornerRadius: number;
  /** Width (m) of that arc: equal to the height (a circle) except on the dome cabin, where it is an ellipse. */
  readonly roofCornerWidth: number;
  readonly windshieldRakeRadians: number;
  readonly rearAngleRadians: number;
  /** Fraction of the rear opening height that is a vertical cut (kammback only). */
  readonly rearVerticalFraction: number;
  readonly noseShape: NoseShape;
  readonly rearShape: RearShape;
  readonly rearOpening: RearOpening;
  /** Only meaningful when `rearOpening` is 'hatch'; 'liftgate' otherwise. */
  readonly hatchStyle: HatchStyle;
  readonly sideDoorCount: 2 | 4;
  readonly doors: readonly DoorSpan[];
  /** z of the B pillar (rear edge of the front doors). */
  readonly zBPillar: number;
  /** z of the rear edge of the last side door. */
  readonly zDoorsRear: number;
  readonly bed: BedLayout | null;
  /** Outward offset of the character crease (0 = smooth side, < 0 = recessed channel). */
  readonly creaseDepth: number;
}

/** Inward tuck of the upper side toward the shoulder (barrel side), meters at full barrel. */
export const SHOULDER_TUCK_METERS = 0.016;
/** Per-side narrowing of the body under pontoon fenders: with the 4,5 cm arch flare, the Beetle's body sits 6,4 cm inside its fenders (blueprint). */
export const PONTOON_BODY_INSET = 0.025;
/** Smallest plan-view curvature radius of the nose and tail (meters): sweeps offset up to ~2,4 cm around it. */
const MIN_PLAN_CURVATURE_METERS = 0.03;
/** Deepest character crease/channel offset any section can apply (sections.ts), meters. */
const MAX_CREASE_METERS = 0.018;
/** Clear distance (m) between the outer edge of an arch and where the plan-view corner rounding or taper may begin. */
export const TAPER_ARCH_MARGIN = 0.04;
/** The fender arch offset stays full this far (m) inboard of each arch edge, so the bulge always covers the whole arch. */
const FLARE_ARCH_MARGIN = 0.05;
/** Longest fade (m) of the fender arch offset toward the doors, about half a door; two fades never overlap (see archFlareProfile). */
const FLARE_FADE_METERS = 0.6;
/** Steepest slope (Δx per Δz) the teardrop may reach at its end: 1 = 45°. A quadratic taper of amplitude A over length L ends at 2A/L. */
const MAX_TAPER_SLOPE = 1;
/** The nose tip keeps at least this half width (m) after a teardrop: the plate and lamps need a flat center above the outline floor (0,24). */
export const MIN_NOSE_TIP_HALF_WIDTH = 0.3;

/** Steering-wheel center height above the beltline (interior.ts): the H-point reach check reads the same number. */
export const STEERING_WHEEL_ABOVE_BELT = 0.025;

/**
 * Front seats (generate.ts `offerSockets`, seating.ts geometry): the cushion center sits this far ahead of the B pillar,
 * and the backrest with its headrest reaches this far behind the cushion center (cushion depth/2 plus the recline).
 */
export const FRONT_SEAT_AHEAD_OF_B_PILLAR = 0.34;
export const FRONT_SEAT_BACK_REACH = 0.47;

/** Z of the rearmost point of the front seats: whatever is stowed behind them (top, deck cover, roll hoop) starts after it. */
export function frontSeatBackZ(layout: Pick<CarLayout, 'zBPillar'>): number {
  return layout.zBPillar + FRONT_SEAT_AHEAD_OF_B_PILLAR - FRONT_SEAT_BACK_REACH;
}

/**
 * Back of the rear bench (generators/modules/seating.ts geometry), from the cushion's lower edge to the top of the backrest:
 * height above the cabin floor and reach behind the cushion center.
 */
const REAR_BENCH_BACK = { base: { height: 0.15, reach: 0.25 }, top: { height: 0.72, reach: 0.43 } } as const;
/** The cabin side of the wheel tub stands this far inboard of the tire: carpet and rear bench stop there. */
export const WHEEL_TUB_CABIN_CLEARANCE = 0.034;

/** Whether the back of a rear bench standing at (`floorY`, `benchZ`) enters the rear wheel arch, seen from the side. */
export function rearBenchMeetsWheelArch(layout: Pick<CarLayout, 'zRearAxle' | 'archRadius' | 'wheel'>, floorY: number, benchZ: number): boolean {
  const { base, top } = REAR_BENCH_BACK;
  const riseY = top.height - base.height;
  const leanZ = base.reach - top.reach;
  const toAxleY = layout.wheel.tireRadius - (floorY + base.height);
  const toAxleZ = layout.zRearAxle - (benchZ - base.reach);
  const nearest = Math.max(0, Math.min(1, (toAxleY * riseY + toAxleZ * leanZ) / (riseY ** 2 + leanZ ** 2)));
  return Math.hypot(toAxleY - nearest * riseY, toAxleZ - nearest * leanZ) < layout.archRadius;
}

/** The targa roll arch is a band this wide (z), standing right behind the front seat backs. */
export const TARGA_ARCH_HALF_WIDTH = 0.07;

/** Z of the targa arch center: just behind the seat backs, but never behind the end of the fixed roof. */
export function targaArchZ(layout: Pick<CarLayout, 'zBPillar' | 'zRoofRear'>): number {
  return Math.max(layout.zRoofRear + 0.08, frontSeatBackZ(layout) - TARGA_ARCH_HALF_WIDTH);
}

/** Maximum inner front wheel steer angle (degrees); single source read by sockets, suspension and pivot limits. */
export const CAR_MAX_STEER_DEGREES = 35;
/** Realistic automotive shut-line gap (2.2 mm per panel edge, backed by dark recessed aperture seals). */
export const SHUT_LINE_GAP_METERS = 0.0022;

/**
 * Noses with a fascia band between the headlamps wide enough for a light bar. The formula nose (a narrow cone) and the
 * brass-era nose (a tall radiator) are geometrically able to carry one, but no such car ever wore a front LED strip.
 */
const LIGHT_BAR_NOSES: readonly string[] = ['rounded', 'wedge', 'boxy'];

/** Whether the front light bar can exist with these parameters: not with pop-up headlamps, and only on a fitting nose. */
export function lightBarAvailable(parameters: ParameterRecord): boolean {
  const nose = parameters['car.noseShape'];
  return parameters['lights.headlampShape'] !== 'popup' && typeof nose === 'string' && LIGHT_BAR_NOSES.includes(nose);
}

export function computeCarLayout(parameters: ParameterRecord): CarLayout {
  const wheel = computeWheelDimensions(parameters);
  const bodyStyle = readString(parameters, 'car.bodyStyle') as CarBodyStyle;
  const era = (readString(parameters, 'car.era') || 'nineties') as CarEra;
  const length = readNumber(parameters, 'car.lengthMeters');
  const width = readNumber(parameters, 'car.widthMeters');
  const height = readNumber(parameters, 'car.heightMeters');
  const wheelbase = readNumber(parameters, 'car.wheelbaseMeters');
  const frontRatio = readNumber(parameters, 'car.frontOverhangRatio');
  const noseShape = readString(parameters, 'car.noseShape') as NoseShape;
  const rearShape = (bodyStyle === 'pickup' ? 'upright' : readString(parameters, 'car.rearShape')) as RearShape;
  const rake = (readNumber(parameters, 'car.windshieldRakeDegrees') * Math.PI) / 180;
  const [rearDegrees, rearVerticalFraction] = ERA_REAR_ANGLE_OVERRIDES[era]?.[bodyStyle]?.[rearShape] ?? REAR_ANGLES[bodyStyle][rearShape];
  const rearAngle = (rearDegrees * Math.PI) / 180;
  const doorCount = Number(readString(parameters, 'car.doorCount'));
  const sideDoorCount: 2 | 4 = doorCount >= 4 ? 4 : 2;

  const overhang = length - wheelbase;
  const zFrontAxle = wheelbase / 2;
  const zRearAxle = -wheelbase / 2;
  const zNose = zFrontAxle + overhang * frontRatio + readNumber(parameters, 'car.frontBumperLengthMm') / 1000;
  const zTail = zRearAxle - overhang * (1 - frontRatio);
  const yFloor = readNumber(parameters, 'car.groundClearanceMeters');
  const yBelt = height * readNumber(parameters, 'car.beltLineRatio');
  const cabinHeight = height - yBelt;
  const zCowl = zFrontAxle - readNumber(parameters, 'car.dashToAxleMeters');
  const zRoofFront = zCowl - cabinHeight * Math.tan(rake);
  const archClearance = readNumber(parameters, 'car.archClearanceMm') / 1000;
  const archRadius = wheel.tireRadius + archClearance;
  const fenderHalfWidth = width / 2;
  const fenderStyle = (bodyStyle === 'hatch' || bodyStyle === 'sedan') && readString(parameters, 'car.fenderStyle') === 'pontoon' ? 'pontoon' : 'integrated';
  const halfWidth = fenderHalfWidth - (fenderStyle === 'pontoon' ? PONTOON_BODY_INSET : 0);
  const rearWheel = computeWheelDimensions(parameters, 'rear');
  const wheelShift = wheelOutboardShift(parameters);
  const frontHalfTrack = fenderHalfWidth - wheel.tireWidth / 2 - 0.012;
  const rearHalfTrack = fenderHalfWidth - rearWheel.tireWidth / 2 - 0.012;

  // Side doors live between the arches; tighter clearance brings the A-pillar seam forward like real hatchbacks.
  const zDoorFront = Math.min(zCowl - 0.02, zFrontAxle - archRadius - 0.02);
  const rearLimit = zRearAxle + archRadius + 0.02;
  const frontDoorLength =
    sideDoorCount === 2 ? Math.min(1.32, Math.max(0.95, 0.42 * wheelbase + 0.12)) : Math.min(1.06, Math.max(0.82, 0.36 * wheelbase + 0.05));
  const zBPillar = zDoorFront - frontDoorLength;
  const zDoorsRear = sideDoorCount === 4 ? rearLimit : zBPillar;
  const doors: DoorSpan[] = [];
  for (const [side, name] of [[1, 'left'], [-1, 'right']] as const) {
    doors.push({ id: `door.front.${name}`, row: 'front', side, zFront: zDoorFront, zRear: zBPillar });
    if (sideDoorCount === 4) doors.push({ id: `door.rear.${name}`, row: 'rear', side, zFront: zBPillar, zRear: rearLimit });
  }

  const rearOpening: RearOpening = bodyStyle === 'sedan' ? 'trunk' : bodyStyle === 'pickup' ? 'tailgate' : 'hatch';
  const hatchStyle = ((rearOpening === 'hatch' && readString(parameters, 'car.hatchStyle')) || 'liftgate') as HatchStyle;
  let zCabinRearBase = zTail + 0.06;
  let bed: BedLayout | null = null;
  if (bodyStyle === 'sedan') {
    zCabinRearBase = zTail + readNumber(parameters, 'car.deckLengthMeters');
  } else if (bodyStyle === 'pickup') {
    zCabinRearBase = sideDoorCount === 4 ? zDoorsRear - 0.12 : zBPillar - 0.32;
    bed = { zFront: zCabinRearBase - 0.05, yFloor: yFloor + 0.34, yRail: yBelt - 0.03, wall: 0.11 };
  }
  const rearWindowDelta = readNumber(parameters, 'car.rearWindowLengthMm') / 1000;
  const zRoofRear = Math.max(zCabinRearBase + 0.04, zCabinRearBase + cabinHeight * (1 - rearVerticalFraction) * Math.tan(rearAngle) + rearWindowDelta);
  const rollScale = ERA_ROLL_SCALE[era];
  const cornerScale = ERA_CORNER_SCALE[era];
  const noseRoll = NOSE_ROLL[noseShape] * rollScale;
  const yHoodFront = yBelt - HOOD_DROP_FRACTION[noseShape] * height;
  // The roll never eats more than 40 % of the fascia height (bumper and lamps need the rest).
  const noseRollDrop = Math.min(NOSE_ROLL_DROP[noseShape] * rollScale, Math.max(0.02, (yHoodFront - yFloor) * 0.4));
  const noseCornerRadius = Math.max(
    MIN_PLAN_CURVATURE_METERS,
    Math.min(NOSE_CORNER_RADIUS[noseShape] * cornerScale, zNose - zFrontAxle - archRadius - 0.04),
  );
  // The ellipse is tightest at its side end (radius rz²/rx); keep it above the deepest bumper/strip offset.
  const noseCornerWidth = Math.max(
    0.02,
    Math.min(
      // Front bumper curvature (DrivAerNet H) widens or flattens the plan bow of the nose.
      NOSE_CORNER_WIDTH_FRACTION[noseShape] * halfWidth * cornerScale * (1 + readNumber(parameters, 'car.frontBumperCurvature')),
      (noseCornerRadius * noseCornerRadius) / MIN_PLAN_CURVATURE_METERS,
    ),
  );
  const domedCabin = bodyStyle === 'sedan' && rearShape === 'fastback' && ERA_DOMED_FASTBACK_SEDAN[era];
  const shoulderRadius = domedCabin ? DOMED_CABIN_SECTION.shoulderRadius : ERA_SHOULDER_RADIUS[era] * (noseShape === 'boxy' ? 0.7 : 1) * (bodyStyle === 'pickup' ? 0.8 : 1);
  const baseTailRoll = bodyStyle === 'pickup' ? 0.03 : noseShape === 'boxy' && rearShape === 'upright' ? 0.06 : 0.11;
  // Hatch-type cabins run to the tail, so a wide tail rounding would leave the greenhouse hanging over it.
  const baseTailCorner =
    bodyStyle === 'pickup' ? 0.07 : noseShape === 'boxy' && rearShape === 'upright' ? 0.09 : bodyStyle === 'sedan' ? 0.26 : 0.11;
  const charLine = readString(parameters, 'car.characterLine');
  const baseCrease = charLine === 'sculpted' ? 0.016 : charLine === 'channel' ? -0.011 : charLine === 'crease' ? 0.01 : 0;
  // Capped at the depth the greenhouse inset is sized for: the modern era's extra 4 mm on a sculpted line would push the
  // shoulder 2 mm further in than the glass base allows (the cabin overhung the body by up to 8,6 mm).
  const crease = ERA_CREASE[era];
  const eraCrease =
    charLine === 'channel'
      ? baseCrease
      : Math.min(MAX_CREASE_METERS, crease === null ? baseCrease : Math.max(baseCrease, crease.floor) + crease.extra);

  // Plan-view teardrop (ADR-14). A negative value eases the standard taper (never past a straight side); a positive
  // one adds narrowing that starts past the arch, so the body never thins over a tire.
  const noseTaperPct = readNumber(parameters, 'car.noseTaperPct');
  const tailTaperPct = readNumber(parameters, 'car.tailTaperPct');
  const zNoseTaperStart = zFrontAxle + archRadius + TAPER_ARCH_MARGIN;
  const zTailTaperStart = zRearAxle - archRadius - TAPER_ARCH_MARGIN;
  const noseTaperFactor = Math.max(0, NOSE_TAPER[noseShape] + Math.min(0, noseTaperPct) / 100);
  // The tail's standard taper is 1,2 % (0,8 % on pickups and boxy cars).
  const tailTaperFactor = Math.max(0, (bodyStyle === 'pickup' || noseShape === 'boxy' ? 0.008 : 0.012) + Math.min(0, tailTaperPct) / 100);
  const noseTipHalfWidth = halfWidth * (1 - noseTaperFactor) - noseCornerWidth;
  const layout: CarLayout = {
    bodyStyle,
    era,
    wheel,
    halfWidth,
    fenderStyle,
    fenderHalfWidth,
    halfTrack: frontHalfTrack,
    rearWheel,
    rearHalfTrack,
    wheelShift,
    wheelInnerFaceX: Math.min(frontHalfTrack - wheel.tireWidth / 2, rearHalfTrack - rearWheel.tireWidth / 2) + wheelShift,
    wheelOuterFaceX: Math.max(frontHalfTrack + wheel.tireWidth / 2, rearHalfTrack + rearWheel.tireWidth / 2) + wheelShift,
    archRadius,
    archClearance,
    seatHPoint: readNumber(parameters, 'seating.hPointHeightMm') / 1000,
    taillampWidthFrac: readNumber(parameters, 'lights.taillampWidthFrac'),
    taillampShape: readString(parameters, 'lights.taillampShape'),
    lightBarFront: readBoolean(parameters, 'lights.lightBarFront') && lightBarAvailable(parameters),
    trunkLidSlope: bodyStyle === 'sedan' ? Math.tan((readNumber(parameters, 'car.trunklidAngleDegrees') * Math.PI) / 180) : 0,
    trunkLidCurvature: bodyStyle === 'sedan' ? readNumber(parameters, 'car.trunklidCurvature') : 0,
    fastbackLidDrop: bodyStyle === 'sedan' && rearShape === 'fastback' ? FASTBACK_SEDAN_LID_DROP_RATIO * (yBelt - yFloor) : 0,
    rearRampDome: domedCabin,
    diffuserSlope: Math.tan((readNumber(parameters, 'car.diffuserAngleDegrees') * Math.PI) / 180),
    rampSlope: Math.tan((readNumber(parameters, 'car.rampAngleDegrees') * Math.PI) / 180),
    archFlare: readNumber(parameters, 'car.archFlareMeters'),
    pillarScale: 1 + readNumber(parameters, 'car.pillarThicknessPct') / 100,
    beltRiseDelta: readNumber(parameters, 'car.beltRiseMm') / 1000,
    zNose,
    zTail,
    zFrontAxle,
    zRearAxle,
    zCowl,
    zRoofFront,
    zRoofRear,
    zRoofApex: roofApexZ({ zNose, zTail, zRoofFront, zRoofRear }, roofProfilePoint(bodyStyle, rearShape, era)),
    roofRearDropRatio: roofRearDropRatio(roofProfilePoint(bodyStyle, rearShape, era), era, noseShape === 'boxy' && rearShape === 'upright'),
    roofArch: bodyStyle === 'pickup' ? 0 : readNumber(parameters, 'car.roofArchPct') / 100,
    zCabinRearBase,
    zHoodEnd: zNose - noseRoll,
    yFloor,
    yBelt,
    yRoof: height,
    yHoodFront,
    noseRoll,
    noseRollDrop,
    chinRoll: CHIN_ROLL[noseShape] * rollScale,
    tailRoll: baseTailRoll * rollScale,
    // Plan rounding stops 4 cm before the arch so the body never narrows over a tire.
    noseCornerRadius,
    noseCornerWidth,
    tailCornerRadius: Math.max(MIN_PLAN_CURVATURE_METERS, Math.min(baseTailCorner * cornerScale, zRearAxle - zTail - archRadius - 0.04)),
    // The side glass sits inboard of the shoulder: radius + tuck + deepest crease + a 12 mm belt shelf, so the
    // greenhouse base never overhangs the lower body (sections.ts keeps baseX = greenhouseSideX(yBelt)).
    greenhouseInset: shoulderRadius + SHOULDER_TUCK_METERS + MAX_CREASE_METERS + 0.012,
    shoulderRadius,
    roofCornerRadius: domedCabin ? DOMED_CABIN_SECTION.cornerHeight : ERA_ROOF_CORNER[era],
    roofCornerWidth: domedCabin ? DOMED_CABIN_SECTION.cornerWidth : ERA_ROOF_CORNER[era],
    windshieldRakeRadians: rake,
    rearAngleRadians: rearAngle,
    rearVerticalFraction,
    noseShape,
    rearShape,
    rearOpening,
    hatchStyle,
    sideDoorCount,
    doors,
    zBPillar,
    zDoorsRear,
    bed,
    creaseDepth: eraCrease,
    noseTaperFactor,
    // Capped so the end of the taper keeps MAX_TAPER_SLOPE at most (the sweeps around the outline need room to turn)
    // and the tip keeps MIN_NOSE_TIP_HALF_WIDTH (a nose already at the outline floor has nothing left to taper).
    noseTaper: Math.max(0, Math.min((Math.max(0, noseTaperPct) / 100) * halfWidth, ((zNose - zNoseTaperStart) * MAX_TAPER_SLOPE) / 2, noseTipHalfWidth - MIN_NOSE_TIP_HALF_WIDTH)),
    zNoseTaperStart,
    tailTaperFactor,
    tailTaper: Math.max(0, Math.min((Math.max(0, tailTaperPct) / 100) * halfWidth, ((zTailTaperStart - zTail) * MAX_TAPER_SLOPE) / 2)),
    zTailTaperStart,
  };
  return { ...layout, tailTaper: Math.min(layout.tailTaper, tailTaperCabinLimit(layout)) };
}

/**
 * Deepest crease or channel the side section applies (m): the shoulder and greenhouse base shift inward by it, so it
 * decides how much narrowing of the plan outline the glass still hides.
 */
export function effectiveCreaseDepth(creaseDepth: number): number {
  return creaseDepth < 0 ? 0.018 : creaseDepth > 0 ? creaseDepth : 0.003;
}

/**
 * Largest tail teardrop (m per side) that keeps the greenhouse from overhanging the lower body. Cabins that run to the
 * tail (hatch, wagon, SUV) stand on the belt shelf of the last stations: the plan outline there may lose only what the
 * section tucks leave (`greenhouseInset` less shoulder, crease, tuck and a 2 mm seam), and the standard taper and the
 * tail rounding already took their share. Sedans and pickups end the cabin before the taper starts: no limit.
 */
function tailTaperCabinLimit(layout: CarLayout): number {
  const zCabin = layout.zCabinRearBase;
  const length = layout.zTailTaperStart - layout.zTail;
  if (zCabin >= layout.zTailTaperStart || length <= 0) return Infinity;
  const room = layout.greenhouseInset - layout.shoulderRadius - SHOULDER_TUCK_METERS - effectiveCreaseDepth(layout.creaseDepth) - 0.002;
  const used = layout.halfWidth - halfWidthAt({ ...layout, tailTaper: 0 }, zCabin, 0);
  const u = (layout.zTailTaperStart - zCabin) / length;
  return Math.max(0, room - used) / (u * u);
}

/**
 * Half width (m) of the plan outline at station z (its widest line, the crease), and `flare` the fender arch offset
 * (DrivAerNet E). The nose and tail narrow by the standard taper (quadratic from the cowl / rear axle), the ADR-14
 * teardrop (quadratic from past the arch) and the corner ellipse; the fenders bulge by `flare` (archFlareProfile: full
 * from each arch to the end of the car, fading out toward the doors). Everything that reads
 * the plan outline (loft, bumpers, lamps, interior, detectors) goes through here.
 */
export function halfWidthAt(layout: CarLayout, z: number, flare: number): number {
  let width = layout.halfWidth;
  if (z > layout.zCowl) {
    const t = Math.min(1, (z - layout.zCowl) / Math.max(0.2, layout.zNose - layout.zCowl));
    width -= layout.halfWidth * layout.noseTaperFactor * t * t;
  }
  if (layout.noseTaper > 0 && z > layout.zNoseTaperStart) {
    const u = Math.min(1, (z - layout.zNoseTaperStart) / Math.max(0.05, layout.zNose - layout.zNoseTaperStart));
    width -= layout.noseTaper * u * u;
  }
  if (z < layout.zRearAxle) {
    const t = Math.min(1, (layout.zRearAxle - z) / Math.max(0.2, layout.zRearAxle - layout.zTail));
    width -= layout.halfWidth * layout.tailTaperFactor * t * t;
  }
  if (layout.tailTaper > 0 && z < layout.zTailTaperStart) {
    const u = Math.min(1, (layout.zTailTaperStart - z) / Math.max(0.05, layout.zTailTaperStart - layout.zTail));
    width -= layout.tailTaper * u * u;
  }
  const rf = layout.noseCornerRadius;
  const rr = layout.tailCornerRadius;
  if (z > layout.zNose - rf) {
    // Quarter ellipse in plan: reach rf along z, width noseCornerWidth across x (bowed front).
    const d = Math.min(1, (z - (layout.zNose - rf)) / rf);
    width -= layout.noseCornerWidth * (1 - Math.sqrt(Math.max(0, 1 - d * d)));
  } else if (z < layout.zTail + rr) {
    const d = layout.zTail + rr - z;
    width -= rr - Math.sqrt(Math.max(0, rr * rr - d * d));
  }
  if (flare !== 0) width += flare * archFlareProfile(layout, z);
  return Math.max(0.24, width);
}

/**
 * Share (0…1) of the fender arch offset present at station z. A real fender is a flange: it stays full from the arch to
 * the end of the car (the nose and tail corner terms of halfWidthAt still narrow it on top) and fades out only toward
 * the doors. Inboard it is full up to the arch edge plus `FLARE_ARCH_MARGIN`, then falls to 0 along a smootherstep
 * (C2, no kink at either end). The fade is `FLARE_FADE_METERS` long, or half the clear space between the two plateaus
 * when that is shorter, so the two fades meet in one point instead of overlapping; with the plateaus touching or
 * overlapping the offset is full all along the car. Between the axles it is therefore never wider than asked and has a
 * single minimum.
 */
export function archFlareProfile(layout: CarLayout, z: number): number {
  const frontEdge = layout.zFrontAxle - layout.archRadius - FLARE_ARCH_MARGIN;
  const rearEdge = layout.zRearAxle + layout.archRadius + FLARE_ARCH_MARGIN;
  if (z >= frontEdge || z <= rearEdge) return 1;
  const t = Math.min(frontEdge - z, z - rearEdge) / Math.min(FLARE_FADE_METERS, (frontEdge - rearEdge) / 2);
  return t >= 1 ? 0 : 1 - t * t * t * (t * (6 * t - 15) + 10);
}

/** Top of the hood/deck centerline at a given z (lower body), before the nose/tail roll. */
export function computeHoodHeightAt(layout: CarLayout, z: number): number {
  if (z <= layout.zCowl) return layout.yBelt;
  const t = Math.min(1, (z - layout.zCowl) / Math.max(1e-6, layout.zNose - layout.zCowl));
  const eased =
    layout.noseShape === 'wedge' || layout.noseShape === 'aero-formula'
      ? Math.pow(t, 1.15)
      : layout.noseShape === 'boxy' || layout.noseShape === 'vintage-brass'
        ? t * t * t
        : layout.noseShape === 'domed'
          ? // Half linear, half quadratic: the lid drops from the cowl at once and curves evenly, with no curvature spike at the cowl that pow(t, <2) leaves.
            0.5 * t * (1 + t)
          : Math.pow(t, 1.42);
  return layout.yBelt - (layout.yBelt - layout.yHoodFront) * eased;
}

/** Quarter-ellipse roll: 0 outside the last `reach` meters before an end, `drop` at the end itself. */
export function ellipseRollAt(distanceFromEnd: number, reach: number, drop: number): number {
  if (reach <= 0 || drop <= 0 || distanceFromEnd >= reach) return 0;
  const u = (reach - Math.max(0, distanceFromEnd)) / reach;
  return drop * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
}

/** Circular roll: 0 outside the last `radius` meters before an end, up to `radius` at the end. */
export function rollAt(distanceFromEnd: number, radius: number): number {
  if (radius <= 0 || distanceFromEnd >= radius) return 0;
  const d = radius - Math.max(0, distanceFromEnd);
  return radius - Math.sqrt(Math.max(0, radius * radius - d * d));
}

export { hasRearHatch };
