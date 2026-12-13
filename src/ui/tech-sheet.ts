// Ficha técnica: modal that reads `physics.describe` (never the family) and compares the current car with a
// preset without applying it. The row/difference logic is pure so it is testable without a DOM.
import { Gauge, X } from 'lucide';
import type { PhysicsDescription, StudioAgent } from '../agent/commands';
import type { PhysicsProvenanceLabel } from '../model/assets/contract';
import type { VehiclePreset } from '../model/presets';
import { createEl, createIcon, formatDecimalPtBr, formatIntegerPtBr, formatSignedDeltaPtBr } from './dom';

const METRIC_HORSEPOWER_PER_KILOWATT = 1.35962;
const NOT_REACHED_TEXT = 'não alcançou em 60 s';
const MISSING_VALUE_TEXT = '—';

export const PROVENANCE_WORDS: Readonly<Record<PhysicsProvenanceLabel, string>> = {
  derived: 'calculado',
  dossie: 'dossiê',
  'design-range': 'provisória ⚠️',
};

const PROVENANCE_EXPLANATIONS: Readonly<Record<PhysicsProvenanceLabel, string>> = {
  derived: 'calculado: sai de contas feitas com os parâmetros do carro.',
  dossie: 'dossiê: vem de uma fonte documentada do projeto.',
  'design-range': 'provisória ⚠️: valor de desenho, ainda sem fonte primária; revisável.',
};

const PROVENANCE_CHIP_CLASSES: Readonly<Record<PhysicsProvenanceLabel, string>> = {
  derived: 'bg-[#e9f5f2] text-[#0b4f43] border-[#bfe0d8] dark:bg-teal-950/45 dark:text-teal-200 dark:border-teal-800/60',
  dossie: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
  'design-range': 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-500/40',
};

/** Textual provenance badge: the word carries the meaning, the colour only helps. */
export function createProvenanceChip(label: PhysicsProvenanceLabel): HTMLElement {
  const chip = createEl(
    'span',
    `inline-flex shrink-0 items-center rounded-md border px-1.5 py-px text-[10px] font-semibold leading-4 ${PROVENANCE_CHIP_CLASSES[label]}`,
    PROVENANCE_WORDS[label],
  );
  chip.title = PROVENANCE_EXPLANATIONS[label];
  return chip;
}

/** The weakest label wins: a figure computed from a provisional input is provisional. */
export function weakestProvenance(labels: readonly PhysicsProvenanceLabel[]): PhysicsProvenanceLabel {
  if (labels.includes('design-range')) return 'design-range';
  return labels.includes('dossie') && !labels.includes('derived') ? 'dossie' : 'derived';
}

export type DifferenceDirection = 'up' | 'down' | 'same';

export interface DifferenceView {
  readonly direction: DifferenceDirection;
  readonly arrow: '▲' | '▼' | '=';
  /** Signed number with unit, e.g. `+212 kg`; `igual` when the rounded values match. */
  readonly text: string;
  /** Neutral word (never "melhor/pior"): lower time is faster, lower Cd is more slender; the reader judges. */
  readonly word: 'maior' | 'menor' | 'igual';
}

/** compared − current, rounded to the displayed precision so `=` never hides a visible digit. */
export function describeDifference(current: number | null, compared: number | null, decimals: number, unit: string): DifferenceView | null {
  if (current === null || compared === null || !Number.isFinite(current) || !Number.isFinite(compared)) return null;
  const difference = Number((compared - current).toFixed(decimals));
  if (difference === 0) return { direction: 'same', arrow: '=', text: 'igual', word: 'igual' };
  const text = `${formatSignedDeltaPtBr(difference, decimals)}${unit ? ` ${unit}` : ''}`;
  return difference > 0 ? { direction: 'up', arrow: '▲', text, word: 'maior' } : { direction: 'down', arrow: '▼', text, word: 'menor' };
}

export interface SheetCell {
  readonly text: string;
  /** Second line in smaller type (where the peak happens, kg per axle, ...). */
  readonly detail: string | null;
  /** Value used for the difference column; null when there is nothing to subtract. */
  readonly numeric: number | null;
  readonly provenance: PhysicsProvenanceLabel;
  /** Front share (0–1) drawn as a decorative bar; null elsewhere. */
  readonly barFraction: number | null;
}

