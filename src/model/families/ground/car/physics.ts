// Mass and suspension of `ground.car`: density/center-of-mass tables per real-car class,
// axle suspension derivation and warnings (docs/vehicles/modules/chassis.md, suspension.md).
// Pure derivations live in src/model/physics/{mass,suspension}.ts.
// Fase 4a: the floor of the SUV mass range and the center-of-mass fractions were recalibrated against primary sources
// (docs/research/fisica-veicular.md §6, gaps 1 and 2); densities, the other ranges and travel/arch-gap thresholds stay `design-range`.
import type { Diagnostic, ParameterRecord } from '../../../assets/contract';
import { readNumber } from '../../../assets/parameter-schema';
import { readChassisStructure, readMassTrimPercent } from '../../../modules/chassis';
import { readDrivenAxles, readEnginePosition, readOutputClass, readPowertrainType } from '../../../modules/powertrain';
import {
  readDampingRatio,
  readRideFrequencyHertz,
  readSuspensionFrontType,
  readSuspensionRearType,
  readSuspensionTravelClass,
  type SuspensionTravelClass,
  type SuspensionType,
} from '../../../modules/suspension';
import {
  deriveAxleLoads,
  deriveCenterOfMass,
  deriveFrontWeightFraction,
  deriveMass,
  deriveYawInertia,
  type AxleLoads,
  type CenterOfMassMeters,
  type FrontWeightFraction,
  type YawInertiaVehicleClass,
} from '../../../physics/mass';
import {
  deriveSuspension,
  deriveVisualJounceMillimeters,
  JOUNCE_TRAVEL_SHARE,
  SUSPENSION_TRAVEL_SPECS,
  type AxleSuspension,
} from '../../../physics/suspension';
import { CAR_MAX_STEER_DEGREES, computeCarLayout, type CarLayout } from './layout';
import { CITY_CAR_MAX_LENGTH_METERS, classifyProportionSegment, type ProportionSegment } from './proportions';

const WHEELS_PER_AXLE = 2;

interface CarMassClass {
  readonly label: string;
  readonly densityKilogramsPerCubicMeter: number;
  /** Center-of-mass height between the ground clearance and the roof, 0 (floor) to 1 (roof). */
  readonly centerOfMassHeightFraction: number;
  readonly massRangeKilograms: readonly [number, number];
  /** Which NHTSA median of `Iz = k·m·a·b` this class uses. */
  readonly yawInertiaClass: YawInertiaVehicleClass;
}

/**
 * Center-of-mass fractions were tuned so every preset lands inside the measured band of NHTSA / SAE 1999-01-1336
 * (passenger cars 0.51–0.56 m, SUVs 0.60–0.75 m, pickups 0.55–0.71 m, p10–p90), within ±0.015 m where one fraction must serve
 * presets that straddle the band (hatch urbano, cupê esportivo). The measured heights include the driver and ours do not:
 * the fraction stays `design-range`, tuned against `dossie` bands.
 * Mass floors: SUV 1,200 kg is `dossie` (VW T-Cross 1,252 kg, presskit); sedã 1,100 kg is `design-range` (Chevrolet Opala 1,125 kg is only a secondary source).
 */
export const CAR_MASS_CLASSES: Readonly<Record<ProportionSegment, CarMassClass>> = {
  'hatch-city': { label: 'Hatch urbano', densityKilogramsPerCubicMeter: 90, centerOfMassHeightFraction: 0.297, massRangeKilograms: [550, 1550], yawInertiaClass: 'car' },
  hatch: { label: 'Hatch', densityKilogramsPerCubicMeter: 100, centerOfMassHeightFraction: 0.307, massRangeKilograms: [1000, 1650], yawInertiaClass: 'car' },
  sedan: { label: 'Sedã', densityKilogramsPerCubicMeter: 103, centerOfMassHeightFraction: 0.3, massRangeKilograms: [1100, 1850], yawInertiaClass: 'car' },
  wagon: { label: 'Perua', densityKilogramsPerCubicMeter: 104, centerOfMassHeightFraction: 0.29, massRangeKilograms: [1250, 1950], yawInertiaClass: 'car' },
  'coupe-sport': { label: 'Cupê esportivo', densityKilogramsPerCubicMeter: 115, centerOfMassHeightFraction: 0.343, massRangeKilograms: [1050, 1800], yawInertiaClass: 'car' },
  suv: { label: 'SUV', densityKilogramsPerCubicMeter: 105, centerOfMassHeightFraction: 0.31, massRangeKilograms: [1200, 2400], yawInertiaClass: 'suv' },
  pickup: { label: 'Picape', densityKilogramsPerCubicMeter: 90, centerOfMassHeightFraction: 0.3, massRangeKilograms: [1050, 2700], yawInertiaClass: 'pickup' },
};

