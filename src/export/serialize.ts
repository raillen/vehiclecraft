import { MAX_RECIPE_BYTES } from '../app-version';
import type { AssetRecipe, Diagnostic } from '../model/assets/contract';

export function serializeRecipeToJson(recipe: AssetRecipe): string {
  return `${JSON.stringify(recipe, null, 2)}\n`;
}

export interface JsonParseOutcome {
  readonly ok: boolean;
  readonly value: unknown;
  readonly diagnostics: readonly Diagnostic[];
}

export function parseRecipeJsonText(rawText: string): JsonParseOutcome {
  if (new TextEncoder().encode(rawText).byteLength > MAX_RECIPE_BYTES) {
    return {
      ok: false,
      value: null,
      diagnostics: [{
        code: 'RECIPE_TOO_LARGE', severity: 'error', path: 'json',
        message: 'O arquivo de receita passa de 1 MiB, o limite de importação.',
        hint: 'Importe apenas o JSON da receita exportado pelo VehicleCraft, sem dados extras.',
      }],
    };
  }
  try {
    return { ok: true, value: JSON.parse(rawText) as unknown, diagnostics: [] };
  } catch {
    return {
      ok: false,
      value: null,
      diagnostics: [{
        code: 'RECIPE_INVALID_JSON', severity: 'error', path: 'json',
        message: 'O texto importado não é um JSON válido.',
        hint: 'Confira se o arquivo não foi cortado ou editado à mão com vírgulas sobrando.',
      }],
    };
  }
}
