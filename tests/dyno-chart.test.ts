// Pure helpers of the dynamometer chart and the pt-BR formatters (Fase 5B-Core).
// DOM is not exercised here (repo convention): only scales, ticks, interpolation, probe and styles.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDecimalPtBr, formatIntegerPtBr, formatSignedDeltaPtBr } from '../src/ui/dom';
import {
  computeDynoAxisScales,
  dynoAxisScaleForMaximum,
  dynoPeakPointOfSeries,
  dynoRevolutionTickValues,
  dynoSeriesStyleFor,
  interpolateDynoSeriesAtRevolutions,
  probeDynoChartAt,
  summarizeDynoChartPeaks,
  type DynoChartSeries,
} from '../src/ui/dyno-chart';

const seriesOf = (overrides: Partial<DynoChartSeries> = {}): DynoChartSeries => ({
  id: 'engine-torque',
  label: 'Torque do motor',
  axis: 'torque',
  kind: 'engine-torque',
  points: [
    { revolutionsPerMinute: 1_000, value: 200 },
    { revolutionsPerMinute: 3_000, value: 340 },
    { revolutionsPerMinute: 6_000, value: 250 },
  ],
  ...overrides,
});

describe('formatadores pt-BR (dom.ts)', () => {
  it('formata decimais com milhar por ponto e vírgula decimal', () => {
    assert.equal(formatDecimalPtBr(1426.5, 2), '1.426,50');
    assert.equal(formatDecimalPtBr(0.43, 2), '0,43');
    assert.equal(formatDecimalPtBr(1234567.891, 1), '1.234.567,9');
    assert.equal(formatDecimalPtBr(-12.34, 1), '-12,3');
  });

  it('formata inteiros com milhar e arredonda para o inteiro mais próximo', () => {
    assert.equal(formatIntegerPtBr(1426), '1.426');
    assert.equal(formatIntegerPtBr(7000), '7.000');
    assert.equal(formatIntegerPtBr(1426.4), '1.426');
    assert.equal(formatIntegerPtBr(0), '0');
  });

  it('nunca imprime sinal em valor que arredonda para zero', () => {
    assert.equal(formatDecimalPtBr(-0.001, 2), '0,00');
    assert.equal(formatSignedDeltaPtBr(-0.01, 1), '0,0');
  });

  it('imprime sinal explícito apenas em deltas positivos', () => {
    assert.equal(formatSignedDeltaPtBr(9.26, 1), '+9,3');
    assert.equal(formatSignedDeltaPtBr(-9.26, 1), '-9,3');
    assert.equal(formatSignedDeltaPtBr(212), '+212');
    assert.equal(formatSignedDeltaPtBr(0), '0');
  });

  it('renderiza valor não-finito como o marcador de ausência da interface', () => {
    assert.equal(formatDecimalPtBr(Number.NaN, 2), '—');
    assert.equal(formatIntegerPtBr(Number.POSITIVE_INFINITY), '—');
    assert.equal(formatSignedDeltaPtBr(Number.NaN), '—');
  });
});

describe('dynoAxisScaleForMaximum', () => {
  it('vence em múltiplo de 5 com cinco divisões inteiras (nunca fixa 400/200)', () => {
    assert.deepEqual(dynoAxisScaleForMaximum(340), { maximum: 340, ticks: [0, 68, 136, 204, 272, 340] });
    assert.deepEqual(dynoAxisScaleForMaximum(341), { maximum: 345, ticks: [0, 69, 138, 207, 276, 345] });
    assert.deepEqual(dynoAxisScaleForMaximum(540), { maximum: 540, ticks: [0, 108, 216, 324, 432, 540] });
    assert.deepEqual(dynoAxisScaleForMaximum(153), { maximum: 155, ticks: [0, 31, 62, 93, 124, 155] });
  });

  it('cobre valores já múltiplos de 5 sem folga e mínimos pequenos com passo 1', () => {
    assert.equal(dynoAxisScaleForMaximum(200).maximum, 200);
    assert.deepEqual(dynoAxisScaleForMaximum(3), { maximum: 5, ticks: [0, 1, 2, 3, 4, 5] });
  });

  it('cai para a escala vazia (5 divisões de 1) sem número positivo finito', () => {
    for (const value of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.deepEqual(dynoAxisScaleForMaximum(value), { maximum: 5, ticks: [0, 1, 2, 3, 4, 5] }, String(value));
    }
  });
});

