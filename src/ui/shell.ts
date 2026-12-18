// Studio shell: full-width top bar, full-bleed 3D viewport with centered top pill, compass,
// grouped bottom-left camera toolbar, neutral bottom-right dock, and right "Personalização" panel.
import {
  Box, Camera, ChevronDown, CircleDot, Download, Eye, EyeOff, FolderOpen, Gamepad2, Gauge, Grid3x3,
  Layers, Maximize, Minus, Move, Orbit, Pause, Play, Plus, Redo2, Repeat, RotateCw, ScanSearch,
  Shuffle, SlidersHorizontal, Sparkles, Sun, Undo2, Upload, Video, X,
} from 'lucide';
import type { ExportPayload, PartPreview, SessionSnapshot, StudioAgent } from '../agent/commands';
import { APP_NAME, APP_VERSION } from '../app-version';
import { ARTISTIC_STYLES, type AssetPart, type Diagnostic } from '../model/assets/contract';
import { NO_DRIVE_INPUT, type DriveInput } from '../model/play/drive-physics';
import { type ParameterGroupId } from '../model/assets/parameter-schema';
import type { VehiclePreset } from '../model/presets';
import { CAMERA_PRESETS, DRIVE_MODE_ENABLED, VIEWPORT_BACKGROUNDS, type ViewportSettings } from '../model/settings';
import { createThumbnailRenderer, type ThumbnailRenderer } from '../rendering/thumbnails/part-thumbnails';
import { createViewport, type DriveHudState, type ViewportController } from '../rendering/viewport/viewport';
import { focusTargetForParameter, focusTargetForPivot } from './camera-focus';
import { deriveInspectionAreas } from '../core/inspection-areas';
import { createCompassWidget } from './compass';
import { createEl, createIcon, downloadBlob, FLOAT_BUTTON, FLOAT_CARD, formatBytes, ICON_BUTTON, MENU_ITEM, meshBytes } from './dom';
import { createDriveHud } from './drive-hud';
import { createDrivePauseMenu } from './drive-pause-menu';
import { createDynoRoom } from './dyno-room';
import { createInspector, type InspectorController } from './inspector';
import { createInspectionOverlay } from './inspection-overlay';
import { dispatchRandomize } from './random-seed';
import type { SearchableParameter } from './studio-search';
import { createTechSheetModal } from './tech-sheet';
import { createTopBar } from './top-bar';

/** Without WebGL the studio keeps working headless: panel, commands and export stay available. */
function createViewportOrFallback(
  host: HTMLElement,
  onClipEnd: () => void,
  onDriveHud: (state: DriveHudState) => void,
): ViewportController {
  try {
    return createViewport(host, onClipEnd, onDriveHud);
  } catch {
    const message = createEl(
      'div',
      'flex h-full items-center justify-center p-6 text-center text-sm text-slate-600 dark:text-slate-300',
      'O navegador não liberou WebGL, então a prévia 3D está desligada. Edição, validação e exportação GLB continuam funcionando.',
    );
    message.setAttribute('role', 'status');
    host.append(message);
    return {
      setAsset: () => undefined,
      onFrame: () => undefined,
      setHighlightedParts: () => undefined,
      setPose: () => undefined,
      applySettings: () => undefined,
      setVisible: () => undefined,
      zoomIn: () => undefined,
      zoomOut: () => undefined,
      reframe: () => undefined,
      setCameraPreset: () => undefined,
      focusCardinal: () => undefined,
      onAzimuthChange: () => () => undefined,
      captureSnapshot: () => Promise.resolve(null),
      focusRegion: () => undefined,
      setDriveInput: () => undefined,
      setDynoPlayback: () => undefined,
      dispose: () => message.remove(),
    };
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

function createAboutModal(): { open(): void; close(): void; isOpen(): boolean; dispose(): void } {
  const backdrop = createEl(
    'div',
    'fixed inset-0 z-[60] hidden items-center justify-center bg-slate-900/45 dark:bg-black/65 backdrop-blur-[2px] p-4',
  );
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `Sobre ${APP_NAME}`);
  const card = createEl(
    'div',
    'w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden',
  );
  const head = createEl('div', 'px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between');
  const brand = createEl('div', 'flex items-center gap-2.5');
  const mark = createEl('span', 'w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center');
  mark.appendChild(createIcon(Box, 16));
  const titles = createEl('div');
  titles.append(
    createEl('h2', 'text-sm font-bold', APP_NAME),
    createEl('p', 'text-[11px] font-mono text-slate-500 dark:text-slate-400', `v${APP_VERSION} ALPHA`),
  );
  brand.append(mark, titles);
  const close = createEl('button', 'p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer');
  close.type = 'button';
  close.setAttribute('aria-label', 'Fechar');
  close.appendChild(createIcon(X, 16));
  head.append(brand, close);
  const body = createEl('div', 'p-5 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed');
  body.append(
    createEl(
      'p',
      '',
      'Veículos 3D procedurais, modulares e determinísticos. Mesma receita e mesma semente geram sempre a mesma geometria.',
    ),
    createEl(
      'div',
      'rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1 font-mono text-[11px]',
      'Arrastar: orbitar ou mover (Pan) · Scroll: zoom · Botão direito: mover/orbitar · Ctrl+K ou /: pesquisar · P: pontos de inspeção · U: ocultar UI · V: alternar 3D · F: enquadrar · Ctrl+Z/Y: desfazer/refazer',
    ),
  );
  card.append(head, body);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  let triggerElement: HTMLElement | null = null;
  const hide = (): void => {
    backdrop.classList.add('hidden');
    backdrop.classList.remove('flex');
    triggerElement?.focus();
    triggerElement = null;
  };
  close.addEventListener('click', hide);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) hide();
  });
  return {
    open() {
      triggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
      close.focus();
    },
    close: hide,
    isOpen: () => !backdrop.classList.contains('hidden'),
    dispose: () => backdrop.remove(),
  };
}

interface DescribedSummary {
  readonly presets: readonly VehiclePreset[];
  readonly parameters: readonly {
    readonly key: string;
    readonly label: string;
    readonly description: string;
    readonly group: ParameterGroupId;
    readonly visible: boolean;
  }[];
}

