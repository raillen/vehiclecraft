// A thermodynamic engine core adapted from the engine-sim method (MIT, Ange Yaghi; ADR-23): crank-slider
// geometry, per-cylinder gas state (mass, temperature, fuel), valve flows through the harmonic lobes, Wiebe
// combustion, intake/exhaust manifold filling and emptying, and gas torque on the crank. It is a 0-D cycle
// model, not engine-sim's rigid-body gas solver: our drive physics (ADR-21) still owns the car's motion, and
// this core supplies the physically derived exhaust/intake flows for the sound synth, the starter/backfire
// behaviour, and an optional torque curve for the dynamometer. Pure and deterministic: no DOM, no clock.
import { camLiftFractionAt, createHarmonicCamLobe, type HarmonicCamLobe, type HarmonicCamLobeSpecification } from './cam-lobe';
import { FOUR_STROKE_CYCLE_DEGREES, type EngineLayout } from './engine-layouts';

const SECONDS_PER_MINUTE = 60;
const DEGREES_PER_REVOLUTION = 360;
const RADIANS_PER_DEGREE = Math.PI / 180;
const GAS_CONSTANT_J_PER_KG_K = 287;
const SPECIFIC_HEAT_J_PER_KG_K = 750;
const GAMMA = 1.38;
const ATMOSPHERIC_PRESSURE_PASCAL = 101_325;
const AMBIENT_TEMPERATURE_KELVIN = 300;
const WALL_TEMPERATURE_KELVIN = 450;
const VALVE_DISCHARGE_COEFFICIENT = 0.65;
const AIR_FUEL_RATIO = 14.7;
const FUEL_HEATING_VALUE_J_PER_KG = 42e6;
/** Share of the fuel energy that becomes sensible heat in the cycle (the rest leaves as exhaust enthalpy/NOx). */
const COMBUSTION_RELEASE_FRACTION = 0.68;
const WIEBE_A = 6.908;
const WIEBE_M_PLUS_ONE = 3;
const MAXIMUM_SUBSTEP_DEGREES = 2;
/** Exhaust lobe centre inside a cylinder cycle whose 0° is its own firing TDC (blowdown opens ~90° after firing). */
const EXHAUST_LOBE_CENTER_DEGREES = 270;
const INTAKE_LOBE_CENTER_DEGREES = 450;

/** Brake mean effective pressure assumed at peak torque, per output class (`design-range`, anchors the displacement). */
const PEAK_BMEP_PASCAL: Readonly<Record<string, number>> = {
  economy: 10.5e5,
  standard: 12e5,
  performance: 13e5,
  'high-performance': 11.5e5,
  work: 16e5,
};
const COMPRESSION_RATIO: Readonly<Record<string, number>> = {
  economy: 10.5,
  standard: 11,
  performance: 11.5,
  'high-performance': 11,
  // Capped: the cycle model is spark-ignition; a diesel work engine keeps its torque anchor via BMEP instead.
  work: 12,
};
const STROKE_TO_BORE: Readonly<Record<string, number>> = { inline: 0.95, boxer: 0.95, v: 1.02, rotary: 1 };
/** Wall heat-loss multiplier by arrangement: the air-cooled boxer sheds far more heat than a water-cooled inline. */
const HEAT_LOSS_MULTIPLIER: Readonly<Record<string, number>> = { inline: 1, boxer: 1.35, v: 1.05, rotary: 1 };
const ROD_RATIO = 0.3;
const INTAKE_VALVE_DIAMETER_FRACTION_OF_BORE = 0.42;
const EXHAUST_VALVE_DIAMETER_FRACTION_OF_BORE = 0.38;
const THROTTLE_DIAMETER_FRACTION_OF_BORE = 0.85;
const INTAKE_PLENUM_VOLUMES_PER_SWEPT_VOLUME = 1.6;
const EXHAUST_MANIFOLD_VOLUMES_PER_SWEPT_VOLUME = 1.1;
/** Friction mean effective pressure, bar: base + linear + quadratic in thousands of rpm (`design-range`). */
const FRICTION_FMEP_BASE_BAR = 0.5;
const FRICTION_FMEP_PER_THOUSAND_RPM_BAR = 0.15;
const FRICTION_FMEP_QUADRATIC_BAR = 0.006;
/** Wall heat loss rate per second at unit relative temperature excess (`design-range`). */
const HEAT_LOSS_PER_SECOND = 38;

