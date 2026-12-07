// Character line and shut lines of the body side (ADR-08 emenda 2): the crease band follows the shoulder down at the
// nose and tail without being squeezed into a near-horizontal ledge, the crease depth stays inside the budget the
// greenhouse was sized for, and the B-pillar seam is as wide as every other shut line; and (emenda 3) the greenhouse
// base never stands outboard of the body's belt shelf, not even behind the C pillar where the plan's tail corner narrows it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { greenhouseSideX, lowerIndices, lowerSection } from '../src/generators/ground/car/sections';
import type { AssetPart, AssetRecipe, AssetResult } from '../src/model/assets/contract';
import { CAR_DEFAULT_PARAMETERS, computeCarLayout, effectiveCreaseDepth, normalizeCarParameters, SHOULDER_TUCK_METERS, SHUT_LINE_GAP_METERS } from '../src/model/families/ground/car';
import { BODY_DOORS, BODY_STYLES, FLARE_EXTREMES, generateValid, PRESETS, presetRecipe, recipeWith, TAPER_EXTREMES } from './helpers';

const CHARACTER_LINES = ['smooth', 'crease', 'sculpted', 'channel'] as const;
const ERAS = ['eighties', 'nineties', 'two-thousands', 'modern'] as const;
const NOSES = ['rounded', 'wedge', 'boxy'] as const;
/** Fender offsets: the deepest tuck and the widest flare the parameter allows (ADR-14), and none. */
const FLARES = [FLARE_EXTREMES[1]?.['car.archFlareMeters'] ?? -0.025, 0, FLARE_EXTREMES[0]?.['car.archFlareMeters'] ?? 0.055] as const;
const ARC_SEGMENTS = 4;
/** Clear height under the shoulder the crease band must keep, and the steepest a side segment may lean from the vertical. */
const MIN_CLEARANCE_METERS = 0.02;
const MAX_LEAN_DEGREES = 45;
const SCAN_STEP_METERS = 0.01;
const EPSILON = 1e-9;

describe('crease band under the shoulder', () => {
  it('keeps 20 mm under the shoulder and every upper segment within 45° of the vertical, along the whole car', () => {
    const ix = lowerIndices(ARC_SEGMENTS);
    const failures: string[] = [];
    let stations = 0;
    for (const bodyStyle of BODY_STYLES) {
      for (const line of CHARACTER_LINES) {
        for (const era of ERAS) {
          for (const nose of NOSES) {
            for (const flare of FLARES) {
              const parameters = normalizeCarParameters({
                ...CAR_DEFAULT_PARAMETERS, 'car.bodyStyle': bodyStyle, 'car.doorCount': BODY_DOORS[bodyStyle], 'car.characterLine': line, 'car.era': era, 'car.noseShape': nose, 'car.archFlareMeters': flare,
              });
              const layout = computeCarLayout(parameters);
              let worst = { clearance: Infinity, lean: 0, z: 0 };
              for (let z = layout.zTail + 0.001; z <= layout.zNose - 0.001; z += SCAN_STEP_METERS) {
                const bed = layout.bed !== null && z < layout.bed.zFront;
                const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: ARC_SEGMENTS, bed, bedTubTop: null });
                const [doorBottom, crease, creaseTop, shoulderStart] = [0, 1, 2, 3].map((k) => points[ix.doorBottom + k] as readonly [number, number]) as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
                const lean = Math.max(...([[doorBottom, crease], [crease, creaseTop], [creaseTop, shoulderStart]] as const).map(([a, b]) => (Math.atan2(Math.abs(b[0] - a[0]), Math.max(b[1] - a[1], EPSILON)) * 180) / Math.PI));
                const clearance = shoulderStart[1] - creaseTop[1];
                stations += 1;
                if (clearance < worst.clearance) worst = { ...worst, clearance, z };
                worst = { ...worst, lean: Math.max(worst.lean, lean) };
              }
              if (worst.clearance < MIN_CLEARANCE_METERS - 1e-6 || worst.lean > MAX_LEAN_DEGREES) {
                failures.push(`${bodyStyle}/${line}/${era}/${nose}/flare ${flare}: folga ${(worst.clearance * 1000).toFixed(1)} mm em z=${worst.z.toFixed(2)}, inclinação ${worst.lean.toFixed(0)}°`);
              }
            }
          }
        }
      }
    }
    assert.deepEqual(failures.slice(0, 10), []);
    assert.ok(stations > 100_000, `the scan covers the whole car (${stations} sections)`);
  });
});

