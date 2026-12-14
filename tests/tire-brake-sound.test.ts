// Tire and brake voices (ADR-24): rolling/tread noise by speed, gravel crunch, slip squeal and brake
// noise/squeal — pure deterministic synthesis in Node, no samples and no Web Audio. Thresholds were
// calibrated from measured renders of this synthesizer (see the ADR), not tuned to pass blindly.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TireBrakeSynthesizer, type TireBrakeControl } from '../src/core/audio/tire-brake-synthesizer';

const SAMPLE_RATE = 48_000;

function toneAmplitude(samples: Float32Array, frequencyHertz: number): number {
  const omega = (2 * Math.PI * frequencyHertz) / SAMPLE_RATE;
  const coefficient = 2 * Math.cos(omega);
  let previous = 0;
  let beforePrevious = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (samples.length - 1));
    const current = (samples[index] ?? 0) * window + coefficient * previous - beforePrevious;
    beforePrevious = previous;
    previous = current;
  }
  return Math.sqrt(previous * previous + beforePrevious * beforePrevious - coefficient * previous * beforePrevious) / samples.length;
}

const rmsOf = (samples: Float32Array): number => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);

function renderSettled(control: TireBrakeControl, seconds = 2): Float32Array {
  const synthesizer = new TireBrakeSynthesizer('tire-test-seed', SAMPLE_RATE);
  const rendered = new Float32Array(Math.floor(seconds * SAMPLE_RATE));
  const block = new Float32Array(128);
  for (let start = 0; start < rendered.length; start += 128) {
    const piece = block.subarray(0, Math.min(128, rendered.length - start));
    synthesizer.render(control, piece);
    rendered.set(piece, start);
  }
  return rendered.subarray(SAMPLE_RATE / 2);
}

const control = (overrides: Partial<TireBrakeControl>): TireBrakeControl => ({
  speedMetersPerSecond: 0,
  slipSeverity: 0,
  brakePressure: 0,
  surface: 'asphalt',
  volume: 1,
  ...overrides,
});

describe('tire and brake synthesizer', () => {
  it('is exactly silent at a standstill with no brake or slip', () => {
    const rendered = renderSettled(control({}));
    assert.ok(rendered.every((value) => value === 0));
  });

  it('is exactly silent at zero volume however fast it goes', () => {
    const rendered = renderSettled(control({ speedMetersPerSecond: 30, slipSeverity: 1, brakePressure: 1, volume: 0 }));
    assert.ok(rendered.every((value) => value === 0));
  });

  it('renders the same buffer for the same control sequence', () => {
    const first = renderSettled(control({ speedMetersPerSecond: 18, slipSeverity: 0.4, brakePressure: 0.5, surface: 'gravel' }), 1);
    const second = renderSettled(control({ speedMetersPerSecond: 18, slipSeverity: 0.4, brakePressure: 0.5, surface: 'gravel' }), 1);
    assert.deepEqual(first, second);
  });

  it('rolling noise grows steeply with speed', () => {
    const slow = renderSettled(control({ speedMetersPerSecond: 8 }));
    const fast = renderSettled(control({ speedMetersPerSecond: 25 }));
    assert.ok(rmsOf(fast) > 4 * rmsOf(slow), `${rmsOf(slow).toFixed(4)} -> ${rmsOf(fast).toFixed(4)}`);
  });

  it('gravel crunches louder than asphalt at the same speed', () => {
    const asphalt = renderSettled(control({ speedMetersPerSecond: 12 }));
    const gravel = renderSettled(control({ speedMetersPerSecond: 12, surface: 'gravel' }));
    assert.ok(rmsOf(gravel) > 2 * rmsOf(asphalt), `${rmsOf(asphalt).toFixed(4)} -> ${rmsOf(gravel).toFixed(4)}`);
  });

  it('squeals near 1.5 kHz while sliding, far above the rolling floor', () => {
    const sliding = renderSettled(control({ speedMetersPerSecond: 15, slipSeverity: 1 }));
    const clean = renderSettled(control({ speedMetersPerSecond: 15 }));
    const squealFrequencies = Array.from({ length: 13 }, (_, index) => 1100 + index * 50);
    const squealPeak = Math.max(...squealFrequencies.map((frequency) => toneAmplitude(sliding, frequency)));
    assert.ok(squealPeak > 20 * toneAmplitude(sliding, 300), `squeal ${squealPeak.toFixed(4)} vs 300 Hz ${toneAmplitude(sliding, 300).toFixed(4)}`);
    assert.ok(rmsOf(sliding) > 3 * rmsOf(clean), `${rmsOf(clean).toFixed(4)} -> ${rmsOf(sliding).toFixed(4)}`);
  });

  it('braking raises the high-frequency band far above rolling alone', () => {
    const bandOf = (samples: Float32Array): number => [2000, 2600, 3200, 4000, 5000].reduce((sum, frequency) => sum + toneAmplitude(samples, frequency), 0);
    const braking = renderSettled(control({ speedMetersPerSecond: 12, brakePressure: 1 }));
    const rolling = renderSettled(control({ speedMetersPerSecond: 12 }));
    assert.ok(bandOf(braking) > 5 * bandOf(rolling), `${bandOf(rolling).toFixed(4)} -> ${bandOf(braking).toFixed(4)}`);
  });

  it('stays finite and bounded over a combined speed/slip/brake sweep', () => {
    const synthesizer = new TireBrakeSynthesizer('tire-sweep-seed', SAMPLE_RATE);
    const rendered = new Float32Array(SAMPLE_RATE * 3);
    const block = new Float32Array(128);
    for (let start = 0; start < rendered.length; start += 128) {
      const seconds = start / SAMPLE_RATE;
      synthesizer.render(
        control({
          speedMetersPerSecond: 35 * (seconds / 3),
          slipSeverity: Math.max(0, Math.sin(seconds * 2)),
          brakePressure: seconds % 1 > 0.6 ? 1 : 0,
          surface: seconds > 2 ? 'gravel' : 'asphalt',
        }),
        block,
      );
      rendered.set(block, start);
    }
    assert.ok(rendered.every((value) => Number.isFinite(value) && Math.abs(value) <= 1));
  });

  it('sanitizes hostile control values instead of trusting them', () => {
    const rendered = renderSettled({ speedMetersPerSecond: Number.NaN, slipSeverity: Number.POSITIVE_INFINITY, brakePressure: -3, surface: 'lava' as never, volume: 4 });
    assert.ok(rendered.every((value) => Number.isFinite(value) && Math.abs(value) <= 1));
  });
});
