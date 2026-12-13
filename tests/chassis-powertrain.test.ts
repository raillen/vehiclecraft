// Module `chassis` v1 and `powertrain` v6 (docs/vehicles/modules/chassis.md, powertrain.md; ADR-21, Fases 1 e 3):
// schema, visibility, availability rules, randomization validity, isolation from geometry and the commands.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent, type PartPreview } from '../src/agent/commands';
import { composeVehicleSchema } from '../src/model/assets/composition';
import type { AssetPart, Diagnostic, ParameterRecord } from '../src/model/assets/contract';
import { isParameterVisible, type PartParameterDefinition } from '../src/model/assets/parameter-schema';
import { validateParameterValue } from '../src/model/assets/validation';
import { BASE_MODULE } from '../src/model/modules/base';
import { CHASSIS_MODULE, CHASSIS_MODULE_VERSION, readChassisStructure, readMassTrimPercent } from '../src/model/modules/chassis';
import { DRIVEN_AXLES, ENGINE_POSITIONS, POWERTRAIN_MODULE, POWERTRAIN_MODULE_VERSION, POWERTRAIN_TYPES, readOutputClass, readPowertrainType } from '../src/model/modules/powertrain';
import { deriveMass } from '../src/model/physics/mass';
import { deriveCarMassProperties } from '../src/model/families/ground/car/physics';
import { car, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const errorsOf = (diagnostics: readonly Diagnostic[]): Diagnostic[] => diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
const partDefinition = (key: string): PartParameterDefinition => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && definition.type === 'part', key);
  return definition;
};
const textureSeeds = (parts: readonly AssetPart[]): number[] => parts.map((part) => part.material.textureSeed);

describe('module versions and schema', () => {
  it('declares chassis v1 and powertrain v6', () => {
    assert.equal(CHASSIS_MODULE_VERSION, 1);
    assert.equal(POWERTRAIN_MODULE_VERSION, 6);
  });

  it('composes the four new keys as metadata-only cards or sliders in the provisional powertrain group', () => {
    for (const key of ['chassis.structure', 'chassis.massTrimPercent', 'powertrain.enginePosition', 'powertrain.drivenAxles']) {
      const definition = car.schema.find((candidate) => candidate.key === key);
      assert.ok(definition, key);
      assert.equal(definition.group, 'powertrain', key);
      assert.equal(definition.affects, 'metadata', key);
    }
    assert.equal(partDefinition('chassis.structure').owner, 'chassis');
    assert.equal(partDefinition('powertrain.enginePosition').owner, 'powertrain');
  });

  it('gives every new card a distinct SVG icon and a label and description in Portuguese', () => {
    const icons = ['chassis.structure', 'powertrain.enginePosition', 'powertrain.drivenAxles'].flatMap((key) => partDefinition(key).choices.map((choice) => choice.icon));
    assert.equal(new Set(icons).size, icons.length);
    for (const key of ['chassis.structure', 'powertrain.enginePosition', 'powertrain.drivenAxles']) {
      for (const choice of partDefinition(key).choices) assert.ok(choice.label.length > 0 && choice.description.length > 0, `${key}:${choice.value}`);
    }
  });

  it('offers all four engine positions on the car, so a preset can be rear- or mid-engined', () => {
    assert.deepEqual(partDefinition('powertrain.enginePosition').choices.map((choice) => choice.value), ['front', 'front-mid', 'mid', 'rear']);
  });

  it('keeps the sub-seed components inside their owner namespace', () => {
    assert.equal(partDefinition('chassis.structure').subSeedComponent, 'chassis:structure');
    assert.equal(partDefinition('powertrain.enginePosition').subSeedComponent, 'powertrain:engine-position');
    assert.equal(partDefinition('powertrain.drivenAxles').subSeedComponent, 'powertrain:driven-axles');
  });
});

