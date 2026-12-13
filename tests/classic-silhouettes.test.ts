// ADR-20 classic silhouettes: roof arch, pontoon fenders and their lamps, normalization and the coupé segment.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { offerSockets } from '../src/generators/ground/car/sockets';
import { roofCornerHeights } from '../src/generators/ground/car/sections';
import { classifyProportionSegment, computeCarLayout, normalizeCarParameters } from '../src/model/families/ground/car';
import { generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

const fusca = presetRecipe(PRESETS.find((preset) => preset.id === 'car.fusca')!);

describe('classic silhouettes (ADR-20)', () => {
  it('a roof arch lowers both roof corners and leaves the apex', () => {
    const flat = computeCarLayout(recipeWith({ 'car.roofArchPct': 0 }).parameters);
    const arched = computeCarLayout(recipeWith({ 'car.roofArchPct': 100 }).parameters);
    assert.equal(arched.yRoof, flat.yRoof);
    assert.ok(roofCornerHeights(arched).front < roofCornerHeights(flat).front);
    assert.ok(roofCornerHeights(arched).rear < roofCornerHeights(flat).rear);
  });

  it('pontoon fenders add fenders and running boards outside a narrowed body', () => {
    const layout = computeCarLayout(fusca.parameters);
    assert.equal(layout.fenderStyle, 'pontoon');
    assert.ok(layout.halfWidth < layout.fenderHalfWidth);
    const ids = generateValid(fusca).parts.map((part) => part.partId);
    for (const id of ['body.fenders', 'body.running-boards', 'body.running-board-trim']) assert.ok(ids.includes(id), id);
    assert.ok(!generateValid(recipeWith({})).parts.some((part) => part.partId === 'body.fenders'));
  });

  it('pontoon lamps sit proud on the fenders, outside the narrowed body', () => {
    const layout = computeCarLayout(fusca.parameters);
    const lamps = offerSockets(layout, 0.14).lamps.filter((lamp) => lamp.role === 'headlamp' || lamp.role === 'taillamp');
    assert.equal(lamps.length, 4);
    for (const lamp of lamps) {
      assert.equal(lamp.flush, false, lamp.id);
      assert.ok(Math.abs(lamp.position[0]) > layout.halfWidth - 0.02, lamp.id);
    }
  });

  it('normalizes shapes a body cannot have', () => {
    const wagon = normalizeCarParameters(recipeWith({ 'car.bodyStyle': 'wagon', 'car.rearShape': 'fastback', 'car.fenderStyle': 'pontoon' }).parameters);
    assert.equal(wagon['car.rearShape'], 'sloped');
    assert.equal(wagon['car.fenderStyle'], 'integrated');
  });

  it('a low narrow hatch is a city car, a low wide one a coupé', () => {
    const low = { 'car.bodyStyle': 'hatch', 'car.heightMeters': 1.36, 'car.lengthMeters': 3.7 };
    assert.equal(classifyProportionSegment(recipeWith({ ...low, 'car.widthMeters': 1.57 }).parameters), 'hatch-city');
    assert.equal(classifyProportionSegment(recipeWith({ ...low, 'car.widthMeters': 1.8 }).parameters), 'coupe-sport');
  });
});
