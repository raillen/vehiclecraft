// `powertrain.engineLayout` (powertrain v7, ADR-22): the arrangement table, the parameter, and the layout each preset carries.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateParameterValue } from '../src/model/assets/validation';
import { CAR_GENERATOR_VERSION, normalizeCarParameters } from '../src/model/families/ground/car';
import { POWERTRAIN_MODULE, POWERTRAIN_MODULE_VERSION } from '../src/model/modules/powertrain';
import {
  DEFAULT_ENGINE_LAYOUT,
  ENGINE_LAYOUT_IDS,
  ENGINE_LAYOUTS,
  FOUR_STROKE_CYCLE_DEGREES,
  firingIntervalsDegrees,
  ignitionFrequencyHertz,
  isEngineLayoutId,
} from '../src/model/powertrain/engine-layouts';
import { car, PRESETS, presetRecipe, recipeWith } from './helpers';

const ALL_LAYOUTS = ENGINE_LAYOUT_IDS.map((id) => ENGINE_LAYOUTS[id]);
const MINIMUM_LAYOUTS_REQUIRED = ['i3', 'i4', 'i6', 'boxer-4', 'boxer-6', 'v6', 'v10', 'v12'] as const;

/** One row per preset: the layout of the real car it stands for. The sheet `ground.car.md` quotes the same table with its sources. */
const EXPECTED_ENGINE_LAYOUT: Readonly<Record<string, string>> = {
  'car.base': 'i4',
  'car.evo-sedan': 'i4',
  'car.popular-classico': 'i4',
  'car.fusca': 'boxer-4',
  'car.mini-classico': 'i4',
  'car.peugeot-205': 'i4',
  'car.opala': 'i6',
  'car.gol-bolinha': 'i4',
  'car.ka-classico': 'i4',
  'car.peugeot-206': 'i4',
  'car.mini-moderno': 'i4',
  'car.compacto-moderno': 'i4',
  'car.hot-hatch': 'i3',
  'car.tuner-rx7': 'rotary-2',
  'car.skyline-r34': 'i6',
  'car.conversivel-roadster': 'i6',
  'car.eletrico-urbano': 'i4',
  'car.aventureiro': 'i4',
  'car.sedan-familiar': 'i4',
  'car.cupe-classico': 'v8-cross-plane',
  'car.perua': 'v8-cross-plane',
  'car.suv-urbano': 'i3',
  'car.picape-cabine-dupla': 'i4',
  'car.picape-trabalho': 'i4',
  'car.envelopado': 'i4',
  'car.formula-1': 'v6',
  'car.pioneiro-1900': 'i4',
  'car.retro-ps1': 'i4',
  'car.abandonado': 'i4',
};

describe('the engine layout table', () => {
  it('covers every layout the module offers, the minimum set of the brief and both V8 crankshafts', () => {
    assert.deepEqual(Object.keys(ENGINE_LAYOUTS).sort(), [...ENGINE_LAYOUT_IDS].sort());
    for (const required of MINIMUM_LAYOUTS_REQUIRED) assert.ok(ENGINE_LAYOUTS[required], required);
    assert.equal(ENGINE_LAYOUTS['v8-cross-plane'].crankshaftType, 'cross-plane');
    assert.equal(ENGINE_LAYOUTS['v8-flat-plane'].crankshaftType, 'flat-plane');
  });

  for (const layout of ALL_LAYOUTS) {
    describe(layout.id, () => {
      it('has intervals that sum to the 720° four-stroke cycle', () => {
        const intervals = firingIntervalsDegrees(layout);
        assert.equal(intervals.length, layout.firingEvents.length);
        assert.ok(intervals.every((interval) => interval > 0));
        assert.ok(Math.abs(intervals.reduce((sum, interval) => sum + interval, 0) - FOUR_STROKE_CYCLE_DEGREES) < 1e-9);
      });

      it('ignites every cylinder once per cycle (every rotor twice on the rotary), in ascending angles inside the cycle', () => {
        const eventsPerCylinder = layout.arrangement === 'rotary' ? 2 : 1;
        assert.equal(layout.firingEvents.length, layout.cylinderCount * eventsPerCylinder);
        for (let cylinder = 1; cylinder <= layout.cylinderCount; cylinder += 1) {
          assert.equal(layout.firingEvents.filter((event) => event.cylinder === cylinder).length, eventsPerCylinder, `cylinder ${cylinder}`);
        }
        const angles = layout.firingEvents.map((event) => event.angleDegrees);
        assert.equal(angles[0], 0);
        assert.ok(angles.every((angle, index) => angle >= 0 && angle < FOUR_STROKE_CYCLE_DEGREES && (index === 0 || angle > (angles[index - 1] ?? 0))));
      });

      it('splits its exhaust events across the banks it declares, evenly', () => {
        const eventsPerBank = Array.from({ length: layout.bankCount }, (_, bank) => layout.firingEvents.filter((event) => event.bank === bank).length);
        assert.ok(layout.firingEvents.every((event) => event.bank >= 0 && event.bank < layout.bankCount));
        assert.ok(eventsPerBank.every((count) => count === layout.firingEvents.length / layout.bankCount), `${layout.id}: ${eventsPerBank.join('/')}`);
        assert.equal(layout.bankAngleDegrees === null, layout.bankCount === 1);
      });

      it('ignites at rpm / 60 × cylinders / 2 per second', () => {
        for (const revolutionsPerMinute of [900, 3000, 6000]) {
          const expected = layout.arrangement === 'rotary' ? (layout.cylinderCount * revolutionsPerMinute) / 60 : (revolutionsPerMinute / 60) * (layout.cylinderCount / 2);
          assert.ok(Math.abs(ignitionFrequencyHertz(layout, revolutionsPerMinute) - expected) < 1e-9, `${layout.id} @ ${revolutionsPerMinute}`);
        }
      });
    });
  }

  it('keeps the two V8 apart by what the ear hears: even intervals, but the cross-plane fires one bank twice in a row', () => {
    const banksOf = (id: 'v8-cross-plane' | 'v8-flat-plane'): string => ENGINE_LAYOUTS[id].firingEvents.map((event) => event.bank).join('');
    assert.equal(banksOf('v8-flat-plane'), '01010101');
    assert.equal(banksOf('v8-cross-plane'), '01011010');
    assert.deepEqual(new Set(firingIntervalsDegrees(ENGINE_LAYOUTS['v8-cross-plane'])), new Set([90]));
  });

  it('recognises only its own ids', () => {
    assert.ok(isEngineLayoutId('v12'));
    for (const invalid of ['v16', '', 'V8', undefined, 8, null]) assert.equal(isEngineLayoutId(invalid), false, String(invalid));
  });
});

