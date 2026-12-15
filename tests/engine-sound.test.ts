// Engine sound (ADR-22): the filters ported from engine-sim, the cam lobe, the profile each car derives, the pure synthesizer and
// the controller that feeds it. Everything runs in Node: the core has no DOM and no Web Audio.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { camLiftFractionAt, createHarmonicCamLobe } from '../src/core/audio/cam-lobe';
import {
  EngineSoundController,
  sanitizeEngineSoundControl,
  type EngineSoundControl,
  type EngineSoundReading,
} from '../src/core/audio/engine-sound-control';
import { primaryDelaySecondsForRank } from '../src/core/audio/combustion-engine-synthesizer';
import { generateExhaustImpulseResponse } from '../src/core/audio/impulse-response';
import { PartitionedConvolver } from '../src/core/audio/partitioned-convolution';
import { AUDIO_BLOCK_FRAME_COUNT, createEngineSoundSource, renderEngineSound } from '../src/core/audio/render-engine-sound';
import { spatialMixFor } from '../src/core/audio/spatial-mix';
import { BandPassResonator, ButterworthLowPassFilter, OnePoleLowPassFilter } from '../src/core/audio/filters';
import { deriveCarPhysicsSummary } from '../src/model/families/ground/car/physics-summary';
import { ENGINE_LAYOUT_IDS, ignitionFrequencyHertz, type EngineLayoutId } from '../src/model/powertrain/engine-layouts';
import { deriveEngineSoundProfile, type EngineSoundProfile } from '../src/model/powertrain/engine-sound-profile';
import { PRESETS, presetRecipe, recipeWith } from './helpers';

const SAMPLE_RATE = 48_000;

function profileFor(parameters: Record<string, string | number | boolean>): EngineSoundProfile {
  const recipe = recipeWith(parameters);
  const profile = deriveEngineSoundProfile(recipe.parameters, deriveCarPhysicsSummary(recipe.parameters) ?? undefined);
  assert.ok(profile);
  return profile;
}

const steady = (revolutionsPerMinute: number, throttle = 0.6, volume = 1): EngineSoundControl => ({
  revolutionsPerMinute,
  throttle,
  isIgnitionCut: false,
  volume,
});

/** Amplitude of one frequency in the buffer (Goertzel under a Hann window), so a tone is read off the signal and not assumed. */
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

const peakOf = (samples: Float32Array): number => samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
const maximumStepOf = (samples: Float32Array): number => {
  let maximum = 0;
  for (let index = 1; index < samples.length; index += 1) maximum = Math.max(maximum, Math.abs((samples[index] ?? 0) - (samples[index - 1] ?? 0)));
  return maximum;
};
const settledPart = (samples: Float32Array, skipSeconds: number): Float32Array => samples.subarray(Math.floor(skipSeconds * SAMPLE_RATE));

function filterAmplitudeAt(process: (input: number) => number, frequencyHertz: number): number {
  let peak = 0;
  const total = SAMPLE_RATE;
  for (let index = 0; index < total; index += 1) {
    const output = process(Math.sin((2 * Math.PI * frequencyHertz * index) / SAMPLE_RATE));
    if (index > total / 2) peak = Math.max(peak, Math.abs(output));
  }
  return peak;
}

