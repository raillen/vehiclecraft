// Geometry of capability module `lights` v2 (docs/vehicles/modules/lights.md, ADR-09).
// Multi-layered 3D lamp housings: recessed outer bezel, dark/chrome inner mask, faceted reflector bowls,
// cylindrical projector shrouds, functional light emitters split by channel, and clear optical outer lens.
// Each function is one part with its node origin at its own center, so scaling it to 0 switches it off.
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

const LENS_COLOR: Readonly<Record<LampRole, string>> = { headlamp: '#ffffff', taillamp: '#a40e0e', fog: '#fff4da' };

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
      const h = shape === 'slim-led' ? Math.min(maxH * 0.46, 0.082) : Math.min(maxH * 0.54, 0.125);
      return [roundedRectOutline(w, h, h * 0.38, corner)];
    }
    case 'vertical-strip': {
      const w = Math.min(maxW * 0.46, 0.14);
      return [roundedRectOutline(w, maxH * 0.95, w * 0.25, corner)];
    }
    case 'popup': {
      // Raised retractable pop-up headlamp pod (RX-7 / 80s-90s JDM wedge sports car): sits elevated above the front hood surface
      const w = maxW * 0.86;
      const h = Math.min(maxH * 0.9, w * 0.56);
      return [offsetOutline(roundedRectOutline(w, h, h * 0.16, corner), 0, maxH * 1.38)];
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
  readonly proud?: boolean;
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

export function buildLights(context: BuildContext, sockets: readonly LampSocket[]): ModuleBuildOutput {
  const segments = resolveSegments(context, 24, 8);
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
  const masks = new Map<LampRole, MeshData[]>();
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
    const isPopup = socket.role === 'headlamp' && shapeFor.headlamp === 'popup';
    // Pop-up pods sit set back on top of the hood behind the nose tip (front face at -0.045 m, housing back to -0.185 m)
    const faceOffset = isPopup ? -0.055 : 0;
    for (const outline of outlines) {
      // Stepped outer housing bezel + deep dark smoked inner optical mask + clear outer glass cover
      push(
        bezels,
        socket.role,
        buildExtrudedOutlineMesh({
          outline: scaleOutline(outline, 1, 0.011),
          frame,
          depth: isPopup ? 0.14 : 0.016,
          backOffset: isPopup ? -0.185 : 0,
        }),
      );
      if (isPopup) {
        const box = boundsOf(outline);
        // Sculpted angled upper pop-up hood lid cover overhanging the front lens + lower fascia position/turn-signal slot bar
        const lidOutline = offsetOutline(roundedRectOutline(box.w * 1.06, box.h * 0.22, 0.008, 1), box.cu, box.cv + box.h * 0.48);
        push(bezels, socket.role, buildExtrudedOutlineMesh({ outline: lidOutline, frame, depth: 0.152, backOffset: -0.19 }));
        const slotBar = roundedRectOutline(socket.maxWidth * 0.88, Math.min(0.038, socket.maxHeight * 0.34), 0.008, 1);
        push(bezels, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(slotBar, 1, 0.006), frame, depth: 0.014 }));
        push(lenses, socket.role, buildExtrudedOutlineMesh({ outline: slotBar, frame, depth: 0.008, backOffset: 0.016 }));
      }
      if (socket.role === 'headlamp') {
        // Dark smoked gunmetal inner housing behind bright chrome projector shrouds for 3D jewel depth
        push(masks, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 0.94), frame, depth: 0.004, backOffset: faceOffset + 0.012 }));
      } else {
        push(reflectors, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 0.93), frame, depth: 0.004, backOffset: faceOffset + 0.013 }));
      }
      push(lenses, socket.role, buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 0.99), frame, depth: 0.009, backOffset: faceOffset + 0.025 }));
    }
    if (socket.role === 'headlamp' && context.lod < 2) {
      for (const shroud of buildHeadlampShrouds(outlines, frame, outerSign, segments, faceOffset)) {
        push(reflectors, socket.role, shroud);
      }
    }
    const pieces: readonly EmitterPiece[] =
      socket.role === 'headlamp'
        ? headlampEmitters(outlines, drl, indicator, outerSign, segments)
        : socket.role === 'taillamp'
          ? taillampEmitters(outlines, indicator, outerSign)
          : outlines.map((outline): EmitterPiece => ({ channel: 'fog', outline: scaleOutline(outline, 0.72) }));
    for (const piece of pieces) {
      push(emitters, piece.channel, buildExtrudedOutlineMesh({ outline: piece.outline, frame, depth: 0.004, backOffset: faceOffset + (piece.proud ? 0.021 : 0.018) }));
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
          : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('bezel'), color: '#111317' }),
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
        material: createMaterial(context, { preset: 'chrome', textureSeed: seed('reflector'), color: '#e4e9ef', agingScale: 0.15 }),
        mesh: mergeMeshes(reflMeshes),
      });
    }
    parts.push({
      partId: `lights.${role}.lens`, label: `Lente ${role}`, ownerModule: LIGHTS_MODULE_ID, tags: [role, 'lamp'], materialSlot: `lamp-lens-${role}`,
      material: createMaterial(context, {
        preset: 'lamp-lens',
        variant: role === 'taillamp' ? 'taillamp' : 'headlamp',
        textureSeed: seed(`lens-${role}`),
        color: LENS_COLOR[role],
        opacity: role === 'taillamp' ? 0.56 : 0.14,
        agingScale: 0.25,
      }),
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
