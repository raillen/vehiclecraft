#!/usr/bin/env node
// Capture matrices, visual regression and contact sheets of the quality gauntlet (docs/gauntlet/README.md, seção "Ferramentas").
// Drives tools/capture/capture.html in headless Chrome with SwiftShader (scripts/capture-session.mjs). No dependency.
//
// Usage: node scripts/gauntlet-capture.mjs --matrix sentinelas|global|onda [--plano <PLANO.md>] [--out <dir>]
//          [--contact-dir <dir>] [--compare | --approve] [--patch '<json>'] [--base http://127.0.0.1:3020]
//          [--chrome <bin>] [--w 1000] [--h 600] [--quality 72] [--timeout <seconds per shot>]
//          [--limit-fraction <0..1>] [--limit-mean <0..255>]
// Exit code 1 when any shot fails (generation error, `error:` diagnostic, console error, above the regression limit,
// no approved base) or a contact sheet passes 400 KB.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCaptureUrl, buildToolsUrl, DEFAULT_BASE_URL, openCaptureSession } from './capture-session.mjs';
import { globalShots, MATRIX_NAMES, parseWaveMatrix, sentinelShots, shotName } from './gauntlet-matrices.mjs';

const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APPROVED_BASE_DIRECTORY = join(REPOSITORY_ROOT, 'docs', 'gauntlet', 'base');
const DEFAULT_OUTPUT_ROOT = join(REPOSITORY_ROOT, 'captures');
const DEFAULT_WIDTH = 1000;
const DEFAULT_HEIGHT = 600;
const DEFAULT_JPEG_QUALITY = 72;
const DEFAULT_SHOT_TIMEOUT_SECONDS = 180;
const TOOLS_PAGE_TIMEOUT_MILLISECONDS = 60_000;
const SHEET_EVALUATE_TIMEOUT_MILLISECONDS = 300_000;
const MAX_SHEET_BYTES = 400 * 1024;
const MAX_CELLS_PER_SHEET = 15;
const SHOT_ERROR_DIAGNOSTIC_PREFIX = 'error:';

const VALUE_OPTIONS = ['matrix', 'plano', 'out', 'contact-dir', 'patch', 'base', 'chrome', 'w', 'h', 'quality', 'timeout', 'limit-fraction', 'limit-mean'];
const FLAG_OPTIONS = ['compare', 'approve', 'help'];
export const USAGE = `Uso: node scripts/gauntlet-capture.mjs --matrix ${MATRIX_NAMES.join('|')} [--plano <PLANO.md>] [--out <dir>] [--contact-dir <dir>]
       [--compare | --approve] [--patch '<json>'] [--base ${DEFAULT_BASE_URL}] [--chrome <bin>]
       [--w ${DEFAULT_WIDTH}] [--h ${DEFAULT_HEIGHT}] [--quality ${DEFAULT_JPEG_QUALITY}] [--timeout ${DEFAULT_SHOT_TIMEOUT_SECONDS}]
       [--limit-fraction <0..1>] [--limit-mean <0..255>]`;

export class UsageError extends Error {}

export function parseCommandLine(argumentsList) {
  const parsed = {};
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index];
    const name = argument.startsWith('--') ? argument.slice(2) : null;
    if (name && FLAG_OPTIONS.includes(name)) {
      parsed[name] = true;
    } else if (name && VALUE_OPTIONS.includes(name)) {
      const value = argumentsList[index + 1];
      if (value === undefined || (value.startsWith('--') && !value.startsWith('---'))) throw new UsageError(`A opção --${name} precisa de um valor.`);
      parsed[name] = value;
      index += 1;
    } else {
      throw new UsageError(`Opção desconhecida: ${argument}.`);
    }
  }
  return parsed;
}

function readNumber(parsed, name, fallback, { minimum, maximum }) {
  if (parsed[name] === undefined) return fallback;
  const value = Number(parsed[name]);
  if (!Number.isFinite(value) || value < minimum || value > maximum) throw new UsageError(`--${name} deve ser um número entre ${minimum} e ${maximum}; recebi "${parsed[name]}".`);
  return value;
}