describe('filters ported from engine-sim', () => {
  it('Butterworth: unit gain at DC, −3 dB at the cutoff, and a steep fall (≈ −48 dB) two octaves above', () => {
    const makeFilter = () => new ButterworthLowPassFilter(2000, SAMPLE_RATE);
    const dcFilter = makeFilter();
    let settled = 0;
    for (let index = 0; index < 4000; index += 1) settled = dcFilter.process(1);
    assert.ok(Math.abs(settled - 1) < 1e-9, `DC gain ${settled}`);
    const atCutoff = makeFilter();
    assert.ok(Math.abs(filterAmplitudeAt((input) => atCutoff.process(input), 2000) - Math.SQRT1_2) < 0.02);
    const twoOctavesUp = makeFilter();
    assert.ok(filterAmplitudeAt((input) => twoOctavesUp.process(input), 8000) < 0.01);
  });

  it('Butterworth: a cutoff moved between blocks stays finite and settles on the new corner', () => {
    const filter = new ButterworthLowPassFilter(500, SAMPLE_RATE);
    for (let index = 0; index < 2000; index += 1) filter.process(Math.sin(index));
    filter.setCutoff(6000);
    const amplitude = filterAmplitudeAt((input) => filter.process(input), 6000);
    assert.ok(Number.isFinite(amplitude) && Math.abs(amplitude - Math.SQRT1_2) < 0.03, `${amplitude}`);
  });

  it('one-pole low-pass: unit gain at DC and half power near its cutoff', () => {
    const dc = new OnePoleLowPassFilter(100, SAMPLE_RATE);
    let settled = 0;
    for (let index = 0; index < 20_000; index += 1) settled = dc.process(1);
    assert.ok(Math.abs(settled - 1) < 1e-6);
    const atCutoff = new OnePoleLowPassFilter(1000, SAMPLE_RATE);
    assert.ok(Math.abs(filterAmplitudeAt((input) => atCutoff.process(input), 1000) - Math.SQRT1_2) < 0.05);
  });

  it('band-pass resonator: unit gain at its centre, almost none at DC and far above', () => {
    const centered = new BandPassResonator(300, 8, SAMPLE_RATE);
    assert.ok(Math.abs(filterAmplitudeAt((input) => centered.process(input), 300) - 1) < 0.02);
    const low = new BandPassResonator(300, 8, SAMPLE_RATE);
    assert.ok(filterAmplitudeAt((input) => low.process(input), 20) < 0.1);
    const high = new BandPassResonator(300, 8, SAMPLE_RATE);
    assert.ok(filterAmplitudeAt((input) => high.process(input), 6000) < 0.1);
  });
});

describe('harmonic cam lobe', () => {
  const exhaustLobe = createHarmonicCamLobe({ durationAtFiftyThousandthsCrankDegrees: 236, liftMillimeters: 9.6, gamma: 2 });

  it('matches the EJ25 exhaust cam of engine-sim: peak at the centre, about 179° of crank on each side, nothing beyond', () => {
    assert.equal(camLiftFractionAt(exhaustLobe, 0), 1);
    assert.ok(Math.abs(exhaustLobe.halfExtentCrankDegrees - 179) < 1, `${exhaustLobe.halfExtentCrankDegrees}`);
    assert.equal(camLiftFractionAt(exhaustLobe, exhaustLobe.halfExtentCrankDegrees + 0.01), 0);
    assert.equal(camLiftFractionAt(exhaustLobe, -exhaustLobe.halfExtentCrankDegrees - 0.01), 0);
    assert.ok(camLiftFractionAt(exhaustLobe, exhaustLobe.halfExtentCrankDegrees - 0.5) < 0.001);
  });

  it('is symmetric and falls monotonically from the centre', () => {
    let previous = 1;
    for (let offset = 5; offset < 179; offset += 5) {
      assert.equal(camLiftFractionAt(exhaustLobe, offset), camLiftFractionAt(exhaustLobe, -offset));
      const lift = camLiftFractionAt(exhaustLobe, offset);
      assert.ok(lift < previous, `${offset}°`);
      previous = lift;
    }
  });

  it('reaches 0.050 in at the stated duration when gamma is 1, the case where the upstream formula is exact', () => {
    const lift = 9.6;
    const lobe = createHarmonicCamLobe({ durationAtFiftyThousandthsCrankDegrees: 236, liftMillimeters: lift, gamma: 1 });
    const liftMillimetersAtFlank = camLiftFractionAt(lobe, 236 / 2) * lift;
    assert.ok(Math.abs(liftMillimetersAtFlank - 1.27) < 0.005, `${liftMillimetersAtFlank} mm`);
  });

  it('refuses a lobe that cannot exist, with a message that says what to change', () => {
    assert.throws(() => createHarmonicCamLobe({ durationAtFiftyThousandthsCrankDegrees: 236, liftMillimeters: 0.5, gamma: 2 }), /levantamento/);
    assert.throws(() => createHarmonicCamLobe({ durationAtFiftyThousandthsCrankDegrees: 0, liftMillimeters: 9.6, gamma: 2 }), /duração/);
  });
});