describe('computeDynoAxisScales', () => {
  it('alarga os eixos com o máximo da corrida fantasma, não só da corrida atual', () => {
    const scales = computeDynoAxisScales([
      seriesOf(),
      seriesOf({
        id: 'ghost-torque',
        label: 'Torque do motor',
        isGhost: true,
        points: [{ revolutionsPerMinute: 3_200, value: 337 }],
      }),
      seriesOf({
        id: 'wheel-power',
        label: 'Potência na roda',
        axis: 'power',
        kind: 'wheel-power',
        points: [{ revolutionsPerMinute: 6_200, value: 153 }],
      }),
      seriesOf({
        id: 'ghost-power',
        label: 'Potência do motor',
        axis: 'power',
        kind: 'engine-power',
        isGhost: true,
        points: [{ revolutionsPerMinute: 6_000, value: 161 }],
      }),
    ]);
    assert.equal(scales.torque.maximum, 340);
    assert.equal(scales.power.maximum, 165);
    assert.deepEqual(scales.power.ticks, [0, 33, 66, 99, 132, 165]);
  });

  it('devolve a escala vazia nos dois eixos quando não há série', () => {
    const scales = computeDynoAxisScales([]);
    assert.equal(scales.torque.maximum, 5);
    assert.equal(scales.power.maximum, 5);
  });
});

describe('dynoRevolutionTickValues', () => {
  it('lista os múltiplos de 1.000 dentro do domínio', () => {
    assert.deepEqual([...dynoRevolutionTickValues(850, 7_000)], [1_000, 2_000, 3_000, 4_000, 5_000, 6_000, 7_000]);
    assert.deepEqual([...dynoRevolutionTickValues(1_000, 3_000)], [1_000, 2_000, 3_000]);
    assert.deepEqual([...dynoRevolutionTickValues(1_200, 1_800)], []);
  });

  it('devolve vazio para domínio inválido', () => {
    assert.deepEqual([...dynoRevolutionTickValues(7_000, 1_000)], []);
    assert.deepEqual([...dynoRevolutionTickValues(Number.NaN, 7_000)], []);
  });
});

describe('interpolateDynoSeriesAtRevolutions', () => {
  const points = seriesOf().points;

  it('interpola linearmente entre amostras e devolve o valor exato nos nós', () => {
    assert.equal(interpolateDynoSeriesAtRevolutions(points, 3_000), 340);
    assert.equal(interpolateDynoSeriesAtRevolutions(points, 2_000), 270);
    assert.equal(interpolateDynoSeriesAtRevolutions(points, 4_500), 295);
  });

  it('devolve null fora do intervalo amostrado ou sem pontos', () => {
    assert.equal(interpolateDynoSeriesAtRevolutions(points, 999), null);
    assert.equal(interpolateDynoSeriesAtRevolutions(points, 6_001), null);
    assert.equal(interpolateDynoSeriesAtRevolutions([], 3_000), null);
  });

  it('tolera pontos fora de ordem sem mutar a entrada', () => {
    const shuffled = [points[2] as (typeof points)[number], points[0] as (typeof points)[number], points[1] as (typeof points)[number]];
    const orderBefore = shuffled.map((point) => point.revolutionsPerMinute);
    assert.equal(interpolateDynoSeriesAtRevolutions(shuffled, 2_000), 270);
    assert.deepEqual(
      shuffled.map((point) => point.revolutionsPerMinute),
      orderBefore,
    );
  });
});