describe('the powertrain.engineLayout parameter', () => {
  const definition = POWERTRAIN_MODULE.schema.find((candidate) => candidate.key === 'powertrain.engineLayout');

  it('is a part card per layout with an SVG icon, never a dropdown, and bumps the module to v7', () => {
    assert.equal(POWERTRAIN_MODULE_VERSION, 7);
    assert.ok(definition && definition.type === 'part');
    assert.deepEqual(definition.choices.map((choice) => choice.value), [...ENGINE_LAYOUT_IDS]);
    assert.ok(definition.choices.every((choice) => choice.icon === `engine-layout-${choice.value}`));
    assert.equal(definition.defaultValue, DEFAULT_ENGINE_LAYOUT);
  });

  it('is hidden on an electric car and offered on every other powertrain, from the data and not from the UI', () => {
    assert.ok(definition && definition.type === 'part');
    assert.ok(definition.visibleWhen);
    assert.equal(definition.visibleWhen({ 'powertrain.type': 'electric' }), false);
    for (const type of ['combustion', 'hybrid']) assert.equal(definition.visibleWhen({ 'powertrain.type': type }), true, type);
  });

  it('is composed into the car and validates every layout, rejecting an unknown one with a Portuguese hint', () => {
    const composed = car.schema.find((candidate) => candidate.key === 'powertrain.engineLayout');
    assert.ok(composed);
    for (const id of ENGINE_LAYOUT_IDS) assert.equal(validateParameterValue(composed, id, 'parameters.powertrain.engineLayout'), null, id);
    assert.ok(validateParameterValue(composed, 'v16', 'parameters.powertrain.engineLayout'));
    assert.equal(CAR_GENERATOR_VERSION, 21);
  });

  it('pins the layout to the default while the car is electric, so the hidden control never leaves a stale value', () => {
    const electric = normalizeCarParameters(recipeWith({ 'powertrain.type': 'electric', 'powertrain.engineLayout': 'v12' }).parameters);
    assert.equal(electric['powertrain.engineLayout'], DEFAULT_ENGINE_LAYOUT);
    const combustion = normalizeCarParameters(recipeWith({ 'powertrain.type': 'combustion', 'powertrain.engineLayout': 'v12' }).parameters);
    assert.equal(combustion['powertrain.engineLayout'], 'v12');
  });
});

describe('the layout of each preset follows its real car', () => {
  it('lists every car preset', () => {
    assert.deepEqual(Object.keys(EXPECTED_ENGINE_LAYOUT).sort(), PRESETS.map((preset) => preset.id).sort());
  });

  for (const preset of PRESETS) {
    it(`${preset.id} carries ${EXPECTED_ENGINE_LAYOUT[preset.id]}`, () => {
      assert.equal(presetRecipe(preset).parameters['powertrain.engineLayout'], EXPECTED_ENGINE_LAYOUT[preset.id]);
    });
  }

  it('gives the Fusca its air-cooled boxer-four', () => {
    const fusca = PRESETS.find((preset) => preset.id === 'car.fusca');
    assert.ok(fusca);
    assert.equal(presetRecipe(fusca).parameters['powertrain.engineLayout'], 'boxer-4');
  });
});
