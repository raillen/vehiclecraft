import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { FOUR_STROKE_CYCLE_DEGREES, type FiringEvent } from '../../model/powertrain/engine-layouts';
import { createMulberry32, hashStringFnv1a, type DeterministicRng } from '../random/prng';
import { sanitizeEngineSoundControl, type EngineSoundControl } from './engine-sound-control';
import { createThermoEngine, stepThermoEngine, type ThermoEngineState } from '../../model/powertrain/thermo-engine';
import type { EngineSoundSource } from './engine-sound-source';
import { ExhaustChannel } from './exhaust-channel';
import { EXHAUST_PULSE_TABLE, PULSE_TABLE_STEPS_PER_DEGREE } from './exhaust-pulse-table';
import { BandPassResonator, OnePoleLowPassFilter } from './filters';
import { LevelingFilter } from './leveling-filter';

// A combustion engine heard through its exhaust. Every firing event of the layout opens that cylinder's exhaust valve some
// crank degrees later; the pressure that escapes is shaped like engine-sim's exhaust flow (a lobe lifted by the cam, drained
// by its own outflow) and goes through the pipe chain. The crank angle advances with the rpm the physics reports.
const DEGREES_PER_REVOLUTION = 360;
const SECONDS_PER_MINUTE = 60;
const MINIMUM_REVOLUTIONS_PER_MINUTE = 30;
/** engine-sim fades the exhaust flow out below this shaft speed, so a stalling engine dies away instead of cutting. */
const FULL_FLOW_SHAFT_SPEED_RADIANS_PER_SECOND = 40;
/** The fraction of a pulse's energy that is a slow, push-out flow instead of the blowdown. */
const RESIDUAL_FLOW_FRACTION = 0.15;
/** How fast the cylinder drains through the open valve at idle rpm; it drains less per revolution as the rpm rises. */
const DRAIN_STRENGTH_AT_IDLE = 5;
/** Scales a bank's thermodynamically computed mass flow (kg/s) into the channel pressure range, per cylinder. */
const FLOW_SCALE_NUMERATOR = 8;
/** Starter-motor whine while cranking: band-passed noise that fades as the engine catches. */
const STARTER_BANDPASS_HERTZ = 1100;
const STARTER_QUALITY_FACTOR = 1.2;
const STARTER_GAIN = 0.35;
/** Unburned-fuel pool (0–1) behind backfires: fed by ignition cuts and hot lift-offs, spent on each pop. */
const BACKFIRE_POOL_RATE_PER_SECOND = 2.2;
const BACKFIRE_DECEL_POOL_RATE_PER_SECOND = 1.4;
const BACKFIRE_POOL_DECAY_SECONDS = 0.5;
const BACKFIRE_TRIGGER_POOL = 0.3;
const BACKFIRE_GAIN = 0.9;
const BACKFIRE_ATTACK_SECONDS = 0.004;
const BACKFIRE_DECAY_SECONDS = 0.014;
const BACKFIRE_COOLDOWN_SECONDS = 0.18;
const IDLE_LOAD_FRACTION = 0.2;
const CYLINDER_BIAS_SPREAD = 0.05;
const FIRING_NOISE_SPREAD = 0.03;

const TONE_BASE_CUTOFF_HERTZ = 1800;
const TONE_OPENNESS_SPAN_HERTZ = 5200;
const TONE_THROTTLE_FLOOR = 0.55;
const MAXIMUM_TONE_CUTOFF_FRACTION_OF_SAMPLE_RATE = 0.45;

const SECOND_PIPE_LENGTH_RATIO = 1.04;

