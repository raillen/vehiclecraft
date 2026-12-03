// SVG fallback icons for part cards (shown until the offscreen thumbnail is ready, or when WebGL is missing).
import type { PartIconId } from '../model/assets/parameter-schema';

const WHEEL = 'M24 4a12 12 0 1 0 0.01 0Z';
const CAR = 'M4 22h40M8 22v-5l6-7h16l8 7h4v5';

const PATHS: Readonly<Record<PartIconId, string>> = {
  'body-rounded': 'M4 22h40M6 22c0-6 4-8 10-9l6-6h12c4 0 7 4 9 7 2 1 3 4 3 8',
  'body-wedge': 'M4 22h40M4 22l2-6 18-7h10l8 6 2 7',
  'body-boxy': 'M4 22h40M6 22v-8h10l4-6h16l4 6h4v8',
  'rear-upright': `${CAR}M30 10v12`,
  'rear-sloped': 'M4 22h40M44 22v-5l-10-9H20l-8 7H6v7',
  'rear-kamm': 'M4 22h40M44 22v-8l-8-6H20l-8 7H6v7M44 14v8',
  'doors-3': `${CAR}M22 10v12`,
  'doors-5': `${CAR}M18 10v12M28 10v12`,
  'rim-steel': `${WHEEL}M24 12a4 4 0 1 0 .01 0Z`,
  'rim-hubcap': `${WHEEL}M24 8a8 8 0 1 0 .01 0ZM24 13a3 3 0 1 0 .01 0Z`,
  'rim-five': `${WHEEL}M24 16V5M24 16l10 3M24 16l6 9M24 16l-6 9M24 16l-10 3`,
  'rim-multi': `${WHEEL}M24 5v22M13 16h22M16 8l16 16M32 8 16 24`,
  'rim-mesh': `${WHEEL}M16 8l16 16M32 8 16 24M20 5l8 22M28 5l-8 22`,
  'tread-street': 'M10 4h28v24H10ZM19 4v24M24 4v24M29 4v24',
  'tread-terrain': 'M10 4h28v24H10ZM10 10h10v6H10ZM28 10h10v6H28ZM18 20h12v6H18Z',
  'tread-slick': 'M10 4h28v24H10Z',
  'lamp-round': 'M24 7a9 9 0 1 0 .01 0Z',
  'lamp-rect': 'M10 10h28v12H10Z',
  'lamp-swept': 'M8 22h32l-6-12H12Z',
  'lamp-slim': 'M6 14h36v4H6Z',
  'lamp-twin': 'M15 10a6 6 0 1 0 .01 0ZM33 10a6 6 0 1 0 .01 0Z',
  'tail-vertical': 'M20 4h8v24h-8Z',
  'tail-bar': 'M6 12h36v8H6Z',
  'tail-round': 'M24 8a8 8 0 1 0 .01 0Z',
  'tail-wrap': 'M8 6h28l6 8v12H8Z',
  'grille-slot': 'M8 8h32v16H8ZM12 13h24M12 19h24',
  'grille-mesh': 'M8 8h32v16H8ZM14 8l-6 8M22 8l-12 16M30 8 18 24M38 8 26 24M40 16l-6 8',
  'grille-closed': 'M8 8h32v16H8Z',
  'grille-bar': 'M8 8h32v16H8ZM4 16h40',
  'bumper-body': 'M4 12h40v10H4Z',
  'bumper-black': 'M4 12h40v10H4ZM4 17h40',
  'bumper-chrome': 'M4 14h40v6H4ZM8 17h32',
  'spoiler-none': CAR,
  'spoiler-lip': `${CAR}M30 10h10`,
  'spoiler-wing': `${CAR}M30 6h14M36 6v4`,
  'frame-rubber': 'M8 6h32v20H8ZM12 10h24v12H12Z',
  'frame-chrome': 'M8 6h32v20H8Z',
  'frame-body': 'M6 4h36v24H6ZM12 10h24v12H12Z',
  'frame-flush': 'M8 6h32v20H8',
  'power-combustion': 'M18 6h12v4h4v12h-4v4H18v-4h-4V10h4ZM24 12v8',
  'power-hybrid': 'M14 8h12v16H14ZM30 12h6v8h-6M20 12v8',
  'power-electric': 'M26 4 14 18h10l-2 10 12-14H24Z',
  'exhaust-single': 'M4 12h40v12H4ZM30 20a3 3 0 1 0 .01 0Z',
  'exhaust-dual': 'M4 12h40v12H4ZM10 20a3 3 0 1 0 .01 0ZM38 20a3 3 0 1 0 .01 0Z',
  'exhaust-center': 'M4 12h40v12H4ZM20 20a3 3 0 1 0 .01 0ZM28 20a3 3 0 1 0 .01 0Z',
  'style-hatch': 'M4 22h40M6 22v-6l8-7h18l8 7v6',
  'style-sedan': 'M4 22h40M4 22v-5h8l6-7h12l6 7h8v5',
  'style-wagon': 'M4 22h40M6 22v-6l8-7h26v13',
  'style-suv': 'M4 24h40M6 24v-9l6-8h28v17',
  'style-pickup': 'M4 22h40M4 22v-6h6l6-8h10v8h18v6',
  'doors-2': `${CAR}M24 10v12`,
  'doors-4': `${CAR}M20 10v12M30 10v12`,
  'era-80s': 'M4 22h40M6 22v-6h8l4-6h14l4 6h6v6',
  'era-90s': 'M4 22h40M6 22c0-5 3-7 8-7l6-6h12c3 0 6 3 8 6 2 1 4 3 4 7',
  'era-00s': 'M4 22h40M6 22l2-6 10-2 6-6h10l7 6 3 8',
  'era-modern': 'M4 22h40M5 22l3-5 12-3 6-6h10l8 7 1 7',
  'finish-gloss': 'M24 4a12 12 0 1 0 .01 0ZM17 10l4-3',
  'finish-metallic': 'M24 4a12 12 0 1 0 .01 0ZM18 12h.01M28 9h.01M30 19h.01M21 22h.01',
  'finish-pearl': 'M24 4a12 12 0 1 0 .01 0ZM24 9a7 7 0 1 0 .01 0Z',
  'finish-satin': 'M24 4a12 12 0 1 0 .01 0ZM14 16h20',
  'finish-matte': 'M24 4a12 12 0 1 0 .01 0Z',
  'finish-chrome': 'M24 4a12 12 0 1 0 .01 0ZM14 12l20 8M14 18l14 6',
  'finish-chameleon': 'M24 4a12 12 0 1 0 .01 0ZM12 16c4-4 8 4 12 0s8 4 12 0',
  'wrap-none': CAR,
  'wrap-stripes': `${CAR}M4 16h40M4 19h40`,
  'wrap-side': `${CAR}M8 18l14-2 20 2`,
  'wrap-two-tone': `${CAR}M4 16h40`,
  'wrap-fade': `${CAR}M30 22l12-8M24 22l12-10M18 22l10-10`,
  'wrap-carbon': 'M8 6h32v20H8ZM8 14l8-8M8 22l16-16M16 26 36 6M28 26l12-12',
  'wrap-camo': 'M8 6h32v20H8ZM12 10c4 0 4 4 8 4M26 8c2 4 8 2 10 6M14 22c4-4 8 0 12-2',
  'sunroof-none': 'M6 8h36v16H6Z',
  'sunroof-sliding': 'M6 8h36v16H6ZM16 11h16v10H16Z',
  'sunroof-panoramic': 'M6 8h36v16H6ZM10 11h28v10H10Z',
  'cladding-none': CAR,
  'cladding-rocker': `${CAR}M12 22h24`,
  'cladding-full': `${CAR}M4 19h40M4 22h40`,
  'mirror-classic': 'M12 10h18v12H12ZM30 16h8',
  'mirror-aero': 'M10 16c2-6 16-8 22-4l-2 8H12ZM32 16h8',
  'handle-pull': 'M8 6h32v20H8ZM18 14h12v4H18Z',
  'handle-flush': 'M8 6h32v20H8ZM18 16h12',
  'drl-none': 'M10 10h28v12H10Z',
  'drl-strip': 'M10 10h28v12H10ZM12 13h24',
  'drl-ring': 'M10 10h28v12H10ZM24 12a4 4 0 1 0 .01 0Z',
  'line-smooth': `${CAR}`,
  'line-crease': `${CAR}M8 17h32`,
  'seat-bucket': 'M16 4h10v16h10v6H16Z',
  'seat-bench': 'M8 8h32v12H8ZM8 20h32v6H8Z',
  'seat-sport': 'M16 4h10l-1 6h1v10h10v6H16ZM18 8h6',
  'upholstery-fabric': 'M8 6h32v20H8ZM8 12h32M8 18h32M16 6v20M24 6v20M32 6v20',
  'upholstery-leather': 'M8 6h32v20H8ZM14 6v20M34 6v20M14 16h20',
  'upholstery-vinyl': 'M8 6h32v20H8ZM8 16h32',
  palette: 'M24 4a12 12 0 1 0 0 24',
};

export function createPartIcon(id: PartIconId): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 32');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'h-full w-full');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[id]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('stroke-linecap', 'round');
  svg.appendChild(path);
  return svg;
}
