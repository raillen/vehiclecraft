// Rear lamp grammar of module `lights` (docs/research/lanternas.md, docs/vehicles/modules/lights.md). Each style here has
// its own outline AND its own emitters, drawn the way the real lamp divides its functions: the 80s block in amber / red /
// white bands, the tall pillar unit with stacked cells, the L in two pieces, round lamps with the secondary functions in
// the innermost one, three vertical bars, a thin LED strip and the wedge that leads into the full-width bar.
// Outlines are convex pieces (a lamp with several cells is several pieces, like twin-round headlamps): the body is cut by
// prism along each piece (ADR-12). Everything is headless: pure geometry in the socket frame (u = right, v = up).
import type { LightChannelId } from '../../model/assets/contract';
import { counterClockwise, ellipseOutline, offsetOutline, roundedRectOutline, type OutlinePoint } from '../shared/panel';

export interface EmitterPiece {
  readonly channel: LightChannelId;
  readonly outline: OutlinePoint[];
  /** Stands 3 mm in front of the other emitters (a brake core over its tail panel). */
  readonly proud?: boolean;
  /** Only the front cap, no edges: the cheap emitter of the new styles (an emitter is seen through the lens, from the front). */
  readonly flat?: boolean;
}

/** Taillamp styles that live in this file; the four older ones stay in `lights.ts` (their geometry is frozen by the golden). */
export const CELL_TAIL_SHAPES: ReadonlySet<string> = new Set([
  'tricolor-block', 'pillar', 'l-cell', 'dual-round', 'triple-round', 'tri-bar', 'slim-strip', 'full-bar',
]);

export const isCellTailShape = (shape: string): boolean => CELL_TAIL_SHAPES.has(shape);

/** Wedge of the full-bar corner unit: as thin as the bar where it meets it, this tall at the outer end (meters). */
export const FULL_BAR_INNER_HEIGHT = 0.022;
export const FULL_BAR_OUTER_HEIGHT = 0.09;

function centerOf(outline: readonly OutlinePoint[]): readonly [number, number] {
  const us = outline.map(([u]) => u);
  const vs = outline.map(([, v]) => v);
  return [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2];
}

/**
 * Offsets a counter-clockwise convex outline outward by `margin` (negative = inward) along its edges: every edge moves
 * the same distance, whatever the piece's distance to the socket center. `scaleOutline` (lights.ts) scales about the
 * socket origin, which drifts a piece that sits off-center (the outer round lamp, the foot of an L).
 */
export function growOutline(outline: readonly OutlinePoint[], margin: number): OutlinePoint[] {
  const ring = counterClockwise(outline).filter(([u, v], k, all) => {
    const [pu, pv] = all[(k - 1 + all.length) % all.length] ?? [u, v];
    return Math.hypot(u - pu, v - pv) > 1e-7;
  });
  const n = ring.length;
  return ring.map(([u, v], k): OutlinePoint => {
    const [pu, pv] = ring[(k - 1 + n) % n] ?? [u, v];
    const [nu, nv] = ring[(k + 1) % n] ?? [u, v];
    const edge = (au: number, av: number, bu: number, bv: number): readonly [number, number] => {
      const length = Math.hypot(bu - au, bv - av) || 1;
      return [(bv - av) / length, -(bu - au) / length];
    };
    const [n1u, n1v] = edge(pu, pv, u, v);
    const [n2u, n2v] = edge(u, v, nu, nv);
    // Miter: the bisector scaled so both edges move by `margin`; a sharp corner is capped at 5x.
    const denominator = Math.max(0.2, 1 + n1u * n2u + n1v * n2v);
    return [u + ((n1u + n2u) * margin) / denominator, v + ((n1v + n2v) * margin) / denominator];
  });
}

/** Scales about the outline's own center, then grows it `margin` along its edges. */
export function scaleAround(outline: readonly OutlinePoint[], factor: number, margin = 0): OutlinePoint[] {
  const [cu, cv] = centerOf(outline);
  const scaled = outline.map(([u, v]): OutlinePoint => [cu + (u - cu) * factor, cv + (v - cv) * factor]);
  return margin === 0 ? scaled : growOutline(scaled, margin);
}

const rect = (cu: number, cv: number, w: number, h: number, radius: number, corner: number): OutlinePoint[] =>
  offsetOutline(roundedRectOutline(Math.max(1e-4, w), Math.max(1e-4, h), radius, corner), cu, cv);