export interface ThermoEngineSpecInput {
  readonly layout: EngineLayout;
  readonly outputClass: string;
  readonly peakTorqueNewtonMeters: number;
  readonly exhaustTipDiameterMillimeters: number;
}

export interface ThermoEngineSpec {
  readonly layout: EngineLayout;
  readonly cylinderCount: number;
  readonly bankCount: number;
  readonly boreMeters: number;
  readonly strokeMeters: number;
  readonly rodLengthMeters: number;
  readonly sweptVolumePerCylinderM3: number;
  readonly clearanceVolumeM3: number;
  readonly compressionRatio: number;
  readonly intakeValveDiameterMeters: number;
  readonly exhaustValveDiameterMeters: number;
  readonly throttleAreaM2: number;
  readonly exhaustTipAreaM2: number;
  readonly intakePlenumVolumeM3PerBank: number;
  readonly exhaustManifoldVolumeM3PerBank: number;
  /** Firing crank angle of each cylinder id, in cycle degrees. */
  readonly firingAngleByCylinder: ReadonlyMap<number, number>;
  /** Cylinder ids in state order (the layout tables number cylinders from 1). */
  readonly cylinderIds: readonly number[];
  /** Bank of each cylinder id, for manifold bookkeeping. */
  readonly bankIndexByCylinderId: ReadonlyMap<number, number>;
  /** Cylinders of each bank, for manifold bookkeeping. */
  readonly cylindersByBank: readonly (readonly number[])[];
  /** Plain lobe parameters (not the built lobe): the spec crosses to the audio worklet by structured clone, which drops functions. */
  readonly intakeLobe: HarmonicCamLobeSpecification;
  readonly exhaustLobe: HarmonicCamLobeSpecification;
  readonly heatLossMultiplier: number;
}

/** Cam lobes of the cycle, built from the spec's plain parameters when the state is created. */
const INTAKE_LOBE_SPECIFICATION: HarmonicCamLobeSpecification = { durationAtFiftyThousandthsCrankDegrees: 232, liftMillimeters: 9.2, gamma: 2 };
const EXHAUST_LOBE_SPECIFICATION: HarmonicCamLobeSpecification = { durationAtFiftyThousandthsCrankDegrees: 236, liftMillimeters: 9.6, gamma: 2 };

const FALLBACK_BMEP_PASCAL = 11.5e5;

