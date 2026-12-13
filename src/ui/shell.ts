// Studio shell, laid out like PropCraft: full-bleed 3D viewport with floating pills (brand + metrics, history,
// style, theme), camera toolbar bottom-left, action dock bottom-right (Aleatório + Arquivo), single
// "Personalização" panel on the right. Every action is a registry command.
import {
  Box, ChevronDown, CircleHelp, Download, Eye, EyeOff, FileCode, Focus, FolderOpen, Gamepad2, Grid3x3, Layers, Moon, Pause, Play, Redo2, Repeat, RotateCw, Shuffle, SlidersHorizontal,
  ScanSearch, Sparkles, Sun, Triangle, Undo2, Upload, X, ZoomIn, ZoomOut,
} from 'lucide';
import type { ExportPayload, PartPreview, SessionSnapshot, StudioAgent } from '../agent/commands';
import { APP_NAME, APP_VERSION } from '../app-version';
import { ARTISTIC_STYLES, type AssetPart, type Diagnostic } from '../model/assets/contract';
import { CAMERA_PRESETS, VIEWPORT_BACKGROUNDS, type ViewportSettings } from '../model/settings';
import { createThumbnailRenderer, type ThumbnailRenderer } from '../rendering/thumbnails/part-thumbnails';
import { NO_DRIVE_INPUT, type DriveInput } from '../model/play/drive-physics';
import { createViewport, type ViewportController } from '../rendering/viewport/viewport';
import { focusTargetForParameter, focusTargetForPivot } from './camera-focus';
import { createEl, createIcon, downloadBlob, FLOAT_BUTTON, FLOAT_CARD, ICON_BUTTON, MENU_ITEM } from './dom';
import { deriveInspectionAreas } from '../core/inspection-areas';
import { createInspector, type InspectorController } from './inspector';
import { createInspectionOverlay } from './inspection-overlay';
import { dispatchRandomize } from './random-seed';

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function meshBytes(parts: readonly AssetPart[]): number {
  return parts.reduce((sum, part) => sum + part.mesh.positions.byteLength + part.mesh.normals.byteLength + part.mesh.uvs.byteLength + part.mesh.indices.byteLength, 0);
}

/** Without WebGL the studio keeps working headless: panel, commands and export stay available. */
function createViewportOrFallback(host: HTMLElement, onClipEnd: () => void, onSpeed: (metersPerSecond: number) => void): ViewportController {
  try {
    return createViewport(host, onClipEnd, onSpeed);
  } catch {
    const message = createEl('div', 'flex h-full items-center justify-center p-6 text-center text-sm text-slate-500 dark:text-slate-300', 'O navegador não liberou WebGL, então a prévia 3D está desligada. Edição, validação e exportação GLB continuam funcionando.');
    message.setAttribute('role', 'status');
    host.append(message);
    return { setAsset: () => undefined, onFrame: () => undefined, setHighlightedParts: () => undefined, setPose: () => undefined, applySettings: () => undefined, setVisible: () => undefined, zoomIn: () => undefined, zoomOut: () => undefined, reframe: () => undefined, setCameraPreset: () => undefined, focusRegion: () => undefined, setDriveInput: () => undefined, dispose: () => message.remove() };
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

function createAboutModal(): { open(): void } {
  const backdrop = createEl('div', 'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/45 dark:bg-black/65 backdrop-blur-[2px] p-4');
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `Sobre ${APP_NAME}`);
  const card = createEl('div', 'w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden');
  const head = createEl('div', 'px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between');
  const brand = createEl('div', 'flex items-center gap-2.5');
  const mark = createEl('span', 'w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center');
  mark.appendChild(createIcon(Box, 16));
  const titles = createEl('div');
  titles.append(createEl('h2', 'text-sm font-bold', APP_NAME), createEl('p', 'text-[11px] font-mono text-slate-400', `ALPHA ${APP_VERSION}`));
  brand.append(mark, titles);
  const close = createEl('button', 'p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer');
  close.type = 'button';
  close.setAttribute('aria-label', 'Fechar');
  close.appendChild(createIcon(X, 16));
  head.append(brand, close);
  const body = createEl('div', 'p-5 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed');
  body.append(
    createEl('p', '', 'Veículos 3D procedurais, modulares e determinísticos. Mesma receita e mesma semente geram sempre a mesma geometria.'),
    createEl('div', 'rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1 font-mono text-[11px]', 'Arrastar: orbitar · Scroll: zoom · Botão direito: mover · Ctrl+Z desfazer · Ctrl+Y refazer · F enquadrar · V alternar 3D'),
  );
  card.append(head, body);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  const hide = (): void => {
    backdrop.classList.add('hidden');
    backdrop.classList.remove('flex');
  };
  close.addEventListener('click', hide);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) hide();
  });
  return {
    open() {
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
      close.focus();
    },
  };
}

