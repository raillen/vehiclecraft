// "Personalização" panel, laid out like PropCraft's parameter inspector: header, 6 tabs, collapsible section
// cards with randomize/lock, rows with lock/reset. Uses in-place DOM patching whenever the panel structure
// hasn't changed so editing sliders, part cards, colors, or poses NEVER flashes or reloads the UI.
import {
  Car, Check, ChevronDown, ChevronRight, Cog, Copy, Layers, Lock, LockOpen, Palette, Play, RotateCcw, Shuffle, TriangleAlert, Wrench, X,
  type IconNode,
} from 'lucide';
import type { PhysicsDescription, SessionSnapshot, StudioAgent } from '../agent/commands';
import { VEHICLE_CATALOG, VEHICLE_CATEGORIES } from '../model/catalog';
import type { Diagnostic } from '../model/assets/contract';
import { PARAMETER_GROUPS, type ParameterDefinition, type ParameterGroupId, type PartChoice, type RecommendedRange } from '../model/assets/parameter-schema';
import type { VehiclePreset } from '../model/presets';
import { createEl, createIcon, formatDecimalPtBr, formatIntegerPtBr } from './dom';
import { createPartCardGrid, type PartCardGrid } from './part-card-grid';
import { dispatchRandomize } from './random-seed';
import { filterPresetsByQuery, PARAMETER_GROUP_TABS } from './studio-search';
import { createProvenanceChip, headlineNumbersOf } from './tech-sheet';

type Described<T> = T extends unknown ? Omit<T, 'visibleWhen'> & { readonly visible: boolean } : never;
/** `family.describe` adds `recommendedRange` to the three sliders whose band depends on the body style. */
type DescribedParameter = Described<ParameterDefinition> & { readonly recommendedRange?: RecommendedRange };
type NumericParameter = Extract<DescribedParameter, { readonly type: 'float' | 'int' }>;

interface FamilyDescription {
  readonly id: string;
  readonly label: string;
  readonly parameters: readonly DescribedParameter[];
  readonly presets: readonly VehiclePreset[];
}

export type InspectorTabId = 'models' | 'geometry' | 'structure' | 'dynamics' | 'appearance' | 'animation';

const TABS: readonly { id: InspectorTabId; label: string; icon: IconNode }[] = [
  { id: 'models', label: 'Modelos', icon: Layers },
  { id: 'geometry', label: 'Carroceria', icon: Car },
  { id: 'structure', label: 'Equipamentos', icon: Wrench },
  { id: 'dynamics', label: 'Chassi', icon: Cog },
  { id: 'appearance', label: 'Pintura', icon: Palette },
  { id: 'animation', label: 'Animação', icon: Play },
];

type PresetFilterId = 'all' | 'base-urbano' | 'esportivo' | 'classico' | 'utilitario' | 'especial';

const PRESET_FILTERS: readonly { id: PresetFilterId; label: string; match: (cat: string | undefined) => boolean }[] = [
  { id: 'all', label: 'Todos', match: () => true },
  { id: 'base-urbano', label: 'Base e Urbanos', match: (cat) => cat === 'base' || cat === 'urbano' || cat === undefined },
  { id: 'esportivo', label: 'Esportivos e Tuning', match: (cat) => cat === 'esportivo' },
  { id: 'classico', label: 'Clássicos e Pioneiros', match: (cat) => cat === 'classico' },
  { id: 'utilitario', label: 'Utilitários e SUVs', match: (cat) => cat === 'utilitario' },
  { id: 'especial', label: 'Especiais e Pista', match: (cat) => cat === 'especial' },
];

const TAB_GROUPS: Readonly<Record<Exclude<InspectorTabId, 'models' | 'animation'>, readonly ParameterGroupId[]>> = {
  geometry: ['dimensions', 'body'],
  structure: ['wheels', 'lights', 'glazing', 'powertrain', 'details'],
  dynamics: ['chassis'],
  appearance: ['materials', 'wear', 'universal', 'export'],
};

export interface InspectorCallbacks {
  readonly onFeedback: (message: string) => void;
  readonly onClosePanel?: () => void;
  /** Cached card thumbnail, if the shell already rendered it. */
  readonly getCachedPartThumbnail: (key: string, value: string) => string | undefined;
  /** Called after render/updates when visible part cards may need fresh thumbnails. */
  readonly onRendered: () => void;
  /** Smoothly focuses the 3D camera toward the vehicle region owned by the edited parameter. */
  readonly onFocusParameter?: (key: string) => void;
  /** Smoothly focuses the 3D camera toward an animated opening or pivot. */
  readonly onFocusPivot?: (pivotId: string) => void;
  /** Clears external search query when user clicks "Limpar busca" in the Modelos empty state. */
  readonly onClearSearch?: () => void;
  /** Opens the technical sheet modal; the trigger gets the focus back when it closes. */
  readonly onOpenTechSheet?: (trigger: HTMLElement) => void;
}

export interface InspectorController {
  readonly element: HTMLElement;
  /** Every part card currently needed (key/value pairs) for the thumbnail queue. */
  listPartCards(): readonly { key: string; value: string }[];
  update(snapshot: SessionSnapshot, errors: readonly Diagnostic[]): void;
  setSearchQuery(query: string): void;
  focusParameterInPanel(key: string): void;
  setPresetThumbnail(presetId: string, dataUrl: string): void;
  setPartThumbnail(key: string, value: string, dataUrl: string): void;
}

const LOD_OPTIONS = [
  { lod: 0, label: 'LOD0', hint: 'Alto' },
  { lod: 1, label: 'LOD1', hint: 'Médio' },
  { lod: 2, label: 'LOD2', hint: 'Baixo' },
] as const;

const ROW_BUTTON = 'p-1 rounded-md transition-colors cursor-pointer text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
const LOCKED_BUTTON = 'p-1 rounded-md transition-colors cursor-pointer text-[#0f6858] dark:text-teal-300 bg-[#e6f4f0] dark:bg-teal-950/60';
const TAB_ACTIVE = 'relative flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[10px] tracking-tight font-semibold min-w-0 whitespace-nowrap border-b-2 transition-colors cursor-pointer border-[#0f6858] dark:border-teal-400 text-[#0f6858] dark:text-teal-300 bg-[#e9f5f2]/65 dark:bg-teal-950/30 rounded-t-lg';
const TAB_IDLE = 'relative flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[10px] tracking-tight font-semibold min-w-0 whitespace-nowrap border-b-2 transition-colors cursor-pointer border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200';

interface PoseView {
  readonly pose: SessionSnapshot['pose'];
  readonly pivots: readonly { id: string; label: string; role: string; limits: readonly [number, number]; value: number }[];
  readonly lights: readonly { id: string; label: string; blinks: boolean; on: boolean }[];
}

interface SwitchControl {
  readonly element: HTMLButtonElement;
  setChecked(checked: boolean): void;
  /** Disables the switch with the reason (the family's `unavailableHint`), or re-enables it with null. */
  setUnavailable(why: string | null): void;
}

/** Accessible on/off switch supporting zero-flicker in-place toggling. */
function createSwitch(label: string, initialChecked: boolean, onToggle: () => void): SwitchControl {
  const toggle = createEl('button', '');
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', label);
  const knob = createEl('span', '');
  toggle.appendChild(knob);
  let checked = initialChecked;
  let unavailable = false;
  const paint = (): void => {
    toggle.className = `relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${unavailable ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${checked ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`;
    toggle.setAttribute('aria-checked', String(checked));
    knob.className = `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-1'}`;
  };
  paint();
  toggle.addEventListener('click', () => {
    if (!unavailable) onToggle();
  });
  return {
    element: toggle,
    setChecked: (next) => {
      checked = next;
      paint();
    },
    setUnavailable: (why) => {
      unavailable = why !== null;
      toggle.setAttribute('aria-disabled', String(unavailable));
      toggle.title = why ?? '';
      paint();
    },
  };
}

function pathKey(path: string): string {
  return path.replace(/^parameters\./, '');
}

/** What leaving the recommended band means in plain words, per slider (data, not a chain of ifs). */
const RANGE_DIRECTION_WORDS: ReadonlyMap<string, { readonly below: string; readonly above: string }> = new Map([
  ['chassis.massTrimPercent', { below: 'a massa fica abaixo da faixa da classe', above: 'a massa passa da faixa da classe' }],
  ['suspension.rideFrequencyHertz', { below: 'mais macio que o habitual neste estilo', above: 'mais firme que o habitual neste estilo' }],
  ['suspension.dampingRatio', { below: 'menos amortecimento que o habitual neste estilo', above: 'mais amortecimento que o habitual neste estilo' }],
]);

const UNIT_WORDS: Readonly<Record<string, string>> = { '%': 'por cento', Hz: 'hertz' };

/** Warnings of the physics layer that point at a control; each opens the parameter it names. */
const FOCUSABLE_WARNING_CODES: ReadonlySet<string> = new Set(['CAR_MASS_OUT_OF_CLASS', 'CAR_SUSPENSION_ARCH_CLASH']);

