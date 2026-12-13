import { ExhaustResonatorBank } from './exhaust-resonator';
import { ButterworthLowPassFilter, OnePoleLowPassFilter } from './filters';
import { JitterFilter } from './jitter-filter';

// One exhaust pipe. The chain is engine-sim's per-channel chain (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md):
// low-pass → jitter → DC removal → derivative mixed with the flow, shaken by air noise → the pipe's modes.
const DIRECT_CURRENT_CUTOFF_HERTZ = 10;
const AIR_NOISE_CUTOFF_HERTZ = 2000;
const AIR_NOISE_MIX = 0.5;
const DERIVATIVE_MIX = 0.35;
/** The derivative is scaled so that at this frequency it is as loud as the flow itself; above it, the edge gets brighter. */
const DERIVATIVE_REFERENCE_HERTZ = 500;
const INITIAL_TONE_CUTOFF_HERTZ = 4000;

export class ExhaustChannel {
  private readonly toneFilter: ButterworthLowPassFilter;
  private readonly jitterFilter: JitterFilter;
  private readonly directCurrentFilter: OnePoleLowPassFilter;
  private readonly airNoiseFilter: ButterworthLowPassFilter;
  private readonly resonatorBank: ExhaustResonatorBank;
  private readonly derivativeScale: number;
  private previousFlow = 0;

  constructor(sampleRate: number, pipeLengthMeters: number, opennessFraction: number) {
    this.toneFilter = new ButterworthLowPassFilter(INITIAL_TONE_CUTOFF_HERTZ, sampleRate);
    this.jitterFilter = new JitterFilter(sampleRate);
    this.directCurrentFilter = new OnePoleLowPassFilter(DIRECT_CURRENT_CUTOFF_HERTZ, sampleRate);
    this.airNoiseFilter = new ButterworthLowPassFilter(AIR_NOISE_CUTOFF_HERTZ, sampleRate);
    this.resonatorBank = new ExhaustResonatorBank(pipeLengthMeters, opennessFraction, sampleRate);
    this.derivativeScale = sampleRate / (2 * Math.PI * DERIVATIVE_REFERENCE_HERTZ);
  }

  setToneCutoff(cutoffHertz: number): void {
    this.toneFilter.setCutoff(cutoffHertz);
  }

  /** The two noise draws are uniform in [0, 1) and come from the caller's seeded generator. */
  process(pressure: number, jitterNoise: number, airNoise: number): number {
    const toned = this.toneFilter.process(pressure);
    const jittered = this.jitterFilter.process(toned, jitterNoise);
    const flow = jittered - this.directCurrentFilter.process(jittered);
    const derivative = (flow - this.previousFlow) * this.derivativeScale;
    this.previousFlow = flow;
    const airShake = AIR_NOISE_MIX * this.airNoiseFilter.process(airNoise) + (1 - AIR_NOISE_MIX);
    const mixed = derivative * DERIVATIVE_MIX + flow * airShake * (1 - DERIVATIVE_MIX);
    return this.resonatorBank.process(mixed);
  }
}
