// Dual-axis dynamometer chart as hand-rolled SVG (no chart library: adding one would need an ADR).
// The pure helpers (scales, ticks, interpolation, probe) are DOM-free and unit-tested in
// tests/dyno-chart.test.ts; the component below only paints what they compute.
// Series are told apart by dash pattern and label, never by color alone (WCAG: never color only).
import { createEl, formatIntegerPtBr } from './dom';

export type DynoSeriesAxisId = 'torque' | 'power';

export type DynoSeriesKindId = 'engine-torque' | 'engine-power' | 'wheel-power';

export interface DynoChartPoint {
  readonly revolutionsPerMinute: number;
  readonly value: number;
}

export interface DynoChartSeries {
  readonly id: string;
  readonly label: string;
  readonly axis: DynoSeriesAxisId;
  readonly kind: DynoSeriesKindId;
  /** Previous run of the session, drawn in grey with the same dash pattern per kind (D10). */
  readonly isGhost?: boolean;
  readonly points: readonly DynoChartPoint[];
}

export interface DynoAxisScale {
  readonly maximum: number;
  readonly ticks: readonly number[];
}

export interface DynoAxisScales {
  readonly torque: DynoAxisScale;
  readonly power: DynoAxisScale;
}

export interface DynoProbeReading {
  readonly seriesId: string;
  readonly label: string;
  readonly axis: DynoSeriesAxisId;
  readonly kind: DynoSeriesKindId;
  readonly isGhost: boolean;
  readonly value: number | null;
  readonly unit: 'Nm' | 'kW';
}

export interface DynoSeriesStyle {
  readonly stroke: string;
  readonly dasharray: string | null;
  readonly strokeWidth: number;
  readonly strokeLinecap: 'round' | 'butt';
}

export const DYNO_CHART_DIVISIONS = 5;
/** Axis tops are beaten in whole multiples of this, ghost series included (brief D10). */
const SCALE_MULTIPLE = 5;
/** Fallback top when a series axis has no positive value: five divisions of 1. */
const EMPTY_SCALE_MAXIMUM = SCALE_MULTIPLE;
const REVOLUTION_TICK_STEP_REVOLUTIONS_PER_MINUTE = 1_000;
const PROBE_STEP_REVOLUTIONS_PER_MINUTE = 100;
const TABLE_STEP_REVOLUTIONS_PER_MINUTE = 500;

const CHART_WIDTH = 640;
const CHART_HEIGHT = 360;
const PLOT_MARGIN_LEFT = 58;
const PLOT_MARGIN_RIGHT = 58;
const PLOT_MARGIN_TOP = 20;
const PLOT_MARGIN_BOTTOM = 38;
const PLOT_WIDTH = CHART_WIDTH - PLOT_MARGIN_LEFT - PLOT_MARGIN_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PLOT_MARGIN_TOP - PLOT_MARGIN_BOTTOM;

/**
 * Scale for one axis: the smallest multiple of 5 that covers `maximumValue`, split into
 * DYNO_CHART_DIVISIONS equal ticks (always integers, since the top is a multiple of 5).
 */
export function dynoAxisScaleForMaximum(maximumValue: number): DynoAxisScale {
  const maximum =
    Number.isFinite(maximumValue) && maximumValue > 0
      ? Math.ceil(maximumValue / SCALE_MULTIPLE) * SCALE_MULTIPLE
      : EMPTY_SCALE_MAXIMUM;
  const ticks = Array.from({ length: DYNO_CHART_DIVISIONS + 1 }, (_, index) => (index * maximum) / DYNO_CHART_DIVISIONS);
  return { maximum, ticks };
}

/** Scales for both axes; the maximum of every series counts, ghost runs included. */
export function computeDynoAxisScales(seriesList: readonly DynoChartSeries[]): DynoAxisScales {
  const maximumByAxis: Record<DynoSeriesAxisId, number> = { torque: 0, power: 0 };
  for (const series of seriesList) {
    for (const point of series.points) {
      if (Number.isFinite(point.value) && point.value > (maximumByAxis[series.axis] ?? 0)) {
        maximumByAxis[series.axis] = point.value;
      }
    }
  }
  return {
    torque: dynoAxisScaleForMaximum(maximumByAxis.torque),
    power: dynoAxisScaleForMaximum(maximumByAxis.power),
  };
}

