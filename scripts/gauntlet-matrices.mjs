// Capture matrices of the quality gauntlet (docs/gauntlet/README.md). Pure data and parsing: no browser, no file system.
// A shot is { preset, view, lod, open, style, env, eye?, at?, patch? }; scripts/gauntlet-capture.mjs runs them.

import { createHash } from 'node:crypto';
import { shotFileStem } from './capture-session.mjs';

export const STYLES = ['realistic-pbr', 'stylized-hq', 'retro-ps1'];

export const SENTINEL_PRESETS = ['car.base', 'car.hot-hatch', 'car.suv-urbano', 'car.picape-cabine-dupla', 'car.tuner-rx7', 'car.eletrico-urbano'];
export const SENTINEL_VIEWS = ['three-quarter', 'rear-three-quarter'];

export const GLOBAL_PRESETS = [
  'car.base', 'car.hot-hatch', 'car.sedan-familiar', 'car.perua', 'car.suv-urbano', 'car.picape-cabine-dupla',
  'car.tuner-rx7', 'car.eletrico-urbano', 'car.cupe-classico', 'car.conversivel-roadster', 'car.fusca',
];
export const GLOBAL_VIEWS = ['side', 'front', 'back', 'top', 'three-quarter', 'rear-three-quarter', 'interior', 'cabin'];
/** Views that are also shot at the lower detail levels, where silhouette and proportion are what changes. */
export const LOWER_LOD_VIEWS = ['three-quarter', 'side'];
export const LOWER_LODS = ['1', '2'];
export const OPEN_POSE_VIEW = 'three-quarter';

const SHOT_DEFAULTS = { lod: '0', open: '0', style: 'realistic-pbr', env: 'studio' };
const KNOWN_SHOT_KEYS = new Set(['preset', 'view', 'lod', 'open', 'style', 'env', 'eye', 'at', 'patch']);
const ENVIRONMENTS = ['studio', 'zebra'];
const MATRIX_BLOCK_PATTERN = /```gauntlet-matrix\s*\n([\s\S]*?)\n```/;
export const MATRIX_NAMES = ['sentinelas', 'global', 'onda'];

function shotOf(preset, view, style, extra = {}) {
  return { ...SHOT_DEFAULTS, preset, view, style, ...extra };
}

/** 6 presets x 2 views x 3 styles at LOD 0 = 36 shots. */
export function sentinelShots() {
  return SENTINEL_PRESETS.flatMap((preset) => SENTINEL_VIEWS.flatMap((view) => STYLES.map((style) => shotOf(preset, view, style))));
}

/** Per preset: 8 views + the open pose in three-quarter + LOD 1 and 2 in three-quarter and side, all x 3 styles = 39 shots. */
export function globalShots() {
  return GLOBAL_PRESETS.flatMap((preset) => [
    ...GLOBAL_VIEWS.flatMap((view) => STYLES.map((style) => shotOf(preset, view, style))),
    ...STYLES.map((style) => shotOf(preset, OPEN_POSE_VIEW, style, { open: '1' })),
    ...LOWER_LODS.flatMap((lod) => LOWER_LOD_VIEWS.flatMap((view) => STYLES.map((style) => shotOf(preset, view, style, { lod })))),
  ]);
}

function requireText(value, key, position) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`Tomada ${position} do bloco gauntlet-matrix: "${key}" é obrigatório e deve ser texto.`);
  return value.trim();
}

function normalizeOpen(value, position) {
  if (value === undefined || value === false || value === 0 || value === '0' || value === 'false') return '0';
  if (value === true || value === 1 || value === '1' || value === 'true') return '1';
  if (typeof value === 'string' && value.trim() !== '') return value.trim();
  throw new Error(`Tomada ${position} do bloco gauntlet-matrix: "open" aceita 0, 1, true, false ou o id de um pivô.`);
}