interface SheetRowSpec {
  readonly id: string;
  readonly label: string;
  readonly decimals: number;
  readonly unit: string;
  readonly read: (description: PhysicsDescription) => SheetCell;
}

export interface SheetRow {
  readonly id: string;
  readonly label: string;
  readonly current: SheetCell;
  readonly compared: SheetCell | null;
  readonly difference: DifferenceView | null;
}

function cell(text: string, provenance: PhysicsProvenanceLabel, extras: Partial<Pick<SheetCell, 'detail' | 'numeric' | 'barFraction'>> = {}): SheetCell {
  return { text, provenance, detail: extras.detail ?? null, numeric: extras.numeric ?? null, barFraction: extras.barFraction ?? null };
}

const engineProvenance = (description: PhysicsDescription, key: string): PhysicsProvenanceLabel => description.engine.provenance[key] ?? 'design-range';

function readSeconds(seconds: number | null, provenance: PhysicsProvenanceLabel, detail: string | null = null): SheetCell {
  if (seconds === null) return cell(NOT_REACHED_TEXT, provenance, { detail });
  return cell(`${formatDecimalPtBr(seconds, 1)} s`, provenance, { numeric: seconds, detail });
}

function readAerodynamics(description: PhysicsDescription): SheetCell {
  const { aero } = description;
  const dragArea = `CdA ${formatDecimalPtBr(aero.dragAreaSquareMeters, 2)} m² (provisório)`;
  if (!aero.estimated || aero.dragCoefficient === null || aero.uncertainty === null) {
    return cell(dragArea, 'design-range', { detail: 'Cd — fora do escopo do estimador' });
  }
  const provenance = description.physics.provenance['aero.dragCoefficient'] ?? 'design-range';
  return cell(`${formatDecimalPtBr(aero.dragCoefficient, 2)} ± ${formatDecimalPtBr(aero.uncertainty, 2)}`, provenance, {
    numeric: aero.dragCoefficient,
    detail: dragArea,
  });
}

const SHEET_ROW_SPECS: readonly SheetRowSpec[] = [
  {
    id: 'mass',
    label: 'Massa',
    decimals: 0,
    unit: 'kg',
    read: ({ mass }) => cell(`${formatIntegerPtBr(mass.kilograms)} kg`, mass.provenance, { numeric: mass.kilograms, detail: mass.classLabel }),
  },
  {
    id: 'weight-distribution',
    label: 'Distribuição de peso',
    decimals: 0,
    unit: 'p.p. à frente',
    read: ({ weightDistribution: split }) =>
      cell(`${formatIntegerPtBr(split.frontPercent)}% frente · ${formatIntegerPtBr(split.rearPercent)}% trás`, split.provenance, {
        numeric: split.frontPercent,
        detail: `${formatIntegerPtBr(split.frontAxleKilograms)} / ${formatIntegerPtBr(split.rearAxleKilograms)} kg por eixo`,
        barFraction: split.frontFraction,
      }),
  },
  {
    id: 'center-of-mass',
    label: 'Altura do centro de massa',
    decimals: 2,
    unit: 'm',
    read: ({ centerOfMass }) => cell(`${formatDecimalPtBr(centerOfMass.heightMeters, 2)} m`, centerOfMass.provenance, { numeric: centerOfMass.heightMeters }),
  },
  {
    id: 'peak-power',
    label: 'Potência de pico',
    decimals: 0,
    unit: 'kW',
    read: (description) => {
      const kilowatts = description.engine.peakPowerKilowatts;
      return cell(`${formatIntegerPtBr(kilowatts)} kW · ${formatIntegerPtBr(kilowatts * METRIC_HORSEPOWER_PER_KILOWATT)} cv`, engineProvenance(description, 'peakPowerKilowatts'), {
        numeric: kilowatts,
        detail: `a ${formatIntegerPtBr(description.dynoPeaks.enginePower.revolutionsPerMinute)} rpm`,
      });
    },
  },
  {
    id: 'peak-torque',
    label: 'Torque de pico',
    decimals: 0,
    unit: 'N·m',
    read: (description) =>
      cell(`${formatIntegerPtBr(description.engine.peakTorqueNewtonMeters)} N·m`, engineProvenance(description, 'peakTorqueNewtonMeters'), {
        numeric: description.engine.peakTorqueNewtonMeters,
        detail: `a ${formatIntegerPtBr(description.dynoPeaks.engineTorque.revolutionsPerMinute)} rpm`,
      }),
  },
  {
    id: 'power-to-mass',
    label: 'Potência por massa',
    decimals: 0,
    unit: 'W/kg',
    read: (description) => {
      const wattsPerKilogram = (description.engine.peakPowerKilowatts * 1000) / description.mass.kilograms;
      const provenance = weakestProvenance([description.mass.provenance, engineProvenance(description, 'peakPowerKilowatts')]);
      return cell(`${formatIntegerPtBr(wattsPerKilogram)} W/kg`, provenance, { numeric: wattsPerKilogram });
    },
  },
  {
    id: 'zero-to-hundred',
    label: '0–100 km/h',
    decimals: 1,
    unit: 's',
    read: ({ performance }) => readSeconds(performance?.zeroToHundredSeconds ?? null, performance?.provenance ?? 'derived'),
  },
  {
    id: 'quarter-mile',
    label: '400 m',
    decimals: 1,
    unit: 's',
    read: ({ performance }) => {
      const speed = performance?.quarterMileSpeedKilometersPerHour ?? null;
      return readSeconds(performance?.quarterMileSeconds ?? null, performance?.provenance ?? 'derived', speed === null ? null : `chegada a ${formatIntegerPtBr(speed)} km/h`);
    },
  },
  {
    id: 'top-speed',
    label: 'Velocidade máxima',
    decimals: 0,
    unit: 'km/h',
    read: ({ performance }) => {
      const speed = performance?.topSpeedKilometersPerHour ?? null;
      const provenance = performance?.provenance ?? 'derived';
      return speed === null ? cell(NOT_REACHED_TEXT, provenance) : cell(`${formatIntegerPtBr(speed)} km/h`, provenance, { numeric: speed });
    },
  },
  { id: 'drag-coefficient', label: 'Cd estimado', decimals: 2, unit: '', read: readAerodynamics },
];