describe('visibility', () => {
  it('hides the engine position of an electric and shows it for combustion and hybrid', () => {
    const definition = partDefinition('powertrain.enginePosition');
    assert.equal(isParameterVisible(definition, recipeWith({ 'powertrain.type': 'electric' }).parameters), false);
    assert.equal(isParameterVisible(definition, recipeWith({ 'powertrain.type': 'hybrid' }).parameters), true);
    assert.equal(isParameterVisible(definition, recipeWith({ 'powertrain.type': 'combustion' }).parameters), true);
  });

  it('always shows the driven axles', () => {
    for (const type of POWERTRAIN_TYPES) {
      assert.equal(isParameterVisible(partDefinition('powertrain.drivenAxles'), recipeWith({ 'powertrain.type': type }).parameters), true, type);
    }
  });
});

describe('availability of powertrain layouts', () => {
  const diagnosticsOf = (parameters: ParameterRecord) => car.validateRecipe(recipeWith(parameters)).diagnostics;

  it('refuses a motor behind the front axle with front drive, explaining the way out', () => {
    const error = errorsOf(diagnosticsOf({ 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'front' })).find((diagnostic) => diagnostic.path === 'parameters.powertrain.enginePosition');
    assert.ok(error);
    assert.equal(error.code, 'PARAM_CHOICE_UNAVAILABLE');
    assert.match(error.hint ?? '', /tração Traseira ou Integral/);
  });

  it('refuses front drive when the motor is not up front, explaining the way out', () => {
    const error = errorsOf(diagnosticsOf({ 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'front' })).find((diagnostic) => diagnostic.path === 'parameters.powertrain.drivenAxles');
    assert.ok(error);
    assert.match(error.hint ?? '', /motor na frente/);
  });

  it('accepts a motor behind the front axle with rear or all-wheel drive', () => {
    for (const drivenAxles of ['rear', 'all']) {
      assert.deepEqual(errorsOf(diagnosticsOf({ 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': drivenAxles })), [], drivenAxles);
    }
  });

  it('accepts the mid and rear engine positions with rear or all-wheel drive, and refuses them with front drive', () => {
    for (const enginePosition of ['mid', 'rear']) {
      for (const drivenAxles of ['rear', 'all']) {
        assert.deepEqual(errorsOf(diagnosticsOf({ 'powertrain.enginePosition': enginePosition, 'powertrain.drivenAxles': drivenAxles })), [], `${enginePosition} ${drivenAxles}`);
      }
      assert.ok(errorsOf(diagnosticsOf({ 'powertrain.enginePosition': enginePosition, 'powertrain.drivenAxles': 'front' })).some((diagnostic) => diagnostic.path === 'parameters.powertrain.enginePosition'), enginePosition);
    }
  });

  it('lets an electric drive the front axle whatever the hidden engine position says', () => {
    for (const enginePosition of ['front', 'front-mid']) {
      assert.deepEqual(errorsOf(diagnosticsOf({ 'powertrain.type': 'electric', 'powertrain.enginePosition': enginePosition, 'powertrain.drivenAxles': 'front' })), [], enginePosition);
    }
  });

  it('agrees with the weight table on every combination: unavailable in the table ⇔ refused by the schema', () => {
    for (const type of POWERTRAIN_TYPES) {
      for (const enginePosition of ENGINE_POSITIONS) {
        for (const drivenAxles of DRIVEN_AXLES) {
          const parameters = recipeWith({ 'powertrain.type': type, 'powertrain.enginePosition': enginePosition, 'powertrain.drivenAxles': drivenAxles }).parameters;
          const refused = car.validateRecipe(recipeWith(parameters)).diagnostics.some((diagnostic) => diagnostic.code === 'PARAM_CHOICE_UNAVAILABLE');
          const hasWeight = deriveCarMassProperties(parameters).frontWeight !== null;
          assert.equal(refused, !hasWeight, `${type} ${enginePosition} ${drivenAxles}`);
        }
      }
    }
  });
});

describe('randomization always yields a valid layout', () => {
  const validates = (parameters: ParameterRecord, seed: string): void => {
    const recipe = { ...car.createDefaultRecipe(0), seed, parameters };
    assert.deepEqual(errorsOf(car.validateRecipe(recipe).diagnostics).map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`), [], seed);
  };

  it('keeps 200 seeds from the default recipe valid and reaches every new choice', () => {
    const seen = new Set<string>();
    for (let index = 0; index < 200; index += 1) {
      const seed = `layout-${index}`;
      const outcome = car.randomize(car.createDefaultRecipe(0), { seed });
      if (!outcome.ok) assert.fail(`seed ${seed} did not randomize`);
      validates(outcome.parameters, seed);
      for (const key of ['chassis.structure', 'powertrain.enginePosition', 'powertrain.drivenAxles']) seen.add(`${key}=${String(outcome.parameters[key])}`);
    }
    for (const expected of ['chassis.structure=unibody', 'chassis.structure=body-on-frame', 'powertrain.enginePosition=front', 'powertrain.enginePosition=front-mid', 'powertrain.drivenAxles=front', 'powertrain.drivenAxles=rear', 'powertrain.drivenAxles=all']) {
      assert.ok(seen.has(expected), `${expected} never drawn in 200 seeds`);
    }
    // The car offers mid and rear to the presets only: the random draw keeps them at weight 0 (override of the car).
    for (const unexpected of ['powertrain.enginePosition=mid', 'powertrain.enginePosition=rear']) {
      assert.ok(!seen.has(unexpected), `${unexpected} drawn at random`);
    }
  });

  it('keeps ten seeds from every preset valid, including electric and stale hidden values', () => {
    for (const preset of PRESETS) {
      const recipe = presetRecipe(preset);
      for (let index = 0; index < 10; index += 1) {
        const seed = `${preset.id}-${index}`;
        const outcome = car.randomize(recipe, { seed });
        if (outcome.ok) validates(outcome.parameters, seed);
      }
    }
  });

  it('draws the skateboard only on an electric', () => {
    for (let index = 0; index < 200; index += 1) {
      const outcome = car.randomize(car.createDefaultRecipe(0), { seed: `skate-${index}` });
      if (outcome.ok && outcome.parameters['chassis.structure'] === 'skateboard') assert.equal(outcome.parameters['powertrain.type'], 'electric', `skate-${index}`);
    }
  });
});

describe('isolation', () => {
  const variants: readonly [string, ParameterRecord, ParameterRecord][] = [
    ['chassis.structure', { 'chassis.structure': 'unibody' }, { 'chassis.structure': 'body-on-frame' }],
    ['chassis.massTrimPercent', { 'chassis.massTrimPercent': 0 }, { 'chassis.massTrimPercent': 15 }],
    ['powertrain.enginePosition', { 'powertrain.enginePosition': 'front' }, { 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'rear' }],
    ['powertrain.drivenAxles', { 'powertrain.drivenAxles': 'front' }, { 'powertrain.drivenAxles': 'all' }],
  ];

  for (const [name, before, after] of variants) {
    it(`changing ${name} leaves every part and texture seed untouched`, () => {
      const a = generateValid(recipeWith(before));
      const b = generateValid(recipeWith(after));
      assert.equal(hashParts(a.parts), hashParts(b.parts));
      assert.deepEqual(textureSeeds(a.parts), textureSeeds(b.parts));
    });
  }

  it('randomizing only the chassis touches only chassis keys', () => {
    const recipe = car.createDefaultRecipe(0);
    const outcome = car.randomize(recipe, { seed: 'only-chassis', owner: 'chassis' });
    assert.ok(outcome.ok);
    for (const [key, value] of Object.entries(outcome.parameters)) {
      if (!key.startsWith('chassis.')) assert.equal(value, recipe.parameters[key], key);
    }
  });

  it('a powertrain key draws the same value whether or not the chassis is locked', () => {
    const recipe = car.createDefaultRecipe(0);
    const chassisKeys = car.schema.filter((definition) => definition.owner === 'chassis').map((definition) => definition.key);
    const free = car.randomize(recipe, { seed: 'iso-powertrain', owner: 'powertrain' });
    const locked = car.randomize({ ...recipe, lockedParameters: chassisKeys }, { seed: 'iso-powertrain', owner: 'powertrain' });
    assert.ok(free.ok && locked.ok);
    for (const definition of car.schema.filter((candidate) => candidate.owner === 'powertrain')) {
      assert.equal(free.parameters[definition.key], locked.parameters[definition.key], definition.key);
    }
  });
});

describe('commands', () => {
  const fresh = () => createStudioAgent();

  it('part.select picks a chassis structure and refuses a value that is not a card', () => {
    const agent = fresh();
    assert.equal(agent.registry.dispatch('part.select', { key: 'chassis.structure', value: 'body-on-frame' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['chassis.structure'], 'body-on-frame');
    const refused = agent.registry.dispatch('part.select', { key: 'chassis.structure', value: 'monocoque' });
    assert.equal(refused.ok, false);
    assert.equal(agent.getSnapshot().recipe.parameters['chassis.structure'], 'body-on-frame');
  });

  it('recipe.validate refuses the skateboard on a combustion car, with the hint', () => {
    const diagnostics = car.validateRecipe(recipeWith({ 'chassis.structure': 'skateboard' })).diagnostics;
    assert.ok(errorsOf(diagnostics).some((diagnostic) => /Motorização Elétrica/.test(diagnostic.hint ?? '')));
  });

  it('part.select coerces the skateboard on a combustion car to the unibody (ADR-11 coupling) and takes it on an electric', () => {
    const agent = fresh();
    assert.equal(agent.registry.dispatch('part.select', { key: 'chassis.structure', value: 'skateboard' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['chassis.structure'], 'unibody');
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.type', value: 'electric' }).ok, true);
    assert.equal(agent.registry.dispatch('part.select', { key: 'chassis.structure', value: 'skateboard' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['chassis.structure'], 'skateboard');
  });

  it('leaving electric never trips a hidden rule: the skateboard falls back to the unibody and the engine stays in front', () => {
    const agent = fresh();
    const electric = { 'powertrain.type': 'electric', 'powertrain.drivenAxles': 'front', 'chassis.structure': 'skateboard' };
    assert.equal(agent.registry.dispatch('recipe.patch', { parameters: { ...electric, 'powertrain.enginePosition': 'front-mid' } }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.enginePosition'], 'front');
    const combustion = agent.registry.dispatch('part.select', { key: 'powertrain.type', value: 'combustion' });
    assert.equal(combustion.ok, true, JSON.stringify(combustion.diagnostics));
    const parameters = agent.getSnapshot().recipe.parameters;
    assert.equal(parameters['chassis.structure'], 'unibody');
    assert.equal(parameters['powertrain.enginePosition'], 'front');
    assert.equal(parameters['powertrain.drivenAxles'], 'front');
  });

  it('part.select sets the driven axles and refuses an unknown one', () => {
    const agent = fresh();
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'rear' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.drivenAxles'], 'rear');
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'quad' }).ok, false);
  });

  it('part.select moves the engine back only once the drive allows it', () => {
    const agent = fresh();
    // The studio opens on the all-wheel-drive Evo, so go back to the front drive that a rear engine refuses.
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'front' }).ok, true);
    const refused = agent.registry.dispatch('part.select', { key: 'powertrain.enginePosition', value: 'front-mid' });
    assert.equal(refused.ok, false);
    assert.ok(refused.diagnostics.some((diagnostic) => /tração Traseira ou Integral/.test(diagnostic.hint ?? '')));
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'rear' }).ok, true);
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.enginePosition', value: 'front-mid' }).ok, true);
  });

  it('part.select offers the mid and rear engine positions, and refuses them with front drive', () => {
    const agent = fresh();
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'front' }).ok, true);
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.enginePosition', value: 'mid' }).ok, false);
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.drivenAxles', value: 'rear' }).ok, true);
    for (const enginePosition of ['mid', 'rear']) {
      assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.enginePosition', value: enginePosition }).ok, true, enginePosition);
      assert.equal(agent.getSnapshot().recipe.parameters['powertrain.enginePosition'], enginePosition);
    }
  });

  it('recipe.patch applies a whole layout at once', () => {
    const agent = fresh();
    const result = agent.registry.dispatch('recipe.patch', { parameters: { 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'all' } });
    assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.enginePosition'], 'front-mid');
  });

  it('recipe.patch takes the mass trim from -15 to +15 and refuses -16 and +16', () => {
    for (const trim of [-15, 0, 15]) {
      const agent = fresh();
      assert.equal(agent.registry.dispatch('recipe.patch', { parameters: { 'chassis.massTrimPercent': trim } }).ok, true, String(trim));
      assert.equal(agent.getSnapshot().recipe.parameters['chassis.massTrimPercent'], trim);
    }
    for (const trim of [-16, 16]) {
      const agent = fresh();
      const result = agent.registry.dispatch('recipe.patch', { parameters: { 'chassis.massTrimPercent': trim } });
      assert.equal(result.ok, false, String(trim));
      assert.match(result.diagnostics[0]?.message ?? '', /Ajuste de massa/);
      assert.equal(agent.getSnapshot().recipe.parameters['chassis.massTrimPercent'], 0);
    }
  });

  it('recipe.patch refuses an unknown value for each new card and keeps the recipe', () => {
    for (const [key, value] of [['chassis.structure', 'monocoque'], ['powertrain.enginePosition', 'trunk'], ['powertrain.drivenAxles', 'quad']] as const) {
      const agent = fresh();
      const before = agent.getSnapshot().recipe.parameters[key];
      const result = agent.registry.dispatch('recipe.patch', { parameters: { [key]: value } });
      assert.equal(result.ok, false, key);
      assert.equal(result.diagnostics[0]?.code, 'PARAM_INVALID_CHOICE', key);
      assert.equal(agent.getSnapshot().recipe.parameters[key], before, key);
    }
  });

  it('recipe.patch refuses a trim with decimals', () => {
    const result = fresh().registry.dispatch('recipe.patch', { parameters: { 'chassis.massTrimPercent': 2.5 } });
    assert.equal(result.ok, false);
    assert.equal(result.diagnostics[0]?.code, 'PARAM_EXPECTED_INTEGER');
  });

  it('part.preview answers icon-only cards without building a car', () => {
    const agent = fresh();
    for (const key of ['chassis.structure', 'powertrain.enginePosition', 'powertrain.drivenAxles']) {
      const result = agent.registry.dispatch<PartPreview>('part.preview', { key, value: partDefinition(key).choices[0]?.value });
      assert.equal(result.ok, true, key);
      assert.deepEqual(result.data?.parts, [], key);
    }
    // Icon-only cards skip the availability check on purpose: the UI already greys an unavailable card out with its hint.
    const unavailable = agent.registry.dispatch<PartPreview>('part.preview', { key: 'chassis.structure', value: 'skateboard' });
    assert.equal(unavailable.ok, true);
    assert.deepEqual(unavailable.data?.parts, []);
  });
});

describe('isolation in a family that knows neither module', () => {
  it('composes chassis v1 and powertrain v6 into a toy family whose defaults validate and feed the mass derivation', () => {
    const composed = composeVehicleSchema(BASE_MODULE, [{ module: CHASSIS_MODULE }, { module: POWERTRAIN_MODULE }], { id: 'test.family', namespace: 'test', schema: [] });
    const defaults: ParameterRecord = Object.fromEntries(composed.schema.map((definition) => [definition.key, definition.defaultValue]));
    for (const definition of composed.schema) {
      assert.equal(validateParameterValue(definition, defaults[definition.key], `parameters.${definition.key}`), null, definition.key);
    }
    const structure = composed.schema.find((definition) => definition.key === 'chassis.structure');
    assert.ok(structure && structure.type === 'part');
    assert.equal(structure.choices.find((choice) => choice.value === 'skateboard')?.availableWhen, undefined, 'the electric rule belongs to the family');
    const mass = deriveMass({
      lengthMeters: 4, widthMeters: 1.8, heightMeters: 1.5, densityKilogramsPerCubicMeter: 100,
      structure: readChassisStructure(defaults), powertrainType: readPowertrainType(defaults), outputClass: readOutputClass(defaults), massTrimPercent: readMassTrimPercent(defaults),
    });
    assert.ok(Number.isFinite(mass) && mass > 0);
  });
});
