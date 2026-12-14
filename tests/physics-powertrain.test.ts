// Module `powertrain` v6, tire table, engine curves and gearing
// (docs/vehicles/modules/powertrain.md "v6", wheel-set.md "Extensão (ADR-21)"; ADR-21, Fase 3).
// Pure derivations first (src/model/physics/{engine,tire,mass}.ts), then the ground.car wiring, the commands and the isolation.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent, type PartPreview } from '../src/agent/commands';
import { composeVehicleSchema } from '../src/model/assets/composition';
import type { AssetPart, Diagnostic, ParameterRecord } from '../src/model/assets/contract';
import { isParameterVisible, type PartParameterDefinition } from '../src/model/assets/parameter-schema';
import { validateParameterValue } from '../src/model/assets/validation';
import { computeCarLayout } from '../src/model/families/ground/car';
import { deriveCarDrivetrain } from '../src/model/families/ground/car/drivetrain';
import { deriveCarMassProperties, massOutOfClassWarning } from '../src/model/families/ground/car/physics';
import { BASE_MODULE } from '../src/model/modules/base';
import {
  DEFAULT_GEARING_PROFILE,
  DEFAULT_OUTPUT_CLASS,
  GEARING_PROFILES,
  OUTPUT_CLASSES,
  POWERTRAIN_MODULE,
  POWERTRAIN_TYPES,
  readGearingProfile,
  readOutputClass,
  readPowertrainType,
  type OutputClass,
} from '../src/model/modules/powertrain';
import { TREAD_PATTERNS } from '../src/model/modules/wheel-set';
import {
  COMBUSTION_ENGINE_SPECS,
  deriveEngine,
  deriveGearing,
  ELECTRIC_MOTOR_SPECS,
  GEARING_SPECS,
  powerKilowattsAt,
  revolutionsPerMinuteToRadiansPerSecond,
  torqueAtRevolutions,
} from '../src/model/physics/engine';
import { OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS } from '../src/model/physics/mass';
import { deriveTire, TIRE_TREAD_SPECS } from '../src/model/physics/tire';
import { car, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const PEAK_TOLERANCE = 0.03;
const ELECTRIC_TOLERANCE = 0.01;
const WATTS_PER_KILOWATT = 1000;
const SWEEP_STEP_REVOLUTIONS_PER_MINUTE = 25;

const errorsOf = (diagnostics: readonly Diagnostic[]): Diagnostic[] => diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
const partDefinition = (key: string): PartParameterDefinition => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && definition.type === 'part', key);
  return definition;
};
const textureSeeds = (parts: readonly AssetPart[]): number[] => parts.map((part) => part.material.textureSeed);
const relativeError = (actual: number, expected: number): number => Math.abs(actual - expected) / Math.abs(expected);
const choiceValues = (key: string): string[] => partDefinition(key).choices.map((choice) => String(choice.value));
const massOf = (parameters: ParameterRecord): number => deriveCarMassProperties(recipeWith(parameters).parameters).massKilograms;