/** A 6 cm lamp needs no 24-gon: about 1 segment per 8 mm of diameter keeps it round and keeps the body cut and the housing cheap. */
const discSegments = (d: number, segments: number): number => Math.max(8, Math.min(segments, Math.round(d * 130)));

const disc = (cu: number, cv: number, d: number, segments: number): OutlinePoint[] => offsetOutline(ellipseOutline(d, d, discSegments(d, segments)), cu, cv);

/** Half of a disc (the flat edge on the horizontal diameter), counter-clockwise. */
function halfDisc(cu: number, cv: number, d: number, upper: boolean, segments: number): OutlinePoint[] {
  const steps = Math.max(3, Math.round(discSegments(d, segments) / 2));
  const radius = d / 2;
  return Array.from({ length: steps + 1 }, (_, k): OutlinePoint => {
    const angle = (upper ? 0 : Math.PI) + (Math.PI * k) / steps;
    return [cu + radius * Math.cos(angle), cv + radius * Math.sin(angle)];
  });
}

/** The unit's box: the socket's width and height, the side the lamp sits on and the corner rounding. */
interface Box {
  readonly w: number;
  readonly h: number;
  /** +1 when the outer edge of the car is at +u, -1 otherwise. */
  readonly side: number;
  readonly segments: number;
  readonly corner: number;
}

/** Outline pieces of a style inside the socket's box, or null when `shape` is not one of this file's. */
export function tailOutlines(shape: string, maxWidth: number, maxHeight: number, segments: number, outerSign: number): OutlinePoint[][] | null {
  const corner = Math.max(1, Math.round(segments / 8));
  const box: Box = { w: maxWidth, h: maxHeight, side: outerSign, segments, corner };
  switch (shape) {
    case 'tricolor-block': {
      // 80s block, about 2:1 (Golf Mk2, Gol, Fiat 147): a wide rectangle with small radii.
      const w = box.w * 0.98;
      const h = Math.min(box.h * 0.9, w * 0.58);
      return [rect(0, 0, w, h, h * 0.12, corner)];
    }
    case 'pillar': {
      const w = Math.min(box.w * 0.9, box.h * 0.36, 0.12);
      return [rect(0, 0, w, box.h * 0.98, w * 0.18, corner)];
    }
    case 'l-cell': {
      const { leg, foot } = lCells(box);
      return [rect(leg.cu, leg.cv, leg.w, leg.h, leg.w * 0.16, corner), rect(foot.cu, foot.cv, foot.w, foot.h, foot.h * 0.3, corner)];
    }
    case 'dual-round':
    case 'triple-round': {
      const count = shape === 'dual-round' ? 2 : 3;
      const { d, centers } = roundCells(box, count);
      return centers.map((cu) => disc(cu, 0, d, segments));
    }
    case 'tri-bar': {
      const { w, h, centers } = triBarCells(box);
      return centers.map((cu) => rect(cu, 0, w, h, w * 0.2, corner));
    }
    case 'slim-strip': {
      const h = slimHeight(box);
      return [rect(0, 0, box.w * 0.98, h, h / 2, corner)];
    }
    case 'full-bar': {
      const half = FULL_BAR_INNER_HEIGHT / 2;
      const outer = Math.min(box.h * 0.96, FULL_BAR_OUTER_HEIGHT) / 2;
      const w = box.w * 0.98;
      // Wedge: thin where it meets the bar (inner end), tall at the corner. Counter-clockwise for the +u side.
      const points: OutlinePoint[] = [
        [-w / 2, -half],
        [w / 2, -outer],
        [w / 2, outer],
        [-w / 2, half],
      ];
      return [outerSign > 0 ? points : points.map(([u, v]): OutlinePoint => [-u, v]).reverse()];
    }
    default:
      return null;
  }
}

function slimHeight(box: Box): number {
  return Math.min(Math.max(0.03, box.h * 0.2), 0.045);
}

function lCells(box: Box): { leg: { cu: number; cv: number; w: number; h: number }; foot: { cu: number; cv: number; w: number; h: number } } {
  const total = box.w * 0.98;
  const gap = 0.022;
  const legW = Math.max(0.02, total * 0.36);
  const legH = box.h * 0.96;
  const footW = Math.max(0.02, total - legW - gap);
  const footH = legH * 0.3;
  const outerEdge = (box.side * total) / 2;
  const legCu = outerEdge - box.side * (legW / 2);
  const footCu = outerEdge - box.side * (legW + gap + footW / 2);
  return { leg: { cu: legCu, cv: 0, w: legW, h: legH }, foot: { cu: footCu, cv: -legH / 2 + footH / 2, w: footW, h: footH } };
}

