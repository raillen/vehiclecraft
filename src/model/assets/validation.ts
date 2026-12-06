import {
  ARTISTIC_STYLES,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from './contract';
import { isChoiceAvailable, isToggleAvailable, type ParameterDefinition } from './parameter-schema';
import { validateSeed } from './seed';

export interface ValidationResult {
  readonly isValid: boolean;
  readonly diagnostics: readonly Diagnostic[];
  readonly normalizedRecipe: AssetRecipe | null;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidLod(value: unknown): value is AssetLod {
  return value === 0 || value === 1 || value === 2;
}

export function isValidStyleId(value: unknown): value is ArtisticStyleId {
  return typeof value === 'string' && ARTISTIC_STYLES.some((style) => style.id === value);
}

export function validateParameterValue(
  definition: ParameterDefinition,
  rawValue: unknown,
  path: string,
): Diagnostic | null {
  switch (definition.type) {
    case 'float':
    case 'int': {
      const unitSuffix = definition.unit ? ` ${definition.unit}` : '';
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
        return {
          code: 'PARAM_INVALID_NUMBER',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" precisa receber um número válido.`,
          hint: `Informe um valor entre ${definition.min}${unitSuffix} e ${definition.max}${unitSuffix}.`,
        };
      }
      if (definition.type === 'int' && !Number.isInteger(rawValue)) {
        return {
          code: 'PARAM_EXPECTED_INTEGER',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" aceita apenas números inteiros (sem casas decimais).`,
          hint: `Escolha um número inteiro entre ${definition.min}${unitSuffix} e ${definition.max}${unitSuffix}.`,
        };
      }
      if (rawValue < definition.min - 1e-9 || rawValue > definition.max + 1e-9) {
        return {
          code: 'PARAM_OUT_OF_RANGE',
          severity: 'error',
          path,
          message: `O valor informado em "${definition.label}" (${rawValue}${unitSuffix}) está fora do limite permitido (${definition.min} a ${definition.max}${unitSuffix}).`,
          hint: `Ajuste "${definition.label}" para um valor dentro de ${definition.min}–${definition.max}${unitSuffix}.`,
        };
      }
      return null;
    }
    case 'bool': {
      if (typeof rawValue !== 'boolean') {
        return {
          code: 'PARAM_INVALID_BOOLEAN',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" aceita apenas ligado ou desligado.`,
          hint: 'Use a chave liga/desliga para alternar essa opção.',
        };
      }
      return null;
    }
    case 'enum':
    case 'part': {
      if (typeof rawValue !== 'string') {
        return {
          code: 'PARAM_INVALID_CHOICE_TYPE',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" precisa selecionar uma das opções disponíveis.`,
          hint: 'Escolha um dos cards disponíveis nesta seção.',
        };
      }
      const allowed = definition.choices.some((choice) => choice.value === rawValue);
      if (!allowed) {
        const optionLabels = definition.choices.map((c) => c.label).slice(0, 4).join(', ');
        return {
          code: 'PARAM_INVALID_CHOICE',
          severity: 'error',
          path,
          message: `A opção "${rawValue}" não existe para o campo "${definition.label}".`,
          hint: `Selecione uma das opções válidas (ex.: ${optionLabels}).`,
        };
      }
      return null;
    }
    case 'color': {
      if (typeof rawValue !== 'string' || !HEX_COLOR_PATTERN.test(rawValue)) {
        return {
          code: 'PARAM_INVALID_COLOR',
          severity: 'error',
          path,
          message: `A cor informada em "${definition.label}" não está no formato hexadecimal válido.`,
          hint: 'Use uma cor hexadecimal de 6 dígitos (ex.: #c9a273) ou clique em uma amostra da paleta.',
        };
      }
      return null;
    }
  }
}

export function validateRecipeEnvelope(
  rawRecipe: unknown,
  expectedSchemaVersion: number,
  expectedGeneratorId: string,
  expectedGeneratorVersion: number,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
): ValidationResult {
  const diagnostics: Diagnostic[] = [];

  if (!isPlainObject(rawRecipe)) {
    return {
      isValid: false,
      diagnostics: [
        {
          code: 'RECIPE_NOT_OBJECT',
          severity: 'error',
          path: '$',
          message: 'A receita fornecida não é um objeto JSON válido.',
          hint: 'Verifique se o arquivo importado começa com "{" e foi exportado pelo VehicleCraft.',
        },
      ],
      normalizedRecipe: null,
    };
  }

  const schemaVersion = rawRecipe['schemaVersion'];
  if (schemaVersion !== expectedSchemaVersion) {
    diagnostics.push({
      code: 'RECIPE_UNSUPPORTED_SCHEMA_VERSION',
      severity: 'error',
      path: 'schemaVersion',
      message: `A versão do esquema da receita ("${String(schemaVersion)}") não é compatível com esta versão do estúdio.`,
      hint: `Esta versão aceita receitas com schemaVersion = ${expectedSchemaVersion}.`,
    });
  }

  const generatorId = rawRecipe['generatorId'];
  if (generatorId !== expectedGeneratorId) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_MISMATCH',
      severity: 'error',
      path: 'generatorId',
      message: `A receita pertence à família "${String(generatorId)}", mas o gerador selecionado espera "${expectedGeneratorId}".`,
      hint: 'Use a importação de receita ou selecione a família correspondente antes de aplicar.',
    });
  }

  const generatorVersion = rawRecipe['generatorVersion'];
  if (generatorVersion !== expectedGeneratorVersion) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_VERSION_MISMATCH',
      severity: 'error',
      path: 'generatorVersion',
      message: `A versão do gerador na receita ("${String(generatorVersion)}") não corresponde à versão esperada (${expectedGeneratorVersion}).`,
      hint: 'Atualize o campo generatorVersion ou exporte uma nova receita a partir do modelo atual.',
    });
  }

  const seedError = validateSeed(rawRecipe['seed'], 'seed');
  if (seedError) {
    diagnostics.push(seedError);
  }

  const styleRaw = rawRecipe['style'];
  if (!isValidStyleId(styleRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_STYLE',
      severity: 'error',
      path: 'style',
      message: `O estilo visual "${String(styleRaw)}" não existe no catálogo do VehicleCraft.`,
      hint: 'Selecione um estilo disponível no menu de estilo visual no topo do estúdio.',
    });
  } else {
    const styleDescriptor = ARTISTIC_STYLES.find((entry) => entry.id === styleRaw);
    if (styleDescriptor && !styleDescriptor.isImplemented) {
      diagnostics.push({
        code: 'RECIPE_UNIMPLEMENTED_STYLE',
        severity: 'error',
        path: 'style',
        message: `O estilo visual "${styleDescriptor.label}" ainda está planejado e não foi ativado nesta fase.`,
        hint: 'Escolha um dos estilos implementados: PBR realista, Estilizado HQ ou Retrô PS1.',
      });
    }
  }

  const lodRaw = rawRecipe['lod'];
  if (!isValidLod(lodRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_LOD',
      severity: 'error',
      path: 'lod',
      message: 'O nível de detalhe (LOD) precisa ser 0 (alto), 1 (médio) ou 2 (baixo).',
      hint: 'Defina o campo lod como 0, 1 ou 2.',
    });
  }

  const lockedRaw = rawRecipe['lockedParameters'];
  const lockedParameters: string[] = [];
  if (lockedRaw !== undefined) {
    if (!Array.isArray(lockedRaw)) {
      diagnostics.push({
        code: 'RECIPE_INVALID_LOCKS',
        severity: 'error',
        path: 'lockedParameters',
        message: 'A lista de parâmetros travados (lockedParameters) está mal formatada.',
        hint: 'Forneça uma lista de chaves com namespace (ex.: ["car.lengthMeters"]).',
      });
    } else {
      const validKeys = new Set(schema.map((item) => item.key));
      for (const entry of lockedRaw) {
        if (typeof entry !== 'string' || !validKeys.has(entry)) {
          diagnostics.push({
            code: 'RECIPE_UNKNOWN_LOCK_KEY',
            severity: 'warning',
            path: 'lockedParameters',
            message: `A trava "${String(entry)}" não corresponde a nenhum parâmetro desta família e foi ignorada.`,
          });
        } else if (!lockedParameters.includes(entry)) {
          lockedParameters.push(entry);
        }
      }
    }
  }

  const rawParams = rawRecipe['parameters'];
  const normalizedParams: Record<string, ParameterValue> = {};

  if (!isPlainObject(rawParams)) {
    diagnostics.push({
      code: 'RECIPE_MISSING_PARAMETERS',
      severity: 'error',
      path: 'parameters',
      message: 'A receita não contém o bloco "parameters" com as medidas e opções do objeto.',
      hint: 'Inclua um objeto JSON válido em "parameters" com os valores da família.',
    });
  } else {
    const schemaByKey = new Map<string, ParameterDefinition>(
      schema.map((def) => [def.key, def]),
    );

    for (const unknownKey of Object.keys(rawParams)) {
      if (!schemaByKey.has(unknownKey)) {
        diagnostics.push({
          code: 'PARAM_UNKNOWN_KEY',
          severity: 'warning',
          path: `parameters.${unknownKey}`,
          message: `O parâmetro desconhecido "${unknownKey}" foi ignorado ao carregar a receita.`,
        });
      }
    }

    for (const def of schema) {
      const provided = rawParams[def.key];
      const candidate = provided === undefined ? def.defaultValue : provided;
      const paramError = validateParameterValue(def, candidate, `parameters.${def.key}`);
      if (paramError) {
        diagnostics.push(paramError);
      } else {
        normalizedParams[def.key] = candidate as ParameterValue;
      }
    }

    // Option availability depends on other values, so it is checked once every value is known.
    for (const def of schema) {
      if (def.type === 'bool' && normalizedParams[def.key] === true && !isToggleAvailable(def, normalizedParams)) {
        diagnostics.push({
          code: 'PARAM_TOGGLE_UNAVAILABLE',
          severity: 'error',
          path: `parameters.${def.key}`,
          message: `A opção "${def.label}" não combina com as outras escolhas atuais.`,
          hint: def.unavailableHint ?? 'Desligue esta opção ou mude primeiro o parâmetro que a restringe.',
        });
      }
      if (def.type !== 'enum' && def.type !== 'part') continue;
      const choice = def.choices.find((entry) => entry.value === normalizedParams[def.key]);
      if (choice && !isChoiceAvailable(choice, normalizedParams)) {
        diagnostics.push({
          code: 'PARAM_CHOICE_UNAVAILABLE',
          severity: 'error',
          path: `parameters.${def.key}`,
          message: `A opção "${choice.label}" de "${def.label}" não combina com as outras escolhas atuais.`,
          hint: choice.unavailableHint ?? 'Escolha outra opção ou mude primeiro o parâmetro que a restringe.',
        });
      }
    }
  }

  const hasStructuralErrors = diagnostics.some((diag) => diag.severity === 'error');
  if (!hasStructuralErrors) {
    const semanticDiagnostics = semanticValidator(normalizedParams);
    diagnostics.push(...semanticDiagnostics);
  }

  const isValid = !diagnostics.some((diag) => diag.severity === 'error');
  if (!isValid) {
    return {
      isValid: false,
      diagnostics,
      normalizedRecipe: null,
    };
  }

  const presetId = typeof rawRecipe['presetId'] === 'string' ? rawRecipe['presetId'] : undefined;
  const baseRecipe: AssetRecipe = {
    schemaVersion: expectedSchemaVersion,
    generatorId: expectedGeneratorId,
    generatorVersion: expectedGeneratorVersion,
    seed: rawRecipe['seed'] as string,
    style: styleRaw as ArtisticStyleId,
    lod: lodRaw as AssetLod,
    lockedParameters,
    parameters: normalizedParams,
    ...(presetId !== undefined ? { presetId } : {}),
  };

  return {
    isValid: true,
    diagnostics,
    normalizedRecipe: baseRecipe,
  };
}
