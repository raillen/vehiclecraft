// Contact sheets of the quality gauntlet: a labelled grid of thumbnails drawn on a canvas and encoded as a JPEG under a
// byte limit. The layout and the quality search are pure (tests/capture-contact-sheet.test.ts); the drawing needs a canvas.

export interface ContactSheetCell {
  /** Two label lines under the thumbnail. */
  readonly labelLines: readonly [string, string];
  /** JPEG/PNG data URL of the capture; null when the shot failed. */
  readonly imageDataUrl: string | null;
  /** Why the shot failed, drawn in place of the thumbnail. */
  readonly errorMessage?: string;
}

export interface ContactSheetOptions {
  readonly title: string;
  readonly columns: number;
  readonly thumbnailWidth: number;
  readonly maxCellsPerSheet: number;
  readonly maxBytes: number;
}

export interface ContactSheetResult {
  readonly dataUrl: string;
  readonly bytes: number;
  readonly quality: number;
  readonly width: number;
  readonly height: number;
  readonly cellCount: number;
}

export interface SheetLayout {
  readonly width: number;
  readonly height: number;
  readonly cells: readonly { readonly x: number; readonly y: number }[];
}

export const SHEET_PADDING = 8;
export const SHEET_TITLE_HEIGHT = 30;
export const SHEET_LABEL_HEIGHT = 34;
/** Highest first: the first quality whose JPEG fits the byte limit wins. */
export const JPEG_QUALITY_STEPS: readonly number[] = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34, 0.26];

export function paginateCells<T>(cells: readonly T[], maxCellsPerSheet: number): readonly (readonly T[])[] {
  if (!Number.isInteger(maxCellsPerSheet) || maxCellsPerSheet < 1) throw new Error(`maxCellsPerSheet deve ser um inteiro positivo, recebi ${maxCellsPerSheet}.`);
  const pages: T[][] = [];
  for (let start = 0; start < cells.length; start += maxCellsPerSheet) pages.push(cells.slice(start, start + maxCellsPerSheet));
  return pages;
}

export function computeSheetLayout(cellCount: number, columns: number, thumbnailWidth: number, thumbnailHeight: number): SheetLayout {
  if (!Number.isInteger(columns) || columns < 1) throw new Error(`columns deve ser um inteiro positivo, recebi ${columns}.`);
  const rows = Math.max(1, Math.ceil(cellCount / columns));
  const cellHeight = thumbnailHeight + SHEET_LABEL_HEIGHT;
  const cells = Array.from({ length: cellCount }, (_, index) => ({
    x: SHEET_PADDING + (index % columns) * (thumbnailWidth + SHEET_PADDING),
    y: SHEET_TITLE_HEIGHT + SHEET_PADDING + Math.floor(index / columns) * (cellHeight + SHEET_PADDING),
  }));
  return {
    width: SHEET_PADDING + columns * (thumbnailWidth + SHEET_PADDING),
    height: SHEET_TITLE_HEIGHT + SHEET_PADDING + rows * (cellHeight + SHEET_PADDING),
    cells,
  };
}

/** Highest quality whose encoded size fits `maxBytes`, or the lowest step when none fits (the caller reports the overflow). */
export async function chooseJpegQuality(measureBytes: (quality: number) => Promise<number>, maxBytes: number, steps: readonly number[] = JPEG_QUALITY_STEPS): Promise<{ readonly quality: number; readonly bytes: number }> {
  let lastTried = { quality: steps[steps.length - 1] ?? 0.26, bytes: Number.POSITIVE_INFINITY };
  for (const quality of steps) {
    const bytes = await measureBytes(quality);
    lastTried = { quality, bytes };
    if (bytes <= maxBytes) return lastTried;
  }
  return lastTried;
}

const SHEET_BACKGROUND = '#16181c';
const SHEET_TEXT = '#e6e9ee';
const SHEET_MUTED_TEXT = '#9aa3b2';
const SHEET_ERROR = '#ff6b6b';
const LABEL_FONT = '12px ui-monospace, "DejaVu Sans Mono", monospace';
const TITLE_FONT = 'bold 15px ui-monospace, "DejaVu Sans Mono", monospace';
const MAX_ERROR_LINES = 6;