export interface CarMassProperties {
  readonly massClass: ProportionSegment;
  readonly massKilograms: number;
  /** Null when the powertrain layout is not available: the distribution and the center of mass are then unknown. */
  readonly frontWeight: FrontWeightFraction | null;
  readonly axleLoads: AxleLoads | null;
  readonly centerOfMass: CenterOfMassMeters | null;
  /** Rotation about the vertical axis in kg·m²; null together with the distribution. */
  readonly yawInertiaKilogramSquareMeters: number | null;
}

export function deriveCarMassProperties(parameters: ParameterRecord, layout: CarLayout = computeCarLayout(parameters)): CarMassProperties {
  // shortcut: cockpit aberto conta como cupê esportivo, trocar se surgir classe roadster.
  const segment = classifyProportionSegment(parameters) ?? 'coupe-sport';
  // Uma sedã de menos de 4 m (Mini clássico) pesa como citadino, não como sedã média.
  const massClass = segment === 'sedan' && readNumber(parameters, 'car.lengthMeters') < CITY_CAR_MAX_LENGTH_METERS ? 'hatch-city' : segment;
  const classTable = CAR_MASS_CLASSES[massClass];
  const heightMeters = readNumber(parameters, 'car.heightMeters');
  const groundClearanceMeters = readNumber(parameters, 'car.groundClearanceMeters');
  const structure = readChassisStructure(parameters);
  const powertrainType = readPowertrainType(parameters);
  const massKilograms = deriveMass({
    lengthMeters: readNumber(parameters, 'car.lengthMeters'),
    widthMeters: readNumber(parameters, 'car.widthMeters'),
    heightMeters,
    densityKilogramsPerCubicMeter: classTable.densityKilogramsPerCubicMeter,
    structure,
    powertrainType,
    outputClass: readOutputClass(parameters),
    massTrimPercent: readMassTrimPercent(parameters),
  });
  const frontWeight = deriveFrontWeightFraction({
    powertrainType,
    enginePosition: readEnginePosition(parameters),
    drivenAxles: readDrivenAxles(parameters),
  });
  if (!frontWeight) return { massClass, massKilograms, frontWeight: null, axleLoads: null, centerOfMass: null, yawInertiaKilogramSquareMeters: null };
  const wheelbaseMeters = layout.zFrontAxle - layout.zRearAxle;
  return {
    massClass,
    massKilograms,
    frontWeight,
    axleLoads: deriveAxleLoads(massKilograms, frontWeight.fraction),
    yawInertiaKilogramSquareMeters: deriveYawInertia({
      massKilograms,
      frontWeightFraction: frontWeight.fraction,
      wheelbaseMeters,
      vehicleClass: classTable.yawInertiaClass,
    }),
    centerOfMass: deriveCenterOfMass({
      frontWeightFraction: frontWeight.fraction,
      wheelbaseMeters,
      groundClearanceMeters,
      heightMeters,
      centerOfMassHeightFraction: classTable.centerOfMassHeightFraction,
      structure,
    }),
  };
}

