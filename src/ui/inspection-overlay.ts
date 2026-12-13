// Diegetic inspection points over the viewport: small glass dots anchored to vehicle parts, a hover
// label, and a floating menu (Inspecionar / Abrir·Fechar) dispatched as commands. Positioning quality:
// points hide behind the camera, off screen, facing away, during fast orbits and in play mode.
import { DoorClosed, DoorOpen, Search } from 'lucide';
import type { SessionSnapshot } from '../agent/commands';
import type { CommandRegistry } from '../core/agent-api';
import { deriveInspectionAreas, type InspectionArea } from '../core/inspection-areas';
import type { ProjectAnchor, ScreenProjection, ViewportController, ViewportFrameSize } from '../rendering/viewport/viewport';
import { createEl, createIcon, FLOAT_CARD } from './dom';

export interface InspectionOverlayController {
  readonly element: HTMLElement;
  sync(snapshot: SessionSnapshot): void;
  dispose(): void;
}

export interface InspectionOverlayOptions {
  readonly registry: CommandRegistry;
  readonly getViewport: () => ViewportController | null;
  /** Leaves the inspection and reframes the whole car (chip click; Esc is handled by the shell). */
  readonly onExitInspection: (restoreFocus?: boolean) => void;
}

const MENU_WIDTH_PIXELS = 160;
const MENU_OFFSET_PIXELS = 14;
const VIEWPORT_EDGE_GUTTER_PIXELS = 8;
const LABEL_SIDE_FLIP_RATIO = 0.72;

const MENU_ITEM_CLASS =
  'flex h-7 w-full items-center gap-2 rounded-md px-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 hover:text-[#0f6858] dark:hover:text-teal-300 cursor-pointer';

interface PointElements {
  readonly button: HTMLButtonElement;
}

