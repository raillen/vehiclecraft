// Module `suspension` v1, pure suspension derivation, CAR_SUSPENSION_ARCH_CLASH and single steering source
// (docs/vehicles/modules/suspension.md, "Testes exigidos (Fase 2)"; ADR-21, Fase 2).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createStudioAgent, type PartPreview } from '../src/agent/commands';
import { buildStandardAnimations } from '../src/generators/shared/animation';
import { planDrive } from '../src/generators/shared/drive-motion';
import { composeVehicleSchema } from '../src/model/assets/composition';
import type { AssetPart, Diagnostic, NamedPivot, ParameterRecord } from '../src/model/assets/contract';
import { isParameterVisible, type PartParameterDefinition } from '../src/model/assets/parameter-schema';
import { validateParameterValue } from '../src/model/assets/validation';
import { CAR_MAX_STEER_DEGREES, computeCarLayout } from '../src/model/families/ground/car';
import { deriveCarSuspension, suspensionArchClashWarning } from '../src/model/families/ground/car/physics';
import { BASE_MODULE } from '../src/model/modules/base';
import {
  DEFAULT_DAMPING_RATIO,
  DEFAULT_FRONT_SUSPENSION_TYPE,
  DEFAULT_REAR_SUSPENSION_TYPE,
  DEFAULT_RIDE_FREQUENCY_HERTZ,
  DEFAULT_SUSPENSION_TRAVEL_CLASS,
  readDampingRatio,
  readRideFrequencyHertz,
  readSuspensionTravelClass,
  SUSPENSION_MODULE,
  SUSPENSION_MODULE_VERSION,
  SUSPENSION_TRAVEL_CLASSES,
  type SuspensionTravelClass,
} from '../src/model/modules/suspension';
import {
  deriveAckermannOuterSteerDegrees,
  deriveSuspension,
  GRAVITY_METERS_PER_SECOND_SQUARED,
  SUSPENSION_TRAVEL_SPECS,
  type DeriveSuspensionInput,
} from '../src/model/physics/suspension';
import { driveBodyOf } from '../src/model/play/drive-physics';
import { car, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const errorsOf = (diagnostics: readonly Diagnostic[]): Diagnostic[] => diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
const relativeDifference = (actual: number, expected: number): number => Math.abs(actual - expected) / Math.abs(expected);
const partDefinition = (key: string): PartParameterDefinition => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && definition.type === 'part', key);
  return definition;
};
const textureSeeds = (parts: readonly AssetPart[]): number[] => parts.map((part) => part.material.textureSeed);

const baseInput: DeriveSuspensionInput = {
  sprungMassPerWheelKilograms: 300,
  rideFrequencyHertz: 1.5,
  dampingRatio: 0.31,
  travelClass: 'hatch-sedan',
  trackWidthMeters: 1.55,
  wheelbaseMeters: 2.48,
  steerable: true,
  innerMaxSteerDegrees: 35,
  tireRadiusMeters: 0.316,
  archGapMillimeters: 32,
};

