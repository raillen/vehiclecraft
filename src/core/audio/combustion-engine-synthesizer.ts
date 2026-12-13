import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { FOUR_STROKE_CYCLE_DEGREES, type FiringEvent } from '../../model/powertrain/engine-layouts';
import { createMulberry32, hashStringFnv1a, type DeterministicRng } from '../random/prng';
import { sanitizeEngineSoundControl, type EngineSoundControl } from './engine-sound-control';
import type { EngineSoundSource } from './engine-sound-source';
import { ExhaustChannel } from './exhaust-channel';
import { EXHAUST_PULSE_TABLE, PULSE_TABLE_STEPS_PER_DEGREE } from './exhaust-pulse-table';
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
const IDLE_LOAD_FRACTION = 0.2;
const CYLINDER_BIAS_SPREAD = 0.05;
const FIRING_NOISE_SPREAD = 0.03;

const TONE_BASE_CUTOFF_HERTZ = 1800;
const TONE_OPENNESS_SPAN_HERTZ = 5200;
const TONE_THROTTLE_FLOOR = 0.55;
const MAXIMUM_TONE_CUTOFF_FRACTION_OF_SAMPLE_RATE = 0.45;

const SECOND_PIPE_LENGTH_RATIO = 1.04;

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

const MINIMUM_LOUDNESS = 0.25;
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
  private readonly channelPressures: Float64Array;
  private readonly eventEnergies: Float64Array;
  private readonly eventBiases: Float64Array;
  private readonly ignitionGateSmoothing: number;
  private leveler: LevelingFilter;
  private ignitionGate = 1;
  private crankDegrees = 0;
  private previousControl: EngineSoundControl | null = null;

  constructor(profile: EngineSoundProfile, sampleRate: number) {
    this.profile = profile;
    this.sampleRate = sampleRate;
    this.random = createMulberry32(hashStringFnv1a(profile.noiseSeedText));
    this.events = profile.layout.firingEvents;
    const channelCount = profile.exhaust.channelCount;
    for (let channelIndex = 0; channelIndex < channelCount; channelIndex += 1) {
      const pipeLength = profile.exhaust.pipeLengthMeters * (channelIndex === 0 ? 1 : SECOND_PIPE_LENGTH_RATIO);
      this.channels.push(new ExhaustChannel(sampleRate, pipeLength, profile.exhaust.opennessFraction));
    }
    this.channelPressures = new Float64Array(channelCount);
    this.eventEnergies = new Float64Array(this.events.length);
    this.eventBiases = new Float64Array(this.events.length);
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      this.eventBiases[eventIndex] = 1 + CYLINDER_BIAS_SPREAD * (2 * this.random.nextFloat() - 1);
    }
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
      this.renderSample(this.profile.idleRevolutionsPerMinute, warmUpThrottle, false);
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
      output[frame] = this.renderSample(revolutionsPerMinute, throttle, target.isIgnitionCut) * volume;
    }
    this.previousControl = target;
  }

  private updateTone(throttle: number): void {
    const brightness = TONE_THROTTLE_FLOOR + (1 - TONE_THROTTLE_FLOOR) * throttle;
    const wantedCutoff = (TONE_BASE_CUTOFF_HERTZ + TONE_OPENNESS_SPAN_HERTZ * this.profile.exhaust.opennessFraction) * brightness;
    const cutoffHertz = Math.min(wantedCutoff, this.sampleRate * MAXIMUM_TONE_CUTOFF_FRACTION_OF_SAMPLE_RATE);
    for (const channel of this.channels) channel.setToneCutoff(cutoffHertz);
  }

  private renderSample(revolutionsPerMinute: number, throttle: number, isIgnitionCut: boolean): number {
    const effectiveRevolutionsPerMinute = Math.max(revolutionsPerMinute, MINIMUM_REVOLUTIONS_PER_MINUTE);
    this.ignitionGate += ((isIgnitionCut ? 0 : 1) - this.ignitionGate) * this.ignitionGateSmoothing;
    this.advanceCrank(effectiveRevolutionsPerMinute, throttle);
    this.gatherExhaustPressures(effectiveRevolutionsPerMinute);
    let mixed = 0;
    for (let channelIndex = 0; channelIndex < this.channels.length; channelIndex += 1) {
      mixed += this.channels[channelIndex]?.process(this.channelPressures[channelIndex] ?? 0, this.random.nextFloat(), this.random.nextFloat()) ?? 0;
    }
    const leveled = this.leveler.process(mixed / Math.sqrt(this.channels.length));
    return Math.tanh(leveled * this.loudness(revolutionsPerMinute, throttle)) * this.ignitionGate;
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

  private gatherExhaustPressures(revolutionsPerMinute: number): void {
    this.channelPressures.fill(0);
    const drainRate = (DRAIN_STRENGTH_AT_IDLE * this.profile.idleRevolutionsPerMinute) / revolutionsPerMinute;
    const channelCount = this.channels.length;
    for (let eventIndex = 0; eventIndex < this.events.length; eventIndex += 1) {
      const event = this.events[eventIndex];
      if (!event) continue;
      const degreesAfterFiring = (this.crankDegrees - event.angleDegrees + FOUR_STROKE_CYCLE_DEGREES) % FOUR_STROKE_CYCLE_DEGREES;
      const tablePosition = degreesAfterFiring * PULSE_TABLE_STEPS_PER_DEGREE;
      const tableIndex = Math.floor(tablePosition);
      const lift = interpolate(EXHAUST_PULSE_TABLE.liftFraction[tableIndex] ?? 0, EXHAUST_PULSE_TABLE.liftFraction[tableIndex + 1] ?? 0, tablePosition - tableIndex);
      if (lift <= 0) continue;
      const drained = interpolate(EXHAUST_PULSE_TABLE.drainedFraction[tableIndex] ?? 1, EXHAUST_PULSE_TABLE.drainedFraction[tableIndex + 1] ?? 1, tablePosition - tableIndex);
      const pressure = (this.eventEnergies[eventIndex] ?? 0) * lift * (RESIDUAL_FLOW_FRACTION + (1 - RESIDUAL_FLOW_FRACTION) * Math.exp(-drainRate * drained));
      const channelIndex = channelCount === 2 ? event.bank : 0;
      this.channelPressures[channelIndex] = (this.channelPressures[channelIndex] ?? 0) + pressure;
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
