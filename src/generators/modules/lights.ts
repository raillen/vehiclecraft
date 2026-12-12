// Geometry of capability module `lights` v8 (docs/vehicles/modules/lights.md, ADR-09).
// Multi-layered 3D lamp housings: bezel ring, deep dark mask, parabolic reflector bowls, domed emitters with projector
// collars, functional light emitters split by channel, and a clear optical lens that bulges (lights-optics.ts).
// Each function is one part with its node origin at its own center, so scaling it to 0 switches it off.
import { meshCenter, mergeMeshes, relativeToOrigin } from '../../core/geometry/mesh-math';
import type { LightChannel, LightChannelId, MeshData, NamedPivot, ParameterRecord, VectorTuple } from '../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../model/assets/parameter-schema';
import { LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, type LampRole, type LampSocket } from '../../model/modules/lights';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, resolveSegments, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import {
  buildExtrudedOutlineMesh,
  counterClockwise,
  createSurfaceFrame,
  densifyOutline,
  ellipseOutline,
  offsetOutline,
  roundedRectOutline,
  scaleOutline,
  toWorld,
  type OutlinePoint,
  type SurfaceFrame,
} from '../shared/panel';
import { buildConformalHousing, buildConformalPatch, type HeightField } from '../shared/surface-probe';
import { buildLightBar, lightBarOpening, planLightBar, type LightBarPlan } from './lights-bar';
import { buildBand, buildCap, bulgeLens, shrinkAround } from './lights-optics';
import { buildPopupPod, popupPocketOutline, retractFrame } from './lights-popup';
import { isCellTailShape, scaleAround, tailEmitters, tailInterior, tailOutlines, type EmitterPiece } from './lights-tail';

type Rect = { readonly cu: number; readonly cv: number; readonly w: number; readonly h: number };

const CHANNELS: Readonly<Record<LightChannelId, { label: string; color: string; defaultOn: boolean; blinks: boolean }>> = {
  'low-beam': { label: 'Farol baixo', color: '#fff6e4', defaultOn: true, blinks: false },
  'high-beam': { label: 'Farol alto', color: '#f2f7ff', defaultOn: false, blinks: false },
  drl: { label: 'Luz diurna', color: '#f4f9ff', defaultOn: true, blinks: false },
  'indicator-left': { label: 'Seta esquerda', color: '#ffa214', defaultOn: false, blinks: true },
  'indicator-right': { label: 'Seta direita', color: '#ffa214', defaultOn: false, blinks: true },
  tail: { label: 'Lanterna', color: '#ff2214', defaultOn: true, blinks: false },
  brake: { label: 'Freio', color: '#ff1408', defaultOn: false, blinks: false },
  reverse: { label: 'Ré', color: '#f6f8ff', defaultOn: false, blinks: false },
  fog: { label: 'Neblina', color: '#ffe4a6', defaultOn: false, blinks: false },
};

const LENS_COLOR: Readonly<Record<LampRole, string>> = { headlamp: '#ffffff', taillamp: '#a40e0e', fog: '#fff4da', 'light-bar': '#ffffff', 'tail-bar': '#a40e0e' };

function rectOutline(rect: Rect, radius: number, corner: number): OutlinePoint[] {
  return offsetOutline(roundedRectOutline(rect.w, rect.h, radius, corner), rect.cu, rect.cv);
}

/** Outline of the lamp housing for a shape, centered on the socket (u = right, v = up). */
function lampOutlines(shape: string, socket: LampSocket, segments: number, outerSign: number): OutlinePoint[][] {
  const maxW = socket.maxWidth;
  const maxH = socket.maxHeight;
  const corner = Math.max(1, Math.round(segments / 8));
  switch (shape) {
    case 'round': {
      const d = Math.min(maxW, maxH) * 0.92;
      return [ellipseOutline(d, d, segments)];
    }
    case 'twin-round': {
      const d = Math.min(maxH * 0.9, maxW / 2.25);
      const circle = ellipseOutline(d, d, segments);
      return [offsetOutline(circle, -d * 0.58, 0), offsetOutline(circle, d * 0.58, 0)];
    }
    case 'rectangular':
    case 'wraparound': {
      const w = maxW * (shape === 'wraparound' ? 1.0 : 0.92);
      const h = shape === 'wraparound' ? maxH * 0.9 : Math.min(maxH, w * 0.48);
      return [roundedRectOutline(w, h, h * 0.22, corner)];
    }
    case 'swept': {
      // Sculpted modern automotive swept-back angular headlamp silhouette (wider & taller at outer fender corner).
      const w = maxW * 0.98;
      const h = Math.min(maxH * 0.88, w * 0.42);
      const innerH = h * 0.64;
      const outerH = h;
      const xIn = -outerSign * (w / 2);
      const xOut = outerSign * (w / 2);
      const raw: OutlinePoint[] = [
        [xIn, -innerH * 0.45],
        [xOut, -outerH * 0.32],
        [xOut * 0.94, outerH * 0.52],
        [xOut * 0.35, outerH * 0.48],
        [xIn * 0.92, innerH * 0.42],
      ];
      return [outerSign > 0 ? raw : raw.reverse()];
    }
    case 'slim-led':
    case 'horizontal-bar': {
      const w = maxW * 0.98;
      // Slim LED units stay under 75 mm (dossier B.2); horizontal bars may be taller.
      const h = shape === 'slim-led' ? Math.min(maxH * 0.46, 0.074) : Math.min(maxH * 0.54, 0.125);
      return [roundedRectOutline(w, h, h * 0.38, corner)];
    }
    case 'vertical-strip': {
      const w = Math.min(maxW * 0.46, 0.14);
      return [roundedRectOutline(w, maxH * 0.95, w * 0.25, corner)];
    }
    case 'popup': {
      // The beams live in the retractable pod (lights-popup.ts); the fascia keeps a slim turn/position slot.
      const w = maxW * 0.88;
      const h = Math.min(0.042, maxH * 0.36);
      return [roundedRectOutline(w, h, h * 0.4, corner)];
    }
    default: {
      const cells = socket.role === 'taillamp' ? tailOutlines(shape, maxW, maxH, segments, outerSign) : null;
      if (cells) return cells;
      throw new Error(`Unknown lamp shape "${shape}".`);
    }
  }
}

