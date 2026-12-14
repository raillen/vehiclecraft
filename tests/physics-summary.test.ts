// `metadata.physics` (VehiclePhysicsSummary v1): one pure-data record of what the car derives, for a physics consumer.
// docs/vehicles/families/ground.car.md "Resumo de física"; docs/PHYSICS_PLAN.md Fase 4a; the contract stays free of families (architecture.test.ts).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent, type ExportPayload } from '../src/agent/commands';
import { exportAssetToGlb, parseGlb } from '../src/export/glb';
import { createAssemblyBuilder } from '../src/generators/shared/assembly';
import type { AssetResult, VehiclePhysicsSummary } from '../src/model/assets/contract';
import { deriveCarDrivetrain } from '../src/model/families/ground/car/drivetrain';
import { deriveCarMassProperties, deriveCarSuspension } from '../src/model/families/ground/car/physics';
import { car, generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

const PRESETS_WITHOUT_AERO: ReadonlySet<string> = new Set(['car.formula-1', 'car.pioneiro-1900']);
const PROVENANCE_LABELS: readonly string[] = ['dossie', 'design-range', 'derived'];

const physicsOf = (result: AssetResult): VehiclePhysicsSummary => {
  assert.ok(result.metadata.physics);
  return result.metadata.physics;
};

describe('metadata.physics of ground.car', () => {
  it('exists for every preset, at version 1, with positive mass, inertia and wheelbase', () => {
    for (const preset of PRESETS) {
      const physics = physicsOf(generateValid(presetRecipe(preset)));
      assert.equal(physics.version, 1, preset.id);
      assert.ok(physics.massKilograms > 0 && physics.yawInertiaKilogramSquareMeters > 0 && physics.wheelbaseMeters > 0, preset.id);
      assert.ok(physics.frontWeightFraction > 0 && physics.frontWeightFraction < 1, preset.id);
      assert.ok(physics.frontTrackMeters > 0 && physics.rearTrackMeters > 0, preset.id);
      assert.ok(physics.engine.torqueCurve.length > 1 && physics.gearing.gearRatios.length > 0, preset.id);
    }
  });

  it('is deterministic: two generations of the same recipe give deep-equal records', () => {
    for (const preset of PRESETS) {
      const first = physicsOf(generateValid(presetRecipe(preset)));
      const second = physicsOf(generateValid(presetRecipe(preset)));
      assert.deepStrictEqual(first, second, preset.id);
    }
  });

  it('does not depend on the LOD: the numbers are the same at 0, 1 and 2', () => {
    const preset = PRESETS[0];
    assert.ok(preset);
    const [lod0, lod1, lod2] = ([0, 1, 2] as const).map((lod) => physicsOf(generateValid(presetRecipe(preset, lod))));
    assert.deepStrictEqual(lod1, lod0);
    assert.deepStrictEqual(lod2, lod0);
  });

  it('survives the recipe round-trip: export the JSON, import it, and the record is the same', () => {
    for (const preset of PRESETS) {
      const source = createStudioAgent();
      assert.equal(source.registry.dispatch('recipe.import', { json: JSON.stringify(presetRecipe(preset)) }).ok, true, preset.id);
      const exported = source.registry.dispatch<ExportPayload>('asset.export', { format: 'json' });
      assert.ok(exported.ok && exported.data?.text, preset.id);
      const target = createStudioAgent();
      assert.equal(target.registry.dispatch('recipe.import', { json: exported.data.text }).ok, true, preset.id);
      assert.deepStrictEqual(target.getSnapshot().asset.metadata.physics, physicsOf(generateValid(presetRecipe(preset))), preset.id);
    }
  });

  it('agrees with the three derivations it gathers, with nothing computed twice', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const physics = physicsOf(generateValid(presetRecipe(preset)));
      const mass = deriveCarMassProperties(parameters);
      const drivetrain = deriveCarDrivetrain(parameters);
      const suspension = deriveCarSuspension(parameters);
      assert.ok(drivetrain && suspension.front && suspension.rear, preset.id);
      assert.equal(physics.massKilograms, mass.massKilograms, preset.id);
      assert.equal(physics.frontWeightFraction, mass.frontWeight?.fraction, preset.id);
      assert.equal(physics.yawInertiaKilogramSquareMeters, mass.yawInertiaKilogramSquareMeters, preset.id);
      assert.equal(physics.drivenAxles, drivetrain.drivenAxles, preset.id);
      assert.equal(physics.tire.frictionCoefficient, drivetrain.frontTire.frictionCoefficient, preset.id);
      assert.equal(physics.engine.peakPowerKilowatts, drivetrain.engine.peakPowerKilowatts, preset.id);
      assert.deepEqual(physics.gearing.gearRatios, drivetrain.gearing.gearRatios, preset.id);
      assert.equal(physics.suspension.front.springRateNewtonsPerMeter, suspension.front.springRateNewtonsPerMeter, preset.id);
      assert.equal(physics.suspension.rear.totalTravelMillimeters, suspension.rear.totalTravelMillimeters, preset.id);
    }
  });

  it('labels every number by dotted path with one of the three provenance labels', () => {
    for (const preset of PRESETS) {
      const physics = physicsOf(generateValid(presetRecipe(preset)));
      for (const [path, label] of Object.entries(physics.provenance)) assert.ok(PROVENANCE_LABELS.includes(label), `${preset.id}: ${path} = ${label}`);
      for (const path of ['tire.frictionCoefficient', 'engine.peakPowerKilowatts', 'gearing.gearRatios', 'suspension.front.springRateNewtonsPerMeter', 'centerOfMassMeters']) {
        assert.ok(physics.provenance[path], `${preset.id}: ${path} has no label`);
      }
    }
  });

  it('carries the Cd estimate, labeled derived, for the cars the estimator covers, and omits it for the ones it refuses', () => {
    for (const preset of PRESETS) {
      const physics = physicsOf(generateValid(presetRecipe(preset)));
      if (PRESETS_WITHOUT_AERO.has(preset.id)) {
        assert.equal(physics.aero, undefined, preset.id);
        assert.equal(physics.provenance['aero.dragCoefficient'], undefined, preset.id);
        continue;
      }
      assert.ok(physics.aero, preset.id);
      assert.equal(physics.provenance['aero.dragCoefficient'], 'derived', preset.id);
      assert.ok(Math.abs(physics.aero.dragAreaSquareMeters - physics.aero.dragCoefficient * physics.aero.frontalAreaSquareMeters) < 1e-9, preset.id);
    }
  });

  it('leaves the electric motor with a constant power and the combustion engine without one', () => {
    const electric = physicsOf(generateValid(recipeWith({ 'powertrain.type': 'electric' })));
    const combustion = physicsOf(generateValid(recipeWith({})));
    assert.ok(electric.engine.constantPowerKilowatts !== null && electric.engine.constantPowerKilowatts > 0);
    assert.equal(combustion.engine.constantPowerKilowatts, null);
    assert.deepEqual(electric.gearing.gearRatios, [1]);
  });
});