/** One row per metric; `compared` null draws the two-column sheet. */
export function buildSheetRows(current: PhysicsDescription, compared: PhysicsDescription | null): readonly SheetRow[] {
  return SHEET_ROW_SPECS.map((spec) => {
    const currentCell = spec.read(current);
    const comparedCell = compared ? spec.read(compared) : null;
    return {
      id: spec.id,
      label: spec.label,
      current: currentCell,
      compared: comparedCell,
      difference: comparedCell ? describeDifference(currentCell.numeric, comparedCell.numeric, spec.decimals, spec.unit) : null,
    };
  });
}

export interface ProvenanceTally {
  readonly derived: number;
  readonly designRange: number;
  readonly dossie: number;
}

export function tallyProvenance(rows: readonly SheetRow[]): ProvenanceTally {
  const labels = rows.map((row) => row.current.provenance);
  const count = (label: PhysicsProvenanceLabel): number => labels.filter((candidate) => candidate === label).length;
  return { derived: count('derived'), designRange: count('design-range'), dossie: count('dossie') };
}

export function describeProvenanceTally(tally: ProvenanceTally): string {
  return `Procedência: ${tally.derived} calculados · ${tally.designRange} provisórias ⚠️ · ${tally.dossie} do dossiê`;
}

export interface HeadlineNumber {
  readonly label: string;
  readonly text: string;
}

/** The four numbers of the Chassi card; 0–100 and top speed read `—` until the straight-line run is available. */
export function headlineNumbersOf(description: PhysicsDescription): readonly HeadlineNumber[] {
  const [mass, power, zeroToHundred, topSpeed] = ['mass', 'peak-power', 'zero-to-hundred', 'top-speed'].map(
    (id) => SHEET_ROW_SPECS.find((spec) => spec.id === id)?.read(description).text ?? MISSING_VALUE_TEXT,
  );
  const hasRun = description.performance !== null;
  return [
    { label: 'Massa', text: mass ?? MISSING_VALUE_TEXT },
    { label: 'Potência', text: power ?? MISSING_VALUE_TEXT },
    { label: '0–100 km/h', text: hasRun ? (zeroToHundred ?? MISSING_VALUE_TEXT) : MISSING_VALUE_TEXT },
    { label: 'Máxima', text: hasRun ? (topSpeed ?? MISSING_VALUE_TEXT) : MISSING_VALUE_TEXT },
  ];
}

