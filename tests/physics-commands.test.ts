// `physics.describe`, `physics.dyno`, the recommended ranges of `family.describe` and the `dynoMode` viewport flag
// (docs/PHYSICS_PLAN.md Fase 5, brief §2.1–2.5). Every command here has a success and an error case in tests/commands.test.ts too.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createStudioAgent,
  type PhysicsDescription,
  type PhysicsDynoResult,
  type StudioAgent,
} from '../src/agent/commands';
import type { CommandResult } from '../src/core/agent-api';
import { createGeneratorRegistry, type FamilyDescriptor, type GeneratorRegistry } from '../src/generators/registry';
import type { AssetRecipe, Diagnostic } from '../src/model/assets/contract';
import { CAR_FAMILY_ID } from '../src/model/families/ground/car';
import { deriveCarDrivetrain, CAR_FALLBACK_DRAG_AREA_SQUARE_METERS } from '../src/model/families/ground/car/drivetrain';
import { CAR_MASS_CLASSES, deriveCarMassProperties, describeCarLayout, recommendedRangesFor } from '../src/model/families/ground/car/physics';
import { classifyProportionSegment } from '../src/model/families/ground/car/proportions';
import { MASS_TRIM_MAX_PERCENT, MASS_TRIM_MIN_PERCENT } from '../src/model/modules/chassis';
import { DAMPING_RATIO_MAX, DAMPING_RATIO_MIN, RIDE_FREQUENCY_MAX_HERTZ, RIDE_FREQUENCY_MIN_HERTZ } from '../src/model/modules/suspension';
import { DYNO_STEP_SECONDS, QUARTER_MILE_METERS, runDynoPull, simulateStraightLineRun } from '../src/model/physics/dyno';
import { PRESETS, presetRecipe, recipeWith } from './helpers';

const DRAG_ESTIMATOR_UNCERTAINTY = 0.02;
const SAMPLE_INTERVAL_SECONDS = 0.05;
const RECOMMENDED_KEYS = ['chassis.massTrimPercent', 'suspension.rideFrequencyHertz', 'suspension.dampingRatio'];

const describeOf = (agent: StudioAgent, input?: unknown): CommandResult<PhysicsDescription> => agent.registry.dispatch<PhysicsDescription>('physics.describe', input);
const dynoOf = (agent: StudioAgent, input?: unknown): CommandResult<PhysicsDynoResult> => agent.registry.dispatch<PhysicsDynoResult>('physics.dyno', input);