/** Spec derived from the layout, output class and the anchored peak torque; null for the rotary (no pistons). */
export function deriveThermoEngineSpec(input: ThermoEngineSpecInput): ThermoEngineSpec | null {
  const { layout } = input;
  if (layout.arrangement === 'rotary') return null;
  const bmepPascal = PEAK_BMEP_PASCAL[input.outputClass] ?? FALLBACK_BMEP_PASCAL;
  const totalDisplacementM3 = (4 * Math.PI * Math.max(1, input.peakTorqueNewtonMeters)) / bmepPascal;
  const sweptPerCylinder = totalDisplacementM3 / layout.cylinderCount;
  const strokeToBore = STROKE_TO_BORE[layout.arrangement] ?? 0.95;
  const boreMeters = Math.cbrt((4 * sweptPerCylinder) / (Math.PI * strokeToBore));
  const strokeMeters = boreMeters * strokeToBore;
  const compressionRatio = COMPRESSION_RATIO[input.outputClass] ?? 11;
  const firingAngleByCylinder = new Map<number, number>();
  const cylindersByBank: number[][] = Array.from({ length: layout.bankCount }, () => []);
  for (const event of layout.firingEvents) {
    if (!firingAngleByCylinder.has(event.cylinder)) {
      firingAngleByCylinder.set(event.cylinder, event.angleDegrees);
      cylindersByBank[event.bank]?.push(event.cylinder);
    }
  }
  const cylinderIds = [...firingAngleByCylinder.keys()].sort((a, b) => a - b);
  const bankIndexByCylinderId = new Map<number, number>();
  cylindersByBank.forEach((bank, bankIndex) => bank.forEach((cylinderId) => bankIndexByCylinderId.set(cylinderId, bankIndex)));
  const sweptPerBank = sweptPerCylinder * (layout.cylinderCount / layout.bankCount);
  return {
    layout,
    cylinderCount: layout.cylinderCount,
    bankCount: layout.bankCount,
    boreMeters,
    strokeMeters,
    rodLengthMeters: strokeMeters / 2 / ROD_RATIO,
    sweptVolumePerCylinderM3: sweptPerCylinder,
    clearanceVolumeM3: sweptPerCylinder / (compressionRatio - 1),
    compressionRatio,
    intakeValveDiameterMeters: boreMeters * INTAKE_VALVE_DIAMETER_FRACTION_OF_BORE,
    exhaustValveDiameterMeters: boreMeters * EXHAUST_VALVE_DIAMETER_FRACTION_OF_BORE,
    throttleAreaM2: (Math.PI / 4) * (boreMeters * THROTTLE_DIAMETER_FRACTION_OF_BORE) ** 2,
    exhaustTipAreaM2: (Math.PI / 4) * (Math.max(5, input.exhaustTipDiameterMillimeters) / 1000) ** 2,
    intakePlenumVolumeM3PerBank: sweptPerBank * INTAKE_PLENUM_VOLUMES_PER_SWEPT_VOLUME,
    exhaustManifoldVolumeM3PerBank: sweptPerBank * EXHAUST_MANIFOLD_VOLUMES_PER_SWEPT_VOLUME,
    firingAngleByCylinder,
    cylinderIds,
    bankIndexByCylinderId,
    cylindersByBank: cylindersByBank.map((list) => [...list]),
    intakeLobe: INTAKE_LOBE_SPECIFICATION,
    exhaustLobe: EXHAUST_LOBE_SPECIFICATION,
    heatLossMultiplier: HEAT_LOSS_MULTIPLIER[layout.arrangement] ?? 1,
  };
}

interface ThermoCylinderState {
  massKg: number;
  temperatureKelvin: number;
  fuelMassKg: number;
  burnedFraction: number;
  fuelAtIgnitionKg: number;
  volumeM3: number;
}

interface ThermoBankState {
  intakeMassKg: number;
  exhaustMassKg: number;
  exhaustTemperatureKelvin: number;
}

export interface ThermoEngineState {
  crankDegrees: number;
  readonly intakeLobe: HarmonicCamLobe;
  readonly exhaustLobe: HarmonicCamLobe;
  readonly cylinders: ThermoCylinderState[];
  readonly banks: ThermoBankState[];
  /** Per-cylinder valve lift fractions at the last step (0–1), for valve-event ticks in the synth. */
  readonly exhaustLifts: Float64Array;
  readonly intakeLifts: Float64Array;
  /** Exhaust mass flow summed from the bank's cylinders into its manifold, kg/s, averaged over the last step (the audio tap, as in engine-sim). */
  readonly exhaustFlowByBankKgPerSecond: Float64Array;
  /** Air mass flow drawn by the bank's cylinders through their intake valves, kg/s, averaged over the last step. */
  readonly intakeFlowByBankKgPerSecond: Float64Array;
  /** Gas torque on the crank averaged over the last step, N·m (before friction). */
  torqueNewtonMeters: number;
  /** Peak cylinder pressure of the last cycle, Pa (diagnostics and tests). */
  peakCylinderPressurePascal: number;
}

function cylinderVolumeM3(spec: ThermoEngineSpec, cycleAngleDegrees: number): number {
  const crankRadians = cycleAngleDegrees * RADIANS_PER_DEGREE;
  const crankRadius = spec.strokeMeters / 2;
  const sine = Math.sin(crankRadians);
  const pinHeight = crankRadius * Math.cos(crankRadians) + Math.sqrt(Math.max(0, spec.rodLengthMeters ** 2 - (crankRadius * sine) ** 2));
  const pistonArea = (Math.PI / 4) * spec.boreMeters ** 2;
  return spec.clearanceVolumeM3 + pistonArea * (crankRadius + spec.rodLengthMeters - pinHeight);
}