// ---- modal --------------------------------------------------------------------------------------------------

export interface TechSheetModal {
  open(trigger: HTMLElement): void;
  close(): void;
  isOpen(): boolean;
  dispose(): void;
}

const NO_COMPARISON_VALUE = '';
// Buttons with a roving tabindex of -1 match the first term but are not tab stops; the filter below drops them.
const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';
const CHIP_BASE = 'px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors';
const CHIP_ACTIVE = `${CHIP_BASE} border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200`;
const CHIP_IDLE = `${CHIP_BASE} border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600`;

function failureMessage(result: { readonly diagnostics: readonly { readonly message: string; readonly hint?: string }[] }): string {
  const first = result.diagnostics[0];
  if (!first) return 'A ficha técnica não pôde ser calculada para este carro.';
  return first.hint ? `${first.message} ${first.hint}` : first.message;
}

function createDifferenceNode(difference: DifferenceView | null): HTMLElement {
  if (!difference) return createEl('span', 'text-slate-400 dark:text-slate-500', MISSING_VALUE_TEXT);
  const node = createEl('span', 'font-mono tabular-nums text-slate-700 dark:text-slate-200');
  node.append(createEl('span', '', `${difference.arrow} ${difference.text}`), createEl('span', 'ml-1.5 font-sans text-[10px] text-slate-500 dark:text-slate-400', difference.word === 'igual' ? '' : `(${difference.word})`));
  return node;
}

function createValueCell(valueCell: SheetCell, isNumeric: boolean): HTMLElement {
  const wrap = createEl('div', 'space-y-0.5');
  const line = createEl('div', 'flex flex-wrap items-center gap-1.5');
  line.append(createEl('span', `text-xs ${isNumeric ? 'font-mono tabular-nums' : ''} text-slate-900 dark:text-slate-100`, valueCell.text), createProvenanceChip(valueCell.provenance));
  wrap.appendChild(line);
  if (valueCell.detail) wrap.appendChild(createEl('div', 'text-[10.5px] text-slate-500 dark:text-slate-400', valueCell.detail));
  if (valueCell.barFraction !== null) {
    const bar = createEl('div', 'mt-1 flex h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700');
    bar.setAttribute('aria-hidden', 'true');
    const front = createEl('div', 'h-full bg-[#0f6858] dark:bg-teal-400');
    front.style.width = `${Math.round(valueCell.barFraction * 100)}%`;
    bar.appendChild(front);
    wrap.appendChild(bar);
  }
  return wrap;
}

function createSheetTable(rows: readonly SheetRow[], comparedLabel: string | null): HTMLElement {
  const table = createEl('table', 'w-full border-collapse text-left');
  const caption = createEl('caption', 'sr-only', comparedLabel ? `Ficha técnica atual comparada com ${comparedLabel}` : 'Ficha técnica atual');
  const headRow = createEl('tr', 'border-b border-slate-200 dark:border-slate-700');
  const headers = comparedLabel ? ['Métrica', 'Atual', comparedLabel, 'Diferença'] : ['Métrica', 'Atual'];
  for (const text of headers) {
    const header = createEl('th', 'px-3 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', text);
    header.scope = 'col';
    headRow.appendChild(header);
  }
  const head = createEl('thead');
  head.appendChild(headRow);
  const body = createEl('tbody');
  for (const row of rows) {
    const tableRow = createEl('tr', 'border-b border-slate-100 dark:border-slate-800/80 align-top last:border-b-0');
    const rowHeader = createEl('th', 'px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200', row.label);
    rowHeader.scope = 'row';
    const currentCell = createEl('td', 'px-3 py-2.5');
    currentCell.appendChild(createValueCell(row.current, true));
    tableRow.append(rowHeader, currentCell);
    if (row.compared) {
      const comparedCell = createEl('td', 'px-3 py-2.5');
      comparedCell.appendChild(createValueCell(row.compared, true));
      const differenceCell = createEl('td', 'px-3 py-2.5 text-xs');
      differenceCell.appendChild(createDifferenceNode(row.difference));
      tableRow.append(comparedCell, differenceCell);
    }
    body.appendChild(tableRow);
  }
  table.append(caption, head, body);
  return table;
}

