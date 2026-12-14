// What a car sounds like, derived from its recipe and its physics summary (ADR-22). Pure data: the synthesizer in `core/audio`
// reads it and nothing here knows about audio code, the DOM or a family. Deriving it adds no field to `AssetMetadata`.
import type { ParameterRecord, VehiclePhysicsSummary } from '../assets/contract';
import { readNumber, readString } from '../assets/parameter-schema';
import { readEngineLayout, readOutputClass } from '../modules/powertrain';
import { ENGINE_LAYOUTS, type EngineLayout } from './engine-layouts';
import { deriveThermoEngineSpec, type ThermoEngineSpec } from './thermo-engine';

/** How the exhaust of each `powertrain.exhaustLayout` sounds: pipe length sets the booming modes, openness the bite. */
interface ExhaustAcoustics {
  readonly pipeLengthMeters: number;
  /** One pipe per bank on the V and boxer layouts (true), or the banks merged into a single pipe (false). */
  readonly isSeparatePerBank: boolean;
  /** 0 = a restrictive muffler, 1 = straight-through. */
  readonly basePipeOpenness: number;
}

const DEFAULT_EXHAUST_ACOUSTICS: ExhaustAcoustics = { pipeLengthMeters: 1.9, isSeparatePerBank: false, basePipeOpenness: 0.3 };

export const EXHAUST_ACOUSTICS: Readonly<Record<string, ExhaustAcoustics>> = {
  single: DEFAULT_EXHAUST_ACOUSTICS,
  'dual-side': { pipeLengthMeters: 1.7, isSeparatePerBank: true, basePipeOpenness: 0.5 },
  'center-twin': { pipeLengthMeters: 1.6, isSeparatePerBank: false, basePipeOpenness: 0.55 },
  'quad-sport': { pipeLengthMeters: 1.5, isSeparatePerBank: true, basePipeOpenness: 0.8 },
  'jdm-angled': { pipeLengthMeters: 1.4, isSeparatePerBank: false, basePipeOpenness: 0.75 },
};

const TIP_DIAMETER_RANGE_MILLIMETERS = { min: 35, max: 120 } as const;
const TIP_DIAMETER_OPENNESS_SPAN = 0.3;
const DEFAULT_TIP_DIAMETER_MILLIMETERS = 50;
/** Peak torque at which the engine has its full "body" (pulse energy). Larger engines are louder and lower. */
const FULL_BODY_TORQUE_NEWTON_METERS = 600;
const MINIMUM_BODY_FRACTION = 0.12;

export interface EngineSoundProfile {
  readonly kind: 'combustion' | 'electric';
  /** The layout whose firing order drives the pulses. On an electric it is the default layout and is never read. */
  readonly layout: EngineLayout;
  readonly idleRevolutionsPerMinute: number;
  readonly redlineRevolutionsPerMinute: number;
  /** 0–1: how much energy each ignition carries, from the peak torque. */
  readonly bodyFraction: number;
  readonly exhaust: {
    readonly pipeLengthMeters: number;
    /** Independent pipes: 2 on a V or boxer with a separate-per-bank exhaust, else 1. */
    readonly channelCount: 1 | 2;
    /** 0–1, from the layout and the tip diameter: more open is brighter and louder. */
    readonly opennessFraction: number;
  };
  /** Text hashed into the noise seed, so one car always sounds the same. */
  readonly noiseSeedText: string;
  /** Thermodynamic cycle spec (ADR-23): absent on electric and rotary, which keep the parametric pulses. */
  readonly thermo?: ThermoEngineSpec;
}

const clampFraction = (value: number): number => Math.min(1, Math.max(0, value));

function exhaustAcousticsOf(parameters: ParameterRecord): { acoustics: ExhaustAcoustics; layoutKey: string; tipDiameterMillimeters: number } {
  const layoutKey = readString(parameters, 'powertrain.exhaustLayout');
  const tipDiameter = readNumber(parameters, 'powertrain.exhaustTipDiameterMm');
  return {
    acoustics: EXHAUST_ACOUSTICS[layoutKey] ?? DEFAULT_EXHAUST_ACOUSTICS,
    layoutKey,
    tipDiameterMillimeters: Number.isFinite(tipDiameter) ? tipDiameter : DEFAULT_TIP_DIAMETER_MILLIMETERS,
  };
}

/** The profile of the car, or null when the asset has no physics summary (no revolutions to follow, so no engine sound). */
export function deriveEngineSoundProfile(parameters: ParameterRecord, physics: VehiclePhysicsSummary | undefined): EngineSoundProfile | null {
  if (!physics) return null;
  const { acoustics, layoutKey, tipDiameterMillimeters } = exhaustAcousticsOf(parameters);
  const layout = ENGINE_LAYOUTS[readEngineLayout(parameters)];
  const tipFraction = clampFraction(
    (tipDiameterMillimeters - TIP_DIAMETER_RANGE_MILLIMETERS.min) / (TIP_DIAMETER_RANGE_MILLIMETERS.max - TIP_DIAMETER_RANGE_MILLIMETERS.min),
  );
  const isElectric = physics.engine.type === 'electric';
  const thermo =
    isElectric || layout.arrangement === 'rotary'
      ? null
      : deriveThermoEngineSpec({
          layout,
          outputClass: readOutputClass(parameters),
          peakTorqueNewtonMeters: physics.engine.peakTorqueNewtonMeters,
          exhaustTipDiameterMillimeters: tipDiameterMillimeters,
        });
  return {
    kind: isElectric ? 'electric' : 'combustion',
    layout,
    idleRevolutionsPerMinute: physics.engine.idleRevolutionsPerMinute,
    redlineRevolutionsPerMinute: physics.engine.redlineRevolutionsPerMinute,
    bodyFraction: Math.max(MINIMUM_BODY_FRACTION, clampFraction(physics.engine.peakTorqueNewtonMeters / FULL_BODY_TORQUE_NEWTON_METERS)),
    exhaust: {
      pipeLengthMeters: acoustics.pipeLengthMeters,
      channelCount: acoustics.isSeparatePerBank && layout.bankCount === 2 ? 2 : 1,
      opennessFraction: clampFraction(acoustics.basePipeOpenness + (tipFraction - 0.5) * TIP_DIAMETER_OPENNESS_SPAN),
    },
    noiseSeedText: `${layout.id}|${readOutputClass(parameters)}|${layoutKey}|${tipDiameterMillimeters}`,
    ...(thermo ? { thermo } : {}),
  };
}