/** d(pin height)/d(crank angle in radians); gas torque is force × this, with the sign of rotation. */
function pinHeightDerivative(spec: ThermoEngineSpec, cycleAngleDegrees: number): number {
  const crankRadians = cycleAngleDegrees * RADIANS_PER_DEGREE;
  const crankRadius = spec.strokeMeters / 2;
  const sine = Math.sin(crankRadians);
  const cosine = Math.cos(crankRadians);
  const root = Math.sqrt(Math.max(1e-12, spec.rodLengthMeters ** 2 - (crankRadius * sine) ** 2));
  return -crankRadius * sine - (crankRadius * crankRadius * sine * cosine) / root;
}

function wrapToHalfCycle(degrees: number): number {
  const wrapped = ((degrees % FOUR_STROKE_CYCLE_DEGREES) + FOUR_STROKE_CYCLE_DEGREES) % FOUR_STROKE_CYCLE_DEGREES;
  return wrapped > DEGREES_PER_REVOLUTION ? wrapped - FOUR_STROKE_CYCLE_DEGREES : wrapped;
}

/** Compressible orifice flow, signed from the first side to the second (negative when the second side pushes back). */
function valveMassFlowKgPerSecond(upstreamPascal: number, upstreamKelvin: number, downstreamPascal: number, downstreamKelvin: number, areaM2: number): number {
  if (areaM2 <= 0 || upstreamPascal <= 0) return 0;
  if (downstreamPascal > upstreamPascal) return -valveMassFlowKgPerSecond(downstreamPascal, downstreamKelvin, upstreamPascal, upstreamKelvin, areaM2);
  const pressureRatio = Math.max(0, downstreamPascal / upstreamPascal);
  const criticalRatio = Math.pow(2 / (GAMMA + 1), GAMMA / (GAMMA - 1));
  const flowFunction =
    pressureRatio <= criticalRatio
      ? Math.sqrt(GAMMA * Math.pow(2 / (GAMMA + 1), (GAMMA + 1) / (GAMMA - 1)))
      : Math.sqrt((2 * GAMMA) / (GAMMA - 1) * (Math.pow(pressureRatio, 2 / GAMMA) - Math.pow(pressureRatio, (GAMMA + 1) / GAMMA)));
  return VALVE_DISCHARGE_COEFFICIENT * areaM2 * upstreamPascal * flowFunction * Math.sqrt(1 / (GAS_CONSTANT_J_PER_KG_K * Math.max(1, upstreamKelvin)));
}

function ignitionAdvanceDegrees(revolutionsPerMinute: number, throttle: number): number {
  const advance = 8 + (revolutionsPerMinute / 1000) * 4.2 - throttle * 5;
  return Math.min(40, Math.max(4, advance));
}

function combustionDurationDegrees(revolutionsPerMinute: number, redlineForScale: number): number {
  const fraction = Math.min(1, Math.max(0, revolutionsPerMinute / Math.max(1, redlineForScale)));
  return 68 - 30 * fraction;
}

