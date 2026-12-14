// Drag-coefficient estimator v1 (docs/research/fisica-veicular.md Appendix D.2; docs/PHYSICS_PLAN.md Fase 4a).
// Pure estimator first (src/model/physics/aero.ts), then the ground.car mapping and its warnings.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Diagnostic, ParameterRecord } from '../src/model/assets/contract';
import { deriveCarDrivetrain } from '../src/model/families/ground/car/drivetrain';
import { carDragWarnings, CAR_DRAG_BASE_ID_BY_BODY_STYLE, CAR_DRAG_BASES, CAR_DRAG_COEFFICIENT_HIGH, deriveCarDragEstimate, isCarDragOutOfScope, selectCarDragBase } from '../src/model/families/ground/car/aero';
import {
  DRAG_COEFFICIENT_UNCERTAINTY,
  deriveAngleDeltaDragCoefficient,
  deriveFrontalAreaSquareMeters,
  estimateDragCoefficient,
  FRONTAL_AREA_FACTOR,
  type DragBase,
} from '../src/model/physics/aero';
import { car, PRESETS, presetRecipe, recipeWith } from './helpers';

const TOLERANCE = 1e-9;
const GOLF_DRAG_COEFFICIENT = 0.29;
const FALLBACK_DRAG_AREA_SQUARE_METERS = 0.67;

const presetParameters = (presetId: string): ParameterRecord => {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  assert.ok(preset, presetId);
  return presetRecipe(preset).parameters;
};
const warningsOf = (parameters: ParameterRecord): Diagnostic[] => carDragWarnings(parameters, FALLBACK_DRAG_AREA_SQUARE_METERS);
const isTwoDecimals = (value: number): boolean => Math.abs(value * 100 - Math.round(value * 100)) < TOLERANCE;

describe('underbody angle curve (diffuser and rear ramp)', () => {
  const POINTS: readonly (readonly [number, number])[] = [
    [0, 0],
    [3, -0.001],
    [6, -0.002],
    [9, 0.013],
    [12, 0.016],
    [15, 0.016],
  ];

  for (const [angle, delta] of POINTS) {
    it(`gives ${delta} at ${angle}°, the point of the dossier curve`, () => {
      assert.ok(Math.abs(deriveAngleDeltaDragCoefficient(angle) - delta) < TOLERANCE);
    });
  }

  it('interpolates between the points: 7.5° is halfway between -0.002 and 0.013', () => {
    assert.ok(Math.abs(deriveAngleDeltaDragCoefficient(7.5) - 0.0055) < TOLERANCE);
  });

  it('stays at the last value above 15° and rises by a placeholder 0.001 per degree below 0°', () => {
    assert.ok(Math.abs(deriveAngleDeltaDragCoefficient(25) - 0.016) < TOLERANCE);
    assert.ok(Math.abs(deriveAngleDeltaDragCoefficient(-3) - 0.003) < TOLERANCE);
  });
});

describe('estimateDragCoefficient', () => {
  const base: DragBase = { id: 'test-base', label: 'Base de teste', dragCoefficient: 0.2364, provenance: 'dossie' };

  it('adds the contributions to the base and rounds to two decimals, with the fixed uncertainty', () => {
    const estimate = estimateDragCoefficient({
      base,
      contributions: [{ id: 'a', label: 'A', deltaDragCoefficient: 0.0332, provenance: 'design-range' }],
      widthMeters: 1.8,
      heightMeters: 1.5,
    });
    assert.equal(estimate.dragCoefficient, 0.27);
    assert.equal(estimate.uncertainty, DRAG_COEFFICIENT_UNCERTAINTY);
    assert.ok(isTwoDecimals(estimate.dragCoefficient));
  });

  it('measures the frontal area as 85 % of width × height and multiplies the rounded Cd', () => {
    const estimate = estimateDragCoefficient({ base, contributions: [], widthMeters: 1.8, heightMeters: 1.5 });
    assert.ok(Math.abs(estimate.frontalAreaSquareMeters - FRONTAL_AREA_FACTOR * 1.8 * 1.5) < TOLERANCE);
    assert.ok(Math.abs(estimate.frontalAreaSquareMeters - deriveFrontalAreaSquareMeters(1.8, 1.5)) < TOLERANCE);
    assert.ok(Math.abs(estimate.dragAreaSquareMeters - estimate.dragCoefficient * estimate.frontalAreaSquareMeters) < TOLERANCE);
    assert.equal(estimate.dragCoefficient, 0.24);
  });

  it('is deterministic and keeps the base and the contributions it was given', () => {
    const input = { base, contributions: [], widthMeters: 1.8, heightMeters: 1.5 };
    assert.deepStrictEqual(estimateDragCoefficient(input), estimateDragCoefficient({ ...input }));
    assert.equal(estimateDragCoefficient(input).basis, base);
  });
});