describe('module version and schema', () => {
  it('adds outputClass and gearingProfile as metadata-only cards in the powertrain group, with the defaults of the standard car', () => {
    for (const key of ['powertrain.outputClass', 'powertrain.gearingProfile']) {
      const definition = partDefinition(key);
      assert.equal(definition.owner, 'powertrain', key);
      assert.equal(definition.group, 'powertrain', key);
      assert.equal(definition.affects, 'metadata', key);
    }
    assert.equal(partDefinition('powertrain.outputClass').defaultValue, DEFAULT_OUTPUT_CLASS);
    assert.equal(partDefinition('powertrain.gearingProfile').defaultValue, DEFAULT_GEARING_PROFILE);
    assert.equal(DEFAULT_OUTPUT_CLASS, 'standard');
    assert.equal(DEFAULT_GEARING_PROFILE, 'medium');
  });

  it('offers exactly the declared classes and profiles, every card with a distinct SVG icon and Portuguese text', () => {
    assert.deepEqual(choiceValues('powertrain.outputClass'), [...OUTPUT_CLASSES]);
    assert.deepEqual(choiceValues('powertrain.gearingProfile'), [...GEARING_PROFILES]);
    const choices = [...partDefinition('powertrain.outputClass').choices, ...partDefinition('powertrain.gearingProfile').choices];
    assert.equal(new Set(choices.map((choice) => choice.icon)).size, choices.length);
    for (const choice of choices) assert.ok(choice.label.length > 0 && choice.description.length > 0, String(choice.value));
  });

  it('keeps the sub-seed components inside the powertrain namespace', () => {
    assert.equal(partDefinition('powertrain.outputClass').subSeedComponent, 'powertrain:output-class');
    assert.equal(partDefinition('powertrain.gearingProfile').subSeedComponent, 'powertrain:gearing-profile');
  });

  it('hides the gearing of an electric (one ratio) and shows it for combustion and hybrid; the class is always shown', () => {
    const gearing = partDefinition('powertrain.gearingProfile');
    const outputClass = partDefinition('powertrain.outputClass');
    assert.equal(isParameterVisible(gearing, recipeWith({ 'powertrain.type': 'electric' }).parameters), false);
    assert.equal(isParameterVisible(gearing, recipeWith({ 'powertrain.type': 'hybrid' }).parameters), true);
    assert.equal(isParameterVisible(gearing, recipeWith({ 'powertrain.type': 'combustion' }).parameters), true);
    for (const type of POWERTRAIN_TYPES) assert.equal(isParameterVisible(outputClass, recipeWith({ 'powertrain.type': type }).parameters), true, type);
  });
});

describe('tables have a row for every option (a new option without a row fails here)', () => {
  it('has an engine row, a mass offset and a motor row for every outputClass', () => {
    for (const value of choiceValues('powertrain.outputClass')) {
      const outputClass = value as OutputClass;
      assert.ok(COMBUSTION_ENGINE_SPECS[outputClass], `combustion ${value}`);
      assert.ok(ELECTRIC_MOTOR_SPECS[outputClass], `electric ${value}`);
      assert.equal(typeof OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS[outputClass], 'number', `mass ${value}`);
      for (const powertrainType of POWERTRAIN_TYPES) assert.ok(deriveEngine({ powertrainType, outputClass }).peakPowerKilowatts > 0, `${powertrainType} ${value}`);
    }
  });

  it('has a gearing row for every gearingProfile', () => {
    for (const value of choiceValues('powertrain.gearingProfile')) {
      assert.ok(GEARING_SPECS[value as keyof typeof GEARING_SPECS], value);
    }
  });

  it('has a friction and rolling resistance row for every treadPattern', () => {
    for (const value of choiceValues('wheels.treadPattern')) {
      const spec = TIRE_TREAD_SPECS[value as keyof typeof TIRE_TREAD_SPECS];
      assert.ok(spec, value);
      assert.ok(spec.frictionCoefficient > 0 && spec.rollingResistanceCoefficient > 0, value);
    }
    assert.deepEqual([...TREAD_PATTERNS].sort(), choiceValues('wheels.treadPattern').sort());
  });
});

