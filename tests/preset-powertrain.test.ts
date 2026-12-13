// The powertrain choice of each of the 29 presets follows its real car (docs/vehicles/families/ground.car.md "Motorização dos presets").
// Fase 4a: no mesh changes (tests/golden/car-geometry.json), no hybrid, no tread swap; only engine position, driven axles, class and gearing.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { deriveCarDrivetrain } from '../src/model/families/ground/car/drivetrain';
import { massOutOfClassWarning } from '../src/model/families/ground/car/physics';
import { computeCarLayout } from '../src/model/families/ground/car';
import { simulateStraightLineRun } from '../src/model/physics/dyno';
import { PRESETS, presetRecipe } from './helpers';

type PowertrainChoice = readonly [type: string, enginePosition: string, drivenAxles: string, outputClass: string, gearingProfile: string];

/** One row per preset; the same table is in the family sheet, with the real car and the reason of each choice. */
const EXPECTED_POWERTRAIN: Readonly<Record<string, PowertrainChoice>> = {
  'car.base': ['combustion', 'front', 'front', 'standard', 'medium'],
  'car.evo-sedan': ['combustion', 'front', 'all', 'performance', 'short'],
  'car.popular-classico': ['combustion', 'front', 'front', 'economy', 'short'],
  'car.fusca': ['combustion', 'rear', 'rear', 'economy', 'short'],
  'car.mini-classico': ['combustion', 'front', 'front', 'economy', 'short'],
  'car.peugeot-205': ['combustion', 'front', 'front', 'economy', 'short'],
  'car.opala': ['combustion', 'front', 'rear', 'standard', 'medium'],
  'car.gol-bolinha': ['combustion', 'front', 'front', 'economy', 'short'],
  'car.ka-classico': ['combustion', 'front', 'front', 'economy', 'medium'],
  'car.peugeot-206': ['combustion', 'front', 'front', 'standard', 'medium'],
  'car.mini-moderno': ['combustion', 'front', 'front', 'economy', 'medium'],
  'car.compacto-moderno': ['combustion', 'front', 'front', 'standard', 'medium'],
  'car.hot-hatch': ['combustion', 'front', 'all', 'performance', 'short'],
  'car.tuner-rx7': ['combustion', 'front-mid', 'rear', 'performance', 'medium'],
  'car.skyline-r34': ['combustion', 'front-mid', 'all', 'performance', 'medium'],
  'car.conversivel-roadster': ['combustion', 'front-mid', 'rear', 'performance', 'medium'],
  'car.eletrico-urbano': ['electric', 'front', 'front', 'standard', 'medium'],
  'car.aventureiro': ['combustion', 'front', 'front', 'standard', 'short'],
  'car.sedan-familiar': ['combustion', 'front', 'front', 'standard', 'medium'],
  'car.cupe-classico': ['combustion', 'front', 'rear', 'standard', 'long'],
  'car.perua': ['combustion', 'front', 'rear', 'standard', 'long'],
  'car.suv-urbano': ['combustion', 'front', 'front', 'standard', 'medium'],
  'car.picape-cabine-dupla': ['combustion', 'front', 'all', 'work', 'medium'],
  'car.picape-trabalho': ['combustion', 'front', 'front', 'work', 'medium'],
  'car.envelopado': ['combustion', 'front', 'front', 'performance', 'short'],
  'car.formula-1': ['combustion', 'mid', 'rear', 'high-performance', 'short'],
  'car.pioneiro-1900': ['combustion', 'front', 'rear', 'economy', 'short'],
  'car.retro-ps1': ['combustion', 'front', 'front', 'economy', 'short'],
  'car.abandonado': ['combustion', 'front', 'front', 'economy', 'short'],
};

const ZERO_TO_HUNDRED_TARGET_KILOMETERS_PER_HOUR = 100;
const PERFORMANCE_PRESETS_ZERO_TO_HUNDRED_LIMIT_SECONDS = 6.5;
const ECONOMY_PRESETS_ZERO_TO_HUNDRED_FLOOR_SECONDS = 7.5;

