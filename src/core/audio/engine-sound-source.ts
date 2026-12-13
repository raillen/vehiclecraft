import type { EngineSoundControl } from './engine-sound-control';

/** A stateful stream: each call fills one block (the audio worklet's 128 frames) and carries on from the previous one. */
export interface EngineSoundSource {
  render(control: EngineSoundControl, output: Float32Array): void;
}
