// Uniformly partitioned FFT convolution (overlap-save with a frequency-domain delay line), standing in for
// engine-sim's direct-FIR ConvolutionFilter (MIT, Ange Yaghi): same result, but a 4–8k-tap response at
// 48 kHz costs ~50× less here, which the audio worklet budget needs (ADR-22). Blocks are the worklet's 128
// samples; output for a block is ready with that block (no extra latency beyond the block itself).
const PARTITION_SAMPLES = 128;
const FFT_SIZE = PARTITION_SAMPLES * 2;
const LOG2_FFT_SIZE = 8;

function bitReverseIndex(index: number): number {
  let reversed = 0;
  let value = index;
  for (let bit = 0; bit < LOG2_FFT_SIZE; bit += 1) {
    reversed = (reversed << 1) | (value & 1);
    value >>= 1;
  }
  return reversed;
}

const BIT_REVERSED = Array.from({ length: FFT_SIZE }, (_, index) => bitReverseIndex(index));
const TWIDDLE_COSINE = new Float64Array(FFT_SIZE / 2);
const TWIDDLE_SINE = new Float64Array(FFT_SIZE / 2);
for (let index = 0; index < FFT_SIZE / 2; index += 1) {
  TWIDDLE_COSINE[index] = Math.cos((2 * Math.PI * index) / FFT_SIZE);
  TWIDDLE_SINE[index] = Math.sin((2 * Math.PI * index) / FFT_SIZE);
}

/** In-place radix-2 FFT over interleaved re/im pairs packed as separate arrays of length FFT_SIZE. */
function fft(real: Float64Array, imaginary: Float64Array, inverse: boolean): void {
  for (let index = 0; index < FFT_SIZE; index += 1) {
    const reversed = BIT_REVERSED[index]!;
    if (reversed > index) {
      [real[index], real[reversed]] = [real[reversed]!, real[index]!];
      [imaginary[index], imaginary[reversed]] = [imaginary[reversed]!, imaginary[index]!];
    }
  }
  for (let size = 2; size <= FFT_SIZE; size *= 2) {
    const halfSize = size / 2;
    const twiddleStep = FFT_SIZE / size;
    for (let base = 0; base < FFT_SIZE; base += size) {
      for (let offset = 0; offset < halfSize; offset += 1) {
        const twiddleIndex = offset * twiddleStep;
        const cosine = TWIDDLE_COSINE[twiddleIndex]!;
        const sine = (inverse ? 1 : -1) * TWIDDLE_SINE[twiddleIndex]!;
        const evenIndex = base + offset;
        const oddIndex = evenIndex + halfSize;
        const oddReal = real[oddIndex]! * cosine - imaginary[oddIndex]! * sine;
        const oddImaginary = real[oddIndex]! * sine + imaginary[oddIndex]! * cosine;
        real[oddIndex] = real[evenIndex]! - oddReal;
        imaginary[oddIndex] = imaginary[evenIndex]! - oddImaginary;
        real[evenIndex] = real[evenIndex]! + oddReal;
        imaginary[evenIndex] = imaginary[evenIndex]! + oddImaginary;
      }
    }
  }
  if (inverse) {
    for (let index = 0; index < FFT_SIZE; index += 1) {
      real[index]! /= FFT_SIZE;
      imaginary[index]! /= FFT_SIZE;
    }
  }
}

export class PartitionedConvolver {
  private readonly partitionCount: number;
  /** Precomputed spectra of each 128-tap IR partition, zero-padded to FFT_SIZE. */
  private readonly partitionSpectraReal: Float64Array[] = [];
  private readonly partitionSpectraImaginary: Float64Array[] = [];
  /** Frequency-domain delay line: spectra of the last windows, newest first. */
  private readonly windowHistoryReal: Float64Array[] = [];
  private readonly windowHistoryImaginary: Float64Array[] = [];
  private previousBlock = new Float64Array(PARTITION_SAMPLES);

  constructor(impulseResponse: ArrayLike<number>) {
    this.partitionCount = Math.max(1, Math.ceil(impulseResponse.length / PARTITION_SAMPLES));
    const scratchReal = new Float64Array(FFT_SIZE);
    const scratchImaginary = new Float64Array(FFT_SIZE);
    for (let partition = 0; partition < this.partitionCount; partition += 1) {
      scratchReal.fill(0);
      scratchImaginary.fill(0);
      for (let tap = 0; tap < PARTITION_SAMPLES; tap += 1) {
        const sourceIndex = partition * PARTITION_SAMPLES + tap;
        if (sourceIndex < impulseResponse.length) scratchReal[tap] = impulseResponse[sourceIndex] ?? 0;
      }
      fft(scratchReal, scratchImaginary, false);
      this.partitionSpectraReal.push(scratchReal.slice());
      this.partitionSpectraImaginary.push(scratchImaginary.slice());
      this.windowHistoryReal.push(new Float64Array(FFT_SIZE));
      this.windowHistoryImaginary.push(new Float64Array(FFT_SIZE));
    }
  }

  /** Convolves one block of exactly PARTITION_SAMPLES samples; returns the same-length output block. */
  processBlock(block: ArrayLike<number>): Float32Array {
    const windowReal = new Float64Array(FFT_SIZE);
    const windowImaginary = new Float64Array(FFT_SIZE);
    windowReal.set(this.previousBlock, 0);
    for (let sample = 0; sample < PARTITION_SAMPLES; sample += 1) windowReal[PARTITION_SAMPLES + sample] = block[sample] ?? 0;
    this.previousBlock.set(Array.from({ length: PARTITION_SAMPLES }, (_, i) => block[i] ?? 0));
    fft(windowReal, windowImaginary, false);
    this.windowHistoryReal.unshift(windowReal);
    this.windowHistoryImaginary.unshift(windowImaginary);
    this.windowHistoryReal.pop();
    this.windowHistoryImaginary.pop();

    const accumulatedReal = new Float64Array(FFT_SIZE);
    const accumulatedImaginary = new Float64Array(FFT_SIZE);
    for (let partition = 0; partition < this.partitionCount; partition += 1) {
      const historyReal = this.windowHistoryReal[partition]!;
      const historyImaginary = this.windowHistoryImaginary[partition]!;
      const spectrumReal = this.partitionSpectraReal[partition]!;
      const spectrumImaginary = this.partitionSpectraImaginary[partition]!;
      for (let bin = 0; bin < FFT_SIZE; bin += 1) {
        accumulatedReal[bin]! += historyReal[bin]! * spectrumReal[bin]! - historyImaginary[bin]! * spectrumImaginary[bin]!;
        accumulatedImaginary[bin]! += historyReal[bin]! * spectrumImaginary[bin]! + historyImaginary[bin]! * spectrumReal[bin]!;
      }
    }
    fft(accumulatedReal, accumulatedImaginary, true);
    return Float32Array.from(accumulatedReal.subarray(PARTITION_SAMPLES), (value) => value);
  }
}