describe('the engine sound profile of each car', () => {
  it('is null when the asset has no physics summary, because there are no revolutions to follow', () => {
    assert.equal(deriveEngineSoundProfile(recipeWith({}).parameters, undefined), null);
  });

  it('gives every car preset a profile whose layout is the one in its recipe and whose revolutions are those of its engine', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const physics = deriveCarPhysicsSummary(parameters);
      assert.ok(physics, preset.id);
      const profile = deriveEngineSoundProfile(parameters, physics);
      assert.ok(profile, preset.id);
      assert.equal(profile.layout.id, parameters['powertrain.engineLayout'], preset.id);
      assert.equal(profile.idleRevolutionsPerMinute, physics.engine.idleRevolutionsPerMinute, preset.id);
      assert.equal(profile.redlineRevolutionsPerMinute, physics.engine.redlineRevolutionsPerMinute, preset.id);
      assert.equal(profile.kind, parameters['powertrain.type'] === 'electric' ? 'electric' : 'combustion', preset.id);
      assert.ok(profile.exhaust.opennessFraction >= 0 && profile.exhaust.opennessFraction <= 1, preset.id);
      assert.ok(profile.bodyFraction > 0 && profile.bodyFraction <= 1, preset.id);
    }
  });

  it('crosses to the audio worklet intact: every preset profile survives structuredClone, the algorithm postMessage uses', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const profile = deriveEngineSoundProfile(parameters, deriveCarPhysicsSummary(parameters) ?? undefined);
      assert.deepEqual(structuredClone(profile), profile, preset.id);
    }
  });

  it('gives the Fusca the boxer-four and the Skyline the inline-six, with different noise seeds', () => {
    const profiles = new Map(
      PRESETS.map((preset) => {
        const parameters = presetRecipe(preset).parameters;
        return [preset.id, deriveEngineSoundProfile(parameters, deriveCarPhysicsSummary(parameters) ?? undefined)] as const;
      }),
    );
    assert.equal(profiles.get('car.fusca')?.layout.id, 'boxer-4');
    assert.equal(profiles.get('car.skyline-r34')?.layout.id, 'i6');
    assert.equal(profiles.get('car.eletrico-urbano')?.kind, 'electric');
    assert.notEqual(profiles.get('car.fusca')?.noiseSeedText, profiles.get('car.evo-sedan')?.noiseSeedText);
  });

  it('uses two pipes only where the layout has two banks and the exhaust splits them', () => {
    assert.equal(profileFor({ 'powertrain.engineLayout': 'v8-cross-plane', 'powertrain.exhaustLayout': 'dual-side' }).exhaust.channelCount, 2);
    assert.equal(profileFor({ 'powertrain.engineLayout': 'v8-cross-plane', 'powertrain.exhaustLayout': 'single' }).exhaust.channelCount, 1);
    assert.equal(profileFor({ 'powertrain.engineLayout': 'i6', 'powertrain.exhaustLayout': 'dual-side' }).exhaust.channelCount, 1);
  });

  it('opens up with a bigger tip, and a larger-torque engine has more body', () => {
    const small = profileFor({ 'powertrain.exhaustTipDiameterMm': 40 });
    const large = profileFor({ 'powertrain.exhaustTipDiameterMm': 110 });
    assert.ok(large.exhaust.opennessFraction > small.exhaust.opennessFraction);
    assert.ok(profileFor({ 'powertrain.outputClass': 'high-performance' }).bodyFraction > profileFor({ 'powertrain.outputClass': 'economy' }).bodyFraction);
  });
});

