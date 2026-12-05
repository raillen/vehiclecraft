// Golden fingerprints (IMPLEMENTATION_PLAN 0.1): any change to the geometry of a preset part (positions/indices
// quantized to 0,1 mm, per LOD) or to a baked material map fails with (preset, LOD, part). Refresh only on purpose:
//   GOLDEN_UPDATE=1 npx tsx --test tests/golden.test.ts
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bakeMaterialMaps, createTextureBakeInput } from '../src/core/materials/texture-recipes';
import type { AssetPart } from '../src/model/assets/contract';
import { generateValid, PRESETS, presetRecipe } from './helpers';

type Golden = Record<string, Record<string, string>>;

const GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), 'golden');
const UPDATE = process.env['GOLDEN_UPDATE'] === '1';
const MATERIAL_RESOLUTION = 32;

function fnv(): { feed: (value: number) => void; digest: () => string } {
  let hash = 0x811c9dc5;
  return {
    feed: (value) => {
      for (let shift = 0; shift < 32; shift += 8) hash = Math.imul(hash ^ ((value >>> shift) & 0xff), 0x01000193);
    },
    digest: () => (hash >>> 0).toString(16).padStart(8, '0'),
  };
}

/** World positions quantized to 0,1 mm plus indices: float noise below that never trips the golden. */
function partHash(part: AssetPart): string {
  const h = fnv();
  const [px, py, pz] = part.transform.position;
  const origin = [px, py, pz];
  part.mesh.positions.forEach((value, index) => h.feed(Math.round(((value ?? 0) + (origin[index % 3] ?? 0)) * 10000) | 0));
  part.mesh.indices.forEach((value) => h.feed(value));
  return h.digest();
}

function imageHash(data: Uint8ClampedArray): string {
  const h = fnv();
  data.forEach((value) => h.feed(value));
  return h.digest();
}

function computeGeometry(): Golden {
  const golden: Golden = {};
  for (const preset of PRESETS) {
    for (const lod of [0, 1, 2] as const) {
      const entry: Record<string, string> = {};
      for (const part of generateValid(presetRecipe(preset, lod)).parts) entry[part.partId] = partHash(part);
      golden[`${preset.id}@lod${lod}`] = entry;
    }
  }
  return golden;
}

function computeMaterials(): Golden {
  const golden: Golden = {};
  for (const preset of PRESETS) {
    const asset = generateValid(presetRecipe(preset, 0));
    const entry: Record<string, string> = {};
    for (const part of asset.parts) {
      const maps = bakeMaterialMaps(createTextureBakeInput(part.material, asset.recipe.style, MATERIAL_RESOLUTION));
      entry[part.partId] = [maps.baseColor, maps.normal, maps.metallicRoughness].map((image) => imageHash(image.data)).join('-');
    }
    golden[preset.id] = entry;
  }
  return golden;
}

/** Every (group, key) whose fingerprint differs, was added or vanished, in a readable list. */
function diffGolden(expected: Golden, actual: Golden): string[] {
  const lines: string[] = [];
  for (const group of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
    const before = expected[group] ?? {};
    const after = actual[group] ?? {};
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (before[key] === after[key]) continue;
      lines.push(`${group} · ${key}: ${before[key] === undefined ? 'nova' : after[key] === undefined ? 'removida' : 'mudou'}`);
    }
  }
  return lines;
}

function checkGolden(file: string, actual: Golden): void {
  const path = join(GOLDEN_DIR, file);
  if (UPDATE || !existsSync(path)) {
    mkdirSync(GOLDEN_DIR, { recursive: true });
    writeFileSync(path, `${JSON.stringify(actual, null, 1)}\n`);
    if (!UPDATE) assert.fail(`${file} não existia e foi criado; rode os testes de novo para conferir.`);
    return;
  }
  const diff = diffGolden(JSON.parse(readFileSync(path, 'utf8')) as Golden, actual);
  const shown = diff.slice(0, 40).join('\n  ');
  assert.equal(diff.length, 0, `${diff.length} impressões mudaram em ${file} (se foi de propósito: GOLDEN_UPDATE=1):\n  ${shown}`);
}

describe('golden fingerprints', () => {
  it('geometry of every preset part at LOD 0/1/2 is unchanged', () => checkGolden('car-geometry.json', computeGeometry()));
  it('baked material maps of every preset part are unchanged', () => checkGolden('materials.json', computeMaterials()));
});