/**
 * Lamp outlines honoring the headlamp fit parameters. The family's socket is the limit ("the fascia validates"): width and
 * height can only shrink inside it. A smaller lamp stays anchored like a real one — to the fender corner (outer edge)
 * and to the hood shut line (top edge) — so the body never shows a strip around it; an explicit center height slides
 * it down instead, only as far as the free space allows.
 */
function fittedOutlines(context: BuildContext, shape: string, socket: LampSocket, segments: number, outerSign: number): OutlinePoint[][] {
  if (socket.role !== 'headlamp' || shape === 'popup') return lampOutlines(shape, socket, segments, outerSign);
  const widthFrac = readNumber(context.parameters, 'lights.headlampWidthFrac');
  const heightMm = readNumber(context.parameters, 'lights.headlampHeightMm');
  const centerMm = readNumber(context.parameters, 'lights.headlampCenterHeightMm');
  const fitted: LampSocket = { ...socket, maxWidth: socket.maxWidth * widthFrac, maxHeight: heightMm > 0 ? Math.min(socket.maxHeight, heightMm / 1000) : socket.maxHeight };
  const outlines = lampOutlines(shape, fitted, segments, outerSign);
  if (widthFrac === 1 && heightMm <= 0 && centerMm <= 0) return outlines;
  const extent = (set: readonly OutlinePoint[][], axis: 0 | 1, sign: number): number => Math.max(...set.flat().map((point) => point[axis] * sign));
  const full = lampOutlines(shape, socket, segments, outerSign);
  // Outer edge on the fender corner, top edge on the hood line.
  const shiftU = outerSign * (extent(full, 0, outerSign) - extent(outlines, 0, outerSign));
  let shiftV = extent(full, 1, 1) - extent(outlines, 1, 1);
  if (centerMm > 0) {
    const vMin = -extent(outlines, 1, -1);
    const vMax = extent(outlines, 1, 1);
    // Free travel inside the socket's height; the outline is centered on v = 0 before the shift.
    const slack = Math.max(0, (socket.maxHeight - (vMax - vMin)) / 2);
    shiftV = Math.max(-slack, Math.min(slack, centerMm / 1000 - socket.position[1]));
  }
  return outlines.map((outline) => offsetOutline(outline, shiftU, shiftV));
}

function boundsOf(outline: readonly OutlinePoint[]): Rect {
  const us = outline.map(([u]) => u);
  const vs = outline.map(([, v]) => v);
  const minU = Math.min(...us);
  const maxU = Math.max(...us);
  const minV = Math.min(...vs);
  const maxV = Math.max(...vs);
  return { cu: (minU + maxU) / 2, cv: (minV + maxV) / 2, w: maxU - minU, h: maxV - minV };
}

/** +u is the vehicle's outer edge for left front sockets; mirrored for right and for rear-facing sockets. */
function outerSignOf(socket: LampSocket): number {
  if (socket.side === 'center') return 1;
  const facesForward = socket.normal[2] >= 0;
  return (socket.side === 'left') === facesForward ? 1 : -1;
}

/** Builds cylindrical projector shrouds + reflector dividers inside headlamp housing for authentic 3D optics. */
function buildHeadlampShrouds(
  outlines: readonly OutlinePoint[][],
  frame: SurfaceFrame,
  outerSign: number,
  segments: number,
  faceOffset = 0,
): MeshData[] {
  const meshes: MeshData[] = [];
  const twin = outlines.length === 2;
  const ringSteps = Math.max(8, Math.round(segments * 0.6));
  for (const outline of outlines) {
    const box = boundsOf(outline);
    const projector = Math.min(box.h * 0.64, box.w * (twin ? 0.66 : 0.32));
    const lowU = twin ? box.cu : box.cu + outerSign * box.w * 0.18;
    const highU = twin ? box.cu : box.cu - outerSign * box.w * 0.12;
    const centers = twin ? [lowU] : [lowU, highU];
    for (let idx = 0; idx < centers.length; idx += 1) {
      const cu = centers[idx] ?? box.cu;
      const d = idx === 0 ? projector * 1.18 : projector * 0.96;
      const shroud = offsetOutline(ellipseOutline(d, d, ringSteps), cu, box.cv);
      meshes.push(buildExtrudedOutlineMesh({ outline: shroud, frame, depth: 0.011, backOffset: faceOffset + 0.012 }));
    }
  }
  return meshes;
}

