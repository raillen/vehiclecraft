// Pure dimensional layout of ground.car shared by validation and geometry (meters, unscaled vehicle frame:
// +Y up, +Z forward, +X left, origin on the ground at the wheelbase center). ADR-08, ADR-11.
import type { ParameterRecord } from '../../../assets/contract';
import { readNumber, readString } from '../../../assets/parameter-schema';
import { computeWheelDimensions, type WheelDimensions } from '../../../modules/wheel-set';
import type { CarBodyStyle, CarEra } from './archetypes';
import { hasRearHatch } from './schema';

export type NoseShape = 'rounded' | 'wedge' | 'boxy' | 'aero-formula' | 'vintage-brass';
export type RearShape = 'upright' | 'sloped' | 'kammback';
export type RearOpening = 'hatch' | 'trunk' | 'tailgate';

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
  readonly halfTrack: number;
  readonly archRadius: number;
  readonly zNose: number;
  readonly zTail: number;
  readonly zFrontAxle: number;
  readonly zRearAxle: number;
  readonly zCowl: number;
  readonly zRoofFront: number;
  readonly zRoofRear: number;
  readonly zCabinRearBase: number;
  readonly zHoodEnd: number;
  readonly yFloor: number;
  readonly yBelt: number;
  readonly yRoof: number;
  readonly yHoodFront: number;
  /** Side-view rounding radii of the nose top, chin and tail (meters). */
  readonly noseRoll: number;
  readonly chinRoll: number;
  readonly tailRoll: number;
  readonly noseCornerRadius: number;
  readonly tailCornerRadius: number;
  readonly greenhouseInset: number;
  readonly roofCornerRadius: number;
  readonly windshieldRakeRadians: number;
  readonly rearAngleRadians: number;
  /** Fraction of the rear opening height that is a vertical cut (kammback only). */
  readonly rearVerticalFraction: number;
  readonly noseShape: NoseShape;
  readonly rearShape: RearShape;
  readonly rearOpening: RearOpening;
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

const NOSE_CORNER_RADIUS: Readonly<Record<NoseShape, number>> = {
  rounded: 0.165,
  wedge: 0.14,
  boxy: 0.055,
  'aero-formula': 0.19,
  'vintage-brass': 0.04,
};
const HOOD_DROP: Readonly<Record<NoseShape, number>> = {
  rounded: 0.185,
  wedge: 0.235,
  boxy: 0.055,
  'aero-formula': 0.21,
  'vintage-brass': 0.02,
};
const NOSE_ROLL: Readonly<Record<NoseShape, number>> = {
  rounded: 0.132,
  wedge: 0.09,
  boxy: 0.04,
  'aero-formula': 0.11,
  'vintage-brass': 0.025,
};
const CHIN_ROLL: Readonly<Record<NoseShape, number>> = {
  rounded: 0.105,
  wedge: 0.085,
  boxy: 0.04,
  'aero-formula': 0.06,
  'vintage-brass': 0.03,
};

const ERA_CORNER_SCALE: Readonly<Record<CarEra, number>> = { eighties: 0.56, nineties: 1.0, 'two-thousands': 0.86, modern: 0.74 };
const ERA_ROLL_SCALE: Readonly<Record<CarEra, number>> = { eighties: 0.62, nineties: 1.0, 'two-thousands': 0.88, modern: 0.76 };
const ERA_ROOF_CORNER: Readonly<Record<CarEra, number>> = { eighties: 0.054, nineties: 0.094, 'two-thousands': 0.084, modern: 0.078 };

/** Rear glass angle from vertical (degrees) and kammback vertical fraction per body style × rear shape. */
const REAR_ANGLES: Readonly<Record<CarBodyStyle, Readonly<Record<RearShape, readonly [number, number]>>>> = {
  hatch: { upright: [14, 0], sloped: [46, 0], kammback: [36, 0.28] },
  wagon: { upright: [9, 0], sloped: [24, 0], kammback: [9, 0] },
  suv: { upright: [11, 0], sloped: [32, 0], kammback: [26, 0.24] },
  sedan: { upright: [56, 0], sloped: [66, 0], kammback: [56, 0] },
  pickup: { upright: [5, 0], sloped: [5, 0], kammback: [5, 0] },
};

