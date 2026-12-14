import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GEARING_SPECS } from '../src/model/physics/engine';
import { rotationalMassFactor } from '../src/model/physics/rotating-mass';

const RATIOS = [0, 1, 3.1, 9, 14.4, 16.9, 25];

describe('rotating mass factor', () => {
  it('never makes the car lighter', () => {
    for (const ratio of RATIOS) assert.ok(rotationalMassFactor(ratio) >= 1, `ratio ${ratio}`);
  });

  it('never drops as the overall ratio grows', () => {
    for (let index = 1; index < RATIOS.length; index += 1) {
      assert.ok(rotationalMassFactor(RATIOS[index] ?? 0) >= rotationalMassFactor(RATIOS[index - 1] ?? 0));
    }
  });

  it('adds 20–80 % in a medium first gear and under 10 % in fifth', { todo: 'TODO(human) em src/model/physics/rotating-mass.ts' }, () => {
    const medium = GEARING_SPECS.medium;
    const first = rotationalMassFactor((medium.gearRatios[0] ?? 0) * medium.finalDriveRatio);
    const fifth = rotationalMassFactor((medium.gearRatios.at(-1) ?? 0) * medium.finalDriveRatio);
    assert.ok(first >= 1.2 && first <= 1.8, `first gear: ${first}`);
    assert.ok(fifth < 1.1, `fifth gear: ${fifth}`);
  });
});
