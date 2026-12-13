// Glazing frame on an acute door-glass sliver: regression for the rand-35 GEOM_WINDING_MISMATCH.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { errorsOf, generateValid, recipeWith } from './helpers';

/**
 * Minimal recipe (reduced from the randomized `rand-35` seed, `tests/determinism.test.ts`) whose front-door
 * glass is a sliver ending in a ~20° tip at the raked A pillar: the 28 mm body-color frame inset collapses
 * the edge beside the tip and folds the bead ring. The whole recipe is pinned so the case does not depend
 * on any random draw.
 */
const ACUTE_SLIVER_PARAMETERS = {
  'wheels.rimDiameterInches': 16,
  'wheels.tireWidthMm': 195,
  'wheels.tireAspectPercent': 60,
  'glazing.frameStyle': 'body-color',
  'car.era': 'modern',
  'car.heightMeters': 1.48,
  'car.wheelbaseMeters': 2.44,
  'car.frontOverhangRatio': 0.53,
  'car.dashToAxleMeters': 0.3,
  'car.beltLineRatio': 0.66,
  'car.windshieldRakeDegrees': 64,
  'car.rearShape': 'sloped',
} as const;

describe('glazing frame on an acute door-glass sliver', () => {
  it('omits the folded front-door frames instead of emitting inverted faces, and keeps glass and other frames', () => {
    const result = generateValid(recipeWith({ ...ACUTE_SLIVER_PARAMETERS }));
    assert.deepEqual(errorsOf(result), []);
    const partIds = new Set(result.parts.map((part) => part.partId));
    assert.equal(partIds.has('glazing.door.front.right.frame'), false);
    assert.equal(partIds.has('glazing.door.front.left.frame'), false);
    assert.equal(partIds.has('glazing.door.front.right.glass'), true);
    assert.equal(partIds.has('glazing.door.front.left.glass'), true);
    assert.equal(partIds.has('glazing.door.rear.right.frame'), true);
    assert.equal(partIds.has('glazing.fixed.frame'), true);
  });

  it('keeps the front-door frames on the default recipe', () => {
    const result = generateValid(recipeWith({}));
    assert.deepEqual(errorsOf(result), []);
    const partIds = new Set(result.parts.map((part) => part.partId));
    assert.equal(partIds.has('glazing.door.front.right.frame'), true);
    assert.equal(partIds.has('glazing.door.front.left.frame'), true);
  });
});