describe('the combustion synthesizer', () => {
  const TONE_LAYOUTS: readonly EngineLayoutId[] = ['i4', 'i6', 'boxer-4', 'v8-cross-plane', 'v8-flat-plane', 'v12', 'rotary-2'];

  for (const layoutId of TONE_LAYOUTS) {
    for (const revolutionsPerMinute of [1500, 4000]) {
      it(`${layoutId} @ ${revolutionsPerMinute} rpm sounds its ignition frequency, well above the frequencies between the harmonics`, () => {
        const profile = profileFor({ 'powertrain.engineLayout': layoutId });
        const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(revolutionsPerMinute));
        const window = settledPart(rendered, 0.5);
        const ignition = ignitionFrequencyHertz(profile.layout, revolutionsPerMinute);
        const halfCycle = revolutionsPerMinute / 120 / 2;
        const atIgnition = toneAmplitude(window, ignition);
        const between = Math.max(toneAmplitude(window, ignition + halfCycle), toneAmplitude(window, ignition - halfCycle));
        assert.ok(atIgnition > 5 * between, `${layoutId}: ${ignition.toFixed(1)} Hz is only ${(atIgnition / between).toFixed(1)}× above the gap`);
      });
    }
  }

  it('moves the fundamental with the rpm: the ignition tone of 3000 rpm is twice that of 1500 rpm', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i4' });
    const at = (revolutionsPerMinute: number) => settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(revolutionsPerMinute)), 0.5);
    // Thermodynamic blowdown pulses are sharp, so harmonics are strong (that is the timbre); what must track the
    // rpm is the fundamental itself: it stays the strongest single tone and its subharmonic slot stays empty.
    assert.ok(toneAmplitude(at(1500), 50) > toneAmplitude(at(1500), 100), '50 Hz is the strongest tone at 1500 rpm');
    assert.ok(toneAmplitude(at(3000), 100) > toneAmplitude(at(3000), 200), '100 Hz is the strongest tone at 3000 rpm');
    assert.ok(toneAmplitude(at(1500), 50) > 5 * toneAmplitude(at(3000), 50), '50 Hz leaves at 3000 rpm');
  });

  it('renders the same buffer for the same input, and a different one for another engine', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'v8-cross-plane' });
    const render = (target: EngineSoundProfile) => renderEngineSound(target, SAMPLE_RATE, 20_000, () => steady(3200));
    assert.deepEqual(render(profile), render(profile));
    assert.notDeepEqual(render(profile), render(profileFor({ 'powertrain.engineLayout': 'v12' })));
    assert.notDeepEqual(render(profile), render({ ...profile, noiseSeedText: `${profile.noiseSeedText}!` }));
  });

  it('renders block by block exactly as it renders in one go: the worklet and the offline render are the same signal', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i6' });
    const frames = AUDIO_BLOCK_FRAME_COUNT * 40;
    assert.equal(renderEngineSound(profile, SAMPLE_RATE, frames, () => steady(2500)).length, frames);
    const remainder = renderEngineSound(profile, SAMPLE_RATE, frames + 37, () => steady(2500));
    assert.equal(remainder.length, frames + 37);
    assert.deepEqual(remainder.subarray(0, frames), renderEngineSound(profile, SAMPLE_RATE, frames, () => steady(2500)));
  });

  it('never leaves [-1, 1] and never produces NaN or infinity, over a full sweep with throttle jumps and ignition cuts', () => {
    for (const layoutId of ENGINE_LAYOUT_IDS) {
      const profile = profileFor({ 'powertrain.engineLayout': layoutId });
      const seconds = 4;
      const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * seconds, (time) => ({
        revolutionsPerMinute: profile.idleRevolutionsPerMinute + (time / seconds) * (profile.redlineRevolutionsPerMinute * 1.05 - profile.idleRevolutionsPerMinute),
        throttle: Math.floor(time * 4) % 2 === 0 ? 1 : 0,
        isIgnitionCut: Math.floor(time * 8) % 5 === 0,
        volume: 1,
      }));
      assert.ok(rendered.every((value) => Number.isFinite(value)), layoutId);
      assert.ok(peakOf(rendered) <= 1, `${layoutId}: peak ${peakOf(rendered)}`);
      assert.ok(peakOf(rendered) > 0.05, `${layoutId} is nearly silent`);
    }
  });

  it('survives hostile control values from the worklet message port', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i4' });
    const hostile = [Number.NaN, Number.POSITIVE_INFINITY, -5000, 1e12];
    for (const value of hostile) {
      const rendered = renderEngineSound(profile, SAMPLE_RATE, 4000, () => ({ revolutionsPerMinute: value, throttle: value, isIgnitionCut: false, volume: value }));
      assert.ok(rendered.every((sample) => Number.isFinite(sample) && Math.abs(sample) <= 1), String(value));
    }
    assert.deepEqual(sanitizeEngineSoundControl({ revolutionsPerMinute: Number.NaN, throttle: 7, isIgnitionCut: false, volume: -1 }), {
      revolutionsPerMinute: 0,
      throttle: 1,
      isIgnitionCut: false,
      isCranking: false,
      volume: 0,
    });
  });

  it('is exactly silent when the volume is zero, and scales linearly with the volume otherwise', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'v10' });
    const silent = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE, () => steady(3000, 0.6, 0));
    assert.ok(silent.every((value) => value === 0));
    const full = settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE, () => steady(3000, 0.6, 1)), 0.2);
    const half = settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE, () => steady(3000, 0.6, 0.5)), 0.2);
    assert.ok(peakOf(full) > 0.1);
    for (let index = 0; index < full.length; index += 997) assert.ok(Math.abs((half[index] ?? 0) - 0.5 * (full[index] ?? 0)) < 1e-6, `sample ${index}`);
  });

  it('fades in from silence, so a sound switched on never starts with a click', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i4' });
    const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE / 2, () => steady(3000));
    assert.ok(Math.abs(rendered[0] ?? 1) < 0.02);
  });

  it('is quieter at idle with the pedal up than at full throttle near the redline', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i4' });
    const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
    const idle = settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(profile.idleRevolutionsPerMinute, 0)), 1);
    const loud = settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(profile.redlineRevolutionsPerMinute * 0.9, 1)), 1);
    assert.ok(rms(loud) > 2 * rms(idle), `${rms(idle).toFixed(3)} → ${rms(loud).toFixed(3)}`);
  });

  it('cuts the ignition without a click: a gear-change cut steps no harder than the steady signal does', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'v8-cross-plane' });
    const seconds = 3;
    const cutStart = 1.5;
    const cutSeconds = 0.12;
    const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * seconds, (time) => ({
      ...steady(4000, 1),
      isIgnitionCut: time >= cutStart && time < cutStart + cutSeconds,
    }));
    const beforeCut = rendered.subarray(Math.floor(1 * SAMPLE_RATE), Math.floor(cutStart * SAMPLE_RATE));
    const aroundCut = rendered.subarray(Math.floor(cutStart * SAMPLE_RATE), Math.floor((cutStart + cutSeconds + 0.25) * SAMPLE_RATE));
    assert.ok(maximumStepOf(aroundCut) <= 1.5 * maximumStepOf(beforeCut), `${maximumStepOf(aroundCut).toFixed(4)} vs ${maximumStepOf(beforeCut).toFixed(4)}`);
    const insideCut = rendered.subarray(Math.floor((cutStart + 0.08) * SAMPLE_RATE), Math.floor((cutStart + cutSeconds) * SAMPLE_RATE));
    assert.ok(peakOf(insideCut) < 0.5 * peakOf(beforeCut), 'the cut leaves the exhaust quiet, not still firing');
  });

  it('pops through the exhaust when a long ignition cut ends with fuel pooled', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'v8-cross-plane', 'powertrain.exhaustLayout': 'dual-side' });
    const cutStart = 1;
    const cutSeconds = 0.5;
    const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 3, (time) => ({
      revolutionsPerMinute: 4000,
      throttle: 1,
      isIgnitionCut: time >= cutStart && time < cutStart + cutSeconds,
      volume: 1,
    }));
    const insideCut = rendered.subarray(Math.floor((cutStart + cutSeconds - 0.06) * SAMPLE_RATE), Math.floor((cutStart + cutSeconds) * SAMPLE_RATE));
    const afterCut = rendered.subarray(Math.floor((cutStart + cutSeconds) * SAMPLE_RATE), Math.floor((cutStart + cutSeconds + 0.15) * SAMPLE_RATE));
    assert.ok(peakOf(afterCut) > 3 * peakOf(insideCut), `${peakOf(afterCut).toFixed(3)} vs ${peakOf(insideCut).toFixed(3)}`);
  });

  it('sounds the starter while cranking, finite and audible', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'i4' });
    const rendered = renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE, () => ({
      revolutionsPerMinute: 300,
      throttle: 0,
      isIgnitionCut: false,
      isCranking: true,
      volume: 1,
    }));
    assert.ok(rendered.every((value) => Number.isFinite(value) && Math.abs(value) <= 1));
    const settled = settledPart(rendered, 0.3);
    const rms = Math.sqrt(settled.reduce((sum, value) => sum + value * value, 0) / settled.length);
    assert.ok(rms > 0.005, `cranking RMS ${rms.toFixed(4)}`);
  });
});

