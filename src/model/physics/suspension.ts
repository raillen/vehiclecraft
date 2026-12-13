// Pure derivation of suspension stiffness, damping, travel, alignment angles and Ackermann steering
// (docs/PHYSICS_PLAN.md, Fase 2; docs/vehicles/modules/suspension.md; ADR-20).
// Knows no family: dimensions, wheel sprung mass, tire radius, steering angle and visual arch gap enter as inputs.
// Capability modules never import this file (ADR-01).
import type { SuspensionTravelClass } from '../modules/suspension';
import type { ProvenanceLabel } from './mass';

export const GRAVITY_METERS_PER_SECOND_SQUARED = 9.81;
const MILLIMETERS_PER_METER = 1000;
const DEGREES_PER_HALF_TURN = 180;
const FULL_CIRCLE_RADIANS = 2 * Math.PI;
const RIGHT_ANGLE_DEGREES = 90;

/** Physical jounce and rebound shares around static ride height (midpoint of dossier 60–70 % and 30–40 %). */
export const JOUNCE_TRAVEL_SHARE = 0.65;
export const REBOUND_TRAVEL_SHARE = 0.35;

/** Gap 11 (mantainer decision: option b): visual wheel bump stays clear of the fender lip. design-range. */
export const TIRE_SQUISH_ALLOWANCE_MILLIMETERS = 10;
export const ARCH_CLEARANCE_MARGIN_MILLIMETERS = 5;

const DEFAULT_TOE_IN_MILLIMETERS = 1;

export interface SuspensionTravelSpec {
  readonly label: string;
  readonly totalTravelRangeMillimeters: readonly [number, number];
  readonly designArchGapRangeMillimeters: readonly [number, number];
  readonly casterRangeDegrees: readonly [number, number];
  readonly kingpinInclinationRangeDegrees: readonly [number, number];
  readonly camberDegrees: number;
  readonly toeMillimeters: number;
}

/** Class bands from dossier D.4 (travel) and provisional `design-range` tables (arch gap and angles). */
export const SUSPENSION_TRAVEL_SPECS: Readonly<Record<SuspensionTravelClass, SuspensionTravelSpec>> = {
  sport: {
    label: 'Esportivo',
    totalTravelRangeMillimeters: [51, 102],
    designArchGapRangeMillimeters: [20, 30],
    casterRangeDegrees: [5, 7],
    kingpinInclinationRangeDegrees: [7, 10],
    camberDegrees: -1.5,
    toeMillimeters: DEFAULT_TOE_IN_MILLIMETERS,
  },
  'hatch-sedan': {
    label: 'Hatch/sedã',
    totalTravelRangeMillimeters: [76, 127],
    designArchGapRangeMillimeters: [30, 45],
    casterRangeDegrees: [3, 5],
    kingpinInclinationRangeDegrees: [8, 12],
    camberDegrees: -0.5,
    toeMillimeters: DEFAULT_TOE_IN_MILLIMETERS,
  },
  suv: {
    label: 'SUV',
    totalTravelRangeMillimeters: [150, 180],
    designArchGapRangeMillimeters: [40, 60],
    casterRangeDegrees: [3, 5],
    kingpinInclinationRangeDegrees: [9, 13],
    camberDegrees: -0.5,
    toeMillimeters: DEFAULT_TOE_IN_MILLIMETERS,
  },
  pickup: {
    label: 'Picape',
    totalTravelRangeMillimeters: [200, 250],
    designArchGapRangeMillimeters: [40, 60],
    casterRangeDegrees: [2, 4],
    kingpinInclinationRangeDegrees: [10, 14],
    camberDegrees: -0.5,
    toeMillimeters: DEFAULT_TOE_IN_MILLIMETERS,
  },
};

export interface AckermannInput {
  readonly innerMaxSteerDegrees: number;
  readonly trackWidthMeters: number;
  readonly wheelbaseMeters: number;
}

