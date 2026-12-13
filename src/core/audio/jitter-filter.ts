import { OnePoleLowPassFilter } from './filters';

// Reads the signal a slightly random fraction of a sample late, which roughens the high end the way real exhaust turbulence
// does. Method of engine-sim's JitterFilter (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md).
const JITTER_HISTORY_LENGTH = 10;
const JITTER_SCALE = 0.5;
const JITTER_NOISE_CUTOFF_HERTZ = 10_000;

export class JitterFilter {
  private readonly history = new Float64Array(JITTER_HISTORY_LENGTH);
  private readonly delayNoiseFilter: OnePoleLowPassFilter;
  private writeIndex = 0;

  constructor(sampleRate: number) {
    this.delayNoiseFilter = new OnePoleLowPassFilter(JITTER_NOISE_CUTOFF_HERTZ, sampleRate);
  }

  /** `uniformNoise` is a draw in [0, 1) from the caller's seeded generator, so this stays deterministic. */
  process(input: number, uniformNoise: number): number {
    this.writeIndex = (this.writeIndex + 1) % JITTER_HISTORY_LENGTH;
    this.history[this.writeIndex] = input;
    const delaySamples = this.delayNoiseFilter.process(uniformNoise * (JITTER_HISTORY_LENGTH - 1) * JITTER_SCALE);
    const wholeDelay = Math.floor(delaySamples);
    const fraction = delaySamples - wholeDelay;
    const nearer = this.history[(this.writeIndex - wholeDelay + JITTER_HISTORY_LENGTH) % JITTER_HISTORY_LENGTH] ?? 0;
    const farther = this.history[(this.writeIndex - wholeDelay - 1 + 2 * JITTER_HISTORY_LENGTH) % JITTER_HISTORY_LENGTH] ?? 0;
    return nearer + (farther - nearer) * fraction;
  }
}