/** Speed the blowdown travels down a primary pipe (engine-sim divides its header length by 343 m/s). */
const SPEED_OF_SOUND_METERS_PER_SECOND = 343;
/** Header primary of the nearest cylinder to the collector, and the extra length per cylinder further away (`design-range`). */
const PRIMARY_TUBE_BASE_METERS = 0.4;
const PRIMARY_TUBE_STEP_METERS = 0.06;
/** Intake lobe centre sits half a cycle after the exhaust one: the same pulse table turned by 180°. */
const INTAKE_LOBE_OFFSET_DEGREES = 180;
const INTAKE_CUTOFF_HERTZ = 1800;
/** How much of the intake breath reaches the mix at full throttle (it is silent with the pedal up). */
const INTAKE_GAIN = 0.3;
/** Valve-event tick: a short noise burst when a lobe starts to lift, decaying in a few milliseconds. */
const VALVE_TICK_GAIN = 0.035;
const VALVE_TICK_DECAY_SECONDS = 0.004;
const VALVE_TICK_LIFT_THRESHOLD = 0.03;
/** Collector smoothing: the merged flow leaves a volume through the tip, so a longer, tighter pipe smooths more (`design-range`). */
const COLLECTOR_BASE_HERTZ = 2400;
const COLLECTOR_MINIMUM_CUTOFF_HERTZ = 280;
const COLLECTOR_MAXIMUM_CUTOFF_HERTZ = 6000;

/** Seconds the blowdown of the cylinder `rank` places from the collector (0 = nearest) travels to the pipe. */
export function primaryDelaySecondsForRank(rank: number): number {
  return (PRIMARY_TUBE_BASE_METERS + Math.max(0, rank) * PRIMARY_TUBE_STEP_METERS) / SPEED_OF_SOUND_METERS_PER_SECOND;
}

/**
 * An ignition cut mutes the output over this time and leaves the cylinders running underneath. Silencing the pulses instead
 * made the DC filter sag into a long negative thump, and the same again when they came back.
 * shortcut: the pipes do not ring out during a cut (a real one leaves a short tail), until a floor on the gate is wanted.
 */
const IGNITION_GATE_SECONDS = 0.012;
/** Run before the first block so the filters and pipe modes are already in their steady state and the leveler has not learned the start-up transient. */
const WARM_UP_SECONDS = 0.3;

const LEVELER_TARGET_LEVEL = 0.9;
// The raw exhaust level differs ~10x between a three- and a twelve-cylinder (smoother sum), so the leveler spans 1:400.
const LEVELER_MINIMUM_GAIN = 0.1;
const LEVELER_MAXIMUM_GAIN = 40;
const LEVELER_RELEASE_SECONDS = 0.35;

const MINIMUM_LOUDNESS = 0.3;
const THROTTLE_SHARE_OF_LOUDNESS = 0.6;
const BODY_LOUDNESS_FLOOR = 0.7;

const clampFraction = (value: number): number => Math.min(1, Math.max(0, value));
const interpolate = (from: number, to: number, fraction: number): number => from + (to - from) * fraction;

export class CombustionEngineSynthesizer implements EngineSoundSource {
  private readonly profile: EngineSoundProfile;
  private readonly sampleRate: number;
  private readonly random: DeterministicRng;
  private readonly events: readonly FiringEvent[];
  private readonly channels: ExhaustChannel[] = [];
  private readonly collectors: OnePoleLowPassFilter[] = [];
  private readonly intakeFilters: OnePoleLowPassFilter[] = [];
  private readonly channelPressures: Float64Array;
  private readonly intakePressures: Float64Array;
  private readonly eventEnergies: Float64Array;
  private readonly eventBiases: Float64Array;
  private readonly eventDelaySeconds: Float64Array;
  private readonly previousExhaustLift: Float64Array;
  private readonly previousIntakeLift: Float64Array;
  private readonly valveTickLevels: Float64Array;
  private readonly valveTickDecayPerSample: number;
  private readonly ignitionGateSmoothing: number;
  private readonly thermoState: ThermoEngineState | null;
  /** Cylinder state position of each firing event, for valve ticks from the thermo lifts. */
  private readonly eventCylinderPositions: readonly number[];
  private readonly starterFilter: BandPassResonator;
  private leveler: LevelingFilter;
  private ignitionGate = 1;
  private crankDegrees = 0;
  private previousControl: EngineSoundControl | null = null;
  private exhaustFuelPool = 0;
  private recentLoad = 0;
  private popLevel = 0;
  private popAgeSeconds = 1;
  private popCooldownSeconds = 0;
  private wasIgnitionCut = false;
  private previousThrottle = 0;

