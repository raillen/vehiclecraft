// Pure derivation of the engine torque curve, gearbox ratios and transmission efficiency (docs/PHYSICS_PLAN.md, Fase 3;
// docs/vehicles/modules/powertrain.md, "v6"). Knows no family: the powertrain type, engine class and gearing profile enter as inputs.
// Capability modules never import this file (ADR-01).
// Fase 4a (dossier gaps 4 and 5, primary sources of 13/12/2026): a row is `dossie` when a manufacturer sheet has a car whose peak power and
// peak torque (engines) or first and last total ratio (gearboxes) lie within +-15 % of the row; the sheet is named in `anchor`.
// Everything else stays `design-range` (idle, redline, the rpm of the peaks, the efficiency, the electric redline);
// the curves, the measured peaks and the dyno numbers are `derived` from those tables.
import type { GearingProfile, OutputClass, PowertrainType } from '../modules/powertrain';
import type { ProvenanceLabel } from './mass';

const SECONDS_PER_MINUTE = 60;
const WATTS_PER_KILOWATT = 1000;
const FULL_CIRCLE_RADIANS = 2 * Math.PI;

/** Idle torque as a share of the peak torque, and redline power as a share of the peak power (the curve falls past the peak). */
const IDLE_TORQUE_FRACTION = 0.6;
const REDLINE_POWER_FRACTION = 0.92;
/** The peaks reported by `deriveEngine` are measured on the curve at this resolution, not copied from the tables. */
const PEAK_SWEEP_STEP_REVOLUTIONS_PER_MINUTE = 50;
const ELECTRIC_REDLINE_REVOLUTIONS_PER_MINUTE = 14_000;

export const revolutionsPerMinuteToRadiansPerSecond = (revolutionsPerMinute: number): number =>
  (revolutionsPerMinute * FULL_CIRCLE_RADIANS) / SECONDS_PER_MINUTE;

export interface SourceAnchor {
  /** `dossie` when `anchor` names the manufacturer sheet within +-15 % of this row; otherwise `design-range` and `anchor` is null. */
  readonly provenance: ProvenanceLabel;
  readonly anchor: string | null;
}

const DESIGN_RANGE_ROW: SourceAnchor = { provenance: 'design-range', anchor: null };
const dossierRow = (anchor: string): SourceAnchor => ({ provenance: 'dossie', anchor });

export interface CombustionEngineSpec extends SourceAnchor {
  readonly targetPowerKilowatts: number;
  readonly peakTorqueNewtonMeters: number;
  readonly torquePeakRevolutionsPerMinute: number;
  readonly powerPeakRevolutionsPerMinute: number;
  readonly idleRevolutionsPerMinute: number;
  readonly redlineRevolutionsPerMinute: number;
}

/** Hybrid reuses the combustion row of the same class. shortcut: sem assistência elétrica modelada, trocar quando houver fonte. */
export const COMBUSTION_ENGINE_SPECS: Readonly<Record<OutputClass, CombustionEngineSpec>> = {
  // Hyundai HB20 1.0 12V flex (ficha Hyundai CSA, MY26/27): 58.8 kW @ 6200 / 100 N·m @ 4500.
  economy: { ...dossierRow('Hyundai HB20 1.0: 58,8 kW, 100 N·m'), targetPowerKilowatts: 60, peakTorqueNewtonMeters: 110, torquePeakRevolutionsPerMinute: 3500, powerPeakRevolutionsPerMinute: 5800, idleRevolutionsPerMinute: 850, redlineRevolutionsPerMinute: 6300 },
  // VW 1.0 TSI ethanol (presskit T-Cross 200 TSI): 94 kW @ 5500 / 200 N·m @ 2000–3500.
  standard: { ...dossierRow('VW 1.0 TSI (T-Cross 200 TSI, etanol): 94 kW, 200 N·m'), targetPowerKilowatts: 100, peakTorqueNewtonMeters: 190, torquePeakRevolutionsPerMinute: 4000, powerPeakRevolutionsPerMinute: 6000, idleRevolutionsPerMinute: 800, redlineRevolutionsPerMinute: 6500 },
  // VW Golf GTI 2.0 TSI (presskit): 169 kW, 350 N·m; Nissan RB26DETT (Nissan Heritage): 206 kW, 392 N·m.
  // Row at the RB26 end (15/12/2026): at 180 kW the rotating mass of ADR-31 left Evo, R34 and roadster above 6.5 s.
  performance: { ...dossierRow('VW Golf GTI 2.0 TSI: 169 kW, 350 N·m; Nissan RB26DETT: 206 kW, 392 N·m'), targetPowerKilowatts: 206, peakTorqueNewtonMeters: 392, torquePeakRevolutionsPerMinute: 3000, powerPeakRevolutionsPerMinute: 6200, idleRevolutionsPerMinute: 850, redlineRevolutionsPerMinute: 7000 },
  // Ford Mustang GT 5.0 V8 (ford.com, 2026): 486 hp = 362 kW, 418 lb·ft = 567 N·m (480 hp = 358 kW, 563 N·m without the active exhaust).
  'high-performance': { ...dossierRow('Ford Mustang GT 5.0 V8: 358 kW, 563 N·m'), targetPowerKilowatts: 330, peakTorqueNewtonMeters: 540, torquePeakRevolutionsPerMinute: 4800, powerPeakRevolutionsPerMinute: 7000, idleRevolutionsPerMinute: 900, redlineRevolutionsPerMinute: 7800 },
  // Toyota Hilux 1GD-FTV (Toyota UK): 150 kW, 500 N·m is 20 % and 16 % above this row: outside the band, so it stays our own proposal.
  work: { ...DESIGN_RANGE_ROW, targetPowerKilowatts: 120, peakTorqueNewtonMeters: 420, torquePeakRevolutionsPerMinute: 1800, powerPeakRevolutionsPerMinute: 3600, idleRevolutionsPerMinute: 750, redlineRevolutionsPerMinute: 4500 },
};

