// Mass, weight distribution and center of mass (docs/vehicles/modules/chassis.md, "Testes exigidos (Fase 1)").
// Pure derivation first (src/model/physics/mass.ts), then the ground.car wiring (class tables and the warning).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_CHASSIS_STRUCTURE } from '../src/model/modules/chassis';
import { computeCarLayout } from '../src/model/families/ground/car';
import { CAR_MASS_CLASSES, deriveCarMassProperties, massOutOfClassWarning } from '../src/model/families/ground/car/physics';
import { OUTPUT_CLASSES } from '../src/model/modules/powertrain';
import { deriveAxleLoads, deriveCenterOfMass, deriveFrontWeightFraction, deriveMass, deriveYawInertia, OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS, STRUCTURE_MASS_FACTOR, YAW_INERTIA_COEFFICIENTS, type DeriveMassInput, type YawInertiaVehicleClass } from '../src/model/physics/mass';
import { car, generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

const RELATIVE_TOLERANCE = 1e-9;

const referenceInput: DeriveMassInput = {
  lengthMeters: 4,
  widthMeters: 1.8,
  heightMeters: 1.5,
  densityKilogramsPerCubicMeter: 100,
  structure: 'unibody',
  powertrainType: 'combustion',
  outputClass: 'standard',
  massTrimPercent: 0,
};

const relativeDifference = (actual: number, expected: number): number => Math.abs(actual - expected) / Math.abs(expected);
const massOf = (parameters: Record<string, string | number>): number => deriveCarMassProperties(recipeWith(parameters).parameters).massKilograms;

describe('deriveMass', () => {
  it('is density × volume × structure factor plus the powertrain, then the trim', () => {
    const factor = STRUCTURE_MASS_FACTOR[referenceInput.structure];
    assert.ok(relativeDifference(deriveMass(referenceInput), 100 * 4 * 1.8 * 1.5 * factor + 180) < RELATIVE_TOLERANCE);
    assert.ok(relativeDifference(deriveMass({ ...referenceInput, massTrimPercent: 10 }), (100 * 4 * 1.8 * 1.5 * factor + 180) * 1.1) < RELATIVE_TOLERANCE);
  });

  it('weighs an electric powertrain more than a hybrid, and a hybrid more than a combustion', () => {
    const [combustion, hybrid, electric] = (['combustion', 'hybrid', 'electric'] as const).map((powertrainType) => deriveMass({ ...referenceInput, powertrainType }));
    assert.ok(combustion !== undefined && hybrid !== undefined && electric !== undefined);
    assert.ok(combustion < hybrid && hybrid < electric);
  });

  it('adds the output class offset to the powertrain before the trim, with a row per class', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const offset = OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS[outputClass];
      assert.equal(typeof offset, 'number', outputClass);
      assert.ok(Math.abs(deriveMass({ ...referenceInput, outputClass }) - deriveMass(referenceInput) - offset) < 1e-9, outputClass);
    }
    assert.ok(deriveMass({ ...referenceInput, outputClass: 'economy' }) < deriveMass(referenceInput));
    assert.ok(deriveMass({ ...referenceInput, outputClass: 'performance' }) > deriveMass(referenceInput));
  });

  it('is bit-for-bit deterministic', () => {
    assert.deepStrictEqual(deriveMass(referenceInput), deriveMass({ ...referenceInput }));
  });
});

