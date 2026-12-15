// HUD of the Dirigir game (ADR-25), fed by the real `DriveHudState` (nothing here is physics, only words, fractions and positions):
// bottom right the tachometer with shift lights, gear and km/h, plus the TCS/ABS/ESC pills; bottom left the four tyres, the
// sideslip and torque split line and the G radar; top right the circuit minimap. Values are hidden from assistive tech; one group
// label carries the summary, refreshed at most once a second or when the gear, grip word or assists change.
import { SLIDING_GRIP_UTILIZATION } from '../model/play/drive-dynamics';
import { CIRCUIT_WALLS } from '../model/play/circuit';
import type { TrackPoint } from '../model/play/track';
import type { DriveHudState } from '../rendering/viewport/viewport';
import { createEl, formatIntegerPtBr } from './dom';

export type GripWord = 'firme' | 'perto do limite' | 'patinando';

const GRIP_NEAR_LIMIT_FRACTION = 0.7;
const SUMMARY_REFRESH_MILLISECONDS = 1000;
const NO_VALUE = '—';
const PERCENT = 100;
const REVOLUTIONS_PER_DIAL_NUMBER = 1000;
/** The dial runs a little past the redline so the red zone has room to read. */
const DIAL_HEADROOM = 1.08;
/** The dial sweeps 270°, starting bottom-left (135° in SVG angles, clockwise). */
const DIAL_START_DEGREES = 135;
const DIAL_SWEEP_DEGREES = 270;
const SHIFT_LIGHT_COUNT = 10;
const SHIFT_LIGHTS_START_FRACTION = 0.7;
/** At this share of the redline every light turns blue and flashes: shift now. */
const SHIFT_NOW_FRACTION = 0.97;
const G_RADAR_RANGE_G = 1.5;
/** A split within half a percent of one axle reads as that axle alone. */
const SINGLE_AXLE_TOLERANCE = 0.005;

/** Words for the grip used at the limit of the tyres; the fractions come from the drive model, unchanged. */
export function classifyGrip(state: Pick<DriveHudState, 'gripUtilization' | 'slipping'>): GripWord | null {
  if (state.slipping) return 'patinando';
  if (state.gripUtilization === null) return null;
  if (state.gripUtilization > SLIDING_GRIP_UTILIZATION) return 'patinando';
  if (state.gripUtilization >= GRIP_NEAR_LIMIT_FRACTION) return 'perto do limite';
  return 'firme';
}

/** "R" while moving backwards, else the gear number (1 for a single-ratio drivetrain); null without a gearbox. */
export function describeGear(state: Pick<DriveHudState, 'gearIndex' | 'gearCount' | 'reversing'>): string | null {
  if (state.gearIndex === null || state.gearCount === null) return null;
  if (state.reversing) return 'R';
  return String(state.gearIndex + 1);
}

const ASSIST_NAMES = { isTractionControlActive: 'controle de tração', isAntilockActive: 'freios ABS', isStabilityControlActive: 'controle de estabilidade' } as const;
type AssistKey = keyof typeof ASSIST_NAMES;
const ASSIST_KEYS = Object.keys(ASSIST_NAMES) as AssistKey[];

function activeAssistsOf(state: DriveHudState): string[] {
  const telemetry = state.telemetry;
  return telemetry ? ASSIST_KEYS.filter((key) => telemetry[key]).map((key) => ASSIST_NAMES[key]) : [];
}

/** A lap duration as m:ss,t (pt-BR decimal comma), or the no-value dash before a lap is completed. */
export function formatLapTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return NO_VALUE;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  const wholeSeconds = Math.floor(remainder);
  const tenths = Math.floor((remainder - wholeSeconds) * 10);
  return `${minutes}:${String(wholeSeconds).padStart(2, '0')},${tenths}`;
}

