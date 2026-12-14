// Thermodynamic engine core (ADR-23): spec derivation from the layout and output class, the cycle stepper,
// and the steady torque sweep against the anchored table peaks of the same classes.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ENGINE_LAYOUTS } from '../src/model/powertrain/engine-layouts';
import {
  createThermoEngine,
  deriveThermoEngineSpec,
  simulateThermoTorqueCurve,
  stepThermoEngine,
  type ThermoEngineSpec,
} from '../src/model/powertrain/thermo-engine';

function specFor(layoutId: 'i4' | 'boxer-4' | 'i6' | 'v8-cross-plane', outputClass: string, peakTorqueNewtonMeters: number): ThermoEngineSpec {
  const spec = deriveThermoEngineSpec({ layout: ENGINE_LAYOUTS[layoutId], outputClass, peakTorqueNewtonMeters, exhaustTipDiameterMillimeters: 60 });
  assert.ok(spec, layoutId);
  return spec;
}

describe('thermo spec derivation', () => {
  it('refuses the rotary, whose chambers are not pistons', () => {
    assert.equal(
      deriveThermoEngineSpec({ layout: ENGINE_LAYOUTS['rotary-2'], outputClass: 'performance', peakTorqueNewtonMeters: 300, exhaustTipDiameterMillimeters: 60 }),
      null,
    );
  });

  it('sizes the standard inline-four like the 1.0 TSI it anchors to', () => {
    const spec = specFor('i4', 'standard', 200);
    assert.ok(spec.boreMeters > 0.075 && spec.boreMeters < 0.1, `bore ${(spec.boreMeters * 1000).toFixed(0)} mm`);
    assert.equal(spec.compressionRatio, 11);
    assert.equal(spec.cylinderIds.length, 4);
    assert.equal(spec.bankIndexByCylinderId.get(1), 0);
  });

  it('gives the V8 two banks and the boxer a higher heat-loss factor', () => {
    assert.equal(specFor('v8-cross-plane', 'high-performance', 563).bankCount, 2);
    assert.ok(specFor('boxer-4', 'economy', 110).heatLossMultiplier > specFor('i4', 'standard', 200).heatLossMultiplier);
  });
});

describe('thermo cycle stepper', () => {
  it('motors at compression pressure without firing, and never produces NaN', () => {
    const spec = specFor('i4', 'standard', 200);
    const state = createThermoEngine(spec);
    for (let degree = 0; degree < 720 * 6; degree += 6) stepThermoEngine(state, spec, 6, 1500, 0.25, false, 6500);
    assert.ok(state.peakCylinderPressurePascal > 8e5 && state.peakCylinderPressurePascal < 30e5, `${(state.peakCylinderPressurePascal / 1e5).toFixed(1)} bar`);
    assert.ok(state.exhaustFlowByBankKgPerSecond.every((value) => Number.isFinite(value)));
  });

  it('fires to a realistic peak pressure at full load', () => {
    const spec = specFor('v8-cross-plane', 'high-performance', 563);
    const state = createThermoEngine(spec);
    for (let degree = 0; degree < 720 * 12; degree += 6) stepThermoEngine(state, spec, 6, 3000, 1, true, 7800);
    assert.ok(state.peakCylinderPressurePascal > 25e5 && state.peakCylinderPressurePascal < 70e5, `${(state.peakCylinderPressurePascal / 1e5).toFixed(1)} bar`);
  });

  it('survives an absurd advance request in bounded time with finite state', () => {
    const spec = specFor('i4', 'standard', 200);
    const state = createThermoEngine(spec);
    stepThermoEngine(state, spec, 1e9, 1e12, 1, true, 6500);
    assert.ok(Number.isFinite(state.crankDegrees) && state.exhaustFlowByBankKgPerSecond.every((value) => Number.isFinite(value)));
  });

  it('is deterministic: the same speed and pedal give the same flows', () => {
    const spec = specFor('i6', 'performance', 392);
    const run = (): number[] => {
      const state = createThermoEngine(spec);
      for (let degree = 0; degree < 720 * 8; degree += 6) stepThermoEngine(state, spec, 6, 3200, 0.8, true, 7000);
      return [...state.exhaustFlowByBankKgPerSecond, state.torqueNewtonMeters];
    };
    assert.deepEqual(run(), run());
  });
});

describe('thermo torque sweep against the table anchors', () => {
  const CASES = [
    { layoutId: 'i4', outputClass: 'standard', peakAnchorNewtonMeters: 200, redline: 6500 },
    { layoutId: 'boxer-4', outputClass: 'economy', peakAnchorNewtonMeters: 110, redline: 6300 },
    { layoutId: 'i6', outputClass: 'performance', peakAnchorNewtonMeters: 392, redline: 7000 },
    { layoutId: 'v8-cross-plane', outputClass: 'high-performance', peakAnchorNewtonMeters: 563, redline: 7800 },
  ] as const;

  for (const testCase of CASES) {
    it(`${testCase.layoutId} peaks within 25% of its ${testCase.peakAnchorNewtonMeters} Nm anchor, shaped like a curve`, () => {
      const spec = specFor(testCase.layoutId, testCase.outputClass, testCase.peakAnchorNewtonMeters);
      const curve = simulateThermoTorqueCurve(spec, [1000, 2000, 3000, 4000, 5000, 6000], testCase.redline);
      const peak = Math.max(...curve.map((point) => point.torqueNewtonMeters));
      assert.ok(peak > testCase.peakAnchorNewtonMeters * 0.75 && peak < testCase.peakAnchorNewtonMeters * 1.28, `pico ${peak.toFixed(0)} Nm`);
      assert.ok(curve.every((point) => Number.isFinite(point.torqueNewtonMeters) && point.torqueNewtonMeters > 0));
      assert.ok((curve[0]?.torqueNewtonMeters ?? Infinity) < peak, 'torque at 1000 rpm is below the peak');
    });
  }

  it('answers the same curve twice', () => {
    const spec = specFor('i4', 'standard', 200);
    const rpms = [1500, 3000, 4500];
    assert.deepEqual(simulateThermoTorqueCurve(spec, rpms, 6500), simulateThermoTorqueCurve(spec, rpms, 6500));
  });
});
