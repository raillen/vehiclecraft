// The audio thread: runs the pure synthesizer of `core/audio` in the browser's 128-frame blocks. It is bundled apart from the page
// (`?worker&url` in the player) and knows nothing of Three.js or the DOM; the player tells it the engine and, every frame, the control.
import { SILENT_ENGINE_SOUND_CONTROL, sanitizeEngineSoundControl, type EngineSoundControl } from '../../core/audio/engine-sound-control';
import { SILENT_TIRE_BRAKE_CONTROL, TireBrakeSynthesizer, sanitizeTireBrakeControl, type TireBrakeControl } from '../../core/audio/tire-brake-synthesizer';
import { createEngineSoundSource } from '../../core/audio/render-engine-sound';
import type { EngineSoundSource } from '../../core/audio/engine-sound-source';
import { ENGINE_SOUND_PROCESSOR_NAME, isEngineSoundWorkletMessage } from './engine-sound-messages';

// The worklet scope has these globals, but the DOM library the project compiles against does not declare them.
declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processorConstructor: new () => AudioWorkletProcessor): void;

/** A page that stopped sending (a hidden tab, a closed room) must not leave the last note droning: past this the engine fades out. */
const STALE_CONTROL_SECONDS = 0.3;
/** Tire/brake mix level under the engine voice. */
const TIRE_BRAKE_MIX = 0.7;

class EngineSoundProcessor extends AudioWorkletProcessor {
  private source: EngineSoundSource | null = null;
  private tireSource: TireBrakeSynthesizer | null = null;
  private readonly tireScratch = new Float32Array(128);
  private control: EngineSoundControl = SILENT_ENGINE_SOUND_CONTROL;
  private tireControl: TireBrakeControl = SILENT_TIRE_BRAKE_CONTROL;
  private secondsSinceControl = 0;

  constructor() {
    super();
    this.port.onmessage = (event: MessageEvent<unknown>) => this.receive(event.data);
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const channels = outputs[0];
    const mono = channels?.[0];
    if (!channels || !mono) return true;
    this.secondsSinceControl += mono.length / sampleRate;
    if (this.source) this.source.render(this.currentControl(), mono);
    else mono.fill(0);
    if (this.tireSource) {
      const scratch = mono.length === this.tireScratch.length ? this.tireScratch : new Float32Array(mono.length);
      this.tireSource.render(this.currentTireControl(), scratch);
      for (let sample = 0; sample < mono.length; sample += 1) {
        mono[sample] = Math.max(-1, Math.min(1, (mono[sample] ?? 0) + TIRE_BRAKE_MIX * (scratch[sample] ?? 0)));
      }
    }
    for (let channelIndex = 1; channelIndex < channels.length; channelIndex += 1) channels[channelIndex]?.set(mono);
    return true;
  }

  private receive(data: unknown): void {
    if (!isEngineSoundWorkletMessage(data)) return;
    if (data.kind === 'profile') {
      this.source = data.profile ? createEngineSoundSource(data.profile, sampleRate) : null;
      this.tireSource = data.profile ? new TireBrakeSynthesizer(`${data.profile.noiseSeedText}|tires`, sampleRate) : null;
      return;
    }
    if (data.kind === 'tireBrake') {
      this.tireControl = sanitizeTireBrakeControl(data.control);
    } else {
      this.control = sanitizeEngineSoundControl(data.control);
    }
    this.secondsSinceControl = 0;
  }

  private currentControl(): EngineSoundControl {
    return this.secondsSinceControl > STALE_CONTROL_SECONDS ? { ...this.control, volume: 0 } : this.control;
  }

  private currentTireControl(): TireBrakeControl {
    return this.secondsSinceControl > STALE_CONTROL_SECONDS ? { ...this.tireControl, volume: 0 } : this.tireControl;
  }
}

registerProcessor(ENGINE_SOUND_PROCESSOR_NAME, EngineSoundProcessor);