describe('the profile across the worklet boundary', () => {
  it('survives the structured clone to the worklet and still sounds (the thermo spec carries no functions)', () => {
    const profile = profileFor({ 'powertrain.engineLayout': 'v8-cross-plane', 'powertrain.exhaustLayout': 'dual-side' });
    const cloned = structuredClone(profile);
    const source = createEngineSoundSource(cloned, SAMPLE_RATE);
    const rendered = new Float32Array(SAMPLE_RATE / 2);
    source.render(steady(3000, 0.7), rendered);
    assert.ok(rendered.every((value) => Number.isFinite(value)));
    const settled = rendered.subarray(SAMPLE_RATE / 4);
    const rms = Math.sqrt(settled.reduce((sum, value) => sum + value * value, 0) / settled.length);
    assert.ok(rms > 0.01, `RMS pós-clone ${rms.toFixed(4)}`);
  });
});

describe('exhaust spatialisation math', () => {
  const listener = { x: 0, y: 0, z: 0 };
  const right = { x: 1, y: 0, z: 0 };

  it('pans toward the side the exhaust is on and quiets with distance', () => {
    assert.ok(spatialMixFor({ x: 10, y: 0, z: 0 }, listener, right).pan > 0.5);
    assert.ok(spatialMixFor({ x: -10, y: 0, z: 0 }, listener, right).pan < -0.5);
    assert.ok(spatialMixFor({ x: 100, y: 0, z: 0 }, listener, right).gain <= 0.31);
    assert.deepEqual(spatialMixFor(null, listener, right), { pan: 0, gain: 1 });
    assert.deepEqual(spatialMixFor(listener, listener, right), { pan: 0, gain: 1 });
  });
});

