// Geometry of capability module `seating` v1 (docs/vehicles/modules/seating.md).
// Cushion, backrest and headrest as side-profile outlines extruded across the seat width, so each seat is
// a handful of low-poly convex prisms that read well through glass and open doors.
import { mergeMeshes } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readString } from '../../model/assets/parameter-schema';
import { SEATING_MODULE_ID, SEATING_MODULE_VERSION, type SeatSocket } from '../../model/modules/seating';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, deriveComponentSeed, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../shared/panel';

/** Profile prism: outline in (u = backwards along −forward, v = up) extruded across `width` centered on x. */
function prism(socket: SeatSocket, xCenter: number, width: number, outline: readonly OutlinePoint[]): MeshData {
  const [, y, z] = socket.origin;
  // Frame normal = +X (extrude across width); with up = +Y the frame's right is −Z (backwards for a forward-facing seat).
  const frame = createSurfaceFrame([xCenter - width / 2, y, z] as VectorTuple, [1, 0, 0], [0, 1, 0]);
  return buildExtrudedOutlineMesh({ outline, frame, depth: width, includeBack: true });
}

function parallelogram(u0: number, v0: number, u1: number, v1: number, thickness: number): OutlinePoint[] {
  // Slab from (u0, v0) to (u1, v1) with constant thickness measured along u, counter-clockwise.
  return [
    [u0, v0],
    [u0 + thickness, v0],
    [u1 + thickness, v1],
    [u1, v1],
  ];
}

function buildSeat(socket: SeatSocket, style: string): MeshData {
  const depth = Math.min(socket.depth, 0.55);
  const cushionTop = Math.min(0.32, socket.maxHeight * 0.32);
  const backTop = Math.min(socket.maxHeight * 0.92, 0.78);
  const bench = style === 'bench' || socket.row === 'rear';
  const width = socket.width;
  const x = socket.origin[0];
  const cushionU = -depth / 2;
  const pieces: MeshData[] = [
    prism(socket, x, width, roundedRectOutline(depth, cushionTop * 0.45, 0.04, 2).map(([u, v]): OutlinePoint => [u, v + cushionTop * 0.78])),
    prism(socket, x, width * 0.86, [[cushionU + 0.06, 0], [-cushionU - 0.06, 0], [-cushionU - 0.06, cushionTop * 0.56], [cushionU + 0.06, cushionTop * 0.56]]),
    prism(socket, x, width, parallelogram(-cushionU - 0.06, cushionTop, -cushionU + 0.1, backTop, 0.11)),
  ];
  if (!bench) {
    pieces.push(prism(socket, x, width * 0.42, parallelogram(-cushionU + 0.11, backTop + 0.02, -cushionU + 0.14, backTop + 0.2, 0.09)));
  }
  if (style === 'sport' && !bench) {
    for (const side of [-1, 1]) {
      pieces.push(prism(socket, x + side * width * 0.42, width * 0.16, parallelogram(-cushionU - 0.08, cushionTop + 0.02, -cushionU + 0.07, backTop * 0.8, 0.16)));
    }
  }
  return mergeMeshes(pieces);
}

export function buildSeating(context: BuildContext, sockets: readonly SeatSocket[]): ModuleBuildOutput {
  const style = readString(context.parameters, 'seating.frontStyle');
  const upholstery = readString(context.parameters, 'seating.upholstery');
  const color = readString(context.parameters, 'seating.color');
  const seed = deriveComponentSeed(context, SEATING_MODULE_ID, SEATING_MODULE_VERSION, 'upholstery');
  const meshes = sockets.map((socket) => buildSeat(socket, socket.row === 'front' ? style : 'bench'));
  if (meshes.length === 0) return { parts: [], pivots: [], lightChannels: [], occupiedSocketIds: [], groundContacts: [] };
  const material =
    upholstery === 'fabric'
      ? createMaterial(context, { preset: 'seat-fabric', textureSeed: seed, color, textureScaleMeters: 0.4, agingScale: 0.3 })
      : createMaterial(context, { preset: 'seat-leather', textureSeed: seed, color, textureScaleMeters: 0.4, agingScale: 0.3, variant: upholstery });
  const parts: AddPartInput[] = [
    { partId: 'seating.seats', label: 'Bancos', ownerModule: SEATING_MODULE_ID, tags: ['seat', 'interior'], materialSlot: 'upholstery', material, mesh: mergeMeshes(meshes) },
  ];
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: sockets.map((socket) => socket.id), groundContacts: [] };
}
