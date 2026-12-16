// Layout and quality search of the gauntlet contact sheets (tools/capture/contact-sheet.ts). Drawing needs a canvas and is
// exercised by scripts/gauntlet-capture.mjs in Chrome; the pure parts are here.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  chooseJpegQuality,
  computeSheetLayout,
  JPEG_QUALITY_STEPS,
  paginateCells,
  SHEET_LABEL_HEIGHT,
  SHEET_PADDING,
  SHEET_TITLE_HEIGHT,
} from '../tools/capture/contact-sheet';

describe('contact sheet pagination', () => {
  it('splits the cells in order into sheets of at most the given size', () => {
    const pages = paginateCells([1, 2, 3, 4, 5, 6, 7], 3);
    assert.deepEqual(pages, [[1, 2, 3], [4, 5, 6], [7]]);
  });

  it('keeps one full sheet and returns no sheet for no cells', () => {
    assert.deepEqual(paginateCells([1, 2, 3], 3), [[1, 2, 3]]);
    assert.deepEqual(paginateCells([], 3), []);
  });

  it('refuses a sheet size that cannot hold a cell', () => {
    assert.throws(() => paginateCells([1], 0), /maxCellsPerSheet deve ser um inteiro positivo/);
    assert.throws(() => paginateCells([1], 2.5), /maxCellsPerSheet/);
  });
});

describe('contact sheet layout', () => {
  it('places thumbnails in rows of the given column count with fixed padding', () => {
    const layout = computeSheetLayout(4, 3, 400, 240);
    const cellHeight = 240 + SHEET_LABEL_HEIGHT;
    assert.deepEqual(layout.cells[0], { x: SHEET_PADDING, y: SHEET_TITLE_HEIGHT + SHEET_PADDING });
    assert.deepEqual(layout.cells[2], { x: SHEET_PADDING + 2 * (400 + SHEET_PADDING), y: SHEET_TITLE_HEIGHT + SHEET_PADDING });
    assert.deepEqual(layout.cells[3], { x: SHEET_PADDING, y: SHEET_TITLE_HEIGHT + SHEET_PADDING + cellHeight + SHEET_PADDING });
    assert.equal(layout.width, SHEET_PADDING + 3 * (400 + SHEET_PADDING));
    assert.equal(layout.height, SHEET_TITLE_HEIGHT + SHEET_PADDING + 2 * (cellHeight + SHEET_PADDING));
  });

  it('keeps room for one row on an empty sheet and refuses zero columns', () => {
    assert.equal(computeSheetLayout(0, 3, 400, 240).cells.length, 0);
    assert.equal(computeSheetLayout(0, 3, 400, 240).height, SHEET_TITLE_HEIGHT + SHEET_PADDING + (240 + SHEET_LABEL_HEIGHT + SHEET_PADDING));
    assert.throws(() => computeSheetLayout(3, 0, 400, 240), /columns deve ser um inteiro positivo/);
  });
});

describe('contact sheet JPEG quality search', () => {
  it('takes the highest quality that fits and stops measuring there', async () => {
    const measured: number[] = [];
    const bytesByQuality = (quality: number): number => Math.round(quality * 1000);
    const chosen = await chooseJpegQuality(async (quality) => {
      measured.push(quality);
      return bytesByQuality(quality);
    }, 700);
    assert.equal(chosen.quality, 0.66);
    assert.equal(chosen.bytes, 660);
    assert.deepEqual(measured, [0.9, 0.82, 0.74, 0.66]);
  });

  it('returns the lowest step, over the limit, when nothing fits', async () => {
    const chosen = await chooseJpegQuality(async () => 10_000, 100);
    assert.equal(chosen.quality, JPEG_QUALITY_STEPS[JPEG_QUALITY_STEPS.length - 1]);
    assert.equal(chosen.bytes, 10_000);
  });
});