describe('ground.car Cd mapping', () => {
  it('lands the Golf-proportioned preset on the published 0.29 within the ±0.02 uncertainty', () => {
    const estimate = deriveCarDragEstimate(presetParameters('car.compacto-moderno'));
    assert.ok(estimate);
    assert.ok(Math.abs(estimate.dragCoefficient - GOLF_DRAG_COEFFICIENT) <= DRAG_COEFFICIENT_UNCERTAINTY, String(estimate.dragCoefficient));
  });

  it('has a base for every body style of the schema, and the maps know nothing else', () => {
    const definition = car.schema.find((candidate) => candidate.key === 'car.bodyStyle');
    assert.ok(definition && definition.type === 'part');
    const bodyStyles = definition.choices.map((choice) => String(choice.value));
    assert.deepEqual([...Object.keys(CAR_DRAG_BASE_ID_BY_BODY_STYLE)].sort(), [...bodyStyles].sort());
    for (const bodyStyle of bodyStyles) {
      const base = selectCarDragBase(recipeWith({ 'car.bodyStyle': bodyStyle }).parameters);
      assert.ok(base.dragCoefficient > 0 && base.dragCoefficient < 1, bodyStyle);
    }
  });

  it('labels the DrivAerNet++ and Hilux bases dossie and the wagon and SUV bases design-range, and every contribution design-range', () => {
    for (const id of ['fastback', 'notchback', 'estateback', 'pickup'] as const) assert.equal(CAR_DRAG_BASES[id].provenance, 'dossie', id);
    for (const id of ['wagon', 'suv', 'suv-boxy'] as const) assert.equal(CAR_DRAG_BASES[id].provenance, 'design-range', id);
    for (const preset of PRESETS) {
      const estimate = deriveCarDragEstimate(presetRecipe(preset).parameters);
      if (!estimate) continue;
      for (const contribution of estimate.contributions) assert.equal(contribution.provenance, 'design-range', `${preset.id}: ${contribution.id}`);
    }
  });

  it('keeps every preset between 0.20 and 0.45 and on two decimals, except the three the estimator refuses', () => {
    for (const preset of PRESETS) {
      const estimate = deriveCarDragEstimate(presetRecipe(preset).parameters);
      if (!estimate) continue;
      assert.ok(estimate.dragCoefficient >= 0.2 && estimate.dragCoefficient <= CAR_DRAG_COEFFICIENT_HIGH, `${preset.id}: ${estimate.dragCoefficient}`);
      assert.ok(isTwoDecimals(estimate.dragCoefficient), preset.id);
    }
  });

  it('gives the closed-grille, no-mirror and wheel corrections only to the smooth DrivAerNet++ bases', () => {
    const wagon = deriveCarDragEstimate(recipeWith({ 'car.bodyStyle': 'wagon', 'car.mirrors': false, 'wheels.rimStyle': 'aero-turbofan' }).parameters);
    const sedan = deriveCarDragEstimate(recipeWith({ 'car.bodyStyle': 'sedan', 'car.rearShape': 'sloped', 'car.mirrors': false, 'wheels.rimStyle': 'aero-turbofan' }).parameters);
    assert.ok(wagon && sedan);
    assert.ok(!wagon.contributions.some((contribution) => ['no-mirrors', 'wheels'].includes(contribution.id)));
    assert.ok(sedan.contributions.some((contribution) => contribution.id === 'no-mirrors'));
    assert.ok(sedan.contributions.some((contribution) => contribution.id === 'wheels'));
  });

  it('feeds the dyno with the estimated drag area, and keeps the fixed fallback only for the refused cars', () => {
    const estimated = deriveCarDrivetrain(presetParameters('car.compacto-moderno'));
    assert.ok(estimated?.dragEstimate);
    assert.equal(estimated.straightLineRunInput.dragAreaSquareMeters, estimated.dragEstimate.dragAreaSquareMeters);
    const refused = deriveCarDrivetrain(presetParameters('car.formula-1'));
    assert.ok(refused);
    assert.equal(refused.dragEstimate, null);
    assert.equal(refused.straightLineRunInput.dragAreaSquareMeters, FALLBACK_DRAG_AREA_SQUARE_METERS);
  });
});