describe('combustion engine curve', () => {
  it('reaches the target power at the power peak and keeps P = T·ω at every point of the curve', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const spec = COMBUSTION_ENGINE_SPECS[outputClass];
      const engine = deriveEngine({ powertrainType: 'combustion', outputClass });
      const atPeak = torqueAtRevolutions(engine, spec.powerPeakRevolutionsPerMinute) * revolutionsPerMinuteToRadiansPerSecond(spec.powerPeakRevolutionsPerMinute);
      assert.ok(relativeError(atPeak, spec.targetPowerKilowatts * WATTS_PER_KILOWATT) < 1e-9, outputClass);
      for (let rpm = engine.idleRevolutionsPerMinute; rpm <= engine.redlineRevolutionsPerMinute; rpm += SWEEP_STEP_REVOLUTIONS_PER_MINUTE) {
        const expected = (torqueAtRevolutions(engine, rpm) * revolutionsPerMinuteToRadiansPerSecond(rpm)) / WATTS_PER_KILOWATT;
        assert.equal(powerKilowattsAt(engine, rpm), expected, `${outputClass}@${rpm}`);
      }
    }
  });

  it('measures peaks on the curve within 3 % of the class target, not copied from the table', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const spec = COMBUSTION_ENGINE_SPECS[outputClass];
      const engine = deriveEngine({ powertrainType: 'combustion', outputClass });
      assert.ok(relativeError(engine.peakPowerKilowatts, spec.targetPowerKilowatts) < PEAK_TOLERANCE, `${outputClass} power ${engine.peakPowerKilowatts}`);
      assert.ok(relativeError(engine.peakTorqueNewtonMeters, spec.peakTorqueNewtonMeters) < PEAK_TOLERANCE, `${outputClass} torque ${engine.peakTorqueNewtonMeters}`);
    }
  });

  it('starts at 60 % of the peak torque, ends at 92 % of the peak power at the redline, and cuts above it', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const spec = COMBUSTION_ENGINE_SPECS[outputClass];
      const engine = deriveEngine({ powertrainType: 'combustion', outputClass });
      assert.ok(relativeError(torqueAtRevolutions(engine, spec.idleRevolutionsPerMinute), 0.6 * spec.peakTorqueNewtonMeters) < 1e-9, outputClass);
      assert.ok(relativeError(powerKilowattsAt(engine, spec.redlineRevolutionsPerMinute), 0.92 * spec.targetPowerKilowatts) < 1e-9, outputClass);
      assert.equal(torqueAtRevolutions(engine, spec.redlineRevolutionsPerMinute + 1), 0, outputClass);
    }
  });

  it('gives the hybrid the combustion curve of the same class', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      assert.deepEqual(deriveEngine({ powertrainType: 'hybrid', outputClass }).torqueCurve, deriveEngine({ powertrainType: 'combustion', outputClass }).torqueCurve, outputClass);
    }
  });

  it('labels the curve derived, idle and redline design-range, and the peaks with the label of their source row', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const { provenance } = deriveEngine({ powertrainType: 'combustion', outputClass });
      assert.equal(provenance.torqueCurve, 'derived', outputClass);
      assert.equal(provenance.idleRevolutionsPerMinute, 'design-range', outputClass);
      assert.equal(provenance.redlineRevolutionsPerMinute, 'design-range', outputClass);
      assert.equal(provenance.peakPowerKilowatts, COMBUSTION_ENGINE_SPECS[outputClass].provenance, outputClass);
      assert.equal(provenance.peakTorqueNewtonMeters, COMBUSTION_ENGINE_SPECS[outputClass].provenance, outputClass);
    }
  });

  // The rule of the provenance: a row is `dossie` only when a primary source (manufacturer sheet) is within 15 % of it.
  const PRIMARY_ANCHORS: Readonly<Record<OutputClass, { readonly powerKilowatts: number; readonly torqueNewtonMeters: number }>> = {
    economy: { powerKilowatts: 58.8, torqueNewtonMeters: 100 },
    standard: { powerKilowatts: 94, torqueNewtonMeters: 200 },
    performance: { powerKilowatts: 169, torqueNewtonMeters: 350 },
    'high-performance': { powerKilowatts: 358, torqueNewtonMeters: 563 },
    work: { powerKilowatts: 150, torqueNewtonMeters: 500 },
  };
  const ANCHOR_TOLERANCE = 0.15;

  for (const outputClass of OUTPUT_CLASSES) {
    it(`${outputClass}: is labeled dossie exactly when its power and torque sit within 15 % of the primary anchor`, () => {
      const spec = COMBUSTION_ENGINE_SPECS[outputClass];
      const anchor = PRIMARY_ANCHORS[outputClass];
      const isWithinBand = relativeError(spec.targetPowerKilowatts, anchor.powerKilowatts) <= ANCHOR_TOLERANCE && relativeError(spec.peakTorqueNewtonMeters, anchor.torqueNewtonMeters) <= ANCHOR_TOLERANCE;
      assert.equal(spec.provenance, isWithinBand ? 'dossie' : 'design-range');
      assert.equal(spec.anchor === null, spec.provenance === 'design-range');
    });
  }
});