  constructor(profile: EngineSoundProfile, sampleRate: number) {
    this.profile = profile;
    this.sampleRate = sampleRate;
    this.random = createMulberry32(hashStringFnv1a(profile.noiseSeedText));
    this.events = profile.layout.firingEvents;
    const channelCount = profile.exhaust.channelCount;
    for (let channelIndex = 0; channelIndex < channelCount; channelIndex += 1) {
      const pipeLength = profile.exhaust.pipeLengthMeters * (channelIndex === 0 ? 1 : SECOND_PIPE_LENGTH_RATIO);
      this.channels.push(new ExhaustChannel({ sampleRate, pipeLengthMeters: pipeLength, opennessFraction: profile.exhaust.opennessFraction }));
      const collectorCutoff = Math.min(
        COLLECTOR_MAXIMUM_CUTOFF_HERTZ,
        Math.max(
          COLLECTOR_MINIMUM_CUTOFF_HERTZ,
          COLLECTOR_BASE_HERTZ / (pipeLength * (1.3 - 0.6 * profile.exhaust.opennessFraction)),
        ),
      );
      this.collectors.push(new OnePoleLowPassFilter(collectorCutoff, sampleRate));
      this.intakeFilters.push(new OnePoleLowPassFilter(INTAKE_CUTOFF_HERTZ, sampleRate));
    }
    this.channelPressures = new Float64Array(channelCount);
    this.intakePressures = new Float64Array(channelCount);
    this.eventEnergies = new Float64Array(this.events.length);
    this.eventBiases = new Float64Array(this.events.length);
    this.previousExhaustLift = new Float64Array(this.events.length);
    this.previousIntakeLift = new Float64Array(this.events.length);
    this.valveTickLevels = new Float64Array(this.events.length);
    this.valveTickDecayPerSample = Math.exp(-1 / (VALVE_TICK_DECAY_SECONDS * sampleRate));
    this.eventDelaySeconds = new Float64Array(this.events.length);
    const ranksByBank = new Map<number, Map<number, number>>();
    for (const event of this.events) {
      if (!ranksByBank.has(event.bank)) ranksByBank.set(event.bank, new Map());
      const bankRanks = ranksByBank.get(event.bank)!;
      if (!bankRanks.has(event.cylinder)) bankRanks.set(event.cylinder, bankRanks.size);
    }
    this.events.forEach((event, eventIndex) => {
      this.eventDelaySeconds[eventIndex] = primaryDelaySecondsForRank(ranksByBank.get(event.bank)?.get(event.cylinder) ?? 0);
    });
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      this.eventBiases[eventIndex] = 1 + CYLINDER_BIAS_SPREAD * (2 * this.random.nextFloat() - 1);
    }
    this.thermoState = profile.thermo ? createThermoEngine(profile.thermo) : null;
    this.eventCylinderPositions = this.events.map((event) => (profile.thermo ? profile.thermo.cylinderIds.indexOf(event.cylinder) : -1));
    this.starterFilter = new BandPassResonator(STARTER_BANDPASS_HERTZ, STARTER_QUALITY_FACTOR, sampleRate);
    this.ignitionGateSmoothing = 1 - Math.exp(-1 / (IGNITION_GATE_SECONDS * sampleRate));
    this.leveler = this.createLeveler();
    this.warmUp();
  }

  private createLeveler(): LevelingFilter {
    return new LevelingFilter(
      {
        targetLevel: LEVELER_TARGET_LEVEL,
        minimumGain: LEVELER_MINIMUM_GAIN,
        maximumGain: LEVELER_MAXIMUM_GAIN,
        releaseSeconds: LEVELER_RELEASE_SECONDS,
      },
      this.sampleRate,
    );
  }

  /** Idles for a moment, discarding the sound, with every cylinder holding an idle-load pulse already in flight. */
  private warmUp(): void {
    const warmUpThrottle = 0;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      this.eventEnergies[eventIndex] = this.loadEnergy(warmUpThrottle) * (this.eventBiases[eventIndex] ?? 1);
    }
    this.updateTone(warmUpThrottle);
    for (let sample = 0; sample < WARM_UP_SECONDS * this.sampleRate; sample += 1) {
      this.renderSample(this.profile.idleRevolutionsPerMinute, warmUpThrottle, false, false);
    }
    this.leveler = this.createLeveler();
  }

  render(control: EngineSoundControl, output: Float32Array): void {
    const target = sanitizeEngineSoundControl(control);
    const previous = this.previousControl ?? { ...target, volume: 0 };
    this.updateTone(target.throttle);
    const frameCount = output.length;
    for (let frame = 0; frame < frameCount; frame += 1) {
      const blend = (frame + 1) / frameCount;
      const revolutionsPerMinute = interpolate(previous.revolutionsPerMinute, target.revolutionsPerMinute, blend);
      const throttle = interpolate(previous.throttle, target.throttle, blend);
      const volume = interpolate(previous.volume, target.volume, blend);
      output[frame] = this.renderSample(revolutionsPerMinute, throttle, target.isIgnitionCut, target.isCranking === true) * volume;
    }
    this.previousControl = target;
  }

  private updateTone(throttle: number): void {
    const brightness = TONE_THROTTLE_FLOOR + (1 - TONE_THROTTLE_FLOOR) * throttle;
    const wantedCutoff = (TONE_BASE_CUTOFF_HERTZ + TONE_OPENNESS_SPAN_HERTZ * this.profile.exhaust.opennessFraction) * brightness;
    const cutoffHertz = Math.min(wantedCutoff, this.sampleRate * MAXIMUM_TONE_CUTOFF_FRACTION_OF_SAMPLE_RATE);
    for (const channel of this.channels) channel.setToneCutoff(cutoffHertz);
  }

  private renderSample(revolutionsPerMinute: number, throttle: number, isIgnitionCut: boolean, isCranking: boolean): number {
    const effectiveRevolutionsPerMinute = Math.max(revolutionsPerMinute, MINIMUM_REVOLUTIONS_PER_MINUTE);
    this.ignitionGate += ((isIgnitionCut ? 0 : 1) - this.ignitionGate) * this.ignitionGateSmoothing;
    const popInput = this.backfireInput(effectiveRevolutionsPerMinute, throttle, isIgnitionCut);
    if (this.thermoState && this.profile.thermo) {
      this.stepThermo(effectiveRevolutionsPerMinute, throttle, isIgnitionCut, isCranking);
    } else {
      this.advanceCrank(effectiveRevolutionsPerMinute, throttle);
      this.gatherExhaustPressures(effectiveRevolutionsPerMinute);
      this.gatherIntakePressures(effectiveRevolutionsPerMinute, throttle);
    }
    let mixed = 0;
    for (let channelIndex = 0; channelIndex < this.channels.length; channelIndex += 1) {
      const collected = this.collectors[channelIndex]?.process(this.channelPressures[channelIndex] ?? 0) ?? 0;
      const intakeBreath = INTAKE_GAIN * throttle * (this.intakeFilters[channelIndex]?.process(this.intakePressures[channelIndex] ?? 0) ?? 0);
      mixed += this.channels[channelIndex]?.process(collected + intakeBreath + popInput, this.random.nextFloat(), this.random.nextFloat()) ?? 0;
    }
    mixed += VALVE_TICK_GAIN * this.valveTickSignal();
    if (isCranking) {
      const starterLevel = Math.min(1, Math.max(0, 1 - effectiveRevolutionsPerMinute / (0.7 * this.profile.idleRevolutionsPerMinute)));
      mixed += STARTER_GAIN * starterLevel * this.starterFilter.process(this.random.nextFloat() * 2 - 1);
    }
    const leveled = this.leveler.process(mixed / Math.sqrt(this.channels.length));
    return Math.tanh(leveled * this.loudness(revolutionsPerMinute, throttle)) * this.ignitionGate;
  }

  /** Steps the thermodynamic cycle and maps its mass flows into the channel pressures (ADR-23). */
  private stepThermo(revolutionsPerMinute: number, throttle: number, isIgnitionCut: boolean, isCranking: boolean): void {
    const spec = this.profile.thermo!;
    const state = this.thermoState!;
    const advanceDegrees = (revolutionsPerMinute * DEGREES_PER_REVOLUTION) / (SECONDS_PER_MINUTE * this.sampleRate);
    const firingEnabled = !isIgnitionCut && (!isCranking || revolutionsPerMinute > 0.55 * this.profile.idleRevolutionsPerMinute);
    stepThermoEngine(state, spec, advanceDegrees, revolutionsPerMinute, throttle, firingEnabled, this.profile.redlineRevolutionsPerMinute);
    const flowScale = FLOW_SCALE_NUMERATOR / spec.cylinderCount;
    for (let bankIndex = 0; bankIndex < spec.bankCount; bankIndex += 1) {
      this.channelPressures[bankIndex] = (state.exhaustFlowByBankKgPerSecond[bankIndex] ?? 0) * flowScale;
      this.intakePressures[bankIndex] = (state.intakeFlowByBankKgPerSecond[bankIndex] ?? 0) * flowScale;
    }
    this.events.forEach((_, eventIndex) => {
      const cylinderPosition = this.eventCylinderPositions[eventIndex] ?? -1;
      if (cylinderPosition < 0) return;
      this.registerValveTick(eventIndex, state.exhaustLifts[cylinderPosition] ?? 0, this.previousExhaustLift);
      this.registerValveTick(eventIndex, state.intakeLifts[cylinderPosition] ?? 0, this.previousIntakeLift);
    });
  }

  /**
   * Unburned fuel pooled in the exhaust during cuts and hot lift-offs, spent as a shaped pop through the pipe
   * chain when the cut ends or the pedal lifts. Deterministic: the pool follows the control sequence exactly.
   */
  private backfireInput(revolutionsPerMinute: number, throttle: number, isIgnitionCut: boolean): number {
    const timeStepSeconds = 1 / this.sampleRate;
    const loadNow = this.loadEnergy(throttle) * Math.min(1, revolutionsPerMinute / Math.max(1, this.profile.redlineRevolutionsPerMinute));
    this.recentLoad = Math.max(this.recentLoad * Math.exp(-timeStepSeconds / 0.8), loadNow);
    if (isIgnitionCut) {
      this.exhaustFuelPool = Math.min(1, this.exhaustFuelPool + timeStepSeconds * BACKFIRE_POOL_RATE_PER_SECOND * loadNow);
    } else if (throttle < 0.08 && revolutionsPerMinute > 0.4 * this.profile.redlineRevolutionsPerMinute) {
      this.exhaustFuelPool = Math.min(1, this.exhaustFuelPool + timeStepSeconds * BACKFIRE_DECEL_POOL_RATE_PER_SECOND * this.recentLoad);
    } else {
      this.exhaustFuelPool *= Math.exp(-timeStepSeconds / BACKFIRE_POOL_DECAY_SECONDS);
    }
    this.popCooldownSeconds -= timeStepSeconds;
    const cutJustEnded = this.wasIgnitionCut && !isIgnitionCut;
    const liftedOff = this.previousThrottle > 0.5 && throttle < 0.08;
    if (this.popCooldownSeconds <= 0 && this.exhaustFuelPool > BACKFIRE_TRIGGER_POOL && (cutJustEnded || liftedOff)) {
      this.popLevel = Math.min(1, this.exhaustFuelPool * 1.3);
      this.popAgeSeconds = 0;
      this.exhaustFuelPool = 0;
      this.popCooldownSeconds = BACKFIRE_COOLDOWN_SECONDS;
    }
    this.wasIgnitionCut = isIgnitionCut;
    this.previousThrottle = throttle;
    this.popAgeSeconds += timeStepSeconds;
    if (this.popAgeSeconds > 0.08) {
      this.popLevel = 0;
      return 0;
    }
    const envelope = this.popLevel * (1 - Math.exp(-this.popAgeSeconds / BACKFIRE_ATTACK_SECONDS)) * Math.exp(-this.popAgeSeconds / BACKFIRE_DECAY_SECONDS);
    return (envelope * BACKFIRE_GAIN * (this.random.nextFloat() * 2 - 1)) / Math.sqrt(this.channels.length);
  }

  private loadEnergy(throttle: number): number {
    return IDLE_LOAD_FRACTION + (1 - IDLE_LOAD_FRACTION) * throttle;
  }

  /** Moves the crank on by one sample and gives every event that fires the energy of the load it fires under. */
  private advanceCrank(revolutionsPerMinute: number, throttle: number): void {
    const previousDegrees = this.crankDegrees;
    let nextDegrees = previousDegrees + (revolutionsPerMinute / SECONDS_PER_MINUTE) * DEGREES_PER_REVOLUTION / this.sampleRate;
    const hasWrapped = nextDegrees >= FOUR_STROKE_CYCLE_DEGREES;
    if (hasWrapped) nextDegrees -= FOUR_STROKE_CYCLE_DEGREES;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      const firingAngle = this.events[eventIndex]?.angleDegrees ?? 0;
      const hasFired = hasWrapped
        ? firingAngle > previousDegrees || firingAngle <= nextDegrees
        : firingAngle > previousDegrees && firingAngle <= nextDegrees;
      if (!hasFired) continue;
      const variation = 1 + FIRING_NOISE_SPREAD * (2 * this.random.nextFloat() - 1);
      this.eventEnergies[eventIndex] = this.loadEnergy(throttle) * (this.eventBiases[eventIndex] ?? 1) * variation;
    }
    this.crankDegrees = nextDegrees;
  }

  /** Lift of an event's lobe at the current crank angle, travelled down its primary pipe first. */
  private liftAt(eventIndex: number, lobeOffsetDegrees: number, revolutionsPerMinute: number): number {
    const event = this.events[eventIndex];
    if (!event) return 0;
    const delayDegrees = (this.eventDelaySeconds[eventIndex] ?? 0) * revolutionsPerMinute * (DEGREES_PER_REVOLUTION / SECONDS_PER_MINUTE);
    const degreesAfterEvent = (this.crankDegrees - delayDegrees - event.angleDegrees - lobeOffsetDegrees + FOUR_STROKE_CYCLE_DEGREES) % FOUR_STROKE_CYCLE_DEGREES;
    const tablePosition = degreesAfterEvent * PULSE_TABLE_STEPS_PER_DEGREE;
    const tableIndex = Math.floor(tablePosition);
    return interpolate(EXHAUST_PULSE_TABLE.liftFraction[tableIndex] ?? 0, EXHAUST_PULSE_TABLE.liftFraction[tableIndex + 1] ?? 0, tablePosition - tableIndex);
  }

  private registerValveTick(eventIndex: number, lift: number, previousLift: Float64Array): void {
    if (lift > VALVE_TICK_LIFT_THRESHOLD && (previousLift[eventIndex] ?? 0) <= VALVE_TICK_LIFT_THRESHOLD) this.valveTickLevels[eventIndex] = 1;
    previousLift[eventIndex] = lift;
  }

  /** Decaying noise from every valve that opened recently: the mechanical tick under the exhaust note. */
  private valveTickSignal(): number {
    let signal = 0;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      const level = (this.valveTickLevels[eventIndex] ?? 0) * this.valveTickDecayPerSample;
      this.valveTickLevels[eventIndex] = level;
      signal += level * (2 * this.random.nextFloat() - 1);
    }
    return signal / Math.sqrt(this.events.length);
  }

  private gatherExhaustPressures(revolutionsPerMinute: number): void {
    this.channelPressures.fill(0);
    const drainRate = (DRAIN_STRENGTH_AT_IDLE * this.profile.idleRevolutionsPerMinute) / revolutionsPerMinute;
    const channelCount = this.channels.length;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      const event = this.events[eventIndex];
      if (!event) continue;
      const lift = this.liftAt(eventIndex, 0, revolutionsPerMinute);
      this.registerValveTick(eventIndex, lift, this.previousExhaustLift);
      if (lift <= 0) continue;
      const delayDegrees = (this.eventDelaySeconds[eventIndex] ?? 0) * revolutionsPerMinute * (DEGREES_PER_REVOLUTION / SECONDS_PER_MINUTE);
      const degreesAfterFiring = (this.crankDegrees - delayDegrees - event.angleDegrees + FOUR_STROKE_CYCLE_DEGREES) % FOUR_STROKE_CYCLE_DEGREES;
      const tablePosition = degreesAfterFiring * PULSE_TABLE_STEPS_PER_DEGREE;
      const tableIndex = Math.floor(tablePosition);
      const drained = interpolate(EXHAUST_PULSE_TABLE.drainedFraction[tableIndex] ?? 1, EXHAUST_PULSE_TABLE.drainedFraction[tableIndex + 1] ?? 1, tablePosition - tableIndex);
      // Blowdown attacks as soon as the valve opens (full cylinder pressure behind a still-small curtain area),
      // so the flow rises with the square root of lift instead of tracking it: many-cylinder engines keep a
      // measurable ignition fundamental instead of summing twelve wide lobes into near-silence at that pitch.
      const pressure = (this.eventEnergies[eventIndex] ?? 0) * Math.sqrt(lift) * (RESIDUAL_FLOW_FRACTION + (1 - RESIDUAL_FLOW_FRACTION) * Math.exp(-drainRate * drained));
      const channelIndex = channelCount === 2 ? event.bank : 0;
      this.channelPressures[channelIndex] = (this.channelPressures[channelIndex] ?? 0) + pressure;
    }
  }

  /** Intake breath per bank: the same lobe half a cycle later, already weighted by the load it breathes under. */
  private gatherIntakePressures(revolutionsPerMinute: number, throttle: number): void {
    this.intakePressures.fill(0);
    const channelCount = this.channels.length;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      const event = this.events[eventIndex];
      if (!event) continue;
      const lift = this.liftAt(eventIndex, INTAKE_LOBE_OFFSET_DEGREES, revolutionsPerMinute);
      this.registerValveTick(eventIndex, lift, this.previousIntakeLift);
      if (lift <= 0) continue;
      const pressure = this.loadEnergy(throttle) * (this.eventBiases[eventIndex] ?? 1) * lift;
      const channelIndex = channelCount === 2 ? event.bank : 0;
      this.intakePressures[channelIndex] = (this.intakePressures[channelIndex] ?? 0) + pressure;
    }
  }

  private loudness(revolutionsPerMinute: number, throttle: number): number {
    const { idleRevolutionsPerMinute, redlineRevolutionsPerMinute, bodyFraction } = this.profile;
    const revolutionsFraction = clampFraction((revolutionsPerMinute - idleRevolutionsPerMinute) / (redlineRevolutionsPerMinute - idleRevolutionsPerMinute));
    const effort = THROTTLE_SHARE_OF_LOUDNESS * throttle + (1 - THROTTLE_SHARE_OF_LOUDNESS) * revolutionsFraction;
    const shaftSpeed = Math.min((revolutionsPerMinute * 2 * Math.PI) / SECONDS_PER_MINUTE, FULL_FLOW_SHAFT_SPEED_RADIANS_PER_SECOND);
    const stallFade = Math.pow(shaftSpeed / FULL_FLOW_SHAFT_SPEED_RADIANS_PER_SECOND, 3);
    const bodyScale = BODY_LOUDNESS_FLOOR + (1 - BODY_LOUDNESS_FLOOR) * bodyFraction;
    return (MINIMUM_LOUDNESS + (1 - MINIMUM_LOUDNESS) * effort) * stallFade * bodyScale;
  }
}