describe('metadata.physics frame and scale', () => {
  it('is independent of base.scaleMultiplier: a half-size toy car keeps the real car physics (scale 1)', () => {
    const reference = physicsOf(generateValid(recipeWith({})));
    const toy = physicsOf(generateValid(recipeWith({ 'base.scaleMultiplier': 0.5 })));
    assert.deepStrictEqual(toy, reference);
  });

  it('moves the center of mass with the pivot and the forward axis, like the sockets do', () => {
    const groundCenter = physicsOf(generateValid(recipeWith({}))).centerOfMassMeters;
    const rearAxle = physicsOf(generateValid(recipeWith({ 'base.pivotMode': 'rear-axle' }))).centerOfMassMeters;
    const reversed = physicsOf(generateValid(recipeWith({ 'base.forwardAxis': '-z' }))).centerOfMassMeters;
    assert.ok(rearAxle[2] > groundCenter[2], `rear-axle pivot puts the CG further ahead of the origin: ${rearAxle[2]} vs ${groundCenter[2]}`);
    assert.ok(Math.abs(reversed[2] + groundCenter[2]) < 1e-6, `-z forward mirrors the longitudinal coordinate: ${reversed[2]} vs ${groundCenter[2]}`);
    assert.ok(Math.abs(rearAxle[1] - groundCenter[1]) < 1e-6, 'the height above the ground does not move with the pivot mode');
  });
});

describe('metadata.physics stays out of everything else', () => {
  it('reaches the GLB only under root extras.vehiclecraft.physics, without leaking into other nodes', () => {
    const asset = generateValid(presetRecipe(PRESETS[0] ?? assert.fail('no preset')));
    assert.ok(asset.metadata.physics);
    const json = parseGlb(exportAssetToGlb(asset)).json;
    const nodes = json['nodes'] as { extras?: Record<string, unknown> }[];
    const rootVehicleCraft = (nodes[0]?.extras as { vehiclecraft?: Record<string, unknown> } | undefined)?.vehiclecraft;
    assert.deepStrictEqual(rootVehicleCraft?.['physics'], JSON.parse(JSON.stringify(asset.metadata.physics)));
    for (const node of nodes.slice(1)) {
      const nodeText = JSON.stringify(node.extras ?? {});
      for (const forbidden of ['physics', 'massKilograms', 'yawInertia', 'dragCoefficient']) assert.ok(!nodeText.includes(forbidden), forbidden);
    }
  });

  it('is not a parameter: the schema has no physics key and the recipe carries no copy of the record', () => {
    assert.ok(!car.schema.some((definition) => definition.key.includes('physics')));
    assert.equal('physics' in presetRecipe(PRESETS[0] ?? assert.fail('no preset')), false);
  });

  it('is absent when the powertrain layout is unavailable: the car returns none instead of a half-filled record', () => {
    const unavailable = recipeWith({ 'powertrain.enginePosition': 'mid', 'powertrain.drivenAxles': 'front' });
    assert.equal(car.generate(unavailable).metadata.physics, undefined);
  });

  it('is left out by a family without physics: the assembly adds nothing when the options carry none', () => {
    const toy = createAssemblyBuilder().finalize({ recipe: car.createDefaultRecipe(0), diagnostics: [], modules: [], triangleBudget: 1000, pivotAnchors: {} });
    assert.equal(toy.metadata.physics, undefined);
    assert.equal('physics' in toy.metadata, false);
  });
});
