// Archetype-coherent randomizer (adapted from PropCraft; docs/decisoes/adr-10-aleatoriedade-coerente.md).
// - Each key keeps its own sub-seed stream `<subSeedComponent>:<key>` (locking or editing one key never
//   shifts another key's draw).
// - Keys are drawn in `randomOrder` (archetype keys such as body style and era first), and
//   `randomRangeWhen` / `randomWeightsWhen` read values drawn earlier, so proportions stay coherent.
// - Unavailable choices are never drawn; the family `normalize` hook resolves deterministic couplings.
import { roundToPrecision } from '../../core/geometry/mesh-math';
import { createComponentRng, type DeterministicRng } from '../../core/random/prng';
import {
  MAX_RANDOMIZE_ATTEMPTS,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from '../../model/assets/contract';
import {
  isChoiceAvailable,
  isParameterVisible,
  type ParameterChoice,
  type ParameterDefinition,
  type ParameterGroupId,
} from '../../model/assets/parameter-schema';

export interface RandomizeOptions {
  readonly seed: string;
  readonly group?: ParameterGroupId;
  /** Restrict randomization to one owner layer (e.g. `wheel-set`). */
  readonly owner?: string;
  readonly lockedParameters: readonly string[];
}

export interface RandomizeOutcome {
  readonly ok: boolean;
  readonly parameters: ParameterRecord;
  readonly diagnostics: readonly Diagnostic[];
}

function pickChoice(
  choices: readonly ParameterChoice[],
  weightsWhen: ((parameters: ParameterRecord) => Readonly<Record<string, number>>) | undefined,
  candidate: ParameterRecord,
  rng: DeterministicRng,
  fallback: ParameterValue,
): ParameterValue {
  const weights = weightsWhen?.(candidate);
  const options = choices
    .filter((choice) => isChoiceAvailable(choice, candidate))
    .map((choice) => ({ value: choice.value, weight: weights?.[choice.value] ?? choice.weight ?? 1 }))
    .filter((option) => option.weight > 0);
  return options.length > 0 ? rng.pickWeighted(options) : fallback;
}

function sampleSingleParameter(def: ParameterDefinition, candidate: ParameterRecord, rng: DeterministicRng): ParameterValue {
  const current = candidate[def.key] ?? def.defaultValue;
  if (def.randomPolicy === 'fixed') return current;
  switch (def.type) {
    case 'float':
    case 'int': {
      const range = def.randomRangeWhen?.(candidate);
      const min = Math.max(def.min, range?.min ?? def.min);
      const max = Math.min(def.max, range?.max ?? def.max);
      const mode = Math.min(max, Math.max(min, range?.mode ?? (typeof current === 'number' ? current : def.defaultValue)));
      const raw = def.randomPolicy === 'uniform' && !range ? rng.nextRange(min, max) : rng.nextTriangular(min, max, mode);
      const value = def.type === 'int' ? Math.round(raw / def.step) * def.step : roundToPrecision(raw, def.step);
      return Math.max(def.min, Math.min(def.max, value));
    }
    case 'enum':
    case 'part':
      return pickChoice(def.choices, def.randomWeightsWhen, candidate, rng, current);
    case 'bool':
      return rng.nextBoolean(def.trueWeight ?? 0.5);
    case 'color':
      return rng.pickOne(def.palette);
  }
}

export function randomizeRecipeParameters(
  recipe: AssetRecipe,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
  normalize: (parameters: ParameterRecord) => ParameterRecord,
  options: RandomizeOptions,
): RandomizeOutcome {
  const lockedSet = new Set(options.lockedParameters);
  // Stable sort: equal orders keep schema order (base → modules → family).
  const ordered = schema.map((def, index) => ({ def, index })).sort((a, b) => (a.def.randomOrder ?? 0) - (b.def.randomOrder ?? 0) || a.index - b.index);

  for (let attempt = 0; attempt < MAX_RANDOMIZE_ATTEMPTS; attempt += 1) {
    const candidate: Record<string, ParameterValue> = { ...recipe.parameters };
    for (const { def } of ordered) {
      if (lockedSet.has(def.key)) continue;
      if (options.group && def.group !== options.group) continue;
      if (options.owner && def.owner !== options.owner) continue;
      if (!isParameterVisible(def, candidate)) continue;
      const tag = attempt === 0 ? def.subSeedComponent : `${def.subSeedComponent}#${attempt}`;
      const rng = createComponentRng(options.seed, recipe.generatorId, recipe.generatorVersion, `${tag}:${def.key}`);
      candidate[def.key] = sampleSingleParameter(def, candidate, rng);
    }
    const normalized = normalize(candidate);
    // Normalization must never rewrite a locked key.
    if (options.lockedParameters.some((key) => normalized[key] !== recipe.parameters[key])) continue;
    const semanticDiagnostics = semanticValidator(normalized);
    if (!semanticDiagnostics.some((d) => d.severity === 'error')) {
      return { ok: true, parameters: normalized, diagnostics: semanticDiagnostics };
    }
  }

  return {
    ok: false,
    parameters: recipe.parameters,
    diagnostics: [
      {
        code: 'RANDOMIZE_CONSTRAINTS_UNSATISFIABLE',
        severity: 'error',
        path: 'parameters',
        message: `Não foi possível sortear uma combinação válida em ${MAX_RANDOMIZE_ATTEMPTS} tentativas respeitando os parâmetros travados.`,
        hint: 'Destrave alguns parâmetros (principalmente medidas e rodas) ou randomize um grupo por vez.',
      },
    ],
  };
}
