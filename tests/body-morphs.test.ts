// Body morphs (ADR-14, plans 2.4/2.5), defined like the DrivAerNet++ parametric DrivAer: each is a smooth local
// deformation of the section functions, so the loft, interior, cuts and detectors all follow it.
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bumperBaseY,
  bumperHeightFor,
  deckDropAt,
  lowerFloorAt,
  lowerIndices,
  lowerSection,
  lowerTopAt,
  noseZAtHalfWidth,
  skinHalfWidthAt,
  skinTopAt,
} from '../src/generators/ground/car/sections';
import type { AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { computeFascia } from '../src/generators/ground/car/details';
import { archFlareProfile, computeCarLayout, halfWidthAt, type CarLayout } from '../src/model/families/ground/car';
import { car, FLARE_EXTREMES, generateValid, recipeWith, TAPER_EXTREMES } from './helpers';

const FIXED_KEYS = [
  'car.archClearanceMm', 'car.beltRiseMm', 'car.pillarThicknessPct', 'car.frontBumperLengthMm', 'car.frontBumperCurvature',
  'car.rearWindowLengthMm', 'car.trunklidAngleDegrees', 'car.trunklidCurvature', 'car.diffuserAngleDegrees', 'car.rampAngleDegrees',
  'car.noseTaperPct', 'car.tailTaperPct',
] as const;
const MORPH_KEYS = [...FIXED_KEYS, 'car.archFlareMeters'] as const;
const STYLES = ['hatch', 'sedan', 'wagon', 'suv', 'pickup'] as const;
const DOORS = { hatch: '5', sedan: '4', wagon: '5', suv: '5', pickup: '2' } as const;
const BUDGET = CAR_TRIANGLE_BUDGET;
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
  it('fender arch offset is full over each arch, fades across the shoulder, and leaves the middle of the doors alone', () => {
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

describe('body morphs — fender flange (ADR-14)', () => {
  const FLARES = [0.055, 0.035, -0.025] as const;
  const bodyOf = (style: (typeof STYLES)[number]): ParameterRecord => ({ 'car.bodyStyle': style, 'car.doorCount': DOORS[style] });
  /** The fender offset alone at z: the same outline with and without it, so the taper and corner terms cancel. */
  const flangeAt = (layout: CarLayout, z: number): number => halfWidthAt(layout, z, layout.archFlare) - halfWidthAt(layout, z, 0);
  /** Samples from `from` toward `to` every `step` meters, `to` included. */
  const walk = (from: number, to: number, step: number): number[] => {
    const count = Math.max(1, Math.ceil(Math.abs(to - from) / step));
    return Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
  };
  /** Where the fade starts and ends (first z leaving the full plateau and first z reaching zero), found by bisection. */
  const fadeEdges = (layout: CarLayout, axle: number): { start: number; end: number } => {
    const middle = (layout.zFrontAxle + layout.zRearAxle) / 2;
    const find = (reached: (share: number) => boolean): number => {
      let near = axle;
      let far = middle;
      for (let k = 0; k < 60; k += 1) {
        const mid = (near + far) / 2;
        if (reached(archFlareProfile(layout, mid))) far = mid;
        else near = mid;
      }
      return (near + far) / 2;
    };
    return { start: find((share) => share < 1 - 1e-12), end: find((share) => share < 1e-12) };
  };
  const axlesOf = (layout: CarLayout) => [
    { name: 'front', axle: layout.zFrontAxle, inward: -1 },
    { name: 'rear', axle: layout.zRearAxle, inward: 1 },
  ];

  it('outboard of each wheel the offset stays full all the way to the tip of the car: the bulge never closes in front of or behind the wheel', () => {
    for (const style of STYLES) {
      for (const taper of [{}, ...TAPER_EXTREMES]) {
        for (const flare of FLARES) {
          const layout = layoutWith({ ...bodyOf(style), ...taper, 'car.archFlareMeters': flare });
          const tag = `${style} ${JSON.stringify(taper)} flare ${flare}`;
          for (const z of walk(layout.zFrontAxle, layout.zNose, 0.01)) assert.ok(Math.abs(flangeAt(layout, z) - flare) < 1e-9, `${tag}: ${(flangeAt(layout, z) * 1000).toFixed(2)} mm at z ${z.toFixed(2)} ahead of the front wheel`);
          for (const z of walk(layout.zRearAxle, layout.zTail, 0.01)) assert.ok(Math.abs(flangeAt(layout, z) - flare) < 1e-9, `${tag}: ${(flangeAt(layout, z) * 1000).toFixed(2)} mm at z ${z.toFixed(2)} behind the rear wheel`);
        }
      }
    }
  });

  it('inboard it holds past the arch edge, then fades monotonically over at least half a meter and is zero between the doors', () => {
    for (const style of STYLES) {
      for (const flare of FLARES) {
        const layout = layoutWith({ ...bodyOf(style), 'car.archFlareMeters': flare });
        const middle = (layout.zFrontAxle + layout.zRearAxle) / 2;
        for (const { name, axle, inward } of axlesOf(layout)) {
          const tag = `${style} flare ${flare} ${name}`;
          const share = (z: number): number => flangeAt(layout, z) / flare;
          for (const d of walk(0, layout.archRadius + 0.03, 0.005)) assert.ok(Math.abs(share(axle + inward * d) - 1) < 1e-9, `${tag}: not full ${d.toFixed(3)} m inboard of the axle`);
          let previous = 1;
          for (const z of walk(axle, middle, 0.005)) {
            assert.ok(share(z) <= previous + 1e-12 && share(z) >= -1e-12, `${tag}: the offset rises again at z ${z.toFixed(3)} (${share(z).toFixed(6)} after ${previous.toFixed(6)})`);
            previous = share(z);
          }
          const { start, end } = fadeEdges(layout, axle);
          assert.ok(Math.abs(start - axle) >= layout.archRadius + 0.03, `${tag}: the fade starts ${Math.abs(start - axle).toFixed(3)} m from the axle, inside the arch`);
          assert.ok(Math.abs(end - start) >= 0.5, `${tag}: the fade is only ${Math.abs(end - start).toFixed(3)} m long`);
          assert.ok(Math.abs(share(middle)) < 1e-12, `${tag}: ${(share(middle) * flare * 1000).toFixed(3)} mm left in the middle of the wheelbase`);
        }
      }
    }
  });

  it('is never wider than asked or of the other sign, and a tuck is the exact mirror of a bulge', () => {
    for (const style of STYLES) {
      for (const taper of [{}, ...TAPER_EXTREMES]) {
        const wide = layoutWith({ ...bodyOf(style), ...taper, 'car.archFlareMeters': 0.025 });
        const tucked = layoutWith({ ...bodyOf(style), ...taper, 'car.archFlareMeters': -0.025 });
        const widest = layoutWith({ ...bodyOf(style), ...taper, 'car.archFlareMeters': 0.055 });
        for (const z of walk(wide.zTail, wide.zNose, 0.01)) {
          assert.ok(Math.abs(flangeAt(wide, z) + flangeAt(tucked, z)) < 1e-12, `${style}: the tuck is not the mirror of the bulge at z ${z.toFixed(2)}`);
          assert.ok(flangeAt(widest, z) >= -1e-12 && flangeAt(widest, z) <= 0.055 + 1e-12, `${style}: ${(flangeAt(widest, z) * 1000).toFixed(2)} mm at z ${z.toFixed(2)}`);
        }
      }
    }
  });

  it('is C1 where the plateau gives way and where the fade ends (and C2: no jump of curvature), and never steeper than a gentle slope', () => {
    for (const style of STYLES) {
      const layout = layoutWith({ ...bodyOf(style), 'car.archFlareMeters': 0.055 });
      const f = (z: number): number => flangeAt(layout, z);
      for (const { name, axle } of axlesOf(layout)) {
        const { start, end } = fadeEdges(layout, axle);
        const fade = Math.abs(end - start);
        const h = 1e-5;
        const k = 2e-4;
        for (const [joint, label] of [[start, 'plateau end'], [end, 'fade end']] as const) {
          const left = (f(joint) - f(joint - h)) / h;
          const right = (f(joint + h) - f(joint)) / h;
          assert.ok(Math.abs(left - right) < 1e-4, `${style} ${name} ${label}: slope jumps ${left.toFixed(6)} → ${right.toFixed(6)}`);
          const bendLeft = (f(joint) - 2 * f(joint - k) + f(joint - 2 * k)) / (k * k);
          const bendRight = (f(joint + 2 * k) - 2 * f(joint + k) + f(joint)) / (k * k);
          assert.ok(Math.abs(bendLeft - bendRight) < (0.1 * 0.055) / (fade * fade), `${style} ${name} ${label}: curvature jumps ${bendLeft.toFixed(4)} → ${bendRight.toFixed(4)}`);
        }
        let steepest = 0;
        for (const z of walk(start, end, 0.002)) steepest = Math.max(steepest, Math.abs(slopeAt(f, z)));
        assert.ok(steepest <= (2 * 0.055) / fade, `${style} ${name}: slope ${steepest.toFixed(4)} over a ${fade.toFixed(2)} m fade`);
      }
    }
  });

  it('with the arches close together the two fades meet in one point instead of overlapping: one minimum, symmetric, no valley', () => {
    const base = layoutWith({});
    for (const spacing of [0.5, 0.9, 1.2, 1.5, 1.8, 2.0, 2.2, 2.4, 2.6, 3.0, 3.4]) {
      const layout: CarLayout = { ...base, zFrontAxle: spacing / 2, zRearAxle: -spacing / 2 };
      const values = walk(layout.zFrontAxle, layout.zRearAxle, 0.002).map((z) => archFlareProfile(layout, z));
      const tag = `spacing ${spacing} m`;
      assert.ok(values.every((share) => share >= -1e-12 && share <= 1 + 1e-12), `${tag}: share out of 0…1`);
      let rising = false;
      values.forEach((share, index) => {
        const before = values[index - 1] ?? share;
        if (share > before + 1e-12) rising = true;
        assert.ok(!(rising && share < before - 1e-12), `${tag}: the offset narrows again after widening (a valley) at sample ${index}`);
      });
      for (const z of walk(0, spacing / 2, 0.01)) assert.ok(Math.abs(archFlareProfile(layout, z) - archFlareProfile(layout, -z)) < 1e-12, `${tag}: not symmetric at ±${z.toFixed(2)}`);
      if (spacing <= 2 * layout.archRadius) assert.ok(values.every((share) => share === 1), `${tag}: arches (nearly) touching must stay full all along`);
      else if (spacing > 2 * layout.archRadius + 0.2) assert.ok(archFlareProfile(layout, 0) < 1e-9, `${tag}: the fades meet at zero in the middle`);
      assert.ok(Math.abs(slopeAt((z) => archFlareProfile(layout, z), 0)) < 1e-3, `${tag}: kink at the middle`);
    }
  });

  it('on the longest and shortest wheelbases, with small and large rims, the fades never overlap and there is a single minimum', () => {
    for (const wheelbase of [2.2, 3.2]) {
      for (const rim of [14, 22]) {
        const layout = layoutWith({ 'car.wheelbaseMeters': wheelbase, 'wheels.rimDiameterInches': rim, 'car.archFlareMeters': 0.055 });
        const middle = (layout.zFrontAxle + layout.zRearAxle) / 2;
        let valleys = 0;
        let previous = 1;
        let falling = true;
        for (const z of walk(layout.zFrontAxle, layout.zRearAxle, 0.005)) {
          const share = flangeAt(layout, z) / 0.055;
          if (falling && share > previous + 1e-12) falling = false;
          else if (!falling && share < previous - 1e-12) valleys += 1;
          previous = share;
        }
        assert.equal(valleys, 0, `wheelbase ${wheelbase} rim ${rim}: the offset narrows again after widening between the axles`);
        assert.ok(Math.abs(flangeAt(layout, middle)) < 1e-12, `wheelbase ${wheelbase} rim ${rim}: not zero in the middle`);
      }
    }
  });

  it('pickup bed: the rail keeps its top width, and the tailgate fits between the rails, with either offset extreme (the offset now reaches the tail)', () => {
    const railTop = (layout: CarLayout, z: number): number => {
      const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: true, bedTubTop: null });
      const { shoulderEnd, greenhouseBase } = lowerIndices(4);
      return (points[shoulderEnd] as [number, number])[0] - (points[greenhouseBase] as [number, number])[0];
    };
    const innerWall = (layout: CarLayout, z: number): number => {
      const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: true, bedTubTop: null });
      return (points[lowerIndices(4).greenhouseBase] as [number, number])[0];
    };
    const gateHalf = (asset: AssetResult): number => {
      const gate = partOf(asset, 'tailgate.skin');
      assert.ok(gate, 'a pickup has a tailgate');
      return Math.max(...Array.from({ length: gate.mesh.positions.length / 3 }, (_, k) => Math.abs(gate.mesh.positions[k * 3] ?? 0)));
    };
    for (const era of ['eighties', 'modern'] as const) {
      for (const characterLine of ['smooth', 'channel'] as const) {
        const plain = layoutWith({ ...bodyOf('pickup'), 'car.era': era, 'car.characterLine': characterLine });
        if (!plain.bed) continue;
        for (const extreme of FLARE_EXTREMES) {
          const layout = layoutWith({ ...bodyOf('pickup'), 'car.era': era, 'car.characterLine': characterLine, ...extreme });
          for (const z of walk(layout.zTail, (layout.bed as { zFront: number }).zFront - 0.01, 0.05)) {
            assert.ok(Math.abs(railTop(layout, z) - railTop(plain, z)) < 1e-9, `${era}/${characterLine} ${JSON.stringify(extreme)}: rail top is ${(railTop(layout, z) * 1000).toFixed(1)} mm wide at z ${z.toFixed(2)}, ${(railTop(plain, z) * 1000).toFixed(1)} mm without the offset`);
          }
          const seam = innerWall(layout, layout.zTail) - gateHalf(generateValid(recipeWith({ ...bodyOf('pickup'), 'car.era': era, 'car.characterLine': characterLine, ...extreme })));
          const plainSeam = innerWall(plain, plain.zTail) - gateHalf(generateValid(recipeWith({ ...bodyOf('pickup'), 'car.era': era, 'car.characterLine': characterLine })));
          assert.ok(seam > 0 && Math.abs(seam - plainSeam) < 1e-4, `${era}/${characterLine} ${JSON.stringify(extreme)}: the tailgate leaves ${(seam * 1000).toFixed(1)} mm to the inner wall, ${(plainSeam * 1000).toFixed(1)} mm without the offset`);
        }
      }
    }
  });

  it('the fascia and the bumpers read the same width as the fender: no step where the fender meets the bumper, with either offset extreme', () => {
    const worldVertices = (asset: AssetResult, partId: string): [number, number, number][] => {
      const part = partOf(asset, partId);
      assert.ok(part, partId);
      const out: [number, number, number][] = [];
      for (let i = 0; i < part.mesh.positions.length; i += 3) {
        out.push([(part.mesh.positions[i] ?? 0) + part.transform.position[0], (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1], (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2]]);
      }
      return out;
    };
    /** How far the widest point of each bumper stands outside the body shell at the same z (shell width interpolated between loft stations). */
    const standOffs = (asset: AssetResult): { front: number; rear: number } => {
      const widthByZ = new Map<string, [number, number]>();
      for (const [x, , z] of worldVertices(asset, 'body.lower')) {
        const key = z.toFixed(4);
        widthByZ.set(key, [z, Math.max(widthByZ.get(key)?.[1] ?? 0, Math.abs(x))]);
      }
      const rows = [...widthByZ.values()].sort((a, b) => a[0] - b[0]);
      const shellAt = (z: number): number => {
        for (let k = 0; k + 1 < rows.length; k += 1) {
          const [z0, x0] = rows[k] as [number, number];
          const [z1, x1] = rows[k + 1] as [number, number];
          if (z >= z0 && z <= z1) return z1 === z0 ? Math.max(x0, x1) : x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
        }
        return NaN;
      };
      const bumpers = worldVertices(asset, 'body.bumpers');
      const standOff = (front: boolean): number => {
        const widest = bumpers.filter(([, , z]) => (z > 0) === front).reduce((a, b) => (Math.abs(b[0]) > Math.abs(a[0]) ? b : a));
        return Math.abs(widest[0]) - shellAt(widest[2]);
      };
      return { front: standOff(true), rear: standOff(false) };
    };
    for (const style of STYLES) {
      const reference = standOffs(generateValid(recipeWith({ ...bodyOf(style) })));
      assert.ok(reference.front > 0.005 && reference.rear > 0.005, `${style}: the bumper is meant to stand proud of the shell (${reference.front}, ${reference.rear})`);
      for (const extreme of FLARE_EXTREMES) {
        const measured = standOffs(generateValid(recipeWith({ ...bodyOf(style), ...extreme })));
        assert.ok(Math.abs(measured.front - reference.front) < 0.0015, `${style} ${JSON.stringify(extreme)}: front bumper stands ${(measured.front * 1000).toFixed(1)} mm out, ${(reference.front * 1000).toFixed(1)} mm without the offset`);
        assert.ok(Math.abs(measured.rear - reference.rear) < 0.0015, `${style} ${JSON.stringify(extreme)}: rear bumper stands ${(measured.rear * 1000).toFixed(1)} mm out, ${(reference.rear * 1000).toFixed(1)} mm without the offset`);
      }
    }
    // The taillamps ride the widened (or tucked) tail: their distance to the tail corner is the one they have without the offset.
    const lampGap = (asset: AssetResult): number => {
      const layout = computeCarLayout(asset.recipe.parameters);
      const widest = Math.max(...worldVertices(asset, 'lights.taillamp.bezel').filter(([, , z]) => z < 0).map(([x]) => Math.abs(x)));
      return halfWidthAt(layout, layout.zTail, layout.archFlare) - widest;
    };
    for (const style of STYLES) {
      const reference = lampGap(generateValid(recipeWith({ ...bodyOf(style) })));
      for (const extreme of FLARE_EXTREMES) {
        const gap = lampGap(generateValid(recipeWith({ ...bodyOf(style), ...extreme })));
        assert.ok(Math.abs(gap - reference) < 0.015, `${style} ${JSON.stringify(extreme)}: the taillamp is ${(gap * 1000).toFixed(1)} mm from the tail corner, ${(reference * 1000).toFixed(1)} mm without the offset`);
      }
    }
    // The lamp chord is placed by inverting the nose outline: it must invert the widened (or tucked) one.
    for (const extreme of [{}, ...FLARE_EXTREMES]) {
      const layout = layoutWith(extreme);
      for (const x of walk(halfWidthAt(layout, layout.zNose, layout.archFlare) + 0.01, halfWidthAt(layout, layout.zNose - layout.noseCornerRadius, layout.archFlare) - 0.01, 0.02)) {
        const z = noseZAtHalfWidth(layout, x);
        assert.ok(Math.abs(halfWidthAt(layout, z, layout.archFlare) - x) < 1e-6, `${JSON.stringify(extreme)}: the outline at the nose z ${z.toFixed(3)} is ${halfWidthAt(layout, z, layout.archFlare).toFixed(4)} m, not ${x.toFixed(4)} m`);
      }
    }
    // The headlamp chord and the grille are laid out on the same widened (or tucked) nose.
    const plain = computeFascia(layoutWith({}));
    for (const extreme of FLARE_EXTREMES) {
      const flare = Number(extreme['car.archFlareMeters']);
      const fascia = computeFascia(layoutWith(extreme));
      assert.ok(Math.abs(fascia.halfWidth - plain.halfWidth - flare) < 1e-9, `fascia half width moves by the offset (${flare})`);
      assert.equal(Math.sign(fascia.lampCenterX - plain.lampCenterX), Math.sign(flare), `the headlamps follow the nose (${flare})`);
    }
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
    const ALLOWED = (partId: string): boolean => partId.startsWith('wheel.') || partId === 'body.diffuser-strakes' || partId.startsWith('powertrain.exhaust');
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