/** Spoken summary of the whole HUD. */
export function describeDriveHud(state: DriveHudState): string {
  const parts = [`velocidade ${formatIntegerPtBr(state.speedKilometersPerHour)} quilômetros por hora`, `volta ${state.lapNumber}`];
  if (state.bestLapSeconds !== null) parts.push(`melhor volta ${formatLapTime(state.bestLapSeconds)}`);
  if (state.gearIndex !== null && state.gearCount !== null) {

    parts.push(state.reversing ? 'marcha à ré' : state.gearCount === 1 ? 'marcha única' : `marcha ${state.gearIndex + 1} de ${state.gearCount}`);
  }
  if (state.revolutionsPerMinute !== null) parts.push(`${formatIntegerPtBr(state.revolutionsPerMinute)} rotações por minuto`);
  const grip = classifyGrip(state);
  if (grip !== null) parts.push(`aderência ${grip}`);
  const assists = activeAssistsOf(state);
  if (assists.length > 0) parts.push(`atuando: ${assists.join(', ')}`);
  return `Painel de direção: ${parts.join('; ')}.`;
}

export interface TachometerScale {
  /** Engine speed at the end of the dial, a whole thousand past the redline. */
  readonly maximumRevolutionsPerMinute: number;
  /** Where the red zone starts, as a share of the dial. */
  readonly redlineFraction: number;
  /** The numbers printed on the dial, in thousands of rpm. */
  readonly numbers: readonly number[];
}

export function tachometerScaleOf(redlineRevolutionsPerMinute: number): TachometerScale {
  const thousands = Math.ceil((redlineRevolutionsPerMinute * DIAL_HEADROOM) / REVOLUTIONS_PER_DIAL_NUMBER);
  const maximumRevolutionsPerMinute = thousands * REVOLUTIONS_PER_DIAL_NUMBER;
  return {
    maximumRevolutionsPerMinute,
    redlineFraction: redlineRevolutionsPerMinute / maximumRevolutionsPerMinute,
    numbers: Array.from({ length: thousands + 1 }, (_, index) => index),
  };
}

export interface ShiftLights {
  /** How many of the lights are on, from the left. */
  readonly litCount: number;
  /** At the redline: every light blue and flashing. */
  readonly isShiftNow: boolean;
}

export function shiftLightsOf(revolutionsPerMinute: number, redlineRevolutionsPerMinute: number): ShiftLights {
  const start = SHIFT_LIGHTS_START_FRACTION * redlineRevolutionsPerMinute;
  const full = SHIFT_NOW_FRACTION * redlineRevolutionsPerMinute;
  if (revolutionsPerMinute >= full) return { litCount: SHIFT_LIGHT_COUNT, isShiftNow: true };
  const share = (revolutionsPerMinute - start) / (full - start);
  return { litCount: Math.min(SHIFT_LIGHT_COUNT - 1, Math.max(0, Math.ceil(share * SHIFT_LIGHT_COUNT))), isShiftNow: false };
}

/** "Tração dianteira 100/0": the share of the drive force on each axle, front first. */
export function describeTorqueSplit(frontDriveShare: number): string {
  const front = Math.round(frontDriveShare * PERCENT);
  const name = frontDriveShare >= 1 - SINGLE_AXLE_TOLERANCE ? 'dianteira' : frontDriveShare <= SINGLE_AXLE_TOLERANCE ? 'traseira' : 'integral';
  return `Tração ${name} ${front}/${PERCENT - front}`;
}

/**
 * The G radar shows the force the driver feels, as a ball in a bowl: a left turn throws it right, accelerating throws it down
 * (back) and braking up (forward). Returns the dot in −1…1 of the radar radius, kept inside the circle.
 */
