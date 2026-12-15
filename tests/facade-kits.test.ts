// Facade kits (ADR-26 addendum): which kit a building wears and how a wall is cut from its image.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FACADE_KITS, chooseFacadeKit, sliceFacadeWall, type FacadeKit } from '../src/model/play/facade-kits';
import { TRACK_BUILDINGS } from '../src/model/play/track-buildings';

const TOLERANCE = 1e-6;
const SAMPLE_HEIGHTS: readonly number[] = [3, 4, 7.5, 10, 13.7, 25, 61.1, 82.3, 200];

function kitNamed(id: string): FacadeKit {
  const kit = FACADE_KITS.find((candidate) => candidate.id === id);
  if (!kit) throw new Error(`kit ${id} is missing from the catalog`);
  return kit;
}

describe('chooseFacadeKit', () => {
  it('is deterministic for the same building', () => {
    assert.equal(chooseFacadeKit(2317784, 10.8), chooseFacadeKit(2317784, 10.8));
  });

  it('picks a kit whose height range holds the building', () => {
    for (const height of [5, 9, 12, 20, 30, 60, 90]) {
      const kit = chooseFacadeKit(height * 7, height);
      assert.ok(height >= kit.minimumHeightMeters && height <= kit.maximumHeightMeters, `${kit.id} for ${height} m`);
    }
  });

  it('falls back to the nearest range for a building lower or taller than every kit', () => {
    assert.equal(chooseFacadeKit(1, 2).minimumHeightMeters, Math.min(...FACADE_KITS.map((kit) => kit.minimumHeightMeters)));
    assert.equal(chooseFacadeKit(1, 400).maximumHeightMeters, Math.max(...FACADE_KITS.map((kit) => kit.maximumHeightMeters)));
  });

  it('spreads the surveyed buildings over several kits', () => {
    const used = new Set(TRACK_BUILDINGS.map((building) => chooseFacadeKit(building.id, building.heightMeters).id));
    assert.ok(used.size > 6, `only ${used.size} kits used`);
  });
});

describe('sliceFacadeWall', () => {
  it('covers the wall from the ground to the top without gaps or overlaps', () => {
    for (const kit of FACADE_KITS) {
      for (const height of SAMPLE_HEIGHTS) {
        const slices = sliceFacadeWall(kit, height);
        assert.ok(Math.abs((slices[0]?.bottomMeters ?? NaN) - 0) < TOLERANCE, `${kit.id} ${height} m starts above the ground`);
        assert.ok(Math.abs((slices[slices.length - 1]?.topMeters ?? NaN) - height) < TOLERANCE, `${kit.id} ${height} m misses the top`);
        slices.slice(1).forEach((slice, index) => assert.ok(Math.abs(slice.bottomMeters - (slices[index]?.topMeters ?? NaN)) < TOLERANCE, `${kit.id} ${height} m has a seam`));
      }
    }
  });

  it('keeps every slice inside the image and with a positive height', () => {
    for (const kit of FACADE_KITS) {
      for (const slice of sliceFacadeWall(kit, 30)) {
        assert.ok(slice.topMeters > slice.bottomMeters, `${kit.id} has an empty slice`);
        assert.ok(slice.bottomV >= 0 && slice.topV <= 1 && slice.topV > slice.bottomV, `${kit.id} leaves the image`);
      }
    }
  });

  it('repeats the floor more times on a taller wall of a kit that stacks floors', () => {
    const tower = kitNamed('commercial-tower');
    assert.ok(sliceFacadeWall(tower, 80).length > sliceFacadeWall(tower, 30).length);
  });

  it('stretches ground and cornice on a kit without a repeatable floor', () => {
    assert.equal(sliceFacadeWall(kitNamed('shop-clothing'), 6).length, 2);
    assert.equal(sliceFacadeWall(kitNamed('common-old-townhouse'), 20).length, 2);
  });

  it('stacks the noble floors of the historic kit instead of stretching one cropped facade', () => {
    const historic = kitNamed('historic-landmark');
    assert.ok(sliceFacadeWall(historic, 24).length > sliceFacadeWall(historic, 16).length);
    const ground = sliceFacadeWall(historic, 16)[0];
    assert.equal(ground?.bottomV, historic.bands.bottom);
    assert.ok((ground?.bottomV ?? 0) > 0.1, 'the cropped ground-floor arches of the image stay out of the wall');
  });
});