describe('deriveFrontWeightFraction', () => {
  it('follows the dossier table for combustion layouts', () => {
    const fractionOf = (enginePosition: 'front' | 'front-mid' | 'mid' | 'rear', drivenAxles: 'front' | 'rear' | 'all') =>
      deriveFrontWeightFraction({ powertrainType: 'combustion', enginePosition, drivenAxles });
    assert.deepEqual(fractionOf('front', 'front'), { fraction: 0.65, provenance: 'dossie' });
    assert.deepEqual(fractionOf('front', 'rear'), { fraction: 0.55, provenance: 'dossie' });
    assert.deepEqual(fractionOf('front-mid', 'rear'), { fraction: 0.5, provenance: 'dossie' });
    assert.deepEqual(fractionOf('mid', 'rear'), { fraction: 0.45, provenance: 'dossie' });
    assert.deepEqual(fractionOf('rear', 'rear'), { fraction: 0.35, provenance: 'dossie' });
  });

  it('repeats the rear-drive cell of the row for all-wheel drive and marks it design-range', () => {
    for (const enginePosition of ['front', 'front-mid', 'mid', 'rear'] as const) {
      const rear = deriveFrontWeightFraction({ powertrainType: 'combustion', enginePosition, drivenAxles: 'rear' });
      const all = deriveFrontWeightFraction({ powertrainType: 'hybrid', enginePosition, drivenAxles: 'all' });
      assert.equal(all?.fraction, rear?.fraction, enginePosition);
      assert.equal(all?.provenance, 'design-range', enginePosition);
    }
  });

  it('is unavailable for front drive with the motor behind the front axle', () => {
    for (const enginePosition of ['front-mid', 'mid', 'rear'] as const) {
      assert.equal(deriveFrontWeightFraction({ powertrainType: 'combustion', enginePosition, drivenAxles: 'front' }), null, enginePosition);
    }
  });

  it('ignores the engine position of an electric', () => {
    for (const enginePosition of ['front', 'front-mid', 'mid', 'rear'] as const) {
      assert.equal(deriveFrontWeightFraction({ powertrainType: 'electric', enginePosition, drivenAxles: 'all' })?.fraction, 0.5, enginePosition);
    }
    assert.equal(deriveFrontWeightFraction({ powertrainType: 'electric', enginePosition: 'front', drivenAxles: 'front' })?.fraction, 0.55);
    assert.equal(deriveFrontWeightFraction({ powertrainType: 'electric', enginePosition: 'front', drivenAxles: 'rear' })?.fraction, 0.35);
  });

  it('puts under 40 % on the nose of a rear-engine, rear-drive layout and over 60 % on a front-engine, front-drive one', () => {
    const rearEngine = deriveFrontWeightFraction({ powertrainType: 'combustion', enginePosition: 'rear', drivenAxles: 'rear' });
    const frontEngine = deriveFrontWeightFraction({ powertrainType: 'combustion', enginePosition: 'front', drivenAxles: 'front' });
    assert.ok(rearEngine && rearEngine.fraction < 0.4);
    assert.ok(frontEngine && frontEngine.fraction > 0.6);
  });
});

describe('deriveCenterOfMass', () => {
  const input = { frontWeightFraction: 0.65, wheelbaseMeters: 2.5, groundClearanceMeters: 0.15, heightMeters: 1.45, centerOfMassHeightFraction: 0.29, structure: 'unibody' } as const;

  it('shifts toward the heavier axle and stays on the centerline', () => {
    const centerOfMass = deriveCenterOfMass(input);
    assert.equal(centerOfMass.x, 0);
    assert.ok(Math.abs(centerOfMass.z - 0.15 * 2.5) < 1e-12);
    assert.ok(deriveCenterOfMass({ ...input, frontWeightFraction: 0.35 }).z < 0);
  });

  it('sits between the ground clearance and the roof', () => {
    const { y } = deriveCenterOfMass(input);
    assert.ok(y > input.groundClearanceMeters && y < input.heightMeters);
    assert.ok(Math.abs(y - (0.15 + 0.29 * 1.3)) < 1e-12);
  });

  it('is lower on a skateboard than on a unibody', () => {
    assert.ok(deriveCenterOfMass({ ...input, structure: 'skateboard' }).y < deriveCenterOfMass(input).y);
  });
});

describe('deriveAxleLoads', () => {
  it('splits the mass by the front fraction and sums back to the mass', () => {
    const loads = deriveAxleLoads(1400, 0.65);
    assert.ok(relativeDifference(loads.frontAxleLoadKilograms, 910) < RELATIVE_TOLERANCE);
    assert.ok(relativeDifference(loads.frontAxleLoadKilograms + loads.rearAxleLoadKilograms, 1400) < RELATIVE_TOLERANCE);
  });
});