/** Splits a headlamp into low beam, high beam, DRL signature and indicator areas inside its outline bounds. */
function headlampEmitters(outlines: readonly OutlinePoint[][], drl: string, sideIndicator: LightChannelId, outerSign: number, segments: number): EmitterPiece[] {
  const pieces: EmitterPiece[] = [];
  const twin = outlines.length === 2;
  outlines.forEach((outline, index) => {
    const box = boundsOf(outline);
    const projector = Math.min(box.h * 0.56, box.w * (twin ? 0.58 : 0.27));
    const lowU = twin ? box.cu : box.cu + outerSign * box.w * 0.18;
    const highU = twin ? box.cu : box.cu - outerSign * box.w * 0.12;
    const channel: LightChannelId = twin ? (index === (outerSign > 0 ? 1 : 0) ? 'low-beam' : 'high-beam') : 'low-beam';
    pieces.push({ channel, outline: offsetOutline(ellipseOutline(projector, projector, segments), lowU, box.cv), proud: true });
    if (!twin) pieces.push({ channel: 'high-beam', outline: offsetOutline(ellipseOutline(projector * 0.8, projector * 0.8, segments), highU, box.cv), proud: true });
    if (drl === 'strip' && index === 0) {
      // Sleek modern L-shaped upper/lower DRL light guide signature
      const barH = Math.max(0.009, box.h * 0.11);
      pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu, cv: box.cv - box.h * 0.34, w: box.w * 0.84, h: barH }, 0.004, 1), proud: true });
      pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu + outerSign * box.w * 0.38, cv: box.cv - box.h * 0.04, w: barH * 1.15, h: box.h * 0.54 }, 0.004, 1), proud: true });
    }
    if (drl === 'eyebrow' && index === 0) {
      // Thin LED brow above the projector, tilted outward like a raised eyebrow.
      const brow = box.h * 0.1;
      const tilt = outerSign * box.h * 0.1;
      pieces.push({
        channel: 'drl',
        outline: [
          [box.cu - box.w * 0.4, box.cv + box.h * 0.3 - tilt],
          [box.cu + box.w * 0.4, box.cv + box.h * 0.3 + tilt],
          [box.cu + box.w * 0.4, box.cv + box.h * 0.3 + tilt + brow],
          [box.cu - box.w * 0.4, box.cv + box.h * 0.3 - tilt + brow],
        ],
        proud: true,
      });
    }
    if (drl === 'four-point' && index === 0) {
      const dot = Math.max(0.008, Math.min(box.w, box.h) * 0.1);
      for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu + su * box.w * 0.37, cv: box.cv + sv * box.h * 0.3, w: dot, h: dot }, dot * 0.3, 1), proud: true });
      }
    }
    if (drl === 'light-bar' && index === 0) {
      pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu, cv: box.cv + box.h * 0.3, w: box.w * 0.94, h: Math.max(0.008, box.h * 0.1) }, 0.003, 1), proud: true });
    }
    if (drl === 'ring') {
      const ringR = projector * 0.7;
      const steps = Math.max(10, segments);
      for (let k = 0; k < steps; k += 1) {
        const a0 = (k / steps) * Math.PI * 2;
        const a1 = ((k + 1) / steps) * Math.PI * 2;
        const inner = ringR * 0.8;
        pieces.push({
          channel: 'drl',
          outline: [
            [lowU + Math.cos(a0) * inner, box.cv + Math.sin(a0) * inner],
            [lowU + Math.cos(a0) * ringR, box.cv + Math.sin(a0) * ringR],
            [lowU + Math.cos(a1) * ringR, box.cv + Math.sin(a1) * ringR],
            [lowU + Math.cos(a1) * inner, box.cv + Math.sin(a1) * inner],
          ],
          proud: true,
        });
      }
    }
  });
  const box = boundsOf(outlines[outlines.length - 1] ?? []);
  const indicatorU = box.cu - outerSign * box.w * 0.38;
  pieces.push({ channel: sideIndicator, outline: rectOutline({ cu: indicatorU, cv: box.cv - box.h * 0.16, w: box.w * 0.15, h: box.h * 0.34 }, 0.004, 1) });
  return pieces;
}

/** Bowl and dome sampling per LOD (rings from the rim to the center). */
/** Height of a headlamp lens bulge over its edge, and how far the whole lens drops first so it crowns at the old surface (meters). */
const LENS_BULGE = 0.004;
const LENS_SINK = 0.003;
const BOWL_RINGS: Readonly<Record<0 | 1 | 2, number>> = { 0: 4, 1: 2, 2: 1 };
const DOME_RINGS: Readonly<Record<0 | 1 | 2, number>> = { 0: 3, 1: 1, 2: 1 };

/**
 * Optics of a flush headlamp, as heights from `f` (the lens back sits at f + 0.029): every low/high beam gets a parabolic
 * reflector bowl (rim at f + 0.012) with a domed emitter sitting in it; round-lens styles use a deep bowl, projector styles
 * a shallow one plus a collar ring (LOD 0). The turn signal gets its own small cup and dome. Returns the dome for a piece
 * (null for pieces that stay flat, like DRLs) and hands the reflector meshes it needs to `addReflector`.
 */
function headlampOptics(frame: SurfaceFrame, f: number, shape: string, lod: 0 | 1 | 2, ringSteps: number, indicator: LightChannelId, addReflector: (mesh: MeshData) => void): (piece: EmitterPiece) => MeshData | null {
  const projector = shape !== 'round' && shape !== 'twin-round';
  const depth = projector ? 0.02 : 0.03;
  const reach = projector ? 1.22 : 1.3;
  const rimW = f + 0.012;
  const rings = BOWL_RINGS[lod];
  const wAt = (s: number): number => rimW - depth * (1 - s * s);
  /** Height of the (piecewise linear at low LOD) bowl at a fraction `t` of its rim radius. */
  const bowlHeight = (t: number): number => {
    for (let k = 0; k < rings; k += 1) {
      const a = 1 - k / rings;
      const b = 1 - (k + 1) / rings;
      if (t >= b) return wAt(a) + (wAt(b) - wAt(a)) * ((a - t) / (a - b));
    }
    return rimW - depth;
  };
  return (piece) => {
    const box = boundsOf(piece.outline);
    if (piece.channel === 'low-beam' || piece.channel === 'high-beam') {
      const radius = box.w / 2;
      const rim = radius * reach;
      addReflector(buildCap(offsetOutline(ellipseOutline(rim * 2, rim * 2, ringSteps), box.cu, box.cv), frame, rimW, -depth, rings));
      const base = bowlHeight(1 / reach);
      if (projector && lod === 0) {
        addReflector(buildBand(shrinkAround(piece.outline, 1.15), piece.outline, frame, base + 0.007, bowlHeight(1.15 / reach) - 0.002));
      }
      return buildCap(piece.outline, frame, base + 0.001, 0.01, DOME_RINGS[lod]);
    }
    if (piece.channel !== indicator) return null;
    addReflector(buildCap(shrinkAround(piece.outline, 1.22), frame, f + 0.01, -0.011, lod === 0 ? 3 : 1));
    return buildCap(piece.outline, frame, f + 0.008, 0.006, lod === 0 ? 2 : 1);
  };
}

