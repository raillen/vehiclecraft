// Dirigir HUD: speed, gear, rpm with the redline zone and grip, all fed by the real `DriveState` (nothing is
// computed here beyond words and bar fractions). Values are hidden from assistive tech; one group label carries
// the summary, refreshed at most once a second or when the gear or grip word changes.
import { SLIDING_GRIP_UTILIZATION } from '../model/play/drive-dynamics';
import type { DriveHudState } from '../rendering/viewport/viewport';
import { createEl, formatIntegerPtBr } from './dom';
import { createEngineSoundControls, type EngineSoundControlsCallbacks } from './engine-sound-controls';

export type GripWord = 'firme' | 'perto do limite' | 'patinando';

const GRIP_NEAR_LIMIT_FRACTION = 0.7;
const RPM_BAR_HEADROOM = 1.08;
const SUMMARY_REFRESH_MILLISECONDS = 1000;
const NO_VALUE = '—';

/** Words for the grip used at the limit of the tyres; the fractions come from the drive model, unchanged. */
export function classifyGrip(state: Pick<DriveHudState, 'gripUtilization' | 'slipping'>): GripWord | null {
  if (state.slipping) return 'patinando';
  if (state.gripUtilization === null) return null;
  if (state.gripUtilization > SLIDING_GRIP_UTILIZATION) return 'patinando';
  if (state.gripUtilization >= GRIP_NEAR_LIMIT_FRACTION) return 'perto do limite';
  return 'firme';
}

/** "R" while moving backwards, "3/6" forward, or "única" for a single-ratio drivetrain; null without a gearbox. */
export function describeGear(state: Pick<DriveHudState, 'gearIndex' | 'gearCount' | 'reversing'>): string | null {
  if (state.gearIndex === null || state.gearCount === null) return null;
  if (state.reversing) return 'R';
  return state.gearCount === 1 ? 'única' : `${state.gearIndex + 1}/${state.gearCount}`;
}

/** A lap duration as m:ss,t (pt-BR decimal comma), or the no-value dash before a lap is completed. */
export function formatLapTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return NO_VALUE;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  const wholeSeconds = Math.floor(remainder);
  const tenths = Math.floor((remainder - wholeSeconds) * 10);
  return `${minutes}:${String(wholeSeconds).padStart(2, '0')},${tenths}`;
}

/** Spoken summary of the whole panel. */
export function describeDriveHud(state: DriveHudState): string {
  const parts = [`velocidade ${formatIntegerPtBr(state.speedKilometersPerHour)} quilômetros por hora`, `volta ${state.lapNumber}`];
  if (state.bestLapSeconds !== null) parts.push(`melhor volta ${formatLapTime(state.bestLapSeconds)}`);
  const gear = describeGear(state);
  if (gear !== null && state.gearIndex !== null && state.gearCount !== null) {
    parts.push(state.reversing ? 'marcha à ré' : state.gearCount === 1 ? 'marcha única' : `marcha ${state.gearIndex + 1} de ${state.gearCount}`);
  }
  if (state.revolutionsPerMinute !== null) parts.push(`${formatIntegerPtBr(state.revolutionsPerMinute)} rotações por minuto`);
  const grip = classifyGrip(state);
  if (grip !== null) parts.push(`aderência ${grip}`);
  return `Painel de direção: ${parts.join('; ')}.`;
}

export interface RedlineBar {
  /** Share of the bar filled by the current rpm, 0–1. */
  readonly fillFraction: number;
  /** Share of the bar covered by the hatched redline zone, 0–1. */
  readonly redlineZoneFraction: number;
}

/** The bar spans a little past the redline so the hatched zone has room to read. */
export function redlineBarOf(revolutionsPerMinute: number, redlineRevolutionsPerMinute: number): RedlineBar {
  const barMaximum = redlineRevolutionsPerMinute * RPM_BAR_HEADROOM;
  return {
    fillFraction: Math.min(1, Math.max(0, revolutionsPerMinute / barMaximum)),
    redlineZoneFraction: 1 - redlineRevolutionsPerMinute / barMaximum,
  };
}

export interface DriveHud {
  /** The card itself; the shell toggles its `hidden`/`flex` classes. */
  readonly element: HTMLElement;
  update(state: DriveHudState): void;
  reset(): void;
  /** Paints the engine-sound switch and volume from the session settings. */
  setEngineSound(isEnabled: boolean, volume: number): void;
}

const GRIP_WORD_CLASSES: Readonly<Record<GripWord, string>> = {
  firme: 'text-slate-800 dark:text-slate-100',
  'perto do limite': 'text-amber-800 dark:text-amber-300',
  patinando: 'text-red-800 dark:text-red-300',
};
const GRIP_MARKS: Readonly<Record<GripWord, string>> = { firme: '●', 'perto do limite': '▲', patinando: '■' };