describe('character line depth', () => {
  it('never goes deeper than the greenhouse inset was sized for, for every line, era and body', () => {
    const failures: string[] = [];
    for (const bodyStyle of BODY_STYLES) {
      for (const line of CHARACTER_LINES) {
        for (const era of ERAS) {
          const layout = computeCarLayout(normalizeCarParameters({ ...CAR_DEFAULT_PARAMETERS, 'car.bodyStyle': bodyStyle, 'car.doorCount': BODY_DOORS[bodyStyle], 'car.characterLine': line, 'car.era': era }));
          // greenhouseInset = shoulder radius + shoulder tuck + the deepest crease + a 12 mm belt shelf (layout.ts).
          const budget = layout.greenhouseInset - layout.shoulderRadius - SHOULDER_TUCK_METERS - 0.012;
          if (effectiveCreaseDepth(layout.creaseDepth) > budget + EPSILON) failures.push(`${bodyStyle}/${line}/${era}: vinco ${(effectiveCreaseDepth(layout.creaseDepth) * 1000).toFixed(1)} mm > ${(budget * 1000).toFixed(1)} mm`);
        }
      }
    }
    assert.deepEqual(failures, []);
  });

  it('keeps every preset inside it with each line, and the belt shelf under the cabin intact across the doors', () => {
    const ix = lowerIndices(ARC_SEGMENTS);
    for (const preset of PRESETS) {
      for (const line of CHARACTER_LINES) {
        const base = presetRecipe(preset, 0);
        const asset = generateValid({ ...base, parameters: { ...base.parameters, 'car.characterLine': line } });
        const layout = computeCarLayout(asset.recipe.parameters);
        assert.ok(effectiveCreaseDepth(layout.creaseDepth) <= layout.greenhouseInset - layout.shoulderRadius - SHOULDER_TUCK_METERS - 0.012 + EPSILON, `${preset.id}/${line}`);
        // Across the doors the plan is at full width: there the belt shelf must be intact (no overhang at all).
        for (const door of layout.doors) {
          for (let z = door.zRear + 0.05; z <= door.zFront - 0.05; z += 0.05) {
            const points = lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: ARC_SEGMENTS, bed: false, bedTubTop: null });
            const shelf = (points[ix.greenhouseBase] as readonly [number, number])[0] - (layout.halfWidth - layout.greenhouseInset);
            assert.ok(shelf >= -1e-4, `${preset.id}/${line} ${door.id} z=${z.toFixed(2)}: a cabine passa ${(-shelf * 1000).toFixed(1)} mm da carroceria`);
          }
        }
      }
    }
  });
});

/** How far past the belt shelf the greenhouse base may reach: the 0,1 mm tolerance the brief allows. */
const BASE_TOLERANCE_METERS = 0.0001;

