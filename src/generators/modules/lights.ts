// Geometry of capability module `lights` v2 (docs/vehicles/modules/lights.md, ADR-09).
// Per lamp socket: bezel (body-mounted slab), chrome reflector, emitters split by light function and a
// translucent lens. Each function (low/high beam, DRL, indicators, tail, brake, reverse, fog) is one part
// with its node origin at its own center, so scaling it to 0 switches it off in any glTF consumer.
import { meshCenter, mergeMeshes, relativeToOrigin } from '../../core/geometry/mesh-math';
import type { LightChannel, LightChannelId, MeshData } from '../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../model/assets/parameter-schema';
import { LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, type LampRole, type LampSocket } from '../../model/modules/lights';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, deriveComponentSeed, resolveSegments, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import {
  buildExtrudedOutlineMesh,
  createSurfaceFrame,
  ellipseOutline,
  roundedRectOutline,
  type OutlinePoint,
  type SurfaceFrame,
} from '../shared/panel';

type Rect = { readonly cu: number; readonly cv: number; readonly w: number; readonly h: number };

const CHANNELS: Readonly<Record<LightChannelId, { label: string; color: string; defaultOn: boolean; blinks: boolean }>> = {
  'low-beam': { label: 'Farol baixo', color: '#fff4dc', defaultOn: true, blinks: false },
  'high-beam': { label: 'Farol alto', color: '#f4f8ff', defaultOn: false, blinks: false },
  drl: { label: 'Luz diurna', color: '#f2f7ff', defaultOn: true, blinks: false },
  'indicator-left': { label: 'Seta esquerda', color: '#ffa31a', defaultOn: false, blinks: true },
  'indicator-right': { label: 'Seta direita', color: '#ffa31a', defaultOn: false, blinks: true },
  tail: { label: 'Lanterna', color: '#ff2414', defaultOn: true, blinks: false },
  brake: { label: 'Freio', color: '#ff1a0a', defaultOn: false, blinks: false },
  reverse: { label: 'Ré', color: '#f6f7ff', defaultOn: false, blinks: false },
  fog: { label: 'Neblina', color: '#ffe2a0', defaultOn: false, blinks: false },
};

const LENS_COLOR: Readonly<Record<LampRole, string>> = { headlamp: '#eef3f7', taillamp: '#b81512', fog: '#f3ead0' };

function offsetOutline(outline: readonly OutlinePoint[], du: number, dv: number): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => [u + du, v + dv]);
}

function scaleOutline(outline: readonly OutlinePoint[], factor: number, margin = 0): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => {
    const length = Math.hypot(u, v) || 1;
    return [u * factor + (u / length) * margin, v * factor + (v / length) * margin];
  });
}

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
      const d = Math.min(maxH * 0.9, maxW / 2.3);
      const circle = ellipseOutline(d, d, segments);
      return [offsetOutline(circle, -d * 0.6, 0), offsetOutline(circle, d * 0.6, 0)];
    }
    case 'rectangular':
    case 'wraparound': {
      const w = maxW * (shape === 'wraparound' ? 1 : 0.9);
      const h = shape === 'wraparound' ? maxH * 0.9 : Math.min(maxH, w * 0.5);
      return [roundedRectOutline(w, h, h * 0.2, corner)];
    }
    case 'swept': {
      const w = maxW * 0.95;
      const h = Math.min(maxH * 0.85, w * 0.38);
      const rake = h * 0.9 * outerSign;
      return [[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 + (rake > 0 ? 0 : rake), h / 2], [-w / 2 + (rake > 0 ? rake : 0), h / 2]]];
    }
    case 'slim-led':
    case 'horizontal-bar': {
      const w = maxW * 0.95;
      const h = shape === 'slim-led' ? Math.min(maxH * 0.45, 0.08) : Math.min(maxH * 0.55, 0.13);
      return [roundedRectOutline(w, h, h * 0.4, corner)];
    }
    case 'vertical-strip': {
      const w = Math.min(maxW * 0.45, 0.14);
      return [roundedRectOutline(w, maxH * 0.95, w * 0.25, corner)];
    }
    default:
      throw new Error(`Unknown lamp shape "${shape}".`);
  }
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