export interface DeriveSuspensionInput {
  readonly sprungMassPerWheelKilograms: number;
  readonly rideFrequencyHertz: number;
  readonly dampingRatio: number;
  readonly travelClass: SuspensionTravelClass;
  readonly trackWidthMeters: number;
  readonly wheelbaseMeters: number;
  readonly steerable: boolean;
  readonly innerMaxSteerDegrees: number;
  readonly tireRadiusMeters: number;
  readonly archGapMillimeters: number;
}

export interface AxleSteeringRange {
  readonly innerMaxSteerDegrees: number;
  readonly outerMaxSteerDegrees: number;
}

export interface AxleSuspension {
  readonly springRateNewtonsPerMeter: number;
  readonly dampingNewtonSecondsPerMeter: number;
  readonly staticDeflectionMillimeters: number;
  readonly totalTravelMillimeters: number;
  readonly jounceTravelMillimeters: number;
  readonly reboundTravelMillimeters: number;
  readonly visualJounceMillimeters: number;
  readonly archGapMillimeters: number;
  readonly casterDegrees: number;
  readonly kingpinInclinationDegrees: number;
  readonly camberDegrees: number;
  readonly toeMillimeters: number;
  readonly mechanicalTrailMillimeters: number;
  readonly steer?: AxleSteeringRange;
  readonly provenance: Readonly<Record<string, ProvenanceLabel>>;
}

const midpoint = (range: readonly [number, number]): number => (range[0] + range[1]) / 2;

const degreesToRadians = (degrees: number): number => (degrees * Math.PI) / DEGREES_PER_HALF_TURN;

const radiansToDegrees = (radians: number): number => (radians * DEGREES_PER_HALF_TURN) / Math.PI;

/** Outer wheel angle at 100 % Ackermann geometry: `cot(outer) - cot(inner) = track / wheelbase`. */
export function deriveAckermannOuterSteerDegrees(input: AckermannInput): number {
  if (!Number.isFinite(input.innerMaxSteerDegrees) || input.innerMaxSteerDegrees < 0 || input.innerMaxSteerDegrees >= RIGHT_ANGLE_DEGREES) {
    throw new RangeError('Inner steer angle must be in [0, 90) degrees.');
  }
  if (!Number.isFinite(input.wheelbaseMeters) || input.wheelbaseMeters <= 0) {
    throw new RangeError('Wheelbase must be positive for Ackermann steering.');
  }
  if (!Number.isFinite(input.trackWidthMeters) || input.trackWidthMeters < 0) {
    throw new RangeError('Track width must be non-negative.');
  }
  if (input.innerMaxSteerDegrees === 0) return 0;
  const cotInner = 1 / Math.tan(degreesToRadians(input.innerMaxSteerDegrees));
  const cotOuter = cotInner + input.trackWidthMeters / input.wheelbaseMeters;
  return radiansToDegrees(Math.atan2(1, cotOuter));
}

/** Visual wheel upward travel on screen without clipping the wheel arch lip (gap 11, option b). */
export function deriveVisualJounceMillimeters(jounceTravelMillimeters: number, archGapMillimeters: number): number {
  const maxVisualClearance = archGapMillimeters + TIRE_SQUISH_ALLOWANCE_MILLIMETERS - ARCH_CLEARANCE_MARGIN_MILLIMETERS;
  return Math.max(0, Math.min(jounceTravelMillimeters, maxVisualClearance));
}

function validateSuspensionInput(input: DeriveSuspensionInput): void {
  if (!Number.isFinite(input.sprungMassPerWheelKilograms) || input.sprungMassPerWheelKilograms <= 0) {
    throw new RangeError('Sprung mass per wheel must be positive.');
  }
  if (!Number.isFinite(input.rideFrequencyHertz) || input.rideFrequencyHertz <= 0) {
    throw new RangeError('Ride frequency must be positive.');
  }
  if (!Number.isFinite(input.dampingRatio) || input.dampingRatio < 0) {
    throw new RangeError('Damping ratio must be non-negative.');
  }
  if (!Number.isFinite(input.tireRadiusMeters) || input.tireRadiusMeters <= 0) {
    throw new RangeError('Tire radius must be positive.');
  }
  if (!Number.isFinite(input.archGapMillimeters)) {
    throw new RangeError('Arch gap must be finite.');
  }
}