/** Whole-thousand revolution ticks inside [minimum, maximum]; empty when the range is invalid. */
export function dynoRevolutionTickValues(
  minimumRevolutionsPerMinute: number,
  maximumRevolutionsPerMinute: number,
): readonly number[] {
  if (!Number.isFinite(minimumRevolutionsPerMinute) || !Number.isFinite(maximumRevolutionsPerMinute)) return [];
  if (maximumRevolutionsPerMinute < minimumRevolutionsPerMinute) return [];
  const firstTick =
    Math.ceil(minimumRevolutionsPerMinute / REVOLUTION_TICK_STEP_REVOLUTIONS_PER_MINUTE) *
    REVOLUTION_TICK_STEP_REVOLUTIONS_PER_MINUTE;
  const ticks: number[] = [];
  for (let tick = firstTick; tick <= maximumRevolutionsPerMinute; tick += REVOLUTION_TICK_STEP_REVOLUTIONS_PER_MINUTE) {
    ticks.push(tick);
  }
  return ticks;
}

const sortedFinitePoints = (points: readonly DynoChartPoint[]): DynoChartPoint[] =>
  points
    .filter((point) => Number.isFinite(point.revolutionsPerMinute) && Number.isFinite(point.value))
    .slice()
    .sort((left, right) => left.revolutionsPerMinute - right.revolutionsPerMinute);

/**
 * Linear interpolation of one series at a revolution value.
 * Returns null outside the sampled range or when there is nothing to interpolate.
 */
export function interpolateDynoSeriesAtRevolutions(
  points: readonly DynoChartPoint[],
  revolutionsPerMinute: number,
): number | null {
  const sortedPoints = sortedFinitePoints(points);
  const firstPoint = sortedPoints[0];
  const lastPoint = sortedPoints[sortedPoints.length - 1];
  if (!firstPoint || !lastPoint || !Number.isFinite(revolutionsPerMinute)) return null;
  if (revolutionsPerMinute < firstPoint.revolutionsPerMinute || revolutionsPerMinute > lastPoint.revolutionsPerMinute) {
    return null;
  }
  for (let index = 1; index < sortedPoints.length; index += 1) {
    const rightPoint = sortedPoints[index] as DynoChartPoint;
    const leftPoint = sortedPoints[index - 1] as DynoChartPoint;
    if (revolutionsPerMinute <= rightPoint.revolutionsPerMinute) {
      if (rightPoint.revolutionsPerMinute === leftPoint.revolutionsPerMinute) return rightPoint.value;
      const fraction =
        (revolutionsPerMinute - leftPoint.revolutionsPerMinute) /
        (rightPoint.revolutionsPerMinute - leftPoint.revolutionsPerMinute);
      return leftPoint.value + fraction * (rightPoint.value - leftPoint.value);
    }
  }
  return lastPoint.value;
}

/** One probe reading per series at the given revolutions (value null when outside that series). */
export function probeDynoChartAt(
  seriesList: readonly DynoChartSeries[],
  revolutionsPerMinute: number,
): readonly DynoProbeReading[] {
  return seriesList.map((series) => ({
    seriesId: series.id,
    label: series.label,
    axis: series.axis,
    kind: series.kind,
    isGhost: series.isGhost ?? false,
    value: interpolateDynoSeriesAtRevolutions(series.points, revolutionsPerMinute),
    unit: series.axis === 'torque' ? 'Nm' : 'kW',
  }));
}

/** The highest-value point of a series, or null when it has no finite point. */
export function dynoPeakPointOfSeries(series: DynoChartSeries): DynoChartPoint | null {
  let peakPoint: DynoChartPoint | null = null;
  for (const point of sortedFinitePoints(series.points)) {
    if (!peakPoint || point.value > peakPoint.value) peakPoint = point;
  }
  return peakPoint;
}

const AMBER_STROKE_LIGHT_THEME = '#b45309';
const AMBER_STROKE_DARK_THEME = '#fbbf24';
const GHOST_STROKE_LIGHT_THEME = '#64748b';
const GHOST_STROKE_DARK_THEME = '#94a3b8';

function dashIdentityFor(kind: DynoSeriesKindId): { readonly dasharray: string | null; readonly strokeLinecap: 'round' | 'butt' } {
  switch (kind) {
    case 'engine-torque':
      return { dasharray: null, strokeLinecap: 'butt' };
    case 'engine-power':
      return { dasharray: '7 4', strokeLinecap: 'butt' };
    case 'wheel-power':
      return { dasharray: '2 5', strokeLinecap: 'round' };
  }
}

