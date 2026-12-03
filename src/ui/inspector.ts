// Schema-driven inspector. Sections follow the owner layer (base, modules, family). Part choices render as
// card grids; continuous values as sliders, toggles and colors. All edits are registry commands.
import { Dices, Lock, LockOpen } from 'lucide';
import type { SessionSnapshot, StudioAgent } from '../agent/commands';
import type { ParameterDefinition, PartChoice } from '../model/assets/parameter-schema';
import { el, icon, uniqueId } from './dom';
import { createPartCardGrid, type PartCardGrid } from './part-card-grid';

type Described<T> = T extends unknown ? Omit<T, 'visibleWhen'> & { readonly visible: boolean } : never;
type DescribedParameter = Described<ParameterDefinition>;

interface FamilyDescription {
  readonly id: string;
  readonly modules: readonly { readonly id: string; readonly label: string }[];
  readonly parameters: readonly DescribedParameter[];
}

interface ControlHandle {
  readonly key: string;
  readonly row: HTMLElement;
  update(snapshot: SessionSnapshot): void;
}

export interface InspectorController {
  readonly element: HTMLElement;
  readonly partGrids: ReadonlyMap<string, PartCardGrid>;
  update(snapshot: SessionSnapshot): void;
}

const INPUT_CLASS = 'rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400';

function lockButton(agent: StudioAgent, key: string, label: string): { button: HTMLButtonElement; update(locked: boolean): void } {
  const button = el('button', 'rounded p-1 text-slate-500 hover:text-slate-200 aria-pressed:text-amber-300 focus-visible:outline-2 focus-visible:outline-sky-400', {
    type: 'button',
    'aria-label': `Travar "${label}" na randomização`,
    'aria-pressed': 'false',
  });
  button.addEventListener('click', () => {
    const recipe = agent.getSnapshot().recipe;
    const locked = recipe.lockedParameters.includes(key);
    agent.registry.dispatch('recipe.patch', {
      lockedParameters: locked ? recipe.lockedParameters.filter((entry) => entry !== key) : [...recipe.lockedParameters, key],
    });
  });
  return {
    button,
    update(locked) {
      button.setAttribute('aria-pressed', String(locked));
      button.replaceChildren(icon(locked ? Lock : LockOpen, 13));
    },
  };
}

function patch(agent: StudioAgent, key: string, value: number | string | boolean): void {
  agent.registry.dispatch('recipe.patch', { parameters: { [key]: value } });
}