describe('ground.car mass', () => {
  it('derives the same numbers twice, bit-for-bit', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      assert.deepStrictEqual(deriveCarMassProperties(parameters), deriveCarMassProperties({ ...parameters }), preset.id);
    }
  });

  it('keeps the axle loads summing to the mass on every preset', () => {
    for (const preset of PRESETS) {
      const properties = deriveCarMassProperties(presetRecipe(preset).parameters);
      assert.ok(properties.axleLoads, preset.id);
      const sum = properties.axleLoads.frontAxleLoadKilograms + properties.axleLoads.rearAxleLoadKilograms;
      assert.ok(relativeDifference(sum, properties.massKilograms) < RELATIVE_TOLERANCE, preset.id);
    }
  });

  it('places the center of mass inside the car, measured from the wheelbase center', () => {
    for (const preset of PRESETS) {
      const parameters = presetRecipe(preset).parameters;
      const layout = computeCarLayout(parameters);
      const { centerOfMass } = deriveCarMassProperties(parameters, layout);
      assert.ok(centerOfMass, preset.id);
      assert.ok(centerOfMass.y > 0 && centerOfMass.y < layout.yRoof, preset.id);
      assert.ok(Math.abs(centerOfMass.z) < (layout.zFrontAxle - layout.zRearAxle) / 2, preset.id);
    }
  });

  it('puts over 60 % on the front axle of the default front-engine, front-drive car', () => {
    const properties = deriveCarMassProperties(car.createDefaultRecipe(0).parameters);
    assert.ok(properties.frontWeight && properties.frontWeight.fraction > 0.6);
    assert.ok(properties.centerOfMass && properties.centerOfMass.z > 0);
  });

  it('puts under 40 % on the front axle of a rear-drive electric', () => {
    const properties = deriveCarMassProperties(recipeWith({ 'powertrain.type': 'electric', 'powertrain.drivenAxles': 'rear' }).parameters);
    assert.ok(properties.frontWeight && properties.frontWeight.fraction < 0.4);
  });

  it('splits an all-wheel-drive electric about evenly (48–52 %)', () => {
    const properties = deriveCarMassProperties(recipeWith({ 'powertrain.type': 'electric', 'powertrain.drivenAxles': 'all' }).parameters);
    assert.ok(properties.frontWeight && properties.frontWeight.fraction >= 0.48 && properties.frontWeight.fraction <= 0.52);
  });

  it('is unknown, not wrong, when the powertrain layout is unavailable', () => {
    const properties = deriveCarMassProperties(recipeWith({ 'powertrain.enginePosition': 'mid', 'powertrain.drivenAxles': 'front' }).parameters);
    assert.equal(properties.frontWeight, null);
    assert.equal(properties.axleLoads, null);
    assert.equal(properties.centerOfMass, null);
    assert.ok(properties.massKilograms > 0);
  });

  it('uses the cupê class for the open cockpit', () => {
    assert.equal(deriveCarMassProperties(recipeWith({ 'car.roofType': 'open-cockpit' }).parameters).massClass, 'coupe-sport');
  });

  it('keeps a mass range and a center-of-mass fraction for every class', () => {
    for (const [segment, table] of Object.entries(CAR_MASS_CLASSES)) {
      assert.ok(table.massRangeKilograms[0] < table.massRangeKilograms[1], segment);
      assert.ok(table.centerOfMassHeightFraction > 0 && table.centerOfMassHeightFraction < 1, segment);
      assert.ok(table.densityKilogramsPerCubicMeter > 0, segment);
    }
  });
});

// Fase 4a, gaps 1 and 2: NHTSA / SAE 1999-01-1336 (Heydinger et al., 1999) measured CG heights WITH the driver (ours have none),
// p10–p90 per vehicle class, in meters above the ground.
const CENTER_OF_MASS_HEIGHT_BANDS: Readonly<Record<YawInertiaVehicleClass, readonly [number, number]>> = {
  car: [0.511, 0.561],
  suv: [0.6, 0.752],
  pickup: [0.547, 0.706],
};
/** One fraction serves presets that straddle the band of a class (hatch urbano, cupê esportivo): the documented slack. */
const CENTER_OF_MASS_BAND_TOLERANCE_METERS = 0.015;
/** Single-seater and 1900 carriage have no NHTSA class; the lifted adventure hatch is judged against the SUV band. */
const CENTER_OF_MASS_EXEMPT_PRESETS: ReadonlySet<string> = new Set(['car.formula-1', 'car.pioneiro-1900']);
const CENTER_OF_MASS_BAND_OVERRIDES: Readonly<Record<string, YawInertiaVehicleClass>> = { 'car.aventureiro': 'suv' };