/** Pop-up cars keep only the turn signal (outer) and a position lamp (inner, when a DRL is chosen) on the fascia. */
function popupSlotEmitters(outline: readonly OutlinePoint[], drl: string, sideIndicator: LightChannelId, outerSign: number): EmitterPiece[] {
  const box = boundsOf(outline);
  const h = box.h * 0.62;
  const pieces: EmitterPiece[] = [{ channel: sideIndicator, outline: rectOutline({ cu: box.cu + outerSign * box.w * 0.27, cv: box.cv, w: box.w * 0.4, h }, h * 0.3, 1) }];
  if (drl !== 'none') pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu - outerSign * box.w * 0.2, cv: box.cv, w: box.w * 0.5, h }, h * 0.3, 1) });
  return pieces;
}

/** Multi-element modern taillamp: crisp perimeter tail signature + bright upper brake bar + clear reverse + amber turn. */
function taillampEmitters(outlines: readonly OutlinePoint[][], sideIndicator: LightChannelId, outerSign: number): EmitterPiece[] {
  const pieces: EmitterPiece[] = [];
  const box = boundsOf(outlines.flat());
  const vertical = box.h > box.w * 1.4;
  if (vertical) {
    for (const outline of outlines) pieces.push({ channel: 'tail', outline: scaleOutline(outline, 0.82) });
  } else {
    // Crisp C-signature twin horizontal LED bars for modern taillamp depth
    const barH = Math.max(0.011, box.h * 0.16);
    pieces.push({ channel: 'tail', outline: rectOutline({ cu: box.cu, cv: box.cv + box.h * 0.31, w: box.w * 0.86, h: barH }, 0.004, 1) });
    pieces.push({ channel: 'tail', outline: rectOutline({ cu: box.cu, cv: box.cv - box.h * 0.31, w: box.w * 0.86, h: barH }, 0.004, 1) });
    pieces.push({ channel: 'tail', outline: rectOutline({ cu: box.cu + outerSign * box.w * 0.39, cv: box.cv, w: barH * 1.1, h: box.h * 0.68 }, 0.004, 1) });
  }
  pieces.push({ channel: 'brake', outline: rectOutline({ cu: box.cu, cv: box.cv + box.h * (vertical ? 0.22 : 0.06), w: box.w * 0.58, h: box.h * (vertical ? 0.28 : 0.26) }, 0.006, 1) });
  const lowV = box.cv - box.h * (vertical ? 0.3 : 0.18);
  const small = { w: box.w * (vertical ? 0.52 : 0.2), h: box.h * (vertical ? 0.15 : 0.22) };
  pieces.push({ channel: 'reverse', outline: rectOutline({ cu: box.cu - outerSign * box.w * (vertical ? 0 : 0.24), cv: vertical ? lowV - box.h * 0.08 : lowV, ...small }, 0.004, 1) });
  pieces.push({ channel: sideIndicator, outline: rectOutline({ cu: box.cu + outerSign * box.w * (vertical ? 0 : 0.22), cv: vertical ? lowV + box.h * 0.1 : lowV, ...small }, 0.004, 1) });
  return pieces;
}

function socketFrame(socket: LampSocket): SurfaceFrame {
  return createSurfaceFrame(socket.position, socket.normal, socket.up);
}

/** Depth of the lamp stack in front of its housing (bezel → lens front), meters. */
const LAMP_STACK_DEPTH = 0.034;
/** How deep a flush lamp's housing reaches into the body behind the lens, meters. */
const FLUSH_HOUSING_DEPTH = 0.07;
/** The body opening is this much larger than the lamp outline; the housing (outline + 11 mm) closes the rest. */
const OPENING_MARGIN = 0.007;

/** Conformal lens sampling per LOD: edge step (m) and ring scales from the outline to the center. */
const CONFORMAL_STEP: Readonly<Record<0 | 1 | 2, number>> = { 0: 0.025, 1: 0.1, 2: 0.12 };
/** The bar is long and thin, so its columns are spaced wider at LOD 0 (5 cm bends within 1 mm on the nose curves). */
const BAR_STEP: Readonly<Record<0 | 1 | 2, number>> = { 0: 0.05, 1: 0.1, 2: 0.12 };
const CONFORMAL_RINGS: Readonly<Record<0 | 1 | 2, readonly number[]>> = { 0: [1, 0.72, 0.44], 1: [1], 2: [1] };
/** A lamp cell whose shorter side is under this (meters) gets a single ring at every LOD. */
const SMALL_CELL = 0.075;
/** Laplacian relaxation passes over the lens heights. */
const LENS_RELAX_PASSES = 6;

/** Scales an outline by a factor and grows it by a margin; multi-cell lamps use their own center, the rest the socket origin. */
type Resizer = (outline: readonly OutlinePoint[], factor: number, margin?: number) => OutlinePoint[];

/** Outlines of the older shapes scale about the socket origin (frozen by the golden); the cell styles about their own center. */
const resizerFor = (role: LampRole, shape: string): Resizer => (role === 'taillamp' && isCellTailShape(shape) ? scaleAround : scaleOutline);

interface ConformalLamp {
  readonly lens: MeshData;
  readonly housing: MeshData;
  /** Shallowest surface height under the lens (flat optics must stay behind it). */
  readonly minW: number;
}

/**
 * Lens and housing that follow the body: the lens is a patch laid 2 mm under the mounting surface (rings from the
 * outline to its center) and the housing walls run from the opening edge, on the surface, straight back into the
 * body and close with a back plate. Whatever the curvature, the opening is filled up to its edge.
 */
function buildConformalLamp(
  outline: readonly OutlinePoint[],
  frame: SurfaceFrame,
  surface: HeightField,
  step: number,
  scales: readonly number[],
  grow: Resizer = scaleOutline,
): ConformalLamp {
  const { mesh: lens, minW, heightAt } = buildConformalPatch(outline, frame, surface, { step, scales, sink: 0.002, relaxPasses: LENS_RELAX_PASSES });
  // Housing: walls just outside the opening (hidden under the cut skin edge) down to a back plate behind the optics.
  const wallRing = counterClockwise(densifyOutline(grow(outline, 1, OPENING_MARGIN + 0.002), step));
  const housing = buildConformalHousing(wallRing, frame, heightAt, minW - LAMP_STACK_DEPTH - FLUSH_HOUSING_DEPTH * 0.4);
  return { lens, housing, minW };
}