function readJsonObject(text, optionName) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new UsageError(`--${optionName} não é JSON válido (${error instanceof Error ? error.message : String(error)}). Exemplo: --patch '{"base.primaryColor":"#d0021b"}'.`);
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new UsageError(`--${optionName} deve ser um objeto JSON de parâmetros.`);
  return value;
}

export function resolveOptions(parsed) {
  if (!MATRIX_NAMES.includes(parsed.matrix)) throw new UsageError(`Informe --matrix com uma de: ${MATRIX_NAMES.join(', ')}.`);
  if (parsed.matrix === 'onda' && !parsed.plano) throw new UsageError('A matriz "onda" lê o bloco gauntlet-matrix de um PLANO: informe --plano <arquivo>.');
  if (parsed.compare && parsed.approve) throw new UsageError('Use --compare ou --approve, não os dois: aprovar grava a base nova sem compará-la com a antiga.');
  const limits = {};
  if (parsed['limit-fraction'] !== undefined) limits.changedPixelFraction = readNumber(parsed, 'limit-fraction', 0, { minimum: 0, maximum: 1 });
  if (parsed['limit-mean'] !== undefined) limits.meanChannelDelta = readNumber(parsed, 'limit-mean', 0, { minimum: 0, maximum: 255 });
  return {
    matrix: parsed.matrix,
    planPath: parsed.plano ? resolve(parsed.plano) : null,
    outputDirectory: parsed.out ? resolve(parsed.out) : null,
    contactDirectory: parsed['contact-dir'] ? resolve(parsed['contact-dir']) : null,
    isCompare: Boolean(parsed.compare),
    isApprove: Boolean(parsed.approve),
    patch: parsed.patch ? readJsonObject(parsed.patch, 'patch') : null,
    baseUrl: parsed.base ?? DEFAULT_BASE_URL,
    chromeBinary: parsed.chrome ?? process.env.CHROME_BIN ?? 'google-chrome',
    size: { width: readNumber(parsed, 'w', DEFAULT_WIDTH, { minimum: 200, maximum: 4000 }), height: readNumber(parsed, 'h', DEFAULT_HEIGHT, { minimum: 200, maximum: 4000 }) },
    jpegQuality: readNumber(parsed, 'quality', DEFAULT_JPEG_QUALITY, { minimum: 1, maximum: 100 }),
    timeoutMilliseconds: readNumber(parsed, 'timeout', DEFAULT_SHOT_TIMEOUT_SECONDS, { minimum: 5, maximum: 3600 }) * 1000,
    limits,
  };
}

export function loadMatrix(options) {
  if (options.matrix === 'sentinelas') return { label: 'sentinelas', shots: sentinelShots() };
  if (options.matrix === 'global') return { label: 'global', shots: globalShots() };
  if (!existsSync(options.planPath)) throw new UsageError(`O plano ${options.planPath} não existe. Informe o caminho do PLANO.md da onda em --plano.`);
  return { label: `onda-${basename(dirname(options.planPath))}`, shots: parseWaveMatrix(readFileSync(options.planPath, 'utf8')) };
}

/**
 * The command-line patch wins over the patch written in the matrix, so one planted change applies to every shot.
 * Names are fixed before it is applied: a planted run must keep the file names of the approved base to be compared with it.
 */
export function applyCommandLinePatch(shots, patch) {
  const named = shots.map((shot) => ({ ...shot, name: shotName(shot) }));
  if (!patch) return named;
  return named.map((shot) => ({ ...shot, patch: { ...shot.patch, ...patch } }));
}

export function assertUniqueNames(shots) {
  const seen = new Set();
  for (const { name } of shots) {
    if (seen.has(name)) throw new UsageError(`Duas tomadas da matriz geram o mesmo arquivo (${name}). Diferencie preset, view, lod, open, style, env, eye/at ou patch.`);
    seen.add(name);
  }
}