describe('suspension module v1 and schema composition', () => {
  it('declares suspension v1 and adds 5 metadata-only keys in the chassis group (110 total car parameters after the PR #5 merge; 112 after the Fase 3 powertrain v6 adds outputClass and gearingProfile; 113 after powertrain v7 adds engineLayout)', () => {
    assert.equal(SUSPENSION_MODULE_VERSION, 1);
    assert.equal(car.schema.length, 113);
    const keys = [
      'suspension.frontType',
      'suspension.rearType',
      'suspension.travelClass',
      'suspension.rideFrequencyHertz',
      'suspension.dampingRatio',
    ];
    for (const key of keys) {
      const definition = car.schema.find((candidate) => candidate.key === key);
      assert.ok(definition, key);
      assert.equal(definition.owner, 'suspension', key);
      assert.equal(definition.group, 'chassis', key);
      assert.equal(definition.affects, 'metadata', key);
      assert.ok(definition.subSeedComponent.startsWith('suspension:'), key);
      assert.equal(isParameterVisible(definition, car.createDefaultRecipe(0).parameters), true, key);
    }
  });

  it('gives each card key distinct SVG icons, Portuguese labels and descriptions, and empty previewTags', () => {
    for (const key of ['suspension.frontType', 'suspension.rearType', 'suspension.travelClass']) {
      const definition = partDefinition(key);
      assert.deepEqual(definition.previewTags, [], key);
      const icons = definition.choices.map((choice) => choice.icon);
      assert.equal(new Set(icons).size, icons.length, `${key} icons must be distinct`);
      for (const choice of definition.choices) {
        assert.ok(choice.label.length > 0 && choice.description.length > 0, `${key}:${choice.value}`);
      }
    }
    const frontIcons = partDefinition('suspension.frontType').choices.map((choice) => choice.icon);
    const rearIcons = partDefinition('suspension.rearType').choices.map((choice) => choice.icon);
    for (const icon of frontIcons) assert.ok(rearIcons.includes(icon), `shared type icon ${icon}`);
  });

  it('narrows ground.car frontType to exclude torsion-beam while keeping all 5 in the standalone module', () => {
    assert.equal(partDefinition('suspension.frontType').choices.some((choice) => choice.value === 'torsion-beam'), false);
    assert.equal(partDefinition('suspension.rearType').choices.some((choice) => choice.value === 'torsion-beam'), true);
    const standaloneFront = SUSPENSION_MODULE.schema.find((definition) => definition.key === 'suspension.frontType');
    assert.ok(standaloneFront && standaloneFront.type === 'part');
    assert.equal(standaloneFront.choices.some((choice) => choice.value === 'torsion-beam'), true);
  });
});

