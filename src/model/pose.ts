// Session pose of a generated vehicle (ADR-09): how far each pivot is moved, which light channels are on,
// whether the wheels spin and which animation clip is playing (ADR-15). It never enters the recipe, so posing never changes geometry, seeds or exports.
import type { AnimationClip, AnimationTrack, AssetMetadata, Diagnostic } from './assets/contract';
import { isPlainObject } from './assets/validation';

export interface VehiclePose {
  /** Pivot id → value inside its limits (degrees for rotation, meters for translation). Absent = 0. */
  readonly pivots: Readonly<Record<string, number>>;
  /** Light channel id → on. Absent = the channel's `defaultOn`. */
  readonly lights: Readonly<Record<string, boolean>>;
  readonly wheelsSpinning: boolean;
  /** Name of the animation clip being played, or null. */
  readonly clip: string | null;
  /** The clip is frozen where it is. */
  readonly paused: boolean;
  /** Clip name → repeat it until stopped. Absent = play once. */
  readonly loops: Readonly<Record<string, boolean>>;
}

export const REST_POSE: VehiclePose = { pivots: {}, lights: {}, wheelsSpinning: false, clip: null, paused: false, loops: {} };

/** Wheel spin is continuous motion, not a pose value, so it is driven by `wheelsSpinning` instead. */
const POSABLE = (role: string): boolean => role !== 'wheel-spin';

function poseError(path: string, message: string, hint: string): Diagnostic {
  return { code: 'POSE_INVALID', severity: 'error', path, message, hint };
}

/** Drops entries for pivots or channels the current asset no longer has (e.g. after switching 4 → 2 doors). */
type PoseTarget = Pick<AssetMetadata, 'pivots' | 'lightChannels' | 'animations'>;

export function prunePose(pose: VehiclePose, metadata: PoseTarget): VehiclePose {
  const pivotIds = new Set(metadata.pivots.filter((pivot) => POSABLE(pivot.role)).map((pivot) => pivot.id));
  const channelIds = new Set(metadata.lightChannels.map((channel) => channel.id as string));
  return {
    pivots: Object.fromEntries(Object.entries(pose.pivots).filter(([id]) => pivotIds.has(id))),
    lights: Object.fromEntries(Object.entries(pose.lights).filter(([id]) => channelIds.has(id))),
    wheelsSpinning: pose.wheelsSpinning,
    clip: metadata.animations.some((clip) => clip.name === pose.clip) ? pose.clip : null,
    paused: pose.paused,
    loops: Object.fromEntries(Object.entries(pose.loops).filter(([name]) => metadata.animations.some((clip) => clip.name === name))),
  };
}

