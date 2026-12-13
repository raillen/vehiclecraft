// Digital filters of the engine synthesizer. The Butterworth coefficients and the one-pole low-pass are the formulas of
// engine-sim (MIT, Ange Yaghi; see THIRD_PARTY_NOTICES.md); the band-pass biquad is the public RBJ audio-EQ cookbook form.

const MINIMUM_CUTOFF_HERTZ = 5;
const MAXIMUM_CUTOFF_FRACTION_OF_SAMPLE_RATE = 0.49;

function clampCutoffHertz(cutoffHertz: number, sampleRate: number): number {
  return Math.min(Math.max(cutoffHertz, MINIMUM_CUTOFF_HERTZ), sampleRate * MAXIMUM_CUTOFF_FRACTION_OF_SAMPLE_RATE);
}

/** First-order low-pass: `alpha = dt / (rc + dt)`. Also the DC filter (input minus its output is a high-pass). */
export class OnePoleLowPassFilter {
  private readonly sampleRate: number;
  private alpha = 1;
  private state = 0;

  constructor(cutoffHertz: number, sampleRate: number) {
    this.sampleRate = sampleRate;
    this.setCutoff(cutoffHertz);
  }

  setCutoff(cutoffHertz: number): void {
    const timeStepSeconds = 1 / this.sampleRate;
    const resistorCapacitorSeconds = 1 / (2 * Math.PI * clampCutoffHertz(cutoffHertz, this.sampleRate));
    this.alpha = timeStepSeconds / (resistorCapacitorSeconds + timeStepSeconds);
  }

  process(input: number): number {
    this.state = this.alpha * input + (1 - this.alpha) * this.state;
    return this.state;
  }
}

const BUTTERWORTH_FIRST_POLE_ANGLE_RADIANS = (5 * Math.PI) / 8;
const BUTTERWORTH_SECOND_POLE_ANGLE_RADIANS = (7 * Math.PI) / 8;

/** Fourth-order Butterworth low-pass in direct form I, with a cutoff that can move between blocks without clicking. */
export class ButterworthLowPassFilter {
  private readonly sampleRate: number;
  private gain = 0;
  private feedbackCoefficient1 = 0;
  private feedbackCoefficient2 = 0;
  private feedbackCoefficient3 = 0;
  private feedbackCoefficient4 = 0;
  private previousInput1 = 0;
  private previousInput2 = 0;
  private previousInput3 = 0;
  private previousInput4 = 0;
  private previousOutput1 = 0;
  private previousOutput2 = 0;
  private previousOutput3 = 0;
  private previousOutput4 = 0;

  constructor(cutoffHertz: number, sampleRate: number) {
    this.sampleRate = sampleRate;
    this.setCutoff(cutoffHertz);
  }

  setCutoff(cutoffHertz: number): void {
    const warped = Math.tan((Math.PI * clampCutoffHertz(cutoffHertz, this.sampleRate)) / this.sampleRate);
    const warpedSquared = warped * warped;
    const warpedCubed = warpedSquared * warped;
    const warpedFourth = warpedSquared * warpedSquared;
    const poleSum = -2 * Math.cos(BUTTERWORTH_FIRST_POLE_ANGLE_RADIANS) + -2 * Math.cos(BUTTERWORTH_SECOND_POLE_ANGLE_RADIANS);
    const poleProduct = 4 * Math.cos(BUTTERWORTH_FIRST_POLE_ANGLE_RADIANS) * Math.cos(BUTTERWORTH_SECOND_POLE_ANGLE_RADIANS);
    const normalization =
      1 + poleSum * warped + (2 + poleProduct) * warpedSquared + poleSum * warpedCubed + warpedFourth;
    this.feedbackCoefficient1 = (-4 - 2 * poleSum * warped + 2 * poleSum * warpedCubed + 4 * warpedFourth) / normalization;
    this.feedbackCoefficient2 = (6 - 2 * (2 + poleProduct) * warpedSquared + 6 * warpedFourth) / normalization;
    this.feedbackCoefficient3 = (-4 + 2 * poleSum * warped - 2 * poleSum * warpedCubed + 4 * warpedFourth) / normalization;
    this.feedbackCoefficient4 = (1 - poleSum * warped + (2 + poleProduct) * warpedSquared - poleSum * warpedCubed + warpedFourth) / normalization;
    this.gain = warpedFourth / normalization;
  }

  process(input: number): number {
    const output =
      this.gain *
        (input + 4 * this.previousInput1 + 6 * this.previousInput2 + 4 * this.previousInput3 + this.previousInput4) -
      this.feedbackCoefficient1 * this.previousOutput1 -
      this.feedbackCoefficient2 * this.previousOutput2 -
      this.feedbackCoefficient3 * this.previousOutput3 -
      this.feedbackCoefficient4 * this.previousOutput4;
    this.previousInput4 = this.previousInput3;
    this.previousInput3 = this.previousInput2;
    this.previousInput2 = this.previousInput1;
    this.previousInput1 = input;
    this.previousOutput4 = this.previousOutput3;
    this.previousOutput3 = this.previousOutput2;
    this.previousOutput2 = this.previousOutput1;
    this.previousOutput1 = output;
    return output;
  }
}

/** Band-pass biquad with 0 dB gain at its centre frequency (RBJ "constant peak gain"): one mode of the exhaust pipe. */
export class BandPassResonator {
  private readonly feedForwardCoefficient: number;
  private readonly feedbackCoefficient1: number;
  private readonly feedbackCoefficient2: number;
  private previousInput1 = 0;
  private previousInput2 = 0;
  private previousOutput1 = 0;
  private previousOutput2 = 0;

  constructor(centerFrequencyHertz: number, qualityFactor: number, sampleRate: number) {
    const angularFrequency = (2 * Math.PI * clampCutoffHertz(centerFrequencyHertz, sampleRate)) / sampleRate;
    const bandwidthTerm = Math.sin(angularFrequency) / (2 * qualityFactor);
    const normalization = 1 + bandwidthTerm;
    this.feedForwardCoefficient = bandwidthTerm / normalization;
    this.feedbackCoefficient1 = (-2 * Math.cos(angularFrequency)) / normalization;
    this.feedbackCoefficient2 = (1 - bandwidthTerm) / normalization;
  }

  process(input: number): number {
    const output =
      this.feedForwardCoefficient * (input - this.previousInput2) -
      this.feedbackCoefficient1 * this.previousOutput1 -
      this.feedbackCoefficient2 * this.previousOutput2;
    this.previousInput2 = this.previousInput1;
    this.previousInput1 = input;
    this.previousOutput2 = this.previousOutput1;
    this.previousOutput1 = output;
    return output;
  }
}