export function gRadarPointOf(lateralAccelerationG: number, longitudinalAccelerationG: number): { readonly x: number; readonly y: number } {
  const x = lateralAccelerationG / G_RADAR_RANGE_G;
  const y = longitudinalAccelerationG / G_RADAR_RANGE_G;
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

export interface Minimap {
  readonly viewBox: string;
  /** One closed subpath per wall; filled even-odd it paints the band between them. */
  readonly path: string;
}

/** World x goes right and world z goes down, with a margin of `marginMeters` around the walls. */
export function minimapOf(walls: readonly (readonly TrackPoint[])[], marginMeters = 6): Minimap {
  const points = walls.flat();
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  const minX = Math.min(...xs) - marginMeters;
  const minZ = Math.min(...zs) - marginMeters;
  const width = Math.max(...xs) + marginMeters - minX;
  const height = Math.max(...zs) + marginMeters - minZ;
  const path = walls.map((wall) => `M${wall.map(([x, z]) => `${x.toFixed(1)} ${z.toFixed(1)}`).join('L')}Z`).join('');
  return { viewBox: `${minX.toFixed(1)} ${minZ.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`, path };
}

/** SVG rotation of the minimap arrow, drawn pointing up (−z): heading 0 faces +z (down), π/2 faces +x (right). */
export function minimapArrowDegrees(headingRadians: number): number {
  return 180 - (headingRadians * 180) / Math.PI;
}

export interface DriveHud {
  /** Full-screen layer over the 3D; the shell toggles its `hidden` class. */
  readonly element: HTMLElement;
  update(state: DriveHudState): void;
  reset(): void;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Readonly<Record<string, string | number>>): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

/** Point of the dial at `fraction` of its sweep, on a circle of `radius` around (100, 100). */
function dialPoint(fraction: number, radius: number): { readonly x: number; readonly y: number } {
  const radians = ((DIAL_START_DEGREES + fraction * DIAL_SWEEP_DEGREES) * Math.PI) / 180;
  return { x: 100 + radius * Math.cos(radians), y: 100 + radius * Math.sin(radians) };
}

function dialArc(fromFraction: number, toFraction: number, radius: number): string {
  const from = dialPoint(fromFraction, radius);
  const to = dialPoint(toFraction, radius);
  const isLarge = (toFraction - fromFraction) * DIAL_SWEEP_DEGREES > 180 ? 1 : 0;
  return `M${from.x.toFixed(2)} ${from.y.toFixed(2)}A${radius} ${radius} 0 ${isLarge} 1 ${to.x.toFixed(2)} ${to.y.toFixed(2)}`;
}

const GRIP_TONES: Readonly<Record<GripWord, string>> = { firme: 'good', 'perto do limite': 'caution', patinando: 'danger' };
const SHIFT_LIGHT_TONES = ['good', 'good', 'good', 'good', 'caution', 'caution', 'caution', 'danger', 'danger', 'danger'] as const;
/** Front-left, front-right, rear-left, rear-right, as in `DriveTelemetry.wheelGripUtilizations`. */
const WHEEL_LABELS = ['DE', 'DD', 'TE', 'TD'] as const;
/** A travel bar turns red past this share of the visible travel: the bump stop is near. */
const TRAVEL_NEAR_STOP_SHARE = 0.85;
/** The lean icons draw the angle this many times larger: 2° of a real car is invisible in a 40 px drawing. The number shows the true angle. */
const LEAN_ICON_EXAGGERATION = 3;
const MINIMAP = minimapOf(CIRCUIT_WALLS);
const DIAL_RADIUS = 78;
const SHIFT_LIGHT_RADIUS = 93;
const RADAR_RADIUS = 48;
const LINE = 'rgba(248,250,252,0.7)';
const FAINT_LINE = 'rgba(248,250,252,0.25)';

const IDLE_STATE: DriveHudState = {
  speedKilometersPerHour: 0,
  reversing: false,
  revolutionsPerMinute: null,
  redlineRevolutionsPerMinute: null,
  gearIndex: null,
  gearCount: null,
  gripUtilization: null,
  slipping: false,
  xMeters: 0,
  zMeters: 0,
  headingRadians: 0,
  lateralAccelerationG: null,
  longitudinalAccelerationG: null,
  sideslipDegrees: 0,
  telemetry: null,
  suspension: null,
  lapNumber: 1,
  lastLapSeconds: null,
  bestLapSeconds: null,
};

export function createDriveHud(): DriveHud {
  const element = createEl('div', 'hidden pointer-events-none absolute inset-0 z-20 select-none text-[var(--game-text)]');
  element.setAttribute('role', 'group');

  const lastText = new Map<Element, string>();
  const setText = (target: Element, text: string): void => {
    if (lastText.get(target) === text) return;
    lastText.set(target, text);
    target.textContent = text;
  };

  // ---- top centre: the one key the game has to tell ---------------------------------------------------------
  const pauseHint = createEl('div', 'game-panel absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 px-3 py-1.5 text-[11px] font-semibold');
  pauseHint.setAttribute('aria-hidden', 'true');
  pauseHint.append(createEl('kbd', 'game-key', 'Esc'), createEl('span', 'game-muted', 'Pausa'));

  // ---- top right: minimap ------------------------------------------------------------------------------------
  const minimapCard = createEl('div', 'game-panel absolute right-3 top-3 w-40 p-2 sm:w-52');
  minimapCard.setAttribute('aria-hidden', 'true');
  const minimapSvg = svgEl('svg', { viewBox: MINIMAP.viewBox, class: 'block h-auto w-full' });
  const carMarker = svgEl('g', {});
  carMarker.append(svgEl('circle', { r: 9, fill: 'var(--game-accent)', 'fill-opacity': 0.3 }), svgEl('path', { d: 'M0 -7L5 6L0 3L-5 6Z', fill: 'var(--game-accent)' }));
  minimapSvg.append(svgEl('path', { d: MINIMAP.path, 'fill-rule': 'evenodd', fill: 'rgba(248,250,252,0.14)', stroke: LINE, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }), carMarker);
  minimapCard.append(minimapSvg, createEl('div', 'game-label mt-1 text-center', 'Circuito do Pirulito'));

  // ---- bottom left: tyres, sideslip and split, G radar ---------------------------------------------------------
  const leftCluster = createEl('div', 'absolute bottom-3 left-3 flex items-end gap-2');
  leftCluster.setAttribute('aria-hidden', 'true');
  const tyreCard = createEl('div', 'game-panel grid grid-cols-[auto_auto_auto] items-center gap-x-2.5 gap-y-4 px-3 pb-2 pt-3');
  const wheels = WHEEL_LABELS.map((label) => {
    const cell = createEl('div', 'flex items-center gap-1.5');
    const text = createEl('div', 'flex w-10 flex-col leading-tight');
    const value = createEl('span', 'font-mono text-[13px] font-bold tabular-nums', NO_VALUE);
    text.append(createEl('span', 'game-label', label), value);
    const bar = createEl('div', 'flex gap-0.5');
    const gripBar = createEl('div', 'relative h-9 w-2 overflow-hidden rounded-sm bg-white/15');
    const fill = createEl('div', 'absolute inset-x-0 bottom-0');
    gripBar.appendChild(fill);
    const travelBar = createEl('div', 'relative h-9 w-1 overflow-hidden rounded-sm bg-white/10');
    const travelFill = createEl('div', 'absolute inset-x-0 bottom-0');
    travelBar.appendChild(travelFill);
    bar.append(gripBar, travelBar);
    return { cell, text, value, bar, fill, travelBar, travelFill };
  });
  const [frontLeft, frontRight, rearLeft, rearRight] = wheels;
  if (!frontLeft || !frontRight || !rearLeft || !rearRight) throw new Error('O HUD espera quatro rodas.');
  // Left wheels read value-then-bar and right wheels bar-then-value, so every bar sits against the car.
  frontLeft.text.classList.add('items-end');
  rearLeft.text.classList.add('items-end');
  frontLeft.cell.append(frontLeft.text, frontLeft.bar);
  rearLeft.cell.append(rearLeft.text, rearLeft.bar);
  frontRight.cell.append(frontRight.bar, frontRight.text);
  rearRight.cell.append(rearRight.bar, rearRight.text);
  const carOutline = svgEl('svg', { viewBox: '0 0 40 84', class: 'row-span-2 h-24 w-11' });
  carOutline.append(
    svgEl('rect', { x: 5, y: 3, width: 30, height: 78, rx: 12, fill: 'rgba(248,250,252,0.08)', stroke: LINE, 'stroke-width': 1.5 }),
    svgEl('rect', { x: 10, y: 24, width: 20, height: 28, rx: 5, fill: 'none', stroke: FAINT_LINE, 'stroke-width': 1.4 }),
  );
  // Left wheels mirror the bars too, so the thin travel bar is always the one nearest the car.
  frontLeft.bar.classList.add('flex-row-reverse');
  rearLeft.bar.classList.add('flex-row-reverse');
  const tyreCaption = createEl('div', 'game-label col-span-3 text-center', 'Aderência usada');
  tyreCard.append(frontLeft.cell, carOutline, frontRight.cell, rearLeft.cell, rearRight.cell, tyreCaption);

  // Rear view leaning with the roll, side view pitching with the nose; the thin bar beside each grip bar is that wheel's travel used.
  const suspensionCard = createEl('div', 'game-panel flex items-center gap-3 px-3 py-1.5');
  const leanIcon = (viewBox: string, shape: SVGElement): { readonly svg: SVGSVGElement; readonly body: SVGGElement } => {
    const svg = svgEl('svg', { viewBox, class: 'block h-6 w-10' });
    const body = svgEl('g', {});
    body.appendChild(shape);
    svg.append(svgEl('path', { d: 'M-18 9H18', stroke: FAINT_LINE, 'stroke-width': 1 }), body);
    return { svg, body };
  };
  const rollIcon = leanIcon('-20 -12 40 24', svgEl('path', { d: 'M-14 6V-1L-9 -8H9L14 -1V6Z', fill: 'rgba(248,250,252,0.12)', stroke: LINE, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
  const pitchIcon = leanIcon('-20 -12 40 24', svgEl('path', { d: 'M-17 5V-1L-9 -2L-4 -8H6L11 -2L17 0V5Z', fill: 'rgba(248,250,252,0.12)', stroke: LINE, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
  const rollValue = createEl('span', 'font-mono text-[11.5px] font-semibold tabular-nums', '0°');
  const pitchValue = createEl('span', 'font-mono text-[11.5px] font-semibold tabular-nums', '0°');
  const leanCell = (label: string, icon: SVGSVGElement, value: HTMLElement): HTMLElement => {
    const cell = createEl('div', 'flex items-center gap-1.5');
    const text = createEl('div', 'flex flex-col leading-tight');
    text.append(createEl('span', 'game-label', label), value);
    cell.append(icon, text);
    return cell;
  };
  suspensionCard.append(leanCell('Rolagem', rollIcon.svg, rollValue), leanCell('Arfagem', pitchIcon.svg, pitchValue));

  const splitLine = createEl('div', 'game-panel flex items-center gap-2 whitespace-nowrap px-3 py-1.5 text-[11.5px] font-semibold');
  const sideslipValue = createEl('span', 'font-mono tabular-nums', '0°');
  const splitValue = createEl('span', '', NO_VALUE);
  splitLine.append(createEl('span', 'game-muted', 'Deriva'), sideslipValue, createEl('span', 'game-muted', '|'), splitValue);
  const tyreColumn = createEl('div', 'flex flex-col gap-2');
  tyreColumn.append(tyreCard, suspensionCard, splitLine);

  const radarColumn = createEl('div', 'flex flex-col items-center gap-1');
  const radarCard = createEl('div', 'game-panel rounded-full p-1.5');
  const radarSvg = svgEl('svg', { viewBox: '-50 -50 100 100', class: 'block h-28 w-28' });
  for (const radius of [16, 32, RADAR_RADIUS]) radarSvg.appendChild(svgEl('circle', { r: radius, fill: 'none', stroke: FAINT_LINE, 'stroke-width': 1 }));
  const radarDot = svgEl('circle', { r: 5, fill: 'var(--game-accent)', stroke: '#0f172a', 'stroke-width': 1.2 });
  radarSvg.append(svgEl('path', { d: 'M-48 0H48M0 -48V48', stroke: FAINT_LINE, 'stroke-width': 1 }), svgEl('circle', { r: 2, fill: LINE }), radarDot);
  radarCard.appendChild(radarSvg);
  const radarValue = createEl('span', 'game-panel px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums', '0,0 g');
  radarColumn.append(radarCard, radarValue);
  leftCluster.append(tyreColumn, radarColumn);

  // ---- bottom right: assist pills and tachometer ----------------------------------------------------------------
  const rightCluster = createEl('div', 'absolute bottom-3 right-3 flex items-end gap-2');
  rightCluster.setAttribute('aria-hidden', 'true');
  const pills = createEl('div', 'mb-4 flex flex-col gap-1.5');
  const pillOf = (label: string, title: string): HTMLElement => {
    const pill = createEl('div', 'game-pill');
    pill.title = title;
    // The dot fills in when the assist acts, so the state never depends on colour alone.
    pill.append(createEl('span', 'game-pill-dot'), createEl('span', '', label));
    pills.appendChild(pill);
    return pill;
  };
  const assistPills: Readonly<Record<AssistKey, HTMLElement>> = {
    isTractionControlActive: pillOf('TCS', 'Controle de tração'),
    isAntilockActive: pillOf('ABS', 'Freios antitravamento'),
    isStabilityControlActive: pillOf('ESC', 'Controle de estabilidade'),
  };

  const dialCard = createEl('div', 'game-panel relative h-56 w-56 rounded-full sm:h-64 sm:w-64');
  const dial = svgEl('svg', { viewBox: '0 0 200 200', class: 'absolute inset-0 h-full w-full' });
  const scaleGroup = svgEl('g', {});
  const valueArc = svgEl('path', { d: dialArc(0, 1, DIAL_RADIUS), fill: 'none', stroke: 'var(--game-accent)', 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '0 1' });
  const needle = svgEl('line', { x1: 100, y1: 100, x2: 100, y2: 28, stroke: 'var(--game-danger)', 'stroke-width': 3, 'stroke-linecap': 'round' });
  // Ten segments over the top third of the dial, left to right.
  const shiftLights = Array.from({ length: SHIFT_LIGHT_COUNT }, (_, index) => {
    const width = 0.4 / SHIFT_LIGHT_COUNT;
    const from = 0.3 + index * width;
    return svgEl('path', { d: dialArc(from + 0.005, from + width - 0.005, SHIFT_LIGHT_RADIUS), fill: 'none', 'stroke-width': 6, class: 'game-shift-off' });
  });
  dial.append(svgEl('path', { d: dialArc(0, 1, DIAL_RADIUS), fill: 'none', stroke: 'rgba(248,250,252,0.12)', 'stroke-width': 6, 'stroke-linecap': 'round' }), valueArc, scaleGroup, ...shiftLights, needle);
  const center = createEl('div', 'absolute inset-0 flex flex-col items-center justify-center pt-4');
  const gearValue = createEl('div', 'font-mono text-5xl font-bold leading-none tabular-nums sm:text-6xl', NO_VALUE);
  const speedValue = createEl('div', 'mt-2 font-mono text-4xl font-bold leading-none tabular-nums sm:text-[2.7rem]', '0');
  const revolutionsValue = createEl('div', 'game-muted mt-1 font-mono text-[10.5px] tabular-nums');
  center.append(gearValue, createEl('div', 'game-label mt-0.5', 'Marcha'), speedValue, createEl('div', 'game-label', 'km/h'), revolutionsValue);
  dialCard.append(dial, center);
  rightCluster.append(pills, dialCard);

  const lapCard = createEl('div', 'game-panel absolute left-3 top-3 flex items-center gap-3 px-3 py-1.5');
  lapCard.setAttribute('aria-hidden', 'true');
  const lapValue = createEl('span', 'font-mono text-[11.5px] font-semibold tabular-nums', '1');
  const bestLapValue = createEl('span', 'font-mono text-[11.5px] font-semibold tabular-nums', NO_VALUE);
  lapCard.append(createEl('span', 'game-muted', 'Volta'), lapValue, createEl('span', 'game-muted', 'Melhor'), bestLapValue);

  element.append(pauseHint, minimapCard, lapCard, leftCluster, rightCluster);

  // ---- painting ---------------------------------------------------------------------------------------------------
  let paintedRedline: number | null | undefined;
  let scale: TachometerScale | null = null;
  /** The numbers and ticks change only with the car, so they are drawn once per redline. */
  const paintScale = (redline: number | null): void => {
    if (redline === paintedRedline) return;
    paintedRedline = redline;
    scale = redline === null ? null : tachometerScaleOf(redline);
    scaleGroup.replaceChildren();
    if (!scale) return;
    const { redlineFraction, numbers } = scale;
    scaleGroup.appendChild(svgEl('path', { d: dialArc(redlineFraction, 1, DIAL_RADIUS), fill: 'none', stroke: 'var(--game-danger)', 'stroke-width': 6, 'stroke-opacity': 0.8 }));
    const halves = (numbers.length - 1) * 2;
    for (let half = 0; half <= halves; half += 1) {
      const fraction = half / halves;
      const isMajor = half % 2 === 0;
      const tone = fraction >= redlineFraction - 1e-9 ? 'var(--game-danger)' : LINE;
      const outer = dialPoint(fraction, 71);
      const inner = dialPoint(fraction, isMajor ? 62 : 66);
      scaleGroup.appendChild(svgEl('line', { x1: outer.x, y1: outer.y, x2: inner.x, y2: inner.y, stroke: tone, 'stroke-width': isMajor ? 2 : 1 }));
      if (!isMajor) continue;
      const at = dialPoint(fraction, 51);
      const number = svgEl('text', { x: at.x, y: at.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12, 'font-weight': 700, fill: tone });
      number.textContent = String(numbers[half / 2]);
      scaleGroup.appendChild(number);
    }
  };

  let lastShiftKey = '';
  // Style/attribute writes only when the rounded value actually changes: the paint runs every frame.
  let lastArcDasharray = '';
  let lastNeedleTransform = '';
  let lastRadarPoint = '';
  const lastWheelFillStyles: string[] = wheels.map(() => '');
  const lastWheelTravelStyles: string[] = wheels.map(() => '');
  const paintDial = (state: DriveHudState): void => {
    paintScale(state.redlineRevolutionsPerMinute);
    const revolutions = state.revolutionsPerMinute;
    const fraction = scale && revolutions !== null ? Math.min(1, Math.max(0, revolutions / scale.maximumRevolutionsPerMinute)) : 0;
    const arcDasharray = `${fraction.toFixed(4)} 1`;
    if (arcDasharray !== lastArcDasharray) { lastArcDasharray = arcDasharray; valueArc.setAttribute('stroke-dasharray', arcDasharray); }
    const needleTransform = `rotate(${(DIAL_START_DEGREES + 90 + fraction * DIAL_SWEEP_DEGREES).toFixed(2)} 100 100)`;
    if (needleTransform !== lastNeedleTransform) { lastNeedleTransform = needleTransform; needle.setAttribute('transform', needleTransform); }
    needle.style.display = scale ? '' : 'none';
    const redline = state.redlineRevolutionsPerMinute;
    const lights = revolutions !== null && redline !== null ? shiftLightsOf(revolutions, redline) : { litCount: 0, isShiftNow: false };
    const shiftKey = `${lights.litCount}|${lights.isShiftNow}`;
    if (shiftKey !== lastShiftKey) {
      lastShiftKey = shiftKey;
      shiftLights.forEach((light, index) => {
        const tone = lights.isShiftNow ? 'now' : index < lights.litCount ? (SHIFT_LIGHT_TONES[index] ?? 'danger') : 'off';
        light.setAttribute('class', `game-shift-${tone}`);
      });
    }
    setText(gearValue, describeGear(state) ?? NO_VALUE);
    setText(speedValue, formatIntegerPtBr(state.speedKilometersPerHour));
    setText(revolutionsValue, revolutions === null ? '' : `${formatIntegerPtBr(revolutions)} rpm`);
  };

  const paintSuspension = (state: DriveHudState): void => {
    const suspension = state.suspension;
    suspensionCard.classList.toggle('hidden', suspension === null);
    setText(tyreCaption, suspension === null ? 'Aderência usada' : 'Aderência | curso da suspensão');
    wheels.forEach((wheel, index) => {
      const share = suspension?.wheelTravelShares[index] ?? 0;
      wheel.travelBar.classList.toggle('hidden', suspension === null);
      const travelStyle = `${Math.round(share * PERCENT)}%|${share >= TRAVEL_NEAR_STOP_SHARE ? 'danger' : 'muted'}`;
      if (travelStyle !== lastWheelTravelStyles[index]) {
        lastWheelTravelStyles[index] = travelStyle;
        wheel.travelFill.style.height = `${Math.round(share * PERCENT)}%`;
        wheel.travelFill.style.background = share >= TRAVEL_NEAR_STOP_SHARE ? 'var(--game-danger)' : 'var(--game-muted)';
      }
    });
    if (suspension === null) return;
    // SVG turns clockwise: seen from behind, a raised left side and, seen from the left with the nose to the right, a lowered nose are both clockwise.
    rollIcon.body.setAttribute('transform', `rotate(${(suspension.rollDegrees * LEAN_ICON_EXAGGERATION).toFixed(2)})`);
    pitchIcon.body.setAttribute('transform', `rotate(${(suspension.pitchDegrees * LEAN_ICON_EXAGGERATION).toFixed(2)})`);
    setText(rollValue, `${Math.abs(suspension.rollDegrees).toFixed(1).replace('.', ',')}°`);
    setText(pitchValue, `${Math.abs(suspension.pitchDegrees).toFixed(1).replace('.', ',')}°`);
  };

  const paintTelemetry = (state: DriveHudState): void => {
    const telemetry = state.telemetry;
    pills.classList.toggle('hidden', telemetry === null);
    for (const key of ASSIST_KEYS) assistPills[key].classList.toggle('game-pill-on', telemetry?.[key] === true);
    wheels.forEach((wheel, index) => {
      const use = telemetry?.wheelGripUtilizations[index] ?? null;
      const word = use === null ? null : classifyGrip({ gripUtilization: use, slipping: false });
      setText(wheel.value, use === null ? NO_VALUE : `${Math.round(use * PERCENT)}%`);
      wheel.value.style.color = word === null ? 'var(--game-muted)' : `var(--game-${GRIP_TONES[word]})`;
      const fillStyle = `${word ?? ''}|${use === null ? 0 : Math.round(Math.min(1, use / SLIDING_GRIP_UTILIZATION) * PERCENT)}`;
      if (fillStyle !== lastWheelFillStyles[index]) {
        lastWheelFillStyles[index] = fillStyle;
        wheel.fill.style.background = word === null ? 'transparent' : `var(--game-${GRIP_TONES[word]})`;
        wheel.fill.style.height = `${use === null ? 0 : Math.min(1, use / SLIDING_GRIP_UTILIZATION) * PERCENT}%`;
      }
    });
    paintSuspension(state);
    setText(sideslipValue, `${Math.round(state.sideslipDegrees)}°`);
    setText(splitValue, telemetry ? describeTorqueSplit(telemetry.frontDriveShare) : NO_VALUE);
    const { lateralAccelerationG, longitudinalAccelerationG } = state;
    radarColumn.classList.toggle('hidden', lateralAccelerationG === null || longitudinalAccelerationG === null);
    if (lateralAccelerationG === null || longitudinalAccelerationG === null) return;
    const point = gRadarPointOf(lateralAccelerationG, longitudinalAccelerationG);
    const radarPoint = `${(point.x * RADAR_RADIUS).toFixed(2)}|${(point.y * RADAR_RADIUS).toFixed(2)}`;
    if (radarPoint !== lastRadarPoint) {
      lastRadarPoint = radarPoint;
      const [radarX, radarY] = radarPoint.split('|');
      radarDot.setAttribute('cx', radarX as string);
      radarDot.setAttribute('cy', radarY as string);
    }
    setText(radarValue, `${Math.hypot(lateralAccelerationG, longitudinalAccelerationG).toFixed(1).replace('.', ',')} g`);
  };

  const paint = (state: DriveHudState): void => {
    paintDial(state);
    paintTelemetry(state);
    setText(lapValue, `${state.lapNumber}`);
    setText(bestLapValue, formatLapTime(state.bestLapSeconds));
    carMarker.setAttribute('transform', `translate(${state.xMeters.toFixed(2)} ${state.zMeters.toFixed(2)}) rotate(${minimapArrowDegrees(state.headingRadians).toFixed(1)})`);
  };

  let lastSummaryAt = Number.NEGATIVE_INFINITY;
  let lastSummaryKey = '';
  const refreshSummary = (state: DriveHudState, now: number): void => {
    const key = `${describeGear(state) ?? ''}|${classifyGrip(state) ?? ''}|${activeAssistsOf(state).join()}|${state.lapNumber}|${state.bestLapSeconds ?? ''}`;
    if (key === lastSummaryKey && now - lastSummaryAt < SUMMARY_REFRESH_MILLISECONDS) return;
    lastSummaryKey = key;
    lastSummaryAt = now;
    element.setAttribute('aria-label', describeDriveHud(state));
  };

  paint(IDLE_STATE);
  element.setAttribute('aria-label', describeDriveHud(IDLE_STATE));

  return {
    element,
    update(state) {
      paint(state);
      refreshSummary(state, performance.now());
    },
    reset() {
      paint(IDLE_STATE);
      lastSummaryKey = '';
      lastSummaryAt = Number.NEGATIVE_INFINITY;
      element.setAttribute('aria-label', describeDriveHud(IDLE_STATE));
    },
  };
}