describe('greenhouse base at the tail', () => {
  const ix = lowerIndices(ARC_SEGMENTS);
  const shelfAt = (layout: ReturnType<typeof computeCarLayout>, z: number): number =>
    (lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: ARC_SEGMENTS, bed: false, bedTubTop: null })[ix.greenhouseBase] as readonly [number, number])[0];

  /** Most the painted greenhouse wall (roof loft, rear quarter and door frames) stands outboard of the shelf, over every triangle edge of the cabin. */
  const overhang = (asset: AssetResult): { readonly meters: number; readonly where: string } => {
    const layout = computeCarLayout(asset.recipe.parameters);
    let worst = { meters: -Infinity, where: '' };
    for (const part of asset.parts.filter((candidate) => candidate.partId === 'body.greenhouse' || /^door\.[a-z]+\.[a-z]+\.skin-1$/.test(candidate.partId))) {
      const { positions, indices } = part.mesh;
      const at = (v: number): readonly [number, number, number] => [
        (positions[v * 3] ?? 0) + part.transform.position[0], (positions[v * 3 + 1] ?? 0) + part.transform.position[1], (positions[v * 3 + 2] ?? 0) + part.transform.position[2],
      ];
      for (let t = 0; t < indices.length; t += 3) {
        const corners = [at(indices[t] ?? 0), at(indices[t + 1] ?? 0), at(indices[t + 2] ?? 0)];
        corners.forEach((a, e) => {
          const b = corners[(e + 1) % 3] as readonly [number, number, number];
          for (let k = 0; k <= 6; k += 1) {
            const [x, y, z] = [0, 1, 2].map((axis) => (a[axis] as number) + (((b[axis] as number) - (a[axis] as number)) * k) / 6) as [number, number, number];
            if (z < layout.zCabinRearBase - 1e-6 || z > layout.zCowl + 1e-6 || y < layout.yBelt - 1e-4) continue;
            const meters = Math.abs(x) - shelfAt(layout, z);
            if (meters > worst.meters) worst = { meters, where: `${part.partId} z=${z.toFixed(3)} y=${y.toFixed(3)}` };
          }
        });
      }
    }
    return worst;
  };

  const withLine = (recipe: AssetRecipe, line: string): AssetRecipe => ({ ...recipe, parameters: { ...recipe.parameters, 'car.characterLine': line } });

  it('stays inside the belt shelf from the doors to the very end of the cabin: 19 presets × 4 lines, 5 bodies × 4 lines × vertical and tumbled sides, both teardrops', () => {
    const scenarios: { readonly label: string; readonly recipe: AssetRecipe }[] = [
      ...PRESETS.flatMap((preset) => CHARACTER_LINES.map((line) => ({ label: `${preset.id}/${line}`, recipe: withLine(presetRecipe(preset, 0), line) }))),
      ...BODY_STYLES.flatMap((bodyStyle) => [...CHARACTER_LINES.flatMap((line) => [0, 0.25].map((tumblehome) => ({
        label: `${bodyStyle}/modern/${line}/tumblehome ${tumblehome}`,
        recipe: recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': BODY_DOORS[bodyStyle], 'car.era': 'modern', 'car.characterLine': line, 'car.tumblehomeRatio': tumblehome }),
      }))), ...TAPER_EXTREMES.map((taper) => ({
        label: `${bodyStyle}/sculpted/${JSON.stringify(taper)}`,
        recipe: recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': BODY_DOORS[bodyStyle], 'car.characterLine': 'sculpted', ...taper }),
      }))]),
    ];
    const failures: string[] = [];
    let tucked = 0;
    for (const { label, recipe } of scenarios) {
      const asset = generateValid(recipe);
      const layout = computeCarLayout(asset.recipe.parameters);
      const found = overhang(asset);
      if (found.meters > BASE_TOLERANCE_METERS) failures.push(`${label}: a cabine passa ${(found.meters * 1000).toFixed(2)} mm da carroceria em ${found.where}`);
      // Not vacuous: where the plan's tail corner narrows the shelf the wall really tucks in with it (up to 11 mm on a modern SUV).
      if (layout.halfWidth - layout.greenhouseInset - shelfAt(layout, layout.zCabinRearBase) > 0.005) tucked += 1;
    }
    assert.deepEqual(failures, []);
    assert.ok(tucked >= 20, `the check meets cabins whose base has to tuck in (${tucked})`);
  });

  it('leaves every side glass on the bare glass plane: none of it reaches the part of the base that tucks in', () => {
    const failures: string[] = [];
    for (const preset of PRESETS) {
      for (const line of CHARACTER_LINES) {
        const asset = generateValid(withLine(presetRecipe(preset, 0), line));
        const layout = computeCarLayout(asset.recipe.parameters);
        const tumblehome = Number(asset.recipe.parameters['car.tumblehomeRatio']);
        for (const part of asset.parts.filter((candidate) => /^glazing\.(fixed|door\.[a-z]+\.[a-z]+)\.glass$/.test(candidate.partId))) {
          for (let i = 0; i < part.mesh.positions.length; i += 3) {
            const x = Math.abs((part.mesh.positions[i] ?? 0) + part.transform.position[0]);
            const y = (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1];
            const z = (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2];
            if (Math.abs(x - greenhouseSideX(layout, tumblehome, y)) > 0.004 || y < layout.yBelt - 1e-4) continue;
            if (greenhouseSideX(layout, tumblehome, y) - shelfAt(layout, z) > BASE_TOLERANCE_METERS) failures.push(`${preset.id}/${line}: ${part.partId} z=${z.toFixed(3)}`);
          }
        }
      }
    }
    assert.deepEqual(failures.slice(0, 10), []);
  });
});

describe('shut lines between doors', () => {
  const extent = (part: AssetPart): { min: number; max: number } => {
    let [min, max] = [Infinity, -Infinity];
    for (let i = 2; i < part.mesh.positions.length; i += 3) {
      const z = (part.mesh.positions[i] ?? 0) + part.transform.position[2];
      min = Math.min(min, z);
      max = Math.max(max, z);
    }
    return { min, max };
  };

  it('the B-pillar seam is one shut line wide, like door against body: each door gives way by half', () => {
    let fourDoor = 0;
    for (const preset of PRESETS) {
      const asset = generateValid(presetRecipe(preset, 0));
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const door of layout.doors.filter((candidate) => candidate.side === 1)) {
        const skin = asset.parts.find((part) => part.partId === `${door.id}.skin`);
        assert.ok(skin, `${preset.id} ${door.id}`);
        const { min, max } = extent(skin);
        const sharesRear = door.row === 'front' && layout.sideDoorCount === 4;
        const sharesFront = door.row === 'rear';
        assert.ok(Math.abs(min - (door.zRear + (sharesRear ? SHUT_LINE_GAP_METERS / 2 : SHUT_LINE_GAP_METERS))) < 1e-5, `${preset.id} ${door.id}: borda traseira em ${min.toFixed(4)}`);
        assert.ok(Math.abs(max - (door.zFront - (sharesFront ? SHUT_LINE_GAP_METERS / 2 : SHUT_LINE_GAP_METERS))) < 1e-5, `${preset.id} ${door.id}: borda dianteira em ${max.toFixed(4)}`);
      }
      const [front, rear] = [`door.front.left.skin`, `door.rear.left.skin`].map((id) => asset.parts.find((part) => part.partId === id));
      if (front && rear) {
        fourDoor += 1;
        assert.ok(Math.abs(extent(front).min - extent(rear).max - SHUT_LINE_GAP_METERS) < 1e-5, `${preset.id}: fresta do pilar B ${((extent(front).min - extent(rear).max) * 1000).toFixed(2)} mm`);
      }
    }
    assert.ok(fourDoor >= 4, `the check has four-door presets to look at (${fourDoor})`);
  });
});
