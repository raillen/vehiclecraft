import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { CombustionEngineSynthesizer } from './combustion-engine-synthesizer';
import type { EngineSoundControl } from './engine-sound-control';
import { ElectricMotorSynthesizer } from './electric-motor-synthesizer';
import type { EngineSoundSource } from './engine-sound-source';

/** The synthesizer of the profile's kind: combustion pulses, or the electric hum. */
export function createEngineSoundSource(profile: EngineSoundProfile, sampleRate: number): EngineSoundSource {
  return profile.kind === 'electric'
    ? new ElectricMotorSynthesizer(profile, sampleRate)
    : new CombustionEngineSynthesizer(profile, sampleRate);
}

/** The size the browser hands an audio worklet; rendering offline in the same blocks keeps tests faithful to the worklet. */
export const AUDIO_BLOCK_FRAME_COUNT = 128;

/** Renders `sampleCount` mono samples. `controlAtSecond` is asked once per block, with the time at the block's start. */
export function renderEngineSound(
  profile: EngineSoundProfile,
  sampleRate: number,
  sampleCount: number,
  controlAtSecond: (seconds: number) => EngineSoundControl,
): Float32Array {
  const source = createEngineSoundSource(profile, sampleRate);
  const rendered = new Float32Array(sampleCount);
  for (let blockStart = 0; blockStart < sampleCount; blockStart += AUDIO_BLOCK_FRAME_COUNT) {
    const block = new Float32Array(Math.min(AUDIO_BLOCK_FRAME_COUNT, sampleCount - blockStart));
    source.render(controlAtSecond(blockStart / sampleRate), block);
    rendered.set(block, blockStart);
  }
  return rendered;
}
