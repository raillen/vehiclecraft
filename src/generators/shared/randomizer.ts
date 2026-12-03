import { roundToPrecision } from '../../core/geometry/mesh-math';
import { createComponentRng } from '../../core/random/prng';
import {
  MAX_RANDOMIZE_ATTEMPTS,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from '../../model/assets/contract';
import {
  isParameterVisible,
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

function sampleSingleParameter(
  def: ParameterDefinition,
  currentValue: ParameterValue,
  rng: ReturnType<typeof createComponentRng>,
): ParameterValue {
  if (def.randomPolicy === 'fixed') {
    return currentValue;
  }

  switch (def.type) {
    case 'float': {
      const mode = typeof currentValue === 'number' ? currentValue : def.defaultValue;
      const raw =
        def.randomPolicy === 'uniform'
          ? rng.nextRange(def.min, def.max)
          : rng.nextTriangular(def.min, def.max, mode);
      const snapped = roundToPrecision(raw, def.step);
      return Math.max(def.min, Math.min(def.max, snapped));
    }
    case 'int': {
      const mode = typeof currentValue === 'number' ? currentValue : def.defaultValue;
      const raw =
        def.randomPolicy === 'uniform'
          ? rng.nextInt(def.min, def.max)
          : Math.round(rng.nextTriangular(def.min, def.max, mode));
      return Math.max(def.min, Math.min(def.max, raw));
    }
    case 'enum':
    case 'part': {
      return rng.pickWeighted(def.choices);
    }
    case 'bool': {
      return rng.nextBoolean(def.trueWeight ?? 0.5);
    }
    case 'color': {
      return rng.pickOne(def.palette);
    }
  }
}

export function randomizeRecipeParameters(
  recipe: AssetRecipe,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
  repairCandidate: (
    candidate: Record<string, ParameterValue>,
    lockedSet: ReadonlySet<string>,
  ) => void,
  options: RandomizeOptions,
): RandomizeOutcome {
  const lockedSet = new Set(options.lockedParameters);

  for (let attempt = 0; attempt < MAX_RANDOMIZE_ATTEMPTS; attempt += 1) {
    const candidate: Record<string, ParameterValue> = { ...recipe.parameters };

    for (const def of schema) {
      if (lockedSet.has(def.key)) continue;
      if (options.group && def.group !== options.group) continue;
      if (options.owner && def.owner !== options.owner) continue;
      if (!isParameterVisible(def, candidate)) continue;

      const attemptTag = attempt === 0 ? def.subSeedComponent : `${def.subSeedComponent}#${attempt}`;
      // Keyed by owner component + key only: randomizing one module never shifts another module's draws.
      const rng = createComponentRng(options.seed, recipe.generatorId, recipe.generatorVersion, `${attemptTag}:${def.key}`);

      const currentVal = candidate[def.key] ?? def.defaultValue;
      candidate[def.key] = sampleSingleParameter(def, currentVal, rng);
    }

    // Apply domain-specific correlated repairs strictly on unlocked fields (never silently altering locked fields).
    repairCandidate(candidate, lockedSet);

    const semanticDiagnostics = semanticValidator(candidate);
    const hasError = semanticDiagnostics.some((d) => d.severity === 'error');
    if (!hasError) {
      return {
        ok: true,
        parameters: candidate,
        diagnostics: semanticDiagnostics,
      };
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
