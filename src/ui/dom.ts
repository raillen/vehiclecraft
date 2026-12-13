import { createElement, type IconNode } from 'lucide';
import type { AssetPart } from '../model/assets/contract';

export function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  textContent?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textContent !== undefined) element.textContent = textContent;
  return element;
}

/** Lucide icon with the stroke weight of the PropCraft reference (1.85). */
export function createIcon(node: IconNode, size = 15): SVGElement {
  const svg = createElement(node);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('stroke-width', '1.85');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('shrink-0');
  return svg;
}

export function downloadBlob(filename: string, mimeType: string, data: Blob | Uint8Array | string): void {
  const blob =
    data instanceof Blob
      ? data
      : typeof data === 'string'
        ? new Blob([data], { type: mimeType })
        : new Blob([data.slice().buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = createEl('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function meshBytes(parts: readonly AssetPart[]): number {
  return parts.reduce(
    (sum, part) =>
      sum +
      part.mesh.positions.byteLength +
      part.mesh.normals.byteLength +
      part.mesh.uvs.byteLength +
      part.mesh.indices.byteLength,
    0,
  );
}

/** Class strings shared by the floating chrome (same tokens as PropCraft). */
export const FLOAT_CARD =
  'bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm';
export const FLOAT_BUTTON = `h-9 px-2.5 sm:px-3 rounded-xl ${FLOAT_CARD} hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[11.5px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0`;
export const ICON_BUTTON =
  'w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer';
export const MENU_ITEM =
  'w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 hover:text-[#0f6858] dark:hover:text-teal-300 flex items-center justify-between gap-2 transition-colors cursor-pointer';
