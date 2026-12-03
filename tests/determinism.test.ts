// Determinism and sub-seed isolation (FOUNDATION §Sub-seeds, ADR-01).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetPart } from '../src/model/assets/contract';
import { car, generateValid, hashParts, recipeWith } from './helpers';

const byOwner = (parts: readonly AssetPart[], owner: string): AssetPart[] => parts.filter((part) => part.ownerModule === owner);
const textureSeeds = (parts: readonly AssetPart[]): number[] => parts.map((part) => part.material.textureSeed);

describe('determinism', () => {
  it('same recipe and seed → identical geometry and materials, for every LOD', () => {
    for (const lod of [0, 1, 2] as const) {
      const a = generateValid(recipeWith({}, { lod, seed: 'det-a' }));
      const b = generateValid(recipeWith({}, { lod, seed: 'det-a' }));
      assert.equal(hashParts(a.parts), hashParts(b.parts));
      assert.deepEqual(a.parts.map((part) => part.material), b.parts.map((part) => part.material));
    }
  });

  it('the seed only drives texture noise, never geometry, unless parameters are randomized', () => {
    const a = generateValid(recipeWith({}, { seed: 'seed-one' }));
    const b = generateValid(recipeWith({}, { seed: 'seed-two' }));
    assert.equal(hashParts(a.parts), hashParts(b.parts));
    assert.notDeepEqual(textureSeeds(a.parts), textureSeeds(b.parts));
  });
});

describe('sub-seed isolation', () => {
  it('changing a lights parameter never changes wheels, glazing or body geometry or texture seeds', () => {
    const a = generateValid(recipeWith({ 'lights.headlampShape': 'round' }));
    const b = generateValid(recipeWith({ 'lights.headlampShape': 'swept', 'lights.taillampShape': 'round', 'lights.fogLamps': true }));
    for (const owner of ['wheel-set', 'glazing', 'ground.car', 'powertrain']) {
      assert.equal(hashParts(byOwner(a.parts, owner)), hashParts(byOwner(b.parts, owner)), owner);
      assert.deepEqual(textureSeeds(byOwner(a.parts, owner)), textureSeeds(byOwner(b.parts, owner)), owner);
    }
    assert.notEqual(hashParts(byOwner(a.parts, 'lights')), hashParts(byOwner(b.parts, 'lights')));
  });

  it('changing the rim style never changes lights or glazing', () => {
    const a = generateValid(recipeWith({ 'wheels.rimStyle': 'steel-plain' }));
    const b = generateValid(recipeWith({ 'wheels.rimStyle': 'mesh', 'wheels.treadPattern': 'slick' }));
    for (const owner of ['lights', 'glazing', 'ground.car']) {
      assert.equal(hashParts(byOwner(a.parts, owner)), hashParts(byOwner(b.parts, owner)), owner);
    }
  });

  it('randomizing one owner layer only touches that layer', () => {
    const recipe = car.createDefaultRecipe();
    const outcome = car.randomize(recipe, { seed: 'only-lights', owner: 'lights' });
    assert.ok(outcome.ok);
    for (const [key, value] of Object.entries(outcome.parameters)) {
      if (!key.startsWith('lights.')) assert.equal(value, recipe.parameters[key], key);
    }
  });

  it('a key draws the same value whether or not another module is locked (per-key sub-seeds)', () => {
    const recipe = car.createDefaultRecipe();
    const lightsKeys = car.schema.filter((definition) => definition.owner === 'lights').map((definition) => definition.key);
    const free = car.randomize(recipe, { seed: 'iso', owner: 'wheel-set' });
    const lockedLights = car.randomize({ ...recipe, lockedParameters: lightsKeys }, { seed: 'iso', owner: 'wheel-set' });
    assert.ok(free.ok && lockedLights.ok);
    for (const definition of car.schema.filter((candidate) => candidate.owner === 'wheel-set')) {
      assert.equal(free.parameters[definition.key], lockedLights.parameters[definition.key], definition.key);
    }
  });

  it('full randomization is deterministic, respects locks and stays valid', () => {
    const recipe = { ...car.createDefaultRecipe(), lockedParameters: ['car.lengthMeters'] };
    let successes = 0;
    for (let k = 0; k < 40; k += 1) {
      const first = car.randomize(recipe, { seed: `rand-${k}` });
      const second = car.randomize(recipe, { seed: `rand-${k}` });
      assert.deepEqual(first, second);
      if (!first.ok) continue;
      successes += 1;
      assert.equal(first.parameters['car.lengthMeters'], recipe.parameters['car.lengthMeters']);
      const result = generateValid({ ...recipe, seed: `rand-${k}`, parameters: first.parameters });
      assert.deepEqual(result.diagnostics.filter((d) => d.severity === 'error'), [], `seed rand-${k}`);
    }
    assert.ok(successes >= 36, `only ${successes}/40 randomizations satisfied the constraints`);
  });
});
