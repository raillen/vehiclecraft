// Shared Chrome session of the capture scripts (scripts/capture.mjs, scripts/gauntlet-capture.mjs): headless Chrome with
// SwiftShader driven through the DevTools protocol. No dependency: Node's global WebSocket and fetch.
// Console errors and page exceptions are collected so a shot that "rendered" with a broken page is still reported.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_BASE_URL = 'http://127.0.0.1:3020';
const CAPTURE_PAGE_PATH = '/tools/capture/capture.html';
const POLL_INTERVAL_MS = 250;
const ENDPOINT_ATTEMPTS = 60;
const DEFAULT_PAGE_TIMEOUT_MS = 180_000;
const DEFAULT_EVALUATE_TIMEOUT_MS = 180_000;
const FIRST_DEVTOOLS_PORT = 9300;
const DEVTOOLS_PORT_SPAN = 500;
/** Browsers ask for the favicon on their own; the dev server has none and that 404 says nothing about the capture page. */
const IGNORED_PROBLEM_PATTERNS = [/favicon\.ico/];

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function waitForDevtoolsEndpoint(port) {
  for (let attempt = 0; attempt < ENDPOINT_ATTEMPTS; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error('O Chrome não abriu o endpoint de DevTools. Confira o binário (--chrome ou CHROME_BIN) e se a porta de depuração está livre.');
}

function describeConsoleArguments(argumentsList) {
  return argumentsList.map((argument) => argument.value ?? argument.description ?? argument.type).join(' ');
}

function describeException(details) {
  return details.exception?.description ?? details.text ?? 'exceção sem texto';
}

function collectProblem(problems, message) {
  if (IGNORED_PROBLEM_PATTERNS.some((pattern) => pattern.test(message))) return;
  if (!problems.includes(message)) problems.push(message);
}

function readProblemFromEvent(message) {
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(message.params.type)) return `console.${message.params.type}: ${describeConsoleArguments(message.params.args)}`;
  if (message.method === 'Runtime.exceptionThrown') return `exceção: ${describeException(message.params.exceptionDetails)}`;
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') return `log: ${message.params.entry.text}${message.params.entry.url ? ` (${message.params.entry.url})` : ''}`;
  return null;
}

function createDevtoolsConnection(socket, problems) {
  let nextIdentifier = 1;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id) {
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
      return;
    }
    const problem = readProblemFromEvent(message);
    if (problem) collectProblem(problems, problem);
  };
  return (method, parameters = {}) =>
    new Promise((resolve, reject) => {
      const identifier = nextIdentifier++;
      pending.set(identifier, { resolve, reject });
      socket.send(JSON.stringify({ id: identifier, method, params: parameters }));
    });
}

