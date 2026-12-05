// Recipe migration between generator versions (docs/IMPLEMENTATION_PLAN.md 0.3, decision D1): a recipe saved by
// an older generator of the same family is upgraded instead of rejected. Parameters it lacks take the current
// defaults; the user is warned that the geometry may differ. Newer or unknown versions stay rejected by
// validateRecipeEnvelope (RECIPE_GENERATOR_VERSION_MISMATCH).
import type { Diagnostic, ParameterRecord } from './contract';
import { isPlainObject } from './validation';

export interface MigrationTarget {
  readonly generatorId: string;
  readonly generatorVersion: number;
  readonly defaultParameters: ParameterRecord;
}

export interface MigrationOutcome {
  /** The upgraded recipe, or the input untouched when no migration applies. */
  readonly candidate: unknown;
  readonly diagnostics: readonly Diagnostic[];
}

export function migrateRecipe(candidate: unknown, target: MigrationTarget): MigrationOutcome {
  if (!isPlainObject(candidate) || candidate['generatorId'] !== target.generatorId) return { candidate, diagnostics: [] };
  const version = candidate['generatorVersion'];
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version >= target.generatorVersion) {
    return { candidate, diagnostics: [] };
  }
  const parameters = isPlainObject(candidate['parameters']) ? candidate['parameters'] : {};
  const added = Object.keys(target.defaultParameters).filter((key) => !(key in parameters));
  return {
    candidate: { ...candidate, generatorVersion: target.generatorVersion, parameters: { ...target.defaultParameters, ...parameters } },
    diagnostics: [{
      code: 'RECIPE_MIGRATED',
      severity: 'warning',
      path: 'generatorVersion',
      message: `A receita foi salva pela versão ${version} do gerador e foi atualizada para a versão ${target.generatorVersion}. A forma do veículo pode mudar um pouco.`,
      hint: added.length > 0
        ? `Parâmetros novos receberam o valor padrão: ${added.join(', ')}. Exporte a receita de novo para salvá-la na versão atual.`
        : 'Exporte a receita de novo para salvá-la na versão atual.',
      relatedPaths: added,
    }],
  };
}
