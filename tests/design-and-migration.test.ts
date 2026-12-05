// Regression tests for the v0.4 body redesign (docs/IMPLEMENTATION_PLAN.md, dossier Apêndices B/C), the recipe
// migration between generator versions (decision D1) and the materials ported from GLSL Studies in v0.4.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { bakeMaterialMaps, type TextureBakeInput } from '../src/core/materials/texture-recipes';
import { halfWidthAt, lowerTopAt } from '../src/generators/ground/car/sections';
import { CAR_GENERATOR_VERSION, computeCarLayout } from '../src/model/families/ground/car';
import { car, PRESETS, recipeWith } from './helpers';

/** Two-box presets the dossier anchors (Uno, Golf, GR Yaris, sedans, wagon, SUV): stylized ones are excluded. */
const ANCHORED = PRESETS.filter((preset) => !['car.formula-1', 'car.pioneiro-1900', 'car.tuner-rx7', 'car.eletrico-urbano'].includes(preset.id));

describe('body proportions (dossier Apêndice C.2)', () => {
  it('puts the windshield base at 24–36 % of the length and the hood edge at 52–70 % of the height', () => {
    for (const preset of ANCHORED) {
      const layout = computeCarLayout(recipeWith(preset.parameters).parameters);
      const length = layout.zNose - layout.zTail;
      const cowl = (layout.zNose - layout.zCowl) / length;
      assert.ok(cowl >= 0.24 && cowl <= 0.36, `${preset.id}: cowl at ${(cowl * 100).toFixed(1)} % of the length`);
      const hood = layout.yHoodFront / layout.yRoof;
      assert.ok(hood >= 0.52 && hood <= 0.7, `${preset.id}: hood edge at ${(hood * 100).toFixed(1)} % of the height`);
    }
  });

  it('bows the nose in plan: the flat front is narrower than the body and widens monotonically rearward', () => {
    const layout = computeCarLayout(recipeWith({ 'car.noseShape': 'rounded', 'car.era': 'modern' }).parameters);
    const front = halfWidthAt(layout, layout.zNose, 0);
    assert.ok(front < layout.halfWidth * 0.62, `flat front half width ${front.toFixed(3)} m is too wide`);
    let previous = front;
    for (let k = 1; k <= 20; k += 1) {
      const width = halfWidthAt(layout, layout.zNose - (layout.noseCornerRadius * k) / 20, 0);
      assert.ok(width >= previous - 1e-9, 'plan outline must widen going rearward');
      previous = width;
    }
  });

  it('rolls the hood into a leaning fascia instead of a vertical wall', () => {
    const layout = computeCarLayout(recipeWith({ 'car.noseShape': 'rounded' }).parameters);
    const atEdge = lowerTopAt(layout, layout.zHoodEnd);
    const atNose = lowerTopAt(layout, layout.zNose);
    assert.ok(atEdge - atNose > 0.05, `nose roll drops only ${(atEdge - atNose).toFixed(3)} m`);
  });
});

describe('recipe migration between generator versions', () => {
  const importJson = (recipe: unknown) => {
    const agent = createStudioAgent();
    return { agent, result: agent.registry.dispatch('recipe.import', { json: JSON.stringify(recipe) }) };
  };

  it('upgrades an older ground.car recipe, fills new keys with defaults and warns', () => {
    const current = car.createDefaultRecipe(0);
    const { 'car.dashToAxleMeters': _dropped, ...older } = current.parameters;
    const { agent, result } = importJson({ ...current, generatorVersion: CAR_GENERATOR_VERSION - 1, parameters: older });
    assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
    const warning = result.diagnostics.find((diagnostic) => diagnostic.code === 'RECIPE_MIGRATED');
    assert.ok(warning && warning.severity === 'warning');
    assert.deepEqual(warning.relatedPaths, ['car.dashToAxleMeters']);
    assert.equal(agent.getSnapshot().recipe.generatorVersion, CAR_GENERATOR_VERSION);
    assert.equal(agent.getSnapshot().recipe.parameters['car.dashToAxleMeters'], current.parameters['car.dashToAxleMeters']);
  });

  it('still rejects recipes from a newer generator', () => {
    const { result } = importJson({ ...car.createDefaultRecipe(0), generatorVersion: CAR_GENERATOR_VERSION + 1 });
    assert.equal(result.ok, false);
    assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === 'RECIPE_GENERATOR_VERSION_MISMATCH'));
  });
});

describe('materials ported in v0.4 (GLSL Studies)', () => {
  const metal: TextureBakeInput = {
    recipe: 'turned-metal', variant: '', baseColor: '#6a6d72', wear: 0, dirt: 0, rust: 0, seed: 77,
    resolution: 32, quantizeRgb555: false, saturation: 1, roughness: 0.45, metalness: 0.85, paint: null, zone: 'detail',
  };
  const average = (data: Uint8ClampedArray, channel: number): number => {
    let sum = 0;
    for (let i = channel; i < data.length; i += 4) sum += data[i] ?? 0;
    return sum / (data.length / 4) / 255;
  };

  it('cast-iron discs are matte and less metallic than plain turned metal (metals/05)', () => {
    const plain = bakeMaterialMaps(metal);
    const iron = bakeMaterialMaps({ ...metal, variant: 'cast-iron' });
    assert.deepEqual(iron.baseColor.data, bakeMaterialMaps({ ...metal, variant: 'cast-iron' }).baseColor.data);
    assert.ok(average(iron.metallicRoughness.data, 1) > average(plain.metallicRoughness.data, 1) + 0.15, 'cast iron must be rougher');
    assert.ok(average(iron.metallicRoughness.data, 2) < 0.65, 'cast iron must be only partly metallic');
  });

  it('heat-tint exhaust tips shift color along the profile (thermal/02)', () => {
    const plain = bakeMaterialMaps({ ...metal, baseColor: '#c8ccd2' });
    const tinted = bakeMaterialMaps({ ...metal, baseColor: '#c8ccd2', variant: 'heat-tint' });
    assert.notDeepEqual(tinted.baseColor.data, plain.baseColor.data);
    // Blue channel drops relative to red in the straw/bronze band.
    const ratio = (data: Uint8ClampedArray): number => average(data, 0) / Math.max(1e-6, average(data, 2));
    assert.ok(ratio(tinted.baseColor.data) > ratio(plain.baseColor.data), 'oxide band must warm the color');
  });

  it('road dust leaves rain-washed channels: dusty rows are not uniform across U (wear/09)', () => {
    const paint: TextureBakeInput = { ...metal, recipe: 'paint', variant: 'solid', baseColor: '#1d3f8a', roughness: 0.3, metalness: 0, dirt: 1, resolution: 128, zone: 'lower' };
    const image = bakeMaterialMaps(paint).baseColor;
    const row = 6; // near V 0 (sills), where dust is thickest
    const values: number[] = [];
    for (let x = 0; x < image.width; x += 1) values.push(image.data[(row * image.width + x) * 4 + 2] ?? 0);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const brighter = values.filter((value) => value > mean + 18).length;
    assert.ok(brighter >= 2, 'expected washed channels revealing the blue paint under the dust');
  });
});
