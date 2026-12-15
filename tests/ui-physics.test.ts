// Pure helpers of the physics UI (tech sheet, dynamometer room, Dirigir HUD). They run in plain node: the DOM
// parts are checked in the browser; here only what decides numbers, words and frames.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent, type PhysicsDescription, type PhysicsDynoResult } from '../src/agent/commands';
import { AT_REST_TELEMETRY } from '../src/model/play/drive-dynamics';
import {
  classifyGrip,
  describeDriveHud,
  describeGear,
  describeTorqueSplit,
  formatLapTime,
  gRadarPointOf,
  minimapArrowDegrees,
  minimapOf,
  shiftLightsOf,
  tachometerScaleOf,
} from '../src/ui/drive-hud';
import type { DriveHudState } from '../src/rendering/viewport/viewport';
import { describeDeltaLine, describeRunCards, frameAt, interpolateCurve, lineFrameAt, pullFrameAt } from '../src/ui/dyno-room';
import { buildSheetRows, describeDifference, headlineNumbersOf, tallyProvenance } from '../src/ui/tech-sheet';

const agent = createStudioAgent();
const describePreset = (presetId: string | null, includePerformance = true): PhysicsDescription => {
  const result = agent.registry.dispatch<PhysicsDescription>('physics.describe', presetId === null ? { includePerformance } : { presetId, includePerformance });
  assert.ok(result.ok && result.data, `physics.describe ${presetId ?? 'atual'}`);
  return result.data;
};
const runDyno = (mode: string): PhysicsDynoResult => {
  const result = agent.registry.dispatch<PhysicsDynoResult>('physics.dyno', { mode });
  assert.ok(result.ok && result.data, `physics.dyno ${mode}`);
  return result.data;
};

describe('tech sheet helpers', () => {
  it('states the difference as compared − current with a word and an arrow, never a verdict', () => {
    assert.deepEqual(describeDifference(100, 120, 0, 'kW'), { direction: 'up', arrow: '▲', text: '+20 kW', word: 'maior' });
    assert.deepEqual(describeDifference(120, 100, 0, 'kW'), { direction: 'down', arrow: '▼', text: '-20 kW', word: 'menor' });
    assert.equal(describeDifference(5.04, 5.01, 1, 's')?.direction, 'same', 'rounds before comparing');
    assert.equal(describeDifference(null, 5, 1, 's'), null);
    assert.equal(describeDifference(5, null, 1, 's'), null);
  });

  it('draws the Cd with its uncertainty and flags the vehicles outside the estimator', () => {
    const rows = buildSheetRows(describePreset(null), null);
    const dragRow = rows.find((row) => row.id === 'drag-coefficient');
    assert.match(dragRow?.current.text ?? '', /^\d,\d{2} ± \d,\d{2}$/);

    const formula = buildSheetRows(describePreset('car.formula-1'), null).find((row) => row.id === 'drag-coefficient');
    assert.match(formula?.current.text ?? '', /^CdA \d,\d{2} m² \(provisório\)$/);
    assert.equal(formula?.current.detail, 'Cd — fora do escopo do estimador');
    assert.equal(formula?.current.provenance, 'design-range');
  });

  it('subtracts compared − current row by row and tallies the provenance of the current car', () => {
    const current = describePreset(null);
    const compared = describePreset('car.formula-1');
    const rows = buildSheetRows(current, compared);
    const mass = rows.find((row) => row.id === 'mass');
    assert.equal(mass?.difference?.direction, compared.mass.kilograms > current.mass.kilograms ? 'up' : compared.mass.kilograms < current.mass.kilograms ? 'down' : 'same');
    const tally = tallyProvenance(rows);
    assert.equal(tally.derived + tally.designRange + tally.dossie, rows.length);
  });

  it('keeps the headline honest when the run was not computed', () => {
    const withoutRun = headlineNumbersOf(describePreset(null, false));
    assert.deepEqual(withoutRun.map((number) => number.label), ['Massa', 'Potência', '0–100 km/h', 'Máxima']);
    assert.equal(withoutRun[2]?.text, '—');
    assert.equal(withoutRun[3]?.text, '—');
    assert.notEqual(headlineNumbersOf(describePreset(null, true))[2]?.text, '—');
  });
});