function createControl(agent: StudioAgent, definition: DescribedParameter, grids: Map<string, PartCardGrid>): ControlHandle {
  const row = el('div', 'space-y-1');
  const lock = lockButton(agent, definition.key, definition.label);

  if (definition.type === 'part') {
    const grid = createPartCardGrid({
      label: definition.label,
      description: definition.description,
      choices: definition.choices as readonly PartChoice[],
      onSelect: (value) => agent.registry.dispatch('part.select', { key: definition.key, value }),
    });
    grids.set(definition.key, grid);
    row.append(grid.element);
    return {
      key: definition.key,
      row,
      update(snapshot) {
        grid.setSelected(String(snapshot.recipe.parameters[definition.key]));
      },
    };
  }

  const inputId = uniqueId('param');
  const header = el('div', 'flex items-center justify-between gap-2');
  const label = el('label', 'text-xs font-semibold text-slate-200', { for: inputId, title: definition.description }, definition.label);
  header.append(label, lock.button);
  row.append(header);

  if (definition.type === 'float' || definition.type === 'int') {
    const line = el('div', 'flex items-center gap-2');
    const range = el('input', 'h-1.5 flex-1 accent-sky-400', {
      type: 'range', id: inputId, min: String(definition.min), max: String(definition.max), step: String(definition.step),
      'aria-describedby': `${inputId}-hint`,
    });
    const number = el('input', `${INPUT_CLASS} w-20 text-right`, {
      type: 'number', min: String(definition.min), max: String(definition.max), step: String(definition.step),
      'aria-label': `${definition.label} (${definition.unit ?? 'valor'})`,
    });
    const unit = el('span', 'w-8 text-[11px] text-slate-400', {}, definition.unit ?? '');
    range.addEventListener('change', () => patch(agent, definition.key, Number(range.value)));
    range.addEventListener('input', () => {
      number.value = range.value;
    });
    number.addEventListener('change', () => patch(agent, definition.key, Number(number.value)));
    line.append(range, number, unit);
    row.append(line, el('p', 'sr-only', { id: `${inputId}-hint` }, `${definition.description} Limites: ${definition.min} a ${definition.max} ${definition.unit ?? ''}.`));
    return {
      key: definition.key,
      row,
      update(snapshot) {
        const value = String(snapshot.recipe.parameters[definition.key]);
        if (document.activeElement !== number) number.value = value;
        range.value = value;
        lock.update(snapshot.recipe.lockedParameters.includes(definition.key));
      },
    };
  }

  if (definition.type === 'bool') {
    const toggle = el('button', 'relative h-5 w-9 rounded-full bg-slate-600 transition-colors aria-checked:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400', {
      type: 'button', role: 'switch', id: inputId, 'aria-checked': 'false', title: definition.description,
    });
    const knob = el('span', 'absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform');
    toggle.append(knob);
    toggle.addEventListener('click', () => patch(agent, definition.key, toggle.getAttribute('aria-checked') !== 'true'));
    header.insertBefore(toggle, lock.button);
    return {
      key: definition.key,
      row,
      update(snapshot) {
        const on = snapshot.recipe.parameters[definition.key] === true;
        toggle.setAttribute('aria-checked', String(on));
        knob.style.transform = on ? 'translateX(16px)' : 'none';
        lock.update(snapshot.recipe.lockedParameters.includes(definition.key));
      },
    };
  }

  if (definition.type === 'color') {
    const line = el('div', 'flex flex-wrap items-center gap-1.5');
    const picker = el('input', 'h-7 w-9 cursor-pointer rounded border border-slate-600 bg-transparent', { type: 'color', id: inputId });
    picker.addEventListener('change', () => patch(agent, definition.key, picker.value));
    line.append(picker);
    for (const swatch of definition.palette) {
      const button = el('button', 'h-6 w-6 rounded-md border border-slate-500 focus-visible:outline-2 focus-visible:outline-sky-400', {
        type: 'button', 'aria-label': `Usar a cor ${swatch}`,
      });
      button.style.background = swatch;
      button.addEventListener('click', () => patch(agent, definition.key, swatch));
      line.append(button);
    }
    row.append(line);
    return {
      key: definition.key,
      row,
      update(snapshot) {
        picker.value = String(snapshot.recipe.parameters[definition.key]);
        lock.update(snapshot.recipe.lockedParameters.includes(definition.key));
      },
    };
  }

  // enum (non-part choice): segmented radio group, never a dropdown either.
  if (definition.type !== 'enum') throw new Error(`Unsupported parameter type for "${definition.key}".`);
  label.removeAttribute('for');
  label.id = inputId;
  const group = el('div', 'flex flex-wrap gap-1', { role: 'radiogroup', 'aria-labelledby': inputId });
  const buttons = definition.choices.map((choice) => {
    const button = el('button', 'rounded-md border border-slate-600 px-2 py-1 text-[11px] text-slate-300 aria-checked:border-sky-400 aria-checked:bg-sky-500/20 aria-checked:text-white focus-visible:outline-2 focus-visible:outline-sky-400', {
      type: 'button', role: 'radio', 'aria-checked': 'false', 'data-value': choice.value,
    }, choice.label);
    button.addEventListener('click', () => patch(agent, definition.key, choice.value));
    button.addEventListener('keydown', (event) => {
      const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (step === 0) return;
      event.preventDefault();
      const index = definition.choices.findIndex((candidate) => candidate.value === choice.value);
      const next = definition.choices[(index + step + definition.choices.length) % definition.choices.length];
      if (next) {
        patch(agent, definition.key, next.value);
        group.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
      }
    });
    group.append(button);
    return button;
  });
  row.append(group);
  return {
    key: definition.key,
    row,
    update(snapshot) {
      const value = snapshot.recipe.parameters[definition.key];
      for (const button of buttons) {
        const selected = button.dataset['value'] === value;
        button.setAttribute('aria-checked', String(selected));
        button.tabIndex = selected ? 0 : -1;
      }
      lock.update(snapshot.recipe.lockedParameters.includes(definition.key));
    },
  };
}

export function createInspector(agent: StudioAgent, familyId: string): InspectorController {
  const described = agent.registry.dispatch<FamilyDescription>('family.describe', { familyId });
  if (!described.ok || !described.data) throw new Error(`family.describe failed for ${familyId}`);
  const description = described.data;
  const element = el('div', 'space-y-3');
  const grids = new Map<string, PartCardGrid>();
  const controls: ControlHandle[] = [];
  const owners: readonly { id: string; label: string }[] = [
    ...description.modules.filter((module) => module.id !== 'base'),
    { id: description.id, label: 'Carroceria e detalhes' },
    { id: 'base', label: 'Universal: paleta, desgaste e exportação' },
  ];

  for (const owner of owners) {
    const parameters = description.parameters.filter((parameter) => parameter.owner === owner.id);
    if (parameters.length === 0) continue;
    const section = el('details', 'rounded-xl border border-slate-700/80 bg-slate-800/40', { open: '' });
    const summary = el('summary', 'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-slate-100');
    const randomize = el('button', 'rounded-md p-1 text-slate-400 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-sky-400', {
      type: 'button', 'aria-label': `Randomizar só "${owner.label}"`, title: 'Randomizar esta seção',
    });
    randomize.append(icon(Dices, 15));
    randomize.addEventListener('click', (event) => {
      event.preventDefault();
      agent.registry.dispatch('recipe.randomize', { owner: owner.id });
    });
    summary.append(el('span', '', {}, owner.label), randomize);
    const body = el('div', 'space-y-3 px-3 pb-3');
    for (const parameter of parameters) {
      const control = createControl(agent, parameter, grids);
      controls.push(control);
      body.append(control.row);
    }
    section.append(summary, body);
    element.append(section);
  }

  return {
    element,
    partGrids: grids,
    update(snapshot) {
      const fresh = agent.registry.dispatch<FamilyDescription>('family.describe', { familyId });
      const visibility = new Map(fresh.data?.parameters.map((parameter) => [parameter.key, parameter.visible]) ?? []);
      for (const control of controls) {
        control.row.hidden = visibility.get(control.key) === false;
        control.update(snapshot);
      }
    },
  };
}
