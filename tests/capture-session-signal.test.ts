// Ctrl+C / SIGTERM on a capture script must not leave its Chrome running (scripts/capture-session.mjs).
// Opens a real headless Chrome, so it is skipped where no Chrome binary exists.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const CHROME_BINARY = process.env['CHROME_BIN'] ?? '/usr/bin/google-chrome';
const SESSION_MODULE = join(process.cwd(), 'scripts', 'capture-session.mjs');
const READY_TIMEOUT_MILLISECONDS = 30_000;
const sleep = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isAlive = (processId: number): boolean => {
  try {
    process.kill(processId, 0);
    return true;
  } catch {
    return false;
  }
};

/** Direct children of a process, read from /proc so no extra tool is needed. */
const childrenOf = (processId: number): number[] => {
  try {
    return execFileSync('pgrep', ['-P', String(processId)], { encoding: 'utf8' }).split('\n').filter(Boolean).map(Number);
  } catch {
    return [];
  }
};

async function runUntilChromeDies(signal: NodeJS.Signals): Promise<{ chromeProcessId: number; stillAlive: boolean }> {
  const script = `import { openCaptureSession } from ${JSON.stringify(SESSION_MODULE)};
await openCaptureSession({ chromeBinary: ${JSON.stringify(CHROME_BINARY)}, width: 400, height: 300 });
console.log('READY');
setInterval(() => {}, 1000);`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', script], { stdio: ['ignore', 'pipe', 'inherit'] });
  const childProcessId = child.pid;
  assert.ok(childProcessId, 'o processo da sessão não iniciou');
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('a sessão não ficou pronta')), READY_TIMEOUT_MILLISECONDS);
    child.stdout.on('data', (chunk: Buffer) => {
      if (String(chunk).includes('READY')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('exit', () => reject(new Error('a sessão terminou antes de ficar pronta')));
  });
  const [chromeProcessId] = childrenOf(childProcessId);
  assert.ok(chromeProcessId, 'não achei o Chrome filho da sessão');
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill(signal);
  await exited;
  for (let attempt = 0; attempt < 40 && isAlive(chromeProcessId); attempt += 1) await sleep(100);
  const stillAlive = isAlive(chromeProcessId);
  if (stillAlive) process.kill(chromeProcessId, 'SIGKILL');
  return { chromeProcessId, stillAlive };
}

describe('capture session signals', { skip: !existsSync(CHROME_BINARY) }, () => {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    it(`closes the Chrome child on ${signal}`, async () => {
      const { stillAlive } = await runUntilChromeDies(signal);
      assert.equal(stillAlive, false);
    });
  }
});
