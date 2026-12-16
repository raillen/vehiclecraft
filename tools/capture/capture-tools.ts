// Page-side tools of the quality gauntlet, published as window.__CAPTURE_TOOLS__ by capture.ts and driven by
// scripts/gauntlet-capture.mjs: image comparison (regression), the comparison panel of a failed shot, contact sheets.
import { buildContactSheets, type ContactSheetCell, type ContactSheetResult } from './contact-sheet';
import {
  DEFAULT_CHANNEL_THRESHOLD,
  DEFAULT_DIFFERENCE_LIMITS,
  exceedsDifferenceLimits,
  measureImageDifference,
  renderDifferenceImage,
  type DifferenceLimits,
  type ImageDifference,
  type RgbaImage,
} from './image-difference';

export interface CompareImagesInput {
  readonly baseDataUrl: string;
  readonly currentDataUrl: string;
  readonly channelThreshold?: number;
  readonly limits?: Partial<DifferenceLimits>;
}

export type CompareImagesResult =
  | { readonly ok: true; readonly difference: ImageDifference; readonly limits: DifferenceLimits; readonly exceeds: boolean }
  | { readonly ok: false; readonly error: string };

export interface BuildSheetsInput {
  readonly title: string;
  readonly cells: readonly ContactSheetCell[];
  readonly aspectRatio: number;
  readonly columns?: number;
  readonly thumbnailWidth?: number;
  readonly maxBytes?: number;
  readonly maxCellsPerSheet?: number;
}

export interface CaptureTools {
  readonly compareImages: (input: CompareImagesInput) => Promise<CompareImagesResult>;
  readonly renderComparisonPanel: (input: CompareImagesInput) => Promise<string>;
  readonly buildContactSheets: (input: BuildSheetsInput) => Promise<readonly ContactSheetResult[]>;
}

const DEFAULT_COLUMNS = 3;
const DEFAULT_THUMBNAIL_WIDTH = 400;
const DEFAULT_MAX_SHEET_BYTES = 400 * 1024;
const DEFAULT_CELLS_PER_SHEET = 15;
const PANEL_WIDTH = 640;
const PANEL_JPEG_QUALITY = 0.8;

async function decodeToPixels(dataUrl: string): Promise<RgbaImage> {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Este navegador não deu um contexto 2D para decodificar a captura.');
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  return { width: pixels.width, height: pixels.height, data: pixels.data };
}

async function decodePair(input: CompareImagesInput): Promise<{ readonly base: RgbaImage; readonly current: RgbaImage }> {
  return { base: await decodeToPixels(input.baseDataUrl), current: await decodeToPixels(input.currentDataUrl) };
}

async function compareImages(input: CompareImagesInput): Promise<CompareImagesResult> {
  try {
    const { base, current } = await decodePair(input);
    const limits: DifferenceLimits = { ...DEFAULT_DIFFERENCE_LIMITS, ...input.limits };
    const difference = measureImageDifference(base, current, input.channelThreshold ?? DEFAULT_CHANNEL_THRESHOLD);
    return { ok: true, difference, limits, exceeds: exceedsDifferenceLimits(difference, limits) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function putPixels(context: CanvasRenderingContext2D, image: RgbaImage, offsetX: number, scale: number): void {
  const source = document.createElement('canvas');
  source.width = image.width;
  source.height = image.height;
  const sourceContext = source.getContext('2d');
  if (!sourceContext) throw new Error('Este navegador não deu um contexto 2D para montar o painel de comparação.');
  sourceContext.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
  context.drawImage(source, offsetX, 0, image.width * scale, image.height * scale);
}

/** One JPEG with base | atual | diferença side by side, so a failed shot can be read without opening three files. */
async function renderComparisonPanel(input: CompareImagesInput): Promise<string> {
  const { base, current } = await decodePair(input);
  const difference = renderDifferenceImage(base, current, input.channelThreshold ?? DEFAULT_CHANNEL_THRESHOLD);
  const scale = PANEL_WIDTH / base.width;
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_WIDTH * 3;
  canvas.height = Math.round(base.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Este navegador não deu um contexto 2D para montar o painel de comparação.');
  [base, current, difference].forEach((image, index) => putPixels(context, image, index * PANEL_WIDTH, scale));
  return canvas.toDataURL('image/jpeg', PANEL_JPEG_QUALITY);
}

async function buildSheets(input: BuildSheetsInput): Promise<readonly ContactSheetResult[]> {
  return buildContactSheets(
    input.cells,
    {
      title: input.title,
      columns: input.columns ?? DEFAULT_COLUMNS,
      thumbnailWidth: input.thumbnailWidth ?? DEFAULT_THUMBNAIL_WIDTH,
      maxBytes: input.maxBytes ?? DEFAULT_MAX_SHEET_BYTES,
      maxCellsPerSheet: input.maxCellsPerSheet ?? DEFAULT_CELLS_PER_SHEET,
    },
    input.aspectRatio,
  );
}

export function createCaptureTools(): CaptureTools {
  return { compareImages, renderComparisonPanel, buildContactSheets: buildSheets };
}