function withTimeout(promise, milliseconds, description) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Tempo esgotado (${milliseconds / 1000} s) em ${description}.`)), milliseconds);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Opens Chrome on about:blank with the viewport fixed at width x height; call close() when done. */
export async function openCaptureSession({ chromeBinary, width, height }) {
  const profileDirectory = mkdtempSync(join(tmpdir(), 'vc-capture-'));
  const port = FIRST_DEVTOOLS_PORT + (process.pid % DEVTOOLS_PORT_SPAN);
  const chrome = spawn(
    chromeBinary,
    [
      '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDirectory}`,
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run',
      '--hide-scrollbars', `--window-size=${width},${height}`, 'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const killChromeOnExit = () => {
    chrome.kill();
    try {
      rmSync(profileDirectory, { recursive: true, force: true });
    } catch {
      // shortcut: Chrome may still be writing its profile as it dies; the leftover is a temp folder, the OS clears it.
    }
  };
  process.once('exit', killChromeOnExit);
  // SIGINT/SIGTERM skip the 'exit' event by default, which would leave this Chrome running after a Ctrl+C or kill.
  for (const signalName of ['SIGINT', 'SIGTERM']) process.once(signalName, () => process.exit(128));
  const problems = [];
  let socket;
  try {
    socket = new WebSocket(await waitForDevtoolsEndpoint(port));
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = () => reject(new Error('A conexão com o DevTools do Chrome falhou.'));
    });
  } catch (error) {
    chrome.kill();
    rmSync(profileDirectory, { recursive: true, force: true });
    throw error;
  }
  const send = createDevtoolsConnection(socket, problems);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Runtime.enable');
  await send('Log.enable');

  const evaluate = async (expression, timeoutMilliseconds = DEFAULT_EVALUATE_TIMEOUT_MS) => {
    const evaluated = await withTimeout(send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }), timeoutMilliseconds, 'Runtime.evaluate');
    if (evaluated.exceptionDetails) throw new Error(`A página lançou uma exceção: ${describeException(evaluated.exceptionDetails)}`);
    return evaluated.result.value;
  };

  /** Loads the capture page and waits for the state carrying this token; resolves with {ready, error, info} or a timeout error. */
  const navigateAndWait = async (url, token, timeoutMilliseconds = DEFAULT_PAGE_TIMEOUT_MS) => {
    problems.length = 0;
    await send('Page.navigate', { url });
    const deadline = Date.now() + timeoutMilliseconds;
    while (Date.now() < deadline) {
      await sleep(POLL_INTERVAL_MS);
      const state = JSON.parse((await evaluate('JSON.stringify(window.__CAPTURE__ ?? null)', 30_000)) ?? 'null');
      if (state?.ready && state.token === token) return state;
    }
    return { ready: false, error: `a página não ficou pronta em ${timeoutMilliseconds / 1000} s`, info: {}, token };
  };

  const takeScreenshot = async ({ format, quality }) => {
    const parameters = format === 'jpeg' ? { format, quality } : { format };
    const image = await send('Page.captureScreenshot', parameters);
    return Buffer.from(image.data, 'base64');
  };

  /** Console errors and exceptions seen since the last navigation; reading them clears the list. */
  const drainProblems = () => problems.splice(0, problems.length);

  const close = async () => {
    process.removeListener('exit', killChromeOnExit);
    socket.close();
    const exited = new Promise((resolve) => chrome.once('exit', resolve));
    chrome.kill();
    await exited;
    rmSync(profileDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };

  return { navigateAndWait, takeScreenshot, evaluate, drainProblems, close };
}

/** URL of the capture page for one shot. `patch` may be an object or a JSON string. */
export function buildCaptureUrl(baseUrl, shot, size, token) {
  const query = new URLSearchParams({ preset: shot.preset, view: shot.view, lod: String(shot.lod ?? '0'), open: String(shot.open ?? '0'), w: String(size.width), h: String(size.height), token });
  if (shot.style) query.set('style', shot.style);
  if (shot.env) query.set('env', shot.env);
  if (shot.hide) query.set('hide', shot.hide);
  if (shot.eye && shot.at) {
    query.set('eye', shot.eye);
    query.set('at', shot.at);
  }
  if (shot.patch && Object.keys(shot.patch).length > 0) query.set('patch', typeof shot.patch === 'string' ? shot.patch : JSON.stringify(shot.patch));
  return `${baseUrl}${CAPTURE_PAGE_PATH}?${query}`;
}

export function buildToolsUrl(baseUrl, token) {
  return `${baseUrl}${CAPTURE_PAGE_PATH}?tools=1&token=${token}`;
}

/** File name without extension: <preset without "car.">_<view>[_lod<n>][_open|_open-<pivot>][_<style>][_<env>]. */
export function shotFileStem(shot) {
  const lod = String(shot.lod ?? '0');
  const open = String(shot.open ?? '0');
  const parts = [shot.preset.replace(/^car\./, ''), shot.view];
  if (lod !== '0') parts.push(`lod${lod}`);
  if (open === '1') parts.push('open');
  else if (open !== '0') parts.push(`open-${open}`);
  if (shot.style) parts.push(shot.style);
  if (shot.env && shot.env !== 'studio') parts.push(shot.env);
  return parts.join('_');
}

export { DEFAULT_BASE_URL };