describe('Fase 4a recalibration of the mass classes', () => {
  it('raises the SUV floor to 1,200 kg (VW T-Cross 1,252 kg) and the sedan floor to 1,100 kg, and leaves the ceilings alone', () => {
    assert.deepEqual(CAR_MASS_CLASSES.suv.massRangeKilograms, [1200, 2400]);
    assert.deepEqual(CAR_MASS_CLASSES.sedan.massRangeKilograms, [1100, 1850]);
  });

  for (const preset of PRESETS) {
    if (CENTER_OF_MASS_EXEMPT_PRESETS.has(preset.id)) continue;
    it(`${preset.id}: the center of mass height falls inside the NHTSA band of its class, within ${CENTER_OF_MASS_BAND_TOLERANCE_METERS * 1000} mm`, () => {
      const parameters = presetRecipe(preset).parameters;
      const properties = deriveCarMassProperties(parameters);
      assert.ok(properties.centerOfMass, preset.id);
      const vehicleClass = CENTER_OF_MASS_BAND_OVERRIDES[preset.id] ?? CAR_MASS_CLASSES[properties.massClass].yawInertiaClass;
      const [low, high] = CENTER_OF_MASS_HEIGHT_BANDS[vehicleClass];
      assert.ok(properties.centerOfMass.y >= low - CENTER_OF_MASS_BAND_TOLERANCE_METERS && properties.centerOfMass.y <= high + CENTER_OF_MASS_BAND_TOLERANCE_METERS, `${preset.id}: ${properties.centerOfMass.y} outside ${vehicleClass} ${low}–${high}`);
    });
  }
});

describe('deriveYawInertia', () => {
  it('is k·m·a·b with the NHTSA medians 1.095, 1.055 and 0.949', () => {
    assert.deepEqual(YAW_INERTIA_COEFFICIENTS, { car: 1.095, suv: 1.055, pickup: 0.949 });
    const input = { massKilograms: 1500, frontWeightFraction: 0.55, wheelbaseMeters: 2.7 };
    const axleDistanceProduct = 2.7 * 0.55 * (2.7 * 0.45);
    assert.ok(relativeDifference(deriveYawInertia({ ...input, vehicleClass: 'car' }), 1.095 * 1500 * axleDistanceProduct) < RELATIVE_TOLERANCE);
    assert.ok(relativeDifference(deriveYawInertia({ ...input, vehicleClass: 'pickup' }), 0.949 * 1500 * axleDistanceProduct) < RELATIVE_TOLERANCE);
  });

  it('is filled for every preset, and null only when the layout is unavailable', () => {
    for (const preset of PRESETS) {
      const properties = deriveCarMassProperties(presetRecipe(preset).parameters);
      assert.ok(properties.yawInertiaKilogramSquareMeters !== null && properties.yawInertiaKilogramSquareMeters > 0, preset.id);
    }
    assert.equal(deriveCarMassProperties(recipeWith({ 'powertrain.enginePosition': 'mid', 'powertrain.drivenAxles': 'front' }).parameters).yawInertiaKilogramSquareMeters, null);
  });
});

describe('chassis.massTrimPercent', () => {
  it('makes the mass 10 % larger at +10 and smaller at negative values', () => {
    const base = massOf({});
    assert.ok(relativeDifference(massOf({ 'chassis.massTrimPercent': 10 }), base * 1.1) < RELATIVE_TOLERANCE);
    assert.ok(relativeDifference(massOf({ 'chassis.massTrimPercent': -15 }), base * 0.85) < RELATIVE_TOLERANCE);
  });

  it('accepts -15 and +15', () => {
    for (const trim of [-15, 15]) {
      const result = car.validateRecipe(recipeWith({ 'chassis.massTrimPercent': trim }));
      assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === 'error'), [], String(trim));
    }
  });

  it('refuses -16 and +16 with a message in Portuguese that names the limits', () => {
    for (const trim of [-16, 16]) {
      const error = car.validateRecipe(recipeWith({ 'chassis.massTrimPercent': trim })).diagnostics.find((diagnostic) => diagnostic.severity === 'error');
      assert.ok(error, String(trim));
      assert.equal(error.code, 'PARAM_OUT_OF_RANGE');
      assert.equal(error.path, 'parameters.chassis.massTrimPercent');
      assert.match(error.message, /Ajuste de massa.*-15 a 15 %/);
      assert.match(error.hint ?? '', /-15–15 %/);
    }
  });
});

