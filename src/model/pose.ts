// Session pose of a generated vehicle (ADR-09): how far each pivot is moved, which light channels are on and
// whether the wheels spin. It never enters the recipe, so posing never changes geometry, seeds or exports.
import type { AssetMetadata, Diagnostic } from './assets/contract';
import { isPlainObject } from './assets/validation';

export interface VehiclePose {
  /** Pivot id → value inside its limits (degrees for rotation, meters for translation). Absent = 0. */
  readonly pivots: Readonly<Record<string, number>>;
  /** Light channel id → on. Absent = the channel's `defaultOn`. */
  readonly lights: Readonly<Record<string, boolean>>;
  readonly wheelsSpinning: boolean;
}

export const REST_POSE: VehiclePose = { pivots: {}, lights: {}, wheelsSpinning: false };

/** Wheel spin is continuous motion, not a pose value, so it is driven by `wheelsSpinning` instead. */
const POSABLE = (role: string): boolean => role !== 'wheel-spin';

function poseError(path: string, message: string, hint: string): Diagnostic {
  return { code: 'POSE_INVALID', severity: 'error', path, message, hint };
}

/** Drops entries for pivots or channels the current asset no longer has (e.g. after switching 4 → 2 doors). */
export function prunePose(pose: VehiclePose, metadata: Pick<AssetMetadata, 'pivots' | 'lightChannels'>): VehiclePose {
  const pivotIds = new Set(metadata.pivots.filter((pivot) => POSABLE(pivot.role)).map((pivot) => pivot.id));
  const channelIds = new Set(metadata.lightChannels.map((channel) => channel.id as string));
  return {
    pivots: Object.fromEntries(Object.entries(pose.pivots).filter(([id]) => pivotIds.has(id))),
    lights: Object.fromEntries(Object.entries(pose.lights).filter(([id]) => channelIds.has(id))),
    wheelsSpinning: pose.wheelsSpinning,
  };
}

/** Validates a partial pose from outside (agent/UI) against the asset and merges it; every problem is reported. */
export function applyPosePatch(
  pose: VehiclePose,
  patch: unknown,
  metadata: Pick<AssetMetadata, 'pivots' | 'lightChannels'>,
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
  return errors.length > 0 ? { pose, errors } : { pose: { pivots, lights, wheelsSpinning }, errors };
}

/** Whether a light channel is lit in this pose. */
export function isLightOn(pose: VehiclePose, channel: { readonly id: string; readonly defaultOn: boolean }): boolean {
  return pose.lights[channel.id] ?? channel.defaultOn;
}