describe('deriveSuspension pure formulas', () => {
  it('matches static sag δ = m·g/k within 1 % across 3 masses × 3 frequencies', () => {
    for (const mass of [220, 350, 580]) {
      for (const frequency of [1.1, 1.5, 2.2]) {
        const result = deriveSuspension({ ...baseInput, sprungMassPerWheelKilograms: mass, rideFrequencyHertz: frequency });
        const expectedSagMillimeters = ((mass * GRAVITY_METERS_PER_SECOND_SQUARED) / result.springRateNewtonsPerMeter) * 1000;
        assert.ok(relativeDifference(result.staticDeflectionMillimeters, expectedSagMillimeters) < 0.01, `${mass}kg@${frequency}Hz`);
      }
    }
  });

  it('computes damping c = 2ζ·√(kr·m) using the exact ride rate kr = m·(2πf)² (fails if another rate is substituted)', () => {
    for (const mass of [250, 300, 480]) {
      for (const frequency of [1.2, 1.5, 2.0]) {
        for (const dampingRatio of [0.22, 0.31, 0.65]) {
          const result = deriveSuspension({
            ...baseInput,
            sprungMassPerWheelKilograms: mass,
            rideFrequencyHertz: frequency,
            dampingRatio,
          });
          const rideRate = mass * (2 * Math.PI * frequency) ** 2;
          const expectedDamping = 2 * dampingRatio * Math.sqrt(rideRate * mass);
          assert.ok(relativeDifference(result.springRateNewtonsPerMeter, rideRate) < 1e-12);
          assert.ok(relativeDifference(result.dampingNewtonSecondsPerMeter, expectedDamping) < 1e-12);
          assert.ok(relativeDifference(result.dampingNewtonSecondsPerMeter, 2 * dampingRatio * Math.sqrt(result.springRateNewtonsPerMeter * mass)) < 1e-12);
          // Guard against accidental swap to a higher wheel rate (e.g. +20 % when tire stiffness enters later).
          const wrongDamping = 2 * dampingRatio * Math.sqrt(rideRate * 1.2 * mass);
          assert.ok(relativeDifference(result.dampingNewtonSecondsPerMeter, wrongDamping) > 0.05);
        }
      }
    }
  });

  it('computes 100 % Ackermann: 35° inner with track 1.55 m and wheelbase 2.48 m gives 26.0° ± 0.05°, and zero gives zero', () => {
    const outer = deriveAckermannOuterSteerDegrees({ innerMaxSteerDegrees: 35, trackWidthMeters: 1.55, wheelbaseMeters: 2.48 });
    assert.ok(Math.abs(outer - 26.0) <= 0.05, `got ${outer}`);
    const steered = deriveSuspension(baseInput);
    assert.ok(steered.steer);
    assert.equal(steered.steer.innerMaxSteerDegrees, 35);
    assert.ok(Math.abs(steered.steer.outerMaxSteerDegrees - 26.0) <= 0.05);

    const zeroSteer = deriveSuspension({ ...baseInput, innerMaxSteerDegrees: 0 });
    assert.deepEqual(zeroSteer.steer, { innerMaxSteerDegrees: 0, outerMaxSteerDegrees: 0 });

    const nonSteerable = deriveSuspension({ ...baseInput, steerable: false, innerMaxSteerDegrees: 35 });
    assert.equal(nonSteerable.steer, undefined);
  });

  it('keeps physical travel per class (65 % jounce / 35 % rebound) and caps visual jounce at archGap + 5 mm', () => {
    const expectedMidpoints: Readonly<Record<SuspensionTravelClass, number>> = {
      sport: (51 + 102) / 2,
      'hatch-sedan': (76 + 127) / 2,
      suv: (150 + 180) / 2,
      pickup: (200 + 250) / 2,
    };
    for (const travelClass of SUSPENSION_TRAVEL_CLASSES) {
      const spec = SUSPENSION_TRAVEL_SPECS[travelClass];
      assert.ok(spec.designArchGapRangeMillimeters[0] < spec.designArchGapRangeMillimeters[1], travelClass);
      const total = expectedMidpoints[travelClass];
      for (const archGapMillimeters of [15, 32, 60, 200]) {
        const result = deriveSuspension({ ...baseInput, travelClass, archGapMillimeters });
        assert.ok(relativeDifference(result.totalTravelMillimeters, total) < 1e-12, travelClass);
        assert.ok(relativeDifference(result.jounceTravelMillimeters, total * 0.65) < 1e-12, travelClass);
        assert.ok(relativeDifference(result.reboundTravelMillimeters, total * 0.35) < 1e-12, travelClass);
        assert.ok(result.visualJounceMillimeters <= archGapMillimeters + 5 + 1e-12, `${travelClass}@${archGapMillimeters}`);
        assert.equal(result.visualJounceMillimeters, Math.min(result.jounceTravelMillimeters, archGapMillimeters + 5));
        assert.equal(result.archGapMillimeters, archGapMillimeters);
      }
    }
  });

  it('computes class midpoints for caster, KPI, camber, toe and mechanical trail with provenance', () => {
    const hatch = deriveSuspension({ ...baseInput, travelClass: 'hatch-sedan', tireRadiusMeters: 0.316 });
    assert.equal(hatch.casterDegrees, 4);
    assert.equal(hatch.kingpinInclinationDegrees, 10);
    assert.equal(hatch.camberDegrees, -0.5);
    assert.equal(hatch.toeMillimeters, 1);
    assert.ok(Math.abs(hatch.mechanicalTrailMillimeters - 0.316 * Math.tan((4 * Math.PI) / 180) * 1000) < 1e-9);
    assert.equal(hatch.provenance['totalTravelMillimeters'], 'dossie');
    assert.equal(hatch.provenance['casterDegrees'], 'design-range');
    assert.equal(hatch.provenance['mechanicalTrailMillimeters'], 'derived');
    assert.equal(hatch.provenance['steer.outerMaxSteerDegrees'], 'derived');

    const sport = deriveSuspension({ ...baseInput, travelClass: 'sport' });
    assert.equal(sport.casterDegrees, 6);
    assert.equal(sport.kingpinInclinationDegrees, 8.5);
    assert.equal(sport.camberDegrees, -1.5);
  });
});