describe('chassis.structure', () => {
  const massWithStructure = (structure: string): number => massOf({ 'powertrain.type': 'electric', 'chassis.structure': structure });

  it('defaults to the unibody', () => {
    assert.equal(car.createDefaultRecipe(0).parameters['chassis.structure'], DEFAULT_CHASSIS_STRUCTURE);
  });

  it('makes a carbon monocoque lighter than a unibody', () => {
    assert.ok(massWithStructure('carbon-monocoque') < massWithStructure('unibody'));
  });

  it('places an aluminum space-frame between carbon monocoque and unibody', () => {
    assert.ok(massWithStructure('carbon-monocoque') < massWithStructure('space-frame'));
    assert.ok(massWithStructure('space-frame') < massWithStructure('unibody'));
  });

  it('makes a body-on-frame heavier than a unibody', () => {
    assert.ok(massWithStructure('body-on-frame') > massWithStructure('unibody'));
  });

  it('keeps skateboard shell mass close to unibody (within 5 %) because the battery lives in electric powertrain mass', () => {
    const difference = Math.abs(massWithStructure('skateboard') - massWithStructure('unibody')) / massWithStructure('unibody');
    assert.ok(difference > 0 && difference <= 0.05);
  });

  it('refuses the skateboard on a combustion car, with the reason in Portuguese', () => {
    const error = car.validateRecipe(recipeWith({ 'chassis.structure': 'skateboard' })).diagnostics.find((diagnostic) => diagnostic.severity === 'error');
    assert.ok(error);
    assert.equal(error.code, 'PARAM_CHOICE_UNAVAILABLE');
    assert.equal(error.path, 'parameters.chassis.structure');
    assert.match(error.hint ?? '', /Motorização Elétrica/);
  });

  it('accepts the skateboard on an electric car', () => {
    const result = car.validateRecipe(recipeWith({ 'powertrain.type': 'electric', 'chassis.structure': 'skateboard' }));
    assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === 'error'), []);
  });
});

describe('CAR_MASS_OUT_OF_CLASS', () => {
  // A tall hatch-city electric with +15 % trim: about 1576 kg against 550–1550 kg.
  const heavy = { 'powertrain.type': 'electric', 'chassis.massTrimPercent': 15, 'car.heightMeters': 1.6 } as const;

  it('warns, with a message, hint, path and related paths in Portuguese, when the mass passes the class range', () => {
    const warning = car.validateRecipe(recipeWith(heavy)).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_MASS_OUT_OF_CLASS');
    assert.ok(warning);
    assert.equal(warning.severity, 'warning');
    assert.equal(warning.path, 'parameters.chassis.massTrimPercent');
    assert.match(warning.message, /^Massa estimada de 1\.\d{3} kg passa da faixa de Hatch urbano \(550–1\.550 kg\)\.$/);
    assert.match(warning.hint ?? '', /provisórias/);
    for (const path of ['chassis.massTrimPercent', 'chassis.structure', 'powertrain.type', 'car.lengthMeters', 'car.widthMeters', 'car.heightMeters']) {
      assert.ok(warning.relatedPaths?.includes(path), path);
    }
  });

  it('warns below the range too, and the recipe still generates', () => {
    const light = recipeWith({ 'car.bodyStyle': 'pickup', 'car.doorCount': '2', 'chassis.massTrimPercent': -15 });
    const result = generateValid(light);
    const warning = result.diagnostics.find((diagnostic) => diagnostic.code === 'CAR_MASS_OUT_OF_CLASS');
    assert.ok(warning);
    assert.match(warning.message, /fica abaixo da faixa de Picape/);
    assert.ok(result.parts.length > 0);
  });

  it('stays quiet inside the range', () => {
    assert.equal(car.validateRecipe(recipeWith({})).diagnostics.some((diagnostic) => diagnostic.code === 'CAR_MASS_OUT_OF_CLASS'), false);
  });

  it('is skipped when the powertrain layout is unavailable', () => {
    const parameters = recipeWith({ ...heavy, 'powertrain.type': 'combustion', 'powertrain.enginePosition': 'mid', 'powertrain.drivenAxles': 'front' }).parameters;
    assert.equal(massOutOfClassWarning(parameters, computeCarLayout(parameters)), null);
  });
});

describe('presets against the provisional mass ranges', () => {
  for (const preset of PRESETS) {
    it(`${preset.id} stays inside its class range`, () => {
      const warning = car.validateRecipe(presetRecipe(preset)).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_MASS_OUT_OF_CLASS');
      assert.equal(warning, undefined);
    });
  }
});