function shapeOf(parameters: ParameterRecord, role: LampRole): string {
  return role === 'headlamp' ? readString(parameters, 'lights.headlampShape') : role === 'taillamp' ? readString(parameters, 'lights.taillampShape') : 'round';
}

export interface LampOpening {
  /** u = right, v = up (or forward, for a pop-up pocket), w = outward normal. */
  readonly frame: SurfaceFrame;
  readonly outlines: OutlinePoint[][];
  /** Depth band along w the cut may reach (keeps the far side of the body intact). */
  readonly wMin: number;
  readonly wMax: number;
}

/** Round end caps and corners of the bar: at least two segments (one would be a flat triangle). */
function barCornerSegments(context: BuildContext): number {
  return Math.max(2, Math.round(resolveSegments(context, 24, 8) / 8));
}

/**
 * The bar the `light-bar` socket gets, or null when it is off, cannot exist with these lamps (pop-up headlamps hide in
 * a pocket on the same fascia) or has no room. It spans from one headlamp to the other, so the lamps decide its length.
 */
function lightBarPlanFor(context: BuildContext, socket: LampSocket, sockets: readonly LampSocket[]): LightBarPlan | null {
  const shape = shapeOf(context.parameters, 'headlamp');
  if (socket.role !== 'light-bar' || !socket.flush || shape === 'popup' || !readBoolean(context.parameters, 'lights.lightBarFront')) return null;
  const segments = resolveSegments(context, 24, 8);
  const innerEdges = sockets
    .filter((lamp) => lamp.role === 'headlamp')
    .map((lamp) => {
      const frame = socketFrame(lamp);
      return Math.min(...fittedOutlines(context, shape, lamp, segments, outerSignOf(lamp)).flat().map(([u, v]) => Math.abs(toWorld(frame, u, v, 0)[0])));
    });
  return planLightBar(socket, innerEdges);
}

/**
 * The strip across the lid that joins the two taillamps, or null when the style is not the full-width bar, the socket is
 * not flush or names no panel (without the lid's group the strip would stay behind when the lid opens). The opening needs
 * only the plan; building the strip also needs the lid's hinge (`attachOrigin`).
 */
function tailBarPlanFor(context: BuildContext, socket: LampSocket): LightBarPlan | null {
  if (socket.role !== 'tail-bar' || !socket.flush || !socket.attachGroup || shapeOf(context.parameters, 'taillamp') !== 'full-bar') return null;
  return planLightBar(socket, []);
}

/**
 * Openings the family must cut in its body for a socket: one per lamp outline (twin-round gives two) on a flush
 * socket, plus the top-surface pocket a pop-up headlamp stows in. Empty when the socket is not flush or the lamp is off.
 * `sockets` are all the lamp sockets of the vehicle: the light bar is as long as the gap between its headlamps.
 */
export function lampOpenings(context: BuildContext, socket: LampSocket, sockets: readonly LampSocket[] = [socket]): LampOpening[] {
  if (socket.role === 'light-bar') {
    const plan = lightBarPlanFor(context, socket, sockets);
    return plan ? [{ frame: socketFrame(socket), outlines: [lightBarOpening(plan, 1)], wMin: -0.12, wMax: 0.12 }] : [];
  }
  if (socket.role === 'tail-bar') {
    const plan = tailBarPlanFor(context, socket);
    return plan ? [{ frame: socketFrame(socket), outlines: [lightBarOpening(plan, 1)], wMin: -0.12, wMax: 0.12 }] : [];
  }
  const shape = shapeOf(context.parameters, socket.role);
  if (!socket.flush || (socket.role === 'fog' && !readBoolean(context.parameters, 'lights.fogLamps'))) return [];
  const outlines = fittedOutlines(context, shape, socket, resolveSegments(context, 24, 8), outerSignOf(socket));
  const resize = resizerFor(socket.role, shape);
  const front: LampOpening = { frame: socketFrame(socket), outlines: outlines.map((outline) => resize(outline, 1, OPENING_MARGIN)), wMin: -0.12, wMax: 0.12 };
  if (socket.role !== 'headlamp' || shape !== 'popup' || !socket.retract) return [front];
  // The pocket reaches below the hood's inner seals but not the bay floor.
  return [front, { frame: retractFrame(socket.retract), outlines: [popupPocketOutline(socket.retract)], wMin: -0.14, wMax: 0.05 }];
}