/** Visual identity of a series: distinct dash pattern per kind preserved on ghosts too, never color alone. */
export function dynoSeriesStyleFor(
  kind: DynoSeriesKindId,
  isGhost: boolean,
  isDarkTheme: boolean,
): DynoSeriesStyle {
  const dash = dashIdentityFor(kind);
  if (isGhost) {
    return {
      stroke: isDarkTheme ? GHOST_STROKE_DARK_THEME : GHOST_STROKE_LIGHT_THEME,
      dasharray: dash.dasharray,
      strokeWidth: 2,
      strokeLinecap: dash.strokeLinecap,
    };
  }
  const amberStroke = isDarkTheme ? AMBER_STROKE_DARK_THEME : AMBER_STROKE_LIGHT_THEME;
  return {
    stroke: kind === 'engine-torque' ? 'var(--studio-accent)' : amberStroke,
    dasharray: dash.dasharray,
    strokeWidth: kind === 'engine-torque' ? 2.5 : 2.25,
    strokeLinecap: dash.strokeLinecap,
  };
}

const unitOfAxis = (axis: DynoSeriesAxisId): 'Nm' | 'kW' => (axis === 'torque' ? 'Nm' : 'kW');

const peakSentenceOfSeries = (series: DynoChartSeries): string | null => {
  const peakPoint = dynoPeakPointOfSeries(series);
  if (!peakPoint) return null;
  const suffix = series.isGhost ? ' (corrida anterior)' : '';
  return `${series.label}${suffix}: máximo de ${formatIntegerPtBr(peakPoint.value)} ${unitOfAxis(series.axis)} a ${formatIntegerPtBr(peakPoint.revolutionsPerMinute)} rpm`;
};

/** Text summary of every peak, used as the chart's accessible name and visible footer. */
export function summarizeDynoChartPeaks(seriesList: readonly DynoChartSeries[]): string {
  const sentences = seriesList
    .map((series) => peakSentenceOfSeries(series))
    .filter((sentence): sentence is string => sentence !== null);
  return sentences.length > 0 ? `${sentences.join('. ')}.` : 'Nenhuma puxada ainda. Escolha um teste e inicie.';
}

const probeReadingTextOf = (readings: readonly DynoProbeReading[], revolutionsPerMinute: number): string => {
  const segments = readings
    .filter((reading): reading is DynoProbeReading & { readonly value: number } => reading.value !== null)
    .map(
      (reading) =>
        `${reading.label}${reading.isGhost ? ' (corrida anterior)' : ''} ${formatIntegerPtBr(reading.value)} ${reading.unit}`,
    );
  return segments.length > 0
    ? `A ${formatIntegerPtBr(revolutionsPerMinute)} rpm: ${segments.join(' · ')}`
    : `A ${formatIntegerPtBr(revolutionsPerMinute)} rpm: sem dados neste ponto.`;
};

export interface DynoChartInput {
  readonly series: readonly DynoChartSeries[];
  /** Right of the redline the chart shades the limiter zone; null/absent draws no shading. */
  readonly redlineRevolutionsPerMinute?: number | null;
  readonly minimumRevolutionsPerMinute?: number;
  readonly maximumRevolutionsPerMinute?: number;
  readonly isDarkTheme?: boolean;
}

export interface DynoChartHandle {
  readonly element: HTMLElement;
  setSeries(seriesList: readonly DynoChartSeries[]): void;
  setProbeRevolutionsPerMinute(revolutionsPerMinute: number): void;
  getProbeRevolutionsPerMinute(): number;
  dispose(): void;
}

function createSvgElement<TagName extends string>(tagName: TagName): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', tagName);
}

