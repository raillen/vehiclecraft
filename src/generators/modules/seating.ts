// Geometry of capability module `seating` v2 (docs/vehicles/modules/seating.md).
// Multi-material contoured automotive seats: sculpted thigh & torso bolsters, stitched horizontal insert ribs,
// reclined lumbar backrests, contoured headrests (front AND rear bench), hard-plastic seat frames/recline levers,
// and cylindrical chrome headrest rods.
import { mergeMeshes, translateMesh } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readString } from '../../model/assets/parameter-schema';
import { SEATING_MODULE_ID, SEATING_MODULE_VERSION, type SeatSocket } from '../../model/modules/seating';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, deriveComponentSeed, resolveSegments, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildVerticalLatheMesh } from '../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline, type OutlinePoint } from '../shared/panel';

/** Profile prism: outline in (u = backwards along −forward, v = up) extruded across `width` centered on x. */
function prism(socket: SeatSocket, xCenter: number, width: number, outline: readonly OutlinePoint[]): MeshData {
  const [, y, z] = socket.origin;
  const frame = createSurfaceFrame([xCenter - width / 2, y, z] as VectorTuple, [1, 0, 0], [0, 1, 0]);
  return buildExtrudedOutlineMesh({ outline, frame, depth: width, includeBack: true });
}

interface SeatMeshes {
  readonly upholstery: MeshData[];
  readonly frame: MeshData[];
  readonly hardware: MeshData[];
}

function buildHeadrest(
  socket: SeatSocket,
  xCenter: number,
  width: number,
  uBase: number,
  vBase: number,
  height: number,
  rodSegments: number,
  lod: 0 | 1 | 2,
  out: SeatMeshes,
): void {
  const [, y, z] = socket.origin;
  const postOffset = width * 0.28;
  const postZ = z - (uBase + 0.044);
  if (lod < 2) {
    for (const side of [-1, 1]) {
      const rod = buildVerticalLatheMesh([[0, 0.0055], [0.06, 0.0055], [0.06, 0.001]], rodSegments);
      out.hardware.push(translateMesh(rod, xCenter + side * postOffset, y + vBase - 0.004, postZ));
      if (lod === 0) {
        const collar = buildVerticalLatheMesh([[0, 0.014], [0.01, 0.014], [0.014, 0.009], [0.014, 0.001]], rodSegments);
        out.frame.push(translateMesh(collar, xCenter + side * postOffset, y + vBase - 0.004, postZ));
      }
    }
  }
  // Ergonomic forward-tilted contoured headrest cushion
  const hrOutline: OutlinePoint[] = [
    [uBase - 0.014, vBase + 0.036],
    [uBase + 0.088, vBase + 0.042],
    [uBase + 0.11, vBase + height * 0.78],
    [uBase + 0.082, vBase + height],
    [uBase + 0.012, vBase + height * 0.96],
    [uBase - 0.022, vBase + height * 0.62],
    [uBase - 0.026, vBase + height * 0.26],
  ];
  out.upholstery.push(prism(socket, xCenter, width, hrOutline));
}