export interface ElectricMotorSpec extends SourceAnchor {
  readonly powerKilowatts: number;
  readonly torqueNewtonMeters: number;
}

export const ELECTRIC_MOTOR_SPECS: Readonly<Record<OutputClass, ElectricMotorSpec>> = {
  // BYD Dolphin Plus (ficha BYD Brasil): 150,0 kW, 310 N·m; Nissan Leaf 2026 (Nissan USA): 159,6 kW, 353,9 N·m. The other rows have
  // only secondary electric anchors (Tesla Model 3 Performance, EV Database) or none: they stay `design-range`.
  economy: { ...DESIGN_RANGE_ROW, powerKilowatts: 70, torqueNewtonMeters: 220 },
  standard: { ...dossierRow('BYD Dolphin Plus: 150,0 kW, 310 N·m'), powerKilowatts: 150, torqueNewtonMeters: 310 },
  performance: { ...DESIGN_RANGE_ROW, powerKilowatts: 260, torqueNewtonMeters: 450 },
  'high-performance': { ...DESIGN_RANGE_ROW, powerKilowatts: 450, torqueNewtonMeters: 750 },
  work: { ...DESIGN_RANGE_ROW, powerKilowatts: 220, torqueNewtonMeters: 550 },
};

export interface TorquePoint {
  readonly revolutionsPerMinute: number;
  readonly torqueNewtonMeters: number;
}

export interface DerivedEngine {
  readonly powertrainType: PowertrainType;
  readonly outputClass: OutputClass;
  readonly idleRevolutionsPerMinute: number;
  readonly redlineRevolutionsPerMinute: number;
  /** Combustion: idle, torque peak, power peak and redline, joined by straight lines. Electric: the plateau of constant torque. */
  readonly torqueCurve: readonly TorquePoint[];
  /** Electric only: past the last curve point the motor holds this power, so the torque falls as `P / ω`. */
  readonly constantPowerWatts: number | null;
  /** Measured on the curve (maximum of `T · ω` over a 50 rpm sweep), not copied from the class table. */
  readonly peakPowerKilowatts: number;
  readonly peakTorqueNewtonMeters: number;
  readonly provenance: Readonly<Record<string, ProvenanceLabel>>;
}

function buildCombustionCurve(spec: CombustionEngineSpec): readonly TorquePoint[] {
  const targetPowerWatts = spec.targetPowerKilowatts * WATTS_PER_KILOWATT;
  const torqueAtPowerPeak = targetPowerWatts / revolutionsPerMinuteToRadiansPerSecond(spec.powerPeakRevolutionsPerMinute);
  const torqueAtRedline = (REDLINE_POWER_FRACTION * targetPowerWatts) / revolutionsPerMinuteToRadiansPerSecond(spec.redlineRevolutionsPerMinute);
  return [
    { revolutionsPerMinute: spec.idleRevolutionsPerMinute, torqueNewtonMeters: IDLE_TORQUE_FRACTION * spec.peakTorqueNewtonMeters },
    { revolutionsPerMinute: spec.torquePeakRevolutionsPerMinute, torqueNewtonMeters: spec.peakTorqueNewtonMeters },
    { revolutionsPerMinute: spec.powerPeakRevolutionsPerMinute, torqueNewtonMeters: torqueAtPowerPeak },
    { revolutionsPerMinute: spec.redlineRevolutionsPerMinute, torqueNewtonMeters: torqueAtRedline },
  ];
}

