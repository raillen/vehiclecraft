import './styles.css';
import { createStudioAgent } from './agent/commands';
import { mountStudioShell } from './ui/shell';

declare global {
  interface Window {
    /** Typed headless registry exposed for browser automation and agents (AGENTS.md §API para LLMs). */
    __VEHICLECRAFT_AGENT__?: ReturnType<typeof createStudioAgent>['registry'];
  }
}

const root = document.getElementById('app');
if (!root) throw new Error('Root element #app not found.');

const agent = createStudioAgent();
window.__VEHICLECRAFT_AGENT__ = agent.registry;
const dispose = mountStudioShell(root, agent);
window.addEventListener('beforeunload', dispose);