/** Derives stiffness, damping, static sag, physical/visual travel, alignment angles and Ackermann steering for one axle. */
export function deriveSuspension(input: DeriveSuspensionInput): AxleSuspension {
  validateSuspensionInput(input);
  const angularFrequencyRadiansPerSecond = FULL_CIRCLE_RADIANS * input.rideFrequencyHertz;
  const rideRateNewtonsPerMeter =
    input.sprungMassPerWheelKilograms * angularFrequencyRadiansPerSecond * angularFrequencyRadiansPerSecond;
  // shortcut: pneu infinitamente rígido (kw = kr), trocar quando houver fonte de rigidez vertical do pneu; ζ continua usando rideRateNewtonsPerMeter.
  const springRateNewtonsPerMeter = rideRateNewtonsPerMeter;
  const dampingNewtonSecondsPerMeter =
    2 * input.dampingRatio * Math.sqrt(rideRateNewtonsPerMeter * input.sprungMassPerWheelKilograms);
  const staticDeflectionMillimeters =
    (GRAVITY_METERS_PER_SECOND_SQUARED / (angularFrequencyRadiansPerSecond * angularFrequencyRadiansPerSecond)) *
    MILLIMETERS_PER_METER;

  const spec = SUSPENSION_TRAVEL_SPECS[input.travelClass];
  const totalTravelMillimeters = midpoint(spec.totalTravelRangeMillimeters);
  const jounceTravelMillimeters = totalTravelMillimeters * JOUNCE_TRAVEL_SHARE;
  const reboundTravelMillimeters = totalTravelMillimeters * REBOUND_TRAVEL_SHARE;
  const visualJounceMillimeters = deriveVisualJounceMillimeters(jounceTravelMillimeters, input.archGapMillimeters);

  const casterDegrees = midpoint(spec.casterRangeDegrees);
  const kingpinInclinationDegrees = midpoint(spec.kingpinInclinationRangeDegrees);
  const mechanicalTrailMillimeters =
    input.tireRadiusMeters * Math.tan(degreesToRadians(casterDegrees)) * MILLIMETERS_PER_METER;

  const steer: AxleSteeringRange | undefined = input.steerable
    ? {
        innerMaxSteerDegrees: input.innerMaxSteerDegrees,
        outerMaxSteerDegrees: deriveAckermannOuterSteerDegrees({
          innerMaxSteerDegrees: input.innerMaxSteerDegrees,
          trackWidthMeters: input.trackWidthMeters,
          wheelbaseMeters: input.wheelbaseMeters,
        }),
      }
    : undefined;

  const provenance: Record<string, ProvenanceLabel> = {
    springRateNewtonsPerMeter: 'derived',
    dampingNewtonSecondsPerMeter: 'derived',
    staticDeflectionMillimeters: 'derived',
    totalTravelMillimeters: 'dossie',
    jounceTravelMillimeters: 'dossie',
    reboundTravelMillimeters: 'dossie',
    visualJounceMillimeters: 'design-range',
    archGapMillimeters: 'derived',
    casterDegrees: 'design-range',
    kingpinInclinationDegrees: 'design-range',
    camberDegrees: 'design-range',
    toeMillimeters: 'design-range',
    mechanicalTrailMillimeters: 'derived',
    ...(steer
      ? {
          'steer.innerMaxSteerDegrees': 'design-range',
          'steer.outerMaxSteerDegrees': 'derived',
        }
      : {}),
  };

  return {
    springRateNewtonsPerMeter,
    dampingNewtonSecondsPerMeter,
    staticDeflectionMillimeters,
    totalTravelMillimeters,
    jounceTravelMillimeters,
    reboundTravelMillimeters,
    visualJounceMillimeters,
    archGapMillimeters: input.archGapMillimeters,
    casterDegrees,
    kingpinInclinationDegrees,
    camberDegrees: spec.camberDegrees,
    toeMillimeters: spec.toeMillimeters,
    mechanicalTrailMillimeters,
    ...(steer ? { steer } : {}),
    provenance,
  };
}