const toDataUrl = (jpegBytes) => `data:image/jpeg;base64,${jpegBytes.toString('base64')}`;
const presetLabel = (preset) => preset.replace(/^car\./, '');
const writeBytes = (filePath, bytes) => {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, bytes);
};

async function assertDevServerResponds(baseUrl) {
  try {
    const response = await fetch(`${baseUrl}/tools/capture/capture.html`);
    if (response.ok) return;
    throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    throw new UsageError(`O servidor de desenvolvimento não respondeu em ${baseUrl} (${error instanceof Error ? error.message : String(error)}). Suba-o com "npm run dev" (porta 3020) ou informe --base.`);
  }
}

/** Why a captured shot is not acceptable: a failed generation, an `error:` diagnostic or a console error. */
function listShotProblems(state, consoleErrors) {
  const problems = [];
  if (!state.ready || state.error) problems.push(state.error ?? 'a página não ficou pronta');
  for (const diagnostic of state.info?.diagnostics ?? []) if (diagnostic.startsWith(SHOT_ERROR_DIAGNOSTIC_PREFIX)) problems.push(`diagnóstico ${diagnostic}`);
  for (const message of consoleErrors) problems.push(message);
  return problems;
}

async function captureShot(session, options, shot, position, runIdentifier) {
  const startedAt = Date.now();
  const token = `${runIdentifier}-${position}`;
  const state = await session.navigateAndWait(buildCaptureUrl(options.baseUrl, shot, options.size, token), token, options.timeoutMilliseconds);
  const consoleErrors = session.drainProblems();
  const jpeg = state.ready && !state.error ? await session.takeScreenshot({ format: 'jpeg', quality: options.jpegQuality }) : null;
  const problems = listShotProblems(state, consoleErrors);
  return { name: shot.name, shot, info: state.info ?? {}, consoleErrors, jpeg, problems, status: problems.length > 0 ? 'erro' : 'ok', seconds: (Date.now() - startedAt) / 1000 };
}

async function openToolsPage(session, baseUrl, runIdentifier) {
  const token = `${runIdentifier}-tools`;
  const state = await session.navigateAndWait(buildToolsUrl(baseUrl, token), token, TOOLS_PAGE_TIMEOUT_MILLISECONDS);
  if (!state.ready || state.error) throw new Error(`A página de ferramentas da captura não abriu: ${state.error ?? 'tempo esgotado'}.`);
}

const callPageTool = (session, toolName, input, timeoutMilliseconds) => session.evaluate(`window.__CAPTURE_TOOLS__.${toolName}(${JSON.stringify(input)})`, timeoutMilliseconds);

function describeDifference(difference, limits) {
  return `${(difference.changedPixelFraction * 100).toFixed(3)} % dos pixels mudaram (limite ${(limits.changedPixelFraction * 100).toFixed(3)} %), diferença média ${difference.meanChannelDelta.toFixed(3)} (limite ${limits.meanChannelDelta})`;
}

async function compareRecord(session, record, context) {
  const baseFile = join(context.baseDirectory, `${record.name}.jpg`);
  if (!existsSync(baseFile)) {
    record.status = 'sem-base';
    record.problems.push(`Não há base aprovada em ${relative(REPOSITORY_ROOT, baseFile)}. Confira as folhas de contato e rode com --approve.`);
    return;
  }
  const input = { baseDataUrl: toDataUrl(readFileSync(baseFile)), currentDataUrl: toDataUrl(record.jpeg), limits: context.options.limits };
  const result = await callPageTool(session, 'compareImages', input, SHEET_EVALUATE_TIMEOUT_MILLISECONDS);
  if (!result.ok) {
    record.status = 'erro';
    record.problems.push(result.error);
    return;
  }
  record.difference = result.difference;
  record.limits = result.limits;
  if (!result.exceeds) return;
  record.status = 'acima-do-limite';
  record.problems.push(describeDifference(result.difference, result.limits));
  const panel = await callPageTool(session, 'renderComparisonPanel', input, SHEET_EVALUATE_TIMEOUT_MILLISECONDS);
  writeBytes(join(context.outputDirectory, 'diff', `${record.name}.jpg`), Buffer.from(panel.split(',')[1], 'base64'));
}