function buildSeat(socket: SeatSocket, style: string, lod: 0 | 1 | 2, rodSegments: number, out: SeatMeshes): void {
  const detailed = lod === 0;
  const depth = Math.min(socket.depth, 0.54);
  const cushionTop = Math.min(0.3, socket.maxHeight * 0.31);
  const backTop = Math.min(socket.maxHeight * 0.78, 0.74);
  const headH = Math.min(0.185, Math.max(0.11, socket.maxHeight - backTop - 0.04));
  const bench = style === 'bench' || socket.row === 'rear';
  const width = socket.width;
  const x = socket.origin[0];
  const [, y, z] = socket.origin;
  const cushionU = -depth / 2;

  // ---- Structural seat frame: floor slider tracks, molded plastic base skirt, side recline lever ----
  if (bench) {
    out.frame.push(
      prism(socket, x, width * 0.94, [
        [cushionU + 0.035, 0],
        [-cushionU - 0.015, 0],
        [-cushionU - 0.015, cushionTop * 0.56],
        [cushionU + 0.035, cushionTop * 0.56],
      ]),
    );
  } else {
    for (const side of [-1, 1]) {
      // Floor slider rail + vertical riser bracket
      out.frame.push(
        buildBoxMesh([x + side * width * 0.34, y + 0.016, z], [0.032, 0.028, depth * 0.92]),
        buildBoxMesh([x + side * width * 0.34, y + 0.056, z], [0.024, 0.06, depth * 0.68]),
      );
    }
    // Molded lower plastic side valance shroud under the seat pan
    out.frame.push(
      prism(socket, x, width * 0.94, [
        [cushionU + 0.03, cushionTop * 0.36],
        [-cushionU - 0.02, cushionTop * 0.34],
        [-cushionU - 0.02, cushionTop * 0.62],
        [cushionU + 0.02, cushionTop * 0.64],
      ]),
    );
    // Recline adjustment handle on outboard lower trim
    const outSide = x >= 0 ? 1 : -1;
    out.frame.push(buildBoxMesh([x + outSide * (width * 0.48), y + cushionTop * 0.58, z - 0.08], [0.022, 0.026, 0.11]));
  }

  // ---- Contoured seat cushion with curved thigh waterfall edge & center bolster segments ----
  const centerCushionW = bench ? width * 0.98 : width * 0.68;
  const cushionProfile: OutlinePoint[] = [
    [cushionU, cushionTop * 0.56],
    [-cushionU, cushionTop * 0.5],
    [-cushionU, cushionTop * 0.93],
    [cushionU + 0.12, cushionTop * 1.03],
    [cushionU + 0.03, cushionTop * 1.04],
    [cushionU - 0.014, cushionTop * 0.92],
    [cushionU - 0.018, cushionTop * 0.68],
  ];
  out.upholstery.push(prism(socket, x, centerCushionW, cushionProfile));

  // Subtle horizontal quilted/ribbed cushion bolster bands (gives authentic stitched upholstery read)
  if (detailed) {
    const ribW = bench ? width * 0.88 : centerCushionW * 0.92;
    for (const ribT of [-0.26, 0.04, 0.32]) {
      const ribU = ribT * depth * 0.72;
      const ribY = cushionTop * (0.98 - ribT * 0.08);
      out.upholstery.push(
        prism(socket, x, ribW, [
          [ribU - 0.048, ribY - 0.012],
          [ribU + 0.048, ribY - 0.016],
          [ribU + 0.038, ribY + 0.012],
          [ribU - 0.038, ribY + 0.014],
        ]),
      );
    }
  }

  // ---- Ergonomic curved backrest (lumbar swell + sculpted upper shoulder + rear molded back shell) ----
  const backU0 = -cushionU - 0.075;
  const backU1 = backU0 + 0.15;
  const backCenterW = bench ? width * 0.98 : width * 0.66;
  const backProfile: OutlinePoint[] = [
    [backU0, cushionTop * 0.84],
    [backU0 + 0.105, cushionTop * 0.82],
    [backU1 + 0.105, backTop - 0.02],
    [backU1 + 0.06, backTop + 0.018],
    [backU1 - 0.002, backTop + 0.012],
    [(backU0 + backU1) * 0.5 - 0.022, (cushionTop + backTop) * 0.5],
    [backU0 - 0.014, cushionTop + 0.08],
  ];
  out.upholstery.push(prism(socket, x, backCenterW, backProfile));

  // Rear hard-plastic backrest shell on front bucket seats (authentic automotive contrast behind front seats!)
  if (!bench) {
    const shellProfile: OutlinePoint[] = [
      [backU0 + 0.095, cushionTop * 0.84],
      [backU0 + 0.122, cushionTop * 0.84],
      [backU1 + 0.122, backTop - 0.04],
      [backU1 + 0.095, backTop - 0.04],
    ];
    out.frame.push(prism(socket, x, width * 0.82, shellProfile));
  }

  // ---- Sculpted curved side thigh & torso bolsters on front bucket/sport seats ----
  if (!bench) {
    const bolsterScale = style === 'sport' ? 1.38 : 1.02;
    const sideW = width * 0.19;
    const thighProfile = roundedRectOutline(depth * 0.94, cushionTop * 0.44 * bolsterScale, 0.038, lod === 2 ? 0 : 2).map(
      ([u, v]): OutlinePoint => [u + 0.006, v + cushionTop * 0.88],
    );
    const torsoProfile: OutlinePoint[] = [
      [backU0 - 0.038 * bolsterScale, cushionTop + 0.01],
      [backU0 + 0.11, cushionTop + 0.01],
      [backU1 + 0.11, backTop * 0.92],
      [backU1 + 0.02, backTop * 0.96],
      [backU1 - 0.03 * bolsterScale, backTop * 0.86],
      [(backU0 + backU1) * 0.5 - 0.042 * bolsterScale, (cushionTop + backTop) * 0.48],
    ];
    for (const side of [-1, 1]) {
      out.upholstery.push(
        prism(socket, x + side * (width * 0.405), sideW, thighProfile),
        prism(socket, x + side * (width * 0.405), sideW * 0.96, torsoProfile),
      );
    }
    if (headH > 0.09) {
      buildHeadrest(socket, x, width * 0.48, backU1 + 0.016, backTop, headH, rodSegments, lod, out);
    }
  } else {
    // Bench seat (front 3-place bench or rear 3-place bench): subtle sculpted center dividers + headrests
    if (detailed && width > 0.9) {
      const armProfile: OutlinePoint[] = [
        [backU0 - 0.018, cushionTop + 0.04],
        [backU0 + 0.04, cushionTop + 0.04],
        [backU1 + 0.018, backTop * 0.68],
        [backU1 - 0.03, backTop * 0.68],
      ];
      out.upholstery.push(prism(socket, x, Math.min(0.22, width * 0.18), armProfile));
    }
    if (lod < 2 && headH > 0.09) {
      if (width > 0.9) {
        const hrW = Math.min(0.21, width * 0.18);
        const hrX = width * 0.32;
        buildHeadrest(socket, x + hrX, hrW, backU1 + 0.015, backTop - 0.02, headH * 0.86, rodSegments, lod, out);
        buildHeadrest(socket, x - hrX, hrW, backU1 + 0.015, backTop - 0.02, headH * 0.86, rodSegments, lod, out);
        // 3rd center headrest for 3-abreast bench (front bench in 6-seat 3+3 mode or rear 3-seat bench)
        buildHeadrest(socket, x, hrW * 0.88, backU1 + 0.015, backTop - 0.022, headH * 0.74, rodSegments, lod, out);
      } else {
        buildHeadrest(socket, x, width * 0.46, backU1 + 0.015, backTop - 0.02, headH * 0.86, rodSegments, lod, out);
      }
    }
  }
}

