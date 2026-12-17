import './styles.css';
import manifoldWasmUrl from 'manifold-3d/manifold.wasm?url';
import { createStudioAgent } from './agent/commands';
import { loadSolidKernel } from './generators/shared/solid';
import { mountStudioShell } from './ui/shell';

declare global {
  interface Window {
    /** Typed headless registry exposed for browser automation and agents (AGENTS.md §API para LLMs). */
    __VEHICLECRAFT_AGENT__?: ReturnType<typeof createStudioAgent>['registry'];
  }
}

const root = document.getElementById('app');
if (!root) throw new Error('Root element #app not found.');

const studioRoot = root;

// The generator needs the Manifold kernel (ADR-35) before the first car: load it, then build the studio.
async function bootStudio(): Promise<void> {
  await loadSolidKernel(manifoldWasmUrl);
  const agent = createStudioAgent();
  window.__VEHICLECRAFT_AGENT__ = agent.registry;
  const dispose = mountStudioShell(studioRoot, agent);
  window.addEventListener('beforeunload', dispose);
}

bootStudio().catch((error: unknown) => {
  studioRoot.textContent = `Não foi possível iniciar o estúdio: ${error instanceof Error ? error.message : String(error)}`;
  throw error;
});
