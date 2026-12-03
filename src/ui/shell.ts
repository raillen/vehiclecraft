// Studio shell: catalog (left), viewport (center), inspector (right), export and history in the header.
// Layout follows PropCraft's workspace; every action is a registry command.
import { Bike, Bus, Car, Dices, Download, Eye, Plane, Redo2, Rocket, RotateCcw, Sailboat, Ship, Truck, Undo2, Upload, type IconNode } from 'lucide';
import type { ExportPayload, PartPreview, SessionSnapshot, StudioAgent } from '../agent/commands';
import { APP_NAME } from '../app-version';
import { ARTISTIC_STYLES } from '../model/assets/contract';
import { VEHICLE_CATALOG, VEHICLE_CATEGORIES } from '../model/catalog';
import { listPresetsForFamily } from '../model/presets';
import { createThumbnailRenderer, type ThumbnailRenderer } from '../rendering/thumbnails/part-thumbnails';
import { createViewport, type ViewportController } from '../rendering/viewport/viewport';
import { downloadBlob, el, icon, iconButton } from './dom';
import { createInspector, type InspectorController } from './inspector';

const FAMILY_ICONS: Readonly<Record<string, IconNode>> = {
  'ground.car': Car, 'ground.motorcycle': Bike, 'ground.bicycle': Bike, 'ground.truck': Truck, 'ground.bus': Bus,
  'water.boat': Ship, 'water.speedboat': Ship, 'water.sailboat': Sailboat, 'water.ship': Ship, 'air.plane': Plane,
  'air.helicopter': Plane, 'space.starship': Rocket,
};

function buildCatalog(agent: StudioAgent): HTMLElement {
  const aside = el('nav', 'space-y-4', { 'aria-label': 'Catálogo de famílias' });
  for (const category of VEHICLE_CATEGORIES) {
    const entries = VEHICLE_CATALOG.filter((entry) => entry.category === category.id);
    const section = el('section', 'space-y-1.5');
    section.append(el('h2', 'text-[11px] font-semibold uppercase tracking-wide text-slate-400', {}, category.label));
    const list = el('ul', 'space-y-1');
    for (const entry of entries) {
      const item = el('li');
      const button = el('button', 'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-200 enabled:hover:bg-slate-700/60 disabled:text-slate-500 aria-current:bg-sky-500/15 aria-current:text-white focus-visible:outline-2 focus-visible:outline-sky-400', { type: 'button' });
      if (!entry.implemented) {
        button.disabled = true;
        button.title = `Planejado (${entry.priority}). Ficha: ${entry.specPath}`;
      }
      if (entry.id === agent.getSnapshot().recipe.generatorId) button.setAttribute('aria-current', 'true');
      button.append(icon(FAMILY_ICONS[entry.id] ?? Car, 15), el('span', 'flex-1', {}, entry.label), el('span', 'rounded bg-slate-700 px-1.5 text-[10px] text-slate-300', {}, entry.priority));
      button.addEventListener('click', () => agent.registry.dispatch('recipe.create', { familyId: entry.id }));
      item.append(button);
      list.append(item);
    }
    section.append(list);
    aside.append(section);
  }
  return aside;
}

function buildPresets(agent: StudioAgent): HTMLElement {
  const section = el('section', 'space-y-1.5', { 'aria-label': 'Presets' });
  section.append(el('h2', 'text-[11px] font-semibold uppercase tracking-wide text-slate-400', {}, 'Presets'));
  const list = el('ul', 'space-y-1');
  for (const preset of listPresetsForFamily(agent.getSnapshot().recipe.generatorId)) {
    const button = el('button', 'w-full rounded-lg border border-slate-700 bg-slate-800/50 px-2 py-1.5 text-left hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-sky-400', { type: 'button', title: preset.description });
    button.append(el('span', 'block text-sm text-slate-100', {}, preset.label), el('span', 'block text-[11px] text-slate-400', {}, preset.description));
    button.addEventListener('click', () => agent.registry.dispatch('preset.apply', { presetId: preset.id }));
    const item = el('li');
    item.append(button);
    list.append(item);
  }
  section.append(list);
  return section;
}

