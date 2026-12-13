import { BandPassResonator } from './filters';

// The tail pipe as a bank of band-pass modes at the quarter-wave frequencies of a pipe closed at the engine and open at the
// tip: f(n) = (2n−1)·c / 4L. It stands in for engine-sim's recorded impulse responses (ADR-22): same job, no sampled data.
const SPEED_OF_SOUND_METERS_PER_SECOND = 343;
const MODE_COUNT = 6;
const MODE_GAIN_SCALE = 0.5;
const DIRECT_PATH_GAIN = 1;
const QUALITY_FACTOR_MUFFLED = 4;
const QUALITY_FACTOR_OPEN_SPAN = 10;

export class ExhaustResonatorBank {
  private readonly resonators: BandPassResonator[] = [];
  private readonly modeGains: number[] = [];

  constructor(pipeLengthMeters: number, opennessFraction: number, sampleRate: number) {
    const qualityFactor = QUALITY_FACTOR_MUFFLED + QUALITY_FACTOR_OPEN_SPAN * opennessFraction;
    for (let modeNumber = 1; modeNumber <= MODE_COUNT; modeNumber += 1) {
      const oddHarmonic = 2 * modeNumber - 1;
      const frequencyHertz = (oddHarmonic * SPEED_OF_SOUND_METERS_PER_SECOND) / (4 * pipeLengthMeters);
      this.resonators.push(new BandPassResonator(frequencyHertz, qualityFactor, sampleRate));
      this.modeGains.push(MODE_GAIN_SCALE / Math.sqrt(oddHarmonic));
    }
  }

  process(input: number): number {
    let sum = DIRECT_PATH_GAIN * input;
    for (let index = 0; index < this.resonators.length; index += 1) {
      sum += (this.modeGains[index] ?? 0) * (this.resonators[index]?.process(input) ?? 0);
    }
    return sum;
  }
}
