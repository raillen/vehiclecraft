// Tire and brake voices (ADR-24), synthesized from the same driving state the physics reports: rolling
// road noise and tread-pitch impacts grow with speed (the speed exponents of the tire/road noise literature:
// structure-borne 100–500 Hz ~ v^3, tread/air-pumping 1–3 kHz ~ v^3–5), slip squeals near 1 kHz, gravel
// crunches as random bursts, and brake squeal as a self-excited mode tone (stick-slip limit cycle, 2.6–4.2 kHz
// per car) under band-passed brake noise. Pure and seeded: same control sequence, same samples. No samples.
import { createMulberry32, hashStringFnv1a, type DeterministicRng } from '../random/prng';
import { BandPassResonator, ButterworthLowPassFilter, OnePoleLowPassFilter } from './filters';

export type TireBrakeSurface = 'asphalt' | 'curb' | 'gravel' | 'grass';

export interface TireBrakeControl {
  /** Rolling speed, m/s (absolute). */
  readonly speedMetersPerSecond: number;
  /** 0 = clean rolling; toward 1 = the contact patch is sliding (grip demand past the friction limit, handbrake). */
  readonly slipSeverity: number;
  /** 0–1 service/hand brake pressure. */
  readonly brakePressure: number;
  readonly surface: TireBrakeSurface;
  /** 0–1 master volume (the same switch and slider as the engine sound). */
  readonly volume: number;
}

export const SILENT_TIRE_BRAKE_CONTROL: TireBrakeControl = {
  speedMetersPerSecond: 0,
  slipSeverity: 0,
  brakePressure: 0,
  surface: 'asphalt',
  volume: 0,
};

const SURFACES: readonly TireBrakeSurface[] = ['asphalt', 'curb', 'gravel', 'grass'];
const clampFraction = (value: number): number => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
const finiteOrZero = (value: number): number => (Number.isFinite(value) ? value : 0);

/** The control crosses to the worklet, so it is checked on arrival like the engine control. */
export function sanitizeTireBrakeControl(control: TireBrakeControl): TireBrakeControl {
  return {
    speedMetersPerSecond: Math.max(0, finiteOrZero(control.speedMetersPerSecond)),
    slipSeverity: clampFraction(control.slipSeverity),
    brakePressure: clampFraction(control.brakePressure),
    surface: SURFACES.includes(control.surface) ? control.surface : 'asphalt',
    volume: clampFraction(control.volume),
  };
}

interface SurfaceGains {
  readonly road: number;
  readonly tread: number;
  readonly squeal: number;
  readonly crunch: number;
  /** Road-noise low-pass multiplier (grass muffles, gravel dulls). */
  readonly roadCutoffFactor: number;
}

const SURFACE_GAINS: Readonly<Record<TireBrakeSurface, SurfaceGains>> = {
  asphalt: { road: 1, tread: 1, squeal: 1, crunch: 0, roadCutoffFactor: 1 },
  curb: { road: 1.15, tread: 1.1, squeal: 1.1, crunch: 0, roadCutoffFactor: 1 },
  gravel: { road: 0.7, tread: 0.25, squeal: 0.45, crunch: 1, roadCutoffFactor: 0.6 },
  grass: { road: 0.4, tread: 0.15, squeal: 0.3, crunch: 0, roadCutoffFactor: 0.35 },
};

const REFERENCE_SPEED_METERS_PER_SECOND = 27.8;
const ROAD_GAIN_EXPONENT = 2.2;
const ROAD_MAXIMUM_GAIN = 0.55;
const ROAD_CUTOFF_BASE_HERTZ = 500;
const ROAD_CUTOFF_PER_SPEED_HERTZ = 55;
const TREAD_GAIN_EXPONENT = 2.6;
const TREAD_MAXIMUM_GAIN = 0.4;
const TREAD_PITCH_COUNT = 24;
const TREAD_PITCH_MINIMUM_METERS = 0.02;
const TREAD_PITCH_SPAN_METERS = 0.014;
const SLIP_SQUEAL_BASE_HERTZ = 950;
const SLIP_SQUEAL_SEVERITY_SPAN_HERTZ = 500;
const SLIP_SQUEAL_WOBBLE_HERTZ = 140;
const SLIP_SQUEAL_GAIN = 0.32;
const SLIP_NOISE_GAIN = 0.3;
const SLIP_NOISE_CENTER_HERTZ = 1300;
const BRAKE_NOISE_GAIN = 0.4;
const BRAKE_NOISE_CENTER_HERTZ = 2800;
const BRAKE_SQUEAL_GAIN = 0.3;
const BRAKE_SQUEAL_MINIMUM_HERTZ = 2600;
const BRAKE_SQUEAL_SPAN_HERTZ = 1600;
const BRAKE_HEAT_RATE_PER_SECOND = 0.08;
const BRAKE_COOLING_SECONDS = 25;
const GRAVEL_CRUNCH_GAIN = 0.7;
const GRAVEL_BURST_SPACING_METERS = 0.12;
const GRAVEL_BURST_DECAY_SECONDS = 0.03;
const GRAVEL_BANDPASS_HERTZ = 1400;
const OUTPUT_GAIN = 0.85;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const fraction = clamp01((value - edge0) / (edge1 - edge0));
  return fraction * fraction * (3 - 2 * fraction);
};

