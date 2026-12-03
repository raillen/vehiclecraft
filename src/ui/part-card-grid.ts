// Part choice as a card grid (never a dropdown), styled like PropCraft's "Modelos prontos" cards.
// WAI-ARIA radio group: roving tabindex, arrows/Home/End move and select, Space/Enter select,
// visible checked + focus states. Selection always goes through the `part.select` command.
import { Check } from 'lucide';
import type { PartChoice } from '../model/assets/parameter-schema';
import { createEl, createIcon } from './dom';
import { createPartIcon } from './part-icons';

export interface PartCardGridOptions {
  readonly label: string;
  readonly choices: readonly PartChoice[];
  readonly onSelect: (value: string) => void;
}

export interface PartCardGrid {
  readonly element: HTMLElement;
  readonly values: readonly string[];
  setSelected(value: string): void;
  setThumbnail(value: string, dataUrl: string): void;
}

const CARD_BASE =
  'group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer ';
const CARD_ACTIVE = 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20';
const CARD_IDLE =
  'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs';
const STAGE_ACTIVE = 'bg-[#dfeee9] dark:bg-[#132927]';
const STAGE_IDLE = 'bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]';

export function createPartCardGrid(options: PartCardGridOptions, labelId: string): PartCardGrid {
  const group = createEl('div', 'grid grid-cols-3 gap-2');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', labelId);

  const cards = new Map<string, { button: HTMLButtonElement; stage: HTMLElement; badge: HTMLElement; name: HTMLElement }>();
  const values = options.choices.map((choice) => choice.value);

  const focusAndSelect = (index: number): void => {
    const value = values[(index + values.length) % values.length];
    if (value === undefined) return;
    cards.get(value)?.button.focus();
    options.onSelect(value);
  };

  options.choices.forEach((choice, index) => {
    const button = createEl('button', CARD_BASE + CARD_IDLE);
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.setAttribute('aria-label', `${options.label}: ${choice.label}. ${choice.description}`);
    button.title = choice.description;
    button.tabIndex = -1;
    button.dataset['value'] = choice.value;

    const stage = createEl('div', `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${STAGE_IDLE}`);
    stage.appendChild(createPartIcon(choice.icon));
    const badge = createEl('span', 'hidden absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white items-center justify-center shadow-xs');
    badge.appendChild(createIcon(Check, 10));
    stage.appendChild(badge);
    const name = createEl('div', 'px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 text-slate-800 dark:text-slate-100', choice.label);
    button.append(stage, name);

    button.addEventListener('click', () => options.onSelect(choice.value));
    button.addEventListener('keydown', (event) => {
      const moves: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      const move = moves[event.key];
      if (move !== undefined) {
        event.preventDefault();
        focusAndSelect(index + move);
      } else if (event.key === 'Home') {
        event.preventDefault();
        focusAndSelect(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        focusAndSelect(values.length - 1);
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        options.onSelect(choice.value);
      }
    });
    group.appendChild(button);
    cards.set(choice.value, { button, stage, badge, name });
  });

  return {
    element: group,
    values,
    setSelected(value) {
      for (const [cardValue, card] of cards) {
        const selected = cardValue === value;
        card.button.setAttribute('aria-checked', String(selected));
        card.button.tabIndex = selected ? 0 : -1;
        card.button.className = CARD_BASE + (selected ? CARD_ACTIVE : CARD_IDLE);
        card.stage.className = `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${selected ? STAGE_ACTIVE : STAGE_IDLE}`;
        card.badge.classList.toggle('hidden', !selected);
        card.badge.classList.toggle('flex', selected);
        card.name.className = `px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 ${selected ? 'text-[#0b4f43] dark:text-teal-200' : 'text-slate-800 dark:text-slate-100'}`;
      }
    },
    setThumbnail(value, dataUrl) {
      const card = cards.get(value);
      if (!card) return;
      const image = createEl('img', 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105');
      image.src = dataUrl;
      image.alt = '';
      image.draggable = false;
      card.stage.replaceChildren(image, card.badge);
    },
  };
}