function normalizeShot(rawShot, index) {
  const position = `#${index + 1}`;
  if (typeof rawShot !== 'object' || rawShot === null || Array.isArray(rawShot)) throw new Error(`Tomada ${position} do bloco gauntlet-matrix não é um objeto.`);
  const unknownKeys = Object.keys(rawShot).filter((key) => !KNOWN_SHOT_KEYS.has(key));
  if (unknownKeys.length > 0) throw new Error(`Tomada ${position} do bloco gauntlet-matrix tem chaves desconhecidas: ${unknownKeys.join(', ')}. Aceitas: ${[...KNOWN_SHOT_KEYS].join(', ')}.`);
  const shot = {
    ...SHOT_DEFAULTS,
    preset: requireText(rawShot.preset, 'preset', position),
    view: requireText(rawShot.view, 'view', position),
    lod: String(rawShot.lod ?? SHOT_DEFAULTS.lod),
    open: normalizeOpen(rawShot.open, position),
    style: rawShot.style === undefined ? SHOT_DEFAULTS.style : requireText(rawShot.style, 'style', position),
    env: rawShot.env === undefined ? SHOT_DEFAULTS.env : requireText(rawShot.env, 'env', position),
  };
  if (!ENVIRONMENTS.includes(shot.env)) throw new Error(`Tomada ${position} do bloco gauntlet-matrix: env "${shot.env}" não existe. Use ${ENVIRONMENTS.join(' ou ')}.`);
  if ((rawShot.eye === undefined) !== (rawShot.at === undefined)) throw new Error(`Tomada ${position} do bloco gauntlet-matrix: "eye" e "at" devem vir juntos (close-up).`);
  if (rawShot.eye !== undefined) {
    shot.eye = requireText(rawShot.eye, 'eye', position);
    shot.at = requireText(rawShot.at, 'at', position);
  }
  if (rawShot.patch !== undefined) {
    if (typeof rawShot.patch !== 'object' || rawShot.patch === null || Array.isArray(rawShot.patch)) throw new Error(`Tomada ${position} do bloco gauntlet-matrix: "patch" deve ser um objeto de parâmetros.`);
    shot.patch = rawShot.patch;
  }
  return shot;
}

/** Reads the shots of the ```gauntlet-matrix JSON block of a wave plan (markdown text). */
export function parseWaveMatrix(markdown) {
  const block = MATRIX_BLOCK_PATTERN.exec(markdown);
  if (!block) throw new Error('O plano não tem um bloco ```gauntlet-matrix. Acrescente um bloco JSON { "shots": [ { "preset": "...", "view": "..." } ] } ao PLANO da onda.');
  let parsed;
  try {
    parsed = JSON.parse(block[1]);
  } catch (error) {
    throw new Error(`O bloco gauntlet-matrix não é JSON válido: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!Array.isArray(parsed?.shots) || parsed.shots.length === 0) throw new Error('O bloco gauntlet-matrix precisa de "shots": uma lista com ao menos uma tomada.');
  return parsed.shots.map(normalizeShot);
}

const VARIANT_HASH_LENGTH = 6;
const sortedEntries = (record) => Object.entries(record).sort(([left], [right]) => left.localeCompare(right));

/**
 * File name of a shot. Eye, at and patch change the picture without changing the stem, so any of them adds a short hash
 * of their values; two shots that differ only there never share a file. Shots without them keep the plain stem.
 */
export function shotName(shot) {
  const patchEntries = shot.patch ? sortedEntries(shot.patch) : [];
  if (!shot.eye && !shot.at && patchEntries.length === 0) return shotFileStem(shot);
  const hash = createHash('sha1').update(JSON.stringify({ eye: shot.eye ?? null, at: shot.at ?? null, patch: patchEntries })).digest('hex').slice(0, VARIANT_HASH_LENGTH);
  return `${shotFileStem(shot)}${shot.eye ? '_closeup' : ''}_${hash}`;
}
