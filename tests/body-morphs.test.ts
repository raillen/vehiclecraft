// Body morphs (ADR-14, plans 2.4/2.5), defined like the DrivAerNet++ parametric DrivAer: each is a smooth local
// deformation of the section functions, so the loft, interior, cuts and detectors all follow it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bumperBaseY,
  bumperHeightFor,
  deckDropAt,
  lowerFloorAt,
  lowerTopAt,
  skinHalfWidthAt,
  skinTopAt,
} from '../src/generators/ground/car/sections';
import type { AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { computeCarLayout, type CarLayout } from '../src/model/families/ground/car';
import { car, generateValid, recipeWith, TAPER_EXTREMES } from './helpers';

const FIXED_KEYS = [
  'car.archClearanceMm', 'car.beltRiseMm', 'car.pillarThicknessPct', 'car.frontBumperLengthMm', 'car.frontBumperCurvature',
  'car.rearWindowLengthMm', 'car.trunklidAngleDegrees', 'car.trunklidCurvature', 'car.diffuserAngleDegrees', 'car.rampAngleDegrees',
  'car.noseTaperPct', 'car.tailTaperPct',
] as const;
const MORPH_KEYS = [...FIXED_KEYS, 'car.archFlareMeters'] as const;
const STYLES = ['hatch', 'sedan', 'wagon', 'suv', 'pickup'] as const;
const DOORS = { hatch: '5', sedan: '4', wagon: '5', suv: '5', pickup: '2' } as const;
const BUDGET = [36000, 18000, 9000] as const;
const SEDAN = { 'car.bodyStyle': 'sedan', 'car.doorCount': '4' } as const;

const layoutWith = (parameters: ParameterRecord): CarLayout => computeCarLayout(recipeWith(parameters).parameters);
const limits = (key: string): { min: number; max: number; defaultValue: number } => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && (definition.type === 'int' || definition.type === 'float'), key);
  return { min: definition.min, max: definition.max, defaultValue: Number(definition.defaultValue) };
};
const partOf = (asset: AssetResult, partId: string) => asset.parts.find((part) => part.partId === partId);
const slopeAt = (f: (z: number) => number, z: number): number => (f(z + 1e-5) - f(z - 1e-5)) / 2e-5;

describe('body morphs — contract', () => {
  it('every morph is a body parameter whose default is the base shape; all but the fender offset are never randomized', () => {
    for (const key of MORPH_KEYS) assert.equal(car.schema.find((candidate) => candidate.key === key)?.group, 'body', key);
    for (const key of FIXED_KEYS) assert.equal(car.schema.find((candidate) => candidate.key === key)?.randomPolicy, 'fixed', key);
    assert.equal(limits('car.archClearanceMm').defaultValue, 32);
    for (const key of MORPH_KEYS.filter((candidate) => candidate !== 'car.archClearanceMm')) assert.equal(limits(key).defaultValue, 0, key);
    // DrivAerNet++ ranges (Table 5) where the studio follows them exactly.
    assert.deepEqual([limits('car.archFlareMeters').min, limits('car.archFlareMeters').max], [-0.025, 0.055]);
    assert.deepEqual([limits('car.frontBumperCurvature').min, limits('car.frontBumperCurvature').max], [-0.4, 1]);
    assert.deepEqual([limits('car.trunklidCurvature').min, limits('car.trunklidCurvature').max], [-0.4, 0.8]);
    assert.deepEqual([limits('car.rearWindowLengthMm').min, limits('car.rearWindowLengthMm').max], [-95, 150]);
  });

  it('randomizing never touches the fixed morphs, and draws the fender offset only in its old 0–5 cm band', () => {
    const recipe = car.createDefaultRecipe();
    for (let k = 0; k < 12; k += 1) {
      const outcome = car.randomize(recipe, { seed: `morph-${k}` });
      if (!outcome.ok) continue;
      for (const key of FIXED_KEYS) assert.equal(outcome.parameters[key], recipe.parameters[key], key);
      const flare = Number(outcome.parameters['car.archFlareMeters']);
      assert.ok(flare >= 0 && flare <= 0.05, `fender offset ${flare}`);
    }
  });
});

