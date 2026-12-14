// Discreet N/E/S/W viewport compass synchronized with the active camera azimuth.
import type { CompassCardinal } from '../rendering/viewport/viewport';
import { createEl } from './dom';

export interface CompassWidget {
  readonly element: HTMLElement;
  setAzimuth(radians: number): void;
  setVisible(visible: boolean): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

const CARDINAL_SPECS: readonly {
  readonly id: CompassCardinal;
  readonly label: string;
  readonly ariaLabel: string;
  readonly positionClass: string;
}[] = [
  { id: 'N', label: 'N', ariaLabel: 'Focar frente do veículo (N)', positionClass: 'top-0 left-1/2 -translate-x-1/2' },
  { id: 'E', label: 'E', ariaLabel: 'Focar lateral esquerda do veículo (E)', positionClass: 'right-0 top-1/2 -translate-y-1/2' },
  { id: 'S', label: 'S', ariaLabel: 'Focar traseira do veículo (S)', positionClass: 'bottom-0 left-1/2 -translate-x-1/2' },
  { id: 'W', label: 'W', ariaLabel: 'Focar lateral direita do veículo (W)', positionClass: 'left-0 top-1/2 -translate-y-1/2' },
];

export function createCompassWidget(onCardinal: (cardinal: CompassCardinal) => void): CompassWidget {
  const root = createEl(
    'div',
    'absolute top-24 right-2.5 sm:top-16 sm:right-3.5 @[780px]:top-3.5 z-20 w-[78px] h-[78px] select-none pointer-events-auto',
  );
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Bússola de orientação da câmera');

  const dial = createEl(
    'div',
    'pointer-events-none absolute inset-0 m-auto w-11 h-11 rounded-full bg-white/75 dark:bg-[#181e29]/80 border border-slate-200/80 dark:border-slate-700/75 shadow-xs flex items-center justify-center',
  );

  const svg = svgEl('svg', {
    viewBox: '0 0 40 40',
    width: '40',
    height: '40',
    'aria-hidden': 'true',
  });
  svg.classList.add('text-slate-600', 'dark:text-slate-300');

  const ring = svgEl('circle', {
    cx: '20',
    cy: '20',
    r: '17',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-opacity': '0.22',
    'stroke-width': '1',
  });
  const axisV = svgEl('line', {
    x1: '20',
    y1: '4',
    x2: '20',
    y2: '36',
    stroke: 'currentColor',
    'stroke-opacity': '0.18',
    'stroke-width': '1',
  });
  const axisH = svgEl('line', {
    x1: '4',
    y1: '20',
    x2: '36',
    y2: '20',
    stroke: 'currentColor',
    'stroke-opacity': '0.18',
    'stroke-width': '1',
  });

  const needle = svgEl('g', {});
  needle.style.transformOrigin = '20px 20px';
  needle.classList.add('transition-transform', 'duration-150', 'ease-out');

  const northTip = svgEl('path', {
    d: 'M20 7 L23.2 20 L20 18.2 L16.8 20 Z',
    fill: 'currentColor',
  });
  northTip.classList.add('text-[#0f6858]', 'dark:text-teal-400');

  const southTip = svgEl('path', {
    d: 'M20 33 L23.2 20 L20 21.8 L16.8 20 Z',
    fill: 'currentColor',
    'fill-opacity': '0.45',
  });
  southTip.classList.add('text-slate-500', 'dark:text-slate-400');

  const centerDot = svgEl('circle', {
    cx: '20',
    cy: '20',
    r: '1.6',
    fill: 'currentColor',
  });
  centerDot.classList.add('text-slate-700', 'dark:text-slate-200');

  needle.append(southTip, northTip, centerDot);
  svg.append(ring, axisV, axisH, needle);
  dial.appendChild(svg);
  root.appendChild(dial);

  for (const spec of CARDINAL_SPECS) {
    const button = createEl(
      'button',
      `absolute ${spec.positionClass} w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold tracking-tight text-slate-700 dark:text-slate-200 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-white/90 dark:hover:bg-slate-800/90 transition-colors cursor-pointer`,
      spec.label,
    );
    button.type = 'button';
    button.dataset['cardinal'] = spec.id;
    button.title = spec.ariaLabel;
    button.setAttribute('aria-label', spec.ariaLabel);
    button.addEventListener('click', () => onCardinal(spec.id));
    root.appendChild(button);
  }

  let continuousDegrees = 0;
  let hasInitialAngle = false;

  return {
    element: root,
    setAzimuth(radians) {
      const targetDegrees = (radians * 180) / Math.PI;
      if (!hasInitialAngle) {
        continuousDegrees = targetDegrees;
        hasInitialAngle = true;
      } else {
        let delta = (((targetDegrees - continuousDegrees + 180) % 360) + 360) % 360 - 180;
        if (delta < -180) delta += 360;
        continuousDegrees += delta;
      }
      needle.style.transform = `rotate(${continuousDegrees.toFixed(2)}deg)`;
    },
    setVisible(visible) {
      root.classList.toggle('hidden', !visible);
    },
  };
}
