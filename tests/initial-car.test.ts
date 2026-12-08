// The studio opens on the Lancer Evolution-style sedan, with clean paint.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { INITIAL_PRESET_ID } from '../src/model/presets';

describe('initial car', () => {
  const { recipe, asset } = createStudioAgent().getSnapshot();

  it('is the Evolution-style sports sedan preset', () => {
    assert.equal(INITIAL_PRESET_ID, 'car.evo-sedan');
    assert.equal(recipe.presetId, INITIAL_PRESET_ID);
    assert.equal(recipe.parameters['car.bodyStyle'], 'sedan');
    assert.equal(recipe.parameters['car.doorCount'], '4');
    assert.equal(recipe.parameters['car.spoiler'], 'gt-wing');
    assert.ok(Math.abs(asset.metadata.dimensions[2] - 4.51) < 0.25, `length ${asset.metadata.dimensions[2]}`);
  });

  it('has no dirt, wear or rust and generates without errors', () => {
    for (const key of ['base.wear', 'base.dirt', 'base.rust']) assert.equal(recipe.parameters[key], 0, key);
    assert.equal(asset.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length, 0);
  });

  it('can be replaced by the base car like any other preset', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('preset.apply', { presetId: 'car.base' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['car.bodyStyle'], 'hatch');
  });
});
