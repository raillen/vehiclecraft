// Gauntlet capture CLI and matrices (scripts/gauntlet-capture.mjs, scripts/gauntlet-matrices.mjs): argument parsing, matrix sizes,
// shot file names and the wave-plan block. Pure parts only; the browser run is exercised by the CLI itself.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyCommandLinePatch, assertUniqueNames, parseCommandLine, resolveOptions, UsageError } from '../scripts/gauntlet-capture.mjs';
import { globalShots, parseWaveMatrix, sentinelShots, shotName } from '../scripts/gauntlet-matrices.mjs';

const block = (json: string): string => `# PLANO\n\n\`\`\`gauntlet-matrix\n${json}\n\`\`\`\n`;
const named = (shots: unknown[]): { name: string }[] => applyCommandLinePatch(shots, null);

describe('command line', () => {
  it('reads flags and options with values', () => {
    const parsed = parseCommandLine(['--matrix', 'sentinelas', '--compare', '--w', '800']);
    assert.deepEqual(parsed, { matrix: 'sentinelas', compare: true, w: '800' });
  });

  it('refuses unknown options and options without a value', () => {
    assert.throws(() => parseCommandLine(['--nope']), UsageError);
    assert.throws(() => parseCommandLine(['--matrix']), /precisa de um valor/);
    assert.throws(() => parseCommandLine(['--matrix', '--compare']), /precisa de um valor/);
  });

  it('resolves defaults: --base is the dev-server URL and the base folder is not an option', () => {
    const options = resolveOptions(parseCommandLine(['--matrix', 'global']));
    assert.equal(options.baseUrl, 'http://127.0.0.1:3020');
    assert.deepEqual(options.size, { width: 1000, height: 600 });
    assert.deepEqual(options.limits, {});
    assert.throws(() => parseCommandLine(['--base-dir', 'x']), UsageError);
  });

  it('requires a known matrix, a plan for "onda" and refuses --compare with --approve', () => {
    assert.throws(() => resolveOptions(parseCommandLine([])), /--matrix/);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'tudo'])), UsageError);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'onda'])), /--plano/);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'global', '--compare', '--approve'])), /não os dois/);
  });

  it('validates numbers and the patch JSON', () => {
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'global', '--w', '50'])), /entre 200 e 4000/);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'global', '--limit-fraction', '2'])), UsageError);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'global', '--patch', '{nope'])), /JSON válido/);
    assert.throws(() => resolveOptions(parseCommandLine(['--matrix', 'global', '--patch', '[1]'])), /objeto JSON/);
    const options = resolveOptions(parseCommandLine(['--matrix', 'global', '--patch', '{"car.mirrorShiftUpMm":10}', '--limit-fraction', '0.01']));
    assert.deepEqual(options.patch, { 'car.mirrorShiftUpMm': 10 });
    assert.deepEqual(options.limits, { changedPixelFraction: 0.01 });
  });
});

describe('matrices', () => {
  it('has 36 sentinel shots and 429 global shots, each with a unique file name', () => {
    assert.equal(sentinelShots().length, 36);
    assert.equal(globalShots().length, 429);
    assert.doesNotThrow(() => assertUniqueNames(named(sentinelShots())));
    assert.doesNotThrow(() => assertUniqueNames(named(globalShots())));
  });

  it('keeps the plain stem for shots without eye, at or patch (the approved base keeps its names)', () => {
    assert.equal(shotName(sentinelShots()[0]), 'base_three-quarter_realistic-pbr');
  });

  it('gives different names when only eye, at or patch change, and the same name for the same values', () => {
    const shot = { preset: 'car.base', view: 'three-quarter', lod: '0', open: '0', style: 'stylized-hq', env: 'studio' };
    const variants = [shot, { ...shot, eye: '1,1,1', at: '0,0,0' }, { ...shot, eye: '2,1,1', at: '0,0,0' }, { ...shot, eye: '1,1,1', at: '0,0,1' }, { ...shot, patch: { 'base.length': 4.4 } }, { ...shot, patch: { 'base.length': 4.5 } }];
    assert.equal(new Set(variants.map(shotName)).size, variants.length);
    assert.equal(shotName({ ...shot, patch: { a: 1, b: 2 } }), shotName({ ...shot, patch: { b: 2, a: 1 } }));
    assert.match(shotName(variants[1]), /_closeup_[0-9a-f]{6}$/);
  });

  it('keeps the names of the base when a patch is planted from the command line', () => {
    const planted = applyCommandLinePatch(sentinelShots(), { 'car.mirrorShiftUpMm': 10 });
    assert.deepEqual(planted.map((shot: { name: string }) => shot.name), sentinelShots().map(shotName));
  });

  it('refuses two shots that would write the same file', () => {
    const shot = { preset: 'car.base', view: 'side', lod: '0', open: '0', style: 'stylized-hq', env: 'studio' };
    assert.throws(() => assertUniqueNames(named([shot, { ...shot }])), /mesmo arquivo/);
  });
});

describe('parseWaveMatrix', () => {
  it('reads shots, applies defaults and keeps eye, at and patch', () => {
    const shots = parseWaveMatrix(block('{"shots":[{"preset":"car.base","view":"side"},{"preset":"car.base","view":"side","eye":"1,1,1","at":"0,0,0","open":true,"patch":{"base.palette":"custom"}}]}'));
    assert.equal(shots.length, 2);
    assert.deepEqual([shots[0].lod, shots[0].open, shots[0].style, shots[0].env], ['0', '0', 'realistic-pbr', 'studio']);
    assert.deepEqual([shots[1].open, shots[1].eye, shots[1].patch], ['1', '1,1,1', { 'base.palette': 'custom' }]);
  });

  it('refuses a missing block, invalid JSON, an empty list, unknown keys, a lone eye/at and an unknown env', () => {
    assert.throws(() => parseWaveMatrix('# sem bloco'), /não tem um bloco/);
    assert.throws(() => parseWaveMatrix(block('{nope')), /JSON válido/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[]}')), /ao menos uma tomada/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[{"preset":"car.base","view":"side","zoom":2}]}')), /chaves desconhecidas: zoom/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[{"preset":"car.base","view":"side","eye":"1,1,1"}]}')), /devem vir juntos/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[{"preset":"car.base","view":"side","env":"noite"}]}')), /env "noite" não existe/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[{"view":"side"}]}')), /"preset" é obrigatório/);
    assert.throws(() => parseWaveMatrix(block('{"shots":[{"preset":"car.base","view":"side","patch":[1]}]}')), /"patch" deve ser um objeto/);
  });
});