function interpolateTorque(curve: readonly TorquePoint[], revolutionsPerMinute: number): number {
  const first = curve[0];
  const last = curve[curve.length - 1];
  if (!first || !last) throw new RangeError('A torque curve needs at least one point.');
  if (revolutionsPerMinute <= first.revolutionsPerMinute) return first.torqueNewtonMeters;
  if (revolutionsPerMinute >= last.revolutionsPerMinute) return last.torqueNewtonMeters;
  const upperIndex = curve.findIndex((point) => point.revolutionsPerMinute >= revolutionsPerMinute);
  const lower = curve[upperIndex - 1];
  const upper = curve[upperIndex];
  if (!lower || !upper) throw new RangeError('Torque curve points must be sorted by revolutions per minute.');
  const fraction = (revolutionsPerMinute - lower.revolutionsPerMinute) / (upper.revolutionsPerMinute - lower.revolutionsPerMinute);
  return lower.torqueNewtonMeters + fraction * (upper.torqueNewtonMeters - lower.torqueNewtonMeters);
}

export type EngineCurveSource = Pick<DerivedEngine, 'torqueCurve' | 'constantPowerWatts' | 'redlineRevolutionsPerMinute'>;

/** Engine torque at a given speed of rotation: zero past the redline (the limiter), and `P / ω` past the electric plateau. */
export function torqueAtRevolutions(engine: EngineCurveSource, revolutionsPerMinute: number): number {
  if (revolutionsPerMinute > engine.redlineRevolutionsPerMinute) return 0;
  const plateauEnd = engine.torqueCurve[engine.torqueCurve.length - 1];
  if (engine.constantPowerWatts !== null && plateauEnd && revolutionsPerMinute > plateauEnd.revolutionsPerMinute) {
    return engine.constantPowerWatts / revolutionsPerMinuteToRadiansPerSecond(revolutionsPerMinute);
  }
  return interpolateTorque(engine.torqueCurve, revolutionsPerMinute);
}

export const powerKilowattsAt = (engine: EngineCurveSource, revolutionsPerMinute: number): number =>
  (torqueAtRevolutions(engine, revolutionsPerMinute) * revolutionsPerMinuteToRadiansPerSecond(revolutionsPerMinute)) / WATTS_PER_KILOWATT;

function measurePeaks(engine: EngineCurveSource & Pick<DerivedEngine, 'idleRevolutionsPerMinute'>): Pick<DerivedEngine, 'peakPowerKilowatts' | 'peakTorqueNewtonMeters'> {
  let peakPowerKilowatts = 0;
  let peakTorqueNewtonMeters = 0;
  const sweep = (revolutionsPerMinute: number): void => {
    peakPowerKilowatts = Math.max(peakPowerKilowatts, powerKilowattsAt(engine, revolutionsPerMinute));
    peakTorqueNewtonMeters = Math.max(peakTorqueNewtonMeters, torqueAtRevolutions(engine, revolutionsPerMinute));
  };
  for (let rpm = engine.idleRevolutionsPerMinute; rpm < engine.redlineRevolutionsPerMinute; rpm += PEAK_SWEEP_STEP_REVOLUTIONS_PER_MINUTE) sweep(rpm);
  sweep(engine.redlineRevolutionsPerMinute);
  return { peakPowerKilowatts, peakTorqueNewtonMeters };
}

export interface DeriveEngineInput {
  readonly powertrainType: PowertrainType;
  readonly outputClass: OutputClass;
}

