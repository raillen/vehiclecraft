// Plan-view teardrop (ADR-14, DrivAer "boat tail"): `car.noseTaperPct` and `car.tailTaperPct` narrow the nose and the
// tail in plan, starting past the arches, as smooth deformations of `halfWidthAt`, so loft, bumpers, lamps, interior and
// detectors all follow. The tests pin how much, where, how smoothly, that no tire is ever uncovered, and the limits.
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { greenhouseSideX, lowerIndices, lowerSection } from '../src/generators/ground/car/sections';
import type { ProfilePoint } from '../src/generators/shared/loft';
import type { AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { computeCarLayout, halfWidthAt, type CarLayout } from '../src/model/families/ground/car';
import { BODY_DOORS, BODY_STYLES, car, FLARE_EXTREMES, generateValid, hashParts, recipeWith, TAPER_EXTREMES } from './helpers';

const BUDGET = CAR_TRIANGLE_BUDGET;
const SEDAN = { 'car.bodyStyle': 'sedan', 'car.doorCount': '4' } as const;
const NOSES = ['rounded', 'wedge', 'boxy'] as const;

const layoutWith = (parameters: ParameterRecord): CarLayout => computeCarLayout(recipeWith(parameters).parameters);
const codesOf = (parameters: ParameterRecord): string[] => car.validateRecipe(recipeWith(parameters)).diagnostics.map((diagnostic) => diagnostic.code);
const range = (from: number, to: number, step: number): number[] => {
  const out: number[] = [];
  for (let z = from; z <= to + 1e-9; z += step) out.push(z);
  return out;
};
/** How much narrower the plan outline is than the same car without the two parameters, at z. */
const narrowing = (parameters: ParameterRecord, z: number, flare = 0): number =>
  halfWidthAt(layoutWith({ ...parameters, 'car.noseTaperPct': 0, 'car.tailTaperPct': 0 }), z, flare) - halfWidthAt(layoutWith(parameters), z, flare);
const slopes = (layout: CarLayout, z: number): readonly [number, number] => {
  const h = 1e-6;
  return [(halfWidthAt(layout, z, 0) - halfWidthAt(layout, z - h, 0)) / h, (halfWidthAt(layout, z + h, 0) - halfWidthAt(layout, z, 0)) / h];
};
const fieldOf = (key: string) => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && definition.type === 'float', key);
  return definition;
};

describe('plan taper — contract', () => {
  it('two float parameters in %: nose −2…+10, tail −1…+10, both default to the base shape', () => {
    const nose = fieldOf('car.noseTaperPct');
    const tail = fieldOf('car.tailTaperPct');
    assert.deepEqual([nose.min, nose.max, nose.defaultValue, nose.unit], [-2, 10, 0, '%']);
    assert.deepEqual([tail.min, tail.max, tail.defaultValue, tail.unit], [-1, 10, 0, '%']);
    for (const definition of [nose, tail]) assert.ok(/afina/i.test(definition.description), 'description in Portuguese');
  });

  it('older recipes without the keys load with the defaults and keep their exact geometry', () => {
    const current = car.createDefaultRecipe(0);
    const { 'car.noseTaperPct': _nose, 'car.tailTaperPct': _tail, ...legacy } = current.parameters;
    const validation = car.validateRecipe({ ...current, parameters: legacy });
    assert.ok(validation.normalizedRecipe, 'a recipe saved before the parameters existed still validates');
    assert.equal(validation.normalizedRecipe.parameters['car.noseTaperPct'], 0);
    assert.equal(hashParts(car.generate(validation.normalizedRecipe, validation.diagnostics).parts), hashParts(generateValid(current).parts));
  });

  it('is deterministic and changes the geometry', () => {
    const recipe = recipeWith({ 'car.noseTaperPct': 6, 'car.tailTaperPct': 6 });
    assert.equal(hashParts(generateValid(recipe).parts), hashParts(generateValid(recipe).parts));
    assert.notEqual(hashParts(generateValid(recipe).parts), hashParts(generateValid(recipeWith({})).parts));
  });
});