export class TireBrakeSynthesizer {
  private readonly sampleRate: number;
  private readonly random: DeterministicRng;
  private readonly roadFilter: ButterworthLowPassFilter;
  private readonly slipNoiseFilter: BandPassResonator;
  private readonly brakeNoiseFilter: BandPassResonator;
  private readonly gravelFilter: BandPassResonator;
  private readonly squealWobbleFilter: OnePoleLowPassFilter;
  private readonly brakeGateFilter: OnePoleLowPassFilter;
  private readonly treadPitchLengths: Float64Array;
  private readonly brakeSquealBaseHertz: number;
  private previousControl: TireBrakeControl = SILENT_TIRE_BRAKE_CONTROL;
  private treadPhaseTurns = 0;
  private treadPitchIndex = 0;
  private squealPhase = 0;
  private brakeSquealPhase = 0;
  private gravelBurstLevel = 0;
  private brakeHeat = 0;

  constructor(seedText: string, sampleRate: number) {
    this.sampleRate = sampleRate;
    this.random = createMulberry32(hashStringFnv1a(seedText));
    this.roadFilter = new ButterworthLowPassFilter(1200, sampleRate);
    this.slipNoiseFilter = new BandPassResonator(SLIP_NOISE_CENTER_HERTZ, 1.1, sampleRate);
    this.brakeNoiseFilter = new BandPassResonator(BRAKE_NOISE_CENTER_HERTZ, 0.7, sampleRate);
    this.gravelFilter = new BandPassResonator(GRAVEL_BANDPASS_HERTZ, 0.6, sampleRate);
    this.squealWobbleFilter = new OnePoleLowPassFilter(0.8, sampleRate);
    this.brakeGateFilter = new OnePoleLowPassFilter(0.6, sampleRate);
    this.treadPitchLengths = new Float64Array(TREAD_PITCH_COUNT);
    for (let pitchIndex = 0; pitchIndex < TREAD_PITCH_COUNT; pitchIndex += 1) {
      this.treadPitchLengths[pitchIndex] = TREAD_PITCH_MINIMUM_METERS + TREAD_PITCH_SPAN_METERS * this.random.nextFloat();
    }
    this.brakeSquealBaseHertz = BRAKE_SQUEAL_MINIMUM_HERTZ + BRAKE_SQUEAL_SPAN_HERTZ * this.random.nextFloat();
  }

  render(control: TireBrakeControl, output: Float32Array): void {
    const target = sanitizeTireBrakeControl(control);
    const previous = this.previousControl;
    const frameCount = output.length;
    for (let frame = 0; frame < frameCount; frame += 1) {
      const blend = (frame + 1) / frameCount;
      const interpolated: TireBrakeControl = {
        speedMetersPerSecond: previous.speedMetersPerSecond + (target.speedMetersPerSecond - previous.speedMetersPerSecond) * blend,
        slipSeverity: previous.slipSeverity + (target.slipSeverity - previous.slipSeverity) * blend,
        brakePressure: previous.brakePressure + (target.brakePressure - previous.brakePressure) * blend,
        surface: target.surface,
        volume: previous.volume + (target.volume - previous.volume) * blend,
      };
      output[frame] = this.renderSample(interpolated);
    }
    this.previousControl = target;
  }

