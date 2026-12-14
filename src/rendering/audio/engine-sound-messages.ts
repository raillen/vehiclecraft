// What the page and the audio worklet say to each other. One file so both ends agree on the shape and the processor name.
import type { EngineSoundControl } from '../../core/audio/engine-sound-control';
import type { TireBrakeControl } from '../../core/audio/tire-brake-synthesizer';
import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';

export const ENGINE_SOUND_PROCESSOR_NAME = 'vehicle-craft-engine-sound';

export type EngineSoundWorkletMessage =
  /** The engine to play; null silences it (a car with no physics summary has no revolutions to follow). */
  | { readonly kind: 'profile'; readonly profile: EngineSoundProfile | null }
  | { readonly kind: 'control'; readonly control: EngineSoundControl }
  | { readonly kind: 'tireBrake'; readonly control: TireBrakeControl };

/**
 * Narrows what arrives on the port. Only the player of this page posts here, so the profile is trusted by its kind;
 * the control carries numbers that are still sanitized where they are used.
 */
export function isEngineSoundWorkletMessage(data: unknown): data is EngineSoundWorkletMessage {
  if (typeof data !== 'object' || data === null || !('kind' in data)) return false;
  if (data.kind === 'profile') return 'profile' in data && (data.profile === null || typeof data.profile === 'object');
  return (data.kind === 'control' || data.kind === 'tireBrake') && 'control' in data && typeof data.control === 'object' && data.control !== null;
}