/** Brazilian thousands separator without locale data, so the message is the same in every runtime. */
const formatKilograms = (kilograms: number): string => `${Math.round(kilograms)}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Warning when the derived mass leaves the class range; skipped when the powertrain layout is unavailable. */
export function massOutOfClassWarning(parameters: ParameterRecord, layout: CarLayout): Diagnostic | null {
  const properties = deriveCarMassProperties(parameters, layout);
  if (!properties.frontWeight) return null;
  const { label, massRangeKilograms } = CAR_MASS_CLASSES[properties.massClass];
  const [minimumKilograms, maximumKilograms] = massRangeKilograms;
  const roundedMassKilograms = Math.round(properties.massKilograms);
  if (roundedMassKilograms >= minimumKilograms && roundedMassKilograms <= maximumKilograms) return null;
  const isHeavy = roundedMassKilograms > maximumKilograms;
  const advice = isHeavy
    ? 'Reduza o "Ajuste de massa", escolha uma estrutura mais leve ou confira as dimensões do carro.'
    : 'Aumente o "Ajuste de massa" ou confira as dimensões do carro.';
  return {
    code: 'CAR_MASS_OUT_OF_CLASS',
    severity: 'warning',
    path: 'parameters.chassis.massTrimPercent',
    message: `Massa estimada de ${formatKilograms(properties.massKilograms)} kg ${isHeavy ? 'passa da' : 'fica abaixo da'} faixa de ${label} (${formatKilograms(minimumKilograms)}–${formatKilograms(maximumKilograms)} kg).`,
    hint: `${advice} As faixas por classe são provisórias (a fonte de massas ainda está em aprovação), por isso é só um aviso.`,
    relatedPaths: ['chassis.massTrimPercent', 'chassis.structure', 'powertrain.type', 'car.lengthMeters', 'car.widthMeters', 'car.heightMeters', 'car.bodyStyle'],
  };
}

export interface CarSuspensionProperties {
  readonly travelClass: SuspensionTravelClass;
  readonly frontType: SuspensionType;
  readonly rearType: SuspensionType;
  /** Null when the powertrain layout is not available (axle loads are then unknown). */
  readonly front: AxleSuspension | null;
  readonly rear: AxleSuspension | null;
}

export function deriveCarSuspension(parameters: ParameterRecord, layout: CarLayout = computeCarLayout(parameters)): CarSuspensionProperties {
  const mass = deriveCarMassProperties(parameters, layout);
  const frontType = readSuspensionFrontType(parameters);
  const rearType = readSuspensionRearType(parameters);
  const travelClass = readSuspensionTravelClass(parameters);
  if (!mass.axleLoads) return { travelClass, frontType, rearType, front: null, rear: null };
  const rideFrequencyHertz = readRideFrequencyHertz(parameters);
  const dampingRatio = readDampingRatio(parameters);
  const wheelbaseMeters = layout.zFrontAxle - layout.zRearAxle;
  const archGapMillimeters = readNumber(parameters, 'car.archClearanceMm');
  return {
    travelClass,
    frontType,
    rearType,
    front: deriveSuspension({
      sprungMassPerWheelKilograms: mass.axleLoads.frontAxleLoadKilograms / WHEELS_PER_AXLE,
      rideFrequencyHertz,
      dampingRatio,
      travelClass,
      trackWidthMeters: (layout.halfTrack + layout.wheelShift) * WHEELS_PER_AXLE,
      wheelbaseMeters,
      steerable: true,
      innerMaxSteerDegrees: CAR_MAX_STEER_DEGREES,
      tireRadiusMeters: layout.wheel.tireRadius,
      archGapMillimeters,
    }),
    rear: deriveSuspension({
      sprungMassPerWheelKilograms: mass.axleLoads.rearAxleLoadKilograms / WHEELS_PER_AXLE,
      rideFrequencyHertz,
      dampingRatio,
      travelClass,
      trackWidthMeters: (layout.rearHalfTrack + layout.wheelShift) * WHEELS_PER_AXLE,
      wheelbaseMeters,
      steerable: false,
      innerMaxSteerDegrees: 0,
      tireRadiusMeters: layout.rearWheel.tireRadius,
      archGapMillimeters,
    }),
  };
}

/** Warning when `car.archClearanceMm` is narrower than the travel class's design arch gap (gap 11, option b). */
export function suspensionArchClashWarning(parameters: ParameterRecord): Diagnostic | null {
  const travelClass = readSuspensionTravelClass(parameters);
  const archClearanceMm = readNumber(parameters, 'car.archClearanceMm');
  const spec = SUSPENSION_TRAVEL_SPECS[travelClass];
  const minimumArchGapMillimeters = spec.designArchGapRangeMillimeters[0];
  if (archClearanceMm >= minimumArchGapMillimeters) return null;
  const physicalJounceMillimeters = ((spec.totalTravelRangeMillimeters[0] + spec.totalTravelRangeMillimeters[1]) / 2) * JOUNCE_TRAVEL_SHARE;
  const visualJounceMillimeters = Math.round(deriveVisualJounceMillimeters(physicalJounceMillimeters, archClearanceMm));
  return {
    code: 'CAR_SUSPENSION_ARCH_CLASH',
    severity: 'warning',
    path: 'parameters.car.archClearanceMm',
    message: `Com folga de ${archClearanceMm} mm, a roda sobe só ${visualJounceMillimeters} mm na tela; o curso ${spec.label} pede pelo menos ${minimumArchGapMillimeters} mm de folga na caixa de roda.`,
    hint: `Aumente "Folga da caixa de roda" para pelo menos ${minimumArchGapMillimeters} mm ou escolha outro curso em "Curso da suspensão".`,
    relatedPaths: ['car.archClearanceMm', 'suspension.travelClass'],
  };
}
