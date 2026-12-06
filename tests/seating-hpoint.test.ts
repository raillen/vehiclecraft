// seating v2 (plan 3.4): H-point height, headroom warning and class band hint.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetResult } from '../src/model/assets/contract';
import { CUSHION_MAX_HEIGHT, HPOINT_BELOW_CUSHION_TOP, seatFloorUnderRoof } from '../src/model/modules/seating';
import { car, generateValid, recipeWith } from './helpers';

const lowestSeatY = (asset: AssetResult): number => {
  let lowest = Infinity;
  for (const part of asset.parts.filter((candidate) => candidate.ownerModule === 'seating')) {
    for (let i = 1; i < part.mesh.positions.length; i += 3) lowest = Math.min(lowest, (part.mesh.positions[i] ?? 0) + part.transform.position[1]);
  }
  return lowest;
};

const codes = (parameters: Record<string, unknown>): string[] =>
  car.validateRecipe(recipeWith(parameters as never)).diagnostics.map((diagnostic) => `${diagnostic.severity}:${diagnostic.code}`);

describe('seating H-point', () => {
  it('is a fixed parameter whose default (0 = automatic) keeps the old seat height', () => {
    const definition = car.schema.find((candidate) => candidate.key === 'seating.hPointHeightMm');
    assert.ok(definition && definition.type === 'int');
    assert.equal(definition.defaultValue, 0);
    assert.equal(definition.randomPolicy, 'fixed');
  });

  it('a higher H-point lifts the seats by the same amount, a lower one lowers them', () => {
    const automatic = generateValid(recipeWith({ 'car.bodyStyle': 'suv', 'car.doorCount': '5', 'car.heightMeters': 1.75 }));
    const high = generateValid(recipeWith({ 'car.bodyStyle': 'suv', 'car.doorCount': '5', 'car.heightMeters': 1.75, 'seating.hPointHeightMm': 700 }));
    const low = generateValid(recipeWith({ 'car.bodyStyle': 'suv', 'car.doorCount': '5', 'car.heightMeters': 1.75, 'seating.hPointHeightMm': 450 }));
    const [a, h, l] = [lowestSeatY(automatic), lowestSeatY(high), lowestSeatY(low)];
    assert.ok(Math.abs(h - l - 0.25) < 1e-6, `700 vs 450 mm should differ by 0,25 m, got ${(h - l).toFixed(4)}`);
    assert.ok(h > a && l < a, 'automatic sits between a low and a high H-point');
  });

  it('warns about headroom when the seat is too high for the roof, and only then', () => {
    assert.ok(!codes({}).some((code) => code.endsWith('CAR_HEADROOM')), 'default: no warning');
    assert.ok(!codes({ 'seating.hPointHeightMm': 500 }).some((code) => code.endsWith('CAR_HEADROOM')), 'typical hatch H-point: no warning');
    const tall = car.validateRecipe(recipeWith({ 'seating.hPointHeightMm': 800 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_HEADROOM');
    assert.ok(tall && tall.severity === 'warning' && (tall.hint ?? '').length > 0 && tall.relatedPaths?.includes('car.heightMeters'));
  });

  it('hints when the H-point leaves the body style band, as info', () => {
    assert.ok(codes({ 'seating.hPointHeightMm': 360 }).includes('info:CAR_HPOINT_CLASS'));
    assert.ok(!codes({ 'seating.hPointHeightMm': 540 }).includes('info:CAR_HPOINT_CLASS'));
    assert.ok(!codes({ 'seating.hPointHeightMm': 0 }).includes('info:CAR_HPOINT_CLASS'));
  });

  it('warns when the seat leaves the driver without reach to the wheel, which stays fixed to the dash', () => {
    assert.ok(!codes({ 'seating.hPointHeightMm': 520 }).some((code) => code.endsWith('CAR_STEERING_REACH')), 'typical hatch: in reach');
    const high = car.validateRecipe(recipeWith({ 'seating.hPointHeightMm': 720 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_STEERING_REACH');
    assert.ok(high && high.severity === 'warning' && (high.hint ?? '').includes('abaixe'), 'a seat at 720 mm in a hatch is above the wheel reach');
    assert.ok(codes({ 'seating.hPointHeightMm': 260 }).includes('warning:CAR_STEERING_REACH'), 'a floor-level seat cannot reach a hatch wheel');
  });

  it('puts the H-point exactly where asked, even under a low roof that shrinks the cushion', () => {
    for (const [hPoint, roof] of [[0.42, 1.32], [0.55, 1.46], [0.72, 1.8]] as const) {
      const floor = seatFloorUnderRoof(hPoint, roof);
      const cushion = Math.min(CUSHION_MAX_HEIGHT, (roof - floor - 0.07) * 0.31);
      assert.ok(Math.abs(floor + cushion - HPOINT_BELOW_CUSHION_TOP - hPoint) < 0.002, `H-point ${hPoint} under a ${roof} m roof`);
    }
  });
});