const AMBER_NUMBER_CLASSES = 'border-amber-500 text-amber-800 dark:border-amber-400 dark:text-amber-200';
const NEUTRAL_NUMBER_CLASSES = 'border-slate-200 dark:border-slate-700 focus:border-[#0f6858] dark:focus:border-teal-400 text-slate-800 dark:text-slate-100';
const ERROR_NUMBER_CLASSES = 'border-red-500 dark:border-red-400 text-slate-800 dark:text-slate-100';
const RANGE_NOTE_NEUTRAL = 'text-[11px] leading-snug text-slate-600 dark:text-slate-300';
const RANGE_NOTE_WARNING = 'rounded-lg border border-amber-300 bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/25 dark:text-amber-100';

function decimalsOfStep(step: number): number {
  const text = String(step);
  const dot = text.indexOf('.');
  return dot < 0 ? 0 : text.length - dot - 1;
}

const clampFraction = (fraction: number): number => Math.min(1, Math.max(0, fraction));
/** A recommended band narrower than this share of the slider prints as one label instead of two. */
const NARROW_BAND_FRACTION = 0.22;
/** Short-label choice grids that fit one row; the default three columns would orphan the fourth card. */
const FOUR_CHOICE_GRID_COLUMNS: ReadonlyMap<string, string> = new Map([['powertrain.enginePosition', 'grid-cols-4']]);

type LiveUpdater = (current: SessionSnapshot, description: FamilyDescription) => void;

