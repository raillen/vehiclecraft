#!/usr/bin/env node
// WebGL verification captures (AGENTS.md "Verificação"): drives tools/capture/capture.html in headless Chrome
// with SwiftShader through the DevTools protocol. No dependency: Node's global WebSocket + fetch.
// Usage: node scripts/capture.mjs --out <dir> [--base http://127.0.0.1:3010] [--chrome <bin>]
//          [--style <artistic style>] --shot "<preset>:<view>[:lod[:open]]" ... (default: a small set over every body style)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const shots = args.flatMap((arg, i) => (args[i - 1] === '--shot' ? [arg] : []));
const outDir = option('out', 'captures');
const base = option('base', 'http://127.0.0.1:3010');
const chromeBin = option('chrome', process.env.CHROME_BIN ?? 'google-chrome');
const width = Number(option('w', '1200'));
const height = Number(option('h', '700'));
const extra = option('patch', '');
const hide = option('hide', '');
const eye = option('eye', ''); // free camera for the perspective views: --eye x,y,z --at x,y,z
const at = option('at', '');
const style = option('style', ''); // artistic style override, e.g. --style retro-ps1
const defaults = ['car.base', 'car.sedan-familiar', 'car.perua', 'car.suv-urbano', 'car.picape-cabine-dupla'].flatMap((p) => [`${p}:side`, `${p}:three-quarter`]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
mkdirSync(outDir, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'vc-capture-'));
const port = 9300 + Math.floor((process.pid % 500));
const chrome = spawn(chromeBin, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run',
  '--hide-scrollbars', `--window-size=${width},${height}`, 'about:blank',
], { stdio: 'ignore' });

async function connect() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* Chrome still starting */ }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not come up.');
}

let nextId = 1;
const pending = new Map();
const socket = new WebSocket(await connect());
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
socket.onmessage = (event) => {
  const message = JSON.parse(String(event.data));
  const waiter = message.id ? pending.get(message.id) : undefined;
  if (waiter) { pending.delete(message.id); message.error ? waiter.reject(new Error(message.error.message)) : waiter.resolve(message.result); }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});

await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const report = [];
for (const shot of shots.length ? shots : defaults) {
  const [preset, view = 'three-quarter', lod = '0', open = '0'] = shot.split(':');
  const query = new URLSearchParams({ preset, view, lod, open, w: String(width), h: String(height) });
  if (extra) query.set('patch', extra);
  if (hide) query.set('hide', hide);
  if (style) query.set('style', style);
  if (eye && at) { query.set('eye', eye); query.set('at', at); }
  await send('Page.navigate', { url: `${base}/tools/capture/capture.html?${query}` });
  let state = null;
  for (let attempt = 0; attempt < 240 && !state?.ready; attempt += 1) {
    await sleep(250);
    const evaluated = await send('Runtime.evaluate', { expression: 'JSON.stringify(window.__CAPTURE__ ?? null)', returnByValue: true });
    state = JSON.parse(evaluated.result.value ?? 'null');
  }
  const name = `${preset.replace(/^car\./, '')}_${view}${lod !== '0' ? `_lod${lod}` : ''}${open === '1' ? '_open' : open !== '0' ? `_open-${open}` : ''}${style ? `_${style}` : ''}.png`;
  if (!state?.ready || state.error) {
    report.push({ shot, error: state?.error ?? 'timeout' });
    continue;
  }
  const image = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, name), Buffer.from(image.data, 'base64'));
  report.push({ shot, file: name, ...state.info });
}
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.map((r) => r.error ? `${r.shot} ERRO ${r.error.slice(0, 200)}` : `${r.file} tris=${r.triangles} ${r.diagnostics?.join(',') ?? ''}`), null, 1));
socket.close();
const exited = new Promise((resolve) => chrome.once('exit', resolve));
chrome.kill();
await exited;
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
