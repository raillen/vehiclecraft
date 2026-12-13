// Pure derivation of mass, weight distribution and center of mass (docs/PHYSICS_PLAN.md, Fase 1; ADR-21).
// Knows no family: the family hands in dimensions, density and the center-of-mass height fraction.
// Capability modules never import this file (ADR-01): derivation sits above them, in the model layer.
// Every table number carries its provenance (PHYSICS_PLAN §1.2): `dossie` has a source in
// docs/research/fisica-veicular.md, `design-range` is a provisional design choice, `derived` is computed from the other two.
import type { ChassisStructure } from '../modules/chassis';
import type { DrivenAxles, EnginePosition, OutputClass, PowertrainType } from '../modules/powertrain';

export type ProvenanceLabel = 'dossie' | 'design-range' | 'derived';

const PERCENT_DENOMINATOR = 100;
const EVEN_WEIGHT_FRACTION = 0.5;

/** Mass of the whole drivetrain (engine or motor, gearbox, battery, cooling). design-range, dossier gap 1. */
export const POWERTRAIN_MASS_KILOGRAMS: Readonly<Record<PowertrainType, number>> = {
  combustion: 180,
  hybrid: 260,
  electric: 450,
};

/**
 * Mass added to (or taken from) the drivetrain by the engine class: a bigger engine, cooling and exhaust weigh more (`design-range`, dossier gap 4).
 * shortcut: one table for combustion, hybrid and electric (an electric's class swaps battery and motor size, not a block), trocar quando houver fonte por tipo.
 */
export const OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS: Readonly<Record<OutputClass, number>> = {
  economy: -25,
  standard: 0,
  performance: 35,
  'high-performance': 80,
  work: 60,
};

/**
 * Scales the non-powertrain mass by chassis architecture (`design-range`).
 * Carbon monocoque follows the dossier anchor (< 80 kg vs ~300 kg steel BIW, <= 0.27 over ~30% structural share:
 * `1 - 0.30 * (1 - 0.27) = 0.781`); skateboard stays close to unibody because the battery lives in `POWERTRAIN_MASS_KILOGRAMS.electric`.
 */
export const STRUCTURE_MASS_FACTOR: Readonly<Record<ChassisStructure, number>> = {
  unibody: 1,
  'body-on-frame': 1.12,
  'space-frame': 0.9,
  'carbon-monocoque': 0.78,
  skateboard: 0.96,
};

/** Scales the center-of-mass height fraction: a floor-mounted battery lowers it. design-range. */
export const STRUCTURE_CENTER_OF_MASS_FACTOR: Readonly<Record<ChassisStructure, number>> = {
  unibody: 1,
  'body-on-frame': 1,
  'space-frame': 1,
  'carbon-monocoque': 1,
  skateboard: 0.85,
};

export interface DeriveMassInput {
  readonly lengthMeters: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly densityKilogramsPerCubicMeter: number;
  readonly structure: ChassisStructure;
  readonly powertrainType: PowertrainType;
  readonly outputClass: OutputClass;
  readonly massTrimPercent: number;
}

/** `(density × L × W × H × structure factor + powertrain mass + engine class offset) × (1 + trim / 100)`. */
export function deriveMass(input: DeriveMassInput): number {
  const envelopeVolumeCubicMeters = input.lengthMeters * input.widthMeters * input.heightMeters;
  const shellMassKilograms = input.densityKilogramsPerCubicMeter * envelopeVolumeCubicMeters * STRUCTURE_MASS_FACTOR[input.structure];
  const drivetrainMassKilograms = POWERTRAIN_MASS_KILOGRAMS[input.powertrainType] + OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS[input.outputClass];
  const untrimmedMassKilograms = shellMassKilograms + drivetrainMassKilograms;
  return untrimmedMassKilograms * (1 + input.massTrimPercent / PERCENT_DENOMINATOR);
}

export interface FrontWeightFraction {
  readonly fraction: number;
  readonly provenance: ProvenanceLabel;
}

const fromDossier = (fraction: number): FrontWeightFraction => ({ fraction, provenance: 'dossie' });
const fromDesignRange = (fraction: number): FrontWeightFraction => ({ fraction, provenance: 'design-range' });

type DrivenAxlesRow = Readonly<Partial<Record<DrivenAxles, FrontWeightFraction>>>;

// shortcut: AWD sem fonte própria, copia a célula traseira da mesma linha; trocar quando a lacuna 1 fechar.
function layoutRow(rearDrive: FrontWeightFraction, frontDrive?: FrontWeightFraction): DrivenAxlesRow {
  const allDrive = fromDesignRange(rearDrive.fraction);
  return frontDrive ? { front: frontDrive, rear: rearDrive, all: allDrive } : { rear: rearDrive, all: allDrive };
}

