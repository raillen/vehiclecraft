// Automatic gain: follows the signal peak and scales it toward a target level, so the engine keeps one loudness while its
// pulses get weaker at low rpm. Idea of engine-sim's LevelingFilter (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md); the constants
// are ours: a slow, time-based release stops the gain from pumping between the pulses of a slow idle.
const SMOOTHING_KEPT_FRACTION = 0.9;
const MINIMUM_PEAK = 1e-6;

export interface LevelingFilterOptions {
  readonly targetLevel: number;
  readonly minimumGain: number;
  readonly maximumGain: number;
  readonly releaseSeconds: number;
}

export class LevelingFilter {
  private readonly options: LevelingFilterOptions;
  private readonly peakDecayPerSample: number;
  /** Starts blind, so the first pulse is normalized at once instead of after the old peak has decayed. */
  private peak = MINIMUM_PEAK;
  private gain = 1;

  constructor(options: LevelingFilterOptions, sampleRate: number) {
    this.options = options;
    this.peakDecayPerSample = Math.exp(-1 / (options.releaseSeconds * sampleRate));
  }

  process(input: number): number {
    const magnitude = Math.abs(input);
    this.peak = Math.max(this.peak * this.peakDecayPerSample, magnitude);
    const wantedGain = Math.min(
      this.options.maximumGain,
      Math.max(this.options.minimumGain, this.options.targetLevel / Math.max(this.peak, MINIMUM_PEAK)),
    );
    this.gain = SMOOTHING_KEPT_FRACTION * this.gain + (1 - SMOOTHING_KEPT_FRACTION) * wantedGain;
    return input * this.gain;
  }
}