export function buildLights(context: BuildContext, sockets: readonly LampSocket[]): ModuleBuildOutput {
  const segments = resolveSegments(context, 24, 8);
  const fogEnabled = readBoolean(context.parameters, 'lights.fogLamps');
  const intensity = readNumber(context.parameters, 'lights.emissiveIntensity');
  const bezelFinish = readString(context.parameters, 'lights.bezelFinish');
  const drl = readString(context.parameters, 'lights.drlStyle');
  const seed = (component: string): number => deriveComponentSeed(context, LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, component);
  const shapeFor: Readonly<Record<LampRole, string>> = {
    headlamp: shapeOf(context.parameters, 'headlamp'),
    taillamp: shapeOf(context.parameters, 'taillamp'),
    fog: shapeOf(context.parameters, 'fog'),
    'light-bar': 'bar',
    'tail-bar': 'bar',
  };

  const bezels = new Map<LampRole, MeshData[]>();
  const masks = new Map<LampRole, MeshData[]>();
  const reflectors = new Map<LampRole, MeshData[]>();
  const lenses = new Map<LampRole, MeshData[]>();
  const emitters = new Map<LightChannelId, MeshData[]>();
  const push = <K>(map: Map<K, MeshData[]>, key: K, mesh: MeshData): void => {
    map.set(key, [...(map.get(key) ?? []), mesh]);
  };
  // The rear bar rides the lid's pivot: its meshes are kept apart and built in the lid's node frame (attachGroup).
  const lid = { group: '', origin: [0, 0, 0] as VectorTuple, bezel: [] as MeshData[], lens: [] as MeshData[], tail: [] as MeshData[] };
  const occupied: string[] = [];
  const popup = { lid: [] as MeshData[], bezel: [] as MeshData[], reflector: [] as MeshData[], lens: [] as MeshData[], pocket: [] as MeshData[], hinges: [] as VectorTuple[], openDegrees: [] as number[] };

  for (const socket of sockets) {
    if (socket.role === 'fog' && !fogEnabled) continue;
    if (socket.role === 'light-bar') {
      const plan = lightBarPlanFor(context, socket, sockets);
      if (!plan || !socket.surface) continue;
      const bar = buildLightBar(plan, socketFrame(socket), socket.surface, BAR_STEP[context.lod], barCornerSegments(context));
      push(bezels, socket.role, bar.housing);
      push(lenses, socket.role, bar.lens);
      push(emitters, 'drl', bar.emitter);
      occupied.push(socket.id);
      continue;
    }
    if (socket.role === 'tail-bar') {
      const plan = tailBarPlanFor(context, socket);
      if (!plan || !socket.surface || !socket.attachGroup || !socket.attachOrigin) continue;
      const bar = buildLightBar(plan, socketFrame(socket), socket.surface, BAR_STEP[context.lod], barCornerSegments(context));
      lid.group = socket.attachGroup;
      lid.origin = socket.attachOrigin;
      lid.bezel.push(bar.housing);
      lid.lens.push(bar.lens);
      lid.tail.push(bar.emitter);
      occupied.push(socket.id);
      continue;
    }
    const frame = socketFrame(socket);
    const outerSign = outerSignOf(socket);
    const resize = resizerFor(socket.role, shapeFor[socket.role]);
    const outlines = fittedOutlines(context, shapeFor[socket.role], socket, segments, outerSign);
    const indicator: LightChannelId = socket.side === 'right' ? 'indicator-right' : 'indicator-left';
    const isPopup = socket.role === 'headlamp' && shapeFor.headlamp === 'popup';
    // Flush lamps sink the whole stack so the lens front lies on the socket plane, inside the body's opening.
    const isFlush = socket.flush === true;
    // Conformal flush lamps: lens + housing follow the mounting surface; the flat optics sit behind the lens.
    // A small cell (a round lamp, a bar of a tri-bar) is flat to the eye: one ring from the edge to the center is enough.
    const rings = (outline: readonly OutlinePoint[]): readonly number[] => {
      const box = boundsOf(outline);
      return socket.role === 'taillamp' && isCellTailShape(shapeFor.taillamp) && Math.min(box.w, box.h) < SMALL_CELL ? [1] : CONFORMAL_RINGS[context.lod];
    };
    const conformal = isFlush && socket.surface ? outlines.map((outline) => buildConformalLamp(outline, frame, socket.surface as (u: number, v: number) => number | null, CONFORMAL_STEP[context.lod], rings(outline), resize)) : null;
    const shallowest = conformal ? Math.min(...conformal.map((lamp) => lamp.minW)) : 0;
    // 0.023 m: front of the projector shrouds above faceOffset; keep them 6 mm behind the lens.
    const faceOffset = conformal ? shallowest - 0.006 - 0.023 : isFlush ? -LAMP_STACK_DEPTH : 0;
    // A flush headlamp is a real optic: dark deep cavity, parabolic bowls with domed emitters, a bezel ring and a bulged lens.
    const rich = socket.role === 'headlamp' && isFlush && !isPopup;
    const bulge = Math.min(...outlines.flatMap((outline) => [boundsOf(outline).w, boundsOf(outline).h])) * 0.5;
    (conformal ?? []).forEach((lamp, index) => {
      push(bezels, socket.role, lamp.housing);
      const outline = outlines[index];
      push(lenses, socket.role, rich && outline && context.lod === 0 ? bulgeLens(lamp.lens, frame, [outline], LENS_BULGE, bulge, LENS_SINK) : lamp.lens);
    });
    for (const outline of outlines) {
      // Stepped outer housing bezel + deep dark smoked inner optical mask + clear outer glass cover
      if (!conformal) push(
        bezels,
        socket.role,
        buildExtrudedOutlineMesh({
          outline: resize(outline, 1, 0.011),
          frame,
          // Flush: a deep housing whose sides close the gap between the body's cut edge and the lens.
          depth: isFlush ? FLUSH_HOUSING_DEPTH + 0.016 : 0.016,
          backOffset: isFlush ? faceOffset - FLUSH_HOUSING_DEPTH : 0,
        }),
      );
      if (rich) {
        push(masks, socket.role, buildExtrudedOutlineMesh({ outline: resize(outline, 0.97), frame, depth: 0.003, backOffset: faceOffset - 0.022 }));
        if (context.lod === 0) push(bezels, socket.role, buildBand(shrinkAround(outline, 0.985), shrinkAround(outline, 0.9), frame, faceOffset + 0.022, faceOffset));
      } else if (socket.role === 'headlamp' && !isFlush) {
        // Dark smoked gunmetal inner housing behind bright chrome projector shrouds for 3D jewel depth
        push(masks, socket.role, buildExtrudedOutlineMesh({ outline: resize(outline, 0.94), frame, depth: 0.004, backOffset: faceOffset + 0.012 }));
      } else {
        push(reflectors, socket.role, buildExtrudedOutlineMesh({ outline: resize(outline, 0.93), frame, depth: 0.004, backOffset: faceOffset + 0.013 }));
      }
      if (!conformal) push(lenses, socket.role, buildExtrudedOutlineMesh({ outline: resize(outline, 0.99), frame, depth: 0.009, backOffset: faceOffset + 0.025 }));
    }
    const optic = rich ? headlampOptics(frame, faceOffset, shapeFor.headlamp, context.lod, Math.max(8, Math.round(segments * 0.6)), indicator, (mesh) => push(reflectors, socket.role, mesh)) : null;
    if (socket.role === 'headlamp' && !isPopup && !rich && context.lod < 2) {
      for (const shroud of buildHeadlampShrouds(outlines, frame, outerSign, segments, faceOffset)) {
        push(reflectors, socket.role, shroud);
      }
    }
    const pieces: readonly EmitterPiece[] =
      isPopup
        ? popupSlotEmitters(outlines[0] ?? [], drl, indicator, outerSign)
        : socket.role === 'headlamp'
        ? headlampEmitters(outlines, drl, indicator, outerSign, segments)
        : socket.role === 'taillamp'
          ? (tailEmitters(shapeFor.taillamp, outlines, indicator, outerSign, segments, socket.maxWidth, socket.maxHeight) ?? taillampEmitters(outlines, indicator, outerSign))
          : outlines.map((outline): EmitterPiece => ({ channel: 'fog', outline: scaleOutline(outline, 0.72) }));
    for (const piece of pieces) {
      const dome = optic?.(piece);
      if (dome) {
        push(emitters, piece.channel, dome);
        continue;
      }
      // A flat piece is a single cap on the plane its thick twin would end on: nobody sees an emitter's back or edges.
      push(emitters, piece.channel, buildExtrudedOutlineMesh({ outline: piece.outline, frame, depth: piece.flat ? 0 : 0.004, backOffset: faceOffset + (piece.proud ? 0.021 : 0.018) + (piece.flat ? 0.004 : 0) }));
    }
    if (socket.role === 'taillamp' && context.lod === 0) {
      const inside = tailInterior(outlines, pieces, frame, faceOffset);
      for (const mesh of inside.reflector) push(reflectors, socket.role, mesh);
      for (const mesh of inside.bezel) push(bezels, socket.role, mesh);
    }
    if (isPopup && socket.retract) {
      const pod = buildPopupPod(socket.retract, { step: CONFORMAL_STEP[context.lod], lidRings: CONFORMAL_RINGS[context.lod], segments, outerSign: socket.side === 'right' ? -1 : 1, shrouds: context.lod < 2 });
      popup.lid.push(pod.lid);
      popup.bezel.push(pod.bezel);
      popup.reflector.push(pod.reflector);
      popup.lens.push(pod.lens);
      popup.pocket.push(pod.pocket);
      push(emitters, 'low-beam', pod.lowBeam);
      push(emitters, 'high-beam', pod.highBeam);
      popup.hinges.push(pod.hinge);
      popup.openDegrees.push(pod.openDegrees);
    }
    occupied.push(socket.id);
  }

  const parts: AddPartInput[] = [];
  const bezelMaterial = (): AddPartInput['material'] =>
    bezelFinish === 'chrome'
      ? createMaterial(context, { preset: 'chrome', textureSeed: seed('bezel') })
      : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('bezel'), color: '#111317' });
  const lensMaterial = (role: LampRole): AddPartInput['material'] =>
    createMaterial(context, {
      preset: 'lamp-lens',
      variant: role === 'taillamp' || role === 'tail-bar' ? 'taillamp' : 'headlamp',
      textureSeed: seed(`lens-${role}`),
      color: LENS_COLOR[role],
      opacity: role === 'taillamp' || role === 'tail-bar' ? 0.56 : 0.14,
      agingScale: 0.25,
    });
  for (const [role, meshes] of bezels) {
    parts.push({
      partId: `lights.${role}.bezel`, label: `Carcaça ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: 'lamp-bezel',
      material: bezelMaterial(),
      mesh: mergeMeshes(meshes),
    });
    const maskMeshes = masks.get(role);
    if (maskMeshes && maskMeshes.length > 0) {
      parts.push({
        partId: `lights.${role}.mask`, label: `Máscara ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: 'lamp-mask',
        material: createMaterial(context, { preset: 'metal-dark', textureSeed: seed('mask'), color: '#171b22', agingScale: 0.1 }),
        mesh: mergeMeshes(maskMeshes),
      });
    }
    const reflMeshes = reflectors.get(role);
    if (reflMeshes && reflMeshes.length > 0) {
      parts.push({
        partId: `lights.${role}.reflector`, label: `Refletor ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: 'lamp-reflector',
        // Polished aluminium, not mirror chrome: a mirror reflects the dark studio/sky and the lamp reads as a black box.
        material: createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('reflector'), color: '#dfe4ea', agingScale: 0.15 }),
        mesh: mergeMeshes(reflMeshes),
      });
    }
    parts.push({
      partId: `lights.${role}.lens`, label: `Lente ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: `lamp-lens-${role}`,
      material: lensMaterial(role),
      mesh: mergeMeshes(lenses.get(role) ?? []),
    });
  }

  const lightChannels: LightChannel[] = [];
  for (const [channel, meshes] of emitters) {
    const spec = CHANNELS[channel];
    const merged = mergeMeshes(meshes);
    const origin = meshCenter(merged);
    const partId = `lights.emitter.${channel}`;
    parts.push({
      partId, label: spec.label, ownerModule: LIGHTS_MODULE_ID, tags: ['lamp', 'emitter', channel], materialSlot: `lamp-emitter-${channel}`,
      material: createMaterial(context, {
        preset: 'lamp-emitter', textureSeed: seed(`emitter-${channel}`), color: spec.color, agingScale: 0,
        emissiveColor: spec.color, emissiveIntensity: intensity,
      }),
      mesh: relativeToOrigin(merged, origin),
      position: origin,
    });
    lightChannels.push({ id: channel, label: spec.label, ownerModule: LIGHTS_MODULE_ID, partIds: [partId], color: spec.color, defaultOn: spec.defaultOn, blinks: spec.blinks });
  }
  addLidBar(context, lid, parts, lightChannels, { bezel: bezelMaterial(), lens: lensMaterial('tail-bar'), intensity, seed });
  return { parts, pivots: addPopupParts(context, popup, parts, lightChannels), lightChannels, occupiedSocketIds: occupied, groundContacts: [] };
}