describe('body morphs — shapes', () => {
  it('fender arch offset bulges the side around each wheel, fades into the shoulder, and leaves the doors between the axles alone', () => {
    const base = layoutWith({});
    const wide = layoutWith({ 'car.archFlareMeters': 0.05 });
    const tucked = layoutWith({ 'car.archFlareMeters': -0.02 });
    const crease = base.yBelt - 0.16;
    for (const axle of [base.zFrontAxle, base.zRearAxle]) {
      const grow = skinHalfWidthAt(wide, axle, crease) - skinHalfWidthAt(base, axle, crease);
      assert.ok(Math.abs(grow - 0.05) < 0.004, `full offset at the arch: ${grow.toFixed(4)}`);
      assert.ok(skinHalfWidthAt(tucked, axle, crease) < skinHalfWidthAt(base, axle, crease) - 0.015, 'negative tucks the fender');
      const shoulderY = lowerTopAt(base, axle) - 0.04;
      const shoulderGrow = skinHalfWidthAt(wide, axle, shoulderY) - skinHalfWidthAt(base, axle, shoulderY);
      assert.ok(shoulderGrow < grow - 0.005, `fades across the shoulder (${shoulderGrow.toFixed(4)} < ${grow.toFixed(4)})`);
    }
    const middle = (base.zFrontAxle + base.zRearAxle) / 2;
    assert.ok(Math.abs(skinHalfWidthAt(wide, middle, crease) - skinHalfWidthAt(base, middle, crease)) < 1e-9, 'doors between the arches are untouched');
  });

  it('the fender offset gives the wheels room: a wide fender cancels a poke warning', () => {
    const codes = (parameters: ParameterRecord) => car.validateRecipe(recipeWith(parameters)).diagnostics.map((diagnostic) => diagnostic.code);
    assert.ok(codes({ 'wheels.offsetEtMm': 5 }).includes('CAR_WHEEL_POKE'));
    assert.ok(!codes({ 'wheels.offsetEtMm': 5, 'car.archFlareMeters': 0.04 }).includes('CAR_WHEEL_POKE'));
  });

  it('diffuser angle climbs the underbody between the rear wheels with a smooth onset, and adds strakes that stay under it', () => {
    const flat = layoutWith({});
    const steep = layoutWith({ 'car.diffuserAngleDegrees': 12 });
    const floor = (z: number) => lowerFloorAt(steep, z);
    assert.equal(lowerFloorAt(steep, flat.zRearAxle + 0.1), lowerFloorAt(flat, flat.zRearAxle + 0.1), 'ahead of the rear axle nothing moves');
    assert.ok(Math.abs(slopeAt(floor, flat.zRearAxle - 1e-4)) < 0.01, 'starts tangent to the floor (no kink)');
    const behind = flat.zRearAxle - 0.4;
    assert.ok(floor(behind) - lowerFloorAt(flat, behind) > 0.05, 'rises behind the axle');
    for (let z = flat.zRearAxle; z > flat.zTail + 0.1; z -= 0.05) assert.ok(floor(z - 0.05) >= floor(z) - 1e-9, `monotonic at z ${z.toFixed(2)}`);
    const asset = generateValid(recipeWith({ 'car.diffuserAngleDegrees': 12 }));
    const strakes = partOf(asset, 'body.diffuser-strakes');
    assert.ok(strakes, 'strakes exist');
    for (let i = 0; i < strakes.mesh.positions.length; i += 3) {
      const y: number = (strakes.mesh.positions[i + 1] ?? 0) + strakes.transform.position[1];
      const z: number = (strakes.mesh.positions[i + 2] ?? 0) + strakes.transform.position[2];
      assert.ok(y <= lowerFloorAt(steep, z) + 0.002, `strake pokes through the underbody at z ${z.toFixed(3)}`);
    }
    assert.ok(!partOf(generateValid(recipeWith({})), 'body.diffuser-strakes'), 'no strakes on a flat floor');
  });

  it('ramp angle lifts the rear bumper underside over its last stretch while the bumper top line stays', () => {
    const flat = layoutWith({});
    const ramp = layoutWith({ 'car.rampAngleDegrees': 12 });
    assert.ok(bumperBaseY(ramp, -1) > bumperBaseY(flat, -1) + 0.02, 'lower edge rises');
    assert.equal(bumperBaseY(ramp, 1), bumperBaseY(flat, 1), 'the front bumper does not move');
    const top = (layout: CarLayout) => bumperBaseY(layout, -1) + bumperHeightFor(layout, -1);
    assert.ok(Math.abs(top(ramp) - top(flat)) < 1e-9, 'bumper top line unchanged');
    assert.equal(lowerFloorAt(ramp, ramp.zRearAxle - 0.05), lowerFloorAt(flat, flat.zRearAxle - 0.05), 'the ramp is only at the tail');
  });

  it('trunk-lid angle and curvature shape the sedan deck; other bodies ignore them', () => {
    const plain = layoutWith({ ...SEDAN });
    const sloped = layoutWith({ ...SEDAN, 'car.trunklidAngleDegrees': 12 });
    const domed = layoutWith({ ...SEDAN, 'car.trunklidCurvature': 0.8 });
    const middle = (plain.zCabinRearBase + plain.zTail) / 2;
    assert.ok(deckDropAt(sloped, plain.zTail + 0.05) > 0.05, 'slopes down to the tail');
    assert.ok(lowerTopAt(domed, middle) > lowerTopAt(plain, middle) + 0.01, 'a positive curvature crowns the lid');
    assert.ok(Math.abs(lowerTopAt(domed, plain.zCabinRearBase) - lowerTopAt(plain, plain.zCabinRearBase)) < 1e-9, 'the lid still meets the rear glass at the belt');
    assert.equal(layoutWith({ 'car.trunklidCurvature': 0.8 }).trunkLidCurvature, 0, 'hatches have no trunk lid');
  });

  it('nothing pokes above a tilted or crowned sedan deck (seals, rails, panels follow it)', () => {
    for (const extra of [
      { 'car.trunklidAngleDegrees': 8, 'car.trunklidCurvature': 0.6 }, { 'car.trunklidAngleDegrees': 20 }, { 'car.trunklidAngleDegrees': -8, 'car.trunklidCurvature': -0.4 },
      // The tail teardrop narrows the deck toward the tail: the parts on it follow (ADR-14).
      { ...TAPER_EXTREMES[0], 'car.trunklidAngleDegrees': 8, 'car.trunklidCurvature': 0.6 }, { ...TAPER_EXTREMES[1], 'car.trunklidAngleDegrees': 20 },
    ]) {
      const asset = generateValid(recipeWith({ ...SEDAN, ...extra }));
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const part of asset.parts) {
        if (part.partId.startsWith('lights.') || part.partId.startsWith('body.plate') || part.partId === 'body.spoiler') continue;
        const [px, py, pz] = part.transform.position;
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const z = (part.mesh.positions[i + 2] ?? 0) + pz;
          if (z > layout.zCabinRearBase - 0.03 || z < layout.zTail) continue;
          const x = (part.mesh.positions[i] ?? 0) + px;
          // The deck surface, inboard of the shoulder (outside it the probe would read the vertical side wall).
          if (Math.abs(x) > layout.halfWidth - layout.greenhouseInset) continue;
          const y = (part.mesh.positions[i + 1] ?? 0) + py;
          // 12 mm: the loft shoulder has more segments than the 4-segment analytic probe.
          assert.ok(y <= skinTopAt(layout, z, Math.abs(x)) + 0.012, `${JSON.stringify(extra)}: ${part.partId} stands ${(y - skinTopAt(layout, z, Math.abs(x))).toFixed(3)} m above the deck`);
        }
      }
    }
  });

  it('front bumper curvature bows or flattens the nose in plan; length moves the nose', () => {
    const base = layoutWith({});
    assert.ok(layoutWith({ 'car.frontBumperCurvature': 0.8 }).noseCornerWidth > base.noseCornerWidth * 1.3);
    assert.ok(layoutWith({ 'car.frontBumperCurvature': -0.4 }).noseCornerWidth < base.noseCornerWidth * 0.7);
    assert.ok(Math.abs(layoutWith({ 'car.frontBumperLengthMm': 40 }).zNose - base.zNose - 0.04) < 1e-9);
    assert.ok(Math.abs(layoutWith({ 'car.rearWindowLengthMm': 100 }).zRoofRear - base.zRoofRear - 0.1) < 1e-9);
  });

  it('pillar thickness shrinks the side windows as the pillars grow', () => {
    const glassArea = (asset: AssetResult): number => {
      const glass = partOf(asset, 'glazing.door.front.left.glass');
      assert.ok(glass);
      let area = 0;
      const p = glass.mesh.positions;
      for (let t = 0; t < glass.mesh.indices.length; t += 3) {
        const [a, b, c] = [glass.mesh.indices[t] ?? 0, glass.mesh.indices[t + 1] ?? 0, glass.mesh.indices[t + 2] ?? 0].map((index) => [p[index * 3] ?? 0, p[index * 3 + 1] ?? 0, p[index * 3 + 2] ?? 0] as const);
        const u = [b![0] - a![0], b![1] - a![1], b![2] - a![2]];
        const v = [c![0] - a![0], c![1] - a![1], c![2] - a![2]];
        area += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
      }
      return area;
    };
    const thin = glassArea(generateValid(recipeWith({ 'car.pillarThicknessPct': -15 })));
    const thick = glassArea(generateValid(recipeWith({ 'car.pillarThicknessPct': 30 })));
    assert.ok(thick < thin * 0.97, `thicker pillars, smaller glass (${thick.toFixed(4)} vs ${thin.toFixed(4)})`);
  });
});