export function createThermoEngine(spec: ThermoEngineSpec): ThermoEngineState {
  const cylinders: ThermoCylinderState[] = [];
  for (let cylinderIndex = 0; cylinderIndex < spec.cylinderCount; cylinderIndex += 1) {
    const volume = cylinderVolumeM3(spec, 180);
    cylinders.push({
      massKg: (ATMOSPHERIC_PRESSURE_PASCAL * volume) / (GAS_CONSTANT_J_PER_KG_K * 330),
      temperatureKelvin: 330,
      fuelMassKg: 0,
      burnedFraction: 0,
      fuelAtIgnitionKg: 0,
      volumeM3: volume,
    });
  }
  const banks: ThermoBankState[] = [];
  for (let bankIndex = 0; bankIndex < spec.bankCount; bankIndex += 1) {
    banks.push({
      intakeMassKg: (ATMOSPHERIC_PRESSURE_PASCAL * spec.intakePlenumVolumeM3PerBank) / (GAS_CONSTANT_J_PER_KG_K * AMBIENT_TEMPERATURE_KELVIN),
      exhaustMassKg: (ATMOSPHERIC_PRESSURE_PASCAL * spec.exhaustManifoldVolumeM3PerBank) / (GAS_CONSTANT_J_PER_KG_K * 600),
      exhaustTemperatureKelvin: 600,
    });
  }
  return {
    crankDegrees: 0,
    intakeLobe: createHarmonicCamLobe(spec.intakeLobe),
    exhaustLobe: createHarmonicCamLobe(spec.exhaustLobe),
    cylinders,
    banks,
    exhaustLifts: new Float64Array(spec.cylinderCount),
    intakeLifts: new Float64Array(spec.cylinderCount),
    exhaustFlowByBankKgPerSecond: new Float64Array(spec.bankCount),
    intakeFlowByBankKgPerSecond: new Float64Array(spec.bankCount),
    torqueNewtonMeters: 0,
    peakCylinderPressurePascal: 0,
  };
}

/**
 * Advances the cycle by `advanceDegrees` of crank at the given speed and throttle. Angle steps are capped at
 * 2° internally. `isFiring` false (starter cranking, ignition cut) holds fuel but releases no heat.
 */