interface EmitterPiece {
  readonly channel: LightChannelId;
  readonly outline: OutlinePoint[];
}

/** Splits a headlamp into low beam, high beam, DRL and indicator areas inside its outline bounds. */
function headlampEmitters(outlines: readonly OutlinePoint[][], drl: string, sideIndicator: LightChannelId, outerSign: number, segments: number): EmitterPiece[] {
  const pieces: EmitterPiece[] = [];
  const twin = outlines.length === 2;
  outlines.forEach((outline, index) => {
    const box = boundsOf(outline);
    const projector = Math.min(box.h * 0.62, box.w * (twin ? 0.62 : 0.3));
    const lowU = twin ? box.cu : box.cu + outerSign * box.w * 0.2;
    const highU = twin ? box.cu : box.cu - outerSign * box.w * 0.08;
    const channel: LightChannelId = twin ? (index === (outerSign > 0 ? 1 : 0) ? 'low-beam' : 'high-beam') : 'low-beam';
    pieces.push({ channel, outline: offsetOutline(ellipseOutline(projector, projector, segments), lowU, box.cv) });
    if (!twin) pieces.push({ channel: 'high-beam', outline: offsetOutline(ellipseOutline(projector * 0.8, projector * 0.8, segments), highU, box.cv) });
    if (drl === 'strip' && index === 0) {
      pieces.push({ channel: 'drl', outline: rectOutline({ cu: box.cu, cv: box.cv + box.h * 0.36, w: box.w * 0.82, h: Math.max(0.008, box.h * 0.1) }, 0.004, 1) });
    }
    if (drl === 'ring') {
      const ringR = projector * 0.68;
      const steps = Math.max(8, segments);
      for (let k = 0; k < steps; k += 1) {
        const a0 = (k / steps) * Math.PI * 2;
        const a1 = ((k + 1) / steps) * Math.PI * 2;
        const inner = ringR * 0.82;
        pieces.push({
          channel: 'drl',
          // Annulus sector, counter-clockwise: out, along the outer arc, in, back along the inner arc.
          outline: [
            [lowU + Math.cos(a0) * inner, box.cv + Math.sin(a0) * inner],
            [lowU + Math.cos(a0) * ringR, box.cv + Math.sin(a0) * ringR],
            [lowU + Math.cos(a1) * ringR, box.cv + Math.sin(a1) * ringR],
            [lowU + Math.cos(a1) * inner, box.cv + Math.sin(a1) * inner],
          ],
        });
      }
    }
  });
  const box = boundsOf(outlines[outlines.length - 1] ?? []);
  const indicatorU = box.cu - outerSign * box.w * 0.38;
  pieces.push({ channel: sideIndicator, outline: rectOutline({ cu: indicatorU, cv: box.cv - box.h * 0.18, w: box.w * 0.14, h: box.h * 0.36 }, 0.004, 1) });
  return pieces;
}

/** Splits a taillamp into tail (whole), brake (upper band), reverse (inner low) and indicator (outer low). */
function taillampEmitters(outlines: readonly OutlinePoint[][], sideIndicator: LightChannelId, outerSign: number): EmitterPiece[] {
  const pieces: EmitterPiece[] = [];
  for (const outline of outlines) pieces.push({ channel: 'tail', outline: scaleOutline(outline, 0.8) });
  const box = boundsOf(outlines.flat());
  const vertical = box.h > box.w * 1.4;
  pieces.push({ channel: 'brake', outline: rectOutline({ cu: box.cu, cv: box.cv + box.h * (vertical ? 0.22 : 0.12), w: box.w * 0.62, h: box.h * (vertical ? 0.3 : 0.32) }, 0.006, 1) });
  const lowV = box.cv - box.h * (vertical ? 0.3 : 0.2);
  const small = { w: box.w * (vertical ? 0.5 : 0.18), h: box.h * (vertical ? 0.16 : 0.3) };
  pieces.push({ channel: 'reverse', outline: rectOutline({ cu: box.cu - outerSign * box.w * (vertical ? 0 : 0.28), cv: vertical ? lowV - box.h * 0.08 : lowV, ...small }, 0.004, 1) });
  pieces.push({ channel: sideIndicator, outline: rectOutline({ cu: box.cu + outerSign * box.w * (vertical ? 0 : 0.28), cv: vertical ? lowV + box.h * 0.1 : lowV, ...small }, 0.004, 1) });
  return pieces;
}