export function createDriveHud(onExit: () => void, engineSoundCallbacks: EngineSoundControlsCallbacks): DriveHud {
  const element = createEl(
    'div',
    'hidden absolute bottom-16 left-1/2 z-20 max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-700/75 dark:bg-[#181e29]/95 dark:text-slate-200',
  );
  element.setAttribute('role', 'group');

  const block = (label: string, valueClass: string): { wrap: HTMLElement; value: HTMLElement } => {
    const wrap = createEl('div', 'min-w-0');
    wrap.setAttribute('aria-hidden', 'true');
    const value = createEl('div', valueClass, NO_VALUE);
    wrap.append(createEl('div', 'text-[9.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', label), value);
    return { wrap, value };
  };
  const monoValue = 'font-mono text-sm font-bold tabular-nums leading-tight text-slate-900 dark:text-slate-100';

  const speed = block('Velocidade', `${monoValue} w-[5.5rem] text-[#0f6858] dark:text-teal-300`);
  const gear = block('Marcha', `${monoValue} w-12`);
  const rpm = block('Giro', `${monoValue} w-24`);
  const rpmBar = createEl('div', 'relative mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700');
  const rpmFill = createEl('div', 'h-full bg-[#0f6858] dark:bg-teal-400');
  const redlineZone = createEl('div', 'studio-redline-hatch absolute inset-y-0 right-0');
  rpmBar.append(rpmFill, redlineZone);
  rpm.wrap.appendChild(rpmBar);
  const grip = block('Aderência', 'text-sm font-bold leading-tight w-32');
  const lap = block('Volta', `${monoValue} w-10`);
  const bestLap = block('Melhor volta', `${monoValue} w-20`);

  const hint = createEl('span', 'hidden whitespace-nowrap @[840px]:inline', 'W/↑ acelera · S/↓ freia e dá ré · A D/← → viram · Espaço/Shift freio de mão');
  const exit = createEl('button', 'cursor-pointer whitespace-nowrap rounded-md bg-[#0f6858] hover:bg-[#0b5648] px-2 py-1 text-[11px] font-semibold text-white dark:bg-teal-700 dark:hover:bg-teal-800', 'Sair (Esc)');
  exit.type = 'button';
  exit.addEventListener('click', onExit);
  const engineSoundControls = createEngineSoundControls(engineSoundCallbacks);
  element.append(speed.wrap, gear.wrap, rpm.wrap, grip.wrap, lap.wrap, bestLap.wrap, engineSoundControls.element, hint, exit);

  let lastSummaryAt = Number.NEGATIVE_INFINITY;
  let lastSummaryKey = '';
  let lastGripWord: GripWord | null | undefined;
  const lastText = new Map<HTMLElement, string>();
  const setText = (target: HTMLElement, text: string): void => {
    if (lastText.get(target) === text) return;
    lastText.set(target, text);
    target.textContent = text;
  };

  const paint = (state: DriveHudState): void => {
    setText(speed.value, `${formatIntegerPtBr(state.speedKilometersPerHour)} km/h`);
    setText(gear.value, describeGear(state) ?? NO_VALUE);
    const hasRevolutions = state.revolutionsPerMinute !== null;
    setText(rpm.value, hasRevolutions ? formatIntegerPtBr(state.revolutionsPerMinute ?? 0) : NO_VALUE);
    rpmBar.classList.toggle('hidden', !hasRevolutions || state.redlineRevolutionsPerMinute === null);
    if (state.revolutionsPerMinute !== null && state.redlineRevolutionsPerMinute !== null) {
      const bar = redlineBarOf(state.revolutionsPerMinute, state.redlineRevolutionsPerMinute);
      rpmFill.style.width = `${bar.fillFraction * 100}%`;
      redlineZone.style.width = `${bar.redlineZoneFraction * 100}%`;
    }
    const word = classifyGrip(state);
    // The mark repeats the word so the state never depends on colour alone.
    setText(grip.value, word === null ? NO_VALUE : `${GRIP_MARKS[word]} ${word}`);
    setText(lap.value, `${state.lapNumber}`);
    setText(bestLap.value, formatLapTime(state.bestLapSeconds));
    if (word !== lastGripWord) {
      lastGripWord = word;
      grip.value.className = `text-sm font-bold leading-tight w-32 ${word === null ? 'text-slate-500 dark:text-slate-400' : GRIP_WORD_CLASSES[word]}`;
    }
  };

  const refreshSummary = (state: DriveHudState, now: number): void => {
    const key = `${describeGear(state) ?? ''}|${classifyGrip(state) ?? ''}`;
    if (key === lastSummaryKey && now - lastSummaryAt < SUMMARY_REFRESH_MILLISECONDS) return;
    lastSummaryKey = key;
    lastSummaryAt = now;
    element.setAttribute('aria-label', describeDriveHud(state));
  };

  const idleState: DriveHudState = { speedKilometersPerHour: 0, reversing: false, revolutionsPerMinute: null, redlineRevolutionsPerMinute: null, gearIndex: null, gearCount: null, gripUtilization: null, slipping: false, lapNumber: 1, lastLapSeconds: null, bestLapSeconds: null };
  paint(idleState);
  element.setAttribute('aria-label', describeDriveHud(idleState));

  return {
    element,
    update(state) {
      paint(state);
      refreshSummary(state, performance.now());
    },
    reset() {
      paint(idleState);
      lastSummaryKey = '';
      lastSummaryAt = Number.NEGATIVE_INFINITY;
      element.setAttribute('aria-label', describeDriveHud(idleState));
    },
    setEngineSound(isEnabled, volume) {
      engineSoundControls.setEnabled(isEnabled);
      engineSoundControls.setVolume(volume);
    },
  };
}
