// Explicit family registry: the only place where a family's model descriptor meets its generator.
import { RECIPE_SCHEMA_VERSION } from '../app-version';
import type { CapabilityModuleSchema } from '../model/assets/composition';
import type { AssetLod, AssetRecipe, AssetResult, Diagnostic, ParameterRecord } from '../model/assets/contract';
import type { ParameterDefinition, ParameterGroupId } from '../model/assets/parameter-schema';
import { validateRecipeEnvelope, type ValidationResult } from '../model/assets/validation';
import {
  CAR_FAMILY_ID,
  CAR_GENERATOR_VERSION,
  CAR_MODULES,
  CAR_PARAMETER_SCHEMA,
  createDefaultCarRecipe,
  normalizeCarParameters,
  validateCarSemantics,
} from '../model/families/ground/car';
import { generateCarAsset } from './ground/car/generate';
import { randomizeRecipeParameters, type RandomizeOutcome } from './shared/randomizer';

export interface RandomizeRequest {
  readonly seed: string;
  readonly group?: ParameterGroupId;
  readonly owner?: string;
}

export interface FamilyDescriptor {
  readonly id: string;
  readonly version: number;
  readonly label: string;
  readonly schema: readonly ParameterDefinition[];
  readonly modules: readonly CapabilityModuleSchema[];
  readonly createDefaultRecipe: (lod?: AssetLod, seed?: string) => AssetRecipe;
  readonly validateRecipe: (rawRecipe: unknown) => ValidationResult;
  readonly validateSemantics: (parameters: ParameterRecord) => readonly Diagnostic[];
  /** Deterministic couplings applied by editing commands before validation (ADR-11). */
  readonly normalizeParameters: (parameters: ParameterRecord) => ParameterRecord;
  readonly randomize: (recipe: AssetRecipe, request: RandomizeRequest) => RandomizeOutcome;
  readonly generate: (recipe: AssetRecipe, extraDiagnostics?: readonly Diagnostic[]) => AssetResult;
}

export interface GeneratorRegistry {
  listFamilies(): readonly FamilyDescriptor[];
  getFamily(familyId: string): FamilyDescriptor | undefined;
}

const CAR_FAMILY: FamilyDescriptor = {
  id: CAR_FAMILY_ID,
  version: CAR_GENERATOR_VERSION,
  label: 'Carro',
  schema: CAR_PARAMETER_SCHEMA,
  modules: CAR_MODULES,
  createDefaultRecipe: createDefaultCarRecipe,
  validateRecipe: (raw) =>
    validateRecipeEnvelope(raw, RECIPE_SCHEMA_VERSION, CAR_FAMILY_ID, CAR_GENERATOR_VERSION, CAR_PARAMETER_SCHEMA, validateCarSemantics),
  validateSemantics: validateCarSemantics,
  normalizeParameters: normalizeCarParameters,
  randomize: (recipe, request) =>
    randomizeRecipeParameters(recipe, CAR_PARAMETER_SCHEMA, validateCarSemantics, normalizeCarParameters, {
      seed: request.seed,
      lockedParameters: recipe.lockedParameters,
      ...(request.group !== undefined ? { group: request.group } : {}),
      ...(request.owner !== undefined ? { owner: request.owner } : {}),
    }),
  generate: generateCarAsset,
};

export function createGeneratorRegistry(): GeneratorRegistry {
  const families = new Map<string, FamilyDescriptor>([[CAR_FAMILY.id, CAR_FAMILY]]);
  return {
    listFamilies: () => Array.from(families.values()),
    getFamily: (familyId) => families.get(familyId),
  };
}