function roundCells(box: Box, count: 2 | 3): { d: number; centers: number[] } {
  // Centers are 1.08 diameters apart: the opening of each (7 mm margin) leaves skin between neighbors.
  const pitch = 1.08;
  const d = Math.min(box.h * 0.92, (box.w * 0.98) / (1 + pitch * (count - 1)));
  // Outermost first.
  return { d, centers: Array.from({ length: count }, (_, k) => box.side * ((count - 1) / 2 - k) * pitch * d) };
}

function triBarCells(box: Box): { w: number; h: number; centers: number[] } {
  const gapRatio = 0.42;
  const w = (box.w * 0.98) / (3 + 2 * gapRatio);
  const h = Math.min(box.h * 0.94, 0.17);
  return { w, h, centers: [1, 0, -1].map((k) => box.side * k * w * (1 + gapRatio)) };
}

/** Emitters of a style: every function (tail, brake, reverse, turn) sits where the real lamp keeps it. Null for the older styles. */
export function tailEmitters(shape: string, outlines: readonly OutlinePoint[][], indicator: LightChannelId, outerSign: number, segments: number, maxWidth: number, maxHeight: number): EmitterPiece[] | null {
  const corner = Math.max(1, Math.round(segments / 8));
  const box: Box = { w: maxWidth, h: maxHeight, side: outerSign, segments, corner };
  const s = outerSign;
  const pieces: EmitterPiece[] = [];
  const add = (channel: LightChannelId, outline: OutlinePoint[], proud = false): void => {
    pieces.push({ channel, outline, flat: true, ...(proud ? { proud } : {}) });
  };
  switch (shape) {
    case 'tricolor-block': {
      const frame = outlines[0] ?? [];
      const [cu, cv] = centerOf(frame);
      const us = frame.map(([u]) => u);
      const vs = frame.map(([, v]) => v);
      const w = Math.max(...us) - Math.min(...us);
      const h = Math.max(...vs) - Math.min(...vs);
      // Amber ≤ red: the red band is wider than amber and white together (the late Cold War pattern).
      const inner = w * 0.9;
      const band = h * 0.74;
      const start = cu + s * (inner / 2);
      const at = (from: number, size: number): number => start - s * (from + size / 2) * inner;
      const amber = 0.22;
      const red = 0.52;
      const white = 0.18;
      const gap = 0.04;
      add(indicator, rect(at(0, amber), cv, amber * inner, band, 0.004, 1));
      add('tail', rect(at(amber + gap, red), cv, red * inner, band, 0.004, 1));
      add('brake', rect(at(amber + gap, red), cv, red * inner * 0.62, band * 0.62, 0.004, 1), true);
      add('reverse', rect(at(amber + gap + red + gap, white), cv, white * inner, band, 0.004, 1));
      return pieces;
    }
    case 'pillar': {
      const frame = outlines[0] ?? [];
      const [cu, cv] = centerOf(frame);
      const us = frame.map(([u]) => u);
      const vs = frame.map(([, v]) => v);
      const w = (Math.max(...us) - Math.min(...us)) * 0.74;
      const h = (Math.max(...vs) - Math.min(...vs)) * 0.92;
      const redH = h * 0.58;
      const amberH = h * 0.2;
      const whiteH = h * 0.14;
      const gap = h * 0.04;
      const top = cv + h / 2;
      add('tail', rect(cu, top - redH / 2, w, redH, 0.004, 1));
      add('brake', rect(cu, top - redH / 2, w * 0.62, redH * 0.62, 0.004, 1), true);
      add(indicator, rect(cu, top - redH - gap - amberH / 2, w, amberH, 0.004, 1));
      add('reverse', rect(cu, top - redH - gap - amberH - gap - whiteH / 2, w, whiteH, 0.004, 1));
      return pieces;
    }
    case 'l-cell': {
      const { leg, foot } = lCells(box);
      const stripe = 0.013;
      // Tail signature: the L itself, a thin LED along the leg and along the foot.
      add('tail', rect(leg.cu, leg.cv, stripe, leg.h * 0.86, 0.003, 1));
      add('tail', rect(foot.cu, foot.cv, foot.w * 0.86, stripe, 0.003, 1));
      const upper = (leg.h - foot.h) * 0.62;
      add('brake', rect(leg.cu, leg.cv + leg.h / 2 - upper / 2 - leg.h * 0.05, leg.w * 0.62, upper, 0.004, 1), true);
      add(indicator, rect(leg.cu, leg.cv - leg.h * 0.34, leg.w * 0.62, leg.h * 0.2, 0.004, 1));
      add('reverse', rect(foot.cu - s * foot.w * 0.22, foot.cv, foot.w * 0.36, foot.h * 0.6, 0.004, 1), true);
      return pieces;
    }
    case 'dual-round':
    case 'triple-round': {
      const count = shape === 'dual-round' ? 2 : 3;
      const { d, centers } = roundCells(box, count);
      centers.forEach((cu, index) => {
        add('tail', disc(cu, 0, d * 0.84, segments));
        if (index < count - 1) {
          add('brake', disc(cu, 0, d * 0.5, segments), true);
        } else {
          // The innermost lamp holds the secondary functions: turn above, reverse below.
          add(indicator, halfDisc(cu, d * 0.018, d * 0.54, true, segments), true);
          add('reverse', halfDisc(cu, -d * 0.018, d * 0.54, false, segments), true);
        }
      });
      return pieces;
    }
    case 'tri-bar': {
      const { w, h, centers } = triBarCells(box);
      const upperH = h * 0.62;
      const upperV = h / 2 - h * 0.08 - upperH / 2;
      const lowerH = h * 0.2;
      const lowerV = -h / 2 + h * 0.08 + lowerH / 2;
      centers.forEach((cu, index) => {
        add('tail', rect(cu, upperV, w * 0.7, upperH, 0.003, 1));
        add('brake', rect(cu, upperV, w * 0.5, upperH * 0.6, 0.003, 1), true);
        const lower = index === 0 ? indicator : index === centers.length - 1 ? 'reverse' : 'tail';
        add(lower, rect(cu, lowerV, w * 0.7, lowerH, 0.003, 1));
      });
      return pieces;
    }
    case 'slim-strip': {
      const h = slimHeight(box);
      const w = box.w * 0.98 * 0.9;
      const from = s * (w / 2);
      const at = (start: number, size: number): number => from - s * (start + size / 2) * w;
      const turn = 0.17;
      const main = 0.63;
      const back = 0.14;
      const gap = 0.03;
      add(indicator, rect(at(0, turn), 0, turn * w, h * 0.7, 0.004, 1));
      add('tail', rect(at(turn + gap, main), 0, main * w, h * 0.34, 0.003, 1));
      add('brake', rect(at(turn + gap, main), 0, main * w, h * 0.7, 0.004, 1), true);
      add('reverse', rect(at(turn + gap + main + gap, back), 0, back * w, h * 0.7, 0.004, 1));
      return pieces;
    }
    case 'full-bar': {
      const w = box.w * 0.98;
      const outerHeight = Math.min(box.h * 0.96, FULL_BAR_OUTER_HEIGHT);
      // Wedge height at a fraction f of the way from the inner end (0) to the outer end (1).
      const heightAt = (f: number): number => FULL_BAR_INNER_HEIGHT + (outerHeight - FULL_BAR_INNER_HEIGHT) * f;
      const uAt = (f: number): number => s * (-w / 2 + w * f);
      const cell = (from: number, to: number, bottom: number, height: number): OutlinePoint[] =>
        rect(uAt((from + to) / 2), bottom + height / 2, w * (to - from), height, 0.003, 1);
      // Tail: the bar's own thin line, running on into the corner.
      add('tail', rect(uAt(0.37), 0, w * 0.74, 0.009, 0.003, 1));
      // Brake: the outer block, taller than the line; turn and reverse in a row under it, inside the wedge.
      const brakeHeight = Math.max(0.012, heightAt(0.58) * 0.5);
      add('brake', cell(0.58, 0.92, -0.003, brakeHeight), true);
      const lowerHeight = Math.max(0.008, heightAt(0.46) * 0.22);
      const lowerBottom = -heightAt(0.46) / 2 + 0.004;
      add(indicator, cell(0.7, 0.92, lowerBottom, lowerHeight));
      add('reverse', cell(0.44, 0.66, lowerBottom, lowerHeight));
      return pieces;
    }
    default:
      return null;
  }
}
