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

/** Side doors per body style: tailgate bodies count the lid (3/5), trunk bodies do not (2/4). */
export const BODY_DOORS = { hatch: '5', sedan: '4', wagon: '5', suv: '5', pickup: '2' } as const;
export type BodyStyleId = keyof typeof BODY_DOORS;
export const BODY_STYLES = Object.keys(BODY_DOORS) as BodyStyleId[];

/** Plan-taper extremes (ADR-14): the deepest teardrop the parameters allow, and the straightest sides (standard taper eased). */
export const TAPER_EXTREMES: readonly ParameterRecord[] = [
  { 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 },
  { 'car.noseTaperPct': -2, 'car.tailTaperPct': -1 },
];

/** Fender arch offset extremes (ADR-14, DrivAerNet E): the widest flare the parameter allows, and the deepest tuck. */
export const FLARE_EXTREMES: readonly ParameterRecord[] = [{ 'car.archFlareMeters': 0.055 }, { 'car.archFlareMeters': -0.025 }];

/**
 * Recipes the fitment detectors run on: every preset, each preset with the deepest teardrop, each of the five bodies at
 * both taper extremes, and each body with both fender offset extremes under both tapers (the offset reaches the nose and
 * the tail, so lamps, bumpers and the tail all follow it). Detectors written for presets therefore also cover the
 * plan-taper and fender-offset parameters.
 */
export const DETECTOR_SCENARIOS: readonly { name: string; recipe: AssetRecipe }[] = [
  ...PRESETS.map((preset) => ({ name: preset.id, recipe: presetRecipe(preset, 0) })),
  ...PRESETS.map((preset) => {
    const recipe = presetRecipe(preset, 0);
    return { name: `${preset.id}+teardrop`, recipe: { ...recipe, parameters: { ...recipe.parameters, ...TAPER_EXTREMES[0] } } };
  }),
  ...BODY_STYLES.flatMap((style) =>
    TAPER_EXTREMES.map((extreme, index) => ({
      name: `${style}${index === 0 ? '+teardrop' : '+straight'}`,
      recipe: recipeWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], ...extreme }),
    })),
  ),
  ...BODY_STYLES.flatMap((style) =>
    FLARE_EXTREMES.flatMap((flare, flareIndex) =>
      TAPER_EXTREMES.map((taper, taperIndex) => ({
        name: `${style}${flareIndex === 0 ? '+flare' : '+tuck'}${taperIndex === 0 ? '+teardrop' : '+straight'}`,
        recipe: recipeWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], ...flare, ...taper }),
      })),
    ),
  ),
];

/** A point just inside a counter-clockwise ring (positive shoelace in X-east/Z-south): off the middle of its longest edge. */
export function pointInsideRing(ring: readonly (readonly [number, number])[], inset = 0.2): [number, number] {
  const edges = ring.map((start, index) => ({ start, end: ring[(index + 1) % ring.length] ?? start }));
  const { start, end } = edges.reduce((best, edge) => (Math.hypot(edge.end[0] - edge.start[0], edge.end[1] - edge.start[1]) > Math.hypot(best.end[0] - best.start[0], best.end[1] - best.start[1]) ? edge : best));
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  // The interior lies to the left of each edge, along (-dz, dx).
  return [(start[0] + end[0]) / 2 - ((end[1] - start[1]) / length) * inset, (start[1] + end[1]) / 2 + ((end[0] - start[0]) / length) * inset];
}