export function mountStudioShell(container: HTMLElement, agent: StudioAgent): () => void {
  container.replaceChildren();
  const { registry } = agent;
  const shell = createEl(
    'div',
    'relative flex flex-col h-dvh w-screen overflow-hidden bg-[#edf2f7] dark:bg-[#11151d] text-slate-900 dark:text-slate-100',
  );
  const workspace = createEl('div', 'relative flex flex-1 min-h-0 overflow-hidden');
  const viewportMain = createEl('main', '@container relative flex-1 min-w-0 h-full overflow-hidden');
  viewportMain.setAttribute('aria-label', 'Preview 3D interativo');
  const canvasHost = createEl('div', 'w-full h-full');
  viewportMain.appendChild(canvasHost);

  // Toast
  const toast = createEl(
    'div',
    'pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-[60] px-3.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-[#0f6858]/30 dark:border-teal-500/40 shadow-md text-xs font-medium text-[#0f6858] dark:text-teal-200 opacity-0 transition-opacity duration-150',
  );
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
  let drawerOpen = false;
  let showPreview = true;
  let showChrome = true;
  let viewport: ViewportController | null = null;
  let inspector!: InspectorController;
  const about = createAboutModal();
  const techSheet = createTechSheetModal(agent);

  const setViewport = (patch: Partial<ViewportSettings>): void => {
    registry.dispatch('session.setViewport', { viewport: patch });
  };

  const exportFile = (format: 'glb' | 'json'): void => {
    const result = registry.dispatch<ExportPayload>('asset.export', { format });
    if (result.ok && result.data) {
      downloadBlob(result.data.filename, result.data.mimeType, result.data.bytes ?? result.data.text ?? '');
      showToast(`${result.data.filename} exportado`);
    }
  };

  // ---- full-width top bar -----------------------------------------------------------------------------------
  const topBar = createTopBar({
    onReset: () => {
      if (registry.dispatch('session.resetParameters').ok) showToast('Parâmetros restaurados');
    },
    onOpenHelp: () => about.open(),
    onToggleTheme: () => {
      const nextTheme = agent.getSnapshot().viewport.theme === 'dark' ? 'light' : 'dark';
      setViewport({
        theme: nextTheme,
        background: nextTheme === 'dark' ? 'studio-dark' : 'light-cyclorama',
      });
    },
    onExportGlb: () => exportFile('glb'),
    onSelectPreset: (presetId) => {
      if (registry.dispatch('preset.apply', { presetId }).ok) {
        showToast('Modelo aplicado');
      }
    },
    onSelectParameter: (key) => {
      if (!agent.getSnapshot().viewport.showPreviewPane) setViewport({ showPreviewPane: true });
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        drawerOpen = true;
        syncLayout();
      }
      inspector.focusParameterInPanel(key);
    },
    onSearchChange: (query) => inspector.setSearchQuery(query),
    getSearchContext: () => {
      const familyId = agent.getSnapshot().recipe.generatorId;
      const described = registry.dispatch<DescribedSummary>('family.describe', { familyId });
      if (!described.ok || !described.data) return { presets: [], parameters: [] };
      const parameters: readonly SearchableParameter[] = described.data.parameters.map((param) => ({
        key: param.key,
        label: param.label,
        description: param.description,
        group: param.group,
        visible: param.visible,
      }));
      return { presets: described.data.presets, parameters };
    },
  });
  shell.appendChild(topBar.element);

  // ---- centered floating viewport pill ----------------------------------------------------------------------
  const pillDivider = (): HTMLElement => createEl('span', 'w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0');
  const pillSubButton =
    'h-7 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const topFloatPill = createEl(
    'div',
    `absolute top-3 inset-x-2 mx-auto w-fit sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-max z-20 flex flex-nowrap items-center justify-center gap-0.5 p-1 rounded-xl ${FLOAT_CARD} max-w-[calc(100%-1rem)]`,
  );
  topFloatPill.setAttribute('role', 'toolbar');
  topFloatPill.setAttribute('aria-label', 'Atalhos rápidos do estúdio');

  const compactIconBtn = ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7');
  const undo = createEl('button', compactIconBtn);
  undo.type = 'button';
  undo.title = 'Desfazer (Ctrl+Z)';
  undo.setAttribute('aria-label', 'Desfazer');
  undo.appendChild(createIcon(Undo2, 14));
  undo.addEventListener('click', () => registry.dispatch('session.undo'));

  const redo = createEl('button', compactIconBtn);
  redo.type = 'button';
  redo.title = 'Refazer (Ctrl+Y)';
  redo.setAttribute('aria-label', 'Refazer');
  redo.appendChild(createIcon(Redo2, 14));
  redo.addEventListener('click', () => registry.dispatch('session.redo'));

  const hideUiButton = createEl('button', pillSubButton);
  hideUiButton.type = 'button';
  hideUiButton.title = 'Ocultar interface e deixar só o 3D (U)';
  hideUiButton.setAttribute('aria-label', 'Ocultar interface');
  hideUiButton.append(createIcon(EyeOff, 14), createEl('span', 'hidden sm:inline', 'Ocultar UI'));
  hideUiButton.addEventListener('click', () => setViewport({ showChrome: false }));

  const styleWrap = createEl('div', 'sm:relative');
  const styleTrigger = createEl('button', pillSubButton);
  styleTrigger.type = 'button';
  styleTrigger.setAttribute('aria-haspopup', 'menu');
  styleTrigger.setAttribute('aria-expanded', 'false');
  styleTrigger.title = 'Estilo artístico';
  const styleIcon = createIcon(CircleDot, 13);
  styleIcon.classList.add('text-[#0f6858]', 'dark:text-teal-400');
  const styleLabel = createEl('span', 'hidden sm:inline', 'PBR realista');
  const styleChevron = createIcon(ChevronDown, 12);
  styleChevron.classList.add('text-slate-400');
  styleTrigger.append(styleIcon, styleLabel, styleChevron);
  const stylePopover = createEl(
    'div',
    'hidden absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-1 z-30',
  );
  stylePopover.setAttribute('role', 'menu');
  styleWrap.append(styleTrigger, stylePopover);

  const studioWrap = createEl('div', 'relative');
  const studioTrigger = createEl('button', pillSubButton);
  studioTrigger.type = 'button';
  studioTrigger.setAttribute('aria-haspopup', 'menu');
  studioTrigger.setAttribute('aria-expanded', 'false');
  studioTrigger.title = 'Fundo e iluminação do estúdio';
  const studioIcon = createIcon(Sun, 13);
  studioIcon.classList.add('text-amber-500', 'dark:text-amber-300');
  const studioLabel = createEl('span', 'hidden sm:inline', 'Estúdio Claro');
  const studioChevron = createIcon(ChevronDown, 12);
  studioChevron.classList.add('text-slate-400');
  studioTrigger.append(studioIcon, studioLabel, studioChevron);
  const studioPopover = createEl(
    'div',
    'hidden absolute right-0 sm:left-0 mt-2 w-52 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-1 z-30',
  );
  studioPopover.setAttribute('role', 'menu');
  studioWrap.append(studioTrigger, studioPopover);

  const projectionButton = createEl('button', pillSubButton);
  projectionButton.type = 'button';
  projectionButton.dataset['action'] = 'toggle-projection';
  projectionButton.title = 'Alternar projeção Perspectiva / Ortográfica';
  projectionButton.setAttribute('aria-label', 'Alternar projeção Perspectiva / Ortográfica');
  const projectionLabel = createEl('span', 'hidden sm:inline', 'Perspectiva / Orto');
  projectionButton.append(createIcon(Video, 14), projectionLabel);
  projectionButton.addEventListener('click', () => {
    const next = agent.getSnapshot().viewport.cameraProjection === 'orthographic' ? 'perspective' : 'orthographic';
    setViewport({ cameraProjection: next });
  });

  topFloatPill.append(
    undo,
    redo,
    pillDivider(),
    hideUiButton,
    pillDivider(),
    styleWrap,
    pillDivider(),
    studioWrap,
    pillDivider(),
    projectionButton,
  );
  viewportMain.appendChild(topFloatPill);

  // Restore UI floating pill when showChrome === false
  const restoreChromeButton = createEl('button', `hidden absolute top-3 left-1/2 -translate-x-1/2 z-30 ${FLOAT_BUTTON}`);
  restoreChromeButton.type = 'button';
  restoreChromeButton.dataset['action'] = 'restore-ui';
  restoreChromeButton.title = 'Mostrar interface (U ou Esc)';
  restoreChromeButton.append(createIcon(Eye, 14), createEl('span', '', 'Mostrar UI (U)'));
  restoreChromeButton.addEventListener('click', () => setViewport({ showChrome: true }));
  viewportMain.appendChild(restoreChromeButton);

  // Compass widget (top-right of viewport)
  const compass = createCompassWidget((cardinal) => viewport?.focusCardinal(cardinal));
  viewportMain.appendChild(compass.element);

  // ---- bottom-left grouped camera toolbar -------------------------------------------------------------------
  const bottomLeft = createEl(
    'div',
    `absolute bottom-15 inset-x-2 mx-auto w-fit @[1000px]:inset-x-auto @[1000px]:mx-0 @[1000px]:bottom-4 @[1000px]:left-4 @[1000px]:w-max z-20 flex items-center gap-0.5 p-1 rounded-xl ${FLOAT_CARD} max-w-[calc(100%-0.75rem)]`,
  );
  bottomLeft.setAttribute('role', 'toolbar');
  bottomLeft.setAttribute('aria-label', 'Controles de câmera e visualização');
  const toolbarButtonClass = ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7 sm:w-8 sm:h-8');
  const toolbarButton = (label: string, iconNode: typeof Eye, onClick: () => void): HTMLButtonElement => {
    const button = createEl('button', toolbarButtonClass);
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.appendChild(createIcon(iconNode, 15));
    button.addEventListener('click', onClick);
    bottomLeft.appendChild(button);
    return button;
  };

  // Group 1: Navigation tool (Pan / Orbit)
  const panButton = toolbarButton('Mover câmera (Pan)', Move, () => setViewport({ navigationTool: 'pan' }));
  panButton.dataset['tool'] = 'pan';
  const orbitButton = toolbarButton('Orbitar câmera', Orbit, () => setViewport({ navigationTool: 'orbit' }));
  orbitButton.dataset['tool'] = 'orbit';
  bottomLeft.appendChild(pillDivider());

  // Group 2: Zoom / Reframe
  // On narrow screens the toolbar must fit one row; pinch already zooms there.
  for (const zoomButton of [
    toolbarButton('Afastar zoom', Minus, () => viewport?.zoomOut()),
    toolbarButton('Aproximar zoom', Plus, () => viewport?.zoomIn()),
  ]) zoomButton.className = zoomButton.className.replace(' flex ', ' hidden @[560px]:flex ');
  toolbarButton('Enquadrar modelo (F)', Maximize, () => viewport?.reframe());
  bottomLeft.appendChild(pillDivider());

  // Group 3: Capture / Motion
  const snapshotButton = toolbarButton('Capturar PNG do viewport', Camera, async () => {
    const blob = await viewport?.captureSnapshot();
    if (!blob) {
      showToast('Prévia 3D indisponível para captura PNG');
      return;
    }
    const { recipe } = agent.getSnapshot();
    const safeName = `${recipe.generatorId}-${recipe.seed}`.replace(/[^\w.-]/g, '_');
    downloadBlob(`${safeName}.png`, 'image/png', blob);
    showToast('Captura PNG salva');
  });
  snapshotButton.dataset['action'] = 'capture-png';

  const animationWrap = createEl('div', '@[1000px]:relative');
  const animationButton = createEl('button', toolbarButtonClass);
  animationButton.type = 'button';
  animationButton.dataset['action'] = 'animation-menu';
  animationButton.setAttribute('aria-haspopup', 'true');
  animationButton.setAttribute('aria-expanded', 'false');
  const animationPopover = createEl(
    'div',
    'hidden absolute bottom-11 left-0 w-72 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-1.5 z-30',
  );
  animationPopover.setAttribute('role', 'group');
  animationPopover.setAttribute('aria-label', 'Animações');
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

  const autoRotateButton = toolbarButton('Rotação automática', RotateCw, () =>
    setViewport({ autoRotate: !agent.getSnapshot().viewport.autoRotate }),
  );
  bottomLeft.appendChild(pillDivider());

  // Group 4: Visualization
  const gridButton = toolbarButton('Alternar grade do piso', Grid3x3, () =>
    setViewport({ showGrid: !agent.getSnapshot().viewport.showGrid }),
  );
  const wireButton = toolbarButton('Alternar wireframe', Layers, () =>
    setViewport({ showWireframe: !agent.getSnapshot().viewport.showWireframe }),
  );
  const toggleInspectionPoints = (announce = false): void => {
    const next = !agent.getSnapshot().viewport.showInspectionPoints;
    setViewport({ showInspectionPoints: next });
    if (announce) showToast(next ? 'Pontos de inspeção ligados' : 'Pontos de inspeção ocultos');
  };
  const inspectionPointsButton = createEl(
    'button',
    `${toolbarButtonClass} @[880px]:w-auto @[880px]:px-2 @[880px]:gap-1.5`,
  );
  inspectionPointsButton.type = 'button';
  inspectionPointsButton.dataset['action'] = 'toggle-inspection-points';
  inspectionPointsButton.title = 'Mostrar ou ocultar pontos de inspeção (P)';
  inspectionPointsButton.setAttribute('aria-label', 'Pontos de inspeção');
  inspectionPointsButton.append(
    createIcon(ScanSearch, 15),
    createEl('span', 'hidden @[880px]:inline text-[11px] font-semibold whitespace-nowrap', 'Pontos'),
  );
  inspectionPointsButton.addEventListener('click', () => toggleInspectionPoints(false));
  bottomLeft.appendChild(inspectionPointsButton);
  const inspectWrap = createEl('div', 'relative');
  const inspectTrigger = createEl('button', toolbarButtonClass);
  inspectTrigger.type = 'button';
  inspectTrigger.title = 'Ângulos de câmera e inspeção (bounds, pivôs, sockets)';
  inspectTrigger.setAttribute('aria-label', 'Ângulos de câmera e overlays de inspeção');
  inspectTrigger.setAttribute('aria-haspopup', 'menu');
  inspectTrigger.setAttribute('aria-expanded', 'false');
  inspectTrigger.appendChild(createIcon(Eye, 15));
  const inspectPopover = createEl(
    'div',
    'hidden absolute bottom-11 right-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-2.5 z-30',
  );
  inspectPopover.setAttribute('role', 'menu');
  inspectPopover.addEventListener('click', (event) => event.stopPropagation());
  inspectWrap.append(inspectTrigger, inspectPopover);
  bottomLeft.appendChild(inspectWrap);
  viewportMain.appendChild(bottomLeft);

  // ---- bottom-right dock (neutral buttons: Dirigir, Aleatório, Arquivo ▾, Personalizar) ---------------------
  const dock = createEl(
    'div',
    'absolute bottom-2.5 inset-x-2 mx-auto w-fit @[1000px]:inset-x-auto @[1000px]:mx-0 @[1000px]:bottom-3.5 @[1000px]:right-4 @[1000px]:w-max z-20 flex flex-nowrap items-center justify-center gap-1.5 @[1000px]:gap-2 max-w-[calc(100%-0.75rem)]',
  );
  const dockButton = `h-9 sm:h-10 px-2 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`;

  const playButton = createEl('button', dockButton);
  playButton.type = 'button';
  playButton.dataset['action'] = 'play-mode';
  playButton.title = 'Dirigir o carro no circuito';
  playButton.setAttribute('aria-label', 'Dirigir');
  playButton.append(createIcon(Gamepad2, 14), createEl('span', 'hidden @[560px]:inline', 'Dirigir'));

  const dynoButton = createEl('button', `${dockButton} disabled:cursor-not-allowed disabled:opacity-45`);
  dynoButton.type = 'button';
  dynoButton.dataset['action'] = 'dyno-mode';
  dynoButton.title = 'Medir potência, torque e arrancadas no dinamômetro';
  dynoButton.setAttribute('aria-label', 'Dinamômetro');
  dynoButton.append(createIcon(Gauge, 14), createEl('span', 'hidden @[560px]:inline', 'Dinamômetro'));

  const randomizeButton = createEl('button', dockButton);
  randomizeButton.type = 'button';
  randomizeButton.title = 'Sortear novas combinações';
  randomizeButton.setAttribute('aria-label', 'Aleatório');
  randomizeButton.append(createIcon(Shuffle, 14), createEl('span', 'hidden @[560px]:inline', 'Aleatório'));
  randomizeButton.addEventListener('click', () => {
    if (dispatchRandomize(registry).ok) showToast('Novas combinações sorteadas');
  });

  const fileWrap = createEl('div', '@[1000px]:relative');
  const fileTrigger = createEl('button', dockButton);
  fileTrigger.type = 'button';
  fileTrigger.title = 'Arquivo: exportar ou importar';
  fileTrigger.setAttribute('aria-label', 'Arquivo');
  fileTrigger.setAttribute('aria-haspopup', 'menu');
  fileTrigger.setAttribute('aria-expanded', 'false');
  fileTrigger.append(createIcon(FolderOpen, 14), createEl('span', 'hidden @[560px]:inline', 'Arquivo'), createIcon(ChevronDown, 13));
  const filePopover = createEl(
    'div',
    'hidden absolute bottom-11 right-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5 z-30',
  );
  filePopover.setAttribute('role', 'menu');
  const menuItem = (label: string, extension: string | null, iconNode: typeof Download, onClick: () => void): void => {
    const item = createEl('button', MENU_ITEM);
    item.type = 'button';
    item.setAttribute('role', 'menuitem');
    const left = createEl('span', 'flex items-center gap-2');
    left.append(createIcon(iconNode, 13), createEl('span', '', label));
    item.appendChild(left);
    if (extension) item.appendChild(createEl('span', 'text-[10.5px] font-mono text-slate-500 dark:text-slate-400', extension));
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

  const customizeButton = createEl('button', `lg:hidden ${dockButton}`);
  customizeButton.type = 'button';
  customizeButton.append(createIcon(SlidersHorizontal, 14), createEl('span', '', 'Personalizar'));

  if (DRIVE_MODE_ENABLED) dock.append(playButton);
  dock.append(dynoButton, randomizeButton, fileWrap, customizeButton);
  viewportMain.appendChild(dock);

  // ---- Dirigir game: HUD, pause menu and keys (ADR-18, ADR-25) -------------------------------------------------
  const driveHud = createDriveHud();
  const hud = driveHud.element;
  viewportMain.appendChild(hud);
  const drivePauseMenu = createDrivePauseMenu({
    onResume: () => registry.dispatch('drive.pause', { paused: false }),
    onExit: () => registry.dispatch('drive.exit'),
    onEngineSoundEnabledChange: (isEnabled) => setViewport({ engineSoundEnabled: isEnabled }),
    onEngineSoundVolumeChange: (volume) => setViewport({ engineSoundVolume: volume }),
    onCameraFollowsHeadingChange: (follows) => setViewport({ cameraFollowsHeading: follows }),
    onDrivingStyleChange: (style) => setViewport({ drivingStyle: style }),
  });
  viewportMain.appendChild(drivePauseMenu.element);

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

  /** Driving and the dynamometer both need the car closed up and the camera free of an inspection area. */
  const settleCarForDriveOrDyno = (): void => {
    const shut = Object.fromEntries(
      agent
        .getSnapshot()
        .asset.metadata.pivots.filter((pivot) => pivot.role !== 'wheel-spin')
        .map((pivot) => [pivot.id, 0]),
    );
    registry.dispatch('pose.set', { pose: { clip: null, wheelsSpinning: false, pivots: shut } });
    if (agent.getSnapshot().inspectedAreaId !== null) registry.dispatch('session.inspect', { areaId: null });
  };
  const setPlayMode = (playMode: boolean): void => {
    if (playMode) settleCarForDriveOrDyno();
    closePopovers();
    registry.dispatch('session.setViewport', { viewport: { playMode } });
    (document.activeElement as HTMLElement | null)?.blur();
  };
  const setDynoMode = (dynoMode: boolean): void => {
    if (dynoMode) settleCarForDriveOrDyno();
    closePopovers();
    registry.dispatch('session.setViewport', { viewport: { dynoMode } });
  };
  playButton.addEventListener('click', () => setPlayMode(!agent.getSnapshot().viewport.playMode));
  dynoButton.addEventListener('click', () => setDynoMode(!agent.getSnapshot().viewport.dynoMode));

  const ACTIVE_BUTTON_CLASSES = ['bg-[#e6f4f0]', 'dark:bg-teal-950/70', 'text-[#0f6858]', 'dark:text-teal-300', 'border-[#0f6858]/40', 'dark:border-teal-500/50'];
  const IDLE_BUTTON_CLASSES = ['bg-white/95', 'dark:bg-[#181e29]/95', 'text-slate-800', 'dark:text-slate-100', 'border-slate-200/90', 'dark:border-slate-700/75'];
  const paintDockToggle = (button: HTMLElement, isOn: boolean): void => {
    button.setAttribute('aria-pressed', String(isOn));
    for (const token of ACTIVE_BUTTON_CLASSES) button.classList.toggle(token, isOn);
    for (const token of IDLE_BUTTON_CLASSES) button.classList.toggle(token, !isOn);
  };

  let wasPlaying = false;
  let wasPaused = false;
  const syncPlayMode = (playMode: boolean, isPaused: boolean): void => {
    const playModeChanged = playMode !== wasPlaying;
    paintDockToggle(playButton, playMode);
    const isInDynoRoom = agent.getSnapshot().viewport.dynoMode;
    playButton.disabled = isInDynoRoom;
    playButton.title = isInDynoRoom ? 'Saia do dinamômetro para dirigir' : 'Dirigir o carro no circuito';
    dynoButton.disabled = playMode;
    dynoButton.title = playMode ? 'Saia do modo Dirigir para abrir o dinamômetro' : 'Medir potência, torque e arrancadas no dinamômetro';
    hud.classList.toggle('hidden', !playMode);
    drivePauseMenu.setOpen(playMode && isPaused);
    if (isPaused && !wasPaused) releaseKeys();
    if (wasPlaying && !playMode) {
      releaseKeys();
      driveHud.reset();
    }
    wasPlaying = playMode;
    wasPaused = isPaused;
    // The game hides the whole studio chrome, like the dyno room does.
    if (playModeChanged) syncLayout();
  };

  // ---- dynamometer room (full-screen mode, sibling of Dirigir) -------------------------------------------------
  const dynoRoom = createDynoRoom(agent, {
    onExit: () => setDynoMode(false),
    onOpenTechSheet: (trigger) => techSheet.open(trigger),
    onGoToDrive: () => setPlayMode(true),
    setPlayback: (frame) => viewport?.setDynoPlayback(frame),
  });
  let isDynoRoomMounted = false;
  const syncDynoMode = (dynoMode: boolean): void => {
    paintDockToggle(dynoButton, dynoMode);
    if (dynoMode === isDynoRoomMounted) return;
    isDynoRoomMounted = dynoMode;
    syncLayout();
    if (dynoMode) {
      viewportMain.appendChild(dynoRoom.element);
      dynoRoom.enter();
      return;
    }
    const active = document.activeElement;
    const hadFocus = active === null || active === document.body || dynoRoom.element.contains(active);
    dynoRoom.leave();
    dynoRoom.element.remove();
    if (hadFocus) dynoButton.focus();
  };

  // ---- right panel (+ drawer on narrow screens, + "3D hidden" bar) -----------------------------------------
  const drawerBackdrop = createEl('div', 'fixed top-12 inset-x-0 bottom-0 z-30 bg-slate-900/40 dark:bg-black/60 hidden');
  const panelSlot = createEl('div', 'shrink-0 h-full z-40 flex flex-col');
  const focusedBar = createEl(
    'div',
    'hidden shrink-0 items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#151a24] border-b border-slate-200/90 dark:border-slate-800',
  );
  const focusedText = createEl('div', 'text-xs font-semibold text-slate-700 dark:text-slate-200 truncate');
  const showButton = createEl(
    'button',
    'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0f6858] text-white dark:bg-teal-600 flex items-center gap-1.5 cursor-pointer',
  );
  showButton.type = 'button';
  showButton.append(createIcon(Eye, 13), createEl('span', '', 'Mostrar Preview 3D'));
  showButton.addEventListener('click', () => setViewport({ showPreviewPane: true }));
  focusedBar.append(focusedText, showButton);

  let thumbnails: ThumbnailRenderer | null = null;
  inspector = createInspector(agent, {
    onFeedback: showToast,
    onClosePanel: () => {
      drawerOpen = false;
      syncLayout();
    },
    onClearSearch: () => topBar.clearSearch(),
    onOpenTechSheet: (trigger) => techSheet.open(trigger),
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

  const syncLayout = (): void => {
    const desktop = window.matchMedia('(min-width: 1024px)').matches;
    const isPlaying = agent.getSnapshot().viewport.playMode;
    const isInDynoRoom = agent.getSnapshot().viewport.dynoMode;
    const isFullScreenMode = isInDynoRoom || isPlaying;
    const isChromeShown = showChrome && !isFullScreenMode;
    topBar.setVisible(isChromeShown);
    restoreChromeButton.classList.toggle('hidden', showChrome || isFullScreenMode);
    restoreChromeButton.classList.toggle('flex', !showChrome && !isFullScreenMode);
    topFloatPill.classList.toggle('hidden', !isChromeShown);
    dock.classList.toggle('hidden', !isChromeShown);
    bottomLeft.classList.toggle('hidden', !isChromeShown || isPlaying);
    compass.setVisible(isChromeShown && !isPlaying);

    if (!isChromeShown) {
      viewportMain.classList.remove('hidden');
      focusedBar.classList.add('hidden');
      focusedBar.classList.remove('flex');
      panelSlot.className = 'hidden';
      drawerBackdrop.classList.add('hidden');
      customizeButton.setAttribute('aria-expanded', 'false');
      viewport?.setVisible(true);
      return;
    }

    viewportMain.classList.toggle('hidden', !showPreview);
    focusedBar.classList.toggle('hidden', showPreview);
    focusedBar.classList.toggle('flex', !showPreview);
    if (!showPreview) {
      panelSlot.className = 'flex-1 min-w-0 h-full z-40 flex flex-col';
      drawerBackdrop.classList.add('hidden');
    } else if (desktop) {
      panelSlot.className = 'w-[392px] shrink-0 h-full z-40 flex flex-col';
      drawerBackdrop.classList.add('hidden');
    } else {
      panelSlot.className = `w-[min(92vw,392px)] shrink-0 z-40 fixed top-12 bottom-0 right-0 flex flex-col transition-transform duration-200 ${drawerOpen ? 'shadow-2xl' : 'translate-x-full'}`;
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
  workspace.append(viewportMain, drawerBackdrop, panelSlot);
  shell.appendChild(workspace);
  container.appendChild(shell);

  // ---- popovers ---------------------------------------------------------------------------------------------
  function closePopovers(): boolean {
    const popovers = [stylePopover, studioPopover, inspectPopover, filePopover, animationPopover];
    const hadOpen = popovers.some((popover) => !popover.classList.contains('hidden'));
    for (const popover of popovers) popover.classList.add('hidden');
    animationButton.setAttribute('aria-expanded', 'false');
    styleTrigger.setAttribute('aria-expanded', 'false');
    studioTrigger.setAttribute('aria-expanded', 'false');
    inspectTrigger.setAttribute('aria-expanded', 'false');
    fileTrigger.setAttribute('aria-expanded', 'false');
    return hadOpen;
  }
  const sectionTitle = (text: string): HTMLElement =>
    createEl('div', 'px-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400', text);
  const optionButton = (
    label: string,
    active: boolean,
    onClick: () => void,
    extra?: string,
    disabled = false,
    swatchColor?: string,
  ): HTMLButtonElement => {
    const button = createEl(
      'button',
      `w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${disabled ? 'text-slate-400 cursor-not-allowed' : 'cursor-pointer'} ${active ? 'bg-[#e6f4f0] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300' : disabled ? '' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}`,
    );
    button.type = 'button';
    button.setAttribute('role', 'menuitemradio');
    button.setAttribute('aria-checked', String(active));
    button.disabled = disabled;
    const left = createEl('span', 'flex items-center gap-2 min-w-0');
    if (swatchColor) {
      const swatch = createEl('span', 'w-3 h-3 rounded-full border border-slate-300 dark:border-slate-600 shrink-0');
      swatch.style.backgroundColor = swatchColor;
      left.appendChild(swatch);
    }
    left.appendChild(createEl('span', 'truncate', label));
    button.appendChild(left);
    if (extra) button.appendChild(createEl('span', 'text-[10px] text-slate-500 dark:text-slate-400', extra));
    else if (active) button.appendChild(createIcon(Sparkles, 11));
    button.addEventListener('click', onClick);
    return button;
  };

  const toggleClip = (name: string): void => {
    const { asset, pose } = agent.getSnapshot();
    if (pose.clip === name) {
      registry.dispatch('pose.set', { pose: { paused: !pose.paused } });
      return;
    }
    const shut = Object.fromEntries(
      asset.metadata.pivots.filter((pivot) => pivot.role !== 'wheel-spin').map((pivot) => [pivot.id, 0]),
    );
    registry.dispatch('pose.set', { pose: { clip: name, paused: false, wheelsSpinning: false, pivots: shut } });
  };

  const renderAnimationPopover = (): void => {
    const { asset, pose, viewport: settings } = agent.getSnapshot();
    const focused = (document.activeElement as HTMLElement | null)?.dataset['key'];
    const rowButton = (key: string, label: string, icon: typeof Play, pressed: boolean, onClick: () => void): HTMLButtonElement => {
      const button = createEl(
        'button',
        `${ICON_BUTTON.replace('w-8 h-8', 'w-7 h-7')} shrink-0 ${pressed ? 'bg-[#e6f4f0] dark:bg-teal-950/70 text-[#0f6858] dark:text-teal-300' : ''}`,
      );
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
        createEl(
          'span',
          `flex-1 min-w-0 truncate text-xs font-medium ${current ? 'text-[#0f6858] dark:text-teal-300' : 'text-slate-700 dark:text-slate-200'}`,
          clip.label,
        ),
        rowButton(`loop-${clip.name}`, `Repetir em loop: ${clip.label}`, Repeat, looping, () =>
          registry.dispatch('pose.set', { pose: { loops: { [clip.name]: !looping } } }),
        ),
        rowButton(`play-${clip.name}`, `${playing ? 'Pausar' : 'Reproduzir'}: ${clip.label}`, playing ? Pause : Play, playing, () =>
          toggleClip(clip.name),
        ),
      );
      animationPopover.appendChild(row);
    }
    animationPopover.appendChild(createEl('div', 'border-t border-slate-100 dark:border-slate-800'));
    const follows = optionButton('Câmera gira com o carro', settings.cameraFollowsHeading, () =>
      setViewport({ cameraFollowsHeading: !settings.cameraFollowsHeading }),
    );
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
      list.appendChild(
        optionButton(
          style.label.replace(' (planejado)', ''),
          snapshot.recipe.style === style.id,
          () => {
            closePopovers();
            registry.dispatch('recipe.patch', { style: style.id });
          },
          style.isImplemented ? undefined : 'Em breve',
          !style.isImplemented,
        ),
      );
    }
    stylePopover.appendChild(list);
  };

  const renderStudioPopover = (snapshot: SessionSnapshot): void => {
    studioPopover.replaceChildren(sectionTitle('Fundo do viewport'));
    const list = createEl('div', 'space-y-0.5');
    for (const background of VIEWPORT_BACKGROUNDS) {
      list.appendChild(
        optionButton(
          background.label,
          snapshot.viewport.background === background.id,
          () => {
            closePopovers();
            setViewport({ background: background.id });
          },
          undefined,
          false,
          background.hexColor,
        ),
      );
    }
    studioPopover.appendChild(list);
  };

  const overlayToggleButton = (label: string, active: boolean, onClick: () => void): HTMLButtonElement => {
    const button = createEl(
      'button',
      `w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${active ? 'bg-[#e6f4f0] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}`,
    );
    button.type = 'button';
    button.setAttribute('role', 'menuitemcheckbox');
    button.setAttribute('aria-checked', String(active));
    button.appendChild(createEl('span', 'truncate', label));
    const track = createEl(
      'span',
      `w-7 h-4 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${active ? 'bg-[#0f6858] dark:bg-teal-500 justify-end' : 'bg-slate-300 dark:bg-slate-600 justify-start'}`,
    );
    track.setAttribute('aria-hidden', 'true');
    track.appendChild(createEl('span', 'w-3 h-3 rounded-full bg-white shadow-xs'));
    button.appendChild(track);
    button.addEventListener('click', onClick);
    return button;
  };

  const renderInspectPopover = (snapshot: SessionSnapshot): void => {
    const focusedKey = (document.activeElement as HTMLElement | null)?.dataset['overlayKey'];
    inspectPopover.replaceChildren(sectionTitle('Ângulos de câmera'));
    const cameras = createEl('div', 'grid grid-cols-3 gap-1');
    for (const preset of CAMERA_PRESETS) {
      const button = createEl(
        'button',
        'px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer',
        preset.label,
      );
      button.type = 'button';
      button.setAttribute('role', 'menuitem');
      button.addEventListener('click', () => viewport?.setCameraPreset(preset.id));
      cameras.appendChild(button);
    }
    inspectPopover.append(cameras, createEl('div', 'border-t border-slate-100 dark:border-slate-800'), sectionTitle('Overlays de inspeção'));
    const overlays = [
      { key: 'showInspectionPoints', label: 'Pontos de inspeção' },
      { key: 'showBounds', label: 'Bounds (caixa)' },
      { key: 'showPivots', label: 'Pivôs de giro/esterço' },
      { key: 'showSockets', label: 'Sockets dos módulos' },
    ] as const;
    for (const overlay of overlays) {
      const active = snapshot.viewport[overlay.key];
      const button = overlayToggleButton(overlay.label, active, () => setViewport({ [overlay.key]: !active }));
      button.dataset['overlayKey'] = overlay.key;
      inspectPopover.appendChild(button);
    }
    if (focusedKey) inspectPopover.querySelector<HTMLElement>(`[data-overlay-key="${focusedKey}"]`)?.focus();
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
  studioTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(studioPopover, () => renderStudioPopover(agent.getSnapshot()), studioTrigger);
  });
  inspectTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(inspectPopover, () => renderInspectPopover(agent.getSnapshot()), inspectTrigger);
  });
  fileTrigger.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMenu(filePopover, undefined, fileTrigger);
  });

  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Node | null;
    if (
      target &&
      !styleWrap.contains(target) &&
      !studioWrap.contains(target) &&
      !inspectWrap.contains(target) &&
      !fileWrap.contains(target) &&
      !animationWrap.contains(target)
    ) {
      closePopovers();
    }
  };
  document.addEventListener('click', onDocumentClick);

  // ---- viewport, compass, thumbnails and state sync ---------------------------------------------------------
  viewport = createViewportOrFallback(
    canvasHost,
    () => void registry.dispatch('pose.set', { pose: { clip: null } }),
    (state) => driveHud.update(state),
  );
  const stopCompass = viewport.onAzimuthChange((radians) => compass.setAzimuth(radians));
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
    for (const card of inspector.listPartCards()) {
      tasks.push({
        delay: 48,
        run: () => {
          const key = registry.dispatch<{ cacheKey: string }>('part.previewKey', card).data?.cacheKey;
          if (!key || renderer.getCached(key)) return;
          const preview = registry.dispatch<PartPreview>('part.preview', card);
          if (!preview.ok || !preview.data || preview.data.parts.length === 0) return;
          inspector.setPartThumbnail(
            card.key,
            card.value,
            renderer.render({
              cacheKey: preview.data.cacheKey,
              view: preview.data.view,
              style: current.recipe.style,
              parts: preview.data.parts,
            }),
          );
        },
      });
    }
    if (inspector.element.querySelector('[data-thumb-key]')) {
      for (const preset of registry.dispatch<{ presets: readonly { id: string }[] }>('preset.list').data?.presets ?? []) {
        if (presetsRendered.has(preset.id)) continue;
        tasks.push({
          delay: 160,
          run: () => {
            if (!inspector.element.querySelector('[data-thumb-key]')) return;
            const result = registry.dispatch<{
              cacheKey: string;
              style: typeof current.recipe.style;
              parts: readonly AssetPart[];
            }>('preset.preview', { presetId: preset.id });
            if (!result.ok || !result.data) return;
            presetsRendered.add(preset.id);
            const cached = renderer.getCached(result.data.cacheKey);
            const url =
              cached ??
              renderer.render({
                cacheKey: result.data.cacheKey,
                view: 'three-quarter',
                style: result.data.style,
                parts: result.data.parts,
                width: 200,
                height: 150,
              });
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
    queueTimer = window.setTimeout(step, 320);
  };

  let errors: readonly Diagnostic[] = [];
  let lastRevision = -1;
  let lastFamily = '';
  let lastPreset: string | null | undefined;
  let lastPoseRef: SessionSnapshot['pose'] | null = null;
  let lastErrorRef: readonly Diagnostic[] | null = null;
  let lastInspectedAreaId: string | null = null;

  const setActiveButton = (button: HTMLElement, on: boolean): void => {
    for (const token of ['bg-[#e6f4f0]', 'dark:bg-teal-950/70', 'text-[#0f6858]', 'dark:text-teal-300']) {
      button.classList.toggle(token, on);
    }
    button.setAttribute('aria-pressed', String(on));
  };

  const sync = (snapshot: SessionSnapshot): void => {
    document.documentElement.classList.toggle('dark', snapshot.viewport.theme === 'dark');
    topBar.update(snapshot);

    undo.disabled = !snapshot.canUndo;
    redo.disabled = !snapshot.canRedo;
    styleLabel.textContent =
      ARTISTIC_STYLES.find((style) => style.id === snapshot.recipe.style)?.label ?? snapshot.recipe.style;
    studioLabel.textContent =
      VIEWPORT_BACKGROUNDS.find((bg) => bg.id === snapshot.viewport.background)?.label ?? snapshot.viewport.background;

    const isPlaying = snapshot.viewport.playMode;
    const isOrtho = !isPlaying && snapshot.viewport.cameraProjection === 'orthographic';
    projectionLabel.textContent = isPlaying ? 'Perspectiva' : isOrtho ? 'Ortográfica' : 'Perspectiva / Orto';
    projectionButton.disabled = isPlaying;
    projectionButton.classList.toggle('opacity-45', isPlaying);
    projectionButton.classList.toggle('pointer-events-none', isPlaying);
    projectionButton.title = isPlaying
      ? 'No modo Dirigir a câmera usa Perspectiva'
      : 'Alternar projeção Perspectiva / Ortográfica';
    setActiveButton(projectionButton, isOrtho);

    setActiveButton(panButton, snapshot.viewport.navigationTool === 'pan');
    setActiveButton(orbitButton, snapshot.viewport.navigationTool === 'orbit');
    setActiveButton(autoRotateButton, snapshot.viewport.autoRotate);
    setActiveButton(gridButton, snapshot.viewport.showGrid);
    setActiveButton(wireButton, snapshot.viewport.showWireframe);
    setActiveButton(inspectionPointsButton, snapshot.viewport.showInspectionPoints);
    setActiveButton(inspectTrigger, snapshot.viewport.showBounds || snapshot.viewport.showPivots || snapshot.viewport.showSockets);

    if (showPreview !== snapshot.viewport.showPreviewPane || showChrome !== snapshot.viewport.showChrome) {
      showPreview = snapshot.viewport.showPreviewPane;
      showChrome = snapshot.viewport.showChrome;
      syncLayout();
    }

    viewport?.applySettings(snapshot.viewport);
    viewport?.setPose(snapshot.pose);
    syncPlayMode(snapshot.viewport.playMode, snapshot.viewport.drivePaused);
    syncDynoMode(snapshot.viewport.dynoMode);
    drivePauseMenu.setSettings(snapshot.viewport);
    syncAnimationButton();
    if (!animationPopover.classList.contains('hidden')) renderAnimationPopover();
    if (!studioPopover.classList.contains('hidden')) renderStudioPopover(snapshot);
    if (!stylePopover.classList.contains('hidden')) renderStylePopover(snapshot);

    const asset = snapshot.asset;
    focusedText.textContent = `${asset.metrics.triangleCount.toLocaleString('pt-BR')} tris · ${asset.metrics.partCount} peças · ${formatBytes(meshBytes(asset.parts))}`;
    if (!inspectPopover.classList.contains('hidden')) renderInspectPopover(snapshot);

    const revisionChanged = snapshot.revision !== lastRevision;
    if (revisionChanged) {
      const initial = lastRevision === -1;
      const reframe =
        initial ||
        lastFamily !== snapshot.recipe.generatorId ||
        (snapshot.recipe.presetId !== undefined && snapshot.recipe.presetId !== lastPreset);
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

  /** Inside the game only Esc (pause / continue) and the drive keys count; studio shortcuts wait for "Sair". */
  const onGameKeyDown = (event: KeyboardEvent): void => {
    const viewportSettings = agent.getSnapshot().viewport;
    if (event.key === 'Escape') {
      event.preventDefault();
      registry.dispatch('drive.pause', { paused: !viewportSettings.drivePaused });
      return;
    }
    const isDriveKey = DRIVE_KEYS[event.code] !== undefined && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (!isDriveKey || viewportSettings.drivePaused) return;
    event.preventDefault();
    held.add(event.code);
    sendDriveInput();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (agent.getSnapshot().viewport.playMode) {
      onGameKeyDown(event);
      return;
    }
    const mod = event.metaKey || event.ctrlKey;
    if (event.key !== 'Escape' && (techSheet.isOpen() || agent.getSnapshot().viewport.dynoMode)) return;
    if (mod && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!agent.getSnapshot().viewport.showChrome) setViewport({ showChrome: true });
      topBar.focusSearch();
      return;
    }
    if (event.key === 'Escape') {
      if (techSheet.isOpen()) {
        techSheet.close();
        return;
      }
      if (about.isOpen()) {
        about.close();
        return;
      }
      if (agent.getSnapshot().viewport.dynoMode) {
        setDynoMode(false);
        return;
      }
      if (closePopovers()) return;
      if (!agent.getSnapshot().viewport.showChrome) setViewport({ showChrome: true });
      else if (agent.getSnapshot().inspectedAreaId !== null) exitInspection();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (!mod && !event.altKey && event.key === '/') {
      event.preventDefault();
      if (!agent.getSnapshot().viewport.showChrome) setViewport({ showChrome: true });
      topBar.focusSearch();
      return;
    }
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
    } else if (!mod && !event.altKey && event.key.toLowerCase() === 'p') {
      toggleInspectionPoints(true);
    } else if (!mod && !event.altKey && event.key.toLowerCase() === 'u') {
      setViewport({ showChrome: !agent.getSnapshot().viewport.showChrome });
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
    stopCompass();
    stopObserving();
    unsubscribe();
    about.dispose();
    techSheet.dispose();
    dynoRoom.dispose();
    topBar.dispose();
    inspectionOverlay.dispose();
    thumbnails?.dispose();
    viewport?.dispose();
  };
}
