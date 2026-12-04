// Geometry of capability module `seating` v1 (docs/vehicles/modules/seating.md).
// Contoured automotive seats with curved thigh bolsters, ergonomic reclined backrests, lateral bolsters,
// twin metallic headrest posts, sculpted headrests (front AND rear bench), and seat rails.
import { mergeMeshes } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readString } from '../../model/assets/parameter-schema';
import { SEATING_MODULE_ID, SEATING_MODULE_VERSION, type SeatSocket } from '../../model/modules/seating';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, deriveComponentSeed, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../shared/panel';

/** Profile prism: outline in (u = backwards along −forward, v = up) extruded across `width` centered on x. */
function prism(socket: SeatSocket, xCenter: number, width: number, outline: readonly OutlinePoint[]): MeshData {
  const [, y, z] = socket.origin;
  const frame = createSurfaceFrame([xCenter - width / 2, y, z] as VectorTuple, [1, 0, 0], [0, 1, 0]);
  return buildExtrudedOutlineMesh({ outline, frame, depth: width, includeBack: true });
}

function parallelogram(u0: number, v0: number, u1: number, v1: number, thickness: number): OutlinePoint[] {
  return [
    [u0, v0],
    [u0 + thickness, v0],
    [u1 + thickness, v1],
    [u1, v1],
  ];
}

function buildHeadrest(socket: SeatSocket, xCenter: number, width: number, uBase: number, vBase: number, height: number): MeshData[] {
  const [, y, z] = socket.origin;
  const pieces: MeshData[] = [];
  // Twin slim headrest posts connecting backrest top to headrest cushion
  const postOffset = width * 0.28;
  for (const side of [-1, 1]) {
    pieces.push(buildBoxMesh([xCenter + side * postOffset, y + vBase + 0.022, z - (uBase + 0.045)], [0.012, 0.055, 0.012]));
  }
  // Contoured forward-tilted headrest cushion
  const hrOutline: OutlinePoint[] = [
    [uBase - 0.01, vBase + 0.035],
    [uBase + 0.085, vBase + 0.042],
    [uBase + 0.105, vBase + height * 0.82],
    [uBase + 0.075, vBase + height],
    [uBase - 0.005, vBase + height * 0.94],
    [uBase - 0.022, vBase + height * 0.42],
  ];
  pieces.push(prism(socket, xCenter, width, hrOutline));
  return pieces;
}

function buildSeat(socket: SeatSocket, style: string, detailed: boolean): MeshData {
  const depth = Math.min(socket.depth, 0.54);
  const cushionTop = Math.min(0.3, socket.maxHeight * 0.31);
  const backTop = Math.min(socket.maxHeight * 0.78, 0.74);
  const headH = Math.min(0.18, Math.max(0.11, socket.maxHeight - backTop - 0.04));
  const bench = style === 'bench' || socket.row === 'rear';
  const width = socket.width;
  const x = socket.origin[0];
  const [, y, z] = socket.origin;
  const cushionU = -depth / 2;
  const pieces: MeshData[] = [];

  // Seat base rails / pedestal frame
  if (bench) {
    pieces.push(
      prism(socket, x, width * 0.94, [
        [cushionU + 0.04, 0],
        [-cushionU - 0.02, 0],
        [-cushionU - 0.02, cushionTop * 0.58],
        [cushionU + 0.04, cushionTop * 0.58],
      ]),
    );
  } else {
    for (const side of [-1, 1]) {
      pieces.push(buildBoxMesh([x + side * width * 0.34, y + 0.04, z], [0.04, 0.08, depth * 0.85]));
    }
    pieces.push(
      prism(socket, x, width * 0.76, [
        [cushionU + 0.07, 0.06],
        [-cushionU - 0.06, 0.06],
        [-cushionU - 0.06, cushionTop * 0.62],
        [cushionU + 0.07, cushionTop * 0.62],
      ]),
    );
  }

  // Ergonomic seat cushion (slightly tilted upward at the front for thigh support)
  const centerCushionW = bench ? width : width * 0.74;
  const cushionProfile: OutlinePoint[] = [
    [cushionU, cushionTop * 0.58],
    [-cushionU, cushionTop * 0.52],
    [-cushionU, cushionTop * 0.94],
    [cushionU + 0.06, cushionTop * 1.04],
    [cushionU - 0.01, cushionTop * 0.96],
    [cushionU - 0.015, cushionTop * 0.72],
  ];
  pieces.push(prism(socket, x, centerCushionW, cushionProfile));

  // Contoured reclined backrest (curved lumbar + upper shoulder profile)
  const backU0 = -cushionU - 0.075;
  const backU1 = backU0 + 0.145;
  const backCenterW = bench ? width : width * 0.72;
  const backProfile: OutlinePoint[] = [
    [backU0, cushionTop * 0.86],
    [backU0 + 0.115, cushionTop * 0.84],
    [backU1 + 0.11, backTop],
    [backU1 + 0.01, backTop + 0.015],
    [(backU0 + backU1) * 0.5 - 0.015, (cushionTop + backTop) * 0.52],
  ];
  pieces.push(prism(socket, x, backCenterW, backProfile));

  // Lateral thigh & torso bolsters on front bucket/sport seats
  if (!bench) {
    const bolsterScale = style === 'sport' ? 1.35 : 1.0;
    const sideW = width * 0.17;
    const thighProfile = roundedRectOutline(depth * 0.92, cushionTop * 0.44 * bolsterScale, 0.035, 2).map(
      ([u, v]): OutlinePoint => [u + 0.01, v + cushionTop * 0.86],
    );
    const torsoProfile = parallelogram(backU0 - 0.032 * bolsterScale, cushionTop + 0.01, backU1 - 0.025 * bolsterScale, backTop * 0.88, 0.135);
    for (const side of [-1, 1]) {
      pieces.push(
        prism(socket, x + side * (width * 0.415), sideW, thighProfile),
        prism(socket, x + side * (width * 0.41), sideW * 0.98, torsoProfile),
      );
    }
    // Contoured front headrest with twin posts
    if (headH > 0.09) {
      pieces.push(...buildHeadrest(socket, x, width * 0.48, backU1 + 0.015, backTop, headH));
    }
  } else if (detailed && headH > 0.09) {
    // Rear bench headrests (left & right outboard seats — clearly visible through rear & side windows!)
    const hrW = Math.min(0.24, width * 0.22);
    const hrX = width * 0.31;
    pieces.push(
      ...buildHeadrest(socket, x + hrX, hrW, backU1 + 0.015, backTop - 0.02, headH * 0.85),
      ...buildHeadrest(socket, x - hrX, hrW, backU1 + 0.015, backTop - 0.02, headH * 0.85),
    );
  }

  return mergeMeshes(pieces);
}

export function buildSeating(context: BuildContext, sockets: readonly SeatSocket[]): ModuleBuildOutput {
  const style = readString(context.parameters, 'seating.frontStyle');
  const upholstery = readString(context.parameters, 'seating.upholstery');
  const color = readString(context.parameters, 'seating.color');
  const seed = deriveComponentSeed(context, SEATING_MODULE_ID, SEATING_MODULE_VERSION, 'upholstery');
  const detailed = context.lod < 2;
  const meshes = sockets.map((socket) => buildSeat(socket, socket.row === 'front' ? style : 'bench', detailed));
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
