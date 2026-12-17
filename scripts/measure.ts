// Baseline numbers (IMPLEMENTATION_PLAN 0.4): bake time per material preset at 512 px, GLB size of the default car
// and triangles per LOD for every preset. Usage: npx tsx scripts/measure.ts [--resolution 512]
import { performance } from 'node:perf_hooks';
import { bakeMaterialMaps, createTextureBakeInput } from '../src/core/materials/texture-recipes';
import { exportAssetToGlb } from '../src/export/glb';
import { createGeneratorRegistry } from '../src/generators/registry';
import type { AssetRecipe, PartMaterialSpec } from '../src/model/assets/contract';
import { CAR_FAMILY_ID } from '../src/model/families/ground/car';
import { loadSolidKernel } from '../src/generators/shared/solid';
import { VEHICLE_PRESETS } from '../src/model/presets';

await loadSolidKernel();

const resolutionArg = process.argv.indexOf('--resolution');
const resolution = resolutionArg >= 0 ? Number(process.argv[resolutionArg + 1]) : 512;

const family = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
if (!family) throw new Error('ground.car not registered');

function generate(recipe: AssetRecipe) {
  const validation = family!.validateRecipe(recipe);
  if (!validation.normalizedRecipe) throw new Error(validation.diagnostics.map((d) => d.code).join(', '));
  return family!.generate(validation.normalizedRecipe, validation.diagnostics);
}

const triangles = (recipe: AssetRecipe): number => generate(recipe).parts.reduce((sum, part) => sum + part.mesh.indices.length / 3, 0);

console.log('# Triângulos por LOD (orçamento 80000 / 20000 / 10000)');
for (const preset of VEHICLE_PRESETS.filter((entry) => entry.familyId === CAR_FAMILY_ID)) {
  const base = family.createDefaultRecipe(0);
  const counts = ([0, 1, 2] as const).map((lod) =>
    triangles({ ...base, seed: preset.seed, style: preset.style, lod, presetId: preset.id, parameters: { ...base.parameters, ...preset.parameters } }),
  );
  console.log(`${preset.id.padEnd(28)} ${counts.map((count) => String(count).padStart(6)).join(' ')}`);
}

const asset = generate(family.createDefaultRecipe(0));
const glbStart = performance.now();
const glb = exportAssetToGlb(asset);
console.log(`\n# GLB do carro padrão: ${(glb.byteLength / 1024 / 1024).toFixed(2)} MB em ${(performance.now() - glbStart).toFixed(0)} ms`);

console.log(`\n# Bake por material (${resolution} px, 3 mapas, maior entre as peças do carro padrão)`);
const slowest = new Map<string, number>();
const seen = new Set<string>();
for (const part of asset.parts) {
  const material: PartMaterialSpec = part.material;
  const input = { ...createTextureBakeInput(material, asset.recipe.style), resolution };
  const key = JSON.stringify([material.preset, input.variant, input.paint?.finish]);
  if (seen.has(key) || material.texture === 'flat') continue;
  seen.add(key);
  const start = performance.now();
  bakeMaterialMaps(input);
  const elapsed = performance.now() - start;
  slowest.set(material.preset, Math.max(slowest.get(material.preset) ?? 0, elapsed));
}
for (const [preset, ms] of [...slowest].sort((a, b) => b[1] - a[1])) console.log(`${preset.padEnd(20)} ${ms.toFixed(0).padStart(5)} ms`);