export const ARCH_CLEARANCE_METERS = 0.032;
/** Realistic automotive shut-line gap (2.2 mm per panel edge, backed by dark recessed aperture seals). */
export const SHUT_LINE_GAP_METERS = 0.0022;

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
  const [rearDegrees, rearVerticalFraction] = REAR_ANGLES[bodyStyle][rearShape];
  const rearAngle = (rearDegrees * Math.PI) / 180;
  const doorCount = Number(readString(parameters, 'car.doorCount'));
  const sideDoorCount: 2 | 4 = doorCount >= 4 ? 4 : 2;

  const overhang = length - wheelbase;
  const zFrontAxle = wheelbase / 2;
  const zRearAxle = -wheelbase / 2;
  const zNose = zFrontAxle + overhang * frontRatio;
  const zTail = zRearAxle - overhang * (1 - frontRatio);
  const yFloor = readNumber(parameters, 'car.groundClearanceMeters');
  const yBelt = height * readNumber(parameters, 'car.beltLineRatio');
  const cabinHeight = height - yBelt;
  const zCowl = zFrontAxle - readNumber(parameters, 'car.dashToAxleMeters');
  const zRoofFront = zCowl - cabinHeight * Math.tan(rake);
  const archRadius = wheel.tireRadius + ARCH_CLEARANCE_METERS;
  const halfWidth = width / 2;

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
  let zCabinRearBase = zTail + 0.06;
  let bed: BedLayout | null = null;
  if (bodyStyle === 'sedan') {
    zCabinRearBase = zTail + readNumber(parameters, 'car.deckLengthMeters');
  } else if (bodyStyle === 'pickup') {
    zCabinRearBase = sideDoorCount === 4 ? zDoorsRear - 0.12 : zBPillar - 0.32;
    bed = { zFront: zCabinRearBase - 0.05, yFloor: yFloor + 0.34, yRail: yBelt - 0.03, wall: 0.11 };
  }
  const zRoofRear = zCabinRearBase + cabinHeight * (1 - rearVerticalFraction) * Math.tan(rearAngle);
  const rollScale = ERA_ROLL_SCALE[era];
  const cornerScale = ERA_CORNER_SCALE[era];
  const noseRoll = NOSE_ROLL[noseShape] * rollScale;
  const baseTailRoll = bodyStyle === 'pickup' ? 0.03 : noseShape === 'boxy' && rearShape === 'upright' ? 0.06 : 0.095;
  const baseTailCorner = bodyStyle === 'pickup' ? 0.06 : noseShape === 'boxy' && rearShape === 'upright' ? 0.085 : 0.135;
  const charLine = readString(parameters, 'car.characterLine');
  const baseCrease = charLine === 'sculpted' ? 0.016 : charLine === 'channel' ? -0.011 : charLine === 'crease' ? 0.01 : 0;
  const eraCrease =
    charLine === 'channel'
      ? baseCrease
      : era === 'modern'
        ? Math.max(baseCrease, 0.008) + 0.004
        : era === 'eighties'
          ? Math.max(baseCrease, 0.005)
          : era === 'two-thousands'
            ? Math.max(baseCrease, 0.004)
            : baseCrease;

  return {
    bodyStyle,
    era,
    wheel,
    halfWidth,
    halfTrack: halfWidth - wheel.tireWidth / 2 - 0.012,
    archRadius,
    zNose,
    zTail,
    zFrontAxle,
    zRearAxle,
    zCowl,
    zRoofFront,
    zRoofRear,
    zCabinRearBase,
    zHoodEnd: zNose - noseRoll,
    yFloor,
    yBelt,
    yRoof: height,
    yHoodFront: yBelt - HOOD_DROP[noseShape],
    noseRoll,
    chinRoll: CHIN_ROLL[noseShape] * rollScale,
    tailRoll: baseTailRoll * rollScale,
    noseCornerRadius: NOSE_CORNER_RADIUS[noseShape] * cornerScale,
    tailCornerRadius: baseTailCorner * cornerScale,
    // Beltline shoulder inset (5.4cm) aligns lower-body shoulder shelf identically with greenhouseSideX(yBelt).
    greenhouseInset: 0.054,
    roofCornerRadius: ERA_ROOF_CORNER[era],
    windshieldRakeRadians: rake,
    rearAngleRadians: rearAngle,
    rearVerticalFraction,
    noseShape,
    rearShape,
    rearOpening,
    sideDoorCount,
    doors,
    zBPillar,
    zDoorsRear,
    bed,
    creaseDepth: eraCrease,
  };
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
        : Math.pow(t, 1.42);
  return layout.yBelt - (layout.yBelt - layout.yHoodFront) * eased;
}

/** Circular roll: 0 outside the last `radius` meters before an end, up to `radius` at the end. */
export function rollAt(distanceFromEnd: number, radius: number): number {
  if (radius <= 0 || distanceFromEnd >= radius) return 0;
  const d = radius - Math.max(0, distanceFromEnd);
  return radius - Math.sqrt(Math.max(0, radius * radius - d * d));
}

export { hasRearHatch };