interface LidBar {
  readonly group: string;
  readonly origin: VectorTuple;
  readonly bezel: readonly MeshData[];
  readonly lens: readonly MeshData[];
  readonly tail: readonly MeshData[];
}

/**
 * The rear bar's parts, in the lid's node frame: they ride the lid's pivot (the family collects them by `attachGroup`), so
 * the strip opens with the tailgate or trunk. Its emitter keeps its own center (scale 0 switches it off) and joins the
 * `tail` channel next to the corner lamps' emitter.
 */
function addLidBar(
  context: BuildContext,
  lid: LidBar,
  parts: AddPartInput[],
  channels: LightChannel[],
  made: { readonly bezel: AddPartInput['material']; readonly lens: AddPartInput['material']; readonly intensity: number; readonly seed: (component: string) => number },
): void {
  if (!lid.group || lid.lens.length === 0) return;
  const attach = { position: lid.origin, attachGroup: lid.group } as const;
  parts.push(
    { partId: 'lights.tail-bar.bezel', label: 'Carcaça da barra traseira', ownerModule: LIGHTS_MODULE_ID, tags: ['tail-bar', 'lamp'], materialSlot: 'lamp-bezel', material: made.bezel, mesh: relativeToOrigin(mergeMeshes(lid.bezel), lid.origin), ...attach },
    { partId: 'lights.tail-bar.lens', label: 'Lente da barra traseira', ownerModule: LIGHTS_MODULE_ID, tags: ['tail-bar', 'lamp'], materialSlot: 'lamp-lens-tail-bar', material: made.lens, mesh: relativeToOrigin(mergeMeshes(lid.lens), lid.origin), ...attach },
  );
  const spec = CHANNELS.tail;
  const merged = mergeMeshes(lid.tail);
  const center = meshCenter(merged);
  const partId = 'lights.emitter.tail.lid';
  parts.push({
    partId, label: spec.label, ownerModule: LIGHTS_MODULE_ID, tags: ['lamp', 'emitter', 'tail', 'tail-bar'], materialSlot: 'lamp-emitter-tail',
    material: createMaterial(context, { preset: 'lamp-emitter', textureSeed: made.seed('emitter-tail'), color: spec.color, agingScale: 0, emissiveColor: spec.color, emissiveIntensity: made.intensity }),
    mesh: relativeToOrigin(merged, center), position: center, attachGroup: lid.group,
  });
  const index = channels.findIndex((channel) => channel.id === 'tail');
  const tail = channels[index];
  if (tail) channels[index] = { ...tail, partIds: [...tail.partIds, partId] };
  else channels.push({ id: 'tail', label: spec.label, ownerModule: LIGHTS_MODULE_ID, partIds: [partId], color: spec.color, defaultOn: spec.defaultOn, blinks: spec.blinks });
}

