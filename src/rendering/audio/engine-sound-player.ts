// The page side of the engine sound (ADR-22): owns the AudioContext and the worklet, and turns what the physics reports into controls.
// Nothing sounds before the user has pressed a key or clicked, because the browser would refuse it and log an error.
import { EngineSoundController, SILENT_ENGINE_SOUND_CONTROL, type EngineSoundControl, type EngineSoundReading } from '../../core/audio/engine-sound-control';
import { spatialMixFor, type SpatialMix, type SpatialVector } from '../../core/audio/spatial-mix';
import { SILENT_TIRE_BRAKE_CONTROL, sanitizeTireBrakeControl, type TireBrakeControl } from '../../core/audio/tire-brake-synthesizer';
import type { EngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { ENGINE_SOUND_PROCESSOR_NAME, type EngineSoundWorkletMessage } from './engine-sound-messages';
import engineSoundWorkletUrl from './engine-sound-worklet.ts?worker&url';

export interface EngineSoundPlayer {
  /** The engine to play. A car with no physics summary passes null and stays silent. */
  setProfile(profile: EngineSoundProfile | null): void;
  /** One frame of what the physics reports. The first call after a user gesture starts the audio, if the sound is switched on. */
  update(reading: EngineSoundReading, deltaSeconds: number): void;
  /** One frame of tire/brake state (rolling speed, slip, brake pressure, surface); rides the same worklet and switch. */
  updateTireBrake(control: TireBrakeControl): void;
  /** Places the exhaust in space against the listener (pan by side, gain by distance); null source centres it at full gain. */
  setSpatial(source: SpatialVector | null, listener: SpatialVector, right: SpatialVector): void;
  /** Fades the engine out and forgets the pedal and the gear, for when the circuit or the dynamometer room is left. */
  silence(): void;
  dispose(): void;
}

export type { SpatialMix, SpatialVector } from '../../core/audio/spatial-mix';
export { spatialMixFor } from '../../core/audio/spatial-mix';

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
  let spatialGainNode: GainNode | null = null;
  let pannerNode: StereoPannerNode | null = null;
  let pendingSpatialMix: SpatialMix = { pan: 0, gain: 1 };
  let pendingTireControl: TireBrakeControl = SILENT_TIRE_BRAKE_CONTROL;

  const post = (message: EngineSoundWorkletMessage): void => {
    try {
      node?.port.postMessage(message);
    } catch (error) {
      console.warn('Não foi possível enviar o perfil ao som do motor; o carro segue sem áudio.', error);
    }
  };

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
      spatialGainNode = audioContext.createGain();
      pannerNode = audioContext.createStereoPanner();
      spatialGainNode.gain.value = pendingSpatialMix.gain;
      pannerNode.pan.value = pendingSpatialMix.pan;
      workletNode.connect(spatialGainNode);
      spatialGainNode.connect(pannerNode);
      pannerNode.connect(audioContext.destination);
      node = workletNode;
      if (audioContext.state === 'suspended') await audioContext.resume();
      post({ kind: 'profile', profile });
      post({ kind: 'tireBrake', control: pendingTireControl });
      status = 'running';
    } catch (error) {
      status = 'failed';
      console.warn('Não foi possível iniciar o som do motor; o carro segue sem áudio.', error);
    }
  };

  return {
    setProfile(next) {
      profile = next;
      controller = next ? new EngineSoundController(next.redlineRevolutionsPerMinute, next.idleRevolutionsPerMinute) : null;
      if (status === 'running') post({ kind: 'profile', profile });
    },
    setSpatial(source, listener, right) {
      pendingSpatialMix = spatialMixFor(source, listener, right);
      if (context && spatialGainNode && pannerNode) {
        const at = context.currentTime;
        spatialGainNode.gain.setTargetAtTime(pendingSpatialMix.gain, at, 0.05);
        pannerNode.pan.setTargetAtTime(pendingSpatialMix.pan, at, 0.05);
      }
    },
    updateTireBrake(control) {
      pendingTireControl = sanitizeTireBrakeControl(control);
      if (status === 'running') post({ kind: 'tireBrake', control: pendingTireControl });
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
      if (profile) controller = new EngineSoundController(profile.redlineRevolutionsPerMinute, profile.idleRevolutionsPerMinute);
      lastControl = { ...lastControl, volume: 0 };
      post({ kind: 'control', control: lastControl });
      pendingTireControl = SILENT_TIRE_BRAKE_CONTROL;
      post({ kind: 'tireBrake', control: pendingTireControl });
    },
    dispose() {
      isDisposed = true;
      for (const eventName of USER_GESTURE_EVENTS) window.removeEventListener(eventName, markUserGesture, true);
      node?.disconnect();
      spatialGainNode?.disconnect();
      pannerNode?.disconnect();
      node = null;
      spatialGainNode = null;
      pannerNode = null;
      void context?.close();
      context = null;
    },
  };
}