export function deriveEngine(input: DeriveEngineInput): DerivedEngine {
  const provenanceOf = (row: SourceAnchor): Readonly<Record<string, ProvenanceLabel>> => ({
    torqueCurve: 'derived',
    idleRevolutionsPerMinute: 'design-range',
    redlineRevolutionsPerMinute: 'design-range',
    peakPowerKilowatts: row.provenance,
    peakTorqueNewtonMeters: row.provenance,
  });
  if (input.powertrainType === 'electric') {
    const spec = ELECTRIC_MOTOR_SPECS[input.outputClass];
    const powerWatts = spec.powerKilowatts * WATTS_PER_KILOWATT;
    const baseRevolutionsPerMinute = ((powerWatts / spec.torqueNewtonMeters) * SECONDS_PER_MINUTE) / FULL_CIRCLE_RADIANS;
    const shape = {
      powertrainType: input.powertrainType,
      outputClass: input.outputClass,
      idleRevolutionsPerMinute: 0,
      redlineRevolutionsPerMinute: ELECTRIC_REDLINE_REVOLUTIONS_PER_MINUTE,
      torqueCurve: [
        { revolutionsPerMinute: 0, torqueNewtonMeters: spec.torqueNewtonMeters },
        { revolutionsPerMinute: baseRevolutionsPerMinute, torqueNewtonMeters: spec.torqueNewtonMeters },
      ],
      constantPowerWatts: powerWatts,
    };
    return { ...shape, ...measurePeaks(shape), provenance: provenanceOf(spec) };
  }
  const spec = COMBUSTION_ENGINE_SPECS[input.outputClass];
  const shape = {
    powertrainType: input.powertrainType,
    outputClass: input.outputClass,
    idleRevolutionsPerMinute: spec.idleRevolutionsPerMinute,
    redlineRevolutionsPerMinute: spec.redlineRevolutionsPerMinute,
    torqueCurve: buildCombustionCurve(spec),
    constantPowerWatts: null,
  };
  return { ...shape, ...measurePeaks(shape), provenance: provenanceOf(spec) };
}

interface GearingSpec {
  /** First gear to last gear, decreasing. */
  readonly gearRatios: readonly number[];
  readonly finalDriveRatio: number;
}

export interface GearingTableRow extends GearingSpec, SourceAnchor {}

/**
 * Totals (gear x final) of the open sample of manufacturer sheets run from 12.7 to 19.8 in first and 2.1 to 3.9 in the last gear (Fase 4a).
 * - `short` 16.9 / 3.73: Hyundai HB20 1.0 manual, 3.909…0.774, final 5.063, totals 19.79 / 3.92 (ficha Hyundai CSA).
 * - `medium` 14.43 / 3.12: Mazda MX-5 2020 manual, 5.087…1.000, final 2.866, totals 14.58 / 2.87 (Mazda USA specs).
 * - `long` 12.96 / 2.59: Hyundai HB20 1.0T automatic, 4.400…0.774, final 3.383, totals 14.89 / 2.62 (ficha Hyundai CSA).
 *   The Fase 3 final drive of 3.00 gave a first total of 10.8, below the envelope: it rose to 3.60, the smallest round value that enters it.
 */
export const GEARING_SPECS: Readonly<Record<GearingProfile, GearingTableRow>> = {
  short: { ...dossierRow('Hyundai HB20 1.0 manual: totais 19,79 / 3,92'), gearRatios: [3.8, 2.2, 1.45, 1.05, 0.84], finalDriveRatio: 4.44 },
  medium: { ...dossierRow('Mazda MX-5 2020 manual: totais 14,58 / 2,87'), gearRatios: [3.7, 2.05, 1.35, 1.0, 0.8], finalDriveRatio: 3.9 },
  long: { ...dossierRow('Hyundai HB20 1.0T automático: totais 14,89 / 2,62'), gearRatios: [3.6, 1.95, 1.28, 0.95, 0.72], finalDriveRatio: 3.6 },
};

/** An electric motor has one ratio and ignores the gearing profile. No manufacturer sheet published an electric reduction: `design-range`. */
export const ELECTRIC_GEARING_SPEC: GearingTableRow = { ...DESIGN_RANGE_ROW, gearRatios: [1], finalDriveRatio: 9.0 };

export const DRIVETRAIN_EFFICIENCY: Readonly<Record<PowertrainType, number>> = {
  combustion: 0.85,
  hybrid: 0.85,
  electric: 0.9,
};

export interface DeriveGearingInput {
  readonly powertrainType: PowertrainType;
  readonly gearingProfile: GearingProfile;
}

export interface DerivedGearing extends GearingSpec {
  readonly efficiency: number;
  readonly provenance: Readonly<Record<string, ProvenanceLabel>>;
}

export function deriveGearing(input: DeriveGearingInput): DerivedGearing {
  const spec = input.powertrainType === 'electric' ? ELECTRIC_GEARING_SPEC : GEARING_SPECS[input.gearingProfile];
  return {
    gearRatios: spec.gearRatios,
    finalDriveRatio: spec.finalDriveRatio,
    efficiency: DRIVETRAIN_EFFICIENCY[input.powertrainType],
    provenance: { gearRatios: spec.provenance, finalDriveRatio: spec.provenance, efficiency: 'design-range' },
  };
}
