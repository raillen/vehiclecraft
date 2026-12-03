// "Personalização" panel, laid out like PropCraft's parameter inspector: header, 4 tabs, collapsible section
// cards with randomize/lock, rows with lock/reset. Differences required by this project: choices of a vehicle
// PART are card grids with thumbnails (never dropdowns) and sections follow the schema owner layer groups.
// The panel is a pure client of the command registry.
import {
  Check, ChevronDown, ChevronRight, Copy, Layers, Lock, LockOpen, Palette, Play, RotateCcw, Ruler, Shuffle, SlidersHorizontal, TriangleAlert, Wrench, X,
  type IconNode,
} from 'lucide';
import type { SessionSnapshot, StudioAgent } from '../agent/commands';
import { VEHICLE_CATALOG, VEHICLE_CATEGORIES } from '../model/catalog';
import type { Diagnostic } from '../model/assets/contract';
import { PARAMETER_GROUPS, type ParameterDefinition, type ParameterGroupId, type PartChoice } from '../model/assets/parameter-schema';
import type { VehiclePreset } from '../model/presets';
import { createEl, createIcon } from './dom';
import { createPartCardGrid, type PartCardGrid } from './part-card-grid';

type Described<T> = T extends unknown ? Omit<T, 'visibleWhen'> & { readonly visible: boolean } : never;
type DescribedParameter = Described<ParameterDefinition>;

interface FamilyDescription {
  readonly id: string;
  readonly label: string;
  readonly parameters: readonly DescribedParameter[];
  readonly presets: readonly VehiclePreset[];
}

export type InspectorTabId = 'models' | 'geometry' | 'structure' | 'appearance' | 'animation';

const TABS: readonly { id: InspectorTabId; label: string; icon: IconNode }[] = [
  { id: 'models', label: 'Modelos', icon: Layers },
  { id: 'geometry', label: 'Geometria', icon: Ruler },
  { id: 'structure', label: 'Estrutura', icon: Wrench },
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'animation', label: 'Animação', icon: Play },
];

const TAB_GROUPS: Readonly<Record<Exclude<InspectorTabId, 'models' | 'animation'>, readonly ParameterGroupId[]>> = {
  geometry: ['dimensions', 'body'],
  structure: ['wheels', 'lights', 'glazing', 'powertrain', 'details'],
  appearance: ['materials', 'wear', 'universal', 'export'],
};

export interface InspectorCallbacks {
  readonly onFeedback: (message: string) => void;
  readonly onClosePanel?: () => void;
  /** Cached card thumbnail, if the shell already rendered it. */
  readonly getCachedPartThumbnail: (key: string, value: string) => string | undefined;
  /** Called after every render, when the visible part cards may need thumbnails. */
  readonly onRendered: () => void;
}

export interface InspectorController {
  readonly element: HTMLElement;
  /** Every part card currently needed (key/value pairs) for the thumbnail queue. */
  listPartCards(): readonly { key: string; value: string }[];
  update(snapshot: SessionSnapshot, errors: readonly Diagnostic[]): void;
  setPresetThumbnail(presetId: string, dataUrl: string): void;
  setPartThumbnail(key: string, value: string, dataUrl: string): void;
}

const LOD_OPTIONS = [
  { lod: 0, label: 'LOD0', hint: 'Alto' },
  { lod: 1, label: 'LOD1', hint: 'Médio' },
  { lod: 2, label: 'LOD2', hint: 'Baixo' },
] as const;

const ROW_BUTTON = 'p-1 rounded-md transition-colors cursor-pointer text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
const LOCKED_BUTTON = 'p-1 rounded-md transition-colors cursor-pointer text-[#0f6858] dark:text-teal-300 bg-[#e6f4f0] dark:bg-teal-950/60';

interface PoseView {
  readonly pose: SessionSnapshot['pose'];
  readonly pivots: readonly { id: string; label: string; role: string; limits: readonly [number, number]; value: number }[];
  readonly lights: readonly { id: string; label: string; blinks: boolean; on: boolean }[];
}

/** Accessible on/off switch shared by boolean parameters and pose controls. */
function createSwitch(label: string, checked: boolean, onToggle: () => void): HTMLButtonElement {
  const toggle = createEl('button', `relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${checked ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`);
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-checked', String(checked));
  toggle.setAttribute('aria-label', label);
  toggle.appendChild(createEl('span', `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-1'}`));
  toggle.addEventListener('click', onToggle);
  return toggle;
}