describe('CAR_CD_OUT_OF_SCOPE', () => {
  it('is raised for the single-seater, the open cockpit and the pioneer replica, with the Portuguese diagnostic fields', () => {
    for (const presetId of ['car.formula-1', 'car.pioneiro-1900']) {
      const parameters = presetParameters(presetId);
      assert.equal(isCarDragOutOfScope(parameters), true, presetId);
      const warning = warningsOf(parameters).find((diagnostic) => diagnostic.code === 'CAR_CD_OUT_OF_SCOPE');
      assert.ok(warning && warning.severity === 'warning', presetId);
      assert.ok(warning.message.length > 0 && (warning.hint ?? '').includes('0,67'), presetId);
      assert.equal(warning.path, 'parameters.car.roofType');
      assert.deepEqual(warning.relatedPaths, ['car.roofType', 'car.noseShape']);
    }
    const openCockpit = recipeWith({ 'car.roofType': 'open-cockpit' }).parameters;
    assert.ok(warningsOf(openCockpit).some((diagnostic) => diagnostic.code === 'CAR_CD_OUT_OF_SCOPE'));
  });

  it('is absent from every other preset and from the default car', () => {
    for (const preset of PRESETS) {
      if (['car.formula-1', 'car.pioneiro-1900'].includes(preset.id)) continue;
      assert.equal(warningsOf(presetRecipe(preset).parameters).some((diagnostic) => diagnostic.code === 'CAR_CD_OUT_OF_SCOPE'), false, preset.id);
    }
    assert.deepEqual(warningsOf(recipeWith({}).parameters), []);
  });

  it('reaches the recipe validation as a warning that does not stop the generation', () => {
    const formula = PRESETS.find((preset) => preset.id === 'car.formula-1');
    assert.ok(formula);
    const diagnostics = car.validateRecipe(presetRecipe(formula)).diagnostics;
    const warning = diagnostics.find((diagnostic) => diagnostic.code === 'CAR_CD_OUT_OF_SCOPE');
    assert.ok(warning && warning.severity === 'warning');
    assert.equal(diagnostics.some((diagnostic) => diagnostic.severity === 'error'), false);
  });
});

describe('CAR_CD_HIGH', () => {
  const boxySuv = (): ParameterRecord => recipeWith({ 'car.bodyStyle': 'suv', 'car.noseShape': 'boxy', 'car.rearShape': 'upright' }).parameters;

  it('is raised above 0.45, for a boxy SUV, with the estimate in the message and the options to change in the hint', () => {
    const estimate = deriveCarDragEstimate(boxySuv());
    assert.ok(estimate && estimate.dragCoefficient > CAR_DRAG_COEFFICIENT_HIGH, String(estimate?.dragCoefficient));
    const warning = warningsOf(boxySuv()).find((diagnostic) => diagnostic.code === 'CAR_CD_HIGH');
    assert.ok(warning && warning.severity === 'warning');
    assert.match(warning.message, /Cd estimado de 0,\d\d ± 0,02/);
    assert.equal(warning.path, 'parameters.car.bodyStyle');
    assert.ok((warning.hint ?? '').length > 0);
    assert.ok(warning.relatedPaths?.includes('car.noseShape'));
  });

  it('is absent at or below 0.45: the default car, the pickups and every preset', () => {
    assert.deepEqual(warningsOf(recipeWith({}).parameters), []);
    for (const preset of PRESETS) {
      assert.equal(warningsOf(presetRecipe(preset).parameters).some((diagnostic) => diagnostic.code === 'CAR_CD_HIGH'), false, preset.id);
    }
  });

  it('never fires together with the out-of-scope warning', () => {
    const refused = recipeWith({ 'car.bodyStyle': 'suv', 'car.noseShape': 'aero-formula', 'car.rearShape': 'upright' }).parameters;
    const codes = warningsOf(refused).map((diagnostic) => diagnostic.code);
    assert.deepEqual(codes, ['CAR_CD_OUT_OF_SCOPE']);
  });
});