function createFooter(): HTMLElement {
  const footer = createEl('div', 'space-y-1.5 border-t border-slate-200/80 dark:border-slate-800 px-5 py-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300');
  footer.append(
    createEl('p', '', '0–100, 400 m e velocidade máxima são simulações determinísticas: mesma receita, mesmo resultado. Não são medições.'),
    createEl('p', '', 'O Cd é uma estimativa (estimador v1): por isso vem com incerteza. Quando o estimador recusa o carro, a ficha mostra só o CdA provisório e não divide por área nenhuma.'),
    createEl('p', 'text-slate-500 dark:text-slate-400', 'Diferença = comparado − atual. ▲ e ▼ só indicam o sinal; quem julga o que é melhor é você.'),
  );
  const legend = createEl('ul', 'flex flex-wrap gap-x-4 gap-y-1 pt-1 text-slate-500 dark:text-slate-400');
  for (const explanation of Object.values(PROVENANCE_EXPLANATIONS)) legend.appendChild(createEl('li', '', explanation));
  footer.appendChild(legend);
  return footer;
}

export function createTechSheetModal(agent: StudioAgent): TechSheetModal {
  const { registry } = agent;
  const backdrop = createEl('div', 'fixed inset-0 z-[60] hidden items-center justify-center bg-slate-900/45 dark:bg-black/65 backdrop-blur-[2px] p-4');
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'tech-sheet-title');
  const card = createEl('div', 'flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl');

  const head = createEl('div', 'flex items-start justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 px-5 py-4');
  const titleWrap = createEl('div', 'min-w-0 space-y-1');
  const title = createEl('h2', 'flex items-center gap-2 text-sm font-bold outline-none', '');
  title.id = 'tech-sheet-title';
  title.append(createIcon(Gauge, 16), createEl('span', '', 'Ficha técnica'));
  const tallyChip = createEl('p', 'text-[11px] font-medium text-slate-600 dark:text-slate-300', '');
  titleWrap.append(title, tallyChip);
  const closeButton = createEl('button', 'p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Fechar ficha técnica');
  closeButton.appendChild(createIcon(X, 16));
  head.append(titleWrap, closeButton);

  const compareBar = createEl('div', 'border-b border-slate-200/80 dark:border-slate-800 px-5 py-3 space-y-1.5');
  const compareLabel = createEl('p', 'text-[11px] font-semibold text-slate-600 dark:text-slate-300', 'Comparar com');
  compareLabel.id = 'tech-sheet-compare-label';
  // Thirty presets would take a third of the screen; the table is the point of the sheet.
  const chips = createEl('div', 'flex max-h-[6.25rem] flex-wrap gap-1.5 overflow-y-auto studio-scroll pr-1');
  chips.setAttribute('role', 'radiogroup');
  chips.setAttribute('aria-labelledby', 'tech-sheet-compare-label');
  compareBar.append(compareLabel, chips);

  const body = createEl('div', 'min-h-0 flex-1 overflow-auto studio-scroll px-2 py-2');
  // The scroll region is a tab stop so the keyboard can scroll the table on short screens.
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', 'Valores da ficha técnica');
  const announcer = createEl('p', 'sr-only', '');
  announcer.setAttribute('role', 'status');
  card.append(head, compareBar, body, createFooter(), announcer);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);

  let triggerElement: HTMLElement | null = null;
  let comparedPresetId = NO_COMPARISON_VALUE;
  let presets: readonly VehiclePreset[] = [];

  const describePhysics = (presetId: string | null): { description: PhysicsDescription | null; failure: string | null } => {
    const result = registry.dispatch<PhysicsDescription>('physics.describe', presetId ? { presetId } : {});
    if (!result.ok || !result.data) return { description: null, failure: failureMessage(result) };
    return { description: result.data, failure: null };
  };

  const buildMessage = (message: string, tone: 'warning' | 'error'): HTMLElement => {
    const classes = tone === 'error' ? 'border-red-300 bg-red-50/80 text-red-900 dark:border-red-500/60 dark:bg-red-950/30 dark:text-red-100' : 'border-amber-300 bg-amber-50/70 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/25 dark:text-amber-100';
    const line = createEl('p', `m-3 rounded-xl border px-3 py-2 text-xs leading-snug ${classes}`, message);
    line.setAttribute('role', 'status');
    return line;
  };

  const renderSheet = (): void => {
    const current = describePhysics(null);
    if (!current.description) {
      tallyChip.textContent = '';
      body.replaceChildren(buildMessage(current.failure ?? 'A ficha técnica não pôde ser calculada.', 'error'));
      return;
    }
    const comparedPreset = presets.find((preset) => preset.id === comparedPresetId);
    const compared = comparedPreset ? describePhysics(comparedPreset.id) : { description: null, failure: null };
    const rows = buildSheetRows(current.description, compared.description);
    tallyChip.textContent = describeProvenanceTally(tallyProvenance(rows));
    if (comparedPreset && !compared.description) {
      body.replaceChildren(
        buildMessage(`${comparedPreset.label} não tem física calculável: ${compared.failure ?? 'escolha outro carro.'}`, 'warning'),
        createSheetTable(rows, null),
      );
      return;
    }
    body.replaceChildren(createSheetTable(rows, comparedPreset ? comparedPreset.label : null));
  };

  const choose = (value: string): void => {
    comparedPresetId = value;
    paintChips();
    renderSheet();
    announcer.textContent = value === NO_COMPARISON_VALUE ? 'Comparação removida.' : `Comparando com ${presets.find((preset) => preset.id === value)?.label ?? 'o preset escolhido'}.`;
  };

  const chipValues = (): readonly string[] => [NO_COMPARISON_VALUE, ...presets.map((preset) => preset.id)];

  function paintChips(): void {
    for (const chip of chips.querySelectorAll<HTMLButtonElement>('button[role="radio"]')) {
      const selected = (chip.dataset['value'] ?? NO_COMPARISON_VALUE) === comparedPresetId;
      chip.className = selected ? CHIP_ACTIVE : CHIP_IDLE;
      chip.setAttribute('aria-checked', String(selected));
      chip.tabIndex = selected ? 0 : -1;
    }
  }

  const buildChips = (): void => {
    chips.replaceChildren();
    const entries = [{ value: NO_COMPARISON_VALUE, label: 'Sem comparação' }, ...presets.map((preset) => ({ value: preset.id, label: preset.label }))];
    for (const entry of entries) {
      const chip = createEl('button', CHIP_IDLE, entry.label);
      chip.type = 'button';
      chip.setAttribute('role', 'radio');
      chip.dataset['value'] = entry.value;
      chip.addEventListener('click', () => choose(entry.value));
      chip.addEventListener('keydown', (event) => {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
        const values = chipValues();
        const edge = event.key === 'Home' ? 0 : event.key === 'End' ? values.length - 1 : null;
        if (step === 0 && edge === null) return;
        event.preventDefault();
        const next = edge ?? (values.indexOf(comparedPresetId) + step + values.length) % values.length;
        choose(values[next] ?? NO_COMPARISON_VALUE);
        chips.querySelector<HTMLButtonElement>(`button[data-value="${CSS.escape(values[next] ?? NO_COMPARISON_VALUE)}"]`)?.focus();
      });
      chips.appendChild(chip);
    }
  };

  const hide = (): void => {
    backdrop.classList.add('hidden');
    backdrop.classList.remove('flex');
    const target = triggerElement;
    triggerElement = null;
    if (target?.isConnected) target.focus();
  };

  closeButton.addEventListener('click', hide);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) hide();
  });
  backdrop.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      hide();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...card.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter((element) => element.tabIndex >= 0 && (element.offsetParent !== null || element === document.activeElement));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && (document.activeElement === first || document.activeElement === title || !card.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !card.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });

  return {
    open(trigger) {
      triggerElement = trigger;
      comparedPresetId = NO_COMPARISON_VALUE;
      const familyId = agent.getSnapshot().recipe.generatorId;
      const listed = registry.dispatch<{ presets: readonly VehiclePreset[] }>('preset.list', { familyId });
      presets = listed.ok && listed.data ? listed.data.presets : [];
      buildChips();
      paintChips();
      renderSheet();
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
      title.tabIndex = -1;
      title.focus();
    },
    close: hide,
    isOpen: () => !backdrop.classList.contains('hidden'),
    dispose: () => backdrop.remove(),
  };
}