export function stepThermoEngine(
  state: ThermoEngineState,
  spec: ThermoEngineSpec,
  advanceDegrees: number,
  revolutionsPerMinute: number,
  throttle: number,
  isFiring: boolean,
  redlineRevolutionsPerMinute: number,
): void {
  const safeRpm = Number.isFinite(revolutionsPerMinute) ? Math.max(1, revolutionsPerMinute) : 1;
  // A hostile or broken caller can ask for absurd advances; cap at two cycles so the substeps stay bounded.
  const boundedAdvanceDegrees = Number.isFinite(advanceDegrees) ? Math.min(Math.max(0, advanceDegrees), FOUR_STROKE_CYCLE_DEGREES * 2) : 0;
  const substeps = Math.max(1, Math.ceil(boundedAdvanceDegrees / MAXIMUM_SUBSTEP_DEGREES));
  const substepDegrees = boundedAdvanceDegrees / substeps;
  const substepSeconds = substepDegrees / (safeRpm * (DEGREES_PER_REVOLUTION / SECONDS_PER_MINUTE));
  const pistonArea = (Math.PI / 4) * spec.boreMeters ** 2;
  const advance = ignitionAdvanceDegrees(safeRpm, throttle);
  const burnDuration = combustionDurationDegrees(safeRpm, redlineRevolutionsPerMinute);
  const exhaustOutflowAccumulated = new Float64Array(spec.bankCount);
  const intakeInflowAccumulated = new Float64Array(spec.bankCount);
  let torqueAccumulated = 0;
  let peakPressure = 0;

  for (let substep = 0; substep < substeps; substep += 1) {
    state.crankDegrees = (state.crankDegrees + substepDegrees) % FOUR_STROKE_CYCLE_DEGREES;
    const intakeDeltaByBank = new Float64Array(spec.bankCount);
    const exhaustDeltaByBank = new Float64Array(spec.bankCount);

    for (let cylinderIndex = 0; cylinderIndex < spec.cylinderIds.length; cylinderIndex += 1) {
      const cylinder = state.cylinders[cylinderIndex]!;
      const cylinderId = spec.cylinderIds[cylinderIndex]!;
      const firingAngle = spec.firingAngleByCylinder.get(cylinderId) ?? 0;
      const bankIndex = spec.bankIndexByCylinderId.get(cylinderId) ?? 0;
      const bank = state.banks[bankIndex]!;
      const cycleDegrees = (state.crankDegrees - firingAngle + FOUR_STROKE_CYCLE_DEGREES) % FOUR_STROKE_CYCLE_DEGREES;
      const signedDegrees = wrapToHalfCycle(cycleDegrees);
      const volume = cylinderVolumeM3(spec, cycleDegrees);
      const volumeChange = volume - cylinder.volumeM3;
      const intakePressure = (bank.intakeMassKg * GAS_CONSTANT_J_PER_KG_K * AMBIENT_TEMPERATURE_KELVIN) / spec.intakePlenumVolumeM3PerBank;
      const exhaustPressure = (bank.exhaustMassKg * GAS_CONSTANT_J_PER_KG_K * bank.exhaustTemperatureKelvin) / spec.exhaustManifoldVolumeM3PerBank;
      let pressure = (cylinder.massKg * GAS_CONSTANT_J_PER_KG_K * cylinder.temperatureKelvin) / Math.max(1e-9, cylinder.volumeM3);
      peakPressure = Math.max(peakPressure, pressure);

      const intakeLift = camLiftFractionAt(state.intakeLobe, wrapToHalfCycle(cycleDegrees - INTAKE_LOBE_CENTER_DEGREES));
      const exhaustLift = camLiftFractionAt(state.exhaustLobe, wrapToHalfCycle(cycleDegrees - EXHAUST_LOBE_CENTER_DEGREES));
      state.intakeLifts[cylinderIndex] = intakeLift;
      state.exhaustLifts[cylinderIndex] = exhaustLift;

      // Intake valve: charge (air + fuel at the mixture ratio) in, or backflow out at cylinder temperature.
      if (intakeLift > 0) {
        const liftMeters = (intakeLift * 9.2) / 1000;
        const area = Math.PI * spec.intakeValveDiameterMeters * liftMeters;
        const flowIn = valveMassFlowKgPerSecond(intakePressure, AMBIENT_TEMPERATURE_KELVIN, pressure, cylinder.temperatureKelvin, area);
        const flowOut = valveMassFlowKgPerSecond(pressure, cylinder.temperatureKelvin, intakePressure, AMBIENT_TEMPERATURE_KELVIN, area);
        const deltaMass = (flowIn - flowOut) * substepSeconds;
        if (deltaMass > 0) {
          const fuelAdded = deltaMass / (1 + AIR_FUEL_RATIO);
          cylinder.temperatureKelvin = (cylinder.massKg * cylinder.temperatureKelvin + deltaMass * AMBIENT_TEMPERATURE_KELVIN) / Math.max(1e-12, cylinder.massKg + deltaMass);
          cylinder.massKg += deltaMass;
          cylinder.fuelMassKg += fuelAdded;
        } else if (deltaMass < 0 && cylinder.massKg > 0) {
          const leavingFraction = Math.min(0.5, -deltaMass / cylinder.massKg);
          cylinder.massKg -= leavingFraction * cylinder.massKg;
          cylinder.fuelMassKg *= 1 - leavingFraction;
        }
        intakeDeltaByBank[bankIndex] = (intakeDeltaByBank[bankIndex] ?? 0) - deltaMass;
        pressure = (cylinder.massKg * GAS_CONSTANT_J_PER_KG_K * cylinder.temperatureKelvin) / Math.max(1e-12, cylinder.volumeM3);
      }

      // Exhaust valve: blowdown into the manifold, or backflow of hot gas.
      if (exhaustLift > 0) {
        const liftMeters = (exhaustLift * 9.6) / 1000;
        const area = Math.PI * spec.exhaustValveDiameterMeters * liftMeters;
        const flowOut = valveMassFlowKgPerSecond(pressure, cylinder.temperatureKelvin, exhaustPressure, bank.exhaustTemperatureKelvin, area);
        const flowIn = valveMassFlowKgPerSecond(exhaustPressure, bank.exhaustTemperatureKelvin, pressure, cylinder.temperatureKelvin, area);
        const deltaMass = (flowOut - flowIn) * substepSeconds;
        if (deltaMass > 0 && cylinder.massKg > 0) {
          const leavingFraction = Math.min(0.5, deltaMass / cylinder.massKg);
          cylinder.massKg -= leavingFraction * cylinder.massKg;
          cylinder.fuelMassKg *= 1 - leavingFraction;
          bank.exhaustTemperatureKelvin += leavingFraction * (cylinder.temperatureKelvin - bank.exhaustTemperatureKelvin) * 0.25;
        } else if (deltaMass < 0) {
          const entering = -deltaMass;
          cylinder.temperatureKelvin = (cylinder.massKg * cylinder.temperatureKelvin + entering * bank.exhaustTemperatureKelvin) / Math.max(1e-12, cylinder.massKg + entering);
          cylinder.massKg += entering;
        }
        exhaustDeltaByBank[bankIndex] = (exhaustDeltaByBank[bankIndex] ?? 0) + deltaMass;
        pressure = (cylinder.massKg * GAS_CONSTANT_J_PER_KG_K * cylinder.temperatureKelvin) / Math.max(1e-12, cylinder.volumeM3);
      }

      // Combustion (Wiebe) plus boundary work and wall heat loss, closed-period energy bookkeeping.
      if (signedDegrees < -advance) {
        cylinder.burnedFraction = 0;
        cylinder.fuelAtIgnitionKg = cylinder.fuelMassKg;
      }
      let heatReleaseJoules = 0;
      if (isFiring && signedDegrees >= -advance && signedDegrees <= -advance + burnDuration) {
        const progress = (signedDegrees + advance) / burnDuration;
        const burnedNow = 1 - Math.exp(-WIEBE_A * Math.pow(Math.max(0, progress), WIEBE_M_PLUS_ONE));
        const released = Math.max(0, burnedNow - cylinder.burnedFraction);
        cylinder.burnedFraction = burnedNow;
        heatReleaseJoules = cylinder.fuelAtIgnitionKg * FUEL_HEATING_VALUE_J_PER_KG * COMBUSTION_RELEASE_FRACTION * released;
        cylinder.fuelMassKg = Math.max(0, cylinder.fuelMassKg - released * cylinder.fuelAtIgnitionKg);
      }
      const boundaryWorkJoules = pressure * volumeChange;
      const heatLossJoules = HEAT_LOSS_PER_SECOND * spec.heatLossMultiplier * cylinder.massKg * SPECIFIC_HEAT_J_PER_KG_K * (cylinder.temperatureKelvin - WALL_TEMPERATURE_KELVIN) * substepSeconds;
      if (cylinder.massKg > 1e-9) {
        cylinder.temperatureKelvin += (heatReleaseJoules - boundaryWorkJoules - heatLossJoules) / (cylinder.massKg * SPECIFIC_HEAT_J_PER_KG_K);
        cylinder.temperatureKelvin = Math.max(250, cylinder.temperatureKelvin);
      }
      cylinder.volumeM3 = volume;

      torqueAccumulated -= (pressure - ATMOSPHERIC_PRESSURE_PASCAL) * pistonArea * pinHeightDerivative(spec, cycleDegrees) * substepDegrees;
    }

    // Manifolds: throttle inflow and cylinder draws to the intake plenum; cylinder blows and tip outflow to exhaust.
    for (let bankIndex = 0; bankIndex < spec.bankCount; bankIndex += 1) {
      const bank = state.banks[bankIndex]!;
      const intakePressureNow = (bank.intakeMassKg * GAS_CONSTANT_J_PER_KG_K * AMBIENT_TEMPERATURE_KELVIN) / spec.intakePlenumVolumeM3PerBank;
      const throttleInflow = valveMassFlowKgPerSecond(ATMOSPHERIC_PRESSURE_PASCAL, AMBIENT_TEMPERATURE_KELVIN, intakePressureNow, AMBIENT_TEMPERATURE_KELVIN, spec.throttleAreaM2 * Math.min(1, Math.max(0, throttle)));
      bank.intakeMassKg = Math.max(1e-9, bank.intakeMassKg + (throttleInflow * substepSeconds + (intakeDeltaByBank[bankIndex] ?? 0)));
      // Audio taps are the cylinder flows themselves (engine-sim stages them per system before the collector).
      intakeInflowAccumulated[bankIndex] = (intakeInflowAccumulated[bankIndex] ?? 0) - (intakeDeltaByBank[bankIndex] ?? 0);
      exhaustOutflowAccumulated[bankIndex] = (exhaustOutflowAccumulated[bankIndex] ?? 0) + (exhaustDeltaByBank[bankIndex] ?? 0);

      const exhaustPressureNow = (bank.exhaustMassKg * GAS_CONSTANT_J_PER_KG_K * bank.exhaustTemperatureKelvin) / spec.exhaustManifoldVolumeM3PerBank;
      const tipOutflow = valveMassFlowKgPerSecond(exhaustPressureNow, bank.exhaustTemperatureKelvin, ATMOSPHERIC_PRESSURE_PASCAL, AMBIENT_TEMPERATURE_KELVIN, spec.exhaustTipAreaM2);
      bank.exhaustMassKg = Math.max(1e-9, bank.exhaustMassKg + (exhaustDeltaByBank[bankIndex] ?? 0) - tipOutflow * substepSeconds);
    }
  }

  const totalAdvance = Math.max(1e-9, advanceDegrees);
  for (let bankIndex = 0; bankIndex < spec.bankCount; bankIndex += 1) {
    const secondsPerDegree = 1 / (safeRpm * (DEGREES_PER_REVOLUTION / SECONDS_PER_MINUTE));
    state.exhaustFlowByBankKgPerSecond[bankIndex] = ((exhaustOutflowAccumulated[bankIndex] ?? 0) / totalAdvance) / secondsPerDegree;
    state.intakeFlowByBankKgPerSecond[bankIndex] = ((intakeInflowAccumulated[bankIndex] ?? 0) / totalAdvance) / secondsPerDegree;
  }
  state.torqueNewtonMeters = torqueAccumulated / totalAdvance;
  state.peakCylinderPressurePascal = peakPressure;
}