export function createInspectionOverlay(options: InspectionOverlayOptions): InspectionOverlayController {
  const element = createEl('div', 'inspection-overlay pointer-events-none absolute inset-0 z-10 overflow-hidden');
  element.dataset['menuOpen'] = 'false';
  element.dataset['cameraFast'] = 'false';

  const pointsLayer = createEl('div', 'absolute inset-0');
  element.appendChild(pointsLayer);

  const menuElement = createEl('div', `pointer-events-auto absolute z-20 hidden w-[160px] rounded-[10px] p-1.5 shadow-lg ${FLOAT_CARD}`);
  menuElement.setAttribute('role', 'menu');
  element.appendChild(menuElement);

  const exitChip = createEl(
    'button',
    `pointer-events-auto absolute left-1/2 top-24 sm:top-[68px] z-20 hidden -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer ${FLOAT_CARD}`,
    'Sair da inspeção (Esc)',
  );
  exitChip.type = 'button';
  exitChip.addEventListener('click', () => options.onExitInspection(document.activeElement === exitChip));
  element.appendChild(exitChip);

  let latestSnapshot: SessionSnapshot | null = null;
  let currentAreas: readonly InspectionArea[] = [];
  let pointsByAreaId = new Map<string, PointElements>();
  let pointsSignature = '';
  let lastTabOrderSignature = '';
  let wasShowing = false;
  let lastProjections = new Map<string, ScreenProjection>();
  let openAreaId: string | null = null;
  let menuItems: HTMLButtonElement[] = [];
  let frameRegistered = false;

  const positionMenuAtProjection = (projection: ScreenProjection, viewportSize: ViewportFrameSize): void => {
    if (menuElement.classList.contains('hidden')) return;
    const menuHeight = menuElement.offsetHeight;
    let menuLeft = projection.x + MENU_OFFSET_PIXELS;
    if (menuLeft + MENU_WIDTH_PIXELS > viewportSize.width - VIEWPORT_EDGE_GUTTER_PIXELS) {
      menuLeft = projection.x - MENU_WIDTH_PIXELS - MENU_OFFSET_PIXELS;
    }
    menuLeft = Math.min(Math.max(menuLeft, VIEWPORT_EDGE_GUTTER_PIXELS), Math.max(VIEWPORT_EDGE_GUTTER_PIXELS, viewportSize.width - MENU_WIDTH_PIXELS - VIEWPORT_EDGE_GUTTER_PIXELS));
    let menuTop = projection.y + MENU_OFFSET_PIXELS;
    if (menuTop + menuHeight > viewportSize.height - VIEWPORT_EDGE_GUTTER_PIXELS) {
      menuTop = projection.y - menuHeight - MENU_OFFSET_PIXELS;
    }
    menuTop = Math.min(Math.max(menuTop, VIEWPORT_EDGE_GUTTER_PIXELS), Math.max(VIEWPORT_EDGE_GUTTER_PIXELS, viewportSize.height - menuHeight - VIEWPORT_EDGE_GUTTER_PIXELS));
    menuElement.style.left = `${menuLeft}px`;
    menuElement.style.top = `${menuTop}px`;
  };

  const handleFrame = (projectAnchor: ProjectAnchor, viewportSize: ViewportFrameSize, isCameraMovingFast: boolean): void => {
    element.dataset['cameraFast'] = String(isCameraMovingFast);
    for (const area of currentAreas) {
      const point = pointsByAreaId.get(area.id);
      if (!point) continue;
      const projection = projectAnchor(area.anchor, area.normal);
      lastProjections.set(area.id, projection);
      point.button.style.left = `${projection.x}px`;
      point.button.style.top = `${projection.y}px`;
      point.button.classList.toggle('is-hidden', !projection.isVisible);
      point.button.dataset['labelSide'] = projection.x > viewportSize.width * LABEL_SIDE_FLIP_RATIO ? 'left' : 'right';
    }
    if (openAreaId !== null) {
      const openProjection = lastProjections.get(openAreaId);
      if (openProjection) positionMenuAtProjection(openProjection, viewportSize);
    }
    // Keep Tab order following the screen whenever keyboard focus is not on a point and no menu is open.
    const focusedPoint = [...pointsByAreaId.values()].some((point) => point.button === document.activeElement);
    if (!focusedPoint && openAreaId === null) {
      const sortedByX = [...pointsByAreaId.entries()].sort(
        (firstEntry, secondEntry) => (lastProjections.get(firstEntry[0])?.x ?? 0) - (lastProjections.get(secondEntry[0])?.x ?? 0),
      );
      const nextOrderSignature = sortedByX.map(([areaId]) => areaId).join('|');
      if (nextOrderSignature !== lastTabOrderSignature) {
        lastTabOrderSignature = nextOrderSignature;
        for (const [areaId] of sortedByX) {
          const sortedButton = pointsByAreaId.get(areaId)?.button;
          if (sortedButton) pointsLayer.appendChild(sortedButton);
        }
      }
    }
  };

  const closeMenu = (returnFocusToPoint: boolean): void => {
    if (openAreaId === null) return;
    const pointButton = pointsByAreaId.get(openAreaId)?.button;
    openAreaId = null;
    menuItems = [];
    menuElement.classList.add('hidden');
    menuElement.replaceChildren();
    element.dataset['menuOpen'] = 'false';
    for (const point of pointsByAreaId.values()) {
      point.button.dataset['menuActive'] = 'false';
      point.button.setAttribute('aria-expanded', 'false');
    }
    if (returnFocusToPoint) pointButton?.focus();
  };

  const openMenuForArea = (area: InspectionArea): void => {
    const point = pointsByAreaId.get(area.id);
    if (!point || !latestSnapshot) return;
    openAreaId = area.id;
    menuItems = [];
    menuElement.replaceChildren();
    menuElement.setAttribute('aria-label', `${area.label}: opções`);
    const menuTitle = createEl('div', 'truncate px-1.5 pb-1.5 pt-1 text-xs font-semibold text-slate-900 dark:text-slate-100', area.label);
    menuTitle.setAttribute('role', 'presentation');
    menuElement.appendChild(menuTitle);

    const inspectItem = createEl('button', MENU_ITEM_CLASS);
    inspectItem.type = 'button';
    inspectItem.setAttribute('role', 'menuitem');
    inspectItem.append(createIcon(Search, 13), createEl('span', '', 'Inspecionar'));
    inspectItem.addEventListener('click', () => {
      closeMenu(true);
      options.registry.dispatch('session.inspect', { areaId: area.id });
    });
    menuElement.appendChild(inspectItem);
    menuItems.push(inspectItem);

    if (area.openPivotId !== null && area.openValue !== null) {
      const openPivotId = area.openPivotId;
      const openValue = area.openValue;
      const currentValue = latestSnapshot.pose.pivots[openPivotId] ?? 0;
      const isOpen = Math.abs(currentValue) > Math.abs(openValue) / 2;
      const toggleItem = createEl('button', MENU_ITEM_CLASS);
      toggleItem.type = 'button';
      toggleItem.setAttribute('role', 'menuitem');
      toggleItem.append(createIcon(isOpen ? DoorClosed : DoorOpen, 13), createEl('span', '', isOpen ? 'Fechar' : 'Abrir'));
      toggleItem.addEventListener('click', () => {
        closeMenu(true);
        options.registry.dispatch('pose.set', { pose: { pivots: { [openPivotId]: isOpen ? 0 : openValue } } });
      });
      menuElement.appendChild(toggleItem);
      menuItems.push(toggleItem);
    }

    menuElement.classList.remove('hidden');
    element.dataset['menuOpen'] = 'true';
    for (const candidate of pointsByAreaId.values()) {
      candidate.button.dataset['menuActive'] = String(candidate.button === point.button);
      candidate.button.setAttribute('aria-expanded', String(candidate.button === point.button));
    }
    const projection = lastProjections.get(area.id);
    if (projection) {
      positionMenuAtProjection(projection, { width: pointsLayer.clientWidth, height: pointsLayer.clientHeight });
    }
    menuItems[0]?.focus();
  };

  const createPointButton = (area: InspectionArea): PointElements => {
    // Hidden until the first projection places it (also keeps the no-WebGL fallback point-free).
    const button = createEl('button', 'inspection-point is-hidden pointer-events-auto');
    button.type = 'button';
    button.dataset['areaId'] = area.id;
    button.dataset['menuActive'] = 'false';
    button.dataset['inspected'] = 'false';
    button.setAttribute('aria-label', `${area.label}: opções`);
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    const visual = createEl('span', 'inspection-point__visual');
    visual.appendChild(createEl('span', 'inspection-point__dot'));
    const labelText = createEl(
      'span',
      'inspection-point__label whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-2 py-0.5 text-[11px] font-medium text-slate-800 shadow-sm dark:border-slate-700/75 dark:bg-[#181e29]/95 dark:text-slate-100',
      area.label,
    );
    button.append(visual, labelText);
    button.addEventListener('click', () => {
      if (openAreaId === area.id) closeMenu(false);
      else openMenuForArea(area);
    });
    return { button };
  };

  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Node | null;
    if (openAreaId !== null && target !== null && !element.contains(target)) closeMenu(false);
  };
  document.addEventListener('click', onDocumentClick);

  element.addEventListener('keydown', (event: KeyboardEvent) => {
    if (openAreaId === null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (event.key === 'Tab') {
      closeMenu(true);
      return;
    }
    const currentIndex = menuItems.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex === -1) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      menuItems[(currentIndex + direction + menuItems.length) % menuItems.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      menuItems[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      menuItems[menuItems.length - 1]?.focus();
    }
  });

  return {
    element,
    sync(snapshot) {
      latestSnapshot = snapshot;
      if (!frameRegistered) {
        const viewport = options.getViewport();
        if (viewport) {
          viewport.onFrame(handleFrame);
          frameRegistered = true;
        }
      }
      const shouldShowOverlay = !snapshot.viewport.playMode && snapshot.viewport.showChrome;
      const shouldShowPoints = shouldShowOverlay && snapshot.viewport.showInspectionPoints;
      const isInspecting = snapshot.inspectedAreaId !== null && shouldShowOverlay;
      element.classList.toggle('hidden', !shouldShowPoints && !isInspecting);
      pointsLayer.classList.toggle('hidden', !shouldShowPoints);
      if (!shouldShowPoints) closeMenu(false);
      exitChip.classList.toggle('hidden', !isInspecting);
      exitChip.classList.toggle('flex', isInspecting);
      if (!shouldShowPoints) {
        wasShowing = false;
        return;
      }

      const areas = deriveInspectionAreas(snapshot.asset);
      currentAreas = areas;
      const signature = areas.map((area) => `${area.id}:${area.label}`).join('|');
      const rebuilt = signature !== pointsSignature;
      if (rebuilt) {
        pointsSignature = signature;
        lastTabOrderSignature = '';
        closeMenu(false);
        pointsByAreaId = new Map(areas.map((area) => [area.id, createPointButton(area)]));
        pointsLayer.replaceChildren(...[...pointsByAreaId.values()].map((point) => point.button));
        lastProjections = new Map();
      }
      if ((rebuilt || !wasShowing) && frameRegistered) {
        // Re-project newly created or re-shown buttons even when cameraSignature() stayed unchanged.
        options.getViewport()?.onFrame(handleFrame);
      }
      wasShowing = true;
      for (const area of areas) {
        const point = pointsByAreaId.get(area.id);
        if (point) point.button.dataset['inspected'] = String(snapshot.inspectedAreaId === area.id);
      }
    },
    dispose() {
      document.removeEventListener('click', onDocumentClick);
      if (frameRegistered) options.getViewport()?.onFrame(null);
      frameRegistered = false;
      closeMenu(false);
      element.remove();
    },
  };
}
