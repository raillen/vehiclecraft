// Rear opening styles (car.hatchStyle): a liftgate on every tailgate body, a side-hinged door on upright wagons and SUVs,
// and a split tailgate (glass up, lower half down) on closed-roof wagons and SUVs. The rule is restated here on purpose,
// not imported, so a change to the predicate has to be a deliberate change to this test too.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import type { AssetResult, NamedPivot, ParameterRecord } from '../src/model/assets/contract';
import { car, generateValid, recipeWith } from './helpers';

const STYLES = ['liftgate', 'side-swing', 'split'] as const;

function expectedAvailable(style: string, p: ParameterRecord): boolean {
  if (style === 'liftgate') return true;
  const wagonOrSuv = p['car.bodyStyle'] === 'wagon' || p['car.bodyStyle'] === 'suv';
  if (style === 'split') return wagonOrSuv && p['car.roofType'] !== 'convertible-open';
  return wagonOrSuv && p['car.rearShape'] === 'upright';
}

/** A tailgate body with everything but the opening style settled (roof and door couplings already applied). */
function tailgateBody(body: string, rearShape: string, roofType: string): ParameterRecord {
  return car.normalizeParameters({ ...car.createDefaultRecipe(0).parameters, 'car.bodyStyle': body, 'car.doorCount': '3', 'car.rearShape': rearShape, 'car.roofType': roofType });
}

function hatchPivots(result: AssetResult): NamedPivot[] {
  return result.metadata.pivots.filter((pivot) => pivot.role === 'hatch-hinge');
}

function generateStyle(body: 'wagon' | 'suv', style: string, roofType = 'hardtop'): AssetResult {
  const result = generateValid(recipeWith({ ...tailgateBody(body, 'upright', roofType), 'car.hatchStyle': style }));
  assert.deepEqual(result.diagnostics.filter((d) => d.severity === 'error'), []);
  return result;
}