export function buildSeating(context: BuildContext, sockets: readonly SeatSocket[]): ModuleBuildOutput {
  const style = readString(context.parameters, 'seating.frontStyle');
  const upholstery = readString(context.parameters, 'seating.upholstery');
  const color = readString(context.parameters, 'seating.color');
  const seed = deriveComponentSeed(context, SEATING_MODULE_ID, SEATING_MODULE_VERSION, 'upholstery');
  const rodSegments = resolveSegments(context, 10, 6);
  const meshes: SeatMeshes = { upholstery: [], frame: [], hardware: [] };
  const frontSockets = sockets.filter((s) => s.row === 'front');
  const rearSockets = sockets.filter((s) => s.row === 'rear');

  if (style === 'bench' && frontSockets.length > 1) {
    // Merge front left & right sockets into a single continuous 3-passenger front bench (3+3 = 6 seats total)
    const first = frontSockets[0]!;
    const minX = Math.min(...frontSockets.map((s) => s.origin[0] - s.width * 0.5));
    const maxX = Math.max(...frontSockets.map((s) => s.origin[0] + s.width * 0.5));
    const mergedFrontBench: SeatSocket = {
      id: first.id,
      row: 'front',
      origin: [(minX + maxX) * 0.5, first.origin[1], first.origin[2]],
      forward: first.forward,
      width: maxX - minX,
      depth: first.depth,
      maxHeight: first.maxHeight,
    };
    buildSeat(mergedFrontBench, 'bench', context.lod, rodSegments, meshes);
  } else {
    for (const socket of frontSockets) {
      buildSeat(socket, style, context.lod, rodSegments, meshes);
    }
  }

  for (const socket of rearSockets) {
    buildSeat(socket, 'bench', context.lod, rodSegments, meshes);
  }

  if (meshes.upholstery.length === 0) {
    return { parts: [], pivots: [], lightChannels: [], occupiedSocketIds: [], groundContacts: [] };
  }
  const upholsteryMat =
    upholstery === 'fabric'
      ? createMaterial(context, { preset: 'seat-fabric', textureSeed: seed, color, textureScaleMeters: 0.38, agingScale: 0.3 })
      : createMaterial(context, { preset: 'seat-leather', textureSeed: seed, color, textureScaleMeters: 0.38, agingScale: 0.3, variant: upholstery });
  const frameMat = createMaterial(context, { preset: 'interior-plastic', textureSeed: seed + 13, color: '#1b1d22', agingScale: 0.15 });
  const hardwareMat = createMaterial(context, { preset: 'chrome', textureSeed: seed + 29, agingScale: 0.1 });

  const parts: AddPartInput[] = [
    { partId: 'seating.seats', label: 'Bancos', ownerModule: SEATING_MODULE_ID, tags: ['seat', 'interior'], materialSlot: 'upholstery', material: upholsteryMat, mesh: mergeMeshes(meshes.upholstery) },
  ];
  if (meshes.frame.length > 0) {
    parts.push({
      partId: 'seating.frame', label: 'Estrutura dos bancos', ownerModule: SEATING_MODULE_ID, tags: ['seat', 'interior'],
      materialSlot: 'seat-frame', material: frameMat, mesh: mergeMeshes(meshes.frame),
    });
  }
  if (meshes.hardware.length > 0) {
    parts.push({
      partId: 'seating.hardware', label: 'Hastes dos encostos', ownerModule: SEATING_MODULE_ID, tags: ['seat', 'interior'],
      materialSlot: 'seat-hardware', material: hardwareMat, mesh: mergeMeshes(meshes.hardware),
    });
  }
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: sockets.map((s) => s.id), groundContacts: [] };
}