function dataOf<Data>(result: CommandResult<Data>): Data {
  assert.equal(result.ok, true, result.diagnostics.map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`).join(', '));
  assert.ok(result.data);
  return result.data;
}

/** A failed command leaves the session exactly as it was: same revision, same asset object. */
function assertRejected(agent: StudioAgent, dispatch: () => CommandResult, expected: { code: string; path: string; relatedPaths?: readonly string[] }): readonly Diagnostic[] {
  const before = agent.getSnapshot();
  const result = dispatch();
  assert.equal(result.ok, false);
  assert.equal(result.data, null);
  const [first] = result.diagnostics;
  assert.ok(first, 'a rejection explains itself');
  assert.equal(first.code, expected.code);
  assert.equal(first.path, expected.path);
  assert.equal(first.severity, 'error');
  assert.ok(first.message.length > 0 && (first.hint ?? '').length > 0, 'message and hint in Portuguese');
  if (expected.relatedPaths) assert.deepStrictEqual(first.relatedPaths, expected.relatedPaths);
  const after = agent.getSnapshot();
  assert.equal(after.revision, before.revision);
  assert.equal(after.asset, before.asset);
  return result.diagnostics;
}

type StraightLineDyno = Extract<PhysicsDynoResult, { mode: 'zero-to-hundred' | 'quarter-mile' }>;

function straightLineOf(result: PhysicsDynoResult): StraightLineDyno {
  if (result.mode === 'dyno-pull') assert.fail('expected a straight-line run, got the dyno pull');
  return result;
}

const presetOf = (presetId: string) => {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  assert.ok(preset, presetId);
  return preset;
};

/** Test family double whose generated asset carries an absurd mass trim so straight-line marks time out at 60 s. */
function registryWithOverweightCar(): GeneratorRegistry {
  const base = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
  assert.ok(base);
  const overweight: FamilyDescriptor = {
    ...base,
    generate: (recipe, extraDiagnostics) => {
      const generated = base.generate(recipe, extraDiagnostics);
      return {
        ...generated,
        recipe: { ...generated.recipe, parameters: { ...generated.recipe.parameters, 'chassis.massTrimPercent': 500_000 } },
      };
    },
  };
  return { listFamilies: () => [overweight], getFamily: (familyId) => (familyId === CAR_FAMILY_ID ? overweight : undefined) };
}

/** The family with `metadata.physics` taken out of every asset it makes: the layout the physics needs is "unavailable". */
function registryWithoutPhysics(): GeneratorRegistry {
  const base = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
  assert.ok(base);
  const stripped: FamilyDescriptor = {
    ...base,
    generate: (recipe, extraDiagnostics) => {
      const generated = base.generate(recipe, extraDiagnostics);
      const { physics: _physics, ...metadata } = generated.metadata;
      return { ...generated, metadata };
    },
  };
  return { listFamilies: () => [stripped], getFamily: (familyId) => (familyId === CAR_FAMILY_ID ? stripped : undefined) };
}

describe('physics.describe', () => {
  it('describes the active recipe without touching the session', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    const description = dataOf(describeOf(agent));
    assert.equal(description.version, 1);
    assert.equal(description.familyId, CAR_FAMILY_ID);
    assert.equal(description.presetId, before.recipe.presetId ?? null);
    assert.deepStrictEqual(description.physics, before.asset.metadata.physics);
    assert.equal(agent.getSnapshot().revision, before.revision);
    assert.equal(agent.getSnapshot().asset, before.asset);
  });

  it('describes a recipe sent in the input exactly as the session would after applying it, and applies nothing', () => {
    const agent = createStudioAgent();
    const candidate = recipeWith({ 'car.lengthMeters': 3.9, 'powertrain.outputClass': 'performance' });
    const revisionBefore = agent.getSnapshot().revision;
    const described = dataOf(describeOf(agent, { recipe: candidate }));
    assert.equal(agent.getSnapshot().revision, revisionBefore);
    assert.notEqual(agent.getSnapshot().recipe.parameters['car.lengthMeters'], 3.9);
    agent.registry.dispatch('recipe.import', { json: JSON.stringify(candidate) });
    assert.deepStrictEqual(described, dataOf(describeOf(agent)));
  });

  it('describes a preset exactly as the session would after applying it, and applies nothing', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    const described = dataOf(describeOf(agent, { presetId: 'car.eletrico-urbano' }));
    assert.equal(agent.getSnapshot().revision, before.revision);
    assert.equal(agent.getSnapshot().recipe, before.recipe);
    assert.equal(described.presetId, 'car.eletrico-urbano');
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.eletrico-urbano' }).ok);
    assert.deepStrictEqual(described, dataOf(describeOf(agent)));
  });

  it('answers the same bytes twice, with no clock in the output', () => {
    const agent = createStudioAgent();
    const first = JSON.stringify(dataOf(describeOf(agent)));
    assert.equal(first, JSON.stringify(dataOf(describeOf(agent))));
    assert.doesNotMatch(first, /timestamp|createdAt|updatedAt|"date"/i);
  });

  it('reads mass, distribution, engine, tire and suspension off the same numbers the asset carries', () => {
    const agent = createStudioAgent();
    const description = dataOf(describeOf(agent));
    const { physics } = description;
    const massClass = CAR_MASS_CLASSES[description.mass.classId as keyof typeof CAR_MASS_CLASSES];
    assert.equal(description.mass.kilograms, physics.massKilograms);
    assert.equal(description.mass.classLabel, massClass.label);
    assert.deepStrictEqual(description.mass.classRangeKilograms, massClass.massRangeKilograms);
    assert.equal(description.mass.provenance, physics.provenance['massKilograms']);
    assert.equal(description.mass.classRangeProvenance, 'design-range');
    assert.equal(description.weightDistribution.frontFraction, physics.frontWeightFraction);
    assert.equal(description.weightDistribution.frontPercent, physics.frontWeightFraction * 100);
    assert.ok(Math.abs(description.weightDistribution.frontPercent + description.weightDistribution.rearPercent - 100) < 1e-9);
    assert.ok(Math.abs(description.weightDistribution.frontAxleKilograms + description.weightDistribution.rearAxleKilograms - physics.massKilograms) < 1e-6);
    assert.equal(description.weightDistribution.provenance, physics.provenance['frontWeightFraction']);
    assert.equal(description.centerOfMass.heightMeters, physics.centerOfMassMeters[1]);
    assert.equal(description.engine.peakPowerKilowatts, physics.engine.peakPowerKilowatts);
    assert.equal(description.engine.redlineRevolutionsPerMinute, physics.engine.redlineRevolutionsPerMinute);
    assert.equal(description.engine.provenance['peakPowerKilowatts'], physics.provenance['engine.peakPowerKilowatts']);
    assert.equal(description.tire.frictionCoefficient, physics.tire.frictionCoefficient);
    assert.deepStrictEqual(description.suspension.front, physics.suspension.front);
    assert.deepStrictEqual(description.suspension.rear, physics.suspension.rear);
    assert.deepStrictEqual(description.gearing.gearRatios, physics.gearing.gearRatios);
  });

  it('reads the driven radius from the tire of the driven axle (both axles share one diameter today: the rule is what is pinned)', () => {
    const agent = createStudioAgent();
    for (const drivenAxles of ['front', 'rear', 'all']) {
      const { tire, physics } = dataOf(describeOf(agent, { recipe: recipeWith({ 'powertrain.enginePosition': 'front', 'powertrain.drivenAxles': drivenAxles }), includePerformance: false }));
      assert.equal(physics.drivenAxles, drivenAxles);
      assert.equal(tire.drivenRadiusMeters, drivenAxles === 'rear' ? tire.rearRadiusMeters : tire.frontRadiusMeters, drivenAxles);
    }
  });

  it('puts the dyno peaks and the straight-line run of the drivetrain in the output, with the rpm of each peak', () => {
    const agent = createStudioAgent();
    const description = dataOf(describeOf(agent));
    const drivetrain = deriveCarDrivetrain(agent.getSnapshot().recipe.parameters);
    assert.ok(drivetrain);
    const pull = runDynoPull(drivetrain.dynoPullInput);
    assert.deepStrictEqual(description.dynoPeaks.enginePower, pull.peakEnginePower);
    assert.deepStrictEqual(description.dynoPeaks.wheelTorque, pull.peakWheelTorque);
    assert.equal(description.dynoPeaks.dynoGear, pull.dynoGear);
    assert.ok(description.dynoPeaks.enginePower.revolutionsPerMinute > 0);
    assert.deepStrictEqual(description.performance, { ...simulateStraightLineRun(drivetrain.straightLineRunInput), stepSeconds: DYNO_STEP_SECONDS, provenance: 'derived' });
  });

  it('skips the straight-line run when includePerformance is false, and keeps the rest of the answer', () => {
    const agent = createStudioAgent();
    const full = dataOf(describeOf(agent));
    const lean = dataOf(describeOf(agent, { includePerformance: false }));
    assert.equal(lean.performance, null);
    assert.deepStrictEqual({ ...lean, performance: null, warnings: [] }, { ...full, performance: null, warnings: [] });
    assert.ok(lean.warnings.every((warning) => warning.code !== 'PHYSICS_RUN_NOT_REACHED'));
  });

  it('labels the Cd as estimated, with the estimator uncertainty, and the fallback drag area as not estimated', () => {
    const agent = createStudioAgent();
    const estimated = dataOf(describeOf(agent));
    assert.equal(estimated.aero.estimated, true);
    assert.equal(estimated.aero.uncertainty, DRAG_ESTIMATOR_UNCERTAINTY);
    assert.equal(estimated.aero.dragCoefficient, estimated.physics.aero?.dragCoefficient);
    assert.equal(estimated.aero.dragAreaSquareMeters, estimated.physics.aero?.dragAreaSquareMeters);

    const singleSeater = dataOf(describeOf(agent, { presetId: 'car.formula-1' }));
    assert.deepStrictEqual(singleSeater.aero, {
      estimated: false,
      dragCoefficient: null,
      uncertainty: null,
      frontalAreaSquareMeters: null,
      dragAreaSquareMeters: CAR_FALLBACK_DRAG_AREA_SQUARE_METERS,
    });
    assert.equal(CAR_FALLBACK_DRAG_AREA_SQUARE_METERS, 0.67);
    assert.ok(singleSeater.warnings.some((warning) => warning.code === 'CAR_CD_OUT_OF_SCOPE'));
  });

  it('carries the non-error diagnostics of the asset as warnings, in the asset order', () => {
    for (const presetId of ['car.formula-1', 'car.evo-sedan', 'car.pioneiro-1900']) {
      const agent = createStudioAgent();
      assert.ok(agent.registry.dispatch('preset.apply', { presetId }).ok);
      const expected = agent.getSnapshot().asset.diagnostics.filter((diagnostic) => diagnostic.severity !== 'error');
      assert.deepStrictEqual(dataOf(describeOf(agent)).warnings, expected, presetId);
    }
  });

  it('names the layout in Portuguese, without a position for an electric, and calls its gearbox single', () => {
    const agent = createStudioAgent();
    const electric = dataOf(describeOf(agent, { presetId: 'car.eletrico-urbano' }));
    assert.equal(electric.engine.type, 'electric');
    assert.equal(electric.gearing.profile, 'single');
    assert.match(electric.weightDistribution.layoutLabel, /^Elétrico · tração (dianteira|traseira|integral)$/);
    const combustion = dataOf(describeOf(agent, { recipe: recipeWith({ 'powertrain.type': 'combustion', 'powertrain.gearingProfile': 'short' }) }));
    assert.equal(combustion.gearing.profile, 'short');
    assert.match(combustion.weightDistribution.layoutLabel, /^Motor (dianteiro|recuado|central|traseiro) · tração (dianteira|traseira|integral)$/);
    assert.equal(describeCarLayout(recipeWith({ 'powertrain.type': 'combustion', 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'rear' }).parameters), 'Motor recuado · tração traseira');
  });

  it('adds one PHYSICS_RUN_NOT_REACHED warning per mark missed in physics.describe, and only the mode mark in physics.dyno', () => {
    const heavyAgent = createStudioAgent(registryWithOverweightCar());
    const described = dataOf(describeOf(heavyAgent));
    assert.deepStrictEqual(
      described.warnings.filter((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED').map((warning) => warning.path),
      ['performance.zeroToHundredSeconds', 'performance.quarterMileSeconds', 'performance.topSpeedKilometersPerHour'],
    );
    for (const warning of described.warnings.filter((entry) => entry.code === 'PHYSICS_RUN_NOT_REACHED')) {
      assert.equal(warning.severity, 'warning');
      assert.ok((warning.hint ?? '').length > 0);
    }

    const zeroToHundred = straightLineOf(dataOf(dynoOf(heavyAgent, { mode: 'zero-to-hundred' })));
    assert.equal(zeroToHundred.marks.zeroToHundredSeconds, null);
    assert.deepStrictEqual(
      zeroToHundred.warnings.filter((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED').map((warning) => warning.path),
      ['marks.zeroToHundredSeconds'],
    );

    const quarterMile = straightLineOf(dataOf(dynoOf(heavyAgent, { mode: 'quarter-mile' })));
    assert.equal(quarterMile.marks.quarterMileSeconds, null);
    assert.deepStrictEqual(
      quarterMile.warnings.filter((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED').map((warning) => warning.path),
      ['marks.quarterMileSeconds'],
    );

    const defaultAgent = createStudioAgent();
    assert.equal(dataOf(describeOf(defaultAgent)).warnings.some((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED'), false);
    assert.equal(dataOf(dynoOf(defaultAgent, { mode: 'zero-to-hundred' })).warnings.some((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED'), false);
  });

  describe('refuses what it cannot describe', () => {
    const agent = createStudioAgent();
    const cases: readonly { name: string; input: unknown; code: string; path: string; relatedPaths?: readonly string[] }[] = [
      { name: 'a non-object input', input: 'x', code: 'COMMAND_INVALID_INPUT', path: '$' },
      { name: 'a recipe that is not an object', input: { recipe: 'receita' }, code: 'COMMAND_INVALID_INPUT', path: 'recipe' },
      { name: 'a presetId that is not text', input: { presetId: 7 }, code: 'COMMAND_INVALID_INPUT', path: 'presetId' },
      { name: 'includePerformance that is not a boolean', input: { includePerformance: 'sim' }, code: 'COMMAND_INVALID_INPUT', path: 'includePerformance' },
      { name: 'a recipe and a presetId together', input: { recipe: recipeWith({}), presetId: 'car.hot-hatch' }, code: 'COMMAND_INVALID_INPUT', path: 'recipe', relatedPaths: ['presetId'] },
      { name: 'an unknown preset', input: { presetId: 'car.nope' }, code: 'PHYSICS_PRESET_NOT_FOUND', path: 'presetId' },
      { name: 'a recipe of a family nobody implements', input: { recipe: { ...recipeWith({}), generatorId: 'air.plane' } }, code: 'COMMAND_INVALID_INPUT', path: 'recipe.generatorId' },
    ];
    for (const { name, input, code, path, relatedPaths } of cases) {
      it(name, () => {
        assertRejected(agent, () => describeOf(agent, input), { code, path, ...(relatedPaths ? { relatedPaths } : {}) });
      });
    }

    it('a recipe that does not validate, with the very diagnostics of recipe.validate', () => {
      const invalid = recipeWith({ 'car.lengthMeters': 99 });
      const validation = agent.registry.dispatch('recipe.validate', { recipe: invalid });
      assert.equal(validation.ok, false);
      const diagnostics = assertRejected(agent, () => describeOf(agent, { recipe: invalid }), { code: validation.diagnostics[0]?.code ?? '', path: validation.diagnostics[0]?.path ?? '' });
      assert.deepStrictEqual(diagnostics, validation.diagnostics);
    });
  });
});

describe('physics.describe and physics.dyno beyond the car', () => {
  it('refuses a recipe of a registered family that has no physics derivation yet', () => {
    const car = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
    assert.ok(car);
    const toy: FamilyDescriptor = { ...car, id: 'ground.toy' };
    const generators: GeneratorRegistry = {
      listFamilies: () => [car, toy],
      getFamily: (familyId) => (familyId === CAR_FAMILY_ID ? car : familyId === toy.id ? toy : undefined),
    };
    const agent = createStudioAgent(generators);
    const toyRecipe: AssetRecipe = { ...agent.getSnapshot().recipe, generatorId: toy.id };
    assertRejected(agent, () => describeOf(agent, { recipe: toyRecipe }), { code: 'PHYSICS_FAMILY_UNSUPPORTED', path: 'familyId' });
    assertRejected(agent, () => dynoOf(agent, { mode: 'dyno-pull', recipe: toyRecipe }), { code: 'PHYSICS_FAMILY_UNSUPPORTED', path: 'familyId' });
  });

  it('refuses an asset whose powertrain layout gave no physics, from the session or from a recipe', () => {
    const agent = createStudioAgent(registryWithoutPhysics());
    const expected = { code: 'PHYSICS_LAYOUT_UNAVAILABLE', path: 'parameters.powertrain.drivenAxles', relatedPaths: ['powertrain.enginePosition'] } as const;
    assertRejected(agent, () => describeOf(agent), expected);
    assertRejected(agent, () => describeOf(agent, { recipe: agent.getSnapshot().recipe }), expected);
    assertRejected(agent, () => describeOf(agent, { presetId: 'car.hot-hatch' }), expected);
    assertRejected(agent, () => dynoOf(agent, { mode: 'dyno-pull' }), expected);
  });
});

describe('physics.dyno', () => {
  const agent = createStudioAgent();
  const drivetrain = deriveCarDrivetrain(agent.getSnapshot().recipe.parameters);
  assert.ok(drivetrain);

  it('returns the dyno pull curves and peaks verbatim, in the gear the dyno uses', () => {
    const result = dataOf(dynoOf(agent, { mode: 'dyno-pull' }));
    if (result.mode !== 'dyno-pull') assert.fail(`expected the dyno pull, got ${result.mode}`);
    const pull = runDynoPull(drivetrain.dynoPullInput);
    assert.equal(result.version, 1);
    assert.equal(result.familyId, CAR_FAMILY_ID);
    assert.equal(result.dynoGear, pull.dynoGear);
    assert.equal(result.dynoGearRatio, pull.dynoGearRatio);
    assert.equal(result.finalDriveRatio, drivetrain.gearing.finalDriveRatio);
    assert.equal(result.efficiency, drivetrain.gearing.efficiency);
    assert.deepStrictEqual(result.engineCurve, pull.engineCurve);
    assert.deepStrictEqual(result.wheelCurve, pull.wheelCurve);
    assert.deepStrictEqual(result.peaks, { engineTorque: pull.peakEngineTorque, enginePower: pull.peakEnginePower, wheelTorque: pull.peakWheelTorque, wheelPower: pull.peakWheelPower });
    assert.deepStrictEqual(result.provenance, agent.getSnapshot().asset.metadata.physics?.provenance);
  });

  it('cuts the 0–100 samples at the mark and ends them on the exact 100 km/h', () => {
    const result = straightLineOf(dataOf(dynoOf(agent, { mode: 'zero-to-hundred' })));
    assert.equal(result.mode, 'zero-to-hundred');
    assert.deepStrictEqual(result.marks, simulateStraightLineRun(drivetrain.straightLineRunInput));
    assert.equal(result.stepSeconds, DYNO_STEP_SECONDS);
    assert.equal(result.sampleIntervalSeconds, SAMPLE_INTERVAL_SECONDS);
    const last = result.samples[result.samples.length - 1];
    const previous = result.samples[result.samples.length - 2];
    assert.ok(last && previous && result.marks.zeroToHundredSeconds !== null);
    assert.equal(last.timeSeconds, result.marks.zeroToHundredSeconds);
    assert.equal(last.speedKilometersPerHour, 100);
    assert.ok(previous.speedKilometersPerHour < 100);
    assert.ok(result.samples.length < 400, 'only the 0–100, not the 60 s');
  });

  it('cuts the quarter-mile samples at the line and ends them on the exact 402.336 m', () => {
    const result = straightLineOf(dataOf(dynoOf(agent, { mode: 'quarter-mile' })));
    assert.equal(result.mode, 'quarter-mile');
    const last = result.samples[result.samples.length - 1];
    assert.ok(last && result.marks.quarterMileSeconds !== null);
    assert.equal(last.timeSeconds, result.marks.quarterMileSeconds);
    assert.equal(last.distanceMeters, QUARTER_MILE_METERS);
    assert.equal(last.speedKilometersPerHour, result.marks.quarterMileSpeedKilometersPerHour);
  });

  it('runs a recipe sent in the input without applying it', () => {
    const before = agent.getSnapshot().revision;
    const slowRecipe = recipeWith({ 'powertrain.outputClass': 'economy', 'powertrain.gearingProfile': 'long' });
    const sent = straightLineOf(dataOf(dynoOf(agent, { mode: 'zero-to-hundred', recipe: slowRecipe })));
    const session = straightLineOf(dataOf(dynoOf(agent, { mode: 'zero-to-hundred' })));
    assert.equal(agent.getSnapshot().revision, before);
    assert.ok((sent.marks.zeroToHundredSeconds ?? 0) > (session.marks.zeroToHundredSeconds ?? Infinity), 'the economy car is slower than the session car');
  });

  it('answers the same bytes twice, with no clock in the output', () => {
    for (const mode of ['dyno-pull', 'zero-to-hundred', 'quarter-mile']) {
      const first = JSON.stringify(dataOf(dynoOf(agent, { mode })));
      assert.equal(first, JSON.stringify(dataOf(dynoOf(agent, { mode }))), mode);
      assert.doesNotMatch(first, /timestamp|createdAt|updatedAt|"date"/i, mode);
    }
  });

  it('carries the warnings of the asset: the single-seater is out of the drag estimator', () => {
    const singleSeater = createStudioAgent();
    assert.ok(singleSeater.registry.dispatch('preset.apply', { presetId: 'car.formula-1' }).ok);
    const result = dataOf(dynoOf(singleSeater, { mode: 'dyno-pull' }));
    assert.ok(result.warnings.some((warning) => warning.code === 'CAR_CD_OUT_OF_SCOPE'));
  });

  it('runs the thermodynamic cycle model when asked, and says so in the result', () => {
    const thermo = straightLineOf(dataOf(dynoOf(agent, { mode: 'zero-to-hundred', engineModel: 'thermo' })));
    assert.equal(thermo.engineModel, 'thermo');
    assert.ok(thermo.marks.zeroToHundredSeconds !== null && thermo.marks.zeroToHundredSeconds > 3 && thermo.marks.zeroToHundredSeconds < 25, `${thermo.marks.zeroToHundredSeconds}`);
    const table = straightLineOf(dataOf(dynoOf(agent, { mode: 'zero-to-hundred' })));
    assert.equal(table.engineModel, undefined);
    assert.notDeepEqual(thermo.marks, table.marks);
  });

  it('draws a different curve with the thermodynamic model than with the table', () => {
    const thermoResult = dataOf(dynoOf(agent, { mode: 'dyno-pull', engineModel: 'thermo' }));
    if (thermoResult.mode !== 'dyno-pull') assert.fail('expected the dyno pull');
    const tableResult = dataOf(dynoOf(agent, { mode: 'dyno-pull' }));
    if (tableResult.mode !== 'dyno-pull') assert.fail('expected the dyno pull');
    assert.notDeepEqual(thermoResult.engineCurve, tableResult.engineCurve);
    assert.ok(thermoResult.engineCurve.every((point) => Number.isFinite(point.torqueNewtonMeters) && point.torqueNewtonMeters >= 0));
  });

  describe('refuses what it cannot run', () => {
    const cases: readonly { name: string; input: unknown; code: string; path: string }[] = [
      { name: 'a non-object input', input: 42, code: 'COMMAND_INVALID_INPUT', path: '$' },
      { name: 'a missing mode', input: {}, code: 'COMMAND_INVALID_INPUT', path: 'mode' },
      { name: 'a mode nobody knows', input: { mode: 'drag-race' }, code: 'COMMAND_INVALID_INPUT', path: 'mode' },
      { name: 'a presetId passed to physics.dyno', input: { mode: 'dyno-pull', presetId: 'car.hot-hatch' }, code: 'COMMAND_INVALID_INPUT', path: 'presetId' },
      { name: 'a recipe that is not an object', input: { mode: 'dyno-pull', recipe: 3 }, code: 'COMMAND_INVALID_INPUT', path: 'recipe' },
      { name: 'a recipe of a family nobody implements', input: { mode: 'dyno-pull', recipe: { ...recipeWith({}), generatorId: 'air.plane' } }, code: 'COMMAND_INVALID_INPUT', path: 'recipe.generatorId' },
      { name: 'an engineModel nobody knows', input: { mode: 'dyno-pull', engineModel: 'steam' }, code: 'COMMAND_INVALID_INPUT', path: 'engineModel' },
      { name: 'the thermodynamic model on an electric recipe', input: { mode: 'dyno-pull', engineModel: 'thermo', recipe: recipeWith({ 'powertrain.type': 'electric' }) }, code: 'COMMAND_INVALID_INPUT', path: 'engineModel' },
      { name: 'the thermodynamic model on a rotary recipe', input: { mode: 'dyno-pull', engineModel: 'thermo', recipe: recipeWith({ 'powertrain.engineLayout': 'rotary-2' }) }, code: 'COMMAND_INVALID_INPUT', path: 'engineModel' },
    ];
    for (const { name, input, code, path } of cases) {
      it(name, () => {
        assertRejected(agent, () => dynoOf(agent, input), { code, path });
      });
    }

    it('lists the three modes in the hint of a bad mode', () => {
      const [first] = dynoOf(agent, { mode: 'x' }).diagnostics;
      assert.match(first?.message ?? '', /dyno-pull, zero-to-hundred, quarter-mile/);
    });
  });
});

describe('recommendedRangesFor', () => {
  const trimmedMassOf = (parameters: AssetRecipe['parameters'], trimPercent: number): number =>
    deriveCarMassProperties({ ...parameters, 'chassis.massTrimPercent': trimPercent }).massKilograms;

  it('keeps the mass inside the class range at both ends of the trim band, and out of it one step past an end, for every preset', () => {
    for (const preset of PRESETS) {
      const { parameters } = presetRecipe(preset);
      const { massClass } = deriveCarMassProperties(parameters);
      const [minimumKilograms, maximumKilograms] = CAR_MASS_CLASSES[massClass].massRangeKilograms;
      const range = recommendedRangesFor(parameters)['chassis.massTrimPercent'];
      assert.ok(Number.isInteger(range.min) && Number.isInteger(range.max), preset.id);
      assert.ok(range.min >= MASS_TRIM_MIN_PERCENT && range.max <= MASS_TRIM_MAX_PERCENT && range.min <= range.max, `${preset.id}: ${range.min}..${range.max}`);
      const lowMass = trimmedMassOf(parameters, range.min);
      const highMass = trimmedMassOf(parameters, range.max);
      const isReachable = highMass >= minimumKilograms && lowMass <= maximumKilograms;
      if (!isReachable) continue;
      assert.ok(lowMass >= minimumKilograms - 1e-9 && lowMass <= maximumKilograms + 1e-9, `${preset.id}: ${lowMass} at ${range.min}%`);
      assert.ok(highMass >= minimumKilograms - 1e-9 && highMass <= maximumKilograms + 1e-9, `${preset.id}: ${highMass} at ${range.max}%`);
      if (range.min > MASS_TRIM_MIN_PERCENT) assert.ok(trimmedMassOf(parameters, range.min - 1) < minimumKilograms, `${preset.id}: ${range.min - 1}% is still in the class`);
      if (range.max < MASS_TRIM_MAX_PERCENT) assert.ok(trimmedMassOf(parameters, range.max + 1) > maximumKilograms, `${preset.id}: ${range.max + 1}% is still in the class`);
    }
  });

  it('does not depend on the trim already applied: the band is the same wherever the slider sits', () => {
    const { parameters } = presetRecipe(presetOf('car.sedan-familiar'));
    const reference = recommendedRangesFor({ ...parameters, 'chassis.massTrimPercent': 0 })['chassis.massTrimPercent'];
    for (const trimPercent of [-15, -7, 9, 15]) {
      const range = recommendedRangesFor({ ...parameters, 'chassis.massTrimPercent': trimPercent })['chassis.massTrimPercent'];
      assert.deepStrictEqual({ min: range.min, max: range.max }, { min: reference.min, max: reference.max }, `trim ${trimPercent}`);
    }
  });

  it('collapses the band to one end when the class is out of reach of the slider', () => {
    const heavy = recipeWith({ 'car.bodyStyle': 'hatch', 'car.lengthMeters': 5.2, 'car.widthMeters': 2.1, 'car.heightMeters': 2.0, 'chassis.structure': 'body-on-frame' });
    const light = recipeWith({ 'car.bodyStyle': 'hatch', 'car.lengthMeters': 3.2, 'car.widthMeters': 1.5, 'car.heightMeters': 1.35, 'chassis.structure': 'carbon-monocoque' });
    const collapsed = [heavy, light].map((recipe) => recommendedRangesFor(recipe.parameters)['chassis.massTrimPercent']);
    for (const range of collapsed) assert.ok(range.min >= MASS_TRIM_MIN_PERCENT && range.max <= MASS_TRIM_MAX_PERCENT && range.min <= range.max, `${range.min}..${range.max}`);
    assert.ok(collapsed.some((range) => range.min === range.max), `at least one of the two extremes is out of reach: ${JSON.stringify(collapsed)}`);
  });

  it('gives mass the mass class band and suspension the proportion segment band, including reference-style fallback', () => {
    for (const preset of PRESETS) {
      const { parameters } = presetRecipe(preset);
      const ranges = recommendedRangesFor(parameters);
      const { massClass } = deriveCarMassProperties(parameters);
      const segment = classifyProportionSegment(parameters);
      const expectedMassLabel = segment ? CAR_MASS_CLASSES[massClass].label : `${CAR_MASS_CLASSES[massClass].label} (estilo de referência)`;
      const expectedSuspensionLabel = segment ? CAR_MASS_CLASSES[segment].label : 'Cupê esportivo (estilo de referência)';
      const frequency = ranges['suspension.rideFrequencyHertz'];
      const damping = ranges['suspension.dampingRatio'];
      assert.ok(frequency.min >= RIDE_FREQUENCY_MIN_HERTZ && frequency.max <= RIDE_FREQUENCY_MAX_HERTZ && frequency.min < frequency.max, preset.id);
      assert.ok(damping.min >= DAMPING_RATIO_MIN && damping.max <= DAMPING_RATIO_MAX && damping.min < damping.max, preset.id);
      assert.equal(ranges['chassis.massTrimPercent'].label, expectedMassLabel, preset.id);
      assert.equal(frequency.label, expectedSuspensionLabel, preset.id);
      assert.equal(damping.label, expectedSuspensionLabel, preset.id);
      assert.deepStrictEqual([frequency.provenance, frequency.source, damping.provenance, damping.source], ['design-range', 'design-range', 'design-range', 'design-range']);
      assert.deepStrictEqual([ranges['chassis.massTrimPercent'].provenance, ranges['chassis.massTrimPercent'].source], ['derived', 'CAR_MASS_CLASSES']);
    }

    const mini = recommendedRangesFor(presetRecipe(presetOf('car.mini-classico')).parameters);
    assert.equal(mini['chassis.massTrimPercent'].label, 'Hatch urbano');
    assert.deepStrictEqual(mini['suspension.rideFrequencyHertz'], {
      min: 1.35,
      max: 1.6,
      label: 'Sedã',
      provenance: 'design-range',
      source: 'design-range',
    });
    assert.deepStrictEqual(mini['suspension.dampingRatio'], {
      min: 0.3,
      max: 0.32,
      label: 'Sedã',
      provenance: 'design-range',
      source: 'design-range',
    });
  });

  it('gives the SUV a softer ride than the sport coupe, and the open cockpit the reference coupe band', () => {
    const suv = recommendedRangesFor(presetRecipe(presetOf('car.suv-urbano')).parameters)['suspension.rideFrequencyHertz'];
    const formula = recommendedRangesFor(presetRecipe(presetOf('car.formula-1')).parameters);
    assert.equal(formula['suspension.rideFrequencyHertz'].label, 'Cupê esportivo (estilo de referência)');
    assert.equal(formula['chassis.massTrimPercent'].label, 'Cupê esportivo (estilo de referência)');
    assert.ok(suv.max < formula['suspension.rideFrequencyHertz'].min);
  });
});

describe('family.describe recommendedRange', () => {
  it('adds the range to the three keys of the active family, and to no other parameter', () => {
    const agent = createStudioAgent();
    const description = dataOf(agent.registry.dispatch<{ parameters: Record<string, unknown>[] }>('family.describe', { familyId: CAR_FAMILY_ID }));
    const expected = recommendedRangesFor(agent.getSnapshot().recipe.parameters);
    const withRange = description.parameters.filter((parameter) => 'recommendedRange' in parameter).map((parameter) => parameter['key']);
    assert.deepStrictEqual([...withRange].sort(), [...RECOMMENDED_KEYS].sort());
    for (const key of RECOMMENDED_KEYS) {
      const parameter = description.parameters.find((candidate) => candidate['key'] === key);
      assert.deepStrictEqual(parameter?.['recommendedRange'], expected[key as keyof typeof expected], key);
    }
  });

  it('follows the active recipe: the band moves with the car, and the output stays plain data', () => {
    const agent = createStudioAgent();
    const rangeOf = (): unknown => {
      const description = dataOf(agent.registry.dispatch<{ parameters: Record<string, unknown>[] }>('family.describe', { familyId: CAR_FAMILY_ID }));
      return description.parameters.find((parameter) => parameter['key'] === 'suspension.rideFrequencyHertz')?.['recommendedRange'];
    };
    const before = rangeOf();
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.picape-trabalho' }).ok);
    assert.notDeepEqual(rangeOf(), before);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(rangeOf())), rangeOf());
  });

  it('gives no range when the family described is not the active one', () => {
    const car = createGeneratorRegistry().getFamily(CAR_FAMILY_ID);
    assert.ok(car);
    const toy: FamilyDescriptor = { ...car, id: 'ground.toy' };
    const generators: GeneratorRegistry = {
      listFamilies: () => [car, toy],
      getFamily: (familyId) => (familyId === CAR_FAMILY_ID ? car : familyId === toy.id ? toy : undefined),
    };
    const agent = createStudioAgent(generators);
    const description = dataOf(agent.registry.dispatch<{ parameters: Record<string, unknown>[] }>('family.describe', { familyId: toy.id }));
    assert.ok(description.parameters.every((parameter) => !('recommendedRange' in parameter)));
  });
});

describe('session.setViewport dynoMode', () => {
  const viewportOf = (agent: StudioAgent): { playMode: boolean; dynoMode: boolean } => agent.getSnapshot().viewport;

  it('starts off, and turns on and off', () => {
    const agent = createStudioAgent();
    assert.equal(viewportOf(agent).dynoMode, false);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { dynoMode: true } }).ok);
    assert.equal(viewportOf(agent).dynoMode, true);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { dynoMode: false } }).ok);
    assert.equal(viewportOf(agent).dynoMode, false);
  });

  it('turns the other mode off when one turns on, in both directions', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } }).ok);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { dynoMode: true } }).ok);
    assert.deepStrictEqual({ play: viewportOf(agent).playMode, dyno: viewportOf(agent).dynoMode }, { play: false, dyno: true });
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } }).ok);
    assert.deepStrictEqual({ play: viewportOf(agent).playMode, dyno: viewportOf(agent).dynoMode }, { play: true, dyno: false });
  });

  it('keeps the other mode when the patch turns one off', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { dynoMode: true } }).ok);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { playMode: false } }).ok);
    assert.equal(viewportOf(agent).dynoMode, true);
  });

  it('refuses both modes on in the same patch, and leaves the viewport as it was', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot().viewport;
    const result = agent.registry.dispatch('session.setViewport', { viewport: { playMode: true, dynoMode: true } });
    assert.equal(result.ok, false);
    assert.equal(result.diagnostics[0]?.code, 'COMMAND_INVALID_INPUT');
    assert.equal(result.diagnostics[0]?.message, '`playMode` e `dynoMode` não podem ficar ligados ao mesmo tempo.');
    assert.equal(agent.getSnapshot().viewport, before);
  });

  it('refuses a dynoMode that is not a boolean', () => {
    const agent = createStudioAgent();
    const result = agent.registry.dispatch('session.setViewport', { viewport: { dynoMode: 'sim' } });
    assert.equal(result.ok, false);
    assert.equal(agent.getSnapshot().viewport.dynoMode, false);
  });
});
