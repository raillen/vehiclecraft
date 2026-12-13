// The page side of the engine sound (ADR-22): owns the AudioContext and the worklet, and turns what the physics reports into controls.
// Nothing sounds before the user has pressed a key or clicked, because the browser would refuse it and log an error.
import { EngineSoundController, SILENT_ENGINE_SOUND_CONTROL, type EngineSoundControl, type EngineSoundReading } from '../../core/audio/engine-sound-control';
import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { ENGINE_SOUND_PROCESSOR_NAME, type EngineSoundWorkletMessage } from './engine-sound-messages';
import engineSoundWorkletUrl from './engine-sound-worklet.ts?worker&url';

export interface EngineSoundPlayer {
  /** The engine to play. A car with no physics summary passes null and stays silent. */
  setProfile(profile: EngineSoundProfile | null): void;
  /** One frame of what the physics reports. The first call after a user gesture starts the audio, if the sound is switched on. */
  update(reading: EngineSoundReading, deltaSeconds: number): void;
  /** Fades the engine out and forgets the pedal and the gear, for when the circuit or the dynamometer room is left. */
  silence(): void;
  dispose(): void;
}

type PlayerStatus = 'waiting' | 'starting' | 'running' | 'failed';

const USER_GESTURE_EVENTS = ['pointerdown', 'keydown'] as const;
const OUTPUT_CHANNEL_COUNT = 2;

export function createEngineSoundPlayer(): EngineSoundPlayer {
  let profile: EngineSoundProfile | null = null;
  let controller: EngineSoundController | null = null;
  let lastControl: EngineSoundControl = SILENT_ENGINE_SOUND_CONTROL;
  let isSilenced = true;
  let hasUserGesture = false;
  let isDisposed = false;
  let status: PlayerStatus = 'waiting';
  let context: AudioContext | null = null;
  let node: AudioWorkletNode | null = null;

  const post = (message: EngineSoundWorkletMessage): void => node?.port.postMessage(message);

  const markUserGesture = (): void => {
    hasUserGesture = true;
    for (const eventName of USER_GESTURE_EVENTS) window.removeEventListener(eventName, markUserGesture, true);
  };
  for (const eventName of USER_GESTURE_EVENTS) window.addEventListener(eventName, markUserGesture, true);

  const start = async (): Promise<void> => {
    status = 'starting';
    try {
      const audioContext = new AudioContext({ latencyHint: 'interactive' });
      context = audioContext;
      await audioContext.audioWorklet.addModule(engineSoundWorkletUrl);
      if (isDisposed) return;
      const workletNode = new AudioWorkletNode(audioContext, ENGINE_SOUND_PROCESSOR_NAME, { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [OUTPUT_CHANNEL_COUNT] });
      workletNode.connect(audioContext.destination);
      node = workletNode;
      if (audioContext.state === 'suspended') await audioContext.resume();
      post({ kind: 'profile', profile });
      status = 'running';
    } catch (error) {
      status = 'failed';
      console.warn('Não foi possível iniciar o som do motor; o carro segue sem áudio.', error);
    }
  };

  return {
    setProfile(next) {
      profile = next;
      controller = next ? new EngineSoundController(next.redlineRevolutionsPerMinute) : null;
      if (status === 'running') post({ kind: 'profile', profile });
    },
    update(reading, deltaSeconds) {
      if (!controller || isDisposed) return;
      isSilenced = false;
      if (status === 'waiting' && reading.isEnabled && hasUserGesture) void start();
      if (status !== 'running') return;
      lastControl = controller.update(reading, deltaSeconds);
      post({ kind: 'control', control: lastControl });
    },
    silence() {
      if (isSilenced) return;
      isSilenced = true;
      if (profile) controller = new EngineSoundController(profile.redlineRevolutionsPerMinute);
      lastControl = { ...lastControl, volume: 0 };
      post({ kind: 'control', control: lastControl });
    },
    dispose() {
      isDisposed = true;
      for (const eventName of USER_GESTURE_EVENTS) window.removeEventListener(eventName, markUserGesture, true);
      node?.disconnect();
      node = null;
      void context?.close();
      context = null;
    },
  };
}