describe('plan taper — how much, and where', () => {
  it('+10 % takes 10 % of the half width off the nose tip and the tail tip, and none between the arches', () => {
    const layout = layoutWith({ ...SEDAN });
    const both = { ...SEDAN, 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 };
    assert.ok(Math.abs(narrowing(both, layout.zNose) - layout.halfWidth * 0.1) < 1e-9, `nose tip ${narrowing(both, layout.zNose)}`);
    assert.ok(Math.abs(narrowing(both, layout.zTail) - layout.halfWidth * 0.1) < 1e-9, `tail tip ${narrowing(both, layout.zTail)}`);
    // Half way along the taper the quadratic has done a quarter of its work.
    const noseMid = (layout.zNoseTaperStart + layout.zNose) / 2;
    const tailMid = (layout.zTailTaperStart + layout.zTail) / 2;
    assert.ok(Math.abs(narrowing(both, noseMid) - layout.halfWidth * 0.025) < 1e-9, 'quarter at half way (nose)');
    assert.ok(Math.abs(narrowing(both, tailMid) - layout.halfWidth * 0.025) < 1e-9, 'quarter at half way (tail)');
    // Between the arch ends (and over both arches) the outline is the base one, with or without a fender offset.
    for (const flare of [0, 0.04, -0.02]) {
      for (const z of range(layout.zTailTaperStart, layout.zNoseTaperStart, 0.01)) {
        assert.equal(narrowing({ ...both, 'car.archFlareMeters': flare }, z, flare), 0, `z ${z.toFixed(2)} flare ${flare}`);
      }
    }
  });

  it('each end only reads its own parameter, and the amount is proportional to the value', () => {
    const layout = layoutWith({ ...SEDAN });
    assert.equal(narrowing({ ...SEDAN, 'car.noseTaperPct': 10 }, layout.zTail), 0);
    assert.equal(narrowing({ ...SEDAN, 'car.tailTaperPct': 10 }, layout.zNose), 0);
    const tipAt = (pct: number): number => narrowing({ ...SEDAN, 'car.noseTaperPct': pct }, layout.zNose);
    assert.ok(Math.abs(tipAt(5) * 2 - tipAt(10)) < 1e-9, 'half the value, half the narrowing');
    assert.ok(tipAt(2.5) > 0 && tipAt(2.5) < tipAt(5));
  });

  it('a negative value eases the standard taper but never past a straight side (never wider than the car)', () => {
    for (const noseShape of NOSES) {
      const base = layoutWith({ 'car.noseShape': noseShape });
      const eased = layoutWith({ 'car.noseShape': noseShape, 'car.noseTaperPct': -2, 'car.tailTaperPct': -1 });
      const standardNose = base.noseTaperFactor * base.halfWidth;
      const rise = halfWidthAt(eased, eased.zNose, 0) - halfWidthAt(base, base.zNose, 0);
      assert.ok(Math.abs(rise - Math.min(standardNose, base.halfWidth * 0.02)) < 1e-9, `${noseShape}: the nose tip gains ${rise.toFixed(4)} m`);
      assert.ok(eased.noseTaperFactor >= 0 && eased.tailTaperFactor >= 0, 'the standard taper cannot go negative');
      for (const z of range(eased.zTail, eased.zNose, 0.01)) assert.ok(halfWidthAt(eased, z, 0) <= eased.halfWidth + 1e-12, `${noseShape}: wider than the car at z ${z.toFixed(2)}`);
    }
    assert.equal(layoutWith({ 'car.noseShape': 'boxy', 'car.noseTaperPct': -2 }).noseTaperFactor, 0, 'a boxy nose (1,2 %) loses its whole taper at −2 %');
    assert.ok(layoutWith({ 'car.noseTaperPct': -2 }).noseTaperFactor > 0, 'a rounded nose (3,4 %) keeps 1,4 %');
    assert.equal(layoutWith({ 'car.noseTaperPct': -2 }).noseTaper, 0, 'easing adds no extra taper');
  });
});