/** Validates a partial pose from outside (agent/UI) against the asset and merges it; every problem is reported. */
export function applyPosePatch(
  pose: VehiclePose,
  patch: unknown,
  metadata: PoseTarget,
): { readonly pose: VehiclePose; readonly errors: readonly Diagnostic[] } {
  if (!isPlainObject(patch)) {
    return { pose, errors: [poseError('pose', 'Envie a pose como objeto.', 'Ex.: { "pivots": { "door.front.left": 60 }, "lights": { "low-beam": true } }.')] };
  }
  const errors: Diagnostic[] = [];
  const pivots: Record<string, number> = { ...pose.pivots };
  const lights: Record<string, boolean> = { ...pose.lights };
  let wheelsSpinning = pose.wheelsSpinning;

  const rawPivots = patch['pivots'];
  if (rawPivots !== undefined && !isPlainObject(rawPivots)) errors.push(poseError('pose.pivots', '"pivots" precisa ser um objeto.', 'Use { "id-do-pivô": valor }.'));
  for (const [id, value] of Object.entries(isPlainObject(rawPivots) ? rawPivots : {})) {
    const pivot = metadata.pivots.find((candidate) => candidate.id === id && POSABLE(candidate.role));
    if (!pivot) {
      errors.push(poseError(`pose.pivots.${id}`, `O pivô "${id}" não existe neste veículo ou não é posável.`, 'Use pose.get para ver os pivôs disponíveis.'));
    } else if (typeof value !== 'number' || !Number.isFinite(value) || value < pivot.limits[0] - 1e-9 || value > pivot.limits[1] + 1e-9) {
      const unit = pivot.kind === 'rotation' ? '°' : ' m';
      errors.push(poseError(`pose.pivots.${id}`, `"${pivot.label}" aceita de ${pivot.limits[0]}${unit} a ${pivot.limits[1]}${unit}.`, 'Envie um número dentro desse intervalo.'));
    } else {
      pivots[id] = value;
    }
  }

  const rawLights = patch['lights'];
  if (rawLights !== undefined && !isPlainObject(rawLights)) errors.push(poseError('pose.lights', '"lights" precisa ser um objeto.', 'Use { "low-beam": true }.'));
  for (const [id, value] of Object.entries(isPlainObject(rawLights) ? rawLights : {})) {
    if (!metadata.lightChannels.some((channel) => channel.id === id)) {
      errors.push(poseError(`pose.lights.${id}`, `O canal de luz "${id}" não existe neste veículo.`, 'Use pose.get para ver os canais disponíveis.'));
    } else if (typeof value !== 'boolean') {
      errors.push(poseError(`pose.lights.${id}`, 'Cada luz aceita apenas true (acesa) ou false (apagada).', 'Ex.: { "hazard": … } não existe; use "indicator-left" e "indicator-right".'));
    } else {
      lights[id] = value;
    }
  }

  const rawSpin = patch['wheelsSpinning'];
  if (rawSpin !== undefined) {
    if (typeof rawSpin === 'boolean') wheelsSpinning = rawSpin;
    else errors.push(poseError('pose.wheelsSpinning', '"wheelsSpinning" aceita apenas true ou false.', 'Ex.: { "wheelsSpinning": true }.'));
  }
  let clip = pose.clip;
  const rawClip = patch['clip'];
  if (rawClip !== undefined) {
    if (rawClip === null || metadata.animations.some((candidate) => candidate.name === rawClip)) clip = rawClip as string | null;
    else errors.push(poseError('pose.clip', `A animação "${String(rawClip)}" não existe neste veículo.`, 'Use pose.get para ver as animações; envie null para parar.'));
  }
  // A newly chosen clip always starts running.
  let paused = clip === pose.clip && clip !== null ? pose.paused : false;
  const rawPaused = patch['paused'];
  if (rawPaused !== undefined) {
    if (typeof rawPaused === 'boolean') paused = rawPaused && clip !== null;
    else errors.push(poseError('pose.paused', '"paused" aceita apenas true ou false.', 'Ex.: { "paused": true }.'));
  }
  const loops: Record<string, boolean> = { ...pose.loops };
  const rawLoops = patch['loops'];
  if (rawLoops !== undefined && !isPlainObject(rawLoops)) errors.push(poseError('pose.loops', '"loops" precisa ser um objeto.', 'Ex.: { "loops": { "drive": true } }.'));
  for (const [name, value] of Object.entries(isPlainObject(rawLoops) ? rawLoops : {})) {
    if (!metadata.animations.some((candidate) => candidate.name === name)) {
      errors.push(poseError(`pose.loops.${name}`, `A animação "${name}" não existe neste veículo.`, 'Use pose.get para ver as animações.'));
    } else if (typeof value !== 'boolean') {
      errors.push(poseError(`pose.loops.${name}`, 'Cada loop aceita apenas true ou false.', 'Ex.: { "loops": { "drive": true } }.'));
    } else {
      loops[name] = value;
    }
  }
  return errors.length > 0 ? { pose, errors } : { pose: { pivots, lights, wheelsSpinning, clip, paused, loops }, errors };
}

/**
 * Where in the clip playback is after `seconds`. A clip that ends where it started (and the lap, which brings the
 * car home) is cyclic: it restarts when looping and ends by itself otherwise. Openings go back and forth when
 * looping and hold their last frame otherwise.
 */
export function clipTime(clip: AnimationClip, seconds: number, loop: boolean): { readonly time: number; readonly done: boolean } {
  const duration = Math.max(0, ...clip.tracks.map((track) => track.times[track.times.length - 1] ?? 0));
  if (duration === 0) return { time: 0, done: false };
  const cyclic = clip.loop
    || clip.tracks.some((track) => track.target.kind === 'root')
    // Same angle modulo a turn at both ends.
    || clip.tracks.every((track) => Math.abs(Math.sin((((track.values[track.values.length - 1] ?? 0) - (track.values[0] ?? 0)) * Math.PI) / 360)) < 1e-6);
  if (!loop && !clip.loop) return { time: Math.min(seconds, duration), done: cyclic && seconds >= duration };
  if (cyclic) return { time: seconds % duration, done: false };
  const phase = seconds % (2 * duration);
  return { time: phase <= duration ? phase : 2 * duration - phase, done: false };
}

/** Value of a track at `seconds`, held at both ends (LINEAR or STEP, as in glTF); `component` picks x, y or z. */
export function sampleTrack(track: AnimationTrack, seconds: number, component = 0): number {
  const { times, values } = track;
  const stride = values.length / times.length;
  const at = (key: number): number => values[key * stride + component] ?? 0;
  const next = times.findIndex((time) => time > seconds);
  if (next === -1) return at(times.length - 1);
  if (next === 0) return at(0);
  const from = at(next - 1);
  if (track.interpolation === 'STEP') return from;
  const start = times[next - 1] ?? 0;
  return from + (at(next) - from) * ((seconds - start) / ((times[next] ?? start) - start));
}

/** Whether a light channel is lit in this pose. */
export function isLightOn(pose: VehiclePose, channel: { readonly id: string; readonly defaultOn: boolean }): boolean {
  return pose.lights[channel.id] ?? channel.defaultOn;
}
