import { createElement, type IconNode } from 'lucide';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  attributes: Readonly<Record<string, string>> = {},
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = text;
  return element;
}

export function icon(node: IconNode, size = 16): SVGElement {
  const svg = createElement(node);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

export function iconButton(node: IconNode, label: string, className = ''): HTMLButtonElement {
  const button = el('button', `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-40 ${className}`, { type: 'button' });
  button.append(icon(node), el('span', '', {}, label));
  return button;
}

export function downloadBlob(filename: string, mimeType: string, data: Uint8Array | string): void {
  const blob = typeof data === 'string' ? new Blob([data], { type: mimeType }) : new Blob([data.slice().buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = el('a', '', { href: url, download: filename });
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let idCounter = 0;
export function uniqueId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}