describe('electric motor curve', () => {
  for (const outputClass of OUTPUT_CLASSES) {
    it(`${outputClass}: constant torque up to the base speed, constant power after it (1 %)`, () => {
      const spec = ELECTRIC_MOTOR_SPECS[outputClass];
      const motor = deriveEngine({ powertrainType: 'electric', outputClass });
      const baseRevolutionsPerMinute = ((spec.powerKilowatts * WATTS_PER_KILOWATT) / spec.torqueNewtonMeters) * (60 / (2 * Math.PI));
      assert.equal(motor.idleRevolutionsPerMinute, 0);
      assert.equal(motor.redlineRevolutionsPerMinute, 14_000);
      for (const fraction of [0, 0.25, 0.5, 0.99]) {
        const torque = torqueAtRevolutions(motor, fraction * baseRevolutionsPerMinute);
        assert.ok(relativeError(torque, spec.torqueNewtonMeters) < ELECTRIC_TOLERANCE, `torque at ${fraction} of the base speed`);
      }
      for (const rpm of [1.2, 2, 3, 4].map((factor) => factor * baseRevolutionsPerMinute).filter((value) => value < motor.redlineRevolutionsPerMinute)) {
        assert.ok(relativeError(powerKilowattsAt(motor, rpm), spec.powerKilowatts) < ELECTRIC_TOLERANCE, `power at ${Math.round(rpm)} rpm`);
      }
      assert.equal(torqueAtRevolutions(motor, motor.redlineRevolutionsPerMinute + 1), 0);
    });
  }

  it('measures the peaks within 3 % of the table', () => {
    for (const outputClass of OUTPUT_CLASSES) {
      const spec = ELECTRIC_MOTOR_SPECS[outputClass];
      const motor = deriveEngine({ powertrainType: 'electric', outputClass });
      assert.ok(relativeError(motor.peakPowerKilowatts, spec.powerKilowatts) < PEAK_TOLERANCE, `${outputClass} power`);
      assert.ok(relativeError(motor.peakTorqueNewtonMeters, spec.torqueNewtonMeters) < PEAK_TOLERANCE, `${outputClass} torque`);
    }
  });

  it('rises in power with the class, except work (a torque class) that sits between standard and performance', () => {
    const power = (outputClass: OutputClass): number => deriveEngine({ powertrainType: 'electric', outputClass }).peakPowerKilowatts;
    assert.ok(power('economy') < power('standard') && power('standard') < power('performance') && power('performance') < power('high-performance'));
    assert.ok(power('standard') < power('work') && power('work') < power('performance'));
  });
});

describe('gearing', () => {
  it('has five decreasing ratios in every profile', () => {
    for (const gearingProfile of GEARING_PROFILES) {
      const { gearRatios } = deriveGearing({ powertrainType: 'combustion', gearingProfile });
      assert.equal(gearRatios.length, 5, gearingProfile);
      gearRatios.forEach((ratio, index) => {
        const next = gearRatios[index + 1];
        if (next !== undefined) assert.ok(ratio > next, `${gearingProfile}: ${ratio} > ${next}`);
      });
    }
  });

  it('gives the short profile a larger final drive than the long one, and the medium one in between', () => {
    const finalDrive = (gearingProfile: (typeof GEARING_PROFILES)[number]): number => deriveGearing({ powertrainType: 'combustion', gearingProfile }).finalDriveRatio;
    assert.ok(finalDrive('short') > finalDrive('medium') && finalDrive('medium') > finalDrive('long'));
  });

  // Primary envelope of the dossier (Fase 4a, gap 4): first-gear total ratio 12.7–19.8, last-gear total ratio 2.1–3.9.
  it('keeps the total ratio of the first and the last gear of every profile inside the primary envelope', () => {
    for (const gearingProfile of GEARING_PROFILES) {
      const { gearRatios, finalDriveRatio } = deriveGearing({ powertrainType: 'combustion', gearingProfile });
      const first = (gearRatios[0] ?? 0) * finalDriveRatio;
      const last = (gearRatios[gearRatios.length - 1] ?? 0) * finalDriveRatio;
      assert.ok(first >= 12.7 && first <= 19.8, `${gearingProfile}: first ${first}`);
      assert.ok(last >= 2.1 && last <= 3.9, `${gearingProfile}: last ${last}`);
    }
  });

  it('labels the three combustion profiles dossie, with a source row each, and the electric gearing design-range', () => {
    for (const gearingProfile of GEARING_PROFILES) {
      const { provenance } = deriveGearing({ powertrainType: 'combustion', gearingProfile });
      assert.equal(provenance.gearRatios, 'dossie', gearingProfile);
      assert.equal(provenance.finalDriveRatio, 'dossie', gearingProfile);
      assert.equal(provenance.efficiency, 'design-range', gearingProfile);
      assert.ok(GEARING_SPECS[gearingProfile].anchor, gearingProfile);
    }
    assert.equal(deriveGearing({ powertrainType: 'electric', gearingProfile: 'medium' }).provenance.gearRatios, 'design-range');
  });

  it('gives an electric one ratio and a final drive of 9, whatever the profile says', () => {
    for (const gearingProfile of GEARING_PROFILES) {
      const gearing = deriveGearing({ powertrainType: 'electric', gearingProfile });
      assert.deepEqual(gearing.gearRatios, [1]);
      assert.equal(gearing.finalDriveRatio, 9);
    }
  });

  it('uses 0.85 for combustion and hybrid and 0.90 for electric as efficiency', () => {
    assert.equal(deriveGearing({ powertrainType: 'combustion', gearingProfile: 'medium' }).efficiency, 0.85);
    assert.equal(deriveGearing({ powertrainType: 'hybrid', gearingProfile: 'medium' }).efficiency, 0.85);
    assert.equal(deriveGearing({ powertrainType: 'electric', gearingProfile: 'medium' }).efficiency, 0.9);
  });
});