describe('ground.car suspension wiring, presets and CAR_SUSPENSION_ARCH_CLASH', () => {
  it('is bit-for-bit deterministic across all presets and leaves steer undefined on the rear axle', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const a = deriveCarSuspension(parameters);
      const b = deriveCarSuspension({ ...parameters });
      assert.deepStrictEqual(a, b, preset.id);
      assert.ok(a.front && a.rear, preset.id);
      assert.ok(a.front.steer && a.front.steer.innerMaxSteerDegrees === CAR_MAX_STEER_DEGREES, preset.id);
      assert.ok(a.front.steer.outerMaxSteerDegrees > 0 && a.front.steer.outerMaxSteerDegrees < CAR_MAX_STEER_DEGREES, preset.id);
      assert.equal(a.rear.steer, undefined, preset.id);
    }
  });

  it('returns null axles when the powertrain layout is unavailable', () => {
    const props = deriveCarSuspension(recipeWith({ 'powertrain.enginePosition': 'mid', 'powertrain.drivenAxles': 'front' }).parameters);
    assert.equal(props.front, null);
    assert.equal(props.rear, null);
  });

  it('keeps regulatory radial arch clearance >= 10 mm (N11) and zero collider/geometry errors (N12) on all presets', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const layout = computeCarLayout(parameters);
      assert.ok(layout.archClearance * 1000 >= 10, `${preset.id} arch clearance`);
      const asset = generateValid(presetRecipe(preset, 0));
      assert.deepEqual(errorsOf(asset.diagnostics), [], preset.id);
      assert.ok(asset.metadata.collisionBounds.every((box) => box.min.every(Number.isFinite) && box.max.every(Number.isFinite)), preset.id);
    }
  });

  it('fires CAR_SUSPENSION_ARCH_CLASH below the class minimum and clears when the gap fits', () => {
    const minimums: readonly [SuspensionTravelClass, number][] = [
      ['sport', 20],
      ['hatch-sedan', 30],
      ['suv', 40],
      ['pickup', 40],
    ];
    for (const [travelClass, minGap] of minimums) {
      const below = recipeWith({ 'suspension.travelClass': travelClass, 'car.archClearanceMm': minGap - 5 }).parameters;
      const warning = suspensionArchClashWarning(below);
      assert.ok(warning, `${travelClass} at ${minGap - 5}mm`);
      assert.equal(warning.code, 'CAR_SUSPENSION_ARCH_CLASH');
      assert.equal(warning.severity, 'warning');
      assert.equal(warning.path, 'parameters.car.archClearanceMm');
      assert.deepEqual(warning.relatedPaths, ['car.archClearanceMm', 'suspension.travelClass']);
      assert.match(warning.message, /na tela/);
      assert.match(warning.hint ?? '', /Folga da caixa de roda/);

      const exact = recipeWith({ 'suspension.travelClass': travelClass, 'car.archClearanceMm': minGap }).parameters;
      assert.equal(suspensionArchClashWarning(exact), null, `${travelClass} at ${minGap}mm`);
    }
  });

  it('triggers no CAR_SUSPENSION_ARCH_CLASH on any official preset', () => {
    for (const preset of PRESETS) {
      const warning = car.validateRecipe(presetRecipe(preset)).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_SUSPENSION_ARCH_CLASH');
      assert.equal(warning, undefined, preset.id);
    }
  });
});

