import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { composeVehicleSchema, SchemaCompositionError, type CapabilityModuleSchema } from '../src/model/assets/composition';
import { namespaceOf, type ParameterDefinition } from '../src/model/assets/parameter-schema';
import { BASE_MODULE } from '../src/model/modules/base';
import { WHEEL_SET_MODULE } from '../src/model/modules/wheel-set';
import { CAR_PARAMETER_SCHEMA, computeCarLayout } from '../src/model/families/ground/car';
import { car, recipeWith } from './helpers';

const familyParam: ParameterDefinition = {
  key: 'test.size', type: 'float', owner: 'test.family', label: 'Size', description: '', min: 0, max: 1, step: 0.1, defaultValue: 0.5,
  group: 'dimensions', affects: 'geometry', randomPolicy: 'uniform', subSeedComponent: 'test.family:size',
};
const family = { id: 'test.family', namespace: 'test', schema: [familyParam] };

describe('schema composition (ADR-01)', () => {
  it('namespaces every car key by its owner layer and never duplicates keys', () => {
    const expected: Readonly<Record<string, string>> = {
      base: 'base', wheels: 'wheel-set', lights: 'lights', glazing: 'glazing', powertrain: 'powertrain', chassis: 'chassis', suspension: 'suspension', seating: 'seating', car: 'ground.car',
    };
    const keys = new Set<string>();
    for (const definition of CAR_PARAMETER_SCHEMA) {
      assert.equal(definition.owner, expected[namespaceOf(definition.key)], definition.key);
      assert.ok(definition.subSeedComponent.startsWith(`${definition.owner}:`), definition.key);
      assert.ok(!keys.has(definition.key));
      keys.add(definition.key);
    }
    assert.ok(CAR_PARAMETER_SCHEMA.length >= 40, `expected a rich schema, got ${CAR_PARAMETER_SCHEMA.length}`);
  });

  it('applies narrowing overrides and rejects widening ones', () => {
    const composed = composeVehicleSchema(BASE_MODULE, [{ module: WHEEL_SET_MODULE, overrides: { 'wheels.rimDiameterInches': { min: 12, max: 20, defaultValue: 15 } } }], family);
    const rim = composed.schema.find((definition) => definition.key === 'wheels.rimDiameterInches');
    assert.ok(rim && rim.type === 'int');
    assert.deepEqual([rim.min, rim.max, rim.defaultValue], [12, 20, 15]);
    assert.throws(() => composeVehicleSchema(BASE_MODULE, [{ module: WHEEL_SET_MODULE, overrides: { 'wheels.rimDiameterInches': { min: 5 } } }], family), SchemaCompositionError);
    assert.throws(() => composeVehicleSchema(BASE_MODULE, [{ module: WHEEL_SET_MODULE, overrides: { 'wheels.rimStyle': { allowedChoices: ['nope'] } } }], family), SchemaCompositionError);
    assert.throws(() => composeVehicleSchema(BASE_MODULE, [{ module: WHEEL_SET_MODULE, overrides: { 'wheels.unknown': { min: 1 } } }], family), SchemaCompositionError);
  });

  it('rejects keys outside the owner namespace and duplicated namespaces', () => {
    const rogue: CapabilityModuleSchema = { ...WHEEL_SET_MODULE, id: 'rogue', namespace: 'rogue' };
    assert.throws(() => composeVehicleSchema(BASE_MODULE, [{ module: rogue }], family), SchemaCompositionError);
    assert.throws(() => composeVehicleSchema(BASE_MODULE, [{ module: WHEEL_SET_MODULE }, { module: WHEEL_SET_MODULE }], family), SchemaCompositionError);
  });
});

