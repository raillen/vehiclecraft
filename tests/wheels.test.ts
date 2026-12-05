// wheel-set v4 (IMPLEMENTATION_PLAN 3.1): offset (ET), staggered rear tire, per-axle track, eight-spoke rim, rotor size.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetPart, AssetResult } from '../src/model/assets/contract';
import { computeCarLayout } from '../src/model/families/ground/car';
import { computeWheelDimensions, REFERENCE_OFFSET_ET_MM } from '../src/model/modules/wheel-set';
import { car, generateValid, hashParts, recipeWith } from './helpers';

const part = (asset: AssetResult, partId: string): AssetPart => {
  const found = asset.parts.find((candidate) => candidate.partId === partId);
  assert.ok(found, partId);
  return found;
};

/** Half extent of a wheel part along x (its own width), from the mesh around the hub origin. */
const halfWidthX = (mesh: AssetPart['mesh']): number => {
  let max = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) max = Math.max(max, Math.abs(mesh.positions[i] ?? 0));
  return max;
};

const radialMax = (mesh: AssetPart['mesh']): number => {
  let max = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) max = Math.max(max, Math.hypot(mesh.positions[i + 1] ?? 0, mesh.positions[i + 2] ?? 0));
  return max;
};

const codes = (parameters: Record<string, unknown>): string[] =>
  car.validateRecipe(recipeWith(parameters as never)).diagnostics.map((diagnostic) => `${diagnostic.severity}:${diagnostic.code}`);

describe('wheel-set v4', () => {
  it('a staggered rear tire is wider with the same diameter, and sits as far inside the body as the front', () => {
    const asset = generateValid(recipeWith({ 'wheels.tireWidthMm': 225, 'wheels.staggerMm': 40 }));
    const front = part(asset, 'wheel.front.left.tire');
    const rear = part(asset, 'wheel.rear.left.tire');
    assert.ok(Math.abs(halfWidthX(rear.mesh) - halfWidthX(front.mesh) - 0.02) < 1e-6, 'rear tire 40 mm wider');
    assert.equal(rear.transform.position[1], front.transform.position[1], 'same hub height = same diameter');
    const outer = (tire: AssetPart): number => tire.transform.position[0] + halfWidthX(tire.mesh);
    assert.ok(Math.abs(outer(rear) - outer(front)) < 1e-6, 'outer tire faces line up');
    const dims = computeWheelDimensions(asset.recipe.parameters, 'rear');
    assert.equal(dims.tireRadius, computeWheelDimensions(asset.recipe.parameters, 'front').tireRadius);
  });

  it('lower ET pushes every wheel part, pivot and ground contact outward by the difference', () => {
    const base = generateValid(recipeWith({}));
    const low = generateValid(recipeWith({ 'wheels.offsetEtMm': REFERENCE_OFFSET_ET_MM - 20 }));
    for (const wheelPart of base.parts.filter((candidate) => candidate.ownerModule === 'wheel-set')) {
      const moved = part(low, wheelPart.partId);
      const [x, y, z] = wheelPart.transform.position;
      assert.ok(Math.abs(Math.abs(moved.transform.position[0]) - Math.abs(x) - 0.02) < 1e-9, wheelPart.partId);
      assert.deepEqual([moved.transform.position[1], moved.transform.position[2]], [y, z], wheelPart.partId);
    }
    for (const pivot of low.metadata.pivots.filter((candidate) => candidate.ownerModule === 'wheel-set')) {
      const own = part(low, pivot.partIds[0] ?? '');
      assert.deepEqual(pivot.origin, own.transform.position, `${pivot.id} stays on the hub`);
    }
  });

  it('warns when the tires poke out of the body, and errors when the wheels leave no floor between them', () => {
    assert.ok(!codes({}).some((code) => code.endsWith('CAR_WHEEL_POKE')), 'factory fitment does not poke');
    assert.ok(codes({ 'wheels.offsetEtMm': -10 }).includes('warning:CAR_WHEEL_POKE'));
    const poke = car.validateRecipe(recipeWith({ 'wheels.offsetEtMm': -10 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_WHEEL_POKE');
    assert.ok(poke?.relatedPaths?.includes('wheels.offsetEtMm') && (poke.hint ?? '').length > 0);
    assert.ok(codes({ 'car.widthMeters': 1.5, 'wheels.tireWidthMm': 275, 'wheels.staggerMm': 60, 'wheels.offsetEtMm': 45 }).includes('error:CAR_TIRES_TOO_WIDE'));
  });

  it('the wheel tubs follow the innermost tire face', () => {
    const layout = computeCarLayout(recipeWith({ 'wheels.tireWidthMm': 225, 'wheels.staggerMm': 50, 'wheels.offsetEtMm': 45 }).parameters);
    const rearInner = layout.rearHalfTrack + layout.wheelShift - layout.rearWheel.tireWidth / 2;
    assert.equal(layout.wheelInnerFaceX, rearInner, 'the wider rear tire is the innermost');
  });

  it('builds the eight-spoke rim at every LOD, with its own card icon', () => {
    const rimStyle = car.schema.find((definition) => definition.key === 'wheels.rimStyle');
    const choice = rimStyle?.type === 'part' ? rimStyle.choices.find((candidate) => candidate.value === 'eight-spoke') : undefined;
    // The icon map is Record<PartIconId, string>: tsc already guarantees the SVG exists.
    assert.equal(choice?.icon, 'rim-eight', 'eight-spoke card has its own icon');
    const five = generateValid(recipeWith({ 'wheels.rimStyle': 'five-spoke' }));
    for (const lod of [0, 1, 2] as const) {
      const eight = generateValid(recipeWith({ 'wheels.rimStyle': 'eight-spoke' }, { lod }));
      assert.ok(part(eight, 'wheel.front.left.rim').mesh.indices.length > 0);
      if (lod === 0) assert.notEqual(hashParts([part(eight, 'wheel.front.left.rim')]), hashParts([part(five, 'wheel.front.left.rim')]));
    }
  });

  it('the brake rotor is ~68 % of the rim and the caliper clamps its edge', () => {
    const asset = generateValid(recipeWith({ 'wheels.rimDiameterInches': 17 }));
    const rimRadius = computeWheelDimensions(asset.recipe.parameters).rimRadius;
    const disc = radialMax(part(asset, 'wheel.front.left.disc').mesh) / rimRadius;
    assert.ok(disc > 0.66 && disc < 0.7, `rotor at ${(disc * 100).toFixed(0)} % of the rim`);
    assert.ok(radialMax(part(asset, 'wheel.front.left.caliper').mesh) > disc * rimRadius, 'caliper reaches past the rotor edge');
  });

  it('offset and stagger never change lights or glazing', () => {
    const a = generateValid(recipeWith({}));
    const b = generateValid(recipeWith({ 'wheels.offsetEtMm': 10, 'wheels.staggerMm': 30 }));
    for (const owner of ['lights', 'glazing']) {
      const of = (asset: AssetResult) => asset.parts.filter((candidate) => candidate.ownerModule === owner);
      assert.equal(hashParts(of(a)), hashParts(of(b)), owner);
    }
  });
});
