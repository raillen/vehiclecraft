// Sala do dinamômetro: full-screen mode that plays back what `physics.dyno` returns (≈8 s, never recomputing
// physics in the UI), draws the chart and result cards, and keeps the last run of each test as a ghost.
// The pure helpers (frame interpolation, series, result cards) have no DOM and are unit-tested.
import { Gauge, X } from 'lucide';
import type { DynoPlaybackFrame } from '../rendering/viewport/viewport';
import type { PhysicsDescription, PhysicsDynoMode, PhysicsDynoResult, StudioAgent } from '../agent/commands';
import { DRIVE_MODE_ENABLED } from '../model/settings';
import { createEl, createIcon, formatDecimalPtBr, formatIntegerPtBr } from './dom';
import { createDynoChart, type DynoChartHandle, type DynoChartSeries } from './dyno-chart';
import { createEngineSoundControls } from './engine-sound-controls';
import { createProvenanceChip, describeDifference, type DifferenceView } from './tech-sheet';

export const PLAYBACK_SECONDS = 8;
const DEFAULT_DRIVEN_TIRE_RADIUS_METERS = 0.32;
const MAXIMUM_RADIANS_PER_FRAME = 2.4;
const KILOMETERS_PER_HOUR_PER_METER_PER_SECOND = 3.6;
const METRIC_HORSEPOWER_PER_KILOWATT = 1.35962;
const RPM_BAR_HEADROOM = 1.08;
const NOT_REACHED_TEXT = 'não alcançou em 60 s';

type PullResult = Extract<PhysicsDynoResult, { readonly mode: 'dyno-pull' }>;
type LineResult = Extract<PhysicsDynoResult, { readonly mode: 'zero-to-hundred' | 'quarter-mile' }>;

interface TestDefinition {
  readonly mode: PhysicsDynoMode;
  readonly title: string;
  readonly description: string;
  readonly noun: string;
}

const TESTS: readonly TestDefinition[] = [
  { mode: 'dyno-pull', title: 'Puxada no dinamômetro', description: 'Torque e potência na roda, da marcha lenta ao corte, na marcha de dinamômetro.', noun: 'puxada' },
  { mode: 'zero-to-hundred', title: 'Arrancada 0–100 km/h', description: 'Saída parada até 100 km/h, com troca de marchas no corte.', noun: 'arrancada' },
  { mode: 'quarter-mile', title: 'Arremesso de 400 m', description: 'Saída parada até 402,336 m, com a velocidade ao cruzar.', noun: 'corrida' },
];

// ---- pure: playback frames ----------------------------------------------------------------------------------

export interface PlaybackFrame {
  readonly revolutionsPerMinute: number;
  readonly speedKilometersPerHour: number;
  /** 1-based gear number. */
  readonly gear: number;
  /** Simulated time and distance of the straight-line runs; null on the dyno pull. */
  readonly elapsedSeconds: number | null;
  readonly distanceMeters: number | null;
}

const clampFraction = (fraction: number): number => Math.min(1, Math.max(0, fraction));
const lerp = (from: number, to: number, fraction: number): number => from + (to - from) * fraction;

/** Linear lookup on a curve sorted by its x; the ends clamp. */
export function interpolateCurve(curve: readonly { readonly x: number; readonly y: number }[], x: number): number {
  const first = curve[0];
  const last = curve[curve.length - 1];
  if (!first || !last) return 0;
  if (x <= first.x) return first.y;
  if (x >= last.x) return last.y;
  const upperIndex = curve.findIndex((point) => point.x >= x);
  const upper = curve[upperIndex];
  const lower = curve[upperIndex - 1];
  if (!upper || !lower) return last.y;
  return lerp(lower.y, upper.y, (x - lower.x) / (upper.x - lower.x));
}

/** The pull sweeps from the first to the last rpm of the curve; roller speed comes from the wheel curve. */
export function pullFrameAt(result: PullResult, progress: number): PlaybackFrame {
  const first = result.engineCurve[0];
  const last = result.engineCurve[result.engineCurve.length - 1];
  const revolutionsPerMinute = first && last ? lerp(first.revolutionsPerMinute, last.revolutionsPerMinute, clampFraction(progress)) : 0;
  const speedKilometersPerHour = interpolateCurve(
    result.wheelCurve.map((point) => ({ x: point.revolutionsPerMinute, y: point.speedKilometersPerHour })),
    revolutionsPerMinute,
  );
  return { revolutionsPerMinute, speedKilometersPerHour, gear: result.dynoGear, elapsedSeconds: null, distanceMeters: null };
}