async function decodeDataUrl(dataUrl: string): Promise<ImageBitmap> {
  const response = await fetch(dataUrl);
  return createImageBitmap(await response.blob());
}

function drawWrappedText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
  const characters = Math.max(8, Math.floor(maxWidth / 7.2));
  const lines: string[] = [];
  for (let start = 0; start < text.length && lines.length < MAX_ERROR_LINES; start += characters) lines.push(text.slice(start, start + characters));
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
}

async function drawCell(context: CanvasRenderingContext2D, cell: ContactSheetCell, position: { readonly x: number; readonly y: number }, thumbnailWidth: number, thumbnailHeight: number): Promise<void> {
  if (cell.imageDataUrl) {
    const bitmap = await decodeDataUrl(cell.imageDataUrl);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, position.x, position.y, thumbnailWidth, thumbnailHeight);
    bitmap.close();
  } else {
    context.fillStyle = '#2a1214';
    context.fillRect(position.x, position.y, thumbnailWidth, thumbnailHeight);
    context.strokeStyle = SHEET_ERROR;
    context.strokeRect(position.x + 0.5, position.y + 0.5, thumbnailWidth - 1, thumbnailHeight - 1);
    context.fillStyle = SHEET_ERROR;
    context.fillText('ERRO NA TOMADA', position.x + 10, position.y + 20);
    drawWrappedText(context, cell.errorMessage ?? 'sem imagem', position.x + 10, position.y + 40, thumbnailWidth - 20, 15);
  }
  context.fillStyle = SHEET_TEXT;
  context.fillText(cell.labelLines[0], position.x + 2, position.y + thumbnailHeight + 14);
  context.fillStyle = SHEET_MUTED_TEXT;
  context.fillText(cell.labelLines[1], position.x + 2, position.y + thumbnailHeight + 29);
}

function encodeCanvasBytes(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('O canvas não conseguiu gerar o JPEG da folha de contato.'))), 'image/jpeg', quality));
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não consegui ler o JPEG da folha de contato.'));
    reader.readAsDataURL(blob);
  });
}

async function renderSheet(title: string, cells: readonly ContactSheetCell[], options: ContactSheetOptions, aspectRatio: number): Promise<ContactSheetResult> {
  const thumbnailHeight = Math.round(options.thumbnailWidth / aspectRatio);
  const layout = computeSheetLayout(cells.length, options.columns, options.thumbnailWidth, thumbnailHeight);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Este navegador não deu um contexto 2D ao canvas da folha de contato.');
  context.fillStyle = SHEET_BACKGROUND;
  context.fillRect(0, 0, layout.width, layout.height);
  context.textBaseline = 'alphabetic';
  context.font = TITLE_FONT;
  context.fillStyle = SHEET_TEXT;
  context.fillText(title, SHEET_PADDING, SHEET_TITLE_HEIGHT - 8);
  context.font = LABEL_FONT;
  for (const [index, cell] of cells.entries()) {
    const position = layout.cells[index];
    if (position) await drawCell(context, cell, position, options.thumbnailWidth, thumbnailHeight);
  }
  const chosen = await chooseJpegQuality(async (quality) => (await encodeCanvasBytes(canvas, quality)).size, options.maxBytes);
  const blob = await encodeCanvasBytes(canvas, chosen.quality);
  return { dataUrl: await readAsDataUrl(blob), bytes: blob.size, quality: chosen.quality, width: layout.width, height: layout.height, cellCount: cells.length };
}

/** Draws every cell into sheets of at most `maxCellsPerSheet` thumbnails; each JPEG is as good as `maxBytes` allows. */
export async function buildContactSheets(cells: readonly ContactSheetCell[], options: ContactSheetOptions, aspectRatio: number): Promise<readonly ContactSheetResult[]> {
  const pages = paginateCells(cells, options.maxCellsPerSheet);
  const sheets: ContactSheetResult[] = [];
  for (const [pageIndex, page] of pages.entries()) {
    const pageTitle = `${options.title} · folha ${pageIndex + 1}/${pages.length} · ${page.length} tomadas`;
    sheets.push(await renderSheet(pageTitle, page, options, aspectRatio));
  }
  return sheets;
}
