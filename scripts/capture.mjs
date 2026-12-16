#!/usr/bin/env node
// WebGL verification captures (AGENTS.md "Verificação"): drives tools/capture/capture.html in headless Chrome
// with SwiftShader through the DevTools protocol (scripts/capture-session.mjs). No dependency.
// Usage: node scripts/capture.mjs --out <dir> [--base http://127.0.0.1:3020] [--chrome <bin>]
//          [--style <artistic style>] [--env studio|zebra] --shot "<preset>:<view>[:lod[:open]]" ... (default: a small set over every body style)
// Exit code 1 when a shot fails to render; console errors are reported per shot (the gauntlet script is the one that fails on them).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildCaptureUrl, DEFAULT_BASE_URL, openCaptureSession, shotFileStem } from './capture-session.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const shotSpecs = args.flatMap((arg, i) => (args[i - 1] === '--shot' ? [arg] : []));
const outDir = option('out', 'captures');
const base = option('base', DEFAULT_BASE_URL);
const chromeBinary = option('chrome', process.env.CHROME_BIN ?? 'google-chrome');
const width = Number(option('w', '1200'));
const height = Number(option('h', '700'));
const patch = option('patch', '');
const hide = option('hide', '');
const eye = option('eye', ''); // free camera for the perspective views: --eye x,y,z --at x,y,z
const at = option('at', '');
const style = option('style', ''); // artistic style override, e.g. --style retro-ps1
const env = option('env', ''); // environment: studio (default) or zebra
const defaults = ['car.base', 'car.sedan-familiar', 'car.perua', 'car.suv-urbano', 'car.picape-cabine-dupla'].flatMap((p) => [`${p}:side`, `${p}:three-quarter`]);

function shotFromSpec(spec) {
  const [preset, view = 'three-quarter', lod = '0', open = '0'] = spec.split(':');
  return { preset, view, lod, open, style: style || undefined, env: env || undefined, hide: hide || undefined, eye: eye || undefined, at: at || undefined, patch: patch || undefined };
}

mkdirSync(outDir, { recursive: true });
const session = await openCaptureSession({ chromeBinary, width, height });
const report = [];
let shotIndex = 0;
for (const spec of shotSpecs.length ? shotSpecs : defaults) {
  const shot = shotFromSpec(spec);
  shotIndex += 1;
  const token = `capture-${shotIndex}`;
  const state = await session.navigateAndWait(buildCaptureUrl(base, shot, { width, height }, token), token);
  const consoleErrors = session.drainProblems();
  if (!state.ready || state.error) {
    report.push({ shot: spec, error: state.error ?? 'timeout', consoleErrors });
    continue;
  }
  const file = `${shotFileStem(shot)}.png`;
  writeFileSync(join(outDir, file), await session.takeScreenshot({ format: 'png' }));
  report.push({ shot: spec, file, ...state.info, consoleErrors });
}
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
const describeEntry = (entry) => {
  if (entry.error) return `${entry.shot} ERRO ${entry.error.slice(0, 200)}`;
  const consoleNote = entry.consoleErrors.length ? ` console=${entry.consoleErrors.length}` : '';
  return `${entry.file} tris=${entry.triangles} ${entry.diagnostics?.join(',') ?? ''}${consoleNote}`;
};
console.log(JSON.stringify(report.map(describeEntry), null, 1));
await session.close();
if (report.some((entry) => entry.error)) process.exitCode = 1;