/** The run is time-warped onto the playback: `progress` 1 is the last sample (the mark). Gear steps are not blended. */
export function lineFrameAt(result: LineResult, progress: number): PlaybackFrame {
  const samples = result.samples;
  const last = samples[samples.length - 1];
  if (!last) return { revolutionsPerMinute: 0, speedKilometersPerHour: 0, gear: 1, elapsedSeconds: 0, distanceMeters: 0 };
  const elapsedSeconds = last.timeSeconds * clampFraction(progress);
  const upperIndex = Math.max(1, samples.findIndex((sample) => sample.timeSeconds >= elapsedSeconds));
  const upper = samples[upperIndex] ?? last;
  const lower = samples[upperIndex - 1] ?? upper;
  const span = upper.timeSeconds - lower.timeSeconds;
  const fraction = span > 0 ? clampFraction((elapsedSeconds - lower.timeSeconds) / span) : 1;
  return {
    revolutionsPerMinute: lerp(lower.revolutionsPerMinute, upper.revolutionsPerMinute, fraction),
    speedKilometersPerHour: lerp(lower.speedKilometersPerHour, upper.speedKilometersPerHour, fraction),
    gear: (fraction < 1 ? lower : upper).gearIndex + 1,
    elapsedSeconds,
    distanceMeters: lerp(lower.distanceMeters, upper.distanceMeters, fraction),
  };
}

export function frameAt(result: PhysicsDynoResult, progress: number): PlaybackFrame {
  return result.mode === 'dyno-pull' ? pullFrameAt(result, progress) : lineFrameAt(result, progress);
}

// ---- pure: chart series and result cards ---------------------------------------------------------------------

export function buildPullSeries(result: PullResult, isGhost: boolean): readonly DynoChartSeries[] {
  // The chart appends "(corrida anterior)" to ghost series itself.
  const prefix = isGhost ? 'ghost-' : '';
  return [
    { id: `${prefix}engine-torque`, label: 'Torque do motor', axis: 'torque', kind: 'engine-torque', isGhost, points: result.engineCurve.map((point) => ({ revolutionsPerMinute: point.revolutionsPerMinute, value: point.torqueNewtonMeters })) },
    { id: `${prefix}engine-power`, label: 'Potência do motor', axis: 'power', kind: 'engine-power', isGhost, points: result.engineCurve.map((point) => ({ revolutionsPerMinute: point.revolutionsPerMinute, value: point.powerKilowatts })) },
    { id: `${prefix}wheel-power`, label: 'Potência na roda', axis: 'power', kind: 'wheel-power', isGhost, points: result.wheelCurve.map((point) => ({ revolutionsPerMinute: point.revolutionsPerMinute, value: point.wheelPowerKilowatts })) },
  ];
}

export interface ResultCardView {
  readonly id: string;
  readonly label: string;
  /** Headline number with unit, or the not-reached sentence. */
  readonly value: string;
  readonly detail: string | null;
  /** current run − previous run, never judged good or bad. */
  readonly delta: DifferenceView | null;
}

interface NumberSpec {
  readonly id: string;
  readonly label: string;
  readonly unit: string;
  readonly decimals: number;
  readonly valueOf: (result: PhysicsDynoResult) => number | null;
  readonly detailOf: (result: PhysicsDynoResult) => string | null;
  readonly extraOf?: (value: number) => string;
}

const atRevolutions = (revolutionsPerMinute: number): string => `aos ${formatIntegerPtBr(revolutionsPerMinute)} rpm`;

function pullPeak(result: PhysicsDynoResult, pick: (peaks: PullResult['peaks']) => PullResult['peaks'][keyof PullResult['peaks']]): { value: number; revolutionsPerMinute: number } | null {
  return result.mode === 'dyno-pull' ? pick(result.peaks) : null;
}

const PULL_NUMBER_SPECS: readonly NumberSpec[] = [
  { id: 'wheel-power', label: 'Potência na roda (pico)', unit: 'kW', decimals: 0, valueOf: (r) => pullPeak(r, (p) => p.wheelPower)?.value ?? null, detailOf: (r) => { const peak = pullPeak(r, (p) => p.wheelPower); return peak ? `${atRevolutions(peak.revolutionsPerMinute)} · marcha ${r.mode === 'dyno-pull' ? r.dynoGear : ''}` : null; }, extraOf: (kilowatts) => ` (${formatIntegerPtBr(kilowatts * METRIC_HORSEPOWER_PER_KILOWATT)} cv)` },
  { id: 'engine-power', label: 'Potência do motor (pico)', unit: 'kW', decimals: 0, valueOf: (r) => pullPeak(r, (p) => p.enginePower)?.value ?? null, detailOf: (r) => { const peak = pullPeak(r, (p) => p.enginePower); return peak ? atRevolutions(peak.revolutionsPerMinute) : null; }, extraOf: (kilowatts) => ` (${formatIntegerPtBr(kilowatts * METRIC_HORSEPOWER_PER_KILOWATT)} cv)` },
  { id: 'engine-torque', label: 'Torque do motor (pico)', unit: 'N·m', decimals: 0, valueOf: (r) => pullPeak(r, (p) => p.engineTorque)?.value ?? null, detailOf: (r) => { const peak = pullPeak(r, (p) => p.engineTorque); return peak ? atRevolutions(peak.revolutionsPerMinute) : null; } },
  {
    id: 'wheel-torque',
    label: 'Torque na roda (pico)',
    unit: 'N·m',
    decimals: 0,
    valueOf: (r) => pullPeak(r, (p) => p.wheelTorque)?.value ?? null,
    detailOf: (r) => (r.mode === 'dyno-pull' ? `torque do motor × ${formatDecimalPtBr(r.dynoGearRatio, 2)} × ${formatDecimalPtBr(r.finalDriveRatio, 2)} × η ${formatDecimalPtBr(r.efficiency, 2)}` : null),
  },
];

