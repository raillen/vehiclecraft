import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { sanitizeEngineSoundControl, type EngineSoundControl } from './engine-sound-control';
import type { EngineSoundSource } from './engine-sound-source';

// An electric motor is a quiet inverter whine that rises with the shaft speed (ADR-22): three partials at fixed multiples of the
// shaft frequency, as loud as the rpm and the pedal make them, and silent at standstill. Nothing here is synthesized from pulses.
const SECONDS_PER_MINUTE = 60;
const MAXIMUM_GAIN = 0.2;
const THROTTLE_GAIN_FLOOR = 0.4;
const RPM_GAIN_EXPONENT = 0.8;
const MAXIMUM_PARTIAL_FRACTION_OF_SAMPLE_RATE = 0.45;

interface ElectricPartial {
  readonly shaftOrder: number;
  readonly amplitude: number;
}

const ELECTRIC_PARTIALS: readonly ElectricPartial[] = [
  { shaftOrder: 6, amplitude: 0.5 },
  { shaftOrder: 12, amplitude: 1 },
  { shaftOrder: 18, amplitude: 0.35 },
];

const interpolate = (from: number, to: number, fraction: number): number => from + (to - from) * fraction;

export class ElectricMotorSynthesizer implements EngineSoundSource {
  private readonly redlineRevolutionsPerMinute: number;
  private readonly sampleRate: number;
  private readonly phases = new Float64Array(ELECTRIC_PARTIALS.length);
  private previousControl: EngineSoundControl | null = null;

  constructor(profile: EngineSoundProfile, sampleRate: number) {
    this.redlineRevolutionsPerMinute = profile.redlineRevolutionsPerMinute;
    this.sampleRate = sampleRate;
  }

  render(control: EngineSoundControl, output: Float32Array): void {
    const target = sanitizeEngineSoundControl(control);
    const previous = this.previousControl ?? { ...target, volume: 0 };
    const frameCount = output.length;
    for (let frame = 0; frame < frameCount; frame += 1) {
      const blend = (frame + 1) / frameCount;
      const revolutionsPerMinute = interpolate(previous.revolutionsPerMinute, target.revolutionsPerMinute, blend);
      const throttle = interpolate(previous.throttle, target.throttle, blend);
      const volume = interpolate(previous.volume, target.volume, blend);
      output[frame] = this.renderSample(revolutionsPerMinute, throttle) * volume;
    }
    this.previousControl = target;
  }

  private renderSample(revolutionsPerMinute: number, throttle: number): number {
    const shaftHertz = revolutionsPerMinute / SECONDS_PER_MINUTE;
    const revolutionsFraction = Math.min(1, revolutionsPerMinute / this.redlineRevolutionsPerMinute);
    const gain = MAXIMUM_GAIN * Math.pow(revolutionsFraction, RPM_GAIN_EXPONENT) * (THROTTLE_GAIN_FLOOR + (1 - THROTTLE_GAIN_FLOOR) * throttle);
    let sum = 0;
    for (let partialIndex = 0; partialIndex < ELECTRIC_PARTIALS.length; partialIndex += 1) {
      const partial = ELECTRIC_PARTIALS[partialIndex];
      if (!partial) continue;
      const frequencyHertz = shaftHertz * partial.shaftOrder;
      const phase = ((this.phases[partialIndex] ?? 0) + frequencyHertz / this.sampleRate) % 1;
      this.phases[partialIndex] = phase;
      if (frequencyHertz < this.sampleRate * MAXIMUM_PARTIAL_FRACTION_OF_SAMPLE_RATE) sum += partial.amplitude * Math.sin(2 * Math.PI * phase);
    }
    return gain * sum;
  }
}