describe('plan taper — smooth outline', () => {
  it('has no kink where the taper starts or meets the corner rounding: left and right slopes match (C1)', () => {
    for (const noseShape of NOSES) {
      for (const style of ['sedan', 'pickup'] as const) {
        for (const taper of [{ 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 }, { 'car.noseTaperPct': 4, 'car.tailTaperPct': 4 }]) {
          const layout = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], 'car.noseShape': noseShape, ...taper });
          const joints = {
            'nose taper start': layout.zNoseTaperStart,
            'nose corner start': layout.zNose - layout.noseCornerRadius,
            'tail taper start': layout.zTailTaperStart,
            'tail corner end': layout.zTail + layout.tailCornerRadius,
            cowl: layout.zCowl,
            'rear axle taper start': layout.zRearAxle,
          };
          for (const [name, z] of Object.entries(joints)) {
            const [left, right] = slopes(layout, z);
            assert.ok(Math.abs(left - right) < 5e-4, `${noseShape}/${style}/${taper['car.noseTaperPct']}: slope jumps at the ${name}: ${left.toFixed(5)} → ${right.toFixed(5)}`);
          }
        }
      }
    }
  });

  it('narrows monotonically toward each end and never grows wider than the car', () => {
    for (const style of BODY_STYLES) {
      for (const taper of [...TAPER_EXTREMES, { 'car.noseTaperPct': 3, 'car.tailTaperPct': 3 }]) {
        const layout = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], ...taper });
        const tag = `${style} ${JSON.stringify(taper)}`;
        for (const z of range(layout.zNoseTaperStart, layout.zNose - 0.001, 0.001)) assert.ok(halfWidthAt(layout, z + 0.001, 0) <= halfWidthAt(layout, z, 0) + 1e-12, `${tag}: nose widens at z ${z.toFixed(3)}`);
        for (const z of range(layout.zTail + 0.001, layout.zTailTaperStart, 0.001)) assert.ok(halfWidthAt(layout, z - 0.001, 0) <= halfWidthAt(layout, z, 0) + 1e-12, `${tag}: tail widens at z ${z.toFixed(3)}`);
        for (const z of range(layout.zTail, layout.zNose, 0.01)) assert.ok(halfWidthAt(layout, z, 0) <= layout.halfWidth + 1e-12, `${tag}: wider than the car at z ${z.toFixed(2)}`);
      }
    }
  });
});

describe('plan taper — the tires stay covered', () => {
  const FOOTPRINTS = (layout: CarLayout) => [
    { axle: layout.zFrontAxle, outerFace: layout.halfTrack + layout.wheel.tireWidth / 2 + layout.wheelShift },
    { axle: layout.zRearAxle, outerFace: layout.rearHalfTrack + layout.rearWheel.tireWidth / 2 + layout.wheelShift },
  ];
  /** Narrowest plan outline over the whole arch of an axle (the tire footprint and its clearance). */
  const overArch = (layout: CarLayout, axle: number, flare: number): number =>
    Math.min(...range(axle - layout.archRadius, axle + layout.archRadius, 0.005).map((z) => halfWidthAt(layout, z, flare)));

  it('the taper never narrows the outline anywhere over an arch, whatever the offset, stagger and fender offset', () => {
    for (const stance of [{}, { 'wheels.offsetEtMm': 5 }, { 'wheels.staggerMm': 40, 'wheels.offsetEtMm': 45 }, { 'car.archFlareMeters': 0.04 }, { 'car.archFlareMeters': -0.02 }, ...FLARE_EXTREMES]) {
      for (const style of BODY_STYLES) {
        for (const taper of TAPER_EXTREMES) {
          const params = { 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], ...stance };
          const layout = layoutWith({ ...params, ...taper });
          const base = layoutWith(params);
          const flare = layout.archFlare;
          for (const { axle } of FOOTPRINTS(layout)) {
            for (const z of range(axle - layout.archRadius, axle + layout.archRadius, 0.005)) {
              const loss = halfWidthAt(base, z, flare) - halfWidthAt(layout, z, flare);
              // A positive taper starts past the arch (loss 0); an easing one can only widen it back toward the car width.
              assert.ok(loss <= 1e-12, `${style} ${JSON.stringify(stance)} ${JSON.stringify(taper)}: narrows ${loss.toFixed(4)} m over the arch at z ${z.toFixed(2)}`);
              if (taper['car.noseTaperPct'] === 10) assert.equal(loss, 0, `${style}: the deep teardrop touches the arch at z ${z.toFixed(2)}`);
            }
          }
        }
      }
    }
  });

  it('every tire outer face stays under the outline at factory fitment, with the teardrop at either extreme', () => {
    for (const style of BODY_STYLES) {
      for (const taper of [{}, ...TAPER_EXTREMES]) {
        const layout = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], ...taper });
        for (const { axle, outerFace } of FOOTPRINTS(layout)) {
          assert.ok(overArch(layout, axle, layout.archFlare) >= outerFace - 0.003, `${style} ${JSON.stringify(taper)}: the tire at z ${axle.toFixed(2)} sticks out of the outline`);
        }
      }
    }
  });

  it('a stance that exposes the tire raises CAR_WHEEL_POKE exactly as before: the taper neither causes nor hides it', () => {
    for (const stance of [{ 'wheels.offsetEtMm': 5 }, { 'wheels.offsetEtMm': -10, 'wheels.staggerMm': 40 }, { 'wheels.offsetEtMm': 5, 'car.archFlareMeters': 0.04 }, {}]) {
      const poke = (extra: ParameterRecord): boolean => codesOf({ ...stance, ...extra }).includes('CAR_WHEEL_POKE');
      for (const taper of TAPER_EXTREMES) assert.equal(poke(taper), poke({}), `${JSON.stringify(stance)} ${JSON.stringify(taper)}`);
    }
    assert.ok(codesOf({ 'wheels.offsetEtMm': 5, 'car.noseTaperPct': 10 }).includes('CAR_WHEEL_POKE'), 'the stance warning is still there with a teardrop');
    assert.ok(!codesOf({ 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 }).includes('CAR_WHEEL_POKE'), 'and absent at factory fitment');
  });
});

