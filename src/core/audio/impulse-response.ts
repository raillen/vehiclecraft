// The exhaust pipe's impulse response, generated from its geometry instead of engine-sim's recorded WAVs
// (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md; ADR-22 addendum 13/12/2026). A pipe closed at the engine and
// open at the tip answers a blowdown pulse with a direct arrival after L/c, then quarter-wave mode ringing
// f(n) = (2n−1)·c/4L decaying with a quality factor set by how open the exhaust is. Higher modes decay
// faster (tau ~ Q/f), which is the per-reflection low-pass of a real pipe, approximated in the time domain.
const SPEED_OF_SOUND_METERS_PER_SECOND = 343;
const MODE_COUNT = 8;
const DIRECT_PULSE_SIGMA_SECONDS = 0.00025;
const DIRECT_PULSE_GAIN = 2.2;
const MODE_GAIN_BASE = 0.22;
const QUALITY_FACTOR_MUFFLED = 2.5;
const QUALITY_FACTOR_OPEN_SPAN = 4;
const IR_DURATION_SECONDS = 0.09;
const MAXIMUM_IR_SAMPLES = 8192;
const PEAK_NORMALIZATION_TARGET = 0.92;

function clampFraction(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Modal impulse response of one exhaust pipe (`pipeLengthMeters`, `opennessFraction` 0–1), peaks near 0.92. */
export function generateExhaustImpulseResponse(pipeLengthMeters: number, opennessFraction: number, sampleRate: number): Float32Array {
  const openness = clampFraction(opennessFraction);
  const sampleCount = Math.min(MAXIMUM_IR_SAMPLES, Math.max(256, Math.round(IR_DURATION_SECONDS * sampleRate)));
  const response = new Float32Array(sampleCount);
  const directArrivalSeconds = pipeLengthMeters / SPEED_OF_SOUND_METERS_PER_SECOND;
  const qualityFactor = QUALITY_FACTOR_MUFFLED + QUALITY_FACTOR_OPEN_SPAN * openness;
  const modeGainScale = MODE_GAIN_BASE * (0.55 + 0.45 * openness);
  let peak = 0;
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    const timeSeconds = sampleIndex / sampleRate - directArrivalSeconds;
    if (timeSeconds < 0) continue;
    let value = DIRECT_PULSE_GAIN * Math.exp(-(timeSeconds * timeSeconds) / (2 * DIRECT_PULSE_SIGMA_SECONDS * DIRECT_PULSE_SIGMA_SECONDS));
    for (let modeNumber = 1; modeNumber <= MODE_COUNT; modeNumber += 1) {
      const oddHarmonic = 2 * modeNumber - 1;
      const frequencyHertz = (oddHarmonic * SPEED_OF_SOUND_METERS_PER_SECOND) / (4 * pipeLengthMeters);
      if (frequencyHertz > sampleRate / 2) continue;
      const decaySeconds = qualityFactor / (Math.PI * frequencyHertz);
      const modeGain = modeGainScale / Math.sqrt(oddHarmonic);
      value += modeGain * Math.exp(-timeSeconds / decaySeconds) * Math.sin(2 * Math.PI * frequencyHertz * timeSeconds);
    }
    response[sampleIndex] = value;
    peak = Math.max(peak, Math.abs(value));
  }
  if (peak > 0) {
    const normalization = PEAK_NORMALIZATION_TARGET / peak;
    response.forEach((value, index) => {
      response[index] = value * normalization;
    });
  }
  return response;
}