describe('tire', () => {
  it('grows in friction from all-terrain to street, semi-slick and slick, with a positive rolling resistance', () => {
    const friction = (treadPattern: (typeof TREAD_PATTERNS)[number]): number => deriveTire({ treadPattern, tireRadiusMeters: 0.3 }).frictionCoefficient;
    assert.ok(friction('all-terrain') < friction('street') && friction('street') < friction('semi-slick') && friction('semi-slick') < friction('slick'));
    for (const treadPattern of TREAD_PATTERNS) assert.ok(deriveTire({ treadPattern, tireRadiusMeters: 0.3 }).rollingResistanceCoefficient > 0, treadPattern);
  });

  it('puts the street tire on the primary bands: mu 0.90 in [0.80; 0.92] and Crr 0.0085 in the EU C1 classes A–D [0.0065; 0.0105]', () => {
    const street = deriveTire({ treadPattern: 'street', tireRadiusMeters: 0.3 });
    assert.ok(street.frictionCoefficient >= 0.8 && street.frictionCoefficient <= 0.92, String(street.frictionCoefficient));
    assert.ok(street.rollingResistanceCoefficient >= 0.0065 && street.rollingResistanceCoefficient <= 0.0105, String(street.rollingResistanceCoefficient));
    assert.equal(street.provenance.frictionCoefficient, 'dossie');
    assert.equal(street.provenance.rollingResistanceCoefficient, 'dossie');
  });

  it('labels the slick friction dossie (Pacejka) and keeps the other three friction values design-range', () => {
    assert.equal(deriveTire({ treadPattern: 'slick', tireRadiusMeters: 0.3 }).provenance.frictionCoefficient, 'dossie');
    for (const treadPattern of ['all-terrain', 'semi-slick'] as const) {
      assert.equal(deriveTire({ treadPattern, tireRadiusMeters: 0.3 }).provenance.frictionCoefficient, 'design-range', treadPattern);
    }
    assert.equal(deriveTire({ treadPattern: 'street', tireRadiusMeters: 0.3 }).provenance.radiusMeters, 'derived');
  });

  it('refuses a radius that is not positive', () => {
    assert.throws(() => deriveTire({ treadPattern: 'street', tireRadiusMeters: 0 }), RangeError);
    assert.throws(() => deriveTire({ treadPattern: 'street', tireRadiusMeters: Number.NaN }), RangeError);
  });

  it('takes the radius from the wheel dimensions: a 205/55 R16 is 0.316 m, and the staggered rear keeps the same diameter', () => {
    const parameters = recipeWith({ 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 55, 'wheels.rimDiameterInches': 16, 'wheels.staggerMm': 30 }).parameters;
    const drivetrain = deriveCarDrivetrain(parameters);
    assert.ok(drivetrain);
    assert.ok(Math.abs(drivetrain.frontTire.radiusMeters - 0.316) < 0.0005, String(drivetrain.frontTire.radiusMeters));
    assert.ok(Math.abs(drivetrain.rearTire.radiusMeters - 0.316) < 0.0005, String(drivetrain.rearTire.radiusMeters));
    const layout = computeCarLayout(parameters);
    assert.ok(layout.rearWheel.tireWidth > layout.wheel.tireWidth, 'stagger widens only the rear tire');
    assert.equal(drivetrain.frontTire.radiusMeters, layout.wheel.tireRadius);
    assert.equal(drivetrain.rearTire.radiusMeters, layout.rearWheel.tireRadius);
  });

  it('reads the friction from the tread pattern of the recipe', () => {
    for (const treadPattern of TREAD_PATTERNS) {
      const drivetrain = deriveCarDrivetrain(recipeWith({ 'wheels.treadPattern': treadPattern }).parameters);
      assert.equal(drivetrain?.frontTire.frictionCoefficient, TIRE_TREAD_SPECS[treadPattern].frictionCoefficient, treadPattern);
    }
  });
});