function approveRecord(record, baseDirectory) {
  writeBytes(join(baseDirectory, `${record.name}.jpg`), record.jpeg);
  record.approved = true;
}

function toSheetCell(record) {
  const { shot } = record;
  const flags = [`LOD ${shot.lod}`, shot.open !== '0' ? 'aberto' : null, shot.eye ? 'close-up' : null, shot.env, record.status !== 'ok' ? record.status.toUpperCase() : null].filter(Boolean);
  return {
    labelLines: [`${presetLabel(shot.preset)} · ${shot.view}`, `${shot.style} · ${flags.join(' · ')}`],
    imageDataUrl: record.jpeg ? toDataUrl(record.jpeg) : null,
    errorMessage: record.problems.join(' | '),
  };
}

/** Sheets are grouped by preset when one sheet cannot hold the whole matrix, so a sheet compares one car across views and styles. */
function groupRecordsForSheets(records) {
  if (records.length <= MAX_CELLS_PER_SHEET) return [{ slug: 'todas', records }];
  const groups = new Map();
  for (const record of records) {
    const slug = presetLabel(record.shot.preset);
    groups.set(slug, [...(groups.get(slug) ?? []), record]);
  }
  return [...groups].map(([slug, groupRecords]) => ({ slug, records: groupRecords }));
}

function removeStaleSheets(contactDirectory, label) {
  if (!existsSync(contactDirectory)) return;
  for (const fileName of readdirSync(contactDirectory)) if (fileName.startsWith(`${label}_`) && fileName.endsWith('.jpg')) rmSync(join(contactDirectory, fileName));
}

async function writeContactSheets(session, records, context) {
  removeStaleSheets(context.contactDirectory, context.label);
  const written = [];
  for (const group of groupRecordsForSheets(records)) {
    const input = {
      title: `${context.label} · ${group.slug}`,
      cells: group.records.map(toSheetCell),
      aspectRatio: context.options.size.width / context.options.size.height,
      maxBytes: MAX_SHEET_BYTES,
      maxCellsPerSheet: MAX_CELLS_PER_SHEET,
    };
    const sheets = await callPageTool(session, 'buildContactSheets', input, SHEET_EVALUATE_TIMEOUT_MILLISECONDS);
    sheets.forEach((sheet, index) => {
      const file = `${context.label}_${group.slug}_folha${index + 1}.jpg`;
      writeBytes(join(context.contactDirectory, file), Buffer.from(sheet.dataUrl.split(',')[1], 'base64'));
      written.push({ file, bytes: sheet.bytes, quality: sheet.quality, cells: sheet.cellCount, width: sheet.width, height: sheet.height, overLimit: sheet.bytes > MAX_SHEET_BYTES });
    });
  }
  return written;
}

function toReportEntry(record) {
  const { shot, info } = record;
  return {
    name: record.name, preset: shot.preset, view: shot.view, lod: shot.lod, open: shot.open, style: shot.style, env: shot.env,
    ...(shot.eye ? { eye: shot.eye, at: shot.at } : {}),
    status: record.status, problems: record.problems, seconds: Number(record.seconds.toFixed(2)),
    triangles: info.triangles, parts: info.parts, diagnostics: info.diagnostics, mirroredParts: info.mirroredParts,
    jpegBytes: record.jpeg?.length ?? 0, difference: record.difference, limits: record.limits, approved: record.approved ?? false,
  };
}

function summarize(records, sheets) {
  const count = (status) => records.filter((record) => record.status === status).length;
  return {
    total: records.length, ok: count('ok'), erro: count('erro'), acimaDoLimite: count('acima-do-limite'), semBase: count('sem-base'),
    approved: records.filter((record) => record.approved).length, sheets: sheets.length, sheetsOverLimit: sheets.filter((sheet) => sheet.overLimit).length,
  };
}