interface PopupMeshes {
  readonly lid: readonly MeshData[];
  readonly bezel: readonly MeshData[];
  readonly reflector: readonly MeshData[];
  readonly lens: readonly MeshData[];
  readonly pocket: readonly MeshData[];
  readonly hinges: readonly VectorTuple[];
  readonly openDegrees: readonly number[];
}

/**
 * Pop-up pods of both sides ride one pivot: their hinges lie on the same transverse line, so a single node on the
 * vehicle's x axis opens them together. The pocket tubs stay with the body. Returns the pivot (or none).
 */
function addPopupParts(context: BuildContext, popup: PopupMeshes, parts: AddPartInput[], channels: readonly LightChannel[]): NamedPivot[] {
  if (popup.hinges.length === 0) return [];
  const seed = (component: string): number => deriveComponentSeed(context, LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, component);
  const average = (axis: 1 | 2): number => popup.hinges.reduce((sum, hinge) => sum + hinge[axis], 0) / popup.hinges.length;
  const origin: VectorTuple = [0, average(1), average(2)];
  const moving: readonly [string, string, string, readonly MeshData[], AddPartInput['material']][] = [
    // Lid and pod box are body-colored (FD, Miata NA); only the bezel around the lamp is dark.
    ['lights.popup.lid', 'Tampa e caixa do farol escamoteável', 'paint', popup.lid, createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed('popup-lid'), zone: 'lower' })],
    ['lights.popup.bezel', 'Moldura do farol escamoteável', 'lamp-bezel', popup.bezel, createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('popup-bezel'), color: '#111317' })],
    ['lights.popup.reflector', 'Refletor do farol escamoteável', 'lamp-reflector', popup.reflector, createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('popup-reflector'), color: '#dfe4ea', agingScale: 0.15 })],
    ['lights.popup.lens', 'Lente do farol escamoteável', 'lamp-lens-headlamp', popup.lens, createMaterial(context, { preset: 'lamp-lens', variant: 'headlamp', textureSeed: seed('popup-lens'), color: LENS_COLOR.headlamp, opacity: 0.14, agingScale: 0.25 })],
  ];
  for (const [partId, label, materialSlot, meshes, material] of moving) {
    parts.push({ partId, label, ownerModule: LIGHTS_MODULE_ID, tags: ['headlamp', 'lamp', 'popup'], materialSlot, material, mesh: relativeToOrigin(mergeMeshes(meshes), origin), position: origin });
  }
  parts.push({
    partId: 'lights.popup.pocket', label: 'Alojamento do farol escamoteável', ownerModule: LIGHTS_MODULE_ID, tags: ['headlamp', 'lamp', 'popup'], materialSlot: 'lamp-bezel',
    material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('popup-pocket'), agingScale: 0.3 }),
    mesh: mergeMeshes(popup.pocket),
  });
  // Beam emitters keep their own center (scale 0 switches them off) and ride the pivot as child nodes.
  const beams = channels.filter((channel) => channel.id === 'low-beam' || channel.id === 'high-beam').flatMap((channel) => channel.partIds);
  return [{
    id: 'headlamps', label: 'Faróis escamoteáveis', parentPivotId: null, kind: 'rotation', role: 'headlamp-hinge', ownerModule: LIGHTS_MODULE_ID,
    origin, axis: [-1, 0, 0], limits: [0, Math.max(...popup.openDegrees)],
    partIds: [...moving.map(([partId]) => partId), ...beams],
  }];
}