describe('body morphs — robustness', () => {
  it('extreme values build finite, in-budget meshes for every body style and LOD (or fail validation with a didactic error)', () => {
    let built = 0;
    for (const key of MORPH_KEYS) {
      const { min, max } = limits(key);
      for (const value of [min, max]) {
        for (const bodyStyle of STYLES) {
          for (const lod of [0, 1, 2] as const) {
            const recipe = recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': DOORS[bodyStyle], [key]: value }, { lod });
            const validation = car.validateRecipe(recipe);
            if (!validation.normalizedRecipe) {
              const errors = validation.diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
              assert.ok(errors.every((diagnostic) => diagnostic.code.startsWith('CAR_') && (diagnostic.hint ?? '').length > 0), `${key}=${value} ${bodyStyle}: ${errors.map((e) => e.code)}`);
              continue;
            }
            const asset = car.generate(validation.normalizedRecipe, validation.diagnostics);
            assert.deepEqual(asset.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').map((d) => `${d.code}@${d.path}`), [], `${key}=${value} ${bodyStyle} LOD${lod}`);
            let triangles = 0;
            for (const part of asset.parts) {
              assert.ok(part.mesh.positions.every(Number.isFinite), `${key}=${value} ${bodyStyle} LOD${lod}: NaN in ${part.partId}`);
              triangles += part.mesh.indices.length / 3;
            }
            assert.ok(triangles <= (BUDGET[lod] ?? 0), `${key}=${value} ${bodyStyle} LOD${lod}: ${triangles} triangles`);
            built += 1;
          }
        }
      }
    }
    assert.ok(built >= MORPH_KEYS.length * 2 * STYLES.length * 3 * 0.8, `only ${built} extreme builds passed validation`);
  });

  it('short pickup cabs keep a valid roof rack (regression: the rail sweep folded on roofs under 0,5 m)', () => {
    let checked = 0;
    for (const rake of [40, 48, 56, 62, 68]) {
      for (const dash of [0.1, 0.3, 0.5]) {
        for (const door of ['2', '4'] as const) {
          const recipe = recipeWith({ 'car.bodyStyle': 'pickup', 'car.doorCount': door, 'car.roofRails': true, 'car.windshieldRakeDegrees': rake, 'car.dashToAxleMeters': dash });
          const validation = car.validateRecipe(recipe);
          if (!validation.normalizedRecipe) continue;
          const asset = car.generate(validation.normalizedRecipe, validation.diagnostics);
          assert.deepEqual(asset.diagnostics.filter((diagnostic) => diagnostic.severity === 'error'), [], `rake ${rake} dash ${dash} doors ${door}`);
          checked += 1;
        }
      }
    }
    assert.ok(checked >= 10, `only ${checked} pickup cabs were valid`);
    // The exact cab where it was found: roof 0,464 m, so the rail's inner frames (±0,12 m) crossed the middle one.
    const found = recipeWith({
      'car.bodyStyle': 'pickup', 'car.doorCount': '2', 'car.roofRails': true, 'car.windshieldRakeDegrees': 50, 'car.dashToAxleMeters': 0.37,
      'car.heightMeters': 1.81, 'car.beltLineRatio': 0.57, 'car.wheelbaseMeters': 2.38, 'car.era': 'eighties', 'car.noseShape': 'rounded',
    });
    assert.deepEqual(generateValid(found).diagnostics.filter((diagnostic) => diagnostic.severity === 'error'), []);
  });

  it('a tilted sedan deck carries its spoiler, rear lamps and plate with it', () => {
    for (const spoiler of ['roof-lip', 'ducktail', 'wing', 'gt-wing']) {
      for (const angle of [-8, 0, 20]) {
        const asset = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '4', 'car.spoiler': spoiler, 'car.trunklidAngleDegrees': angle }));
        const part = asset.parts.find((candidate) => candidate.partId === 'body.spoiler');
        if (!part) continue;
        const layout = computeCarLayout(asset.recipe.parameters);
        // Lowest point of the spoiler and the deck under its lowest point: nothing floats more than 12 cm above the deck.
        let lowest = Infinity;
        let lowestZ = 0;
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const y = (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1];
          if (y < lowest) { lowest = y; lowestZ = (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2]; }
        }
        const deck = lowerTopAt(layout, lowestZ);
        assert.ok(lowest - deck < 0.12 && lowest - deck > -0.06, `${spoiler} at ${angle}°: spoiler ${(lowest - deck).toFixed(3)} m from the deck`);
      }
    }
  });

  it('with a steep diffuser and ramp nothing hangs under the raised underbody (only wheels, strakes and exhaust tips)', () => {
    const ALLOWED = (partId: string): boolean => partId.startsWith('wheel.') || partId === 'body.diffuser-strakes' || partId === 'powertrain.exhaust';
    for (const [bodyStyle, taper] of STYLES.flatMap((style) => [...TAPER_EXTREMES, {}].map((extreme) => [style, extreme] as const))) {
      const asset = generateValid(recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': DOORS[bodyStyle], 'car.diffuserAngleDegrees': 15, 'car.rampAngleDegrees': 15, ...taper }));
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const part of asset.parts) {
        if (ALLOWED(part.partId)) continue;
        // Bumper-mounted cut pockets may sit up to 6 cm under the rolled tail edge, like real exhaust cutouts.
        const tolerance = part.partId === 'body.bumper-intakes' ? 0.06 : 0.012;
        const [px, py, pz] = part.transform.position;
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const z = (part.mesh.positions[i + 2] ?? 0) + pz;
          if (z > layout.zRearAxle - 0.05 || z < layout.zTail) continue;
          const x = (part.mesh.positions[i] ?? 0) + px;
          if (Math.abs(x) > skinHalfWidthAt(layout, z, layout.yBelt - 0.16)) continue;
          const y = (part.mesh.positions[i + 1] ?? 0) + py;
          assert.ok(y >= lowerFloorAt(layout, z) - tolerance, `${bodyStyle}: ${part.partId} hangs ${(lowerFloorAt(layout, z) - y).toFixed(3)} m under the underbody at z ${z.toFixed(2)} (${JSON.stringify(taper)})`);
        }
      }
    }
  });
});
