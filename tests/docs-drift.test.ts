// Anti-drift (IMPLEMENTATION_PLAN 0.2): parameter and preset counts quoted in the living docs must match the code.
// CHANGELOG is history and stays out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { car, PRESETS } from './helpers';

const DOCS = ['README.md', 'ROADMAP.md', 'docs/vehicles/families/ground.car.md'];

const total = car.schema.length;
const own = car.schema.filter((definition) => definition.key.startsWith('car.')).length;
const COUNTS: readonly (readonly [RegExp, number, string])[] = [
  [/(\d+) parâmetros/g, total, 'parâmetros (total)'],
  [/(\d+) próprios/g, own, 'parâmetros próprios'],
  [/(\d+) herdados/g, total - own, 'parâmetros herdados'],
  [/(\d+) presets/g, PRESETS.length, 'presets'],
];

describe('docs do not drift from the code', () => {
  for (const doc of DOCS) {
    it(`${doc} quotes the current parameter and preset counts`, () => {
      const text = readFileSync(doc, 'utf8');
      for (const [pattern, expected, label] of COUNTS) {
        for (const match of text.matchAll(pattern)) {
          assert.equal(Number(match[1]), expected, `${doc} diz "${match[0]}", o código tem ${expected} ${label}`);
        }
      }
    });
  }
});