const zeroToHundredOf = (result: PhysicsDynoResult): number | null => (result.mode === 'zero-to-hundred' ? result.marks.zeroToHundredSeconds : null);
const quarterMileOf = (result: PhysicsDynoResult): number | null => (result.mode === 'quarter-mile' ? result.marks.quarterMileSeconds : null);
const quarterSpeedOf = (result: PhysicsDynoResult): number | null => (result.mode === 'quarter-mile' ? result.marks.quarterMileSpeedKilometersPerHour : null);

const LINE_NUMBER_SPECS: Readonly<Record<'zero-to-hundred' | 'quarter-mile', readonly NumberSpec[]>> = {
  'zero-to-hundred': [{ id: 'zero-to-hundred', label: '0–100 km/h', unit: 's', decimals: 1, valueOf: zeroToHundredOf, detailOf: () => null }],
  'quarter-mile': [
    { id: 'quarter-mile', label: '400 m', unit: 's', decimals: 1, valueOf: quarterMileOf, detailOf: () => null },
    { id: 'quarter-mile-speed', label: 'Velocidade ao cruzar', unit: 'km/h', decimals: 0, valueOf: quarterSpeedOf, detailOf: () => null },
  ],
};

function cardFromSpec(spec: NumberSpec, result: PhysicsDynoResult, previous: PhysicsDynoResult | null): ResultCardView {
  const value = spec.valueOf(result);
  const previousValue = previous ? spec.valueOf(previous) : null;
  const formatted = value === null ? NOT_REACHED_TEXT : `${formatDecimalPtBr(value, spec.decimals)} ${spec.unit}${spec.extraOf ? spec.extraOf(value) : ''}`;
  return { id: spec.id, label: spec.label, value: formatted, detail: value === null ? null : spec.detailOf(result), delta: describeDifference(previousValue, value, spec.decimals, spec.unit) };
}

/** Cards of the active test; `previous` is the run before it (same mode), used only for the deltas. */
export function describeRunCards(result: PhysicsDynoResult, previous: PhysicsDynoResult | null): readonly ResultCardView[] {
  const specs = result.mode === 'dyno-pull' ? PULL_NUMBER_SPECS : LINE_NUMBER_SPECS[result.mode];
  return specs.map((spec) => cardFromSpec(spec, result, previous));
}

export function describeDeltaLine(delta: DifferenceView, baselineLabel: string): string {
  return delta.direction === 'same' ? `= igual à ${baselineLabel}` : `${delta.arrow} ${delta.text} (${delta.word}) vs ${baselineLabel}`;
}

// ---- DOM ------------------------------------------------------------------------------------------------------

export interface DynoRoomCallbacks {
  /** Asks the shell to leave the room (`session.setViewport { dynoMode: false }`). */
  readonly onExit: () => void;
  readonly onOpenTechSheet: (trigger: HTMLElement) => void;
  readonly onGoToDrive: () => void;
  /** Feeds the 3D rollers and wheels; null returns everything to rest. */
  readonly setPlayback: (frame: DynoPlaybackFrame | null) => void;
}

export interface DynoRoom {
  readonly element: HTMLElement;
  /** Call right after the element is in the page: focuses the title and starts watching the recipe. */
  enter(): void;
  /** Stops any playback and the recipe watcher; the element can then be removed. */
  leave(): void;
  isRunning(): boolean;
  dispose(): void;
}

const ROOM_CARD = 'pointer-events-auto rounded-2xl border border-slate-200/90 dark:border-slate-700/75 bg-white/95 dark:bg-[#181e29]/95 shadow-sm';
const RADIO_BASE = 'w-full rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer';
const RADIO_ACTIVE = `${RADIO_BASE} border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35`;
const RADIO_IDLE = `${RADIO_BASE} border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600`;
const PRIMARY_BUTTON = 'w-full rounded-xl bg-[#0f6858] dark:bg-teal-700 px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#0b5648] dark:hover:bg-teal-800 transition-colors cursor-pointer';
const SECONDARY_BUTTON = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1d2432] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer';

const ENGINE_TYPE_WORDS: Readonly<Record<PhysicsDescription['engine']['type'], string>> = { combustion: 'combustão', hybrid: 'híbrido', electric: 'elétrico' };
const DRIVEN_AXLES_WORDS: Readonly<Record<string, string>> = { front: 'dianteira', rear: 'traseira', all: 'integral' };

interface LivePill {
  readonly element: HTMLElement;
  paint(frame: PlaybackFrame | null): void;
  configure(description: PhysicsDescription | null): void;
}