function frictionTorqueNewtonMeters(spec: ThermoEngineSpec, revolutionsPerMinute: number): number {
  const thousands = revolutionsPerMinute / 1000;
  const fmepPascal = (FRICTION_FMEP_BASE_BAR + FRICTION_FMEP_PER_THOUSAND_RPM_BAR * thousands + FRICTION_FMEP_QUADRATIC_BAR * thousands * thousands) * 1e5;
  const totalDisplacement = spec.sweptVolumePerCylinderM3 * spec.cylinderCount;
  return (fmepPascal * totalDisplacement) / (4 * Math.PI);
}

export interface ThermoTorquePoint {
  readonly revolutionsPerMinute: number;
  readonly torqueNewtonMeters: number;
}

/** Steady-state net torque curve: settle several cycles per point, average the last ones, subtract friction. */
export function simulateThermoTorqueCurve(
  spec: ThermoEngineSpec,
  revolutionsPerMinuteList: readonly number[],
  redlineRevolutionsPerMinute: number,
): ThermoTorquePoint[] {
  const points: ThermoTorquePoint[] = [];
  for (const revolutionsPerMinute of revolutionsPerMinuteList) {
    const state = createThermoEngine(spec);
    let torqueAngleSum = 0;
    let measuredDegrees = 0;
    const totalDegrees = FOUR_STROKE_CYCLE_DEGREES * 24;
    const stepDegrees = 6;
    for (let advanced = 0; advanced < totalDegrees; advanced += stepDegrees) {
      stepThermoEngine(state, spec, stepDegrees, revolutionsPerMinute, 1, true, redlineRevolutionsPerMinute);
      if (advanced >= totalDegrees - FOUR_STROKE_CYCLE_DEGREES * 6) {
        torqueAngleSum += state.torqueNewtonMeters * stepDegrees;
        measuredDegrees += stepDegrees;
      }
    }
    const gasTorque = torqueAngleSum / Math.max(1, measuredDegrees);
    points.push({
      revolutionsPerMinute,
      torqueNewtonMeters: Math.max(0, gasTorque - frictionTorqueNewtonMeters(spec, revolutionsPerMinute)),
    });
  }
  return points;
}