export function createInspector(agent: StudioAgent, callbacks: InspectorCallbacks): InspectorController {
  const { registry } = agent;
  const root = createEl('aside', 'flex flex-col h-full bg-white dark:bg-[#151a24] border-l border-slate-200/90 dark:border-slate-800/90 overflow-hidden select-none');
  root.setAttribute('aria-label', 'Personalização do veículo');

  let activeTab: InspectorTabId = 'models';
  let activePresetFilter: PresetFilterId = 'all';
  let searchQuery = '';
  let refreshPresetFilter: (() => void) | null = null;
  let snapshot: SessionSnapshot | null = null;
  let errors: readonly Diagnostic[] = [];
  let seedOpen = false;
  let technicalOpen = false;
  let renderedStructure = '';
  /** Live readings of the Chassi tab (`physics.describe` without the straight-line run); null off that tab. */
  let physicsView: PhysicsDescription | null = null;
  const collapsed = new Set<string>();
  const presetThumbs = new Map<string, string>();
  /** Stale-while-revalidate map of last rendered part thumbnail per `key::value` so cards never flash blank SVG icons. */
  const lastPartThumbs = new Map<string, string>();
  let grids = new Map<string, PartCardGrid>();
  let liveUpdaters: LiveUpdater[] = [];

  // Header
  const header = createEl('div', 'px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#151a24]');
  const headerLeft = createEl('div', 'flex items-center gap-3 min-w-0');
  const badge = createEl('span', 'w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-teal-300 flex items-center justify-center shrink-0');
  badge.appendChild(createIcon(Car, 17));
  const titleWrap = createEl('div', 'min-w-0');
  const subtitle = createEl('p', 'text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5', 'Configuração e Modelos do Veículo');
  titleWrap.append(createEl('h2', 'text-[14.5px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight', 'Personalização'), subtitle);
  headerLeft.append(badge, titleWrap);
  const headerActions = createEl('div', 'flex items-center gap-1 shrink-0');
  if (callbacks.onClosePanel) {
    const close = createEl('button', 'lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer');
    close.type = 'button';
    close.setAttribute('aria-label', 'Fechar painel de personalização');
    close.appendChild(createIcon(X, 16));
    close.addEventListener('click', callbacks.onClosePanel);
    headerActions.appendChild(close);
  }
  header.append(headerLeft, headerActions);

  // Persistent Tab Bar (built ONCE, toggled in place so tabs never flicker)
  const tabBar = createEl('div', 'grid grid-cols-6 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151a24] px-1.5 shrink-0');
  tabBar.setAttribute('role', 'tablist');
  tabBar.setAttribute('aria-label', 'Seções de personalização');
  const tabButtons = new Map<InspectorTabId, HTMLButtonElement>();
  const selectTab = (id: InspectorTabId): void => {
    if (activeTab === id) return;
    activeTab = id;
    renderedStructure = '';
    syncPanel();
  };
  TABS.forEach((tab, index) => {
    const button = createEl('button', TAB_IDLE);
    button.type = 'button';
    button.id = `inspector-tab-${tab.id}`;
    button.title = tab.label;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', 'false');
    button.setAttribute('aria-controls', 'inspector-tabpanel');
    button.append(createIcon(tab.icon, 13), createEl('span', 'max-w-full truncate', tab.label));
    button.addEventListener('click', () => selectTab(tab.id));
    button.addEventListener('keydown', (event) => {
      const edge = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : null;
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (edge === null && step === 0) return;
      event.preventDefault();
      const target = TABS[edge ?? (index + step + TABS.length) % TABS.length];
      if (!target) return;
      selectTab(target.id);
      tabButtons.get(target.id)?.focus();
    });
    tabBar.appendChild(button);
    tabButtons.set(tab.id, button);
  });

  const content = createEl('div', 'flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-4 bg-white dark:bg-[#151a24]');
  content.id = 'inspector-tabpanel';
  content.setAttribute('role', 'tabpanel');
  const syncTabs = (): void => {
    for (const [id, button] of tabButtons) {
      const selected = id === activeTab;
      button.className = selected ? TAB_ACTIVE : TAB_IDLE;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    content.setAttribute('aria-labelledby', `inspector-tab-${activeTab}`);
  };
  root.append(header, tabBar, content);

  const describe = (): FamilyDescription | null => {
    if (!snapshot) return null;
    const result = registry.dispatch<FamilyDescription>('family.describe', { familyId: snapshot.recipe.generatorId });
    return result.ok && result.data ? result.data : null;
  };

  const patch = (key: string, value: number | string | boolean): void => {
    registry.dispatch('recipe.patch', { parameters: { [key]: value } });
    callbacks.onFocusParameter?.(key);
  };
  const setLocks = (keys: readonly string[]): void => {
    registry.dispatch('recipe.patch', { lockedParameters: keys });
  };

  const errorKeys = (): { primary: Set<string>; related: Set<string> } => {
    const primary = new Set<string>();
    const related = new Set<string>();
    for (const diagnostic of errors) {
      if (diagnostic.severity !== 'error') continue;
      primary.add(pathKey(diagnostic.path));
      for (const path of diagnostic.relatedPaths ?? []) related.add(pathKey(path));
    }
    return { primary, related };
  };

  const computeStructureSignature = (description: FamilyDescription, current: SessionSnapshot): string => {
    const errorSig = errors.map((e) => `${e.severity}:${e.path}:${e.message}`).join('|');
    const noteSig = current.diagnostics.map((d) => `${d.severity}:${d.message}`).join('|');
    if (activeTab === 'models') {
      return `models|${current.recipe.generatorId}|${seedOpen}|${errorSig}|${noteSig}`;
    }
    if (activeTab === 'animation') {
      const view = registry.dispatch<PoseView>('pose.get').data;
      const pivotIds = view ? view.pivots.map((p) => p.id).join(',') : '';
      const lightIds = view ? view.lights.map((l) => l.id).join(',') : '';
      return `anim|${current.recipe.generatorId}|${pivotIds}|${lightIds}|${errorSig}|${noteSig}`;
    }
    const groups = TAB_GROUPS[activeTab];
    const visibleKeys = description.parameters
      .filter((def) => groups.includes(def.group) && def.visible)
      .map((def) => `${def.group}:${def.key}:${collapsed.has(def.group) ? 'c' : 'o'}`)
      .join(',');
    return `${activeTab}|${current.recipe.generatorId}|${technicalOpen}|${visibleKeys}|${errorSig}|${noteSig}`;
  };


  // ---- numeric slider with an optional recommended band --------------------------------------------------------
  const renderNumericControl = (definition: NumericParameter, current: SessionSnapshot, isPrimary: boolean, inputId: string): HTMLElement => {
    const stored = current.recipe.parameters[definition.key];
    const numeric = typeof stored === 'number' ? stored : definition.defaultValue;
    const decimals = decimalsOfStep(definition.step);
    const unitWord = definition.unit ? (UNIT_WORDS[definition.unit] ?? definition.unit) : '';
    const noteId = `${inputId}-range-note`;
    const span = definition.max - definition.min;
    const fractionOf = (value: number): number => clampFraction((value - definition.min) / span);
    const formatValue = (value: number): string => formatDecimalPtBr(value, decimals);
    const withUnit = (value: number): string => (unitWord ? `${formatValue(value)} ${unitWord}` : formatValue(value));
    // A dash would read as a minus sign next to a negative limit.
    const formatBand = (minimum: number, maximum: number): string =>
      minimum < 0 ? `${formatValue(minimum)} a ${formatValue(maximum)}` : `${formatValue(minimum)}–${formatValue(maximum)}`;

    const wrap = createEl('div', 'space-y-1');
    const line = createEl('div', 'flex items-center gap-2.5');
    const field = createEl('div', 'studio-range-field flex-1');
    const rail = createEl('span', 'studio-range-rail');
    const segment = createEl('span', 'studio-range-segment hidden');
    rail.setAttribute('aria-hidden', 'true');
    segment.setAttribute('aria-hidden', 'true');
    const range = createEl('input', 'cursor-pointer');
    range.type = 'range';
    range.min = String(definition.min);
    range.max = String(definition.max);
    range.step = String(definition.step);
    range.value = String(numeric);
    range.setAttribute('aria-label', `${definition.label} slider`);
    field.append(rail, segment, range);
    const number = createEl('input', 'w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border rounded-lg');
    number.id = inputId;
    number.type = 'number';
    number.min = String(definition.min);
    number.max = String(definition.max);
    number.step = String(definition.step);
    number.value = String(numeric);
    if (isPrimary) number.setAttribute('aria-invalid', 'true');
    line.append(field, number);

    const limits = createEl('div', 'relative hidden h-3 font-mono text-[9.5px] tabular-nums text-slate-500 dark:text-slate-400');
    limits.setAttribute('aria-hidden', 'true');
    const note = createEl('p', RANGE_NOTE_NEUTRAL);
    note.id = noteId;
    note.hidden = true;
    wrap.append(line, limits, note);

    const placeLimit = (value: number, alignment: 'start' | 'center' | 'end', text = formatValue(value)): void => {
      const label = createEl('span', 'absolute top-0 whitespace-nowrap', text);
      const offset = `calc(7.5px + (100% - 15px) * ${fractionOf(value)})`;
      label.style.left = alignment === 'end' ? 'auto' : offset;
      if (alignment === 'end') label.style.right = '0';
      label.style.transform = alignment === 'center' ? 'translateX(-50%)' : '';
      limits.appendChild(label);
    };

    let activeRange: RecommendedRange | undefined;
    let drawnRangeKey = '';
    const drawRange = (recommended: RecommendedRange | undefined): void => {
      activeRange = recommended;
      const rangeKey = recommended ? `${recommended.min}|${recommended.max}|${recommended.label}` : '';
      if (rangeKey === drawnRangeKey) return;
      drawnRangeKey = rangeKey;
      limits.replaceChildren();
      segment.classList.toggle('hidden', !recommended);
      limits.classList.toggle('hidden', !recommended);
      if (!recommended) return;
      segment.style.setProperty('--range-start', String(fractionOf(recommended.min)));
      segment.style.setProperty('--range-end', String(fractionOf(recommended.max)));
      const ownsLowerEdge = recommended.min > definition.min;
      const ownsUpperEdge = recommended.max < definition.max;
      const isNarrowBand = fractionOf(recommended.max) - fractionOf(recommended.min) < NARROW_BAND_FRACTION;
      if (!isNarrowBand || ownsLowerEdge) placeLimit(definition.min, 'start');
      if (isNarrowBand) {
        // Two printed limits this close would overprint each other: one label for the whole band.
        placeLimit((recommended.min + recommended.max) / 2, 'center', formatBand(recommended.min, recommended.max));
      } else {
        if (ownsLowerEdge) placeLimit(recommended.min, 'center');
        if (ownsUpperEdge) placeLimit(recommended.max, 'center');
      }
      if (!isNarrowBand || ownsUpperEdge) placeLimit(definition.max, 'end');
    };

    const paintValue = (value: number): void => {
      const recommended = activeRange;
      const words = RANGE_DIRECTION_WORDS.get(definition.key);
      const outside = recommended !== undefined && (value < recommended.min || value > recommended.max);
      number.className = `w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border rounded-lg ${isPrimary ? ERROR_NUMBER_CLASSES : outside ? AMBER_NUMBER_CLASSES : NEUTRAL_NUMBER_CLASSES}`;
      note.hidden = !recommended;
      if (!recommended) {
        range.removeAttribute('aria-describedby');
        number.removeAttribute('aria-describedby');
        range.setAttribute('aria-valuetext', withUnit(value));
        return;
      }
      range.setAttribute('aria-describedby', noteId);
      number.setAttribute('aria-describedby', noteId);
      const bandText = formatBand(recommended.min, recommended.max);
      range.setAttribute('aria-valuetext', `${withUnit(value)}; ${outside ? 'fora da' : 'dentro da'} faixa recomendada ${bandText} para ${recommended.label}`);
      note.replaceChildren();
      if (outside) {
        const reason = words ? (value < recommended.min ? words.below : words.above) : 'fora do habitual neste estilo';
        note.className = RANGE_NOTE_WARNING;
        note.textContent = `⚠ Fora da faixa recomendada para ${recommended.label} (${bandText}${definition.unit ? ` ${definition.unit}` : ''}): ${reason}. O valor continua valendo — só avisa.`;
        return;
      }
      note.className = `${RANGE_NOTE_NEUTRAL} flex flex-wrap items-center gap-1.5`;
      note.append(document.createTextNode(`Faixa recomendada ${bandText}${definition.unit ? ` ${definition.unit}` : ''} para ${recommended.label}`), createProvenanceChip(recommended.provenance));
    };

    drawRange(definition.recommendedRange);
    paintValue(numeric);
    range.addEventListener('pointerdown', () => callbacks.onFocusParameter?.(definition.key));
    range.addEventListener('input', () => {
      number.value = range.value;
      paintValue(Number(range.value));
    });
    range.addEventListener('change', () => patch(definition.key, Number(range.value)));
    number.addEventListener('focus', () => callbacks.onFocusParameter?.(definition.key));
    number.addEventListener('input', () => {
      if (number.value !== '') paintValue(Number(number.value));
    });
    number.addEventListener('change', () => patch(definition.key, Number(number.value)));
    liveUpdaters.push((snap, desc) => {
      const raw = snap.recipe.parameters[definition.key];
      const next = typeof raw === 'number' ? raw : definition.defaultValue;
      if (document.activeElement !== range) range.value = String(next);
      if (document.activeElement !== number) number.value = String(next);
      drawRange(desc.parameters.find((candidate) => candidate.key === definition.key)?.recommendedRange);
      paintValue(next);
    });
    return wrap;
  };

  // ---- derived readings that sit under the controls they depend on (Chassi tab) -----------------------------------
  const READING_CLASSES = 'rounded-lg bg-slate-50 dark:bg-slate-800/50 px-2.5 py-2 text-[11px] leading-snug text-slate-700 dark:text-slate-200';

  const renderMassReading = (): HTMLElement => {
    const reading = createEl('p', `${READING_CLASSES} flex flex-wrap items-center gap-x-1.5 gap-y-1`);
    const fill = (view: PhysicsDescription | null): void => {
      reading.replaceChildren();
      if (!view) return;
      const { mass } = view;
      const [low, high] = mass.classRangeKilograms;
      const inside = Math.round(mass.kilograms) >= low && Math.round(mass.kilograms) <= high;
      reading.append(
        document.createTextNode('Massa estimada '),
        createEl('strong', 'font-mono tabular-nums', `${formatIntegerPtBr(mass.kilograms)} kg`),
        document.createTextNode(` · ${inside ? 'dentro da' : 'fora da'} faixa de ${mass.classLabel} (${formatIntegerPtBr(low)}–${formatIntegerPtBr(high)} kg)`),
        createProvenanceChip(mass.classRangeProvenance),
      );
    };
    fill(physicsView);
    liveUpdaters.push(() => fill(physicsView));
    return reading;
  };

  const renderWeightDistributionReading = (): HTMLElement => {
    const reading = createEl('div', `${READING_CLASSES} space-y-1.5`);
    const fill = (view: PhysicsDescription | null): void => {
      reading.replaceChildren();
      if (!view) return;
      const split = view.weightDistribution;
      const text = createEl('p', 'flex flex-wrap items-center gap-x-1.5 gap-y-1');
      text.append(
        document.createTextNode('Distribuição estimada: '),
        createEl('strong', 'font-mono tabular-nums', `${formatIntegerPtBr(split.frontPercent)}% dianteira · ${formatIntegerPtBr(split.rearPercent)}% traseira`),
        document.createTextNode(` (${formatIntegerPtBr(split.frontAxleKilograms)} / ${formatIntegerPtBr(split.rearAxleKilograms)} kg por eixo) — ${split.layoutLabel}`),
        createProvenanceChip(split.provenance),
      );
      const bar = createEl('div', 'flex h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700');
      bar.setAttribute('aria-hidden', 'true');
      const front = createEl('div', 'h-full bg-[#0f6858] dark:bg-teal-400');
      front.style.width = `${split.frontPercent}%`;
      bar.appendChild(front);
      reading.append(text, bar);
    };
    fill(physicsView);
    liveUpdaters.push(() => fill(physicsView));
    return reading;
  };

  const ROW_READINGS: ReadonlyMap<string, () => HTMLElement> = new Map([
    ['chassis.massTrimPercent', renderMassReading],
    ['powertrain.drivenAxles', renderWeightDistributionReading],
  ]);

  // ---- parameter rows (with in-place live updaters!) --------------------------------------------------------
  const renderRow = (definition: DescribedParameter, current: SessionSnapshot, keys: ReturnType<typeof errorKeys>): HTMLElement => {
    const value = current.recipe.parameters[definition.key];
    const isPrimary = keys.primary.has(definition.key);
    const isRelated = !isPrimary && keys.related.has(definition.key);
    const row = createEl(
      'div',
      `space-y-1.5 transition-all ${
        isPrimary
          ? 'my-1.5 -mx-2 px-2.5 py-2.5 rounded-xl border-2 border-red-500 dark:border-red-400 bg-red-50/85 dark:bg-red-950/35'
          : isRelated
            ? 'my-1.5 -mx-2 px-2.5 py-2 rounded-xl border border-dashed border-red-400 bg-red-50/45 dark:bg-red-950/20'
            : 'py-2.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0'
      }`,
    );
    row.dataset['paramRow'] = definition.key;
    const inputId = `param-${definition.key}`;

    const head = createEl('div', 'flex items-center justify-between gap-2');
    const label = createEl(
      definition.type === 'part' || definition.type === 'enum' ? 'span' : 'label',
      `text-xs truncate cursor-pointer hover:text-[#0f6858] dark:hover:text-teal-300 transition-colors ${isPrimary ? 'font-semibold text-red-800 dark:text-red-200' : isRelated ? 'font-semibold text-red-700 dark:text-red-300' : 'font-medium text-slate-700 dark:text-slate-200'}`,
      definition.unit ? `${definition.label} (${definition.unit})` : definition.label,
    );
    label.title = `${definition.description} (clique para focar na câmera)`;
    label.id = `${inputId}-label`;
    if (label instanceof HTMLLabelElement) label.htmlFor = inputId;
    label.addEventListener('click', () => callbacks.onFocusParameter?.(definition.key));

    const actions = createEl('div', 'flex items-center gap-0.5 shrink-0');
    const lock = createEl('button', ROW_BUTTON);
    lock.type = 'button';
    let lastLocked: boolean | null = null;
    const syncLock = (snap: SessionSnapshot): void => {
      const locked = snap.recipe.lockedParameters.includes(definition.key);
      if (locked === lastLocked) return;
      lastLocked = locked;
      lock.className = locked ? LOCKED_BUTTON : ROW_BUTTON;
      lock.setAttribute('aria-label', `${locked ? 'Destravar' : 'Travar'} ${definition.label}`);
      lock.setAttribute('aria-pressed', String(locked));
      lock.title = locked ? 'Travado durante randomização' : 'Travar parâmetro';
      lock.replaceChildren(createIcon(locked ? Lock : LockOpen, 12));
    };
    syncLock(current);
    lock.addEventListener('click', () => {
      const nowSnap = snapshot ?? current;
      const keysNow = nowSnap.recipe.lockedParameters;
      const isLockedNow = keysNow.includes(definition.key);
      setLocks(isLockedNow ? keysNow.filter((key) => key !== definition.key) : [...keysNow, definition.key]);
    });
    liveUpdaters.push((snap) => syncLock(snap));

    const reset = createEl('button', ROW_BUTTON);
    reset.type = 'button';
    reset.setAttribute('aria-label', `Restaurar ${definition.label}`);
    reset.title = `Restaurar para ${String(definition.defaultValue)}`;
    reset.appendChild(createIcon(RotateCcw, 12));
    reset.addEventListener('click', () => patch(definition.key, definition.defaultValue));
    actions.append(lock, reset);
    head.append(label, actions);
    row.appendChild(head);

    switch (definition.type) {
      case 'part': {
        const grid = createPartCardGrid(
          {
            label: definition.label,
            choices: definition.choices as readonly (PartChoice & { readonly available?: boolean })[],
            onSelect: (next) => {
              registry.dispatch('part.select', { key: definition.key, value: next });
              callbacks.onFocusParameter?.(definition.key);
            },
          },
          `${inputId}-label`,
        );
        const columns = FOUR_CHOICE_GRID_COLUMNS.get(definition.key);
        if (columns) grid.element.classList.replace('grid-cols-3', columns);
        grid.setSelected(String(value));
        grids.set(definition.key, grid);
        for (const choice of grid.values) {
          const cached = callbacks.getCachedPartThumbnail(definition.key, choice) ?? lastPartThumbs.get(`${definition.key}::${choice}`);
          if (cached) grid.setThumbnail(choice, cached);
        }
        liveUpdaters.push((snap, desc) => {
          const nextDef = desc.parameters.find((p) => p.key === definition.key);
          if (nextDef && nextDef.type === 'part') {
            grid.setAvailability(nextDef.choices as readonly (PartChoice & { readonly available?: boolean })[]);
          }
          grid.setSelected(String(snap.recipe.parameters[definition.key]));
        });
        row.appendChild(grid.element);
        break;
      }
      case 'float':
      case 'int': {
        row.appendChild(renderNumericControl(definition, current, isPrimary, inputId));
        break;
      }
      case 'bool': {
        const line = createEl('div', 'flex items-center justify-between gap-2');
        const toggle = createSwitch(definition.label, value === true, () => {
          const currentVal = (snapshot ?? current).recipe.parameters[definition.key] === true;
          patch(definition.key, !currentVal);
        });
        toggle.element.id = inputId;
        // An option the current choices rule out stays visible but disabled, saying why (the family's unavailableHint).
        const why = createEl('p', 'hidden text-[11px] font-medium text-amber-700 dark:text-amber-300', '');
        const showAvailability = (next: DescribedParameter | undefined): void => {
          const blocked = next?.type === 'bool' && (next as { readonly available?: boolean }).available === false;
          const reason = blocked && next?.type === 'bool' ? (next.unavailableHint ?? 'Indisponível com a configuração atual.') : null;
          toggle.setUnavailable(reason);
          why.textContent = reason ?? '';
          why.classList.toggle('hidden', reason === null);
        };
        showAvailability(definition);
        liveUpdaters.push((snap, desc) => {
          toggle.setChecked(snap.recipe.parameters[definition.key] === true);
          showAvailability(desc.parameters.find((candidate) => candidate.key === definition.key));
        });
        line.append(createEl('span', 'text-[11px] text-slate-500 dark:text-slate-400', definition.description), toggle.element);
        row.append(line, why);
        break;
      }
      case 'color': {
        const line = createEl('div', 'flex items-center gap-2');
        const picker = createEl('input', 'w-7 h-7 rounded-lg bg-transparent border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 shrink-0');
        picker.id = inputId;
        picker.type = 'color';
        picker.addEventListener('change', () => patch(definition.key, picker.value.toLowerCase()));
        const swatches = createEl('div', 'flex items-center gap-1.5 flex-wrap');
        const swatchButtons: { hex: string; btn: HTMLButtonElement }[] = [];
        for (const hex of definition.palette) {
          const swatch = createEl('button', '');
          swatch.type = 'button';
          swatch.style.backgroundColor = hex;
          swatch.setAttribute('aria-label', `Definir ${definition.label} para ${hex}`);
          swatch.addEventListener('click', () => patch(definition.key, hex));
          swatches.appendChild(swatch);
          swatchButtons.push({ hex, btn: swatch });
        }
        const hexReadout = createEl('span', 'ml-auto text-[11px] font-mono text-slate-400 dark:text-slate-500 uppercase', '');
        const syncColor = (snap: SessionSnapshot): void => {
          const val = typeof snap.recipe.parameters[definition.key] === 'string' ? String(snap.recipe.parameters[definition.key]) : definition.defaultValue;
          if (picker.value.toLowerCase() !== val.toLowerCase()) picker.value = val;
          hexReadout.textContent = val;
          for (const item of swatchButtons) {
            const matched = val.toLowerCase() === item.hex.toLowerCase();
            item.btn.className = `w-5 h-5 rounded-md border cursor-pointer transition-transform ${matched ? 'border-[#0f6858] dark:border-teal-300 ring-2 ring-[#0f6858]/30 dark:ring-teal-400/35 scale-110' : 'border-slate-300 dark:border-slate-600 hover:scale-105'}`;
          }
        };
        syncColor(current);
        liveUpdaters.push((snap) => syncColor(snap));
        line.append(picker, swatches, hexReadout);
        row.appendChild(line);
        break;
      }
      case 'enum': {
        const group = createEl('div', 'flex flex-wrap gap-1.5');
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-labelledby', `${inputId}-label`);
        const choices = definition.choices;
        const buttons: { value: string; btn: HTMLButtonElement }[] = [];
        choices.forEach((choice, index) => {
          const button = createEl('button', '', choice.label);
          button.type = 'button';
          button.setAttribute('role', 'radio');
          button.dataset['value'] = choice.value;
          button.addEventListener('click', () => patch(definition.key, choice.value));
          button.addEventListener('keydown', (event) => {
            const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
            if (step === 0) return;
            event.preventDefault();
            const next = choices[(index + step + choices.length) % choices.length];
            if (next) patch(definition.key, next.value);
          });
          group.appendChild(button);
          buttons.push({ value: choice.value, btn: button });
        });
        const syncEnum = (snap: SessionSnapshot): void => {
          const cur = snap.recipe.parameters[definition.key];
          for (const item of buttons) {
            const selected = cur === item.value;
            item.btn.className = `px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${selected ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'}`;
            item.btn.setAttribute('aria-checked', String(selected));
            item.btn.tabIndex = selected ? 0 : -1;
          }
        };
        syncEnum(current);
        liveUpdaters.push((snap) => syncEnum(snap));
        row.appendChild(group);
        break;
      }
    }
    const reading = ROW_READINGS.get(definition.key);
    if (reading) row.appendChild(reading());
    return row;
  };

  // ---- sections ---------------------------------------------------------------------------------------------
  const renderSections = (groupIds: readonly ParameterGroupId[], description: FamilyDescription, current: SessionSnapshot): number => {
    const keys = errorKeys();
    let rendered = 0;
    for (const groupId of groupIds) {
      const defs = description.parameters.filter((definition) => definition.group === groupId && definition.visible);
      if (defs.length === 0) continue;
      rendered += 1;
      const title = PARAMETER_GROUPS.find((group) => group.id === groupId)?.label ?? groupId;
      const hasError = defs.some((definition) => keys.primary.has(definition.key) || keys.related.has(definition.key));
      const isCollapsed = collapsed.has(groupId) && !hasError;

      const section = createEl('section', `rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] ${hasError ? 'border-red-300 dark:border-red-500/60' : 'border-slate-200/90 dark:border-slate-700/80'}`);
      const head = createEl('div', `flex items-center justify-between gap-2 px-3.5 py-2.5 border-b ${hasError ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200/80 dark:border-red-800/60' : 'bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70'}`);
      const toggle = createEl('button', 'text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f6858] dark:hover:text-teal-300 transition-colors cursor-pointer text-left flex-1 flex items-center gap-1.5');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', String(!isCollapsed));
      const chevron = createIcon(isCollapsed ? ChevronRight : ChevronDown, 13);
      chevron.classList.add('text-slate-400');
      toggle.append(chevron, createEl('span', '', title));
      if (hasError) toggle.appendChild(createEl('span', 'w-2 h-2 rounded-full bg-red-500 shrink-0'));
      toggle.addEventListener('click', () => {
        if (collapsed.has(groupId)) collapsed.delete(groupId);
        else collapsed.add(groupId);
        renderedStructure = '';
        syncPanel();
      });
      const groupActions = createEl('div', 'flex items-center gap-1 shrink-0');
      const randomize = createEl('button', 'p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer');
      randomize.type = 'button';
      randomize.setAttribute('aria-label', `Aleatorizar grupo ${title}`);
      randomize.title = `Aleatorizar ${title}`;
      randomize.appendChild(createIcon(Shuffle, 12));
      randomize.addEventListener('click', () => dispatchRandomize(registry, { group: groupId }));

      const lockGroup = createEl('button', ROW_BUTTON);
      lockGroup.type = 'button';
      let lastAllLocked: boolean | null = null;
      const syncGroupLock = (snap: SessionSnapshot): void => {
        const allLocked = defs.every((definition) => snap.recipe.lockedParameters.includes(definition.key));
        if (allLocked === lastAllLocked) return;
        lastAllLocked = allLocked;
        lockGroup.className = allLocked ? LOCKED_BUTTON : `${ROW_BUTTON} hover:bg-slate-200/60`;
        lockGroup.setAttribute('aria-label', `${allLocked ? 'Destravar' : 'Travar'} grupo ${title}`);
        lockGroup.setAttribute('aria-pressed', String(allLocked));
        lockGroup.replaceChildren(createIcon(allLocked ? Lock : LockOpen, 12));
      };
      syncGroupLock(current);
      lockGroup.addEventListener('click', () => {
        const nowSnap = snapshot ?? current;
        const allLocked = defs.every((definition) => nowSnap.recipe.lockedParameters.includes(definition.key));
        const groupKeys = new Set(defs.map((definition) => definition.key));
        const rest = nowSnap.recipe.lockedParameters.filter((key) => !groupKeys.has(key));
        setLocks(allLocked ? rest : [...rest, ...groupKeys]);
      });
      liveUpdaters.push((snap) => syncGroupLock(snap));

      groupActions.append(randomize, lockGroup);
      head.append(toggle, groupActions);
      section.appendChild(head);
      if (!isCollapsed) {
        const body = createEl('div', 'px-3.5 py-1');
        for (const definition of defs) body.appendChild(renderRow(definition, current, keys));
        section.appendChild(body);
      }
      content.appendChild(section);
    }
    return rendered;
  };

  // ---- animation tab (session pose, never the recipe; ADR-09) ---------------------------------------------
  const renderAnimation = (): void => {
    const view = registry.dispatch<PoseView>('pose.get').data;
    if (!view) return;
    const setPose = (pose: Record<string, unknown>): void => void registry.dispatch('pose.set', { pose });
    const section = (title: string, action?: HTMLElement): HTMLElement => {
      const card = createEl('section', 'rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] border-slate-200/90 dark:border-slate-700/80');
      const head = createEl('div', 'flex items-center justify-between gap-2 px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70');
      head.appendChild(createEl('h3', 'text-xs font-semibold text-slate-800 dark:text-slate-100', title));
      if (action) head.appendChild(action);
      const body = createEl('div', 'px-3.5 py-1');
      card.append(head, body);
      content.appendChild(card);
      return body;
    };
    const line = (label: string, control: HTMLElement): { row: HTMLElement; labelEl: HTMLElement } => {
      const row = createEl('div', 'flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0');
      const labelEl = createEl('span', 'text-xs font-medium text-slate-700 dark:text-slate-200 truncate', label);
      row.append(labelEl, control);
      return { row, labelEl };
    };
    const textButton = (label: string, onClick: () => void): HTMLButtonElement => {
      const button = createEl('button', 'px-2 py-1 rounded-md text-[11px] font-semibold text-[#0f6858] dark:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer', label);
      button.type = 'button';
      button.addEventListener('click', onClick);
      return button;
    };

    const openings = view.pivots.filter((pivot) => pivot.role !== 'wheel-steer');
    if (openings.length > 0) {
      const allOpenBtn = textButton(
        openings.every((pivot) => pivot.value === pivot.limits[1]) ? 'Fechar tudo' : 'Abrir tudo',
        () => {
          const curView = registry.dispatch<PoseView>('pose.get').data;
          const curOpenings = curView?.pivots.filter((p) => p.role !== 'wheel-steer') ?? openings;
          const allOpen = curOpenings.every((pivot) => pivot.value === pivot.limits[1]);
          setPose({ pivots: Object.fromEntries(curOpenings.map((pivot) => [pivot.id, allOpen ? 0 : pivot.limits[1]])) });
        },
      );
      const body = section('Aberturas', allOpenBtn);
      const pivotSwitches = new Map<string, SwitchControl>();
      for (const pivot of openings) {
        const sw = createSwitch(`Abrir ${pivot.label}`, pivot.value !== 0, () => {
          const curView = registry.dispatch<PoseView>('pose.get').data;
          const curPivot = curView?.pivots.find((p) => p.id === pivot.id) ?? pivot;
          const isOpen = curPivot.value !== 0;
          setPose({ pivots: { [pivot.id]: isOpen ? 0 : pivot.limits[1] } });
          if (!isOpen) callbacks.onFocusPivot?.(pivot.id);
        });
        pivotSwitches.set(pivot.id, sw);
        const { row, labelEl } = line(pivot.label, sw.element);
        row.dataset['pivotRow'] = pivot.id;
        labelEl.classList.add('cursor-pointer', 'hover:text-[#0f6858]', 'dark:hover:text-teal-300');
        labelEl.addEventListener('click', () => callbacks.onFocusPivot?.(pivot.id));
        body.appendChild(row);
      }
      liveUpdaters.push(() => {
        const curView = registry.dispatch<PoseView>('pose.get').data;
        if (!curView) return;
        const curOpenings = curView.pivots.filter((p) => p.role !== 'wheel-steer');
        allOpenBtn.textContent = curOpenings.every((p) => p.value === p.limits[1]) ? 'Fechar tudo' : 'Abrir tudo';
        for (const p of curOpenings) pivotSwitches.get(p.id)?.setChecked(p.value !== 0);
      });
    }

    const motion = section('Movimento');
    const driveSwitch = createSwitch('Dar uma volta', view.pose.clip === 'drive', () => {
      const curView = registry.dispatch<PoseView>('pose.get').data;
      if (curView?.pose.clip === 'drive') return setPose({ clip: null });
      // Everything shuts before the car pulls away.
      const shut = Object.fromEntries((curView?.pivots ?? []).map((pivot) => [pivot.id, 0]));
      setPose({ clip: 'drive', wheelsSpinning: false, pivots: shut });
    });
    motion.appendChild(line('Dar uma volta', driveSwitch.element).row);
    liveUpdaters.push((snap) => driveSwitch.setChecked(snap.pose.clip === 'drive'));
    const loopSwitch = createSwitch('Repetir a volta em loop', view.pose.loops['drive'] === true, () => {
      const curView = registry.dispatch<PoseView>('pose.get').data;
      setPose({ loops: { drive: curView?.pose.loops['drive'] !== true } });
    });
    motion.appendChild(line('Repetir em loop', loopSwitch.element).row);
    liveUpdaters.push((snap) => loopSwitch.setChecked(snap.pose.loops['drive'] === true));

    const wheels = section('Rodas');
    const steer = view.pivots.filter((pivot) => pivot.role === 'wheel-steer');
    const first = steer[0];
    if (first) {
      const range = createEl('input', 'w-36 cursor-pointer');
      range.type = 'range';
      range.min = String(first.limits[0]);
      range.max = String(first.limits[1]);
      range.step = '1';
      range.value = String(first.value);
      range.setAttribute('aria-label', 'Esterço das rodas dianteiras em graus');
      range.setAttribute('aria-valuetext', `${first.value} graus`);
      const steerLine = line(`Esterço (${first.value}°)`, range);
      range.addEventListener('input', () => {
        steerLine.labelEl.textContent = `Esterço (${range.value}°)`;
      });
      range.addEventListener('change', () => setPose({ pivots: Object.fromEntries(steer.map((pivot) => [pivot.id, Number(range.value)])) }));
      wheels.appendChild(steerLine.row);
      liveUpdaters.push(() => {
        const curView = registry.dispatch<PoseView>('pose.get').data;
        const curSteer = curView?.pivots.find((p) => p.role === 'wheel-steer');
        if (!curSteer) return;
        if (document.activeElement !== range) range.value = String(curSteer.value);
        steerLine.labelEl.textContent = `Esterço (${curSteer.value}°)`;
        range.setAttribute('aria-valuetext', `${curSteer.value} graus`);
      });
    }
    const spinSwitch = createSwitch('Girar rodas', view.pose.wheelsSpinning, () => {
      const curView = registry.dispatch<PoseView>('pose.get').data;
      setPose({ wheelsSpinning: !(curView?.pose.wheelsSpinning ?? false) });
    });
    wheels.appendChild(line('Girar rodas', spinSwitch.element).row);
    liveUpdaters.push((snap) => spinSwitch.setChecked(snap.pose.wheelsSpinning));

    const lights = section('Luzes');
    const left = view.lights.find((channel) => channel.id === 'indicator-left');
    const right = view.lights.find((channel) => channel.id === 'indicator-right');
    let hazardSwitch: SwitchControl | null = null;
    if (left && right) {
      hazardSwitch = createSwitch('Pisca-alerta', left.on && right.on, () => {
        const curView = registry.dispatch<PoseView>('pose.get').data;
        const l = curView?.lights.find((c) => c.id === 'indicator-left');
        const r = curView?.lights.find((c) => c.id === 'indicator-right');
        const haz = Boolean(l?.on && r?.on);
        setPose({ lights: { 'indicator-left': !haz, 'indicator-right': !haz } });
      });
      lights.appendChild(line('Pisca-alerta', hazardSwitch.element).row);
    }
    const lightSwitches = new Map<string, SwitchControl>();
    for (const channel of view.lights) {
      const sw = createSwitch(channel.label, channel.on, () => {
        const curView = registry.dispatch<PoseView>('pose.get').data;
        const curCh = curView?.lights.find((c) => c.id === channel.id);
        setPose({ lights: { [channel.id]: !(curCh?.on ?? false) } });
      });
      lightSwitches.set(channel.id, sw);
      lights.appendChild(line(channel.label, sw.element).row);
    }
    liveUpdaters.push(() => {
      const curView = registry.dispatch<PoseView>('pose.get').data;
      if (!curView) return;
      const l = curView.lights.find((c) => c.id === 'indicator-left');
      const r = curView.lights.find((c) => c.id === 'indicator-right');
      if (hazardSwitch && l && r) hazardSwitch.setChecked(l.on && r.on);
      for (const ch of curView.lights) lightSwitches.get(ch.id)?.setChecked(ch.on);
    });

    const footer = createEl('div', 'flex justify-end');
    footer.appendChild(textButton('Restaurar pose', () => void registry.dispatch('pose.reset')));
    content.appendChild(footer);
  };

  // ---- models tab -------------------------------------------------------------------------------------------
  const renderModels = (description: FamilyDescription, current: SessionSnapshot): void => {
    const familySection = createEl('section', 'space-y-2');
    const familyLabel = createEl('label', 'block text-xs font-semibold text-slate-700 dark:text-slate-300', 'Categoria');
    familyLabel.htmlFor = 'vehiclecraft-family-select';
    const selectWrap = createEl('div', 'relative');
    const selectIcon = createEl('span', 'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0f6858] dark:text-teal-400');
    selectIcon.appendChild(createIcon(Layers, 15));
    const select = createEl('select', 'w-full appearance-none pl-9 pr-9 py-2.5 text-[13px] font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 transition-colors cursor-pointer');
    select.id = 'vehiclecraft-family-select';
    for (const category of VEHICLE_CATEGORIES) {
      const group = document.createElement('optgroup');
      group.label = category.label;
      for (const entry of VEHICLE_CATALOG.filter((candidate) => candidate.category === category.id)) {
        const option = createEl('option', '', entry.implemented ? entry.label : `${entry.label} (planejado, ${entry.priority})`);
        option.value = entry.id;
        option.disabled = !entry.implemented;
        option.selected = entry.id === current.recipe.generatorId;
        group.appendChild(option);
      }
      select.appendChild(group);
    }
    select.addEventListener('change', () => {
      if (select.value !== (snapshot ?? current).recipe.generatorId) registry.dispatch('recipe.create', { familyId: select.value });
    });
    const chevron = createEl('span', 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500');
    chevron.appendChild(createIcon(ChevronDown, 15));
    selectWrap.append(selectIcon, select, chevron);
    familySection.append(familyLabel, selectWrap);
    content.appendChild(familySection);

    const presetSection = createEl('section', 'space-y-2.5');
    const presetHead = createEl('div', 'flex items-center justify-between');
    const countLabel = createEl('span', 'text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums', `${description.presets.length} de ${description.presets.length} disponíveis`);
    presetHead.append(createEl('h3', 'text-xs font-semibold text-slate-700 dark:text-slate-300', 'Modelos prontos'), countLabel);

    const filterRow = createEl('div', 'flex flex-wrap gap-1.5');
    filterRow.setAttribute('role', 'group');
    filterRow.setAttribute('aria-label', 'Filtrar modelos prontos');
    const filterButtons = new Map<PresetFilterId, HTMLButtonElement>();
    for (const filter of PRESET_FILTERS) {
      const btn = createEl('button', '', filter.label);
      btn.type = 'button';
      btn.dataset['presetFilter'] = filter.id;
      btn.addEventListener('click', () => {
        activePresetFilter = filter.id;
        syncPresetFilter();
      });
      filterRow.appendChild(btn);
      filterButtons.set(filter.id, btn);
    }

    const grid = createEl('div', 'grid grid-cols-[repeat(auto-fill,minmax(152px,1fr))] gap-2.5');
    const emptyState = createEl(
      'div',
      'hidden flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#191f2b] px-4 py-6 text-center',
    );
    const emptyMessage = createEl('p', 'text-xs font-medium text-slate-600 dark:text-slate-300', 'Nenhum modelo encontrado.');
    const clearSearchButton = createEl(
      'button',
      'px-3 py-1.5 rounded-lg bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer',
      'Limpar busca',
    );
    clearSearchButton.type = 'button';
    clearSearchButton.addEventListener('click', () => {
      activePresetFilter = 'all';
      searchQuery = '';
      callbacks.onClearSearch?.();
      syncPresetFilter();
    });
    emptyState.append(emptyMessage, clearSearchButton);

    const presetCards: { id: string; category: string | undefined; locked: boolean; card: HTMLButtonElement; stage: HTMLElement; check: HTMLElement; title: HTMLElement; desc: HTMLElement }[] = [];
    for (const preset of description.presets) {
      const card = createEl('button', '');
      card.type = 'button';
      card.dataset['presetId'] = preset.id;
      const stage = createEl('div', '');
      stage.dataset['thumbKey'] = preset.id;
      const url = presetThumbs.get(preset.id);
      if (url) {
        const image = createEl('img', 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105');
        image.src = url;
        image.alt = preset.label;
        stage.appendChild(image);
      } else {
        stage.appendChild(createEl('div', 'w-8 h-8 rounded-lg bg-slate-200/70 dark:bg-slate-700/40 animate-pulse'));
      }
      const check = createEl('span', 'hidden absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white items-center justify-center shadow-xs');
      check.appendChild(createIcon(Check, 12));
      stage.appendChild(check);
      const locked = preset.calibrating === true;
      if (locked) {
        const lock = createEl('span', 'absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-800/80 text-white text-[10px] font-medium');
        lock.append(createIcon(Lock, 10), createEl('span', '', 'Em calibração'));
        stage.appendChild(lock);
        card.disabled = true;
        card.title = 'Em calibração: ainda longe do carro real, bloqueado por enquanto.';
      }
      const meta = createEl('div', 'px-2.5 py-2 flex-1 flex flex-col justify-start');
      const title = createEl('div', '', preset.label);
      const desc = createEl('div', '', preset.description);
      meta.append(title, desc);
      card.append(stage, meta);
      if (!locked) card.addEventListener('click', () => registry.dispatch('preset.apply', { presetId: preset.id }));
      grid.appendChild(card);
      presetCards.push({ id: preset.id, category: preset.category, locked, card, stage, check, title, desc });
    }

    const syncPresetFilter = (): void => {
      const activeSpec = PRESET_FILTERS.find((f) => f.id === activePresetFilter) ?? PRESET_FILTERS[0]!;
      const queryMatched = new Set(filterPresetsByQuery(description.presets, searchQuery).map((preset) => preset.id));
      for (const [id, btn] of filterButtons) {
        const selected = id === activePresetFilter;
        btn.className = `px-3 py-1 rounded-full border text-[11px] cursor-pointer transition-colors ${selected ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200 font-semibold' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] text-slate-600 dark:text-slate-300 font-medium hover:border-slate-300 dark:hover:border-slate-600'}`;
        btn.setAttribute('aria-pressed', String(selected));
      }
      let visibleCount = 0;
      for (const item of presetCards) {
        const shown = activeSpec.match(item.category) && queryMatched.has(item.id);
        item.card.classList.toggle('hidden', !shown);
        item.card.classList.toggle('flex', shown);
        if (shown) visibleCount += 1;
      }
      countLabel.textContent = `${visibleCount} de ${description.presets.length} disponíveis`;
      grid.classList.toggle('hidden', visibleCount === 0);
      emptyState.classList.toggle('hidden', visibleCount > 0);
      emptyState.classList.toggle('flex', visibleCount === 0);
      if (visibleCount === 0) {
        emptyMessage.textContent = searchQuery.trim()
          ? `Nenhum modelo encontrado para "${searchQuery.trim()}".`
          : 'Nenhum modelo encontrado nesta categoria.';
      }
    };
    refreshPresetFilter = syncPresetFilter;

    const syncPresets = (snap: SessionSnapshot): void => {
      for (const item of presetCards) {
        const active = snap.recipe.presetId === item.id;
        const hidden = item.card.classList.contains('hidden');
        item.card.className = `group text-left rounded-xl border overflow-hidden transition-all duration-150 ${hidden ? 'hidden' : 'flex'} flex-col ${item.locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${active ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20' : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'}`;
        item.card.setAttribute('aria-pressed', String(active));
        item.stage.className = `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 ${active ? 'bg-[#dfeee9] dark:bg-[#132927]' : 'bg-[#f1f5f9] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]'}`;
        item.check.classList.toggle('hidden', !active);
        item.check.classList.toggle('flex', active);
        item.title.className = `text-[12.5px] font-semibold leading-snug line-clamp-1 ${active ? 'text-[#0b4f43] dark:text-teal-200' : 'text-slate-800 dark:text-slate-100'}`;
        item.desc.className = `text-[11px] leading-snug mt-0.5 line-clamp-3 ${active ? 'text-[#1e5248] dark:text-teal-200/90' : 'text-slate-600 dark:text-slate-400'}`;
      }
      syncPresetFilter();
    };
    syncPresets(current);
    liveUpdaters.push((snap) => syncPresets(snap));
    presetSection.append(presetHead, filterRow, grid, emptyState);
    content.appendChild(presetSection);

    // Seed + LOD card
    const seedCard = createEl('section', 'rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]');
    const seedHead = createEl('button', 'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer');
    seedHead.type = 'button';
    seedHead.setAttribute('aria-expanded', String(seedOpen));
    const seedText = createEl('div', 'min-w-0');
    const seedSummary = createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate', `${current.recipe.seed} · LOD${current.recipe.lod}`);
    seedText.append(createEl('div', 'text-xs font-semibold text-slate-800 dark:text-slate-100', 'Semente e nível de detalhe'), seedSummary);
    seedHead.append(seedText, createIcon(seedOpen ? ChevronDown : ChevronRight, 13));
    seedHead.addEventListener('click', () => {
      seedOpen = !seedOpen;
      renderedStructure = '';
      syncPanel();
    });
    seedCard.appendChild(seedHead);
    let seedInput: HTMLInputElement | null = null;
    const lodButtons: { lod: number; btn: HTMLButtonElement }[] = [];
    if (seedOpen) {
      const body = createEl('div', 'px-3.5 py-3 space-y-3');
      const seedRow = createEl('div', 'flex items-center gap-1.5');
      seedInput = createEl('input', 'flex-1 px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:border-[#0f6858] dark:focus:border-teal-400');
      seedInput.value = current.recipe.seed;
      seedInput.setAttribute('aria-label', 'Semente (seed)');
      seedInput.addEventListener('change', () => {
        if (seedInput) registry.dispatch('recipe.patch', { seed: seedInput.value });
      });
      const copy = createEl('button', ROW_BUTTON);
      copy.type = 'button';
      copy.setAttribute('aria-label', 'Copiar semente');
      copy.appendChild(createIcon(Copy, 13));
      copy.addEventListener('click', () => {
        void navigator.clipboard?.writeText((snapshot ?? current).recipe.seed);
        callbacks.onFeedback('Semente copiada');
      });
      seedRow.append(seedInput, copy);
      const lodWrap = createEl('div', 'space-y-1.5');
      lodWrap.appendChild(createEl('div', 'text-[11px] font-semibold text-slate-600 dark:text-slate-400', 'Nível de detalhe (LOD)'));
      const lodGrid = createEl('div', 'grid grid-cols-3 gap-1.5');
      lodGrid.setAttribute('role', 'radiogroup');
      lodGrid.setAttribute('aria-label', 'Nível de detalhe (LOD)');
      for (const option of LOD_OPTIONS) {
        const button = createEl('button', '');
        button.type = 'button';
        button.setAttribute('role', 'radio');
        button.append(createEl('div', 'text-[11px] font-mono font-semibold', option.label), createEl('div', 'text-[10px] opacity-75', option.hint));
        button.addEventListener('click', () => registry.dispatch('recipe.patch', { lod: option.lod }));
        lodGrid.appendChild(button);
        lodButtons.push({ lod: option.lod, btn: button });
      }
      lodWrap.appendChild(lodGrid);
      body.append(seedRow, lodWrap);
      seedCard.appendChild(body);
    }
    const syncSeed = (snap: SessionSnapshot): void => {
      seedSummary.textContent = `${snap.recipe.seed} · LOD${snap.recipe.lod}`;
      if (seedInput && document.activeElement !== seedInput) seedInput.value = snap.recipe.seed;
      for (const item of lodButtons) {
        const selected = snap.recipe.lod === item.lod;
        item.btn.className = `px-2 py-1.5 rounded-lg border text-center cursor-pointer transition-colors ${selected ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300'}`;
        item.btn.setAttribute('aria-checked', String(selected));
      }
    };
    syncSeed(current);
    liveUpdaters.push((snap) => syncSeed(snap));
    content.appendChild(seedCard);
  };

  const renderTechnical = (current: SessionSnapshot): void => {
    const card = createEl('section', 'rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]');
    const head = createEl('button', 'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(technicalOpen));
    const text = createEl('div', 'min-w-0');
    text.append(createEl('div', 'text-xs font-semibold text-slate-700 dark:text-slate-200', 'Inspeção técnica e peças'), createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400', 'Dimensões, pivôs, sockets e peças'));
    head.append(text, createIcon(technicalOpen ? ChevronDown : ChevronRight, 13));
    head.addEventListener('click', () => {
      technicalOpen = !technicalOpen;
      renderedStructure = '';
      syncPanel();
    });
    card.appendChild(head);
    if (technicalOpen) {
      const body = createEl('div', 'px-3.5 py-3 space-y-2');
      const fillTech = (snap: SessionSnapshot): void => {
        const asset = snap.asset;
        body.replaceChildren();
        const stat = (name: string, value: string): HTMLElement => {
          const line = createEl('div', 'flex items-center justify-between gap-2 text-[11px]');
          line.append(createEl('span', 'text-slate-500 dark:text-slate-400', name), createEl('span', 'font-mono tabular-nums text-slate-700 dark:text-slate-200', value));
          return line;
        };
        const [width, height, length] = asset.metadata.dimensions;
        body.append(
          stat('Largura × altura × comprimento', `${width.toFixed(2)} × ${height.toFixed(2)} × ${length.toFixed(2)} m`),
          stat('Triângulos / orçamento', `${asset.metrics.triangleCount.toLocaleString('pt-BR')} / ${asset.metadata.triangleBudget.toLocaleString('pt-BR')}`),
          stat('Pivôs / sockets (ocupados)', `${asset.metadata.pivots.length} / ${asset.metadata.sockets.length} (${asset.metadata.sockets.filter((socket) => socket.occupied).length})`),
          stat('Materiais / draw calls', `${asset.metrics.materialCount} / ${asset.metrics.estimatedDrawCalls}`),
          stat('Módulos', asset.metadata.modules.map((module) => `${module.id}@${module.version}`).join(' · ')),
        );
        const list = createEl('div', 'space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-44 overflow-y-auto studio-scroll pr-0.5');
        list.appendChild(createEl('div', 'text-[11px] font-semibold text-slate-700 dark:text-slate-300', `Peças modulares (${asset.parts.length})`));
        for (const part of asset.parts) {
          const line = createEl('div', 'flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/50');
          const left = createEl('div', 'min-w-0');
          left.append(createEl('div', 'text-[11.5px] font-medium truncate text-slate-800 dark:text-slate-100', part.label), createEl('div', 'text-[10px] font-mono text-slate-400 truncate', `${part.partId} · ${part.ownerModule}`));
          line.append(left, createEl('span', 'text-[10px] font-mono tabular-nums text-slate-500', `${part.mesh.indices.length / 3}△`));
          list.appendChild(line);
        }
        body.appendChild(list);
      };
      fillTech(current);
      liveUpdaters.push((snap) => fillTech(snap));
      card.appendChild(body);
    }
    content.appendChild(card);
  };

  const focusParameter = (key: string): void => {
    const description = describe();
    const definition = description?.parameters.find((param) => param.key === key && param.visible);
    if (!definition) return;
    activeTab = PARAMETER_GROUP_TABS[definition.group];
    collapsed.delete(definition.group);
    renderedStructure = '';
    syncPanel();
    const row = content.querySelector<HTMLElement>(`[data-param-row="${CSS.escape(key)}"]`);
    if (row) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      row.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      row.classList.remove('studio-focus-flash');
      void row.offsetWidth;
      row.classList.add('studio-focus-flash');
      const control = row.querySelector<HTMLElement>(
        'input, button[role="radio"][tabindex="0"], button[role="radio"], button[role="switch"], select',
      );
      control?.focus({ preventScroll: true });
    }
    callbacks.onFocusParameter?.(key);
  };

  const renderBanner = (): void => {
    const blocking = errors.filter((diagnostic) => diagnostic.severity === 'error');
    const notes = (snapshot?.diagnostics ?? []).filter((diagnostic) => diagnostic.severity !== 'error');
    if (blocking.length > 0) {
      const banner = createEl('div', 'rounded-xl border-2 border-red-300 dark:border-red-500/60 bg-red-50/80 dark:bg-red-950/30 p-3 space-y-2');
      banner.setAttribute('role', 'alert');
      const title = createEl('div', 'flex items-center gap-2 text-xs font-bold text-red-800 dark:text-red-200');
      title.append(createIcon(TriangleAlert, 14), createEl('span', '', 'Esta combinação não pôde ser aplicada. O último veículo válido foi mantido.'));
      banner.appendChild(title);
      for (const diagnostic of blocking) {
        const item = createEl('div', 'space-y-1 pl-6');
        item.appendChild(createEl('p', 'text-xs text-red-900 dark:text-red-100', diagnostic.message));
        if (diagnostic.hint) {
          const hint = createEl('p', 'text-[11px] text-red-800/90 dark:text-red-100/90 bg-white/75 dark:bg-red-950/60 border border-red-200/80 dark:border-red-800/70 rounded-lg px-2.5 py-1.5 leading-snug');
          hint.append(createEl('strong', 'font-semibold', 'Como resolver: '), document.createTextNode(diagnostic.hint));
          item.appendChild(hint);
        }
        banner.appendChild(item);
      }
      content.appendChild(banner);
    }
    for (const note of notes) {
      const tone = note.severity === 'warning' ? 'border-amber-300 bg-amber-50/70 text-amber-900 dark:bg-amber-950/25 dark:text-amber-100 dark:border-amber-500/40' : 'border-slate-200 bg-slate-50 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700';
      const text = note.hint ? `${note.message} ${note.hint}` : note.message;
      if (FOCUSABLE_WARNING_CODES.has(note.code)) {
        const target = pathKey(note.path);
        const link = createEl('button', `block w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-[11px] leading-snug transition-colors hover:brightness-95 ${tone}`);
        link.type = 'button';
        link.dataset['warningCode'] = note.code;
        link.append(document.createTextNode(`${text} `), createEl('strong', 'font-semibold underline underline-offset-2', 'Ir ao controle'));
        link.addEventListener('click', () => focusParameter(target));
        content.appendChild(link);
        continue;
      }
      const line = createEl('div', `rounded-xl border px-3 py-2 text-[11px] leading-snug ${tone}`);
      line.setAttribute('role', 'status');
      line.textContent = text;
      content.appendChild(line);
    }
  };

  // ---- "Ficha técnica" card at the end of the Chassi tab ------------------------------------------------------------
  const HEADLINE_DELAY_MILLISECONDS = 200;
  let headlineTimer: number | undefined;
  /** Last full reading (with the straight-line run) and the recipe it belongs to, so a rebuild repaints it at once. */
  let headlineCache: { readonly key: string; readonly view: PhysicsDescription } | null = null;
  const renderTechSheetCard = (): void => {
    const card = createEl('section', 'rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] border-slate-200/90 dark:border-slate-700/80');
    const head = createEl('div', 'px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70');
    head.appendChild(createEl('h3', 'text-xs font-semibold text-slate-800 dark:text-slate-100', 'Ficha técnica'));
    const body = createEl('div', 'px-3.5 py-3 space-y-3');
    const numbers = createEl('dl', 'grid grid-cols-2 gap-x-3 gap-y-2');
    const paintNumbers = (view: PhysicsDescription | null): void => {
      numbers.replaceChildren();
      if (!view) return;
      for (const headline of headlineNumbersOf(view)) {
        const item = createEl('div', 'min-w-0');
        item.append(createEl('dt', 'text-[10.5px] font-medium text-slate-500 dark:text-slate-400', headline.label), createEl('dd', 'font-mono text-[13px] tabular-nums text-slate-900 dark:text-slate-100', headline.text));
        numbers.appendChild(item);
      }
    };
    const refreshNumbers = (snap: SessionSnapshot): void => {
      const key = `${snap.recipe.generatorId}:${JSON.stringify(snap.recipe.parameters)}`;
      if (headlineCache?.key === key) {
        paintNumbers(headlineCache.view);
        return;
      }
      paintNumbers(physicsView);
      window.clearTimeout(headlineTimer);
      // The straight-line run is the costly part, so it waits until the sliders stop moving.
      headlineTimer = window.setTimeout(() => {
        const result = registry.dispatch<PhysicsDescription>('physics.describe', {});
        if (!result.ok || !result.data) return;
        headlineCache = { key, view: result.data };
        paintNumbers(result.data);
      }, HEADLINE_DELAY_MILLISECONDS);
    };
    refreshNumbers(snapshot ?? agent.getSnapshot());
    liveUpdaters.push((snap) => refreshNumbers(snap));
    body.append(numbers, createEl('p', 'text-[11px] text-slate-500 dark:text-slate-400', 'Valores derivados da receita atual. 0–100 e velocidade máxima são simulações, não medições.'));
    if (callbacks.onOpenTechSheet) {
      const open = createEl('button', 'w-full px-3 py-2 rounded-lg border border-[#0f6858] dark:border-teal-400 text-xs font-semibold text-[#0f6858] dark:text-teal-300 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/35 transition-colors cursor-pointer', 'Ver ficha técnica');
      open.type = 'button';
      open.addEventListener('click', () => callbacks.onOpenTechSheet?.(open));
      body.appendChild(open);
    }
    card.append(head, body);
    content.appendChild(card);
  };

  const restoreFocus = (before: Element | null): void => {
    if (!(before instanceof HTMLElement)) return;
    const row = before.closest<HTMLElement>('[data-param-row]')?.dataset['paramRow'];
    if (!row) return;
    const scope = content.querySelector<HTMLElement>(`[data-param-row="${CSS.escape(row)}"]`);
    const selector = before.dataset['value'] ? `[data-value="${CSS.escape(before.dataset['value'])}"]` : before.id ? `#${CSS.escape(before.id)}` : before.getAttribute('aria-label') ? `[aria-label="${CSS.escape(before.getAttribute('aria-label') ?? '')}"]` : null;
    if (scope && selector) scope.querySelector<HTMLElement>(selector)?.focus();
  };

  const syncPanel = (): void => {
    if (!snapshot) return;
    const description = describe();
    syncTabs();
    subtitle.textContent = 'Configuração e Modelos do Veículo';
    if (!description) return;

    physicsView = activeTab === 'dynamics' ? (registry.dispatch<PhysicsDescription>('physics.describe', { includePerformance: false }).data ?? null) : null;
    const nextStructure = computeStructureSignature(description, snapshot);
    if (nextStructure === renderedStructure && liveUpdaters.length > 0) {
      // Zero-flicker fast path: update every mounted control in place without touching the DOM tree!
      for (const updater of liveUpdaters) updater(snapshot, description);
      callbacks.onRendered();
      return;
    }

    // Full structural rebuild (only when switching tabs, family, visibility, collapse state, or error state)
    window.clearTimeout(headlineTimer);
    const scrollTop = content.scrollTop;
    const focused = document.activeElement;
    grids = new Map();
    liveUpdaters = [];
    refreshPresetFilter = null;
    content.replaceChildren();
    renderBanner();
    if (activeTab === 'models') renderModels(description, snapshot);
    else if (activeTab === 'animation') renderAnimation();
    else {
      const rendered = renderSections(TAB_GROUPS[activeTab], description, snapshot);
      if (activeTab === 'appearance') renderTechnical(snapshot);
      if (activeTab === 'dynamics') {
        if (rendered === 0) content.appendChild(createEl('p', 'text-xs text-slate-500 dark:text-slate-400', 'Esta família ainda não tem chassi configurável.'));
        else renderTechSheetCard();
      }
    }
    renderedStructure = nextStructure;
    content.scrollTop = scrollTop;
    restoreFocus(focused);
    callbacks.onRendered();
  };

  return {
    element: root,
    listPartCards() {
      const cards: { key: string; value: string }[] = [];
      for (const [key, grid] of grids) for (const value of grid.values) cards.push({ key, value });
      return cards;
    },
    update(next, nextErrors) {
      snapshot = next;
      errors = nextErrors;
      syncPanel();
    },
    setSearchQuery(query) {
      searchQuery = query;
      if (activeTab === 'models') refreshPresetFilter?.();
    },
    focusParameterInPanel: focusParameter,
    setPresetThumbnail(presetId, dataUrl) {
      presetThumbs.set(presetId, dataUrl);
      const stage = content.querySelector<HTMLElement>(`[data-thumb-key="${CSS.escape(presetId)}"]`);
      if (!stage) return;
      stage.querySelector('.animate-pulse')?.remove();
      const existing = stage.querySelector('img');
      if (existing) {
        if (existing.src !== dataUrl) existing.src = dataUrl;
        return;
      }
      const image = createEl('img', 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105');
      image.src = dataUrl;
      image.alt = '';
      stage.insertBefore(image, stage.firstChild);
    },
    setPartThumbnail(key, value, dataUrl) {
      lastPartThumbs.set(`${key}::${value}`, dataUrl);
      grids.get(key)?.setThumbnail(value, dataUrl);
    },
  };
}