describe('single source of maximum steering angle', () => {
  it('makes sockets, driveBodyOf and drive clip read the exact same CAR_MAX_STEER_DEGREES limit', () => {
    assert.equal(CAR_MAX_STEER_DEGREES, 35);
    const asset = generateValid(car.createDefaultRecipe(0));
    const steerPivots = asset.metadata.pivots.filter((pivot) => pivot.role === 'wheel-steer');
    assert.equal(steerPivots.length, 2);
    for (const pivot of steerPivots) {
      assert.deepEqual(pivot.limits, [-CAR_MAX_STEER_DEGREES, CAR_MAX_STEER_DEGREES]);
    }
    const body = driveBodyOf(asset.metadata);
    assert.ok(Math.abs(body.maxSteerRadians - (CAR_MAX_STEER_DEGREES * Math.PI) / 180) < 1e-12);

    const suspension = deriveCarSuspension(asset.recipe.parameters);
    assert.equal(suspension.front?.steer?.innerMaxSteerDegrees, CAR_MAX_STEER_DEGREES);
  });

  it('propagates a custom wheel-steer pivot limit into both driveBodyOf and buildStandardAnimations without hardcoded constants', () => {
    const asset = generateValid(car.createDefaultRecipe(0));
    const customLimit = 15;
    const customPivots: NamedPivot[] = asset.metadata.pivots.map((pivot) =>
      pivot.role === 'wheel-steer' ? { ...pivot, limits: [-customLimit, customLimit] } : pivot,
    );
    const body = driveBodyOf({ ...asset.metadata, pivots: customPivots });
    assert.ok(Math.abs(body.maxSteerRadians - (customLimit * Math.PI) / 180) < 1e-12);

    const clips = buildStandardAnimations(customPivots, asset.metadata.lightChannels, { forward: [0, 0, 1], groundY: 0 });
    const drive = clips.find((clip) => clip.name === 'drive');
    assert.ok(drive);
    const steerTrack = drive.tracks.find((track) => track.target.kind === 'pivot' && track.target.id === 'wheel.front.left.steer');
    assert.ok(steerTrack);
    assert.ok(steerTrack.values.every((degrees) => degrees >= -customLimit - 1e-9 && degrees <= customLimit + 1e-9));
    assert.ok(steerTrack.values.some((degrees) => Math.abs(Math.abs(degrees) - customLimit) < 1e-6), 'route reaches > 15° and clamps to pivot limit');

    const planned = planDrive(customLimit);
    assert.ok(planned.samples.every((sample) => Math.abs((sample.steer * 180) / Math.PI) <= customLimit + 1e-9));
  });

  it('removes hardcoded MAX_STEER constants from drive-motion.ts and drive-physics.ts and removes dead ARCH_CLEARANCE_METERS', () => {
    assert.doesNotMatch(readFileSync('src/generators/shared/drive-motion.ts', 'utf8'), /\bMAX_STEER\b/);
    assert.doesNotMatch(readFileSync('src/model/play/drive-physics.ts', 'utf8'), /\bMAX_STEER\b/);
    assert.doesNotMatch(readFileSync('src/model/families/ground/car/layout.ts', 'utf8'), /\bARCH_CLEARANCE_METERS\b/);
  });
});