function findOrphanBaseFiles(baseDirectory, records) {
  if (!existsSync(baseDirectory)) return [];
  const names = new Set(records.map((record) => `${record.name}.jpg`));
  return readdirSync(baseDirectory).filter((fileName) => fileName.endsWith('.jpg') && !names.has(fileName));
}

const logProgress = (message) => process.stderr.write(`${message}\n`);

async function runMatrix(options) {
  const { label, shots: matrixShots } = loadMatrix(options);
  const shots = applyCommandLinePatch(matrixShots, options.patch);
  assertUniqueNames(shots);
  await assertDevServerResponds(options.baseUrl);
  const outputDirectory = options.outputDirectory ?? join(DEFAULT_OUTPUT_ROOT, label);
  const contactDirectory = options.contactDirectory ?? join(outputDirectory, 'contato');
  const baseDirectory = join(APPROVED_BASE_DIRECTORY, label);
  mkdirSync(outputDirectory, { recursive: true });
  const startedAt = Date.now();
  const runIdentifier = `gauntlet-${startedAt}`;
  const session = await openCaptureSession({ chromeBinary: options.chromeBinary, width: options.size.width, height: options.size.height });
  try {
    const records = [];
    for (const [index, shot] of shots.entries()) {
      const record = await captureShot(session, options, shot, index + 1, runIdentifier);
      if (record.jpeg) writeBytes(join(outputDirectory, `${record.name}.jpg`), record.jpeg);
      records.push(record);
      logProgress(`[${index + 1}/${shots.length}] ${record.name} ${record.seconds.toFixed(1)}s ${record.status}${record.info.triangles ? ` tris=${record.info.triangles}` : ''}`);
    }
    await openToolsPage(session, options.baseUrl, runIdentifier);
    const context = { options, label, outputDirectory, contactDirectory, baseDirectory };
    for (const record of records) {
      if (record.status !== 'ok') continue;
      if (options.isCompare) await compareRecord(session, record, context);
      if (options.isApprove) approveRecord(record, baseDirectory);
    }
    const sheets = await writeContactSheets(session, records, context);
    const report = {
      matrix: options.matrix, label, plan: options.planPath ? relative(REPOSITORY_ROOT, options.planPath) : null,
      mode: options.isCompare ? 'compare' : options.isApprove ? 'approve' : 'capture',
      patch: options.patch, size: options.size, jpegQuality: options.jpegQuality, elapsedSeconds: Number(((Date.now() - startedAt) / 1000).toFixed(1)),
      baseDirectory: relative(REPOSITORY_ROOT, baseDirectory), orphanBaseFiles: options.isCompare ? findOrphanBaseFiles(baseDirectory, records) : [],
      summary: summarize(records, sheets), sheets, shots: records.map(toReportEntry),
    };
    writeFileSync(join(outputDirectory, 'report.json'), JSON.stringify(report, null, 2));
    return { report, records, outputDirectory };
  } finally {
    await session.close();
  }
}

function printResult({ report, records, outputDirectory }) {
  for (const record of records.filter((entry) => entry.status !== 'ok')) logProgress(`  ${record.status.toUpperCase()} ${record.name}: ${record.problems.slice(0, 3).join(' | ')}`);
  console.log(JSON.stringify({ label: report.label, mode: report.mode, elapsedSeconds: report.elapsedSeconds, summary: report.summary, report: join(outputDirectory, 'report.json') }, null, 2));
  const { summary } = report;
  if (summary.erro + summary.acimaDoLimite + summary.semBase + summary.sheetsOverLimit > 0) process.exitCode = 1;
}

async function main() {
  const parsed = parseCommandLine(process.argv.slice(2));
  if (parsed.help) {
    console.log(USAGE);
    return;
  }
  printResult(await runMatrix(resolveOptions(parsed)));
}

// Imported by tests/capture-cli.test.ts without running anything.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof UsageError ? `${error.message}\n${USAGE}` : error instanceof Error ? error.stack ?? error.message : String(error));
    process.exitCode = 1;
  });
}