function pathKey(path: string): string {
  return path.replace(/^parameters\./, '');
}

export function createInspector(agent: StudioAgent, callbacks: InspectorCallbacks): InspectorController {
  const { registry } = agent;
  const root = createEl('aside', 'flex flex-col h-full bg-white dark:bg-[#151a24] border-l border-slate-200/90 dark:border-slate-800/90 overflow-hidden select-none');
  root.setAttribute('aria-label', 'Personalização do veículo');

  let activeTab: InspectorTabId = 'models';
  let snapshot: SessionSnapshot | null = null;
  let errors: readonly Diagnostic[] = [];
  let seedOpen = false;
  let technicalOpen = false;
  const collapsed = new Set<string>();
  const presetThumbs = new Map<string, string>();
  let grids = new Map<string, PartCardGrid>();

  // Header
  const header = createEl('div', 'px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#151a24]');
  const headerLeft = createEl('div', 'flex items-center gap-3 min-w-0');
  const badge = createEl('span', 'w-9 h-9 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs');
  badge.appendChild(createIcon(SlidersHorizontal, 17));
  const titleWrap = createEl('div', 'min-w-0');
  const subtitle = createEl('p', 'text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5', 'Carregando…');
  titleWrap.append(createEl('h2', 'text-[14.5px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight', 'Personalização'), subtitle);
  headerLeft.append(badge, titleWrap);
  const headerActions = createEl('div', 'flex items-center gap-1 shrink-0');
  const resetAll = createEl('button', 'px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-1.5 transition-colors cursor-pointer');
  resetAll.type = 'button';
  resetAll.title = 'Restaurar parâmetros destravados para o padrão';
  resetAll.append(createIcon(RotateCcw, 13), createEl('span', '', 'Restaurar'));
  resetAll.addEventListener('click', () => {
    if (registry.dispatch('session.resetParameters').ok) callbacks.onFeedback('Parâmetros restaurados');
  });
  headerActions.appendChild(resetAll);
  if (callbacks.onClosePanel) {
    const close = createEl('button', 'lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer');
    close.type = 'button';
    close.setAttribute('aria-label', 'Fechar painel de personalização');
    close.appendChild(createIcon(X, 16));
    close.addEventListener('click', callbacks.onClosePanel);
    headerActions.appendChild(close);
  }
  header.append(headerLeft, headerActions);

  const tabBar = createEl('div', 'grid grid-cols-5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151a24] px-2 shrink-0');
  tabBar.setAttribute('role', 'tablist');
  tabBar.setAttribute('aria-label', 'Seções de personalização');
  const content = createEl('div', 'flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-4 bg-white dark:bg-[#151a24]');
  root.append(header, tabBar, content);

  const describe = (): FamilyDescription | null => {
    if (!snapshot) return null;
    const result = registry.dispatch<FamilyDescription>('family.describe', { familyId: snapshot.recipe.generatorId });
    return result.ok && result.data ? result.data : null;
  };

  const patch = (key: string, value: number | string | boolean): void => {
    registry.dispatch('recipe.patch', { parameters: { [key]: value } });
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

  // ---- parameter rows -------------------------------------------------------------------------------------
  const renderRow = (definition: DescribedParameter, current: SessionSnapshot, keys: ReturnType<typeof errorKeys>): HTMLElement => {
    const value = current.recipe.parameters[definition.key];
    const locked = current.recipe.lockedParameters.includes(definition.key);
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
      `text-xs truncate ${isPrimary ? 'font-semibold text-red-800 dark:text-red-200' : isRelated ? 'font-semibold text-red-700 dark:text-red-300' : 'font-medium text-slate-700 dark:text-slate-200'}`,
      definition.unit ? `${definition.label} (${definition.unit})` : definition.label,
    );
    label.title = definition.description;
    label.id = `${inputId}-label`;
    if (label instanceof HTMLLabelElement) label.htmlFor = inputId;
    const actions = createEl('div', 'flex items-center gap-0.5 shrink-0');
    const lock = createEl('button', locked ? LOCKED_BUTTON : ROW_BUTTON);
    lock.type = 'button';
    lock.setAttribute('aria-label', `${locked ? 'Destravar' : 'Travar'} ${definition.label}`);
    lock.setAttribute('aria-pressed', String(locked));
    lock.title = locked ? 'Travado durante randomização' : 'Travar parâmetro';
    lock.appendChild(createIcon(locked ? Lock : LockOpen, 12));
    lock.addEventListener('click', () => {
      const keysNow = current.recipe.lockedParameters;
      setLocks(locked ? keysNow.filter((key) => key !== definition.key) : [...keysNow, definition.key]);
    });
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
          { label: definition.label, choices: definition.choices as readonly (PartChoice & { readonly available?: boolean })[], onSelect: (next) => registry.dispatch('part.select', { key: definition.key, value: next }) },
          `${inputId}-label`,
        );
        grid.setSelected(String(value));
        grids.set(definition.key, grid);
        for (const choice of grid.values) {
          const cached = callbacks.getCachedPartThumbnail(definition.key, choice);
          if (cached) grid.setThumbnail(choice, cached);
        }
        row.appendChild(grid.element);
        break;
      }
      case 'float':
      case 'int': {
        const numeric = typeof value === 'number' ? value : definition.defaultValue;
        const wrap = createEl('div', 'flex items-center gap-2.5');
        const range = createEl('input', 'flex-1 cursor-pointer');
        range.type = 'range';
        range.min = String(definition.min);
        range.max = String(definition.max);
        range.step = String(definition.step);
        range.value = String(numeric);
        range.setAttribute('aria-label', `${definition.label} slider`);
        const number = createEl('input', `w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border rounded-lg text-slate-800 dark:text-slate-100 ${isPrimary ? 'border-red-500 dark:border-red-400' : 'border-slate-200 dark:border-slate-700 focus:border-[#0f6858] dark:focus:border-teal-400'}`);
        number.id = inputId;
        number.type = 'number';
        number.min = String(definition.min);
        number.max = String(definition.max);
        number.step = String(definition.step);
        number.value = String(numeric);
        if (isPrimary) number.setAttribute('aria-invalid', 'true');
        range.addEventListener('input', () => {
          number.value = range.value;
        });
        range.addEventListener('change', () => patch(definition.key, Number(range.value)));
        number.addEventListener('change', () => patch(definition.key, Number(number.value)));
        wrap.append(range, number);
        row.appendChild(wrap);
        break;
      }
      case 'bool': {
        const checked = value === true;
        const line = createEl('div', 'flex items-center justify-between gap-2');
        const toggle = createSwitch(definition.label, checked, () => patch(definition.key, !checked));
        toggle.id = inputId;
        line.append(createEl('span', 'text-[11px] text-slate-500 dark:text-slate-400', definition.description), toggle);
        row.appendChild(line);
        break;
      }
      case 'color': {
        const colorValue = typeof value === 'string' ? value : definition.defaultValue;
        const line = createEl('div', 'flex items-center gap-2');
        const picker = createEl('input', 'w-7 h-7 rounded-lg bg-transparent border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 shrink-0');
        picker.id = inputId;
        picker.type = 'color';
        picker.value = colorValue;
        picker.addEventListener('change', () => patch(definition.key, picker.value.toLowerCase()));
        const swatches = createEl('div', 'flex items-center gap-1.5 flex-wrap');
        for (const hex of definition.palette) {
          const matched = colorValue.toLowerCase() === hex.toLowerCase();
          const swatch = createEl('button', `w-5 h-5 rounded-md border cursor-pointer transition-transform ${matched ? 'border-[#0f6858] dark:border-teal-300 ring-2 ring-[#0f6858]/30 dark:ring-teal-400/35 scale-110' : 'border-slate-300 dark:border-slate-600 hover:scale-105'}`);
          swatch.type = 'button';
          swatch.style.backgroundColor = hex;
          swatch.setAttribute('aria-label', `Definir ${definition.label} para ${hex}`);
          swatch.addEventListener('click', () => patch(definition.key, hex));
          swatches.appendChild(swatch);
        }
        line.append(picker, swatches, createEl('span', 'ml-auto text-[11px] font-mono text-slate-400 dark:text-slate-500 uppercase', colorValue));
        row.appendChild(line);
        break;
      }
      case 'enum': {
        // Segmented radio group: not a part, but kept free of dropdowns for consistency.
        const group = createEl('div', 'flex flex-wrap gap-1.5');
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-labelledby', `${inputId}-label`);
        const choices = definition.choices;
        choices.forEach((choice, index) => {
          const selected = value === choice.value;
          const button = createEl('button', `px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${selected ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'}`, choice.label);
          button.type = 'button';
          button.setAttribute('role', 'radio');
          button.setAttribute('aria-checked', String(selected));
          button.tabIndex = selected ? 0 : -1;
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
        });
        row.appendChild(group);
        break;
      }
    }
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
      const allLocked = defs.every((definition) => current.recipe.lockedParameters.includes(definition.key));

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
        render();
      });
      const groupActions = createEl('div', 'flex items-center gap-1 shrink-0');
      const randomize = createEl('button', 'p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer');
      randomize.type = 'button';
      randomize.setAttribute('aria-label', `Aleatorizar grupo ${title}`);
      randomize.title = `Aleatorizar ${title}`;
      randomize.appendChild(createIcon(Shuffle, 12));
      randomize.addEventListener('click', () => registry.dispatch('recipe.randomize', { group: groupId }));
      const lockGroup = createEl('button', allLocked ? LOCKED_BUTTON : `${ROW_BUTTON} hover:bg-slate-200/60`);
      lockGroup.type = 'button';
      lockGroup.setAttribute('aria-label', `${allLocked ? 'Destravar' : 'Travar'} grupo ${title}`);
      lockGroup.setAttribute('aria-pressed', String(allLocked));
      lockGroup.appendChild(createIcon(allLocked ? Lock : LockOpen, 12));
      lockGroup.addEventListener('click', () => {
        const groupKeys = new Set(defs.map((definition) => definition.key));
        const rest = current.recipe.lockedParameters.filter((key) => !groupKeys.has(key));
        setLocks(allLocked ? rest : [...rest, ...groupKeys]);
      });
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
    const line = (label: string, control: HTMLElement): HTMLElement => {
      const row = createEl('div', 'flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0');
      row.append(createEl('span', 'text-xs font-medium text-slate-700 dark:text-slate-200 truncate', label), control);
      return row;
    };
    const textButton = (label: string, onClick: () => void): HTMLButtonElement => {
      const button = createEl('button', 'px-2 py-1 rounded-md text-[11px] font-semibold text-[#0f6858] dark:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer', label);
      button.type = 'button';
      button.addEventListener('click', onClick);
      return button;
    };

    const openings = view.pivots.filter((pivot) => pivot.role !== 'wheel-steer');
    if (openings.length > 0) {
      const allOpen = openings.every((pivot) => pivot.value === pivot.limits[1]);
      const body = section('Aberturas', textButton(allOpen ? 'Fechar tudo' : 'Abrir tudo', () => setPose({ pivots: Object.fromEntries(openings.map((pivot) => [pivot.id, allOpen ? 0 : pivot.limits[1]])) })));
      for (const pivot of openings) {
        const open = pivot.value !== 0;
        body.appendChild(line(pivot.label, createSwitch(`Abrir ${pivot.label}`, open, () => setPose({ pivots: { [pivot.id]: open ? 0 : pivot.limits[1] } }))));
      }
    }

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
      range.addEventListener('change', () => setPose({ pivots: Object.fromEntries(steer.map((pivot) => [pivot.id, Number(range.value)])) }));
      wheels.appendChild(line(`Esterço (${first.value}°)`, range));
    }
    wheels.appendChild(line('Girar rodas', createSwitch('Girar rodas', view.pose.wheelsSpinning, () => setPose({ wheelsSpinning: !view.pose.wheelsSpinning }))));

    const lights = section('Luzes');
    const left = view.lights.find((channel) => channel.id === 'indicator-left');
    const right = view.lights.find((channel) => channel.id === 'indicator-right');
    if (left && right) {
      const hazard = left.on && right.on;
      lights.appendChild(line('Pisca-alerta', createSwitch('Pisca-alerta', hazard, () => setPose({ lights: { 'indicator-left': !hazard, 'indicator-right': !hazard } }))));
    }
    for (const channel of view.lights) {
      lights.appendChild(line(channel.label, createSwitch(channel.label, channel.on, () => setPose({ lights: { [channel.id]: !channel.on } }))));
    }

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
      if (select.value !== current.recipe.generatorId) registry.dispatch('recipe.create', { familyId: select.value });
    });
    const chevron = createEl('span', 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500');
    chevron.appendChild(createIcon(ChevronDown, 15));
    selectWrap.append(selectIcon, select, chevron);
    familySection.append(familyLabel, selectWrap);
    content.appendChild(familySection);

    const presetSection = createEl('section', 'space-y-2.5');
    const presetHead = createEl('div', 'flex items-center justify-between');
    presetHead.append(createEl('h3', 'text-xs font-semibold text-slate-700 dark:text-slate-300', 'Modelos prontos'), createEl('span', 'text-[11px] text-slate-400 dark:text-slate-500 tabular-nums', `${description.presets.length} variações`));
    const grid = createEl('div', 'grid grid-cols-[repeat(auto-fill,minmax(152px,1fr))] gap-2.5');
    for (const preset of description.presets) {
      const active = current.recipe.presetId === preset.id;
      const card = createEl('button', `group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer ${active ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20' : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'}`);
      card.type = 'button';
      card.dataset['presetId'] = preset.id;
      card.setAttribute('aria-pressed', String(active));
      const stage = createEl('div', `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 ${active ? 'bg-[#dfeee9] dark:bg-[#132927]' : 'bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]'}`);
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
      if (active) {
        const check = createEl('span', 'absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white flex items-center justify-center shadow-xs');
        check.appendChild(createIcon(Check, 12));
        stage.appendChild(check);
      }
      const meta = createEl('div', 'px-2.5 py-2 flex-1 flex flex-col justify-start');
      meta.append(
        createEl('div', `text-[12.5px] font-semibold leading-snug line-clamp-1 ${active ? 'text-[#0b4f43] dark:text-teal-200' : 'text-slate-800 dark:text-slate-100'}`, preset.label),
        createEl('div', `text-[11px] leading-snug mt-0.5 line-clamp-2 ${active ? 'text-[#2b685d] dark:text-teal-300/80' : 'text-slate-500 dark:text-slate-400'}`, preset.description),
      );
      card.append(stage, meta);
      card.addEventListener('click', () => registry.dispatch('preset.apply', { presetId: preset.id }));
      grid.appendChild(card);
    }
    presetSection.append(presetHead, grid);
    content.appendChild(presetSection);

    // Seed + LOD card
    const seedCard = createEl('section', 'rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]');
    const seedHead = createEl('button', 'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer');
    seedHead.type = 'button';
    seedHead.setAttribute('aria-expanded', String(seedOpen));
    const seedText = createEl('div', 'min-w-0');
    seedText.append(createEl('div', 'text-xs font-semibold text-slate-800 dark:text-slate-100', 'Semente e nível de detalhe'), createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate', `${current.recipe.seed} · LOD${current.recipe.lod}`));
    seedHead.append(seedText, createIcon(seedOpen ? ChevronDown : ChevronRight, 13));
    seedHead.addEventListener('click', () => {
      seedOpen = !seedOpen;
      render();
    });
    seedCard.appendChild(seedHead);
    if (seedOpen) {
      const body = createEl('div', 'px-3.5 py-3 space-y-3');
      const seedRow = createEl('div', 'flex items-center gap-1.5');
      const seedInput = createEl('input', 'flex-1 px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:border-[#0f6858] dark:focus:border-teal-400');
      seedInput.value = current.recipe.seed;
      seedInput.setAttribute('aria-label', 'Semente (seed)');
      seedInput.addEventListener('change', () => registry.dispatch('recipe.patch', { seed: seedInput.value }));
      const copy = createEl('button', ROW_BUTTON);
      copy.type = 'button';
      copy.setAttribute('aria-label', 'Copiar semente');
      copy.appendChild(createIcon(Copy, 13));
      copy.addEventListener('click', () => {
        void navigator.clipboard?.writeText(current.recipe.seed);
        callbacks.onFeedback('Semente copiada');
      });
      seedRow.append(seedInput, copy);
      const lodWrap = createEl('div', 'space-y-1.5');
      lodWrap.appendChild(createEl('div', 'text-[11px] font-semibold text-slate-600 dark:text-slate-400', 'Nível de detalhe (LOD)'));
      const lodGrid = createEl('div', 'grid grid-cols-3 gap-1.5');
      lodGrid.setAttribute('role', 'radiogroup');
      lodGrid.setAttribute('aria-label', 'Nível de detalhe (LOD)');
      for (const option of LOD_OPTIONS) {
        const selected = current.recipe.lod === option.lod;
        const button = createEl('button', `px-2 py-1.5 rounded-lg border text-center cursor-pointer transition-colors ${selected ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300'}`);
        button.type = 'button';
        button.setAttribute('role', 'radio');
        button.setAttribute('aria-checked', String(selected));
        button.append(createEl('div', 'text-[11px] font-mono font-semibold', option.label), createEl('div', 'text-[10px] opacity-75', option.hint));
        button.addEventListener('click', () => registry.dispatch('recipe.patch', { lod: option.lod }));
        lodGrid.appendChild(button);
      }
      lodWrap.appendChild(lodGrid);
      body.append(seedRow, lodWrap);
      seedCard.appendChild(body);
    }
    content.appendChild(seedCard);
  };

  const renderTechnical = (current: SessionSnapshot): void => {
    const asset = current.asset;
    const card = createEl('section', 'rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]');
    const head = createEl('button', 'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(technicalOpen));
    const text = createEl('div', 'min-w-0');
    text.append(createEl('div', 'text-xs font-semibold text-slate-700 dark:text-slate-200', 'Inspeção técnica e peças'), createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400', 'Dimensões, pivôs, sockets e peças'));
    head.append(text, createIcon(technicalOpen ? ChevronDown : ChevronRight, 13));
    head.addEventListener('click', () => {
      technicalOpen = !technicalOpen;
      render();
    });
    card.appendChild(head);
    if (technicalOpen) {
      const body = createEl('div', 'px-3.5 py-3 space-y-2');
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
      card.appendChild(body);
    }
    content.appendChild(card);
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
      const line = createEl('div', `rounded-xl border px-3 py-2 text-[11px] leading-snug ${note.severity === 'warning' ? 'border-amber-300 bg-amber-50/70 text-amber-900 dark:bg-amber-950/25 dark:text-amber-100 dark:border-amber-500/40' : 'border-slate-200 bg-slate-50 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700'}`);
      line.setAttribute('role', 'status');
      line.textContent = note.hint ? `${note.message} ${note.hint}` : note.message;
      content.appendChild(line);
    }
  };

  const restoreFocus = (before: Element | null): void => {
    if (!(before instanceof HTMLElement)) return;
    const row = before.closest<HTMLElement>('[data-param-row]')?.dataset['paramRow'];
    if (!row) return;
    const scope = content.querySelector<HTMLElement>(`[data-param-row="${CSS.escape(row)}"]`);
    const selector = before.dataset['value'] ? `[data-value="${CSS.escape(before.dataset['value'])}"]` : before.id ? `#${CSS.escape(before.id)}` : before.getAttribute('aria-label') ? `[aria-label="${CSS.escape(before.getAttribute('aria-label') ?? '')}"]` : null;
    if (scope && selector) scope.querySelector<HTMLElement>(selector)?.focus();
  };

  const render = (): void => {
    if (!snapshot) return;
    const scrollTop = content.scrollTop;
    const focused = document.activeElement;
    const description = describe();
    grids = new Map();
    content.replaceChildren();
    tabBar.replaceChildren();
    for (const tab of TABS) {
      const selected = tab.id === activeTab;
      const button = createEl('button', `relative flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[11px] font-semibold min-w-0 border-b-2 transition-colors cursor-pointer ${selected ? 'border-[#0f6858] dark:border-teal-400 text-[#0f6858] dark:text-teal-300 bg-[#e9f5f2]/65 dark:bg-teal-950/30 rounded-t-lg' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`);
      button.type = 'button';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(selected));
      button.append(createIcon(tab.icon, 13), createEl('span', '', tab.label));
      button.addEventListener('click', () => {
        activeTab = tab.id;
        render();
      });
      tabBar.appendChild(button);
    }
    subtitle.textContent = description?.label ?? snapshot.recipe.generatorId;
    if (description) {
      renderBanner();
      if (activeTab === 'models') renderModels(description, snapshot);
      else if (activeTab === 'animation') renderAnimation();
      else {
        renderSections(TAB_GROUPS[activeTab], description, snapshot);
        if (activeTab === 'appearance') renderTechnical(snapshot);
      }
    }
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
      render();
    },
    setPresetThumbnail(presetId, dataUrl) {
      presetThumbs.set(presetId, dataUrl);
      const stage = content.querySelector<HTMLElement>(`[data-thumb-key="${CSS.escape(presetId)}"]`);
      if (!stage) return;
      stage.querySelector('.animate-pulse')?.remove();
      const existing = stage.querySelector('img');
      if (existing) {
        existing.src = dataUrl;
        return;
      }
      const image = createEl('img', 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105');
      image.src = dataUrl;
      image.alt = '';
      stage.insertBefore(image, stage.firstChild);
    },
    setPartThumbnail(key, value, dataUrl) {
      grids.get(key)?.setThumbnail(value, dataUrl);
    },
  };
}