describe('isolation and toy family composition', () => {
  const variants: readonly [string, ParameterRecord, ParameterRecord][] = [
    ['suspension.frontType', { 'suspension.frontType': 'macpherson' }, { 'suspension.frontType': 'double-wishbone' }],
    ['suspension.rearType', { 'suspension.rearType': 'torsion-beam' }, { 'suspension.rearType': 'multi-link' }],
    ['suspension.travelClass', { 'suspension.travelClass': 'hatch-sedan' }, { 'suspension.travelClass': 'suv' }],
    ['suspension.rideFrequencyHertz', { 'suspension.rideFrequencyHertz': 1.5 }, { 'suspension.rideFrequencyHertz': 2.2 }],
    ['suspension.dampingRatio', { 'suspension.dampingRatio': 0.31 }, { 'suspension.dampingRatio': 0.6 }],
  ];

  for (const [name, before, after] of variants) {
    it(`changing ${name} leaves every part mesh and texture seed untouched`, () => {
      const a = generateValid(recipeWith(before));
      const b = generateValid(recipeWith(after));
      assert.equal(hashParts(a.parts), hashParts(b.parts));
      assert.deepEqual(textureSeeds(a.parts), textureSeeds(b.parts));
    });
  }

  it('randomizing only suspension touches only suspension.* keys', () => {
    const recipe = car.createDefaultRecipe(0);
    const outcome = car.randomize(recipe, { seed: 'only-suspension', owner: 'suspension' });
    assert.ok(outcome.ok);
    for (const [key, value] of Object.entries(outcome.parameters)) {
      if (!key.startsWith('suspension.')) assert.equal(value, recipe.parameters[key], key);
    }
  });

  it('locking suspension leaves chassis and powertrain random draws unchanged', () => {
    const recipe = car.createDefaultRecipe(0);
    const suspensionKeys = car.schema.filter((definition) => definition.owner === 'suspension').map((definition) => definition.key);
    const free = car.randomize(recipe, { seed: 'iso-suspension' });
    const locked = car.randomize({ ...recipe, lockedParameters: suspensionKeys }, { seed: 'iso-suspension' });
    assert.ok(free.ok && locked.ok);
    for (const definition of car.schema.filter((candidate) => candidate.owner === 'chassis' || candidate.owner === 'powertrain')) {
      assert.equal(free.parameters[definition.key], locked.parameters[definition.key], definition.key);
    }
  });

  it('composes suspension v1 into a toy family whose defaults validate and feed deriveSuspension', () => {
    const composed = composeVehicleSchema(BASE_MODULE, [{ module: SUSPENSION_MODULE }], { id: 'test.family', namespace: 'test', schema: [] });
    const defaults: ParameterRecord = Object.fromEntries(composed.schema.map((definition) => [definition.key, definition.defaultValue]));
    for (const definition of composed.schema) {
      assert.equal(validateParameterValue(definition, defaults[definition.key], `parameters.${definition.key}`), null, definition.key);
    }
    assert.equal(defaults['suspension.frontType'], DEFAULT_FRONT_SUSPENSION_TYPE);
    assert.equal(defaults['suspension.rearType'], DEFAULT_REAR_SUSPENSION_TYPE);
    assert.equal(defaults['suspension.travelClass'], DEFAULT_SUSPENSION_TRAVEL_CLASS);
    assert.equal(defaults['suspension.rideFrequencyHertz'], DEFAULT_RIDE_FREQUENCY_HERTZ);
    assert.equal(defaults['suspension.dampingRatio'], DEFAULT_DAMPING_RATIO);
    const axle = deriveSuspension({
      sprungMassPerWheelKilograms: 320,
      rideFrequencyHertz: readRideFrequencyHertz(defaults),
      dampingRatio: readDampingRatio(defaults),
      travelClass: readSuspensionTravelClass(defaults),
      trackWidthMeters: 1.5,
      wheelbaseMeters: 2.5,
      steerable: true,
      innerMaxSteerDegrees: 32,
      tireRadiusMeters: 0.31,
      archGapMillimeters: 32,
    });
    assert.ok(Number.isFinite(axle.springRateNewtonsPerMeter) && axle.springRateNewtonsPerMeter > 0);
    assert.ok(Number.isFinite(axle.dampingNewtonSecondsPerMeter) && axle.dampingNewtonSecondsPerMeter > 0);
  });
});

