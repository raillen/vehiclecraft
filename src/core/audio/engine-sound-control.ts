// What the synthesizer is told each block, and the pure controller that turns what the physics reports into it.

export interface EngineSoundControl {
  readonly revolutionsPerMinute: number;
  /** 0 (foot off) to 1 (floored): how much energy each ignition carries. */
  readonly throttle: number;
  /** While true the exhaust fades out and, when it ends, back in: a gear change or the rev limiter. */
  readonly isIgnitionCut: boolean;
  /** 0–1, already zero when the sound is switched off. */
  readonly volume: number;
}

export interface EngineSoundReading {
  readonly revolutionsPerMinute: number;
  readonly isThrottlePressed: boolean;
  readonly gearIndex: number;
  readonly isEnabled: boolean;
  readonly volume: number;
}

export const SILENT_ENGINE_SOUND_CONTROL: EngineSoundControl = {
  revolutionsPerMinute: 0,
  throttle: 0,
  isIgnitionCut: false,
  volume: 0,
};

const THROTTLE_RISE_PER_SECOND = 4;
const THROTTLE_FALL_PER_SECOND = 6;
const GEAR_CHANGE_CUT_SECONDS = 0.12;
const LIMITER_TRIGGER_FRACTION_OF_REDLINE = 0.995;
const LIMITER_PERIOD_SECONDS = 0.16;
const LIMITER_CUT_SECONDS = 0.08;

const clampFraction = (value: number): number => Math.min(1, Math.max(0, value));
const finiteOrZero = (value: number): number => (Number.isFinite(value) ? value : 0);

/** The control crosses a thread boundary (the audio worklet), so it is checked once on arrival instead of trusted. */
export function sanitizeEngineSoundControl(control: EngineSoundControl): EngineSoundControl {
  return {
    revolutionsPerMinute: Math.max(0, finiteOrZero(control.revolutionsPerMinute)),
    throttle: clampFraction(finiteOrZero(control.throttle)),
    isIgnitionCut: control.isIgnitionCut === true,
    volume: clampFraction(finiteOrZero(control.volume)),
  };
}

export class EngineSoundController {
  private readonly redlineRevolutionsPerMinute: number;
  private throttle = 0;
  private previousGearIndex: number | null = null;
  private gearChangeCutRemainingSeconds = 0;
  private limiterClockSeconds = 0;

  constructor(redlineRevolutionsPerMinute: number) {
    this.redlineRevolutionsPerMinute = redlineRevolutionsPerMinute;
  }

  update(reading: EngineSoundReading, deltaSeconds: number): EngineSoundControl {
    this.throttle = this.followThrottle(reading.isThrottlePressed, deltaSeconds);
    this.gearChangeCutRemainingSeconds = this.trackGearChange(reading.gearIndex, deltaSeconds);
    const isLimiterCut = this.isLimiterCutting(reading, deltaSeconds);
    return {
      revolutionsPerMinute: reading.revolutionsPerMinute,
      throttle: this.throttle,
      isIgnitionCut: this.gearChangeCutRemainingSeconds > 0 || isLimiterCut,
      volume: reading.isEnabled ? clampFraction(reading.volume) : 0,
    };
  }

  private followThrottle(isPressed: boolean, deltaSeconds: number): number {
    const target = isPressed ? 1 : 0;
    const maximumStep = (isPressed ? THROTTLE_RISE_PER_SECOND : THROTTLE_FALL_PER_SECOND) * deltaSeconds;
    return this.throttle + Math.max(-maximumStep, Math.min(maximumStep, target - this.throttle));
  }

  private trackGearChange(gearIndex: number, deltaSeconds: number): number {
    const hasChanged = this.previousGearIndex !== null && gearIndex !== this.previousGearIndex;
    this.previousGearIndex = gearIndex;
    if (hasChanged) return GEAR_CHANGE_CUT_SECONDS;
    return Math.max(0, this.gearChangeCutRemainingSeconds - deltaSeconds);
  }

  private isLimiterCutting(reading: EngineSoundReading, deltaSeconds: number): boolean {
    const isAtLimit =
      reading.isThrottlePressed &&
      reading.revolutionsPerMinute >= LIMITER_TRIGGER_FRACTION_OF_REDLINE * this.redlineRevolutionsPerMinute;
    if (!isAtLimit) {
      this.limiterClockSeconds = 0;
      return false;
    }
    this.limiterClockSeconds += deltaSeconds;
    return this.limiterClockSeconds % LIMITER_PERIOD_SECONDS < LIMITER_CUT_SECONDS;
  }
}
