// Part choice as a card grid (never a dropdown). WAI-ARIA radio group: roving tabindex, arrows/Home/End move
// and select (selection follows focus), Space/Enter select, visible checked + focus states.
// Every selection goes through the `part.select` command; the grid holds no state of its own.
import type { PartChoice, PartIconId } from '../model/assets/parameter-schema';
import { el, uniqueId } from './dom';
import { createPartIcon } from './part-icons';

export interface PartCardGridOptions {
  readonly label: string;
  readonly description: string;
  readonly choices: readonly PartChoice[];
  readonly onSelect: (value: string) => void;
}

export interface PartCardGrid {
  readonly element: HTMLElement;
  setSelected(value: string): void;
  setThumbnail(value: string, dataUrl: string): void;
  readonly values: readonly string[];
}

const CARD_CLASS =
  'group relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center text-[11px] leading-tight transition-colors ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ' +
  'aria-checked:border-sky-400 aria-checked:bg-sky-500/15 aria-checked:text-white ' +
  'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-500';

export function createPartCardGrid(options: PartCardGridOptions): PartCardGrid {
  const labelId = uniqueId('part-label');
  const wrapper = el('div', 'space-y-1.5');
  wrapper.append(
    el('div', 'text-xs font-semibold text-slate-200', { id: labelId }, options.label),
  );
  const group = el('div', 'grid grid-cols-3 gap-1.5', { role: 'radiogroup', 'aria-labelledby': labelId });
  wrapper.append(group);

  const cards = new Map<string, { button: HTMLButtonElement; media: HTMLElement }>();
  const values = options.choices.map((choice) => choice.value);

  const focusAndSelect = (index: number): void => {
    const value = values[(index + values.length) % values.length];
    if (value === undefined) return;
    cards.get(value)?.button.focus();
    options.onSelect(value);
  };

  options.choices.forEach((choice, index) => {
    const descriptionId = uniqueId('part-desc');
    const button = el('button', CARD_CLASS, {
      type: 'button',
      role: 'radio',
      'aria-checked': 'false',
      'aria-describedby': descriptionId,
      tabindex: '-1',
      title: choice.description,
      'data-value': choice.value,
    });
    const media = el('span', 'flex h-12 w-full items-center justify-center rounded-lg bg-slate-900/70 p-1 text-slate-400 group-aria-checked:text-sky-300');
    media.append(createPartIcon(choice.icon as PartIconId));
    const check = el('span', 'absolute right-1 top-1 hidden h-3.5 w-3.5 rounded-full bg-sky-400 text-[9px] font-bold leading-[14px] text-slate-950 group-aria-checked:block', { 'aria-hidden': 'true' }, '✓');
    button.append(media, el('span', 'font-medium', {}, choice.label), check, el('span', 'sr-only', { id: descriptionId }, choice.description));
    button.addEventListener('click', () => options.onSelect(choice.value));
    button.addEventListener('keydown', (event) => {
      const keyMoves: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      const move = keyMoves[event.key];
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
    group.append(button);
    cards.set(choice.value, { button, media });
  });

  return {
    element: wrapper,
    values,
    setSelected(value) {
      for (const [cardValue, card] of cards) {
        const selected = cardValue === value;
        card.button.setAttribute('aria-checked', String(selected));
        card.button.tabIndex = selected ? 0 : -1;
      }
    },
    setThumbnail(value, dataUrl) {
      const card = cards.get(value);
      if (!card) return;
      const image = el('img', 'h-full w-full object-contain', { src: dataUrl, alt: '', draggable: 'false' });
      card.media.replaceChildren(image);
    },
  };
}