describe('ground.car rear opening styles (car.hatchStyle)', () => {
  it('offers each style only where the body can carry it, with a Portuguese hint on the refusal', () => {
    for (const body of ['hatch', 'wagon', 'suv']) {
      for (const rearShape of ['upright', 'sloped', 'kammback']) {
        for (const roofType of ['hardtop', 'convertible-open']) {
          const settled = tailgateBody(body, rearShape, roofType);
          for (const style of STYLES) {
            const errors = car.validateRecipe(recipeWith({ ...settled, 'car.hatchStyle': style })).diagnostics
              .filter((d) => d.severity === 'error' && d.path === 'parameters.car.hatchStyle');
            const label = `${body}/${rearShape}/${String(settled['car.roofType'])} ${style}`;
            if (expectedAvailable(style, settled)) {
              assert.deepEqual(errors, [], label);
            } else {
              assert.equal(errors[0]?.code, 'PARAM_CHOICE_UNAVAILABLE', label);
              assert.match(errors[0]?.hint ?? '', style === 'split' ? /perua e SUV de teto fechado/ : /perua e SUV com traseira vertical/, label);
            }
          }
        }
      }
    }
  });

  it('couples an impossible style back to the liftgate, after the roof has settled', () => {
    const normalize = (extra: ParameterRecord): unknown => car.normalizeParameters({ ...car.createDefaultRecipe(0).parameters, ...extra })['car.hatchStyle'];
    assert.equal(normalize({ 'car.bodyStyle': 'hatch', 'car.hatchStyle': 'split' }), 'liftgate');
    assert.equal(normalize({ 'car.bodyStyle': 'wagon', 'car.rearShape': 'sloped', 'car.hatchStyle': 'side-swing' }), 'liftgate');
    // An open-roof SUV has no roof for the glass half to hinge on.
    assert.equal(normalize({ 'car.bodyStyle': 'suv', 'car.doorCount': '3', 'car.roofType': 'convertible-open', 'car.hatchStyle': 'split' }), 'liftgate');
    assert.equal(normalize({ 'car.bodyStyle': 'suv', 'car.rearShape': 'upright', 'car.hatchStyle': 'side-swing' }), 'side-swing');
  });

  it('is a command: an impossible card falls back to the liftgate, an unknown one is refused, a possible one is applied', () => {
    const agent = createStudioAgent();
    // The default car is a hatch: the split card is greyed out in the UI, and through the command it falls back.
    assert.ok(agent.registry.dispatch('part.select', { key: 'car.hatchStyle', value: 'split' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.hatchStyle'], 'liftgate');
    const before = agent.getSnapshot();
    const unknown = agent.registry.dispatch('part.select', { key: 'car.hatchStyle', value: 'gullwing' });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.diagnostics[0]?.code, 'PART_CHOICE_UNKNOWN');
    assert.equal(agent.getSnapshot().asset, before.asset, 'the last valid asset stays');
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.perua' }).ok);
    assert.ok(agent.registry.dispatch('part.select', { key: 'car.hatchStyle', value: 'split' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.hatchStyle'], 'split');
    assert.ok(agent.getSnapshot().asset.metadata.pivots.some((pivot) => pivot.id === 'hatch-lower'));
  });

  it('liftgate: one lid hinged at the roof, swinging up', () => {
    const [pivot, ...rest] = hatchPivots(generateStyle('wagon', 'liftgate'));
    assert.equal(rest.length, 0);
    assert.deepEqual(pivot?.axis, [1, 0, 0]);
    assert.deepEqual(pivot?.limits, [0, 82]);
  });

  it('side-swing: one door hinged on the right rear corner, along a rising axis', () => {
    const [pivot, ...rest] = hatchPivots(generateStyle('suv', 'side-swing'));
    assert.equal(rest.length, 0);
    assert.ok(pivot && pivot.origin[0] < 0, 'hinge on the right side (-x)');
    assert.ok(pivot && pivot.axis[1] > 0.5, 'the hinge line rises with the rear face');
    assert.ok(pivot && Math.abs(Math.hypot(...pivot.axis) - 1) < 1e-6, 'unit axis');
    assert.deepEqual(pivot?.limits, [0, 95]);
  });

  it('split: the glass half lifts on the roof, the lower half drops; the rear bar and the panel plate ride the lower half', () => {
    for (const body of ['wagon', 'suv'] as const) {
      const result = generateStyle(body, 'split');
      const pivots = hatchPivots(result);
      assert.deepEqual(pivots.map((pivot) => pivot.id).sort(), ['hatch', 'hatch-lower'], body);
      const upper = pivots.find((pivot) => pivot.id === 'hatch');
      const lower = pivots.find((pivot) => pivot.id === 'hatch-lower');
      assert.deepEqual(upper?.axis, [1, 0, 0]);
      assert.deepEqual(lower?.axis, [-1, 0, 0]);
      assert.deepEqual(lower?.limits, [0, 90]);
      assert.ok(upper && lower && lower.origin[1] < upper.origin[1], 'the lower hinge sits below the roof hinge');
      const partIds = new Set(result.parts.map((part) => part.partId));
      for (const pivot of result.metadata.pivots) for (const id of pivot.partIds) assert.ok(partIds.has(id), `${pivot.id} → ${id}`);
      assert.ok(lower && lower.partIds.length > 0 && upper && upper.partIds.length > 0, 'both halves carry parts');
      const lowerParts = new Set(lower?.partIds);
      for (const id of upper?.partIds ?? []) assert.ok(!lowerParts.has(id), `${id} rides one half only`);
      // Whatever rides a lid from the lower panel (the plate on the panel, the rear light bar) rides the lower half.
      for (const id of [...partIds].filter((partId) => partId.startsWith('body.plate-rear') || partId.includes('tail-bar'))) {
        assert.ok(!upper?.partIds.includes(id), `${id} does not swing up with the glass`);
      }
    }
  });

  it('every style keeps the rear_open clip and leaves the default liftgate untouched', () => {
    for (const style of STYLES) {
      const result = generateStyle('wagon', style);
      assert.ok(result.metadata.animations.some((clip) => clip.name === 'rear_open'), style);
    }
    const plain = generateValid(recipeWith(tailgateBody('wagon', 'upright', 'hardtop')));
    const liftgate = generateStyle('wagon', 'liftgate');
    assert.deepEqual(hatchPivots(plain), hatchPivots(liftgate), 'liftgate is the default');
  });
});