describe('plan taper — limits and their warnings', () => {
  /** Outer x of the belt shelf (where the greenhouse stands) at station z, and the greenhouse base it must reach. */
  const shelf = (layout: CarLayout, z: number): number => (lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null })[lowerIndices(4).greenhouseBase] ?? [0, 0])[0];

  it('where the cabin runs to the tail, the teardrop never leaves the greenhouse overhanging more than the standard body does', () => {
    for (const style of ['hatch', 'wagon', 'suv'] as const) {
      for (const era of ['eighties', 'nineties', 'two-thousands', 'modern'] as const) {
        for (const characterLine of ['smooth', 'crease', 'sculpted', 'channel'] as const) {
          const params = { 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], 'car.era': era, 'car.characterLine': characterLine };
          const base = layoutWith(params);
          const deep = layoutWith({ ...params, 'car.tailTaperPct': 10 });
          for (const z of range(base.zCabinRearBase + 0.001, base.zCabinRearBase + 0.4, 0.02)) {
            assert.ok(shelf(deep, z) >= shelf(base, z) - 1e-9, `${style}/${era}/${characterLine}: the deep tail takes ${((shelf(base, z) - shelf(deep, z)) * 1000).toFixed(1)} mm of shelf at z ${z.toFixed(2)}`);
          }
        }
      }
    }
  });

  it('the cap is tight on the default hatch: the roof just fits, and one more centimeter of taper would overhang', () => {
    const layout = layoutWith({ 'car.tailTaperPct': 10 });
    const base = layout.halfWidth - layout.greenhouseInset;
    assert.ok(layout.tailTaper > 0.01 && layout.tailTaper < layout.halfWidth * 0.1 - 0.01, `capped at ${layout.tailTaper.toFixed(4)} m`);
    assert.ok(Math.abs(greenhouseSideX(layout, 0, layout.yBelt) - base) < 1e-12);
    assert.ok(shelf(layout, layout.zCabinRearBase) >= base - 1e-9, 'the greenhouse base stays on the shelf');
    assert.ok(shelf({ ...layout, tailTaper: layout.tailTaper + 0.01 }, layout.zCabinRearBase) < base - 0.003, 'a taper past the cap would leave the roof overhanging');
  });

  it('sedans and pickups end the cabin before the tail taper starts, so the full amount applies', () => {
    for (const style of ['sedan', 'pickup'] as const) {
      const layout = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], 'car.tailTaperPct': 10 });
      assert.ok(Math.abs(layout.tailTaper - layout.halfWidth * 0.1) < 1e-12, `${style}: ${layout.tailTaper}`);
    }
  });

  it('warns, with a Portuguese message, hint and related fields, when a request is limited; and only then', () => {
    const find = (parameters: ParameterRecord, code: string) => car.validateRecipe(recipeWith(parameters)).diagnostics.find((diagnostic) => diagnostic.code === code);
    const tail = find({ 'car.tailTaperPct': 10 }, 'CAR_TAIL_TAPER_LIMITED');
    assert.ok(tail, 'the hatch cabin limits the boat tail');
    assert.equal(tail.severity, 'warning');
    assert.equal(tail.path, 'parameters.car.tailTaperPct');
    assert.ok(/limitado/.test(tail.message) && (tail.hint ?? '').length > 20 && tail.relatedPaths?.includes('car.bodyStyle'), 'didactic fields');
    // A pathologically bowed nose already sits at the outline floor: there is nothing left to taper.
    const bowed = { 'car.frontBumperCurvature': 1, 'car.widthMeters': 1.5, 'car.noseTaperPct': 10 };
    const nose = find(bowed, 'CAR_NOSE_TAPER_LIMITED');
    assert.ok(nose && nose.severity === 'warning' && nose.path === 'parameters.car.noseTaperPct' && (nose.hint ?? '').length > 20 && nose.relatedPaths?.includes('car.frontBumperCurvature'));
    assert.equal(layoutWith(bowed).noseTaper, 0);
    for (const quiet of [{}, { 'car.noseTaperPct': 10 }, { 'car.tailTaperPct': 1 }, { ...SEDAN, 'car.tailTaperPct': 10, 'car.noseTaperPct': 10 }, { 'car.noseTaperPct': -2, 'car.tailTaperPct': -1 }]) {
      const codes = codesOf(quiet);
      assert.ok(!codes.includes('CAR_TAIL_TAPER_LIMITED') && !codes.includes('CAR_NOSE_TAPER_LIMITED'), `${JSON.stringify(quiet)} should not warn`);
    }
  });

  it('a short overhang caps the teardrop where its end would turn past 45°, and the warning says so', () => {
    const wide = { ...SEDAN, 'car.widthMeters': 1.92, 'car.lengthMeters': 3.7, 'car.wheelbaseMeters': 2.4 };
    const front = layoutWith({ ...wide, 'car.frontOverhangRatio': 0.4, 'car.noseTaperPct': 10 });
    const rear = layoutWith({ ...wide, 'car.frontOverhangRatio': 0.65, 'car.tailTaperPct': 10 });
    assert.ok(front.noseTaper < front.halfWidth * 0.1 - 0.01 && Math.abs((2 * front.noseTaper) / (front.zNose - front.zNoseTaperStart) - 1) < 1e-9, `nose capped at ${front.noseTaper.toFixed(4)} m`);
    assert.ok(rear.tailTaper < rear.halfWidth * 0.1 - 0.01 && Math.abs((2 * rear.tailTaper) / (rear.zTailTaperStart - rear.zTail) - 1) < 1e-9, `tail capped at ${rear.tailTaper.toFixed(4)} m`);
    const nose = car.validateRecipe(recipeWith({ ...wide, 'car.frontOverhangRatio': 0.4, 'car.noseTaperPct': 10 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_NOSE_TAPER_LIMITED');
    const tail = car.validateRecipe(recipeWith({ ...wide, 'car.frontOverhangRatio': 0.65, 'car.tailTaperPct': 10 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_TAIL_TAPER_LIMITED');
    assert.ok(nose?.message.includes('45°') && (nose.hint ?? '').includes('balanço dianteiro'), nose?.message);
    assert.ok(tail?.message.includes('45°') && (tail.hint ?? '').includes('balanço traseiro'), tail?.message);
  });

  it('keeps the nose tip at least 0,60 m wide and the outline under 45° at its end, for every body style and nose', () => {
    for (const style of BODY_STYLES) {
      for (const noseShape of ['rounded', 'wedge', 'boxy', 'aero-formula', 'vintage-brass'] as const) {
        for (const era of ['eighties', 'modern'] as const) {
          const layout = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], 'car.noseShape': noseShape, 'car.era': era, 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 });
          const base = layoutWith({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style], 'car.noseShape': noseShape, 'car.era': era });
          if (halfWidthAt(layout, layout.zNose, 0) < 0.3 - 1e-9) assert.equal(layout.noseTaper, 0, `${style}/${noseShape}/${era}`);
          assert.ok(halfWidthAt(layout, layout.zNose, 0) >= Math.min(0.3, halfWidthAt(base, base.zNose, 0)) - 1e-9, `${style}/${noseShape}/${era}: tip ${halfWidthAt(layout, layout.zNose, 0).toFixed(3)}`);
          assert.ok((2 * layout.noseTaper) / (layout.zNose - layout.zNoseTaperStart) <= 1 + 1e-9, 'end slope within 45°');
          assert.ok((2 * layout.tailTaper) / (layout.zTailTaperStart - layout.zTail) <= 1 + 1e-9, 'end slope within 45°');
        }
      }
    }
  });
});