function createLivePill(): LivePill {
  const element = createEl('div', `${ROOM_CARD} pointer-events-none flex max-w-full flex-wrap items-end gap-x-5 gap-y-2 px-4 py-2.5`);
  element.setAttribute('aria-hidden', 'true');
  const block = (label: string, className = ''): { wrap: HTMLElement; value: HTMLElement } => {
    const wrap = createEl('div', className);
    const value = createEl('div', 'font-mono text-xl font-semibold tabular-nums leading-none text-slate-900 dark:text-slate-100', '0');
    wrap.append(createEl('div', 'mb-1 text-[9.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', label), value);
    return { wrap, value };
  };
  const rpm = block('Giro', 'w-40');
  const rpmUnit = createEl('span', 'ml-1 text-[11px] font-normal text-slate-500 dark:text-slate-400', 'rpm');
  const rpmNumber = createEl('span', '', '0');
  rpm.value.append(rpmNumber, rpmUnit);
  const rpmBar = createEl('div', 'relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700');
  const rpmFill = createEl('div', 'h-full bg-[#0f6858] dark:bg-teal-400');
  const redlineZone = createEl('div', 'studio-redline-hatch absolute inset-y-0 right-0');
  rpmBar.append(rpmFill, redlineZone);
  rpm.wrap.appendChild(rpmBar);
  const gear = block('Marcha');
  const speed = block('Velocidade do rolo');
  const speedNumber = createEl('span', '', '0');
  speed.value.append(speedNumber, createEl('span', 'ml-1 text-[11px] font-normal text-slate-500 dark:text-slate-400', 'km/h'));
  const clock = block('Tempo · distância', 'hidden');
  element.append(rpm.wrap, gear.wrap, speed.wrap, clock.wrap);

  let barMaximum = 1;
  let isElectric = false;
  const resetNumbers = (): void => {
    rpmNumber.textContent = '0';
    rpmFill.style.width = '0%';
    gear.value.textContent = isElectric ? '—' : '1';
    speedNumber.textContent = '0';
    clock.value.textContent = '0,0 s · 0 m';
    // Only a timed test shows the clock; resting numbers must not carry the previous test's one over.
    clock.wrap.classList.add('hidden');
  };
  return {
    element,
    configure(description) {
      isElectric = description?.engine.type === 'electric';
      gear.wrap.title = isElectric ? 'Marcha única (elétrico)' : '';
      const redline = description?.engine.redlineRevolutionsPerMinute ?? 0;
      barMaximum = redline > 0 ? redline * RPM_BAR_HEADROOM : 1;
      redlineZone.style.width = redline > 0 ? `${(1 - redline / barMaximum) * 100}%` : '0%';
      resetNumbers();
    },
    paint(frame) {
      if (!frame) {
        resetNumbers();
        return;
      }
      rpmNumber.textContent = formatIntegerPtBr(frame.revolutionsPerMinute);
      rpmFill.style.width = `${clampFraction(frame.revolutionsPerMinute / barMaximum) * 100}%`;
      gear.value.textContent = isElectric ? '—' : String(frame.gear);
      speedNumber.textContent = formatIntegerPtBr(frame.speedKilometersPerHour);
      const isTimed = frame.elapsedSeconds !== null && frame.distanceMeters !== null;
      clock.wrap.classList.toggle('hidden', !isTimed);
      if (isTimed) clock.value.textContent = `${formatDecimalPtBr(frame.elapsedSeconds ?? 0, 1)} s · ${formatIntegerPtBr(frame.distanceMeters ?? 0)} m`;
    },
  };
}

function createToggle(label: string, onChange: (checked: boolean) => void): { element: HTMLButtonElement; setChecked(checked: boolean): void } {
  const toggle = createEl('button', '');
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', label);
  const knob = createEl('span', '');
  toggle.appendChild(knob);
  let checked = false;
  const paint = (): void => {
    toggle.className = `relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${checked ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`;
    toggle.setAttribute('aria-checked', String(checked));
    knob.className = `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-1'}`;
  };
  paint();
  toggle.addEventListener('click', () => {
    checked = !checked;
    paint();
    onChange(checked);
  });
  return {
    element: toggle,
    setChecked(next) {
      checked = next;
      paint();
    },
  };
}

interface RunRecord {
  readonly result: PhysicsDynoResult;
  /** Parameters at the time of the run: a different key later means the configuration changed. */
  readonly recipeKey: string;
}

interface ModeRuns {
  current: RunRecord | null;
  previous: RunRecord | null;
}

function failureText(diagnostics: readonly { readonly message: string; readonly hint?: string }[]): string {
  const first = diagnostics[0];
  if (!first) return 'Não foi possível rodar este teste para o carro atual.';
  return first.hint ? `${first.message} ${first.hint}` : first.message;
}