/** Renders card thumbnails lazily, one per idle slice, reusing cache keys from `part.previewKey`. */
function scheduleThumbnails(agent: StudioAgent, inspector: InspectorController, thumbnails: ThumbnailRenderer): () => void {
  let cancelled = false;
  const queue: { key: string; value: string }[] = [];
  for (const [key, grid] of inspector.partGrids) {
    for (const value of grid.values) queue.push({ key, value });
  }
  const style = agent.getSnapshot().recipe.style;
  const step = (): void => {
    if (cancelled) return;
    const next = queue.shift();
    if (!next) return;
    const grid = inspector.partGrids.get(next.key);
    const keyResult = agent.registry.dispatch<{ cacheKey: string }>('part.previewKey', next);
    const cached = keyResult.data ? thumbnails.getCached(keyResult.data.cacheKey) : undefined;
    if (cached) {
      grid?.setThumbnail(next.value, cached);
    } else {
      const preview = agent.registry.dispatch<PartPreview>('part.preview', next);
      if (preview.ok && preview.data && preview.data.parts.length > 0) {
        grid?.setThumbnail(next.value, thumbnails.render({ cacheKey: preview.data.cacheKey, view: preview.data.view, style, parts: preview.data.parts }));
      }
    }
    setTimeout(step, cached ? 0 : 16);
  };
  setTimeout(step, 50);
  return () => {
    cancelled = true;
  };
}

function renderDiagnostics(container: HTMLElement, snapshot: SessionSnapshot, lastError: readonly { message: string; hint?: string }[]): void {
  container.replaceChildren();
  const items = [...lastError, ...snapshot.diagnostics.filter((diagnostic) => diagnostic.severity !== 'error')];
  for (const item of items) {
    const entry = el('li', 'rounded-md bg-slate-800/80 px-2 py-1.5 text-xs text-slate-200');
    entry.append(el('span', 'block', {}, item.message));
    if (item.hint) entry.append(el('span', 'block text-slate-400', {}, item.hint));
    container.append(entry);
  }
}

/** Without WebGL the studio keeps working headless: inspector, commands and export stay available. */
function createViewportOrFallback(host: HTMLElement): ViewportController {
  try {
    return createViewport(host);
  } catch {
    const message = el('div', 'flex h-full items-center justify-center p-6 text-center text-sm text-slate-300', { role: 'status' });
    message.append(el('p', 'max-w-sm', {}, 'O navegador não liberou WebGL, então a prévia 3D está desligada. Edição, validação e exportação GLB continuam funcionando.'));
    host.append(message);
    return { setAsset: () => undefined, reframe: () => undefined, setPivotsVisible: () => undefined, dispose: () => message.remove() };
  }
}

/** Cards fall back to their SVG icons when no WebGL context is available for offscreen thumbnails. */
function createThumbnailsOrNull(): ThumbnailRenderer | null {
  try {
    return createThumbnailRenderer();
  } catch {
    return null;
  }
}

