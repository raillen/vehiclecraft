// Part choice as a card grid (never a dropdown), styled like PropCraft's "Modelos prontos" cards.
// WAI-ARIA radio group: roving tabindex, arrows/Home/End move and select, Space/Enter select,
// visible checked + focus states. Supports zero-flicker in-place selection, disabled-state, and thumbnail updates.
import { Check } from 'lucide';
import type { PartChoice } from '../model/assets/parameter-schema';
import { createEl, createIcon } from './dom';
import { createPartIcon } from './part-icons';

export interface PartCardGridOptions {
  readonly label: string;
  /** `available: false` renders a disabled card that explains why (ADR-11); absent means available. */
  readonly choices: readonly (PartChoice & { readonly available?: boolean })[];
  readonly onSelect: (value: string) => void;
}

export interface PartCardGrid {
  readonly element: HTMLElement;
  readonly values: readonly string[];
  setSelected(value: string): void;
  setAvailability(choices: readonly (PartChoice & { readonly available?: boolean })[]): void;
  setThumbnail(value: string, dataUrl: string): void;
}

const CARD_BASE =
  'group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer ';
const CARD_ACTIVE = 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20';
const CARD_IDLE =
  'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs';
const STAGE_ACTIVE = 'bg-[#dfeee9] dark:bg-[#132927]';
const CARD_DISABLED = 'border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161b25] opacity-50 cursor-not-allowed';
const STAGE_IDLE = 'bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]';

export function createPartCardGrid(options: PartCardGridOptions, labelId: string): PartCardGrid {
  const group = createEl('div', 'grid grid-cols-3 gap-2');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', labelId);

  const cards = new Map<string, { button: HTMLButtonElement; stage: HTMLElement; badge: HTMLElement; name: HTMLElement; img: HTMLImageElement | null }>();
  const values = options.choices.map((choice) => choice.value);
  const disabled = new Set(options.choices.filter((choice) => choice.available === false).map((choice) => choice.value));
  let selectedValue = '';

  const select = (value: string): void => {
    if (!disabled.has(value)) options.onSelect(value);
  };

  const syncCardVisuals = (): void => {
    for (const [cardValue, card] of cards) {
      const selected = cardValue === selectedValue;
      const isDisabled = disabled.has(cardValue);
      card.button.setAttribute('aria-checked', String(selected));
      card.button.tabIndex = selected ? 0 : -1;
      card.button.className = CARD_BASE + (selected ? CARD_ACTIVE : isDisabled ? CARD_DISABLED : CARD_IDLE);
      card.stage.className = `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${selected ? STAGE_ACTIVE : STAGE_IDLE}`;
      card.badge.classList.toggle('hidden', !selected);
      card.badge.classList.toggle('flex', selected);
      card.name.className = `px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 ${selected ? 'text-[#0b4f43] dark:text-teal-200' : 'text-slate-800 dark:text-slate-100'}`;
    }
  };

  /** Moves from `index` in `direction`, skipping unavailable cards. */
  const focusAndSelect = (index: number, direction: 1 | -1): void => {
    for (let step = 0; step < values.length; step += 1) {
      const value = values[(((index + step * direction) % values.length) + values.length) % values.length];
      if (value === undefined || disabled.has(value)) continue;
      cards.get(value)?.button.focus();
      select(value);
      return;
    }
  };

  options.choices.forEach((choice, index) => {
    const button = createEl('button', CARD_BASE + CARD_IDLE);
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    const unavailable = disabled.has(choice.value);
    const why = choice.unavailableHint ?? 'Indisponível com a configuração atual.';
    button.setAttribute('aria-label', `${options.label}: ${choice.label}. ${unavailable ? why : choice.description}`);
    if (unavailable) button.setAttribute('aria-disabled', 'true');
    button.title = unavailable ? why : choice.description;
    button.tabIndex = -1;
    button.dataset['value'] = choice.value;

    const stage = createEl('div', `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${STAGE_IDLE}`);
    stage.appendChild(createPartIcon(choice.icon));
    const badge = createEl('span', 'hidden absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white items-center justify-center shadow-xs');
    badge.appendChild(createIcon(Check, 10));
    stage.appendChild(badge);
    const name = createEl('div', 'px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 text-slate-800 dark:text-slate-100', choice.label);
    button.append(stage, name);

    button.addEventListener('click', () => select(choice.value));
    button.addEventListener('keydown', (event) => {
      const moves: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      const move = moves[event.key];
      if (move !== undefined) {
        event.preventDefault();
        focusAndSelect(index + move, move);
      } else if (event.key === 'Home') {
        event.preventDefault();
        focusAndSelect(0, 1);
      } else if (event.key === 'End') {
        event.preventDefault();
        focusAndSelect(values.length - 1, -1);
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        select(choice.value);
      }
    });
    group.appendChild(button);
    cards.set(choice.value, { button, stage, badge, name, img: null });
  });

  return {
    element: group,
    values,
    setSelected(value) {
      selectedValue = value;
      syncCardVisuals();
    },
    setAvailability(choices) {
      disabled.clear();
      for (const choice of choices) {
        const card = cards.get(choice.value);
        if (!card) continue;
        const unavailable = choice.available === false;
        if (unavailable) disabled.add(choice.value);
        const why = choice.unavailableHint ?? 'Indisponível com a configuração atual.';
        card.button.setAttribute('aria-label', `${options.label}: ${choice.label}. ${unavailable ? why : choice.description}`);
        if (unavailable) card.button.setAttribute('aria-disabled', 'true');
        else card.button.removeAttribute('aria-disabled');
        card.button.title = unavailable ? why : choice.description;
      }
      syncCardVisuals();
    },
    setThumbnail(value, dataUrl) {
      const card = cards.get(value);
      if (!card) return;
      if (card.img) {
        if (card.img.src !== dataUrl) card.img.src = dataUrl;
        return;
      }
      const image = createEl('img', 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105');
      image.src = dataUrl;
      image.alt = '';
      image.draggable = false;
      card.img = image;
      card.stage.replaceChildren(image, card.badge);
    },
  };
}