describe('probeDynoChartAt e resumo de picos', () => {
  const chartSeries: DynoChartSeries[] = [
    seriesOf(),
    seriesOf({
      id: 'wheel-power',
      label: 'Potência na roda',
      axis: 'power',
      kind: 'wheel-power',
      points: [
        { revolutionsPerMinute: 1_000, value: 21 },
        { revolutionsPerMinute: 3_000, value: 107 },
        { revolutionsPerMinute: 6_000, value: 153 },
      ],
    }),
    seriesOf({
      id: 'ghost-torque',
      label: 'Torque do motor',
      isGhost: true,
      points: [{ revolutionsPerMinute: 2_000, value: 262 }],
    }),
  ];

  it('monta uma leitura por série com unidade do eixo e marca da fantasma', () => {
    const readings = probeDynoChartAt(chartSeries, 2_000);
    assert.deepEqual(
      readings.map((reading) => [reading.seriesId, reading.value, reading.unit, reading.isGhost]),
      [
        ['engine-torque', 270, 'Nm', false],
        ['wheel-power', 64, 'kW', false],
        ['ghost-torque', 262, 'Nm', true],
      ],
    );
  });

  it('marca null onde a série não alcança a sonda', () => {
    const readings = probeDynoChartAt(chartSeries, 500);
    assert.ok(readings.every((reading) => reading.value === null));
  });

  it('resume os picos em pt-BR, distinguindo a corrida anterior', () => {
    const summary = summarizeDynoChartPeaks(chartSeries);
    assert.ok(summary.includes('Torque do motor: máximo de 340 Nm a 3.000 rpm'), summary);
    assert.ok(summary.includes('Potência na roda: máximo de 153 kW a 6.000 rpm'), summary);
    assert.ok(summary.includes('Torque do motor (corrida anterior): máximo de 262 Nm a 2.000 rpm'), summary);
    assert.equal(summarizeDynoChartPeaks([]), 'Nenhuma puxada ainda. Escolha um teste e inicie.');
  });

  it('acha o pico e recusa série vazia', () => {
    assert.deepEqual(dynoPeakPointOfSeries(seriesOf()), { revolutionsPerMinute: 3_000, value: 340 });
    assert.equal(dynoPeakPointOfSeries(seriesOf({ points: [] })), null);
  });
});

describe('dynoSeriesStyleFor', () => {
  it('distingue as três séries atuais pelo traço, nunca só pela cor', () => {
    const dasharrays = (['engine-torque', 'engine-power', 'wheel-power'] as const).map(
      (kind) => dynoSeriesStyleFor(kind, false, false).dasharray,
    );
    assert.equal(dasharrays[0], null);
    assert.ok(dasharrays[1] !== null && dasharrays[2] !== null && dasharrays[1] !== dasharrays[2]);
  });

  it('mantém o padrão de traço por tipo também na fantasma, pintada de cinza nos dois temas, com cor distinta no âmbar', () => {
    for (const isDarkTheme of [false, true]) {
      const expectedStroke = isDarkTheme ? '#94a3b8' : '#64748b';
      const ghostTorque = dynoSeriesStyleFor('engine-torque', true, isDarkTheme);
      const ghostPower = dynoSeriesStyleFor('engine-power', true, isDarkTheme);
      const ghostWheel = dynoSeriesStyleFor('wheel-power', true, isDarkTheme);
      assert.equal(ghostTorque.stroke, expectedStroke);
      assert.equal(ghostPower.stroke, expectedStroke);
      assert.equal(ghostWheel.stroke, expectedStroke);
      assert.equal(ghostTorque.dasharray, null);
      assert.equal(ghostPower.dasharray, '7 4');
      assert.equal(ghostWheel.dasharray, '2 5');
    }
    assert.notEqual(dynoSeriesStyleFor('wheel-power', false, false).stroke, dynoSeriesStyleFor('wheel-power', false, true).stroke);
    assert.equal(dynoSeriesStyleFor('engine-torque', false, false).stroke, 'var(--studio-accent)');
  });
});