/** Profile arcs per corner at LOD 0 (`resolveSegments(context, 4, 1)`), the LOD the recipes below use. */
const CREASE_TEST_ARC_SEGMENTS = 4;

describe('plan taper — the whole car follows', () => {
  const partOf = (asset: AssetResult, partId: string) => asset.parts.find((part) => part.partId === partId);

  it('the loft crease line sits on the plan outline at every station, with and without the teardrop or a fender offset', () => {
    for (const taper of [{}, ...TAPER_EXTREMES, ...FLARE_EXTREMES.flatMap((flare) => TAPER_EXTREMES.map((extreme) => ({ ...flare, ...extreme })))]) {
      const asset = generateValid(recipeWith({ ...SEDAN, ...taper }));
      const layout = computeCarLayout(asset.recipe.parameters);
      // The crease vertex of the section at z (the profile point at the crease index): the crease line follows the shoulder
      // down at the nose and tail, so it no longer sits at one fixed height.
      const creaseIndex = lowerIndices(CREASE_TEST_ARC_SEGMENTS).doorBottom + 1;
      const creaseYAt = (z: number): number => (lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: CREASE_TEST_ARC_SEGMENTS, bed: false, bedTubTop: null })[creaseIndex] as ProfilePoint)[1];
      const zones = { nose: 0, tail: 0 };
      // The loft is split into body.lower and the door skins; both carry the crease line.
      for (const part of asset.parts.filter((candidate) => candidate.partId === 'body.lower' || /^door\.[a-z]+\.[a-z]+\.skin$/.test(candidate.partId))) {
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const x: number = (part.mesh.positions[i] ?? 0) + part.transform.position[0];
          const y: number = (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1];
          const z: number = (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2];
          const inArch = [layout.zFrontAxle, layout.zRearAxle].some((axle) => Math.abs(z - axle) < layout.archRadius + 0.02);
          if (x <= 0 || inArch || z > layout.zNose - 0.01 || z < layout.zTail + 0.01 || Math.abs(y - creaseYAt(z)) > 1e-4) continue;
          assert.ok(Math.abs(x - halfWidthAt(layout, z, layout.archFlare)) < 1e-4, `${JSON.stringify(taper)}: ${part.partId} crease x ${x.toFixed(4)} vs outline ${halfWidthAt(layout, z, layout.archFlare).toFixed(4)} at z ${z.toFixed(3)}`);
          if (z > layout.zNoseTaperStart) zones.nose += 1;
          if (z < layout.zTailTaperStart) zones.tail += 1;
        }
      }
      // Not vacuous: the stations inside both taper zones were compared.
      assert.ok(zones.nose >= 3 && zones.tail >= 3, `${JSON.stringify(taper)}: crease vertices in the taper zones ${JSON.stringify(zones)}`);
    }
  });

  it('lamps, plate and bumpers move in with the narrower ends, and nothing in the body is wider than the car', () => {
    const wide = generateValid(recipeWith({ ...SEDAN }));
    const tapered = generateValid(recipeWith({ ...SEDAN, 'car.noseTaperPct': 10, 'car.tailTaperPct': 10 }));
    const reach = (asset: AssetResult, partId: string, side: 'front' | 'rear'): number => {
      const part = partOf(asset, partId);
      assert.ok(part, partId);
      let widest = 0;
      for (let i = 0; i < part.mesh.positions.length; i += 3) {
        const z = (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2];
        if ((side === 'front') === z > 0) widest = Math.max(widest, Math.abs((part.mesh.positions[i] ?? 0) + part.transform.position[0]));
      }
      return widest;
    };
    for (const [partId, side] of [['lights.headlamp.bezel', 'front'], ['lights.taillamp.bezel', 'rear']] as const) {
      assert.ok(reach(tapered, partId, side) < reach(wide, partId, side) - 0.04, `${partId}: ${reach(tapered, partId, side).toFixed(3)} vs ${reach(wide, partId, side).toFixed(3)}`);
    }
    const width = computeCarLayout(tapered.recipe.parameters).halfWidth;
    for (const part of tapered.parts.filter((candidate) => candidate.partId === 'body.lower' || /^door\.[a-z]+\.[a-z]+\.skin$/.test(candidate.partId))) {
      for (let i = 0; i < part.mesh.positions.length; i += 3) {
        assert.ok(Math.abs((part.mesh.positions[i] ?? 0) + part.transform.position[0]) <= width + 1e-4, `${part.partId} is wider than the car`);
      }
    }
  });
});