describe('mass and the ground.car wiring', () => {
  it('weighs performance more than standard, and standard more than economy, all else equal', () => {
    const [economy, standard, performance] = (['economy', 'standard', 'performance'] as const).map((outputClass) => massOf({ 'powertrain.outputClass': outputClass }));
    assert.ok(economy !== undefined && standard !== undefined && performance !== undefined);
    assert.ok(economy < standard && standard < performance);
  });

  it('keeps every preset inside the mass range of its own mass class, whatever engine class it carries', () => {
    for (const preset of PRESETS) {
      const recipe = presetRecipe(preset);
      assert.equal(massOutOfClassWarning(recipe.parameters, computeCarLayout(recipe.parameters)), null, preset.id);
    }
  });

  it('returns no drivetrain when the layout is unavailable, as the suspension does', () => {
    assert.equal(deriveCarDrivetrain(recipeWith({ 'powertrain.enginePosition': 'front-mid', 'powertrain.drivenAxles': 'front' }).parameters), null);
  });

  it('hands the dyno the tire of the driven axle and the drivetrain efficiency of the gearing', () => {
    const rearDrive = deriveCarDrivetrain(recipeWith({ 'powertrain.drivenAxles': 'rear', 'wheels.tireWidthMm': 205, 'wheels.staggerMm': 30 }).parameters);
    assert.ok(rearDrive);
    assert.equal(rearDrive.dynoPullInput.tireRadiusMeters, rearDrive.rearTire.radiusMeters);
    assert.equal(rearDrive.dynoPullInput.drivetrainEfficiency, rearDrive.gearing.efficiency);
    assert.equal(rearDrive.straightLineRunInput.drivenAxles, 'rear');
  });
});