  private renderSample(control: TireBrakeControl): number {
    const speed = control.speedMetersPerSecond;
    if (control.volume <= 0 || (speed <= 0.02 && control.brakePressure <= 0 && control.slipSeverity <= 0)) {
      // Still advance the tread phase by the (zero) travel so a later restart stays in phase with distance.
      return 0;
    }
    const timeStepSeconds = 1 / this.sampleRate;
    const gains = SURFACE_GAINS[control.surface];
    const speedFraction = speed / REFERENCE_SPEED_METERS_PER_SECOND;
    let signal = 0;

    // Rolling road texture: shaped noise whose level climbs with the literature speed exponents.
    const roadCutoff = (ROAD_CUTOFF_BASE_HERTZ + ROAD_CUTOFF_PER_SPEED_HERTZ * speed) * gains.roadCutoffFactor;
    this.roadFilter.setCutoff(Math.min(roadCutoff, this.sampleRate * 0.45));
    const roadGain = gains.road * ROAD_MAXIMUM_GAIN * Math.pow(Math.max(0, speedFraction), ROAD_GAIN_EXPONENT);
    signal += roadGain * this.roadFilter.process(this.random.nextFloat() * 2 - 1);

    // Tread pitch impacts: one shaped burst per block passage, the pitch length cycling through the pattern.
    const pitchLength = this.treadPitchLengths[this.treadPitchIndex] ?? 0.027;
    this.treadPhaseTurns += (speed * timeStepSeconds) / pitchLength;
    if (this.treadPhaseTurns >= 1) {
      this.treadPhaseTurns -= Math.floor(this.treadPhaseTurns);
      this.treadPitchIndex = (this.treadPitchIndex + 1) % TREAD_PITCH_COUNT;
    }
    const impactPhase = this.treadPhaseTurns;
    const impact = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * impactPhase), 4);
    const treadGain = gains.tread * TREAD_MAXIMUM_GAIN * Math.pow(Math.max(0, speedFraction), TREAD_GAIN_EXPONENT);
    signal += treadGain * impact * (this.random.nextFloat() * 2 - 1);

    // Gravel crunch: random bursts per distance travelled, band-passed stone noise.
    if (gains.crunch > 0 && this.random.nextFloat() < (speed * timeStepSeconds) / GRAVEL_BURST_SPACING_METERS) {
      this.gravelBurstLevel = 1;
    }
    this.gravelBurstLevel *= Math.exp(-timeStepSeconds / GRAVEL_BURST_DECAY_SECONDS);
    signal += GRAVEL_CRUNCH_GAIN * gains.crunch * this.gravelBurstLevel * this.gravelFilter.process(this.random.nextFloat() * 2 - 1) * clamp01(speed / 20);

    // Slip squeal: a wobbling tone near 1 kHz plus its noise band, only while the patch actually slides.
    const slip = clamp01(control.slipSeverity);
    const speedGate = smoothstep(2, 6, speed);
    if (slip > 0 && speedGate > 0) {
      const wobble = this.squealWobbleFilter.process(this.random.nextFloat() * 2 - 1) * SLIP_SQUEAL_WOBBLE_HERTZ;
      const squealHertz = SLIP_SQUEAL_BASE_HERTZ + SLIP_SQUEAL_SEVERITY_SPAN_HERTZ * slip + wobble;
      this.squealPhase += (2 * Math.PI * squealHertz) / this.sampleRate;
      const tone = Math.sin(this.squealPhase) + 0.35 * Math.sin(2 * this.squealPhase + 0.7);
      signal += gains.squeal * SLIP_SQUEAL_GAIN * slip * slip * speedGate * tone;
      signal += gains.squeal * SLIP_NOISE_GAIN * slip * speedGate * this.slipNoiseFilter.process(this.random.nextFloat() * 2 - 1);
    }

    // Brakes: band noise under pressure, and the self-excited squeal mode gating in and out with heat.
    if (control.brakePressure > 0 && speed > 0.02) {
      this.brakeHeat = Math.min(1, this.brakeHeat + control.brakePressure * (speed / 30) * BRAKE_HEAT_RATE_PER_SECOND * timeStepSeconds);
      const brakeSpeedGate = smoothstep(0.5, 3, speed);
      signal += BRAKE_NOISE_GAIN * control.brakePressure * brakeSpeedGate * this.brakeNoiseFilter.process(this.random.nextFloat() * 2 - 1);
      const gateNoise = this.brakeGateFilter.process(this.random.nextFloat() * 2 - 1);
      const squealGate = smoothstep(0.1, 0.55, gateNoise) * (1 - 0.55 * this.brakeHeat) * brakeSpeedGate * (1 - smoothstep(28, 40, speed));
      if (squealGate > 0) {
        const squealHertz = this.brakeSquealBaseHertz * (1 - 0.05 * this.brakeHeat);
        this.brakeSquealPhase += (2 * Math.PI * squealHertz) / this.sampleRate;
        const tone = Math.sin(this.brakeSquealPhase) + 0.25 * Math.sin(2.7 * this.brakeSquealPhase);
        signal += BRAKE_SQUEAL_GAIN * control.brakePressure * squealGate * tone;
      }
    } else {
      this.brakeHeat *= Math.exp(-timeStepSeconds / BRAKE_COOLING_SECONDS);
    }

    return Math.tanh(signal * OUTPUT_GAIN) * control.volume;
  }
}