describe('exhaust convolution and pipe delays (engine-sim chain completed)', () => {
  it('the partitioned convolver matches the direct convolution it replaces, sample for sample', () => {
    const rng = createMulberry32ForTest(42);
    const impulse = Array.from({ length: 1000 }, () => rng() * 2 - 1);
    const signal = Array.from({ length: AUDIO_BLOCK_FRAME_COUNT * 24 }, () => rng() * 2 - 1);
    const naive = signal.map((_, sampleIndex) => {
      let sum = 0;
      for (let tap = 0; tap < impulse.length && tap <= sampleIndex; tap += 1) sum += (impulse[tap] ?? 0) * (signal[sampleIndex - tap] ?? 0);
      return sum;
    });
    const convolver = new PartitionedConvolver(impulse);
    const partitioned: number[] = [];
    for (let blockStart = 0; blockStart < signal.length; blockStart += AUDIO_BLOCK_FRAME_COUNT) {
      partitioned.push(...convolver.processBlock(signal.slice(blockStart, blockStart + AUDIO_BLOCK_FRAME_COUNT)));
    }
    let maximumError = 0;
    naive.forEach((value, index) => {
      maximumError = Math.max(maximumError, Math.abs((partitioned[index] ?? 0) - value));
    });
    assert.ok(maximumError < 1e-4, `erro máximo ${maximumError}`);
  });

  it('the generated pipe response arrives after L/c, peaks under 1, and decays', () => {
    const response = generateExhaustImpulseResponse(1.9, 0.4, SAMPLE_RATE);
    assert.ok(peakOf(response) <= 1, `pico ${peakOf(response)}`);
    const firstAudible = response.findIndex((value) => Math.abs(value) > 0.01);
    const directArrival = (1.9 / 343) * SAMPLE_RATE;
    assert.ok(firstAudible > directArrival * 0.7 && firstAudible < directArrival * 1.6, `chegada em ${firstAudible} amostras (esperado ~${directArrival.toFixed(0)})`);
    const energyOf = (samples: Float32Array) => samples.reduce((sum, value) => sum + value * value, 0);
    const half = Math.floor(response.length / 2);
    assert.ok(energyOf(response.subarray(half)) < energyOf(response.subarray(0, half)), 'a resposta decai');
  });

  it('a longer pipe answers later, and a farther cylinder blows down later', () => {
    const shortPipe = generateExhaustImpulseResponse(1.2, 0.4, SAMPLE_RATE);
    const longPipe = generateExhaustImpulseResponse(2.4, 0.4, SAMPLE_RATE);
    assert.ok(longPipe.findIndex((v) => Math.abs(v) > 0.01) > shortPipe.findIndex((v) => Math.abs(v) > 0.01));
    assert.ok(primaryDelaySecondsForRank(0) > 0 && primaryDelaySecondsForRank(3) > primaryDelaySecondsForRank(0));
  });

  it('keeps idle audible on the big engines instead of the old whisper (ADR-22 measured V8 0.016, V12 0.005)', () => {
    const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
    for (const layoutId of ['v8-cross-plane', 'v12'] as const) {
      const profile = profileFor({ 'powertrain.engineLayout': layoutId, 'powertrain.exhaustLayout': 'dual-side' });
      const idle = settledPart(renderEngineSound(profile, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(profile.idleRevolutionsPerMinute, 0, 0.9)), 1);
      assert.ok(rms(idle) >= 0.05, `${layoutId} idle RMS ${rms(idle).toFixed(3)}`);
    }
  });
});