describe('randomization', () => {
  const validates = (parameters: ParameterRecord, seed: string): void => {
    const recipe = { ...car.createDefaultRecipe(0), seed, parameters };
    assert.deepEqual(errorsOf(car.validateRecipe(recipe).diagnostics).map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`), [], seed);
  };

  it('keeps 200 seeds valid and reaches every class and every profile', () => {
    const seen = new Set<string>();
    for (let index = 0; index < 200; index += 1) {
      const seed = `output-${index}`;
      const outcome = car.randomize(car.createDefaultRecipe(0), { seed });
      if (!outcome.ok) assert.fail(`seed ${seed} did not randomize`);
      validates(outcome.parameters, seed);
      for (const key of ['powertrain.outputClass', 'powertrain.gearingProfile']) seen.add(`${key}=${String(outcome.parameters[key])}`);
    }
    for (const value of OUTPUT_CLASSES) assert.ok(seen.has(`powertrain.outputClass=${value}`), `${value} never drawn in 200 seeds`);
    for (const value of GEARING_PROFILES) assert.ok(seen.has(`powertrain.gearingProfile=${value}`), `${value} never drawn in 200 seeds`);
  });

  it('follows the body: a pickup draws work most often and never economy; a hatch draws economy and standard most often', () => {
    const drawClasses = (presetId: string): Record<string, number> => {
      const preset = PRESETS.find((candidate) => candidate.id === presetId);
      assert.ok(preset, presetId);
      const counts: Record<string, number> = Object.fromEntries(OUTPUT_CLASSES.map((outputClass) => [outputClass, 0]));
      for (let index = 0; index < 300; index += 1) {
        const outcome = car.randomize(presetRecipe(preset), { seed: `body-${presetId}-${index}`, owner: 'powertrain' });
        if (!outcome.ok) assert.fail(`${presetId} ${index} did not randomize`);
        const drawn = String(outcome.parameters['powertrain.outputClass']);
        counts[drawn] = (counts[drawn] ?? 0) + 1;
      }
      return counts;
    };
    const pickup = drawClasses('car.picape-trabalho');
    const hatch = drawClasses('car.gol-bolinha');
    assert.equal(pickup.economy, 0);
    assert.ok((pickup.work ?? 0) > (pickup.standard ?? 0) && (pickup.standard ?? 0) > (pickup.performance ?? 0));
    assert.ok((hatch.standard ?? 0) > (hatch.performance ?? 0) && (hatch.economy ?? 0) > (hatch.performance ?? 0));
    assert.ok((hatch.work ?? 0) < (hatch.economy ?? 0));
  });
});

describe('isolation', () => {
  const variants: readonly [string, ParameterRecord, ParameterRecord][] = [
    ['powertrain.outputClass', { 'powertrain.outputClass': 'standard' }, { 'powertrain.outputClass': 'high-performance' }],
    ['powertrain.gearingProfile', { 'powertrain.gearingProfile': 'medium' }, { 'powertrain.gearingProfile': 'short' }],
  ];

  for (const [name, before, after] of variants) {
    it(`changing ${name} leaves every part and texture seed untouched`, () => {
      const a = generateValid(recipeWith(before));
      const b = generateValid(recipeWith(after));
      assert.equal(hashParts(a.parts), hashParts(b.parts));
      assert.deepEqual(textureSeeds(a.parts), textureSeeds(b.parts));
    });
  }

  it('changing the tread pattern changes only the tire meshes: every other part and every texture seed stays', () => {
    const street = generateValid(recipeWith({ 'wheels.treadPattern': 'street' }));
    for (const treadPattern of ['semi-slick', 'all-terrain', 'slick']) {
      const other = generateValid(recipeWith({ 'wheels.treadPattern': treadPattern }));
      assert.equal(other.parts.length, street.parts.length, treadPattern);
      assert.deepEqual(textureSeeds(other.parts), textureSeeds(street.parts), treadPattern);
      other.parts.forEach((part, index) => {
        const reference = street.parts[index];
        assert.ok(reference);
        assert.equal(part.partId, reference.partId);
        if (part.partId.endsWith('.tire')) return;
        assert.equal(hashParts([part]), hashParts([reference]), `${treadPattern}: ${part.partId}`);
        assert.deepEqual(part.material, reference.material, `${treadPattern}: ${part.partId}`);
      });
    }
  });

  it('randomizing only the powertrain touches only powertrain keys', () => {
    const recipe = car.createDefaultRecipe(0);
    const outcome = car.randomize(recipe, { seed: 'only-powertrain', owner: 'powertrain' });
    assert.ok(outcome.ok);
    for (const [key, value] of Object.entries(outcome.parameters)) {
      if (!key.startsWith('powertrain.')) assert.equal(value, recipe.parameters[key], key);
    }
  });

  it('draws the new keys the same whether or not another module is locked', () => {
    const recipe = car.createDefaultRecipe(0);
    const suspensionKeys = car.schema.filter((definition) => definition.owner === 'suspension').map((definition) => definition.key);
    const free = car.randomize(recipe, { seed: 'iso-output', owner: 'powertrain' });
    const locked = car.randomize({ ...recipe, lockedParameters: suspensionKeys }, { seed: 'iso-output', owner: 'powertrain' });
    assert.ok(free.ok && locked.ok);
    for (const key of ['powertrain.outputClass', 'powertrain.gearingProfile']) assert.equal(free.parameters[key], locked.parameters[key], key);
  });
});

describe('commands', () => {
  const fresh = () => createStudioAgent();

  it('part.select picks a class and a profile, and refuses a value that is not a card', () => {
    const agent = fresh();
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.outputClass', value: 'work' }).ok, true);
    assert.equal(agent.registry.dispatch('part.select', { key: 'powertrain.gearingProfile', value: 'long' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.outputClass'], 'work');
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.gearingProfile'], 'long');
    for (const [key, value] of [['powertrain.outputClass', 'turbo'], ['powertrain.gearingProfile', 'sequential']] as const) {
      const refused = agent.registry.dispatch('part.select', { key, value });
      assert.equal(refused.ok, false, key);
    }
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.outputClass'], 'work');
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.gearingProfile'], 'long');
  });

  it('recipe.patch applies both keys at once and keeps the recipe when a value is unknown', () => {
    const agent = fresh();
    const result = agent.registry.dispatch('recipe.patch', { parameters: { 'powertrain.outputClass': 'performance', 'powertrain.gearingProfile': 'short' } });
    assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.outputClass'], 'performance');
    for (const [key, value] of [['powertrain.outputClass', 'turbo'], ['powertrain.gearingProfile', 'sequential']] as const) {
      const before = agent.getSnapshot().recipe.parameters[key];
      const refused = agent.registry.dispatch('recipe.patch', { parameters: { [key]: value } });
      assert.equal(refused.ok, false, key);
      assert.equal(refused.diagnostics[0]?.code, 'PARAM_INVALID_CHOICE', key);
      assert.equal(agent.getSnapshot().recipe.parameters[key], before, key);
    }
  });

  it('part.preview answers the new icon-only cards without building a car', () => {
    const agent = fresh();
    for (const key of ['powertrain.outputClass', 'powertrain.gearingProfile']) {
      for (const choice of partDefinition(key).choices) {
        const result = agent.registry.dispatch<PartPreview>('part.preview', { key, value: choice.value });
        assert.equal(result.ok, true, `${key}=${String(choice.value)}`);
        assert.deepEqual(result.data?.parts, [], `${key}=${String(choice.value)}`);
      }
    }
  });
});

describe('migration', () => {
  it('fills a recipe without the two keys with the standard car, so the old car keeps its mass and its meshes', () => {
    const current = car.createDefaultRecipe(0);
    assert.equal(current.parameters['powertrain.outputClass'], 'standard');
    assert.equal(current.parameters['powertrain.gearingProfile'], 'medium');
    assert.equal(massOf({ 'powertrain.outputClass': 'standard' }), massOf({}));
  });
});

describe('isolation in a family that knows neither the chassis nor the wheel-set', () => {
  it('composes powertrain v7 into a toy family whose defaults validate and feed the engine and gearing derivations', () => {
    const composed = composeVehicleSchema(BASE_MODULE, [{ module: POWERTRAIN_MODULE }], { id: 'test.family', namespace: 'test', schema: [] });
    const defaults: ParameterRecord = Object.fromEntries(composed.schema.map((definition) => [definition.key, definition.defaultValue]));
    for (const definition of composed.schema) {
      assert.equal(validateParameterValue(definition, defaults[definition.key], `parameters.${definition.key}`), null, definition.key);
    }
    const outputClass = composed.schema.find((definition) => definition.key === 'powertrain.outputClass');
    assert.ok(outputClass && outputClass.type === 'part');
    assert.equal(outputClass.randomWeightsWhen, undefined, 'the body-driven weights belong to the family');
    const powertrainType = readPowertrainType(defaults);
    const engine = deriveEngine({ powertrainType, outputClass: readOutputClass(defaults) });
    const gearing = deriveGearing({ powertrainType, gearingProfile: readGearingProfile(defaults) });
    assert.ok(engine.peakPowerKilowatts > 0 && gearing.gearRatios.length > 0);
  });
});
