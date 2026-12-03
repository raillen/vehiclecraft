import { createGeneratorRegistry, type FamilyDescriptor } from '../src/generators/registry';
import type { AssetPart, AssetRecipe, AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { CAR_FAMILY_ID } from '../src/model/families/ground/car';
import { VEHICLE_PRESETS, type VehiclePreset } from '../src/model/presets';

export const car: FamilyDescriptor = (() => {
  const family = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
  if (!family) throw new Error('ground.car not registered');
  return family;
})();

export function recipeWith(parameters: ParameterRecord, overrides: Partial<AssetRecipe> = {}): AssetRecipe {
  const base = car.createDefaultRecipe(0);
  return { ...base, ...overrides, parameters: { ...base.parameters, ...parameters } };
}

export function generateValid(recipe: AssetRecipe): AssetResult {
  const validation = car.validateRecipe(recipe);
  if (!validation.normalizedRecipe) throw new Error(`invalid recipe: ${validation.diagnostics.map((d) => d.code).join(', ')}`);
  return car.generate(validation.normalizedRecipe, validation.diagnostics);
}

export function presetRecipe(preset: VehiclePreset, lod: 0 | 1 | 2 = 0): AssetRecipe {
  return recipeWith(preset.parameters, { seed: preset.seed, style: preset.style, lod, presetId: preset.id });
}

export const PRESETS = VEHICLE_PRESETS.filter((preset) => preset.familyId === CAR_FAMILY_ID);

/** FNV-1a over every byte of positions, indices and the part transform: a geometry fingerprint. */
export function hashParts(parts: readonly AssetPart[]): string {
  let hash = 0x811c9dc5;
  const feed = (bytes: Uint8Array): void => {
    for (const byte of bytes) hash = Math.imul(hash ^ byte, 0x01000193);
  };
  for (const part of parts) {
    feed(new TextEncoder().encode(part.partId + JSON.stringify(part.transform)));
    feed(new Uint8Array(part.mesh.positions.buffer, part.mesh.positions.byteOffset, part.mesh.positions.byteLength));
    feed(new Uint8Array(part.mesh.indices.buffer, part.mesh.indices.byteOffset, part.mesh.indices.byteLength));
  }
  return (hash >>> 0).toString(16);
}

export function errorsOf(result: AssetResult): string[] {
  return result.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`);
}