const choiceOf = (presetId: string): PowertrainChoice => {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  assert.ok(preset, presetId);
  const parameters = presetRecipe(preset).parameters;
  return [
    String(parameters['powertrain.type']),
    String(parameters['powertrain.enginePosition']),
    String(parameters['powertrain.drivenAxles']),
    String(parameters['powertrain.outputClass']),
    String(parameters['powertrain.gearingProfile']),
  ];
};

const runOf = (presetId: string): ReturnType<typeof simulateStraightLineRun> => {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  assert.ok(preset, presetId);
  const drivetrain = deriveCarDrivetrain(presetRecipe(preset).parameters);
  assert.ok(drivetrain, presetId);
  return simulateStraightLineRun(drivetrain.straightLineRunInput);
};

describe('powertrain of the presets', () => {
  it('has a row for every preset of the car and for nothing else', () => {
    assert.deepEqual(PRESETS.map((preset) => preset.id).sort(), Object.keys(EXPECTED_POWERTRAIN).sort());
  });

  for (const [presetId, expected] of Object.entries(EXPECTED_POWERTRAIN)) {
    it(`${presetId}: ${expected.join(' / ')}`, () => {
      assert.deepEqual(choiceOf(presetId), expected);
    });
  }

  it('uses no hybrid (it would add a charge port to the mesh) and only the electric preset is electric', () => {
    for (const preset of PRESETS) {
      const type = choiceOf(preset.id)[0];
      assert.ok(type === 'combustion' || type === 'electric', preset.id);
      assert.equal(type === 'electric', preset.id === 'car.eletrico-urbano', preset.id);
    }
  });

  it('keeps every preset inside the mass range of its class, with a layout the car offers', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      assert.ok(deriveCarDrivetrain(parameters), `${preset.id}: layout unavailable`);
      assert.equal(massOutOfClassWarning(parameters, computeCarLayout(parameters)), null, preset.id);
    }
  });
});

describe('the run of the presets (0–100, 400 m, top speed)', () => {
  it('reaches 100 km/h, the quarter mile and a top speed on every preset', () => {
    for (const preset of PRESETS) {
      const run = runOf(preset.id);
      assert.ok(run.zeroToHundredSeconds !== null && run.quarterMileSeconds !== null && run.topSpeedKilometersPerHour !== null, preset.id);
      assert.ok(run.topSpeedKilometersPerHour > ZERO_TO_HUNDRED_TARGET_KILOMETERS_PER_HOUR, preset.id);
    }
  });

  it('puts the performance presets below 6.5 s and the economy presets above 7.5 s in the 0–100', () => {
    for (const preset of PRESETS) {
      const [, , , outputClass] = choiceOf(preset.id);
      const seconds = runOf(preset.id).zeroToHundredSeconds;
      assert.ok(seconds !== null, preset.id);
      if (outputClass === 'performance') assert.ok(seconds < PERFORMANCE_PRESETS_ZERO_TO_HUNDRED_LIMIT_SECONDS, `${preset.id}: ${seconds}`);
      if (outputClass === 'economy') assert.ok(seconds > ECONOMY_PRESETS_ZERO_TO_HUNDRED_FLOOR_SECONDS, `${preset.id}: ${seconds}`);
    }
  });

  it('makes the rear-engine Fusca slower than the all-wheel-drive hot hatch, and the formula car the quickest of all', () => {
    const zeroToHundred = (presetId: string): number => runOf(presetId).zeroToHundredSeconds ?? Number.POSITIVE_INFINITY;
    assert.ok(zeroToHundred('car.fusca') > zeroToHundred('car.hot-hatch'));
    for (const preset of PRESETS) {
      if (preset.id !== 'car.formula-1') assert.ok(zeroToHundred('car.formula-1') < zeroToHundred(preset.id), preset.id);
    }
  });
});