describe('commands, overrides and 200-seed randomization', () => {
  const fresh = () => createStudioAgent();

  it('part.select succeeds and fails for each suspension card key and refuses torsion-beam on the front axle', () => {
    const cases: readonly [string, string, string][] = [
      ['suspension.frontType', 'double-wishbone', 'torsion-beam'],
      ['suspension.rearType', 'multi-link', 'pushrod'],
      ['suspension.travelClass', 'suv', 'offroad-mega'],
    ];
    for (const [key, valid, invalid] of cases) {
      const agent = fresh();
      const okResult = agent.registry.dispatch('part.select', { key, value: valid });
      assert.equal(okResult.ok, true, `${key}=${valid}`);
      assert.equal(agent.getSnapshot().recipe.parameters[key], valid);

      const errResult = agent.registry.dispatch('part.select', { key, value: invalid });
      assert.equal(errResult.ok, false, `${key}=${invalid}`);
      assert.equal(errResult.diagnostics[0]?.code, 'PART_CHOICE_UNKNOWN');
      assert.equal(agent.getSnapshot().recipe.parameters[key], valid);
    }
  });

  it('recipe.patch succeeds and fails for all 5 suspension keys', () => {
    const validCases: readonly [string, string | number][] = [
      ['suspension.frontType', 'solid-axle'],
      ['suspension.rearType', 'macpherson'],
      ['suspension.travelClass', 'sport'],
      ['suspension.rideFrequencyHertz', 2.5],
      ['suspension.dampingRatio', 0.7],
    ];
    for (const [key, value] of validCases) {
      const agent = fresh();
      const result = agent.registry.dispatch('recipe.patch', { parameters: { [key]: value } });
      assert.equal(result.ok, true, `${key}=${String(value)}`);
      assert.equal(agent.getSnapshot().recipe.parameters[key], value);
    }

    const invalidCases: readonly [string, string | number, string][] = [
      ['suspension.frontType', 'torsion-beam', 'PARAM_INVALID_CHOICE'],
      ['suspension.rearType', 'pushrod', 'PARAM_INVALID_CHOICE'],
      ['suspension.travelClass', 'track', 'PARAM_INVALID_CHOICE'],
      ['suspension.rideFrequencyHertz', 0.95, 'PARAM_OUT_OF_RANGE'],
      ['suspension.rideFrequencyHertz', 2.55, 'PARAM_OUT_OF_RANGE'],
      ['suspension.dampingRatio', 0.19, 'PARAM_OUT_OF_RANGE'],
      ['suspension.dampingRatio', 0.71, 'PARAM_OUT_OF_RANGE'],
    ];
    for (const [key, value, code] of invalidCases) {
      const agent = fresh();
      const before = agent.getSnapshot().recipe.parameters[key];
      const result = agent.registry.dispatch('recipe.patch', { parameters: { [key]: value } });
      assert.equal(result.ok, false, `${key}=${String(value)}`);
      assert.equal(result.diagnostics[0]?.code, code, key);
      assert.equal(agent.getSnapshot().recipe.parameters[key], before, key);
    }
  });

  it('part.preview answers icon-only suspension cards without building a car', () => {
    const agent = fresh();
    for (const key of ['suspension.frontType', 'suspension.rearType', 'suspension.travelClass']) {
      const result = agent.registry.dispatch<PartPreview>('part.preview', { key, value: partDefinition(key).choices[0]?.value });
      assert.equal(result.ok, true, key);
      assert.deepEqual(result.data?.parts, [], key);
    }
  });

  it('keeps 200 seeds of recipe.randomize valid with zero tolerance, never draws front torsion-beam, and matches bodyStyle travelClass weights', () => {
    const agent = fresh();
    const seenFront = new Set<string>();
    const seenRear = new Set<string>();
    const bodyTravel = new Map<string, Set<string>>();

    for (let index = 0; index < 200; index += 1) {
      const seed = `susp-${index}`;
      const result = agent.registry.dispatch('recipe.randomize', { seed });
      assert.equal(result.ok, true, `${seed}: ${JSON.stringify(result.diagnostics)}`);
      const parameters = agent.getSnapshot().recipe.parameters;
      const errors = errorsOf(car.validateRecipe(agent.getSnapshot().recipe).diagnostics);
      assert.deepEqual(errors, [], seed);

      const front = String(parameters['suspension.frontType']);
      const rear = String(parameters['suspension.rearType']);
      const travel = String(parameters['suspension.travelClass']);
      const body = String(parameters['car.bodyStyle']);

      assert.notEqual(front, 'torsion-beam', seed);
      seenFront.add(front);
      seenRear.add(rear);
      if (!bodyTravel.has(body)) bodyTravel.set(body, new Set());
      bodyTravel.get(body)?.add(travel);

      if (body === 'suv') assert.equal(travel, 'suv', seed);
      else if (body === 'pickup') assert.equal(travel, 'pickup', seed);
      else assert.ok(travel === 'hatch-sedan' || travel === 'sport', `${seed}: ${body} drew ${travel}`);
    }

    for (const expectedFront of ['macpherson', 'double-wishbone', 'multi-link']) {
      assert.ok(seenFront.has(expectedFront), `${expectedFront} never drawn on frontType`);
    }
    for (const expectedRear of ['torsion-beam', 'multi-link', 'solid-axle', 'double-wishbone', 'macpherson']) {
      assert.ok(seenRear.has(expectedRear), `${expectedRear} never drawn on rearType`);
    }
    assert.deepEqual([...(bodyTravel.get('suv') ?? [])], ['suv']);
    assert.deepEqual([...(bodyTravel.get('pickup') ?? [])], ['pickup']);
  });
});
