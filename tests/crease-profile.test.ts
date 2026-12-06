// Character line and shut lines of the body side (ADR-08 emenda 2): the crease band follows the shoulder down at the
// nose and tail without being squeezed into a near-horizontal ledge, the crease depth stays inside the budget the
// greenhouse was sized for, and the B-pillar seam is as wide as every other shut line.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lowerIndices, lowerSection } from '../src/generators/ground/car/sections';
import type { AssetPart } from '../src/model/assets/contract';
import { CAR_DEFAULT_PARAMETERS, computeCarLayout, effectiveCreaseDepth, normalizeCarParameters, SHOULDER_TUCK_METERS, SHUT_LINE_GAP_METERS } from '../src/model/families/ground/car';
import { BODY_DOORS, BODY_STYLES, FLARE_EXTREMES, generateValid, PRESETS, presetRecipe } from './helpers';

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