function socketFrame(socket: LampSocket): SurfaceFrame {
  return createSurfaceFrame(socket.position, socket.normal, socket.up);
}

export function buildLights(context: BuildContext, sockets: readonly LampSocket[]): ModuleBuildOutput {
  const segments = resolveSegments(context, 24, 6);
  const fogEnabled = readBoolean(context.parameters, 'lights.fogLamps');
  const intensity = readNumber(context.parameters, 'lights.emissiveIntensity');
  const bezelFinish = readString(context.parameters, 'lights.bezelFinish');
  const drl = readString(context.parameters, 'lights.drlStyle');
  const seed = (component: string): number => deriveComponentSeed(context, LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, component);
  const shapeFor: Readonly<Record<LampRole, string>> = {
    headlamp: readString(context.parameters, 'lights.headlampShape'),
    taillamp: readString(context.parameters, 'lights.taillampShape'),
    fog: 'round',
  };

  const bezels = new Map<LampRole, MeshData[]>();
  const reflectors = new Map<LampRole, MeshData[]>();
  const lenses = new Map<LampRole, MeshData[]>();
  const emitters = new Map<LightChannelId, MeshData[]>();
  const push = <K>(map: Map<K, MeshData[]>, key: K, mesh: MeshData): void => {
    map.set(key, [...(map.get(key) ?? []), mesh]);
  };
  const occupied: string[] = [];

  for (const socket of sockets) {
    if (socket.role === 'fog' && !fogEnabled) continue;
    const frame = socketFrame(socket);
    const outerSign = outerSignOf(socket);
    const outlines = lampOutlines(shapeFor[socket.role], socket, segments, outerSign);
    const indicator: LightChannelId = socket.side === 'right' ? 'indicator-right' : 'indicator-left';
    for (const outline of outlines) {
      push(bezels, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 1, 0.012), frame, depth: 0.016 }));
      push(reflectors, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 0.94), frame, depth: 0.002, backOffset: 0.016 }));
      push(lenses, socket.role, buildExtrudedOutlineMesh({ outline, frame, depth: 0.008, backOffset: 0.024 }));
    }
    const pieces =
      socket.role === 'headlamp'
        ? headlampEmitters(outlines, drl, indicator, outerSign, segments)
        : socket.role === 'taillamp'
          ? taillampEmitters(outlines, indicator, outerSign)
          : outlines.map((outline) => ({ channel: 'fog' as const, outline: scaleOutline(outline, 0.7) }));
    for (const piece of pieces) {
      push(emitters, piece.channel, buildExtrudedOutlineMesh({ outline: piece.outline, frame, depth: 0.003, backOffset: 0.019 }));
    }
    occupied.push(socket.id);
  }

  const parts: AddPartInput[] = [];
  for (const [role, meshes] of bezels) {
    parts.push({
      partId: `lights.${role}.bezel`, label: `Carcaça ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: 'lamp-bezel',
      material:
        bezelFinish === 'chrome'
          ? createMaterial(context, { preset: 'chrome', textureSeed: seed('bezel') })
          : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('bezel'), color: '#141518' }),
      mesh: mergeMeshes(meshes),
    });
    parts.push({
      partId: `lights.${role}.reflector`, label: `Refletor ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: 'lamp-reflector',
      material: createMaterial(context, { preset: 'chrome', textureSeed: seed('reflector'), agingScale: 0.2 }), mesh: mergeMeshes(reflectors.get(role) ?? []),
    });
    parts.push({
      partId: `lights.${role}.lens`, label: `Lente ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: `lamp-lens-${role}`,
      material: createMaterial(context, { preset: 'lamp-lens', textureSeed: seed(`lens-${role}`), color: LENS_COLOR[role], opacity: role === 'taillamp' ? 0.62 : 0.35, agingScale: 0.5 }),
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
  return { parts, pivots: [], lightChannels, occupiedSocketIds: occupied, groundContacts: [] };
}