describe('recipe validation', () => {
  it('accepts the default recipe', () => {
    assert.equal(car.validateRecipe(car.createDefaultRecipe()).isValid, true);
  });

  it('rejects out-of-range, non-integer, unknown choice and bad color values with didactic messages', () => {
    const cases: readonly [string, unknown, string][] = [
      ['car.lengthMeters', 9, 'PARAM_OUT_OF_RANGE'],
      ['wheels.rimDiameterInches', 30, 'PARAM_OUT_OF_RANGE'],
      ['wheels.rimDiameterInches', 14.5, 'PARAM_EXPECTED_INTEGER'],
      ['wheels.rimStyle', 'square', 'PARAM_INVALID_CHOICE'],
      ['glazing.tintColor', 'blue', 'PARAM_INVALID_COLOR'],
      ['car.mirrors', 'yes', 'PARAM_INVALID_BOOLEAN'],
    ];
    for (const [key, value, code] of cases) {
      const result = car.validateRecipe(recipeWith({ [key]: value as never }));
      const diagnostic = result.diagnostics.find((candidate) => candidate.code === code);
      assert.ok(diagnostic, `${key}=${String(value)} should raise ${code}`);
      assert.equal(diagnostic.path, `parameters.${key}`);
      assert.ok(diagnostic.message.length > 20 && diagnostic.hint);
    }
  });

  it('enforces the family limits narrowed over the module limits', () => {
    // 22" is valid for wheel-set (10–24) but not for ground.car (12–20).
    assert.equal(car.validateRecipe(recipeWith({ 'wheels.rimDiameterInches': 22 })).isValid, false);
  });

  it('reports semantic conflicts with every related field', () => {
    const tall = car.validateRecipe(recipeWith({ 'wheels.rimDiameterInches': 20, 'wheels.tireAspectPercent': 80, 'car.heightMeters': 1.35 }));
    const wheel = tall.diagnostics.find((d) => d.code === 'CAR_WHEEL_TOO_TALL');
    assert.ok(wheel?.relatedPaths?.includes('car.beltLineRatio'));
    const cabin = car.validateRecipe(recipeWith({ 'car.lengthMeters': 3.3, 'car.windshieldRakeDegrees': 68, 'car.rearShape': 'sloped', 'car.wheelbaseMeters': 2.2 }));
    assert.ok(cabin.diagnostics.some((d) => d.code === 'CAR_CABIN_TOO_SHORT'));
    const wide = car.validateRecipe(recipeWith({ 'wheels.tireWidthMm': 265, 'car.widthMeters': 1.5 }));
    assert.ok(wide.diagnostics.some((d) => d.code === 'CAR_TIRES_TOO_WIDE'));
    const info = car.validateRecipe(recipeWith({ 'powertrain.type': 'electric', 'car.grilleStyle': 'slot' }));
    assert.equal(info.isValid, true);
    assert.ok(info.diagnostics.some((d) => d.code === 'CAR_ELECTRIC_OPEN_GRILLE' && d.severity === 'info'));
  });

  it('rejects envelope errors (generator, schema version, style, lod, seed)', () => {
    const base = car.createDefaultRecipe();
    for (const [patch, code] of [
      [{ generatorId: 'ground.bus' }, 'RECIPE_GENERATOR_MISMATCH'],
      [{ schemaVersion: 99 }, 'RECIPE_UNSUPPORTED_SCHEMA_VERSION'],
      [{ style: 'retro-futurist' }, 'RECIPE_UNIMPLEMENTED_STYLE'],
      [{ lod: 3 }, 'RECIPE_INVALID_LOD'],
      [{ seed: ' padded' }, 'SEED_WHITESPACE_PADDING'],
    ] as const) {
      const result = car.validateRecipe({ ...base, ...patch });
      assert.ok(result.diagnostics.some((d) => d.code === code), code);
    }
  });

  it('computes the ISO tire diameter: 175/65 R14 = 583.1 mm', () => {
    const layout = computeCarLayout(recipeWith({}).parameters);
    assert.ok(Math.abs(layout.wheel.tireRadius * 2 - 0.5831) < 1e-4);
  });
});
