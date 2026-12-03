// Geometry of capability module `lights` (docs/vehicles/modules/lights.md).
// Per lamp socket: bezel (body-mounted slab), translucent lens, emissive core. Parts are merged per role.
import { mergeMeshes } from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';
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

interface LampShape {
  /** One or more convex outlines centered on the socket (u = right, v = up). */
  readonly outlines: readonly OutlinePoint[][];
}

const LENS_COLOR: Readonly<Record<LampRole, string>> = { headlamp: '#e9eef2', taillamp: '#c41a1a', fog: '#f3ead0' };
const EMITTER_COLOR: Readonly<Record<LampRole, string>> = { headlamp: '#fff6e0', taillamp: '#ff2a1a', fog: '#ffd27a' };

function offsetOutline(outline: readonly OutlinePoint[], du: number, dv: number): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => [u + du, v + dv]);
}

function scaleOutline(outline: readonly OutlinePoint[], factor: number, margin = 0): OutlinePoint[] {
  return outline.map(([u, v]): OutlinePoint => {
    const length = Math.hypot(u, v) || 1;
    return [u * factor + (u / length) * margin, v * factor + (v / length) * margin];
  });
}

/** `outerSign` = +1 when +u points to the vehicle's outer edge for this socket. */
function resolveLampShape(shape: string, socket: LampSocket, segments: number, outerSign: number): LampShape {
  const maxW = socket.maxWidth;
  const maxH = socket.maxHeight;
  const corner = Math.max(1, Math.round(segments / 8));
  switch (shape) {
    case 'round': {
      const d = Math.min(maxW, maxH) * 0.92;
      return { outlines: [ellipseOutline(d, d, segments)] };
    }
    case 'twin-round': {
      const d = Math.min(maxH * 0.9, maxW / 2.3);
      const circle = ellipseOutline(d, d, segments);
      return { outlines: [offsetOutline(circle, -d * 0.6, 0), offsetOutline(circle, d * 0.6, 0)] };
    }
    case 'rectangular':
    case 'wraparound': {
      const w = maxW * (shape === 'wraparound' ? 1 : 0.9);
      const h = shape === 'wraparound' ? maxH * 0.9 : Math.min(maxH, w * 0.5);
      return { outlines: [roundedRectOutline(w, h, h * 0.2, corner)] };
    }
    case 'swept': {
      const w = maxW * 0.95;
      const h = Math.min(maxH * 0.85, w * 0.34);
      const rake = h * 0.9 * outerSign;
      const points: OutlinePoint[] = [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2 + (rake > 0 ? 0 : rake), h / 2],
        [-w / 2 + (rake > 0 ? rake : 0), h / 2],
      ];
      return { outlines: [points] };
    }
    case 'slim-led':
    case 'horizontal-bar': {
      const w = maxW * 0.95;
      const h = shape === 'slim-led' ? Math.min(maxH * 0.4, 0.07) : Math.min(maxH * 0.55, 0.12);
      return { outlines: [roundedRectOutline(w, h, h * 0.45, corner)] };
    }
    case 'vertical-strip': {
      const w = Math.min(maxW * 0.45, 0.13);
      return { outlines: [roundedRectOutline(w, maxH * 0.95, w * 0.25, corner)] };
    }
    default:
      throw new Error(`Unknown lamp shape "${shape}".`);
  }
}

function socketFrame(socket: LampSocket): SurfaceFrame {
  return createSurfaceFrame(socket.position, socket.normal, socket.up);
}

/** Outer edge direction in socket u: +u is vehicle-left for front-facing sockets, vehicle-right for rear-facing ones. */
function outerSignOf(socket: LampSocket): number {
  if (socket.side === 'center') return 1;
  const facesForward = socket.normal[2] >= 0;
  const leftIsPositiveU = facesForward;
  return (socket.side === 'left') === leftIsPositiveU ? 1 : -1;
}

export function buildLights(context: BuildContext, sockets: readonly LampSocket[]): ModuleBuildOutput {
  const segments = resolveSegments(context, 24, 6);
  const fogEnabled = readBoolean(context.parameters, 'lights.fogLamps');
  const intensity = readNumber(context.parameters, 'lights.emissiveIntensity');
  const bezelFinish = readString(context.parameters, 'lights.bezelFinish');
  const seed = (component: string): number => deriveComponentSeed(context, LIGHTS_MODULE_ID, LIGHTS_MODULE_VERSION, component);
  const shapeFor: Readonly<Record<LampRole, string>> = {
    headlamp: readString(context.parameters, 'lights.headlampShape'),
    taillamp: readString(context.parameters, 'lights.taillampShape'),
    fog: 'round',
  };

  const grouped = new Map<LampRole, { bezel: MeshData[]; lens: MeshData[]; emitter: MeshData[] }>();
  const occupied: string[] = [];
  for (const socket of sockets) {
    if (socket.role === 'fog' && !fogEnabled) continue;
    const frame = socketFrame(socket);
    const shape = resolveLampShape(shapeFor[socket.role], socket, segments, outerSignOf(socket));
    const bucket = grouped.get(socket.role) ?? { bezel: [], lens: [], emitter: [] };
    for (const outline of shape.outlines) {
      bucket.bezel.push(buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 1, 0.012), frame, depth: 0.018 }));
      bucket.emitter.push(buildExtrudedOutlineMesh({ outline: scaleOutline(outline, 0.62), frame, depth: 0.004, backOffset: 0.018 }));
      bucket.lens.push(buildExtrudedOutlineMesh({ outline, frame, depth: 0.01, backOffset: 0.018 }));
    }
    grouped.set(socket.role, bucket);
    occupied.push(socket.id);
  }

  const parts: AddPartInput[] = [];
  for (const [role, bucket] of grouped) {
    const tags = [role, 'lamp'];
    parts.push({
      partId: `lights.${role}.bezel`, label: `Moldura ${role}`, ownerModule: LIGHTS_MODULE_ID, tags, materialSlot: 'lamp-bezel',
      material:
        bezelFinish === 'chrome'
          ? createMaterial(context, { preset: 'chrome', textureSeed: seed('bezel') })
          : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('bezel'), color: context.palette.trim }),
      mesh: mergeMeshes(bucket.bezel),
    });
    parts.push({
      partId: `lights.${role}.emitter`, label: `Emissor ${role}`, ownerModule: LIGHTS_MODULE_ID, tags, materialSlot: `lamp-emitter-${role}`,
      material: createMaterial(context, {
        preset: 'lamp-emitter', textureSeed: seed(`emitter-${role}`), color: EMITTER_COLOR[role], agingScale: 0,
        emissiveColor: EMITTER_COLOR[role], emissiveIntensity: role === 'taillamp' ? intensity * 0.8 : intensity,
      }),
      mesh: mergeMeshes(bucket.emitter),
    });
    parts.push({
      partId: `lights.${role}.lens`, label: `Lente ${role}`, ownerModule: LIGHTS_MODULE_ID, tags, materialSlot: `lamp-lens-${role}`,
      material: createMaterial(context, { preset: 'lamp-lens', textureSeed: seed(`lens-${role}`), color: LENS_COLOR[role], opacity: 0.5, agingScale: 0.5 }),
      mesh: mergeMeshes(bucket.lens),
    });
  }
  return { parts, pivots: [], occupiedSocketIds: occupied, groundContacts: [] };
}