describe('dynamometer room helpers', () => {
  it('interpolates a curve and clamps at both ends', () => {
    const curve = [{ x: 1000, y: 10 }, { x: 2000, y: 30 }];
    assert.equal(interpolateCurve(curve, 500), 10);
    assert.equal(interpolateCurve(curve, 1500), 20);
    assert.equal(interpolateCurve(curve, 9000), 30);
    assert.equal(interpolateCurve([], 1), 0);
  });

  it('sweeps the pull from the first to the last rpm of the curve in the dyno gear', () => {
    const result = runDyno('dyno-pull');
    assert.equal(result.mode, 'dyno-pull');
    if (result.mode !== 'dyno-pull') return;
    const first = result.engineCurve[0];
    const last = result.engineCurve[result.engineCurve.length - 1];
    assert.equal(pullFrameAt(result, 0).revolutionsPerMinute, first?.revolutionsPerMinute);
    assert.equal(pullFrameAt(result, 1).revolutionsPerMinute, last?.revolutionsPerMinute);
    assert.equal(pullFrameAt(result, 0.5).gear, result.dynoGear);
    assert.ok(pullFrameAt(result, 1).speedKilometersPerHour >= pullFrameAt(result, 0).speedKilometersPerHour);
    assert.equal(frameAt(result, 1).elapsedSeconds, null);
  });

  it('replays the straight-line samples without inventing any: the last frame is the last sample', () => {
    const result = runDyno('zero-to-hundred');
    assert.equal(result.mode, 'zero-to-hundred');
    if (result.mode !== 'zero-to-hundred') return;
    const last = result.samples[result.samples.length - 1];
    assert.ok(last);
    const finish = lineFrameAt(result, 1);
    assert.equal(finish.elapsedSeconds, last.timeSeconds);
    assert.equal(finish.speedKilometersPerHour, last.speedKilometersPerHour);
    assert.equal(finish.gear, last.gearIndex + 1);
    assert.equal(lineFrameAt(result, 0).speedKilometersPerHour, result.samples[0]?.speedKilometersPerHour);
    const middle = lineFrameAt(result, 0.5);
    assert.ok(middle.speedKilometersPerHour > 0 && middle.speedKilometersPerHour < last.speedKilometersPerHour);
  });

  it('describes the result cards and the delta against the previous run in words', () => {
    const result = runDyno('dyno-pull');
    if (result.mode !== 'dyno-pull') throw new Error('expected a dyno pull');
    const cards = describeRunCards(result, null);
    assert.deepEqual(cards.map((card) => card.id), ['wheel-power', 'engine-power', 'engine-torque', 'wheel-torque']);
    assert.ok(cards.every((card) => card.delta === null));
    assert.match(cards[0]?.value ?? '', /^\d+ kW \(\d+ cv\)$/);
    assert.match(cards[3]?.detail ?? '', /η/);

    const lighter: PhysicsDynoResult = { ...result, peaks: { ...result.peaks, wheelPower: { ...result.peaks.wheelPower, value: result.peaks.wheelPower.value - 9 } } };
    const delta = describeRunCards(result, lighter)[0]?.delta;
    assert.equal(delta?.direction, 'up');
    assert.ok(delta);
    assert.equal(describeDeltaLine(delta, 'corrida anterior'), '▲ +9 kW (maior) vs corrida anterior');
    const unchanged = describeRunCards(result, result)[0]?.delta;
    assert.ok(unchanged);
    assert.equal(describeDeltaLine(unchanged, 'corrida anterior'), '= igual à corrida anterior');
  });

  it('reports a run that did not reach its mark as a sentence, not a number', () => {
    const result = runDyno('zero-to-hundred');
    if (result.mode !== 'zero-to-hundred') throw new Error('expected a zero-to-hundred run');
    const unreached: PhysicsDynoResult = { ...result, marks: { ...result.marks, zeroToHundredSeconds: null } };
    assert.equal(describeRunCards(unreached, null)[0]?.value, 'não alcançou em 60 s');
  });
});