/** Small deterministic generator for test signals (the synthesizer itself uses core/random). */
function createMulberry32ForTest(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('the electric motor', () => {
  const electric = profileFor({ 'powertrain.type': 'electric' });

  it('hums at twelve times the shaft frequency and rises with the rpm', () => {
    assert.equal(electric.kind, 'electric');
    for (const revolutionsPerMinute of [2000, 5000]) {
      const window = settledPart(renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE * 2, () => steady(revolutionsPerMinute)), 0.5);
      const hum = (revolutionsPerMinute / 60) * 12;
      assert.ok(toneAmplitude(window, hum) > 10 * toneAmplitude(window, hum * 0.8), `${hum} Hz`);
    }
  });

  it('is silent at standstill, loud only as the rpm and the pedal ask, and never loud in absolute terms', () => {
    const standstill = renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE / 2, () => steady(0, 1));
    assert.ok(standstill.every((value) => value === 0));
    const slow = settledPart(renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE, () => steady(1500, 0.5)), 0.2);
    const fast = settledPart(renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE, () => steady(9000, 1)), 0.2);
    assert.ok(peakOf(fast) > 2 * peakOf(slow));
    assert.ok(peakOf(fast) < 0.5);
  });

  it('is exactly silent at volume zero and never leaves [-1, 1]', () => {
    assert.ok(renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE / 4, () => steady(6000, 1, 0)).every((value) => value === 0));
    const swept = renderEngineSound(electric, SAMPLE_RATE, SAMPLE_RATE * 2, (time) => steady(time * 7000, 1));
    assert.ok(swept.every((value) => Number.isFinite(value) && Math.abs(value) <= 1));
  });
});