export function mountStudioShell(root: HTMLElement, agent: StudioAgent): () => void {
  root.className = 'flex h-screen flex-col bg-[#11151d] text-slate-100';
  const header = el('header', 'flex flex-wrap items-center gap-2 border-b border-slate-800 px-3 py-2');
  const brand = el('div', 'mr-2 flex items-center gap-2 font-semibold');
  brand.append(icon(Car, 18), el('h1', 'text-sm', {}, APP_NAME));

  const styleSelect = el('select', 'rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-xs', { 'aria-label': 'Estilo artístico' });
  for (const style of ARTISTIC_STYLES) {
    const option = el('option', '', { value: style.id }, style.label);
    option.disabled = !style.isImplemented;
    styleSelect.append(option);
  }
  styleSelect.addEventListener('change', () => agent.registry.dispatch('recipe.patch', { style: styleSelect.value }));

  const lodGroup = el('div', 'flex rounded-md border border-slate-600', { role: 'radiogroup', 'aria-label': 'Nível de detalhe (LOD)' });
  const lodButtons = ([0, 1, 2] as const).map((lod) => {
    const button = el('button', 'px-2 py-1 text-xs aria-checked:bg-sky-500/30 focus-visible:outline-2 focus-visible:outline-sky-400', { type: 'button', role: 'radio', 'aria-checked': 'false' }, `LOD${lod}`);
    button.addEventListener('click', () => agent.registry.dispatch('recipe.patch', { lod }));
    lodGroup.append(button);
    return button;
  });

  const seedInput = el('input', 'w-36 rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-xs', { 'aria-label': 'Semente (seed)' });
  seedInput.addEventListener('change', () => agent.registry.dispatch('recipe.patch', { seed: seedInput.value }));
  const randomize = iconButton(Dices, 'Randomizar');
  randomize.addEventListener('click', () => agent.registry.dispatch('recipe.randomize', {}));
  const undo = iconButton(Undo2, 'Desfazer');
  undo.addEventListener('click', () => agent.registry.dispatch('session.undo'));
  const redo = iconButton(Redo2, 'Refazer');
  redo.addEventListener('click', () => agent.registry.dispatch('session.redo'));
  const exportFile = (format: 'glb' | 'json'): void => {
    const result = agent.registry.dispatch<ExportPayload>('asset.export', { format });
    if (result.ok && result.data) downloadBlob(result.data.filename, result.data.mimeType, result.data.bytes ?? result.data.text ?? '');
  };
  const exportGlb = iconButton(Download, 'GLB');
  exportGlb.addEventListener('click', () => exportFile('glb'));
  const exportJson = iconButton(Download, 'Receita JSON');
  exportJson.addEventListener('click', () => exportFile('json'));
  const importInput = el('input', 'hidden', { type: 'file', accept: '.json,application/json' });
  const importButton = iconButton(Upload, 'Importar');
  importButton.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (file) agent.registry.dispatch('recipe.import', { json: await file.text() });
    importInput.value = '';
  });
  header.append(brand, styleSelect, lodGroup, seedInput, randomize, undo, redo, el('span', 'flex-1'), importButton, importInput, exportJson, exportGlb);

  const main = el('main', 'grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_360px]');
  const left = el('aside', 'min-h-0 space-y-5 overflow-y-auto border-r border-slate-800 p-3');
  left.append(buildCatalog(agent), buildPresets(agent));
  const center = el('section', 'relative min-h-[360px]', { 'aria-label': 'Viewport' });
  const canvasHost = el('div', 'absolute inset-0');
  const toolbar = el('div', 'absolute left-2 top-2 flex gap-1 rounded-lg bg-slate-900/80 p-1');
  const reframe = iconButton(RotateCcw, 'Enquadrar');
  const pivotToggle = iconButton(Eye, 'Pivôs');
  pivotToggle.setAttribute('aria-pressed', 'false');
  toolbar.append(reframe, pivotToggle);
  const status = el('div', 'absolute bottom-2 left-2 rounded-lg bg-slate-900/80 px-2 py-1 font-mono text-[11px] text-slate-300', { 'aria-live': 'polite' });
  center.append(canvasHost, toolbar, status);
  const right = el('aside', 'min-h-0 space-y-3 overflow-y-auto border-l border-slate-800 p-3', { 'aria-label': 'Inspetor' });
  const diagnosticsList = el('ul', 'space-y-1', { 'aria-live': 'polite', 'aria-label': 'Avisos e erros' });
  const inspector = createInspector(agent, agent.getSnapshot().recipe.generatorId);
  right.append(diagnosticsList, inspector.element);
  main.append(left, center, right);
  root.replaceChildren(header, main);

  const viewport = createViewportOrFallback(canvasHost);
  reframe.addEventListener('click', () => viewport.reframe());
  pivotToggle.addEventListener('click', () => {
    const next = pivotToggle.getAttribute('aria-pressed') !== 'true';
    pivotToggle.setAttribute('aria-pressed', String(next));
    viewport.setPivotsVisible(next);
  });

  const thumbnails = createThumbnailsOrNull();
  const refreshThumbnails = (): (() => void) => (thumbnails ? scheduleThumbnails(agent, inspector, thumbnails) : () => undefined);
  let cancelThumbnails = refreshThumbnails();
  let lastError: readonly { message: string; hint?: string }[] = [];

  const sync = (snapshot: SessionSnapshot, reframeView: boolean): void => {
    styleSelect.value = snapshot.recipe.style;
    seedInput.value = snapshot.recipe.seed;
    lodButtons.forEach((button, lod) => button.setAttribute('aria-checked', String(snapshot.recipe.lod === lod)));
    undo.disabled = !snapshot.canUndo;
    redo.disabled = !snapshot.canRedo;
    const m = snapshot.asset.metrics;
    const d = snapshot.asset.metadata.dimensions;
    status.textContent = `${m.triangleCount.toLocaleString('pt-BR')} tris · ${m.partCount} peças · ${m.materialCount} materiais · ${d.map((v) => v.toFixed(2)).join(' × ')} m`;
    inspector.update(snapshot);
    renderDiagnostics(diagnosticsList, snapshot, lastError);
    viewport.setAsset(snapshot.asset, reframeView);
  };

  // Rejected commands keep the last valid asset; surface their diagnostics without touching the scene.
  const stopObserving = agent.onCommandResult((result) => {
    if (result.command.startsWith('part.preview')) return;
    lastError = result.ok ? [] : result.diagnostics.map((diagnostic) => ({ message: diagnostic.message, ...(diagnostic.hint ? { hint: diagnostic.hint } : {}) }));
    renderDiagnostics(diagnosticsList, agent.getSnapshot(), lastError);
  });

  const unsubscribe = agent.subscribe((snapshot) => {
    sync(snapshot, false);
    cancelThumbnails();
    cancelThumbnails = refreshThumbnails();
  });
  sync(agent.getSnapshot(), true);

  return () => {
    stopObserving();
    unsubscribe();
    cancelThumbnails();
    thumbnails?.dispose();
    viewport.dispose();
  };
}