describe('Dirigir HUD helpers', () => {
  it('names the grip from 70% of the limit, a turn right at the tire peak as near the limit, and a tire past it as sliding', () => {
    assert.equal(classifyGrip({ gripUtilization: 0.69, slipping: false }), 'firme');
    assert.equal(classifyGrip({ gripUtilization: 0.7, slipping: false }), 'perto do limite');
    assert.equal(classifyGrip({ gripUtilization: 1.05, slipping: false }), 'perto do limite');
    assert.equal(classifyGrip({ gripUtilization: 1.11, slipping: false }), 'patinando');
    assert.equal(classifyGrip({ gripUtilization: 0.1, slipping: true }), 'patinando');
    assert.equal(classifyGrip({ gripUtilization: null, slipping: false }), null);
  });

  it('shows the gear as its number, "R" in reverse, 1 for one ratio, and nothing without a gearbox', () => {
    assert.equal(describeGear({ gearIndex: 2, gearCount: 6, reversing: false }), '3');
    assert.equal(describeGear({ gearIndex: 0, gearCount: 6, reversing: true }), 'R');
    assert.equal(describeGear({ gearIndex: 0, gearCount: 1, reversing: false }), '1');
    assert.equal(describeGear({ gearIndex: null, gearCount: null, reversing: false }), null);
  });

  it('ends the tachometer on a whole thousand past the redline, with the red zone inside it', () => {
    const scale = tachometerScaleOf(6500);
    assert.equal(scale.maximumRevolutionsPerMinute, 8000);
    assert.equal(scale.redlineFraction, 6500 / 8000);
    assert.deepEqual(scale.numbers, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(tachometerScaleOf(7000).maximumRevolutionsPerMinute, 8000);
  });

  it('lights the shift lights from 70% of the redline and flashes them all at 97%', () => {
    assert.deepEqual(shiftLightsOf(3000, 6500), { litCount: 0, isShiftNow: false });
    const halfway = shiftLightsOf(0.835 * 6500, 6500);
    assert.ok(halfway.litCount >= 4 && halfway.litCount <= 6 && !halfway.isShiftNow);
    assert.equal(shiftLightsOf(0.969 * 6500, 6500).litCount, 9);
    assert.deepEqual(shiftLightsOf(0.97 * 6500, 6500), { litCount: 10, isShiftNow: true });
  });

  it('names the torque split by the axle that pulls', () => {
    assert.equal(describeTorqueSplit(1), 'Tração dianteira 100/0');
    assert.equal(describeTorqueSplit(0), 'Tração traseira 0/100');
    assert.equal(describeTorqueSplit(0.4), 'Tração integral 40/60');
  });

  it('keeps the G radar dot inside the circle', () => {
    assert.deepEqual(gRadarPointOf(0.75, 0), { x: 0.5, y: 0 });
    const outside = gRadarPointOf(3, 3);
    assert.ok(Math.abs(Math.hypot(outside.x, outside.y) - 1) < 1e-9);
  });

  it('frames the minimap around the walls and turns the arrow with the heading', () => {
    const map = minimapOf([[[0, 0], [10, 0], [10, 20]], [[2, 2], [8, 2], [8, 18]]], 5);
    assert.equal(map.viewBox, '-5.0 -5.0 20.0 30.0');
    assert.equal((map.path.match(/M/g) ?? []).length, 2);
    assert.equal(minimapArrowDegrees(0), 180);
    assert.equal(minimapArrowDegrees(Math.PI / 2), 90);
  });

  it('summarises the panel in pt-BR without colour words', () => {
    const base = { xMeters: 0, zMeters: 0, headingRadians: 0, lateralAccelerationG: null, longitudinalAccelerationG: null, sideslipDegrees: 0, telemetry: null, suspension: null, lapNumber: 1, lastLapSeconds: null, bestLapSeconds: null };
    const summary = describeDriveHud({ ...base, speedKilometersPerHour: 87.4, reversing: false, revolutionsPerMinute: 4200, redlineRevolutionsPerMinute: 6500, gearIndex: 2, gearCount: 6, gripUtilization: 0.75, slipping: false, lapNumber: 3, lastLapSeconds: 84.2, bestLapSeconds: 83.4 });
    assert.equal(summary, 'Painel de direção: velocidade 87 quilômetros por hora; volta 3; melhor volta 1:23,4; marcha 3 de 6; 4.200 rotações por minuto; aderência perto do limite.');
    const reverseSummary = describeDriveHud({ ...base, speedKilometersPerHour: 12, reversing: true, revolutionsPerMinute: 2100, redlineRevolutionsPerMinute: 6500, gearIndex: 0, gearCount: 6, gripUtilization: 0.2, slipping: false });
    assert.equal(reverseSummary, 'Painel de direção: velocidade 12 quilômetros por hora; volta 1; marcha à ré; 2.100 rotações por minuto; aderência firme.');
    assert.equal(
      describeDriveHud({ ...base, speedKilometersPerHour: 0, reversing: false, revolutionsPerMinute: null, redlineRevolutionsPerMinute: null, gearIndex: null, gearCount: null, gripUtilization: null, slipping: false }),
      'Painel de direção: velocidade 0 quilômetros por hora; volta 1.',
    );
    const braking: DriveHudState = {
      ...base,
      speedKilometersPerHour: 60, reversing: false, revolutionsPerMinute: 3000, redlineRevolutionsPerMinute: 6500, gearIndex: 1, gearCount: 5, gripUtilization: 0.9, slipping: false,
      telemetry: { ...AT_REST_TELEMETRY, isAntilockActive: true, isStabilityControlActive: true },
    };
    assert.match(describeDriveHud(braking), /atuando: freios ABS, controle de estabilidade\.$/);
    assert.equal(formatLapTime(9.96), '0:09,9');
    assert.equal(formatLapTime(125), '2:05,0');
    assert.equal(formatLapTime(null), '—');
  });
});