export function createDynoRoom(agent: StudioAgent, callbacks: DynoRoomCallbacks): DynoRoom {
  const { registry } = agent;
  const recipeKeyOf = (): string => {
    const { recipe } = agent.getSnapshot();
    return `${recipe.generatorId}|${JSON.stringify(recipe.parameters)}`;
  };

  let selectedMode: PhysicsDynoMode = 'dyno-pull';
  let isGhostEnabled = true;
  let errorMessage: string | null = null;
  let description: PhysicsDescription | null = null;
  let chart: DynoChartHandle | null = null;
  let animationHandle = 0;
  let unsubscribe: (() => void) | null = null;
  let isRunning = false;
  // The curves are tall: while the car plays on the rollers the chart folds away so it never hides it; the person can reopen it.
  let isChartVisible = true;
  const runsByMode = new Map<PhysicsDynoMode, ModeRuns>();
  const runsOf = (mode: PhysicsDynoMode): ModeRuns => {
    const existing = runsByMode.get(mode);
    if (existing) return existing;
    const created: ModeRuns = { current: null, previous: null };
    runsByMode.set(mode, created);
    return created;
  };

  const root = createEl('section', 'pointer-events-none absolute inset-0 z-20 grid grid-rows-[auto_minmax(0,1fr)] gap-3 p-3');
  root.setAttribute('aria-label', 'Sala do dinamômetro');

  // top bar
  const topBar = createEl('div', 'flex items-center justify-between gap-3');
  const titleCard = createEl('div', `${ROOM_CARD} flex min-w-0 items-center gap-2.5 px-3.5 py-2`);
  const title = createEl('h2', 'flex items-center gap-2 text-[13px] font-bold text-slate-900 dark:text-slate-100 outline-none');
  title.tabIndex = -1;
  title.append(createIcon(Gauge, 15), createEl('span', '', 'Dinamômetro'));
  const carLabel = createEl('span', 'truncate text-[11px] text-slate-500 dark:text-slate-400', '');
  titleCard.append(title, carLabel);
  const topActions = createEl('div', 'pointer-events-auto flex items-center gap-2');
  const sheetButton = createEl('button', `${ROOM_CARD} h-9 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer`, 'Ficha técnica');
  sheetButton.type = 'button';
  sheetButton.addEventListener('click', () => callbacks.onOpenTechSheet(sheetButton));
  const exitButton = createEl('button', `${ROOM_CARD} flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer`);
  exitButton.type = 'button';
  exitButton.append(createIcon(X, 14), createEl('span', '', 'Sair (Esc)'));
  exitButton.addEventListener('click', () => callbacks.onExit());
  const engineSoundControls = createEngineSoundControls({
    onEnabledChange: (isEnabled) => registry.dispatch('session.setViewport', { viewport: { engineSoundEnabled: isEnabled } }),
    onVolumeChange: (volume) => registry.dispatch('session.setViewport', { viewport: { engineSoundVolume: volume } }),
  });
  const engineSoundCard = createEl('div', `${ROOM_CARD} flex h-9 items-center px-3`);
  engineSoundCard.appendChild(engineSoundControls.element);
  topActions.append(engineSoundCard, sheetButton, exitButton);
  topBar.append(titleCard, topActions);

  // body: test column · stage + chart · results column
  const body = createEl('div', 'grid min-h-0 grid-cols-[17rem_minmax(0,1fr)_19rem] gap-3 max-[900px]:grid-cols-[14rem_minmax(0,1fr)_15rem]');
  const testCard = createEl('div', `${ROOM_CARD} flex min-h-0 flex-col gap-3 overflow-y-auto studio-scroll p-3.5`);
  const stage = createEl('div', 'relative flex min-h-0 flex-col gap-3');
  const stageSpace = createEl('div', 'relative min-h-[11rem] flex-1');
  const pill = createLivePill();
  const pillHost = createEl('div', 'absolute inset-x-0 bottom-0 flex justify-center');
  pillHost.appendChild(pill.element);
  const rollerLegend = createEl('p', `${ROOM_CARD} absolute left-0 top-0 max-w-[14rem] px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-700 dark:text-slate-200`, '');
  stageSpace.append(pillHost, rollerLegend);
  const chartCard = createEl('div', `${ROOM_CARD} min-h-0 overflow-y-auto studio-scroll p-3.5`);
  stage.append(stageSpace, chartCard);
  const resultsCard = createEl('div', `${ROOM_CARD} flex min-h-0 flex-col gap-2.5 overflow-y-auto studio-scroll p-3.5`);
  body.append(testCard, stage, resultsCard);
  root.append(topBar, body);

  const announcer = createEl('p', 'sr-only', '');
  announcer.setAttribute('role', 'status');
  root.appendChild(announcer);

  // ---- test column ------------------------------------------------------------------------------------------
  const radios = new Map<PhysicsDynoMode, HTMLButtonElement>();
  const radioGroup = createEl('div', 'space-y-2');
  radioGroup.setAttribute('role', 'radiogroup');
  radioGroup.setAttribute('aria-label', 'Teste do dinamômetro');
  TESTS.forEach((test, index) => {
    const radio = createEl('button', RADIO_IDLE);
    radio.type = 'button';
    radio.setAttribute('role', 'radio');
    radio.dataset['value'] = test.mode;
    radio.append(createEl('div', 'text-xs font-semibold text-slate-900 dark:text-slate-100', test.title), createEl('div', 'mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300', test.description));
    radio.addEventListener('click', () => chooseMode(test.mode));
    radio.addEventListener('keydown', (event) => {
      const edge = event.key === 'Home' ? 0 : event.key === 'End' ? TESTS.length - 1 : null;
      const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
      if (edge === null && step === 0) return;
      event.preventDefault();
      const next = TESTS[edge ?? (index + step + TESTS.length) % TESTS.length];
      if (!next) return;
      chooseMode(next.mode);
      radios.get(next.mode)?.focus();
    });
    radioGroup.appendChild(radio);
    radios.set(test.mode, radio);
  });
  const startButton = createEl('button', PRIMARY_BUTTON, 'Iniciar puxada');
  startButton.type = 'button';
  startButton.addEventListener('click', () => (isRunning ? stopPlayback('stopped') : void start()));
  const ghostRow = createEl('div', 'flex items-start justify-between gap-3 border-t border-slate-200/80 dark:border-slate-700/70 pt-3');
  const ghostText = createEl('div', 'min-w-0');
  ghostText.append(createEl('div', 'text-xs font-semibold text-slate-900 dark:text-slate-100', 'Curva fantasma'), createEl('div', 'text-[11px] leading-snug text-slate-600 dark:text-slate-300', 'Mostra a corrida anterior, tracejada, para comparar.'));
  const ghostToggle = createToggle('Curva fantasma', (checked) => {
    isGhostEnabled = checked;
    renderStage();
  });
  ghostToggle.setChecked(isGhostEnabled);
  ghostRow.append(ghostText, ghostToggle.element);
  const configLine = createEl('div', 'space-y-1 border-t border-slate-200/80 dark:border-slate-700/70 pt-3 text-[11px] leading-snug text-slate-600 dark:text-slate-300');
  const playbackNote = createEl('p', 'text-[11px] leading-snug text-slate-600 dark:text-slate-300', 'A animação dura cerca de 8 s e é só playback: os números vêm da simulação determinística (mesma receita, mesmo resultado).');
  testCard.append(createEl('h3', 'text-xs font-semibold text-slate-900 dark:text-slate-100', 'Teste'), radioGroup, startButton, ghostRow, playbackNote, configLine);

  const paintConfig = (): void => {
    configLine.replaceChildren();
    if (!description) return;
    const parts = [`Configuração: ${ENGINE_TYPE_WORDS[description.engine.type]}`, `tração ${DRIVEN_AXLES_WORDS[description.physics.drivenAxles] ?? description.physics.drivenAxles}`];
    configLine.appendChild(createEl('p', '', `${parts.join(' · ')}.`));
    const tire = createEl('p', 'flex flex-wrap items-center gap-1.5');
    tire.append(document.createTextNode(`Pneu: μ ${formatDecimalPtBr(description.tire.frictionCoefficient, 2)}`), createProvenanceChip(description.physics.provenance['tire.frictionCoefficient'] ?? 'design-range'));
    configLine.appendChild(tire);
    configLine.appendChild(createEl('p', '', description.engine.type === 'electric' ? 'Marcha única (elétrico).' : `Marcha de dinamômetro: ${description.dynoPeaks.dynoGear}ª (${formatDecimalPtBr(description.dynoPeaks.dynoGearRatio, 2)} × final ${formatDecimalPtBr(description.dynoPeaks.finalDriveRatio, 2)}).`));
  };

  // ---- rendering of the state-dependent parts --------------------------------------------------------------
  const noun = (): string => TESTS.find((test) => test.mode === selectedMode)?.noun ?? 'corrida';
  const baselineLabel = (): string => {
    const runs = runsOf(selectedMode);
    const changed = runs.current && runs.previous && runs.current.recipeKey !== runs.previous.recipeKey;
    return changed ? 'corrida anterior (configuração alterada)' : 'corrida anterior';
  };

  const paintTestColumn = (): void => {
    for (const [mode, radio] of radios) {
      const selected = mode === selectedMode;
      radio.className = selected ? RADIO_ACTIVE : RADIO_IDLE;
      radio.setAttribute('aria-checked', String(selected));
      radio.tabIndex = selected ? 0 : -1;
    }
    const hasResult = runsOf(selectedMode).current !== null;
    startButton.textContent = isRunning ? 'Parar' : `${hasResult ? 'Repetir' : 'Iniciar'} ${noun()}`;
  };

  const renderChart = (): void => {
    const hadFocus = chartCard.contains(document.activeElement);
    chart?.dispose();
    chart = null;
    chartCard.replaceChildren();
    chartCard.classList.toggle('hidden', selectedMode !== 'dyno-pull');
    if (selectedMode !== 'dyno-pull') return;
    const heading = createEl('div', 'flex flex-wrap items-center justify-between gap-2');
    heading.appendChild(createEl('h3', 'text-xs font-semibold text-slate-900 dark:text-slate-100', 'Torque e potência × rotação'));
    const runs = runsOf('dyno-pull');
    const current = runs.current?.result;
    if (!current || current.mode !== 'dyno-pull') {
      chartCard.append(heading, createEl('p', 'py-8 text-center text-xs text-slate-500 dark:text-slate-400', 'Nenhuma puxada ainda. Escolha um teste e inicie.'));
      return;
    }
    const ghost = isGhostEnabled && runs.previous?.result.mode === 'dyno-pull' ? runs.previous.result : null;
    const toggle = createEl('button', 'rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer', isChartVisible ? 'Recolher gráfico' : 'Mostrar gráfico');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', String(isChartVisible));
    toggle.addEventListener('click', () => {
      isChartVisible = !isChartVisible;
      renderChart();
    });
    heading.append(createEl('span', 'ml-auto text-[11px] text-slate-500 dark:text-slate-400', ghost ? `fantasma = ${baselineLabel()}` : 'resultado da última puxada'), toggle);
    chartCard.appendChild(heading);
    if (isChartVisible) {
      chart = createDynoChart({
        series: [...(ghost ? buildPullSeries(ghost, true) : []), ...buildPullSeries(current, false)],
        redlineRevolutionsPerMinute: description?.engine.redlineRevolutionsPerMinute ?? null,
      });
      chart.element.classList.add('mt-2');
      chartCard.appendChild(chart.element);
    }
    if (hadFocus) toggle.focus();
  };

  const renderResults = (): void => {
    resultsCard.replaceChildren();
    resultsCard.appendChild(createEl('h3', 'text-xs font-semibold text-slate-900 dark:text-slate-100', 'Resultados'));
    if (errorMessage !== null) {
      const box = createEl('div', 'space-y-2 rounded-xl border border-red-300 dark:border-red-500/60 bg-red-50/80 dark:bg-red-950/30 p-3');
      box.setAttribute('role', 'alert');
      box.appendChild(createEl('p', 'text-xs leading-snug text-red-900 dark:text-red-100', errorMessage));
      const retry = createEl('button', SECONDARY_BUTTON, 'Tentar de novo');
      retry.type = 'button';
      retry.addEventListener('click', () => void start());
      box.appendChild(retry);
      resultsCard.appendChild(box);
      return;
    }
    const runs = runsOf(selectedMode);
    if (!runs.current) {
      resultsCard.appendChild(createEl('p', 'text-xs leading-snug text-slate-500 dark:text-slate-400', `Nenhuma ${noun()} ainda. Escolha um teste e inicie.`));
      return;
    }
    if (runs.current.recipeKey !== recipeKeyOf()) {
      resultsCard.appendChild(createEl('p', 'rounded-lg border border-amber-300 bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/25 dark:text-amber-100', 'A configuração do carro mudou depois desta corrida. Repita o teste para atualizar.'));
    }
    const label = baselineLabel();
    for (const card of describeRunCards(runs.current.result, runs.previous?.result ?? null)) {
      const view = createEl('div', 'rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2');
      view.append(createEl('div', 'text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', card.label), createEl('div', 'mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100', card.value));
      if (card.detail) view.appendChild(createEl('div', 'text-[11px] text-slate-600 dark:text-slate-300', card.detail));
      if (card.delta) view.appendChild(createEl('div', 'mt-0.5 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200', describeDeltaLine(card.delta, label)));
      resultsCard.appendChild(view);
    }
    const notReached = runs.current.result.warnings.filter((warning) => warning.code === 'PHYSICS_RUN_NOT_REACHED');
    for (const warning of notReached) resultsCard.appendChild(createEl('p', 'text-[11px] leading-snug text-amber-800 dark:text-amber-200', `${warning.message}${warning.hint ? ` ${warning.hint}` : ''}`));
    if (runs.current.result.mode === 'dyno-pull') {
      const conditions = runs.current.result;
      resultsCard.appendChild(createEl('p', 'text-[11px] leading-snug text-slate-600 dark:text-slate-300', `Marcha de dinamômetro: ${conditions.dynoGear}ª · relação ${formatDecimalPtBr(conditions.dynoGearRatio, 2)} × final ${formatDecimalPtBr(conditions.finalDriveRatio, 2)} · eficiência ${formatDecimalPtBr(conditions.efficiency, 2)}.`));
    }
    const sheet = createEl('button', SECONDARY_BUTTON, 'Ver ficha técnica');
    sheet.type = 'button';
    sheet.addEventListener('click', () => callbacks.onOpenTechSheet(sheet));
    const drive = createEl('button', SECONDARY_BUTTON, 'Ir para o modo Dirigir');
    drive.type = 'button';
    drive.addEventListener('click', () => callbacks.onGoToDrive());
    resultsCard.append(sheet);
    if (DRIVE_MODE_ENABLED) resultsCard.append(drive);
  };

  const renderStage = (): void => {
    paintTestColumn();
    renderChart();
    renderResults();
  };

  const loadDescription = (): void => {
    const result = registry.dispatch<PhysicsDescription>('physics.describe', { includePerformance: false });
    description = result.ok && result.data ? result.data : null;
    pill.configure(description);
    paintConfig();
    carLabel.textContent = agent.getSnapshot().recipe.presetId ?? agent.getSnapshot().recipe.generatorId;
    const driven = description?.physics.drivenAxles;
    rollerLegend.textContent = driven ? `Rolo motriz — ${DRIVEN_AXLES_WORDS[driven] ?? driven} · rolo livre nos demais eixos` : '';
  };

  // ---- playback ---------------------------------------------------------------------------------------------
  const finishPlayback = (reason: 'finished' | 'stopped'): void => {
    cancelAnimationFrame(animationHandle);
    isRunning = false;
    isChartVisible = true;
    callbacks.setPlayback(null);
    const current = runsOf(selectedMode).current;
    if (current) pill.paint(frameAt(current.result, 1));
    if (current && current.result.mode === 'dyno-pull') chart?.setProbeRevolutionsPerMinute(current.result.peaks.enginePower.revolutionsPerMinute);
    renderStage();
    announcer.textContent = announcement(reason);
  };

  const announcement = (reason: 'finished' | 'stopped'): string => {
    const current = runsOf(selectedMode).current;
    if (!current) return '';
    const cards = describeRunCards(current.result, null);
    const summary = cards.map((card) => `${card.label}: ${card.value}`).join('; ');
    return `${reason === 'stopped' ? 'Reprodução interrompida; resultado completo mostrado. ' : `${noun().replace(/^./, (letter) => letter.toUpperCase())} concluída: `}${summary}.`;
  };

  function stopPlayback(reason: 'finished' | 'stopped'): void {
    if (!isRunning) return;
    finishPlayback(reason);
  }

  const play = (record: RunRecord): void => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drivenRadiusMeters = description?.tire.drivenRadiusMeters ?? DEFAULT_DRIVEN_TIRE_RADIUS_METERS;
    isRunning = true;
    isChartVisible = reducedMotion;
    renderStage();
    if (reducedMotion) {
      finishPlayback('finished');
      return;
    }
    const startedAt = performance.now();
    let previousTime = startedAt;
    let wheelAngleRadians = 0;
    const step = (now: number): void => {
      const progress = clampFraction((now - startedAt) / (PLAYBACK_SECONDS * 1000));
      const frame = frameAt(record.result, progress);
      pill.paint(frame);
      if (record.result.mode === 'dyno-pull') chart?.setProbeRevolutionsPerMinute(frame.revolutionsPerMinute);
      const speedMetersPerSecond = frame.speedKilometersPerHour / KILOMETERS_PER_HOUR_PER_METER_PER_SECOND;
      // Capped so a fast wheel never aliases into a backwards spin on screen; the numbers stay the real ones.
      wheelAngleRadians += Math.min((speedMetersPerSecond / drivenRadiusMeters) * ((now - previousTime) / 1000), MAXIMUM_RADIANS_PER_FRAME);
      previousTime = now;
      callbacks.setPlayback({ wheelAngleRadians, rollerSpeedKilometersPerHour: frame.speedKilometersPerHour, revolutionsPerMinute: frame.revolutionsPerMinute, gearNumber: frame.gear });
      if (progress >= 1) finishPlayback('finished');
      else animationHandle = requestAnimationFrame(step);
    };
    animationHandle = requestAnimationFrame(step);
  };

  async function start(): Promise<void> {
    if (isRunning) finishPlayback('stopped');
    errorMessage = null;
    loadDescription();
    const result = registry.dispatch<PhysicsDynoResult>('physics.dyno', { mode: selectedMode });
    if (!result.ok || !result.data) {
      errorMessage = failureText(result.diagnostics);
      renderStage();
      return;
    }
    const runs = runsOf(selectedMode);
    runs.previous = runs.current;
    runs.current = { result: result.data, recipeKey: recipeKeyOf() };
    play(runs.current);
  }

  function chooseMode(mode: PhysicsDynoMode): void {
    if (mode === selectedMode) return;
    if (isRunning) finishPlayback('stopped');
    selectedMode = mode;
    errorMessage = null;
    pill.paint(null);
    renderStage();
  }

  return {
    element: root,
    enter() {
      unsubscribe?.();
      announcer.textContent = '';
      loadDescription();
      const syncEngineSoundControls = (): void => {
        const { engineSoundEnabled, engineSoundVolume } = agent.getSnapshot().viewport;
        engineSoundControls.setEnabled(engineSoundEnabled);
        engineSoundControls.setVolume(engineSoundVolume);
      };
      syncEngineSoundControls();
      callbacks.setPlayback(null);
      renderStage();
      unsubscribe = agent.subscribe(() => {
        syncEngineSoundControls();
        if (isRunning) return;
        loadDescription();
        renderResults();
        renderChart();
      });
      title.focus();
    },
    leave() {
      if (isRunning) cancelAnimationFrame(animationHandle);
      isRunning = false;
      unsubscribe?.();
      unsubscribe = null;
      callbacks.setPlayback(null);
      chart?.dispose();
      chart = null;
    },
    isRunning: () => isRunning,
    dispose() {
      cancelAnimationFrame(animationHandle);
      unsubscribe?.();
      chart?.dispose();
      root.remove();
    },
  };
}