// A cell missing from the table is a layout that cannot exist (front drive with the motor behind the front axle).
const FRONT_FRACTION_BY_LAYOUT: Readonly<Record<EnginePosition, DrivenAxlesRow>> = {
  front: layoutRow(fromDossier(0.55), fromDossier(0.65)),
  'front-mid': layoutRow(fromDossier(0.5)),
  mid: layoutRow(fromDossier(0.45)),
  rear: layoutRow(fromDossier(0.35)),
};

/** An electric ignores the engine position: the motor sits on the axle it drives. design-range. */
const ELECTRIC_FRONT_FRACTION_BY_DRIVE: Readonly<Record<DrivenAxles, FrontWeightFraction>> = {
  front: fromDesignRange(0.55),
  rear: fromDesignRange(0.35),
  all: fromDesignRange(EVEN_WEIGHT_FRACTION),
};

export interface FrontWeightFractionInput {
  readonly powertrainType: PowertrainType;
  readonly enginePosition: EnginePosition;
  readonly drivenAxles: DrivenAxles;
}

/** Share of the weight on the front axle, or null when the layout is not available (the caller skips it). */
export function deriveFrontWeightFraction(input: FrontWeightFractionInput): FrontWeightFraction | null {
  if (input.powertrainType === 'electric') return ELECTRIC_FRONT_FRACTION_BY_DRIVE[input.drivenAxles];
  return FRONT_FRACTION_BY_LAYOUT[input.enginePosition][input.drivenAxles] ?? null;
}

export interface AxleLoads {
  readonly frontAxleLoadKilograms: number;
  readonly rearAxleLoadKilograms: number;
}

export function deriveAxleLoads(massKilograms: number, frontWeightFraction: number): AxleLoads {
  const frontAxleLoadKilograms = massKilograms * frontWeightFraction;
  return { frontAxleLoadKilograms, rearAxleLoadKilograms: massKilograms - frontAxleLoadKilograms };
}

export interface CenterOfMassInput {
  readonly frontWeightFraction: number;
  readonly wheelbaseMeters: number;
  readonly groundClearanceMeters: number;
  readonly heightMeters: number;
  /** Where the center of mass sits between the ground clearance and the roof, 0 (floor) to 1 (roof). */
  readonly centerOfMassHeightFraction: number;
  readonly structure: ChassisStructure;
}

/** Generator frame: +Y up, +Z toward the nose, origin on the ground at the middle of the wheelbase. */
export interface CenterOfMassMeters {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export function deriveCenterOfMass(input: CenterOfMassInput): CenterOfMassMeters {
  const bodyHeightMeters = input.heightMeters - input.groundClearanceMeters;
  const heightFraction = input.centerOfMassHeightFraction * STRUCTURE_CENTER_OF_MASS_FACTOR[input.structure];
  return {
    x: 0,
    y: input.groundClearanceMeters + heightFraction * bodyHeightMeters,
    z: (input.frontWeightFraction - EVEN_WEIGHT_FRACTION) * input.wheelbaseMeters,
  };
}

export type YawInertiaVehicleClass = 'car' | 'suv' | 'pickup';

/**
 * Yaw inertia coefficient `k` of `Iz = k * m * a * b` (a and b: distances from the center of mass to each axle).
 * Medians of the NHTSA vehicle inertia database (SAE 1999-01-1336, Heydinger et al., 1999), measured on real vehicles with driver:
 * passenger cars 1.095, SUVs 1.055, pickups 0.949. `dossie`.
 */
export const YAW_INERTIA_COEFFICIENTS: Readonly<Record<YawInertiaVehicleClass, number>> = {
  car: 1.095,
  suv: 1.055,
  pickup: 0.949,
};

export interface YawInertiaInput {
  readonly massKilograms: number;
  readonly frontWeightFraction: number;
  readonly wheelbaseMeters: number;
  readonly vehicleClass: YawInertiaVehicleClass;
}

/** Rotational inertia about the vertical axis through the center of mass, in kg·m². With `f = b / L`, a·b = L²·f·(1 − f). */
export function deriveYawInertia(input: YawInertiaInput): number {
  const axleDistanceProduct = input.wheelbaseMeters ** 2 * input.frontWeightFraction * (1 - input.frontWeightFraction);
  return YAW_INERTIA_COEFFICIENTS[input.vehicleClass] * input.massKilograms * axleDistanceProduct;
}