describe('plan taper — extremes build', () => {
  it('both parameters at either extreme, and a pathologically bowed nose, build finite in-budget meshes for every body and LOD', () => {
    const scenarios: ParameterRecord[] = [
      ...TAPER_EXTREMES,
      { 'car.noseTaperPct': 10, 'car.tailTaperPct': 0 },
      { 'car.noseTaperPct': 0, 'car.tailTaperPct': 10 },
      { 'car.noseTaperPct': 10, 'car.tailTaperPct': 10, 'car.frontBumperCurvature': 1, 'car.widthMeters': 1.5 },
      { 'car.noseTaperPct': 10, 'car.tailTaperPct': 10, 'car.frontBumperLengthMm': -25, 'car.noseShape': 'wedge', 'car.era': 'modern' },
      { 'car.noseTaperPct': 10, 'car.tailTaperPct': 10, 'car.archFlareMeters': 0.055, 'car.diffuserAngleDegrees': 15, 'car.rampAngleDegrees': 15 },
      { 'car.noseTaperPct': 10, 'car.tailTaperPct': 10, 'car.archFlareMeters': -0.025 },
      { 'car.noseTaperPct': -2, 'car.tailTaperPct': -1, 'car.archFlareMeters': 0.055 },
    ];
    let built = 0;
    for (const extra of scenarios) {
      for (const bodyStyle of BODY_STYLES) {
        for (const lod of [0, 1, 2] as const) {
          const label = `${bodyStyle} LOD${lod} ${JSON.stringify(extra)}`;
          const validation = car.validateRecipe(recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': BODY_DOORS[bodyStyle], ...extra }, { lod }));
          if (!validation.normalizedRecipe) {
            const errors = validation.diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
            assert.ok(errors.length > 0 && errors.every((diagnostic) => diagnostic.code.startsWith('CAR_') && (diagnostic.hint ?? '').length > 0 && (diagnostic.relatedPaths ?? []).length > 0), `${label}: ${validation.diagnostics.map((d) => d.code)}`);
            continue;
          }
          const asset = car.generate(validation.normalizedRecipe, validation.diagnostics);
          assert.deepEqual(asset.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').map((d) => `${d.code}@${d.path}`), [], label);
          let triangles = 0;
          for (const part of asset.parts) {
            assert.ok(part.mesh.positions.every(Number.isFinite), `${label}: NaN in ${part.partId}`);
            triangles += part.mesh.indices.length / 3;
          }
          assert.ok(triangles <= (BUDGET[lod] ?? 0), `${label}: ${triangles} triangles`);
          built += 1;
        }
      }
    }
    assert.ok(built >= scenarios.length * BODY_STYLES.length * 3 * 0.9, `only ${built} builds passed validation`);
  });
});
