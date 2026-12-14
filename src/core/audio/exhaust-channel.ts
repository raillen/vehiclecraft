import { ButterworthLowPassFilter, OnePoleLowPassFilter } from './filters';
import { generateExhaustImpulseResponse } from './impulse-response';
import { JitterFilter } from './jitter-filter';
import { PartitionedConvolver } from './partitioned-convolution';

// One exhaust pipe. The chain is engine-sim's per-channel chain (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md):
// low-pass → jitter → DC removal → derivative mixed with the flow, shaken by air noise → convolution with the
// pipe's impulse response, mixed with the dry signal exactly as engine-sim's `convAmount` does (ADR-22 addendum).
const DIRECT_CURRENT_CUTOFF_HERTZ = 10;
const AIR_NOISE_CUTOFF_HERTZ = 2000;
const AIR_NOISE_MIX = 0.5;
const DERIVATIVE_MIX = 0.35;
/** The derivative is scaled so that at this frequency it is as loud as the flow itself; above it, the edge gets brighter. */
const DERIVATIVE_REFERENCE_HERTZ = 500;
const INITIAL_TONE_CUTOFF_HERTZ = 4000;
/** Wet/dry mix of the convolution: a muffled pipe keeps more dry signal, an open one rings through the response. */
const CONVOLUTION_MIX_BASE = 0.85;
const CONVOLUTION_MIX_OPEN_SPAN = 0.15;
/** The convolver works in worklet-sized blocks; samples are buffered for one block (2.7 ms at 48 kHz). */
const CONVOLUTION_BLOCK_SAMPLES = 128;

export interface ExhaustChannelOptions {
  readonly sampleRate: number;
  readonly pipeLengthMeters: number;
  readonly opennessFraction: number;
}

export class ExhaustChannel {
  private readonly toneFilter: ButterworthLowPassFilter;
  private readonly jitterFilter: JitterFilter;
  private readonly directCurrentFilter: OnePoleLowPassFilter;
  private readonly airNoiseFilter: ButterworthLowPassFilter;
  private readonly convolver: PartitionedConvolver;
  private readonly convolutionMix: number;
  private readonly derivativeScale: number;
  private readonly mixedBuffer = new Float32Array(CONVOLUTION_BLOCK_SAMPLES);
  private readonly dryBuffer = new Float32Array(CONVOLUTION_BLOCK_SAMPLES);
  private wetBlock: Float32Array | null = null;
  private previousFlow = 0;
  private mixedIndex = 0;
  private wetIndex = 0;

  constructor(options: ExhaustChannelOptions) {
    this.toneFilter = new ButterworthLowPassFilter(INITIAL_TONE_CUTOFF_HERTZ, options.sampleRate);
    this.jitterFilter = new JitterFilter(options.sampleRate);
    this.directCurrentFilter = new OnePoleLowPassFilter(DIRECT_CURRENT_CUTOFF_HERTZ, options.sampleRate);
    this.airNoiseFilter = new ButterworthLowPassFilter(AIR_NOISE_CUTOFF_HERTZ, options.sampleRate);
    this.convolver = new PartitionedConvolver(
      generateExhaustImpulseResponse(options.pipeLengthMeters, options.opennessFraction, options.sampleRate),
    );
    this.convolutionMix = CONVOLUTION_MIX_BASE + CONVOLUTION_MIX_OPEN_SPAN * options.opennessFraction;
    this.derivativeScale = options.sampleRate / (2 * Math.PI * DERIVATIVE_REFERENCE_HERTZ);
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
    // Wet and dry leave together after one block of latency: the convolver answers per block, so a sample is
    // emitted only when its own block's wet partner exists (mixing the previous block's wet would comb-filter).
    this.mixedBuffer[this.mixedIndex] = mixed;
    this.mixedIndex += 1;
    if (this.mixedIndex === CONVOLUTION_BLOCK_SAMPLES) {
      this.dryBuffer.set(this.mixedBuffer);
      this.wetBlock = this.convolver.processBlock(this.mixedBuffer);
      this.mixedIndex = 0;
      this.wetIndex = 0;
    }
    if (this.wetBlock) {
      const index = this.wetIndex;
      this.wetIndex += 1;
      return this.convolutionMix * (this.wetBlock[index] ?? 0) + (1 - this.convolutionMix) * (this.dryBuffer[index] ?? 0);
    }
    return (1 - this.convolutionMix) * mixed;
  }
}