export function mountStudioShell(container: HTMLElement, agent: StudioAgent): () => void {
  container.replaceChildren();
  const { registry } = agent;
  const shell = createEl('div', 'relative flex h-screen w-screen overflow-hidden bg-[#edf2f7] dark:bg-[#11151d] text-slate-900 dark:text-slate-100');
  const viewportMain = createEl('main', 'relative flex-1 min-w-0 h-full overflow-hidden');
  viewportMain.setAttribute('aria-label', 'Preview 3D interativo');
  const canvasHost = createEl('div', 'w-full h-full');
  viewportMain.appendChild(canvasHost);

  // Toast
  const toast = createEl('div', 'pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-[#0f6858]/30 dark:border-teal-500/40 shadow-md text-xs font-medium text-[#0f6858] dark:text-teal-200 opacity-0 transition-opacity duration-150');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  shell.appendChild(toast);
  let toastTimer = 0;
  const showToast = (message: string): void => {
    toast.textContent = message;
    toast.classList.replace('opacity-0', 'opacity-100');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.replace('opacity-100', 'opacity-0'), 2400);
  };

  let queueTimer = 0;
  const about = createAboutModal();
  const setViewport = (patch: Partial<ViewportSettings>): void => {
    registry.dispatch('session.setViewport', { viewport: patch });
  };

  // ---- top floating bar -------------------------------------------------------------------------------------
  const topBar = createEl('div', 'pointer-events-none absolute top-3 inset-x-3 sm:top-3.5 sm:inset-x-3.5 z-20 flex items-start justify-between gap-2');
  const topLeft = createEl('div', 'flex flex-wrap items-center gap-2 min-w-0');
  const brandCard = createEl('div', `pointer-events-auto flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-2 sm:pl-2 sm:pr-2.5 py-1 sm:py-1.5 rounded-xl ${FLOAT_CARD} shrink-0`);
  const brandIcon = createEl('span', 'w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0');
  brandIcon.appendChild(createIcon(Box, 16));
  const brandText = createEl('div', 'leading-tight');
  const brandTitle = createEl('div', 'text-[12px] sm:text-[13px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap');
  brandTitle.append(createEl('span', 'font-bold', 'VehicleCraft'), createEl('span', 'hidden sm:inline font-medium text-slate-600 dark:text-slate-300 ml-1', 'Studio'));
  brandText.append(brandTitle, createEl('div', 'text-[9px] sm:text-[9.5px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase mt-0.5', `ALPHA ${APP_VERSION}`));
  const helpButton = createEl('button', 'w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer shrink-0');
  helpButton.type = 'button';
  helpButton.title = 'Sobre o VehicleCraft Studio e atalhos';
  helpButton.setAttribute('aria-label', 'Sobre o VehicleCraft Studio');
  helpButton.appendChild(createIcon(CircleHelp, 12));
  helpButton.addEventListener('click', () => about.open());
  brandCard.append(brandIcon, brandText, helpButton);

  const metricsCard = createEl('div', `pointer-events-auto hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl ${FLOAT_CARD} text-xs text-slate-600 dark:text-slate-300 tabular-nums`);
  metricsCard.setAttribute('aria-label', 'Métricas da malha');
  const metric = (iconNode: typeof Triangle, label: string, labelFirst = false): { item: HTMLElement; value: HTMLElement } => {
    const item = createEl('span', 'flex items-center gap-1.5 whitespace-nowrap');
    const icon = createIcon(iconNode, 12);
    icon.classList.add('text-slate-400');
    const value = createEl('strong', 'font-semibold text-slate-800 dark:text-slate-100', '0');
    const text = createEl('span', 'text-slate-500 dark:text-slate-400', label);
    item.append(icon, ...(labelFirst ? [text, value] : [value, text]));
    return { item, value };
  };
  const separator = (): HTMLElement => createEl('span', 'w-px h-3.5 bg-slate-200 dark:bg-slate-700');
  const triMetric = metric(Triangle, 'tris');
  const partsMetric = metric(Layers, 'peças');
  const sizeMetric = metric(FileCode, 'malha', true);
  metricsCard.append(triMetric.item, separator(), partsMetric.item, separator(), sizeMetric.item);
  topLeft.append(brandCard, metricsCard);

  const topRight = createEl('div', 'pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0');
  const hideButton = createEl('button', FLOAT_BUTTON);
  hideButton.type = 'button';
  hideButton.title = 'Ocultar painel de Preview 3D (V)';
  hideButton.setAttribute('aria-label', 'Alternar Preview 3D');
  hideButton.append(createIcon(EyeOff, 14), createEl('span', 'hidden sm:inline', 'Ocultar 3D'));
  hideButton.addEventListener('click', () => setViewport({ showPreviewPane: false }));

  const history = createEl('div', `hidden sm:flex items-center p-1 rounded-xl ${FLOAT_CARD}`);
  const undo = createEl('button', ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7'));
  undo.type = 'button';
  undo.title = 'Desfazer (Ctrl+Z)';
  undo.setAttribute('aria-label', 'Desfazer');
  undo.appendChild(createIcon(Undo2, 14));
  undo.addEventListener('click', () => registry.dispatch('session.undo'));
  const redo = createEl('button', ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7'));
  redo.type = 'button';
  redo.title = 'Refazer (Ctrl+Y)';
  redo.setAttribute('aria-label', 'Refazer');
  redo.appendChild(createIcon(Redo2, 14));
  redo.addEventListener('click', () => registry.dispatch('session.redo'));
  history.append(undo, redo);

  const styleWrap = createEl('div', 'relative');
  const styleTrigger = createEl('button', FLOAT_BUTTON.replace('text-slate-700', 'text-slate-800').replace('text-[11.5px] sm:text-xs font-semibold', 'text-[11.5px] sm:text-xs font-semibold gap-2'));
  styleTrigger.type = 'button';
  styleTrigger.setAttribute('aria-haspopup', 'menu');
  styleTrigger.setAttribute('aria-expanded', 'false');
  const styleSparkle = createIcon(Sparkles, 14);
  styleSparkle.classList.add('text-[#0f6858]', 'dark:text-teal-400');
  const styleLabel = createEl('span');
  const styleChevron = createIcon(ChevronDown, 13);
  styleChevron.classList.add('text-slate-400');
  styleTrigger.append(styleSparkle, styleLabel, styleChevron);
  const stylePopover = createEl('div', 'hidden absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-2 z-30');
  stylePopover.setAttribute('role', 'menu');
  styleWrap.append(styleTrigger, stylePopover);

  let dark = false;
  const themeButton = createEl('button', `w-9 h-9 rounded-xl ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800/90 text-slate-700 dark:text-amber-300 flex items-center justify-center transition-colors cursor-pointer shrink-0`);
  themeButton.type = 'button';
  themeButton.title = 'Alternar tema claro / escuro';
  themeButton.setAttribute('aria-label', 'Alternar tema claro ou escuro');
  const syncThemeIcon = (): void => themeButton.replaceChildren(createIcon(dark ? Moon : Sun, 16));
  syncThemeIcon();
  themeButton.addEventListener('click', () => {
    dark = !dark;
    document.documentElement.classList.toggle('dark', dark);
    syncThemeIcon();
    setViewport({ background: dark ? 'studio-dark' : 'light-cyclorama' });
  });
  topRight.append(hideButton, history, styleWrap, themeButton);
  topBar.append(topLeft, topRight);
  viewportMain.appendChild(topBar);

  // ---- bottom-left camera toolbar ---------------------------------------------------------------------------
  let viewport: ViewportController | null = null;
  const bottomLeft = createEl('div', `absolute bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 sm:left-4 sm:translate-x-0 z-20 flex items-center gap-0.5 p-1 rounded-xl ${FLOAT_CARD}`);
  bottomLeft.setAttribute('role', 'toolbar');
  bottomLeft.setAttribute('aria-label', 'Controles de câmera e visualização');
  const toolbarButton = (label: string, iconNode: typeof Eye, onClick: () => void): HTMLButtonElement => {
    const button = createEl('button', ICON_BUTTON);
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.appendChild(createIcon(iconNode, 15));
    button.addEventListener('click', onClick);
    bottomLeft.appendChild(button);
    return button;
  };
  toolbarButton('Aproximar zoom', ZoomIn, () => viewport?.zoomIn());
  toolbarButton('Afastar zoom', ZoomOut, () => viewport?.zoomOut());
  toolbarButton('Enquadrar modelo (F)', Focus, () => viewport?.reframe());

  // Animation button: lists the featured clips, each with its loop and play/pause buttons.
  const animationWrap = createEl('div', 'relative');
  const animationButton = createEl('button', ICON_BUTTON);
  animationButton.type = 'button';
  animationButton.dataset['action'] = 'animation-menu';
  animationButton.setAttribute('aria-haspopup', 'true');
  animationButton.setAttribute('aria-expanded', 'false');
  const animationPopover = createEl('div', 'hidden absolute bottom-11 left-0 w-72 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-1.5 z-30');
  animationPopover.setAttribute('role', 'group');
  animationPopover.setAttribute('aria-label', 'Animações');
  // Its buttons re-render it, so clicks inside must not reach the "click outside" handler.
  animationPopover.addEventListener('click', (event) => event.stopPropagation());
  const syncAnimationButton = (): void => {
    const { clip, paused } = agent.getSnapshot().pose;
    const playing = clip !== null && !paused;
    const label = playing ? 'Animações (reproduzindo)' : 'Animações';
    animationButton.title = label;
    animationButton.setAttribute('aria-label', label);
    animationButton.setAttribute('aria-pressed', String(playing));
    for (const token of ['bg-[#e6f4f0]', 'dark:bg-teal-950/70', 'text-[#0f6858]', 'dark:text-teal-300']) {
      animationButton.classList.toggle(token, playing);
    }
    animationButton.replaceChildren(createIcon(playing ? Pause : Play, 15));
  };
  syncAnimationButton();
  animationWrap.append(animationButton, animationPopover);
  bottomLeft.appendChild(animationWrap);

  const autoRotateButton = toolbarButton('Rotação automática', RotateCw, () => setViewport({ autoRotate: !agent.getSnapshot().viewport.autoRotate }));
  const gridButton = toolbarButton('Alternar grade do piso', Grid3x3, () => setViewport({ showGrid: !agent.getSnapshot().viewport.showGrid }));
  const wireButton = toolbarButton('Alternar wireframe', Layers, () => setViewport({ showWireframe: !agent.getSnapshot().viewport.showWireframe }));
  const inspectionPointsButton = toolbarButton('Pontos de inspeção', ScanSearch, () => setViewport({ showInspectionPoints: !agent.getSnapshot().viewport.showInspectionPoints }));
  const inspectWrap = createEl('div', 'relative');
  const inspectTrigger = createEl('button', ICON_BUTTON);
  inspectTrigger.type = 'button';
  inspectTrigger.title = 'Ângulos de câmera e inspeção (bounds, pivôs, sockets)';
  inspectTrigger.setAttribute('aria-label', 'Ângulos de câmera e overlays de inspeção');
  inspectTrigger.setAttribute('aria-haspopup', 'menu');
  inspectTrigger.appendChild(createIcon(Eye, 15));
  const inspectPopover = createEl('div', 'hidden absolute bottom-11 left-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-2.5 z-30');
  inspectWrap.append(inspectTrigger, inspectPopover);
  bottomLeft.appendChild(inspectWrap);
  viewportMain.appendChild(bottomLeft);

  // ---- bottom-right dock ------------------------------------------------------------------------------------
  const dock = createEl('div', 'absolute bottom-3.5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-20 flex items-center gap-2');
  const dockButton = 'h-10 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap';
  const randomizeButton = createEl('button', `${dockButton} ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`);
  randomizeButton.type = 'button';
  randomizeButton.append(createIcon(Shuffle, 14), createEl('span', '', 'Aleatório'));
  randomizeButton.addEventListener('click', () => {
    if (dispatchRandomize(registry).ok) showToast('Novas combinações sorteadas');
  });
  const fileWrap = createEl('div', 'relative');
  const fileTrigger = createEl('button', 'h-10 px-4 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white shadow-sm text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap');
  fileTrigger.type = 'button';
  fileTrigger.setAttribute('aria-haspopup', 'menu');
  fileTrigger.setAttribute('aria-expanded', 'false');
  fileTrigger.append(createIcon(FolderOpen, 14), createEl('span', '', 'Arquivo'), createIcon(ChevronDown, 13));
  const filePopover = createEl('div', 'hidden absolute bottom-12 right-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5 z-30');
  filePopover.setAttribute('role', 'menu');
  const exportFile = (format: 'glb' | 'json'): void => {
    const result = registry.dispatch<ExportPayload>('asset.export', { format });
    if (result.ok && result.data) {
      downloadBlob(result.data.filename, result.data.mimeType, result.data.bytes ?? result.data.text ?? '');
      showToast(`${result.data.filename} exportado`);
    }
  };
  const menuItem = (label: string, extension: string | null, iconNode: typeof Download, onClick: () => void): void => {
    const item = createEl('button', MENU_ITEM);
    item.type = 'button';
    item.setAttribute('role', 'menuitem');
    const left = createEl('span', 'flex items-center gap-2');
    left.append(createIcon(iconNode, 13), createEl('span', '', label));
    item.appendChild(left);
    if (extension) item.appendChild(createEl('span', 'text-[10.5px] font-mono text-slate-400', extension));
    item.addEventListener('click', () => {
      closePopovers();
      onClick();
    });
    filePopover.appendChild(item);
  };
  const importInput = createEl('input', 'hidden');
  importInput.type = 'file';
  importInput.accept = '.json,application/json';
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (file && registry.dispatch('recipe.import', { json: await file.text() }).ok) showToast('Receita importada');
  });
  menuItem('Exportar GLB 2.0', '.glb', Download, () => exportFile('glb'));
  menuItem('Salvar Receita JSON', '.json', Download, () => exportFile('json'));
  filePopover.appendChild(createEl('div', 'my-1 border-t border-slate-100 dark:border-slate-800'));
  menuItem('Importar receita JSON…', null, Upload, () => importInput.click());
  fileWrap.append(fileTrigger, filePopover, importInput);

  const customizeButton = createEl('button', `lg:hidden ${dockButton} ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`);
  customizeButton.type = 'button';
  customizeButton.append(createIcon(SlidersHorizontal, 14), createEl('span', '', 'Personalizar'));
  const playButton = createEl('button', `${dockButton} ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`);
  playButton.type = 'button';
  playButton.dataset['action'] = 'play-mode';
  playButton.title = 'Dirigir o carro no circuito';
  playButton.append(createIcon(Gamepad2, 14), createEl('span', '', 'Dirigir'));
  dock.append(playButton, randomizeButton, fileWrap, customizeButton);
  viewportMain.appendChild(dock);

  // ---- play mode HUD and keys (ADR-18) ----------------------------------------------------------------------
  const hud = createEl('div', `hidden absolute bottom-16 left-1/2 -translate-x-1/2 z-20 items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 ${FLOAT_CARD}`);
  const speed = createEl('span', 'font-mono text-sm font-bold tabular-nums text-[#0f6858] dark:text-teal-300 w-[76px] text-right', '0 km/h');
  const exitPlay = createEl('button', 'px-2 py-1 rounded-md text-[11px] font-semibold bg-[#0f6858] text-white dark:bg-teal-600 cursor-pointer whitespace-nowrap', 'Sair (Esc)');
  exitPlay.type = 'button';
  hud.append(speed, createEl('span', 'hidden sm:inline whitespace-nowrap', 'W/↑ acelera · S/↓ freia e dá ré · A D/← → viram · Espaço/Shift freio de mão'), exitPlay);
  viewportMain.appendChild(hud);

  // Physical keys, so WASD works on any keyboard layout.
  const DRIVE_KEYS: Readonly<Record<string, keyof DriveInput>> = {
    KeyW: 'throttle', ArrowUp: 'throttle', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right', Space: 'handbrake', ShiftLeft: 'handbrake', ShiftRight: 'handbrake',
  };
  const held = new Set<string>();
  const sendDriveInput = (): void => {
    const input = { ...NO_DRIVE_INPUT } as Record<keyof DriveInput, boolean>;
    for (const code of held) {
      const key = DRIVE_KEYS[code];
      if (key) input[key] = true;
    }
    viewport?.setDriveInput(input);
  };
  const releaseKeys = (): void => {
    held.clear();
    sendDriveInput();
  };
  const onDriveKeyUp = (event: KeyboardEvent): void => {
    if (!held.delete(event.code)) return;
    event.preventDefault();
    sendDriveInput();
  };
  window.addEventListener('keyup', onDriveKeyUp);
  window.addEventListener('blur', releaseKeys);

  const setPlayMode = (playMode: boolean): void => {
    // The car leaves for the circuit shut and without an animation running.
    if (playMode) {
      const shut = Object.fromEntries(agent.getSnapshot().asset.metadata.pivots.filter((pivot) => pivot.role !== 'wheel-spin').map((pivot) => [pivot.id, 0]));
      registry.dispatch('pose.set', { pose: { clip: null, wheelsSpinning: false, pivots: shut } });
      if (agent.getSnapshot().inspectedAreaId !== null) registry.dispatch('session.inspect', { areaId: null });
    }
    closePopovers();
    registry.dispatch('session.setViewport', { viewport: { playMode } });
    // A focused button would swallow Space.
    (document.activeElement as HTMLElement | null)?.blur();
  };
  playButton.addEventListener('click', () => setPlayMode(!agent.getSnapshot().viewport.playMode));
  exitPlay.addEventListener('click', () => setPlayMode(false));
  let wasPlaying = false;
  const syncPlayMode = (playMode: boolean): void => {
    playButton.setAttribute('aria-pressed', String(playMode));
    for (const token of ['!bg-[#e6f4f0]', 'dark:!bg-teal-950/70', '!text-[#0f6858]', 'dark:!text-teal-300']) playButton.classList.toggle(token, playMode);
    hud.classList.toggle('hidden', !playMode);
    hud.classList.toggle('flex', playMode);
    // Studio framing and animations do not apply on the circuit.
    bottomLeft.classList.toggle('hidden', playMode);
    if (wasPlaying && !playMode) releaseKeys();
    wasPlaying = playMode;
  };

  // ---- right panel (+ drawer on narrow screens, + "3D hidden" bar) -----------------------------------------
  let drawerOpen = false;
  const drawerBackdrop = createEl('div', 'fixed inset-0 z-30 bg-slate-900/40 dark:bg-black/60 hidden');
  const panelSlot = createEl('div', 'shrink-0 h-full z-40 flex flex-col');
  const focusedBar = createEl('div', 'hidden shrink-0 items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#151a24] border-b border-slate-200/90 dark:border-slate-800');
  const focusedText = createEl('div', 'text-xs font-semibold text-slate-700 dark:text-slate-200 truncate');
  const showButton = createEl('button', 'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0f6858] text-white dark:bg-teal-600 flex items-center gap-1.5 cursor-pointer');
  showButton.type = 'button';
  showButton.append(createIcon(Eye, 13), createEl('span', '', 'Mostrar Preview 3D'));
  showButton.addEventListener('click', () => setViewport({ showPreviewPane: true }));
  focusedBar.append(focusedText, showButton);

  let thumbnails: ThumbnailRenderer | null = null;
  const inspector: InspectorController = createInspector(agent, {
    onFeedback: showToast,
    onClosePanel: () => {
      drawerOpen = false;
      syncLayout();
    },
    onRendered: () => scheduleThumbnails(),
    onFocusParameter: (key) => {
      const target = focusTargetForParameter(agent.getSnapshot().asset, key);
      if (target) viewport?.focusRegion(target);
    },
    onFocusPivot: (pivotId) => {
      const target = focusTargetForPivot(agent.getSnapshot().asset, pivotId);
      if (target) viewport?.focusRegion(target);
    },
    getCachedPartThumbnail: (key, value) => {
      const result = registry.dispatch<{ cacheKey: string }>('part.previewKey', { key, value });
      return result.data && thumbnails ? thumbnails.getCached(result.data.cacheKey) : undefined;
    },
  });
  inspector.element.classList.add('flex-1', 'min-h-0');
  panelSlot.append(focusedBar, inspector.element);

  let showPreview = true;
  const syncLayout = (): void => {
    const desktop = window.matchMedia('(min-width: 1024px)').matches;
    viewportMain.classList.toggle('hidden', !showPreview);
    focusedBar.classList.toggle('hidden', showPreview);
    focusedBar.classList.toggle('flex', !showPreview);
    if (!showPreview) {
      panelSlot.className = 'flex-1 min-w-0 h-full z-40 flex flex-col';
      drawerBackdrop.classList.add('hidden');
    } else if (desktop) {
      panelSlot.className = 'w-[376px] shrink-0 h-full z-40 flex flex-col';
      drawerBackdrop.classList.add('hidden');
    } else {
      panelSlot.className = `w-[min(92vw,376px)] shrink-0 h-full z-40 fixed inset-y-0 right-0 flex flex-col transition-transform duration-200 ${drawerOpen ? 'shadow-2xl' : 'translate-x-full'}`;
      drawerBackdrop.classList.toggle('hidden', !drawerOpen);
    }
    customizeButton.setAttribute('aria-expanded', String(drawerOpen));
    viewport?.setVisible(showPreview);
  };
  customizeButton.addEventListener('click', () => {
    drawerOpen = !drawerOpen;
    syncLayout();
  });
  drawerBackdrop.addEventListener('click', () => {
    drawerOpen = false;
    syncLayout();
  });
  window.addEventListener('resize', syncLayout);
  shell.append(viewportMain, drawerBackdrop, panelSlot);
  container.appendChild(shell);

  // ---- popovers ---------------------------------------------------------------------------------------------
  function closePopovers(): void {
    stylePopover.classList.add('hidden');
    inspectPopover.classList.add('hidden');
    filePopover.classList.add('hidden');
    animationPopover.classList.add('hidden');
    animationButton.setAttribute('aria-expanded', 'false');
    styleTrigger.setAttribute('aria-expanded', 'false');
    fileTrigger.setAttribute('aria-expanded', 'false');
  }
  const sectionTitle = (text: string): HTMLElement => createEl('div', 'px-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500', text);
  const optionButton = (label: string, active: boolean, onClick: () => void, extra?: string, disabled = false): HTMLButtonElement => {
    const button = createEl('button', `w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${disabled ? 'text-slate-400 cursor-not-allowed' : 'cursor-pointer'} ${active ? 'bg-[#e6f4f0] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300' : disabled ? '' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}`);
    button.type = 'button';
    button.setAttribute('role', 'menuitemradio');
    button.setAttribute('aria-checked', String(active));
    button.disabled = disabled;
    button.append(createEl('span', '', label));
    if (extra) button.appendChild(createEl('span', 'text-[10px] text-slate-400', extra));
    else if (active) button.appendChild(createIcon(Sparkles, 11));
    button.addEventListener('click', onClick);
    return button;
  };
  /** Plays, pauses or resumes a clip; a new one starts from a closed, parked car. */
  const toggleClip = (name: string): void => {
    const { asset, pose } = agent.getSnapshot();
    if (pose.clip === name) {
      registry.dispatch('pose.set', { pose: { paused: !pose.paused } });
      return;
    }
    const shut = Object.fromEntries(asset.metadata.pivots.filter((pivot) => pivot.role !== 'wheel-spin').map((pivot) => [pivot.id, 0]));
    registry.dispatch('pose.set', { pose: { clip: name, paused: false, wheelsSpinning: false, pivots: shut } });
  };
  const renderAnimationPopover = (): void => {
    const { asset, pose, viewport: settings } = agent.getSnapshot();
    // Re-rendering destroys the focused button: keep keyboard users where they were.
    const focused = (document.activeElement as HTMLElement | null)?.dataset['key'];
    const rowButton = (key: string, label: string, icon: typeof Play, pressed: boolean, onClick: () => void): HTMLButtonElement => {
      const button = createEl('button', `${ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7')} shrink-0 ${pressed ? 'bg-[#e6f4f0] dark:bg-teal-950/70 text-[#0f6858] dark:text-teal-300' : ''}`);
      button.type = 'button';
      button.dataset['key'] = key;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(pressed));
      button.appendChild(createIcon(icon, 14));
      button.addEventListener('click', onClick);
      return button;
    };
    animationPopover.replaceChildren(sectionTitle('Animações'));
    for (const clip of asset.metadata.animations.filter((candidate) => candidate.featured)) {
      const current = pose.clip === clip.name;
      const playing = current && !pose.paused;
      const looping = pose.loops[clip.name] === true;
      const row = createEl('div', 'flex items-center gap-1 pl-1');
      row.append(
        createEl('span', `flex-1 min-w-0 truncate text-xs font-medium ${current ? 'text-[#0f6858] dark:text-teal-300' : 'text-slate-700 dark:text-slate-200'}`, clip.label),
        rowButton(`loop-${clip.name}`, `Repetir em loop: ${clip.label}`, Repeat, looping, () => registry.dispatch('pose.set', { pose: { loops: { [clip.name]: !looping } } })),
        rowButton(`play-${clip.name}`, `${playing ? 'Pausar' : 'Reproduzir'}: ${clip.label}`, playing ? Pause : Play, playing, () => toggleClip(clip.name)),
      );
      animationPopover.appendChild(row);
    }
    animationPopover.appendChild(createEl('div', 'border-t border-slate-100 dark:border-slate-800'));
    const follows = optionButton('Câmera gira com o carro', settings.cameraFollowsHeading, () => setViewport({ cameraFollowsHeading: !settings.cameraFollowsHeading }));
    follows.setAttribute('role', 'checkbox');
    follows.dataset['key'] = 'follow';
    animationPopover.appendChild(follows);
    if (pose.clip !== null) {
      const stop = optionButton('Parar e voltar ao início', false, () => registry.dispatch('pose.set', { pose: { clip: null } }));
      stop.setAttribute('role', 'button');
      stop.removeAttribute('aria-checked');
      stop.dataset['key'] = 'stop';
      animationPopover.appendChild(stop);
    }
    if (focused) animationPopover.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus();
  };
  const renderStylePopover = (snapshot: SessionSnapshot): void => {
    stylePopover.replaceChildren(sectionTitle('Estilo artístico'));
    const list = createEl('div', 'space-y-0.5');
    for (const style of ARTISTIC_STYLES) {
      list.appendChild(optionButton(style.label.replace(' (planejado)', ''), snapshot.recipe.style === style.id, () => {
        closePopovers();
        registry.dispatch('recipe.patch', { style: style.id });
      }, style.isImplemented ? undefined : 'Em breve', !style.isImplemented));
    }
    stylePopover.append(list, createEl('div', 'border-t border-slate-100 dark:border-slate-800'), sectionTitle('Fundo do viewport'));
    const grid = createEl('div', 'grid grid-cols-2 gap-1');
    for (const background of VIEWPORT_BACKGROUNDS) {
      const button = optionButton(background.label, snapshot.viewport.background === background.id, () => setViewport({ background: background.id }));
      grid.appendChild(button);
    }
    stylePopover.appendChild(grid);
  };
  const renderInspectPopover = (snapshot: SessionSnapshot): void => {
    inspectPopover.replaceChildren(sectionTitle('Ângulos de câmera'));
    const cameras = createEl('div', 'grid grid-cols-3 gap-1');
    for (const preset of CAMERA_PRESETS) {
      const button = createEl('button', 'px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer', preset.label);
      button.type = 'button';
      button.addEventListener('click', () => viewport?.setCameraPreset(preset.id));
      cameras.appendChild(button);
    }
    inspectPopover.append(cameras, createEl('div', 'border-t border-slate-100 dark:border-slate-800'), sectionTitle('Overlays de inspeção'));
    const overlays = [
      { key: 'showBounds', label: 'Bounds (caixa)' },
      { key: 'showPivots', label: 'Pivôs de giro/esterço' },
      { key: 'showSockets', label: 'Sockets dos módulos' },
    ] as const;
    for (const overlay of overlays) {
      const active = snapshot.viewport[overlay.key];
      const button = optionButton(overlay.label, active, () => setViewport({ [overlay.key]: !active }));
      button.setAttribute('role', 'menuitemcheckbox');
      inspectPopover.appendChild(button);
    }
  };
  const toggleMenu = (popover: HTMLElement, render?: () => void, trigger?: HTMLElement): void => {
    const wasHidden = popover.classList.contains('hidden');
    closePopovers();
    if (!wasHidden) return;
    render?.();
    popover.classList.remove('hidden');
    trigger?.setAttribute('aria-expanded', 'true');
  };
  animationButton.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(animationPopover, renderAnimationPopover, animationButton);
  });
  styleTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(stylePopover, () => renderStylePopover(agent.getSnapshot()), styleTrigger);
  });
  inspectTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(inspectPopover, () => renderInspectPopover(agent.getSnapshot()));
  });
  fileTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(filePopover, undefined, fileTrigger);
  });
  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Node | null;
    if (target && !styleWrap.contains(target) && !inspectWrap.contains(target) && !fileWrap.contains(target) && !animationWrap.contains(target)) closePopovers();
  };
  document.addEventListener('click', onDocumentClick);

  // ---- viewport, thumbnails and state sync ------------------------------------------------------------------
  viewport = createViewportOrFallback(
    canvasHost,
    () => void registry.dispatch('pose.set', { pose: { clip: null } }),
    (metersPerSecond) => {
      speed.textContent = `${Math.round(Math.abs(metersPerSecond) * 3.6)} km/h`;
    },
  );
  thumbnails = createThumbnailsOrNull();

  const exitInspection = (restoreFocus = false): void => {
    registry.dispatch('session.inspect', { areaId: null });
    viewport?.reframe();
    if (restoreFocus) inspectionPointsButton.focus();
  };
  const inspectionOverlay = createInspectionOverlay({ registry, getViewport: () => viewport, onExitInspection: exitInspection });
  viewportMain.appendChild(inspectionOverlay.element);

  const presetsRendered = new Set<string>();
  const scheduleThumbnails = (): void => {
    window.clearTimeout(queueTimer);
    const renderer = thumbnails;
    if (!renderer) return;
    const current = agent.getSnapshot();
    const tasks: { delay: number; run: () => void }[] = [];
    // Prioritize visible part cards on the active tab first.
    for (const card of inspector.listPartCards()) {
      tasks.push({
        delay: 48,
        run: () => {
          const key = registry.dispatch<{ cacheKey: string }>('part.previewKey', card).data?.cacheKey;
          if (!key || renderer.getCached(key)) return;
          const preview = registry.dispatch<PartPreview>('part.preview', card);
          if (!preview.ok || !preview.data || preview.data.parts.length === 0) return;
          inspector.setPartThumbnail(card.key, card.value, renderer.render({ cacheKey: preview.data.cacheKey, view: preview.data.view, style: current.recipe.style, parts: preview.data.parts }));
        },
      });
    }
    // Only render preset thumbnails when preset stages are actually present in the DOM (Models tab).
    if (inspector.element.querySelector('[data-thumb-key]')) {
      for (const preset of registry.dispatch<{ presets: readonly { id: string }[] }>('preset.list').data?.presets ?? []) {
        if (presetsRendered.has(preset.id)) continue;
        tasks.push({
          delay: 160,
          run: () => {
            if (!inspector.element.querySelector('[data-thumb-key]')) return;
            const result = registry.dispatch<{ cacheKey: string; style: typeof current.recipe.style; parts: readonly AssetPart[] }>('preset.preview', { presetId: preset.id });
            if (!result.ok || !result.data) return;
            presetsRendered.add(preset.id);
            const cached = renderer.getCached(result.data.cacheKey);
            const url = cached ?? renderer.render({ cacheKey: result.data.cacheKey, view: 'three-quarter', style: result.data.style, parts: result.data.parts, width: 200, height: 150 });
            inspector.setPresetThumbnail(preset.id, url);
          },
        });
      }
    }
    if (tasks.length === 0) return;
    const step = (): void => {
      const next = tasks.shift();
      if (!next) return;
      next.run();
      if (tasks.length > 0) queueTimer = window.setTimeout(step, tasks[0]?.delay ?? 60);
    };
    // Defer start so the 3D viewport frame and smooth camera glide render first without contention.
    queueTimer = window.setTimeout(step, 320);
  };

  let errors: readonly Diagnostic[] = [];
  let lastRevision = -1;
  let lastFamily = '';
  let lastPreset: string | null | undefined;
  let lastPoseRef: SessionSnapshot['pose'] | null = null;
  let lastErrorRef: readonly Diagnostic[] | null = null;
  let lastInspectedAreaId: string | null = null;
  const sync = (snapshot: SessionSnapshot): void => {
    undo.disabled = !snapshot.canUndo;
    redo.disabled = !snapshot.canRedo;
    styleLabel.textContent = ARTISTIC_STYLES.find((style) => style.id === snapshot.recipe.style)?.label ?? snapshot.recipe.style;
    const active = (button: HTMLElement, on: boolean): void => {
      for (const token of ['bg-[#e6f4f0]', 'dark:bg-teal-950/70', 'text-[#0f6858]', 'dark:text-teal-300']) button.classList.toggle(token, on);
      button.setAttribute('aria-pressed', String(on));
    };
    active(autoRotateButton, snapshot.viewport.autoRotate);
    active(gridButton, snapshot.viewport.showGrid);
    active(wireButton, snapshot.viewport.showWireframe);
    active(inspectionPointsButton, snapshot.viewport.showInspectionPoints);
    active(inspectTrigger, snapshot.viewport.showBounds || snapshot.viewport.showPivots || snapshot.viewport.showSockets);
    if (showPreview !== snapshot.viewport.showPreviewPane) {
      showPreview = snapshot.viewport.showPreviewPane;
      syncLayout();
    }
    viewport?.applySettings(snapshot.viewport);
    viewport?.setPose(snapshot.pose);
    syncPlayMode(snapshot.viewport.playMode);
    syncAnimationButton();
    if (!animationPopover.classList.contains('hidden')) renderAnimationPopover();
    const asset = snapshot.asset;
    triMetric.value.textContent = asset.metrics.triangleCount.toLocaleString('pt-BR');
    partsMetric.value.textContent = String(asset.metrics.partCount);
    sizeMetric.value.textContent = formatBytes(meshBytes(asset.parts));
    focusedText.textContent = `${asset.metrics.triangleCount.toLocaleString('pt-BR')} tris · ${asset.metrics.partCount} peças · ${formatBytes(meshBytes(asset.parts))}`;
    if (!inspectPopover.classList.contains('hidden')) renderInspectPopover(snapshot);
    const revisionChanged = snapshot.revision !== lastRevision;
    if (revisionChanged) {
      const initial = lastRevision === -1;
      const reframe = initial || lastFamily !== snapshot.recipe.generatorId || (snapshot.recipe.presetId !== undefined && snapshot.recipe.presetId !== lastPreset);
      lastRevision = snapshot.revision;
      lastFamily = snapshot.recipe.generatorId;
      lastPreset = snapshot.recipe.presetId;
      viewport?.setAsset(asset, reframe);
    }
    const inspectionJustChanged = snapshot.inspectedAreaId !== lastInspectedAreaId;
    if (inspectionJustChanged || (revisionChanged && snapshot.inspectedAreaId !== null)) {
      const inspectedArea = snapshot.inspectedAreaId
        ? deriveInspectionAreas(asset).find((area) => area.id === snapshot.inspectedAreaId)
        : undefined;
      if (inspectedArea) {
        viewport?.setHighlightedParts(inspectedArea.partIds);
        // A new asset keeps the same inspected area: re-highlight without yanking the camera again.
        if (inspectionJustChanged) {
          viewport?.focusRegion({
            center: inspectedArea.focus.center,
            radius: inspectedArea.focus.radius,
            direction: inspectedArea.normal,
            distanceMultiplier: 1.75,
          });
        }
      } else {
        viewport?.setHighlightedParts([]);
      }
    }
    lastInspectedAreaId = snapshot.inspectedAreaId;
    inspectionOverlay.sync(snapshot);
    if (revisionChanged || snapshot.pose !== lastPoseRef || errors !== lastErrorRef) {
      lastPoseRef = snapshot.pose;
      lastErrorRef = errors;
      inspector.update(snapshot, errors);
    }
    document.body.dataset['family'] = snapshot.recipe.generatorId;
    document.body.dataset['revision'] = String(snapshot.revision);
  };

  const stopObserving = agent.onCommandResult((result) => {
    if (result.command.startsWith('part.preview') || result.command === 'preset.preview') return;
    errors = result.ok ? [] : result.diagnostics;
    if (!result.ok) inspector.update(agent.getSnapshot(), errors);
  });
  const unsubscribe = agent.subscribe(sync);
  sync(agent.getSnapshot());
  syncLayout();

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      closePopovers();
      if (agent.getSnapshot().viewport.playMode) setPlayMode(false);
      else if (agent.getSnapshot().inspectedAreaId !== null) exitInspection();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (agent.getSnapshot().viewport.playMode && DRIVE_KEYS[event.code] && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Also stops arrows from scrolling and Space from pressing buttons.
      event.preventDefault();
      held.add(event.code);
      sendDriveInput();
      return;
    }
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      registry.dispatch(event.shiftKey ? 'session.redo' : 'session.undo');
    } else if (mod && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      registry.dispatch('session.redo');
    } else if (!mod && !event.altKey && event.key.toLowerCase() === 'f') {
      viewport?.reframe();
    } else if (!mod && !event.altKey && event.key.toLowerCase() === 'v') {
      setViewport({ showPreviewPane: !agent.getSnapshot().viewport.showPreviewPane });
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return () => {
    window.clearTimeout(toastTimer);
    window.clearTimeout(queueTimer);
    document.removeEventListener('click', onDocumentClick);
    window.removeEventListener('resize', syncLayout);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onDriveKeyUp);
    window.removeEventListener('blur', releaseKeys);
    stopObserving();
    unsubscribe();
    inspectionOverlay.dispose();
    thumbnails?.dispose();
    viewport?.dispose();
  };
}
