import { FOUR_STROKE_CYCLE_DEGREES } from '../../model/powertrain/engine-layouts';
import { camLiftFractionAt, createHarmonicCamLobe } from './cam-lobe';

// How one cylinder's exhaust valve opens, as a table over the crank angle since that cylinder fired (0–720°).
// The lobe is the EJ25 exhaust cam of engine-sim's example engines (236°, 9.6 mm, gamma 2; MIT, Ange Yaghi), centred on the
// middle of the exhaust stroke (270° after the firing top dead centre), so it opens ~90° after firing: the blowdown.
export const PULSE_TABLE_STEPS_PER_DEGREE = 2;
const EXHAUST_LOBE_CENTER_DEGREES_AFTER_FIRING = 270;

const EXHAUST_LOBE = createHarmonicCamLobe({
  durationAtFiftyThousandthsCrankDegrees: 236,
  liftMillimeters: 9.6,
  gamma: 2,
});

export interface ExhaustPulseTable {
  /** Valve lift as a fraction of the peak, per table step. */
  readonly liftFraction: Float32Array;
  /** Share of the whole lobe's flow area already passed, 0–1: how much of the cylinder's pressure has drained. */
  readonly drainedFraction: Float32Array;
}

function buildExhaustPulseTable(): ExhaustPulseTable {
  const stepCount = FOUR_STROKE_CYCLE_DEGREES * PULSE_TABLE_STEPS_PER_DEGREE + 1;
  const liftFraction = new Float32Array(stepCount);
  const drainedFraction = new Float32Array(stepCount);
  let runningArea = 0;
  for (let step = 0; step < stepCount; step += 1) {
    const degreesAfterFiring = step / PULSE_TABLE_STEPS_PER_DEGREE;
    const lift = camLiftFractionAt(EXHAUST_LOBE, degreesAfterFiring - EXHAUST_LOBE_CENTER_DEGREES_AFTER_FIRING);
    liftFraction[step] = lift;
    runningArea += lift;
    drainedFraction[step] = runningArea;
  }
  for (let step = 0; step < stepCount; step += 1) {
    drainedFraction[step] = (drainedFraction[step] ?? 0) / runningArea;
  }
  return { liftFraction, drainedFraction };
}

export const EXHAUST_PULSE_TABLE: ExhaustPulseTable = buildExhaustPulseTable();