function setSvgAttributes(element: SVGElement, attributes: Readonly<Record<string, string>>): SVGElement {
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

let chartSequenceNumber = 0;

/** Builds the chart: dual-axis SVG with keyboard/pointer probe, peak summary and expandable data table. */
export function createDynoChart(input: DynoChartInput): DynoChartHandle {
  chartSequenceNumber += 1;
  const probeTextId = `dyno-chart-probe-${chartSequenceNumber}`;
  const tableContainerId = `dyno-chart-table-${chartSequenceNumber}`;
  const isDarkTheme = input.isDarkTheme ?? document.documentElement.classList.contains('dark');

  let seriesList = input.series;
  let probeRevolutionsPerMinute = 0;
  let probeLineElement: SVGElement | null = null;
  let probeDotElements: SVGElement[] = [];

  const element = createEl('div', 'min-w-0');

  const legendElement = createEl('div', 'mb-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300');
  element.appendChild(legendElement);

  const svg = createSvgElement('svg');
  svg.setAttribute('viewBox', `0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`);
  svg.setAttribute('class', 'block h-auto w-full touch-none select-none');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-describedby', probeTextId);
  element.appendChild(svg);

  const probeTextElement = createEl(
    'p',
    'mt-2 min-h-5 font-mono text-xs text-slate-700 dark:text-slate-200',
    '',
  );
  probeTextElement.id = probeTextId;
  probeTextElement.setAttribute('aria-live', 'polite');
  element.appendChild(probeTextElement);

  const summaryElement = createEl('p', 'mt-1 text-xs text-slate-500 dark:text-slate-400', '');
  element.appendChild(summaryElement);

  const tableToggleButton = createEl(
    'button',
    'mt-2 cursor-pointer text-xs font-semibold text-[#0f6858] hover:underline dark:text-teal-300',
    'Ver dados em tabela (a cada 500 rpm)',
  );
  tableToggleButton.type = 'button';
  tableToggleButton.setAttribute('aria-expanded', 'false');
  tableToggleButton.setAttribute('aria-controls', tableContainerId);
  element.appendChild(tableToggleButton);

  const tableContainerElement = createEl(
    'div',
    'studio-scroll mt-2 hidden max-h-56 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700',
  );
  tableContainerElement.id = tableContainerId;
  element.appendChild(tableContainerElement);

  const domainOf = (currentSeriesList: readonly DynoChartSeries[]): { minimum: number; maximum: number } => {
    let minimum = Number.POSITIVE_INFINITY;
    let maximum = Number.NEGATIVE_INFINITY;
    for (const series of currentSeriesList) {
      for (const point of series.points) {
        if (Number.isFinite(point.revolutionsPerMinute)) {
          minimum = Math.min(minimum, point.revolutionsPerMinute);
          maximum = Math.max(maximum, point.revolutionsPerMinute);
        }
      }
    }
    const explicitMinimum = input.minimumRevolutionsPerMinute !== undefined && Number.isFinite(input.minimumRevolutionsPerMinute) ? input.minimumRevolutionsPerMinute : undefined;
    const explicitMaximum = input.maximumRevolutionsPerMinute !== undefined && Number.isFinite(input.maximumRevolutionsPerMinute) ? input.maximumRevolutionsPerMinute : undefined;
    const resolvedMinimum = explicitMinimum ?? (Number.isFinite(minimum) ? minimum : 0);
    const resolvedMaximum = explicitMaximum ?? (Number.isFinite(maximum) ? maximum : resolvedMinimum + 1_000);
    return resolvedMaximum > resolvedMinimum
      ? { minimum: resolvedMinimum, maximum: resolvedMaximum }
      : { minimum: resolvedMinimum, maximum: resolvedMinimum + 1_000 };
  };

  let domain = domainOf(seriesList);

  const snapProbeRevolutions = (revolutionsPerMinute: number): number => {
    const snapped =
      Math.round(revolutionsPerMinute / PROBE_STEP_REVOLUTIONS_PER_MINUTE) * PROBE_STEP_REVOLUTIONS_PER_MINUTE;
    return Math.min(domain.maximum, Math.max(domain.minimum, snapped));
  };

  const initialProbeRevolutionsOf = (currentSeriesList: readonly DynoChartSeries[]): number => {
    const firstCurrentSeries = currentSeriesList.find((series) => !(series.isGhost ?? false));
    const peakPoint = firstCurrentSeries ? dynoPeakPointOfSeries(firstCurrentSeries) : null;
    return snapProbeRevolutions(peakPoint ? peakPoint.revolutionsPerMinute : domain.minimum);
  };

  const renderProbe = (): void => {
    const readings = probeDynoChartAt(seriesList, probeRevolutionsPerMinute);
    probeTextElement.textContent = probeReadingTextOf(readings, probeRevolutionsPerMinute);
    if (probeLineElement) {
      const probeX = PLOT_MARGIN_LEFT + ((probeRevolutionsPerMinute - domain.minimum) / (domain.maximum - domain.minimum)) * PLOT_WIDTH;
      probeLineElement.setAttribute('x1', String(probeX));
      probeLineElement.setAttribute('x2', String(probeX));
    }
    probeDotElements.forEach((dotElement, index) => {
      const reading = readings[index];
      if (!reading || reading.value === null) {
        dotElement.setAttribute('opacity', '0');
        return;
      }
      const scaleMaximum = reading.axis === 'torque' ? scales.torque.maximum : scales.power.maximum;
      const probeX = PLOT_MARGIN_LEFT + ((probeRevolutionsPerMinute - domain.minimum) / (domain.maximum - domain.minimum)) * PLOT_WIDTH;
      const probeY = PLOT_MARGIN_TOP + PLOT_HEIGHT - (reading.value / scaleMaximum) * PLOT_HEIGHT;
      dotElement.setAttribute('cx', String(probeX));
      dotElement.setAttribute('cy', String(probeY));
      dotElement.setAttribute('opacity', '1');
    });
  };

  const buildTableOf = (currentSeriesList: readonly DynoChartSeries[]): void => {
    tableContainerElement.replaceChildren();
    if (currentSeriesList.length === 0) return;
    const table = createEl('table', 'w-full text-left text-xs text-slate-700 dark:text-slate-200');
    const headerRow = createEl('tr', 'border-b border-slate-200 dark:border-slate-700');
    headerRow.appendChild(
      createEl('th', 'px-2 py-1.5 font-semibold', 'Rpm'),
    );
    for (const series of currentSeriesList) {
      const headerCell = createEl('th', 'px-2 py-1.5 font-semibold', `${series.label} (${unitOfAxis(series.axis)})`);
      headerCell.setAttribute('scope', 'col');
      headerRow.appendChild(headerCell);
    }
    const headerElement = createEl('thead');
    headerElement.appendChild(headerRow);
    table.appendChild(headerElement);

    const bodyElement = createEl('tbody');
    const firstRowRevolutions =
      Math.ceil(domain.minimum / TABLE_STEP_REVOLUTIONS_PER_MINUTE) * TABLE_STEP_REVOLUTIONS_PER_MINUTE;
    for (let rowRevolutions = firstRowRevolutions; rowRevolutions <= domain.maximum; rowRevolutions += TABLE_STEP_REVOLUTIONS_PER_MINUTE) {
      const readings = probeDynoChartAt(currentSeriesList, rowRevolutions);
      const rowElement = createEl('tr', 'border-b border-slate-100 dark:border-slate-800');
      rowElement.appendChild(createEl('td', 'px-2 py-1 font-mono', formatIntegerPtBr(rowRevolutions)));
      for (const reading of readings) {
        rowElement.appendChild(
          createEl('td', 'px-2 py-1 font-mono', reading.value === null ? '—' : formatIntegerPtBr(reading.value)),
        );
      }
      bodyElement.appendChild(rowElement);
    }
    table.appendChild(bodyElement);
    tableContainerElement.appendChild(table);
  };

  let scales = computeDynoAxisScales(seriesList);

  const buildLegendOf = (currentSeriesList: readonly DynoChartSeries[]): void => {
    legendElement.replaceChildren();
    for (const series of currentSeriesList) {
      const style = dynoSeriesStyleFor(series.kind, series.isGhost ?? false, isDarkTheme);
      const itemElement = createEl('span', 'flex items-center gap-1.5');
      const sampleSvg = createSvgElement('svg');
      sampleSvg.setAttribute('width', '22');
      sampleSvg.setAttribute('height', '6');
      sampleSvg.setAttribute('aria-hidden', 'true');
      const sampleLine = createSvgElement('line');
      setSvgAttributes(sampleLine, {
        x1: '1',
        y1: '3',
        x2: '21',
        y2: '3',
        'stroke-width': String(style.strokeWidth),
        'stroke-linecap': style.strokeLinecap,
      });
      sampleLine.setAttribute('style', `stroke:${style.stroke}`);
      if (style.dasharray) sampleLine.setAttribute('stroke-dasharray', style.dasharray);
      sampleSvg.appendChild(sampleLine);
      itemElement.appendChild(sampleSvg);
      itemElement.appendChild(
        createEl('span', '', `${series.label}${series.isGhost ? ' (corrida anterior)' : ''}`),
      );
      legendElement.appendChild(itemElement);
    }
  };

  const buildSvgContent = (): void => {
    svg.replaceChildren();
    probeDotElements = [];
    const hasPoints = seriesList.some((series) => series.points.length > 0);
    const scaleX = (revolutionsPerMinute: number): number =>
      PLOT_MARGIN_LEFT + ((revolutionsPerMinute - domain.minimum) / (domain.maximum - domain.minimum)) * PLOT_WIDTH;
    const scaleYOf = (axis: DynoSeriesAxisId) => (value: number): number => {
      const axisMaximum = axis === 'torque' ? scales.torque.maximum : scales.power.maximum;
      return PLOT_MARGIN_TOP + PLOT_HEIGHT - (value / axisMaximum) * PLOT_HEIGHT;
    };

    const titleElement = createSvgElement('title');
    titleElement.textContent = summarizeDynoChartPeaks(seriesList);
    svg.appendChild(titleElement);
    svg.setAttribute('aria-label', summarizeDynoChartPeaks(seriesList));

    // Horizontal gridlines shared by both axes (five divisions, aligned by fraction).
    for (let divisionIndex = 0; divisionIndex <= DYNO_CHART_DIVISIONS; divisionIndex += 1) {
      const gridY = PLOT_MARGIN_TOP + PLOT_HEIGHT - (divisionIndex / DYNO_CHART_DIVISIONS) * PLOT_HEIGHT;
      const gridLine = createSvgElement('line');
      setSvgAttributes(gridLine, {
        x1: String(PLOT_MARGIN_LEFT),
        x2: String(PLOT_MARGIN_LEFT + PLOT_WIDTH),
        y1: String(gridY),
        y2: String(gridY),
        class: 'text-slate-200 dark:text-slate-700',
        'stroke-width': divisionIndex === 0 ? '1.25' : '1',
      });
      gridLine.setAttribute('stroke', 'currentColor');
      svg.appendChild(gridLine);

      if (hasPoints) {
        const torqueTickValue = scales.torque.ticks[divisionIndex] ?? 0;
        const leftLabel = createSvgElement('text');
        setSvgAttributes(leftLabel, {
          x: String(PLOT_MARGIN_LEFT - 6),
          y: String(gridY + 4),
          'text-anchor': 'end',
          'font-size': '11',
          class: 'fill-slate-500 font-mono dark:fill-slate-400',
        });
        leftLabel.textContent = formatIntegerPtBr(torqueTickValue);
        svg.appendChild(leftLabel);

        const powerTickValue = scales.power.ticks[divisionIndex] ?? 0;
        const rightLabel = createSvgElement('text');
        setSvgAttributes(rightLabel, {
          x: String(PLOT_MARGIN_LEFT + PLOT_WIDTH + 6),
          y: String(gridY + 4),
          'text-anchor': 'start',
          'font-size': '11',
          class: 'fill-slate-500 font-mono dark:fill-slate-400',
        });
        rightLabel.textContent = formatIntegerPtBr(powerTickValue);
        svg.appendChild(rightLabel);
      }
    }

    if (hasPoints) {
      for (const tickRevolutions of dynoRevolutionTickValues(domain.minimum, domain.maximum)) {
        const tickX = scaleX(tickRevolutions);
        const tickLabel = createSvgElement('text');
        setSvgAttributes(tickLabel, {
          x: String(tickX),
          y: String(PLOT_MARGIN_TOP + PLOT_HEIGHT + 16),
          'text-anchor': 'middle',
          'font-size': '11',
          class: 'fill-slate-500 font-mono dark:fill-slate-400',
        });
        tickLabel.textContent = formatIntegerPtBr(tickRevolutions);
        svg.appendChild(tickLabel);
      }
      const rpmAxisLabel = createSvgElement('text');
      setSvgAttributes(rpmAxisLabel, {
        x: String(PLOT_MARGIN_LEFT + PLOT_WIDTH),
        y: String(PLOT_MARGIN_TOP + PLOT_HEIGHT + 32),
        'text-anchor': 'end',
        'font-size': '11',
        class: 'fill-slate-500 dark:fill-slate-400',
      });
      rpmAxisLabel.textContent = 'rpm';
      svg.appendChild(rpmAxisLabel);
    }

    const redlineRevolutions = input.redlineRevolutionsPerMinute ?? null;
    if (hasPoints && redlineRevolutions !== null && redlineRevolutions > domain.minimum && redlineRevolutions < domain.maximum) {
      const redlineX = scaleX(redlineRevolutions);
      const shadeRectangle = createSvgElement('rect');
      setSvgAttributes(shadeRectangle, {
        x: String(redlineX),
        y: String(PLOT_MARGIN_TOP),
        width: String(PLOT_MARGIN_LEFT + PLOT_WIDTH - redlineX),
        height: String(PLOT_HEIGHT),
        fill: isDarkTheme ? '#fbbf24' : '#b45309',
        opacity: '0.08',
        'aria-hidden': 'true',
      });
      svg.appendChild(shadeRectangle);
      const redlineLabel = createSvgElement('text');
      setSvgAttributes(redlineLabel, {
        x: String(Math.min(redlineX + 4, PLOT_MARGIN_LEFT + PLOT_WIDTH - 24)),
        y: String(PLOT_MARGIN_TOP + 12),
        'font-size': '11',
        class: 'fill-slate-500 dark:fill-slate-400',
      });
      redlineLabel.textContent = 'corte';
      svg.appendChild(redlineLabel);
    }

    // Ghost series first, so the current run paints over them.
    const orderedSeriesList = [
      ...seriesList.filter((series) => series.isGhost ?? false),
      ...seriesList.filter((series) => !(series.isGhost ?? false)),
    ];
    for (const series of orderedSeriesList) {
      const sortedPoints = sortedFinitePoints(series.points);
      if (sortedPoints.length === 0) continue;
      const style = dynoSeriesStyleFor(series.kind, series.isGhost ?? false, isDarkTheme);
      const scaleY = scaleYOf(series.axis);
      const pathData = sortedPoints
        .map((point, index) => `${index === 0 ? 'M' : 'L'}${scaleX(point.revolutionsPerMinute).toFixed(1)},${scaleY(point.value).toFixed(1)}`)
        .join(' ');
      const seriesPath = createSvgElement('path');
      setSvgAttributes(seriesPath, {
        d: pathData,
        fill: 'none',
        'stroke-width': String(style.strokeWidth),
        'stroke-linecap': style.strokeLinecap,
        'stroke-linejoin': 'round',
      });
      seriesPath.setAttribute('style', `stroke:${style.stroke}`);
      if (style.dasharray) seriesPath.setAttribute('stroke-dasharray', style.dasharray);
      svg.appendChild(seriesPath);
    }

    // Peak markers for the current run, each labelled with value and revolutions.
    if (hasPoints) {
      for (const series of seriesList) {
        if (series.isGhost ?? false) continue;
        const peakPoint = dynoPeakPointOfSeries(series);
        if (!peakPoint) continue;
        const style = dynoSeriesStyleFor(series.kind, false, isDarkTheme);
        const peakX = scaleX(peakPoint.revolutionsPerMinute);
        const peakY = scaleYOf(series.axis)(peakPoint.value);
        const peakCircle = createSvgElement('circle');
        setSvgAttributes(peakCircle, { cx: String(peakX), cy: String(peakY), r: '3.5', 'stroke-width': '1.5' });
        peakCircle.setAttribute('style', `fill:${style.stroke};stroke:#ffffff`);
        svg.appendChild(peakCircle);

        const peakLabel = createSvgElement('text');
        const labelX = Math.min(Math.max(peakX, PLOT_MARGIN_LEFT + 44), PLOT_MARGIN_LEFT + PLOT_WIDTH - 44);
        setSvgAttributes(peakLabel, {
          x: String(labelX),
          y: String(Math.max(peakY - 8, PLOT_MARGIN_TOP + 10)),
          'text-anchor': 'middle',
          'font-size': '11',
          'font-weight': '600',
          class: 'fill-slate-600 font-mono dark:fill-slate-300',
        });
        peakLabel.textContent = `${formatIntegerPtBr(peakPoint.value)} ${unitOfAxis(series.axis)} · ${formatIntegerPtBr(peakPoint.revolutionsPerMinute)} rpm`;
        svg.appendChild(peakLabel);
      }
    }

    // Probe line and one dot per series, repositioned by renderProbe.
    probeLineElement = createSvgElement('line');
    setSvgAttributes(probeLineElement, {
      x1: '0',
      x2: '0',
      y1: String(PLOT_MARGIN_TOP),
      y2: String(PLOT_MARGIN_TOP + PLOT_HEIGHT),
      'stroke-width': '1',
      class: 'text-slate-400 dark:text-slate-500',
      'aria-hidden': 'true',
    });
    probeLineElement.setAttribute('stroke', 'currentColor');
    probeLineElement.setAttribute('stroke-dasharray', '3 3');
    svg.appendChild(probeLineElement);
    if (hasPoints) {
      for (const series of seriesList) {
        const style = dynoSeriesStyleFor(series.kind, series.isGhost ?? false, isDarkTheme);
        const probeDot = createSvgElement('circle');
        setSvgAttributes(probeDot, { r: '4', 'stroke-width': '1.5', 'aria-hidden': 'true' });
        probeDot.setAttribute('style', `fill:${style.stroke};stroke:#ffffff`);
        svg.appendChild(probeDot);
        probeDotElements.push(probeDot);
      }
    }

    if (!hasPoints) {
      const emptyText = createSvgElement('text');
      setSvgAttributes(emptyText, {
        x: String(CHART_WIDTH / 2),
        y: String(CHART_HEIGHT / 2),
        'text-anchor': 'middle',
        'font-size': '14',
        class: 'fill-slate-500 dark:fill-slate-400',
      });
      emptyText.textContent = 'Nenhuma puxada ainda. Escolha um teste e inicie.';
      svg.appendChild(emptyText);
    }

    summaryElement.textContent = summarizeDynoChartPeaks(seriesList);
    tableToggleButton.classList.toggle('hidden', !hasPoints);
    buildLegendOf(seriesList);
    buildTableOf(seriesList);
    renderProbe();
  };

  const onSvgKeyDown = (event: KeyboardEvent): void => {
    let nextProbeRevolutions: number | null = null;
    if (event.key === 'ArrowLeft') {
      nextProbeRevolutions = probeRevolutionsPerMinute - PROBE_STEP_REVOLUTIONS_PER_MINUTE;
    } else if (event.key === 'ArrowRight') {
      nextProbeRevolutions = probeRevolutionsPerMinute + PROBE_STEP_REVOLUTIONS_PER_MINUTE;
    } else if (event.key === 'Home') {
      nextProbeRevolutions = domain.minimum;
    } else if (event.key === 'End') {
      nextProbeRevolutions = domain.maximum;
    }
    if (nextProbeRevolutions === null) return;
    event.preventDefault();
    probeRevolutionsPerMinute = snapProbeRevolutions(nextProbeRevolutions);
    renderProbe();
  };

  const onSvgPointerMove = (event: PointerEvent): void => {
    const chartRectangle = svg.getBoundingClientRect();
    if (chartRectangle.width <= 0) return;
    const pointerXInViewBox = ((event.clientX - chartRectangle.left) / chartRectangle.width) * CHART_WIDTH;
    const pointedRevolutions =
      domain.minimum + ((pointerXInViewBox - PLOT_MARGIN_LEFT) / PLOT_WIDTH) * (domain.maximum - domain.minimum);
    probeRevolutionsPerMinute = snapProbeRevolutions(pointedRevolutions);
    renderProbe();
  };

  const onTableToggleClick = (): void => {
    const isExpanded = tableToggleButton.getAttribute('aria-expanded') === 'true';
    tableToggleButton.setAttribute('aria-expanded', String(!isExpanded));
    tableContainerElement.classList.toggle('hidden', isExpanded);
    tableToggleButton.textContent = isExpanded
      ? 'Ver dados em tabela (a cada 500 rpm)'
      : 'Ocultar dados em tabela';
  };

  svg.addEventListener('keydown', onSvgKeyDown);
  svg.addEventListener('pointermove', onSvgPointerMove);
  tableToggleButton.addEventListener('click', onTableToggleClick);

  probeRevolutionsPerMinute = initialProbeRevolutionsOf(seriesList);
  buildSvgContent();

  return {
    element,
    setSeries(nextSeriesList: readonly DynoChartSeries[]): void {
      seriesList = nextSeriesList;
      domain = domainOf(seriesList);
      scales = computeDynoAxisScales(seriesList);
      probeRevolutionsPerMinute = snapProbeRevolutions(probeRevolutionsPerMinute);
      buildSvgContent();
    },
    setProbeRevolutionsPerMinute(revolutionsPerMinute: number): void {
      probeRevolutionsPerMinute = snapProbeRevolutions(revolutionsPerMinute);
      renderProbe();
    },
    getProbeRevolutionsPerMinute(): number {
      return probeRevolutionsPerMinute;
    },
    dispose(): void {
      svg.removeEventListener('keydown', onSvgKeyDown);
      svg.removeEventListener('pointermove', onSvgPointerMove);
      tableToggleButton.removeEventListener('click', onTableToggleClick);
      element.remove();
    },
  };
}