describe('the controller that turns what the physics reports into a control', () => {
  const READING: EngineSoundReading = { revolutionsPerMinute: 3000, isThrottlePressed: false, gearIndex: 2, isEnabled: true, volume: 0.8 };
  const STEP_SECONDS = 1 / 60;

  it('follows the pedal with a ramp instead of a step, and lets go faster than it presses', () => {
    const controller = new EngineSoundController(6500);
    const pressed = { ...READING, isThrottlePressed: true };
    const afterOneFrame = controller.update(pressed, STEP_SECONDS).throttle;
    assert.ok(afterOneFrame > 0 && afterOneFrame < 0.2);
    let throttle = afterOneFrame;
    let framesToFull = 1;
    while (throttle < 1 && framesToFull < 600) {
      throttle = controller.update(pressed, STEP_SECONDS).throttle;
      framesToFull += 1;
    }
    assert.ok(throttle === 1 && framesToFull > 10 && framesToFull < 30, `${framesToFull} frames`);
    let framesToZero = 0;
    while (throttle > 0 && framesToZero < 600) {
      throttle = controller.update(READING, STEP_SECONDS).throttle;
      framesToZero += 1;
    }
    assert.ok(framesToZero < framesToFull, `${framesToZero} vs ${framesToFull}`);
  });

  it('cuts the ignition for about 120 ms when the gear changes, and not on the first reading', () => {
    const controller = new EngineSoundController(6500);
    assert.equal(controller.update(READING, STEP_SECONDS).isIgnitionCut, false);
    assert.equal(controller.update(READING, STEP_SECONDS).isIgnitionCut, false);
    let cutFrames = 0;
    const shifted = { ...READING, gearIndex: 3 };
    for (let frame = 0; frame < 60; frame += 1) {
      if (controller.update(shifted, STEP_SECONDS).isIgnitionCut) cutFrames += 1;
    }
    assert.ok(Math.abs(cutFrames * STEP_SECONDS - 0.12) < 0.02, `${cutFrames} frames`);
  });

  it('chops the ignition on and off while the pedal is down at the redline, and not below it', () => {
    const controller = new EngineSoundController(6500);
    const atLimit = { ...READING, revolutionsPerMinute: 6500, isThrottlePressed: true };
    const states = Array.from({ length: 60 }, () => controller.update(atLimit, 0.01).isIgnitionCut);
    assert.ok(states.includes(true) && states.includes(false));
    assert.ok(states.filter(Boolean).length > 20 && states.filter(Boolean).length < 40);
    const below = new EngineSoundController(6500);
    assert.ok(Array.from({ length: 30 }, () => below.update({ ...atLimit, revolutionsPerMinute: 5000 }, 0.01).isIgnitionCut).every((cut) => !cut));
    const lifted = new EngineSoundController(6500);
    assert.ok(Array.from({ length: 30 }, () => lifted.update({ ...atLimit, isThrottlePressed: false }, 0.01).isIgnitionCut).every((cut) => !cut));
  });

  it('cranks first and then flares to idle, when built with an idle speed', () => {
    const controller = new EngineSoundController(6500, 800);
    const reading = { ...READING, revolutionsPerMinute: 800 };
    const first = controller.update(reading, 1 / 60);
    assert.equal(first.isCranking, true);
    assert.ok((first.revolutionsPerMinute ?? 0) < 500, `${first.revolutionsPerMinute}`);
    let control = first;
    for (let frame = 0; frame < 120; frame += 1) control = controller.update(reading, 1 / 60);
    assert.equal(control.isCranking, false);
    assert.equal(control.revolutionsPerMinute, 800);
    const noIdle = new EngineSoundController(6500);
    assert.equal(noIdle.update(reading, 1 / 60).isCranking, false);
  });

  it('passes the volume through, clamped, and mutes it when the sound is switched off', () => {
    const controller = new EngineSoundController(6500);
    assert.equal(controller.update(READING, STEP_SECONDS).volume, 0.8);
    assert.equal(controller.update({ ...READING, volume: 4 }, STEP_SECONDS).volume, 1);
    assert.equal(controller.update({ ...READING, isEnabled: false }, STEP_SECONDS).volume, 0);
    assert.equal(controller.update(READING, STEP_SECONDS).revolutionsPerMinute, 3000);
  });
});
