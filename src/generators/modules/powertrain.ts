// Geometry of capability module `powertrain` v4 (docs/vehicles/modules/powertrain.md): exhaust tips and the
// charging-port door. Engines, motors and batteries are not modeled (no interior in this slice).
import { createMeshBuilder, finalizeMesh, mergeMeshes, pushQuad, pushVertex, recomputeSmoothNormals, rotateMeshEulerXYZ, translateMesh } from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import {
  describePowertrainFeatures,
  POWERTRAIN_MODULE_ID,
  POWERTRAIN_MODULE_VERSION,
  type ChargePortSocket,
  type EngineBaySocket,
  type ExhaustSocket,
  type FuelPortSocket,
} from '../../model/modules/powertrain';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, resolveSegments, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, roundedRectOutline } from '../shared/panel';

const LAYOUT_SLOTS: Readonly<Record<string, readonly ExhaustSocket['slot'][]>> = {
  single: ['right'],
  'dual-side': ['left', 'right'],
  'center-twin': ['center'],
  'quad-sport': ['left', 'right'],
  'jdm-angled': ['right'],
};

/** Tip silhouette per layout: widths are relative to the diameter, `bevel` is the slope of a slanted mouth cut. */
interface TipStyle {
  readonly scale: number;
  readonly barrel: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly bevel: number;
  readonly roll: number;
  readonly step: number;
  readonly yaw: number;
  readonly pitch: number;
}

const ROUND: TipStyle = { scale: 1, barrel: 1.06, length: 0.115, width: 1, height: 1, bevel: 0, roll: 1, step: 0.8, yaw: 0, pitch: 0 };
const TIP_STYLES: Readonly<Record<string, TipStyle>> = {
  single: ROUND,
  'dual-side': { ...ROUND, bevel: 0.3 },
  'center-twin': { ...ROUND, width: 1.14, height: 0.9 },
  'quad-sport': { ...ROUND, roll: 0.8, step: 0.74 },
  'jdm-angled': { scale: 1.28, barrel: 1.32, length: 0.145, width: 1, height: 1, bevel: 0.4, roll: 1.25, step: 0.7, yaw: -0.14, pitch: 0.06 },
};

type ProfilePoint = readonly [x: number, radius: number];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface RevolveShape {
  readonly width: number;
  readonly height: number;
  readonly bevel: number;
  readonly bevelFrom: number;
  readonly bevelTo: number;
}

/**
 * Revolves a profile around +X like `buildLatheMesh` (same winding, same V along the profile for the heat tint),
 * but with an oval cross-section and a slanted mouth cut. Seam normals are averaged so no line shows.
 */
function revolveTip(profile: readonly ProfilePoint[], segments: number, shape: RevolveShape): MeshData {
  const builder = createMeshBuilder();
  const arc = [0];
  for (let i = 1; i < profile.length; i += 1) {
    const a = profile[i - 1] ?? [0, 0];
    const b = profile[i] ?? [0, 0];
    arc.push((arc[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = Math.max(1e-9, arc[arc.length - 1] ?? 1);
  for (let i = 0; i < profile.length; i += 1) {
    const [x, radius] = profile[i] ?? [0, 0];
    const weight = shape.bevel === 0 ? 0 : smoothstep(shape.bevelFrom, shape.bevelTo, x);
    for (let j = 0; j <= segments; j += 1) {
      const angle = (j / segments) * Math.PI * 2;
      const y = radius * Math.cos(angle) * shape.height;
      pushVertex(builder, x - shape.bevel * y * weight, y, radius * Math.sin(angle) * shape.width, 0, 0, 0, j / segments, (arc[i] ?? 0) / total);
    }
  }
  const ringSize = segments + 1;
  for (let i = 0; i < profile.length - 1; i += 1) {
    for (let j = 0; j < segments; j += 1) {
      const a = i * ringSize + j;
      pushQuad(builder, a, a + 1, a + ringSize + 1, a + ringSize);
    }
  }
  recomputeSmoothNormals(builder);
  for (let i = 0; i < profile.length; i += 1) {
    const first = i * ringSize * 3;
    const last = first + segments * 3;
    const nx = (builder.normals[first] ?? 0) + (builder.normals[last] ?? 0);
    const ny = (builder.normals[first + 1] ?? 0) + (builder.normals[last + 1] ?? 0);
    const nz = (builder.normals[first + 2] ?? 0) + (builder.normals[last + 2] ?? 0);
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-9) continue;
    for (const at of [first, last]) {
      builder.normals[at] = nx / length;
      builder.normals[at + 1] = ny / length;
      builder.normals[at + 2] = nz / length;
    }
  }
  return finalizeMesh(builder);
}

/**
 * One exhaust tip pointing along +x (the outflow): the metal shell (muffler barrel, collar, neck, wall with a
 * rolled lip) and a separate dark bore (inner wall, step and a closed, recessed pipe) so the mouth reads as a
 * tube with depth instead of a hollow shell. Both revolve from the same lip-inner ring, so they meet exactly.
 */
function buildTip(
  socket: ExhaustSocket,
  diameter: number,
  lateralOffset: number,
  segments: number,
  lod: number,
  style: TipStyle,
): { readonly shell: MeshData; readonly bore: MeshData } {
  const outer = (diameter / 2) * style.scale;
  const barrelR = outer * style.barrel;
  const length = style.length;
  const roll = Math.min(0.006, Math.max(0.0018, outer * 0.11 * style.roll));
  const inner = outer - 2 * roll;
  const lipX = length - roll;
  const rollSteps = lod === 0 ? 8 : 2;
  const shell: ProfilePoint[] = [[-0.04, barrelR * 0.65], [0, barrelR]];
  if (lod === 0) {
    shell.push(
      [length * 0.4, barrelR], [length * 0.5, outer],
      [length * 0.56, outer], [length * 0.567, outer * 1.05], [length * 0.63, outer * 1.05], [length * 0.637, outer],
    );
  } else {
    shell.push([length * 0.45, barrelR], [length * 0.5, outer]);
  }
  if (lod === 2) {
    shell.push([length, outer], [length, inner]);
  } else {
    // Wall folded over: skin -> rounded end -> inner skin (half circle of radius `roll`).
    for (let k = 0; k <= rollSteps; k += 1) {
      const angle = Math.PI / 2 - (Math.PI * k) / rollSteps;
      shell.push([lipX + roll * Math.cos(angle), outer - roll + roll * Math.sin(angle)]);
    }
  }
  const xa = lod === 2 ? length : lipX;
  const wallEnd = Math.max(0.03, xa - outer * 0.9);
  const pipeR = inner * style.step;
  const bore: ProfilePoint[] = lod === 0
    ? [[xa, inner], [wallEnd, inner], [wallEnd, pipeR], [Math.max(0.02, wallEnd - outer * 1.6), pipeR], [Math.max(0.02, wallEnd - outer * 1.6), 0.0005]]
    : [[xa, inner], [wallEnd, inner], [wallEnd, 0.0005]];
  const shape: RevolveShape = { width: style.width, height: style.height, bevel: style.bevel, bevelFrom: length * 0.5, bevelTo: length };
  const baseYaw = Math.atan2(-socket.direction[2], socket.direction[0]);
  const place = (mesh: MeshData): MeshData =>
    translateMesh(
      rotateMeshEulerXYZ(mesh, 0, baseYaw + style.yaw, style.pitch),
      socket.position[0] + lateralOffset,
      socket.position[1],
      socket.position[2] - length * 0.42 * Math.sign(socket.direction[2]),
    );
  return { shell: place(revolveTip(shell, segments, shape)), bore: place(revolveTip(bore, segments, shape)) };
}

export interface PowertrainSockets {
  readonly exhausts: readonly ExhaustSocket[];
  readonly chargePort: ChargePortSocket | null;
  readonly fuelPort: FuelPortSocket | null;
  readonly engineBay: EngineBaySocket | null;
}

/** Motor under the hood: engine block + head + intake (combustion), motor + inverter (electric), or both. */
function buildEngineMeshes(bay: EngineBaySocket, type: string): { metal: MeshData; plastic: MeshData; orange: MeshData | null } {
  const [cx, cy, cz] = bay.origin;
  const metal: MeshData[] = [];
  const plastic: MeshData[] = [];
  const orange: MeshData[] = [];
  const w = bay.width;
  const l = bay.length;
  const h = bay.height;
  if (type !== 'electric') {
    const blockW = Math.min(0.55, w * 0.5);
    const blockH = Math.min(0.38, h * 0.7);
    const blockZ = cz - l * 0.05;
    metal.push(buildBoxMesh([cx, cy + blockH / 2, blockZ], [blockW, blockH, Math.min(0.42, l * 0.55)]));
    metal.push(buildBoxMesh([cx, cy + blockH + 0.04, blockZ], [blockW * 0.92, 0.08, Math.min(0.38, l * 0.5)]));
    plastic.push(buildBoxMesh([cx, cy + blockH + 0.11, blockZ], [blockW * 0.7, 0.06, Math.min(0.3, l * 0.4)]));
    plastic.push(buildBoxMesh([cx - w * 0.32, cy + blockH * 0.6, cz + l * 0.2], [0.2, 0.18, 0.22]));
    plastic.push(buildBoxMesh([cx + w * 0.32, cy + blockH * 0.45, cz - l * 0.25], [0.24, 0.17, 0.16]));
  }
  if (type !== 'combustion') {
    const motorZ = type === 'electric' ? cz : cz + l * 0.28;
    metal.push(buildBoxMesh([cx, cy + 0.12, motorZ], [Math.min(0.5, w * 0.45), 0.24, 0.26]));
    plastic.push(buildBoxMesh([cx, cy + 0.3, motorZ - 0.05], [Math.min(0.42, w * 0.4), 0.1, 0.3]));
    orange.push(buildBoxMesh([cx + 0.18, cy + 0.22, motorZ - 0.18], [0.04, 0.04, 0.3]));
    orange.push(buildBoxMesh([cx - 0.18, cy + 0.22, motorZ - 0.18], [0.04, 0.04, 0.3]));
  }
  return { metal: mergeMeshes(metal), plastic: mergeMeshes(plastic), orange: orange.length > 0 ? mergeMeshes(orange) : null };
}

export function buildPowertrain(context: BuildContext, sockets: PowertrainSockets): ModuleBuildOutput {
  const exhaustSockets = sockets.exhausts;
  const chargePort = sockets.chargePort;
  const features = describePowertrainFeatures(context.parameters);
  const seed = (component: string): number => deriveComponentSeed(context, POWERTRAIN_MODULE_ID, POWERTRAIN_MODULE_VERSION, component);
  const parts: AddPartInput[] = [];
  const occupied: string[] = [];

  if (features.hasExhaust) {
    const layout = readString(context.parameters, 'powertrain.exhaustLayout');
    const diameter = readNumber(context.parameters, 'powertrain.exhaustTipDiameterMm') / 1000;
    // The finer ring count is LOD0-only: LOD1/LOD2 keep the previous 20-based count so their budget holds.
    const segments = context.lod === 0 ? resolveSegments(context, 32, 6) : resolveSegments(context, 20, 6);
    const style = TIP_STYLES[layout] ?? ROUND;
    const shells: MeshData[] = [];
    const bores: MeshData[] = [];
    const addTip = (socket: ExhaustSocket, tipDiameter: number, lateralOffset: number): void => {
      const tip = buildTip(socket, tipDiameter, lateralOffset, segments, context.lod, style);
      shells.push(tip.shell);
      bores.push(tip.bore);
    };
    for (const slot of LAYOUT_SLOTS[layout] ?? []) {
      const socket = exhaustSockets.find((candidate) => candidate.slot === slot);
      if (!socket) continue;
      if (slot === 'center') {
        addTip(socket, diameter, -diameter * 0.68);
        addTip(socket, diameter, diameter * 0.68);
      } else if (layout === 'quad-sport') {
        const quadD = Math.min(diameter, 0.068);
        addTip(socket, quadD, -quadD * 0.62);
        addTip(socket, quadD, quadD * 0.62);
      } else {
        addTip(socket, diameter, 0);
      }
      occupied.push(socket.id);
    }
    if (shells.length > 0) {
      parts.push({
        partId: 'powertrain.exhaust', label: 'Ponteiras de escapamento', ownerModule: POWERTRAIN_MODULE_ID, tags: ['exhaust'],
        materialSlot: 'exhaust', material: createMaterial(context, { preset: layout === 'single' ? 'metal-dark' : 'chrome', textureSeed: seed('exhaust'), variant: 'heat-tint' }),
        mesh: mergeMeshes(shells),
      });
      parts.push({
        partId: 'powertrain.exhaust.bore', label: 'Interior das ponteiras', ownerModule: POWERTRAIN_MODULE_ID, tags: ['exhaust'],
        materialSlot: 'exhaust-bore', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('exhaust-bore'), agingScale: 0.5 }),
        mesh: mergeMeshes(bores),
      });
    }
  }

  if (features.hasChargePort && chargePort) {
    const frame = createSurfaceFrame(chargePort.position, chargePort.normal, chargePort.up);
    parts.push({
      partId: 'powertrain.charge-port.seam', label: 'Fresta da tampa de recarga', ownerModule: POWERTRAIN_MODULE_ID, tags: ['charge-port'],
      materialSlot: 'trim', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('charge-seam'), agingScale: 0 }),
      mesh: buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.13, 0.1, 0.02, 3), frame, depth: 0.001, backOffset: 0.0005 }),
    });
    parts.push({
      partId: 'powertrain.charge-port.door', label: 'Tampa de recarga', ownerModule: POWERTRAIN_MODULE_ID, tags: ['charge-port'],
      materialSlot: 'paint', material: createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed('charge-door'), applyWrap: false }),
      mesh: buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.12, 0.09, 0.016, 3), frame, depth: 0.003, backOffset: 0.0005 }),
    });
    occupied.push(chargePort.id);
  }

  if (features.hasExhaust && sockets.fuelPort) {
    const frame = createSurfaceFrame(sockets.fuelPort.position, sockets.fuelPort.normal, sockets.fuelPort.up);
    parts.push({
      partId: 'powertrain.fuel-door.seam', label: 'Fresta da tampa de combustível', ownerModule: POWERTRAIN_MODULE_ID, tags: ['fuel-port'],
      materialSlot: 'trim', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('fuel-seam'), agingScale: 0 }),
      mesh: buildExtrudedOutlineMesh({ outline: ellipseOutline(0.135, 0.135, 16), frame, depth: 0.001, backOffset: 0.0005 }),
    });
    parts.push({
      partId: 'powertrain.fuel-door', label: 'Tampa de combustível', ownerModule: POWERTRAIN_MODULE_ID, tags: ['fuel-port'],
      materialSlot: 'paint', material: createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed('fuel-door'), applyWrap: false }),
      mesh: buildExtrudedOutlineMesh({ outline: ellipseOutline(0.125, 0.125, 16), frame, depth: 0.003, backOffset: 0.0005 }),
    });
    occupied.push(sockets.fuelPort.id);
  }

  if (sockets.engineBay) {
    const engine = buildEngineMeshes(sockets.engineBay, readString(context.parameters, 'powertrain.type'));
    parts.push({
      partId: 'powertrain.motor', label: 'Motor', ownerModule: POWERTRAIN_MODULE_ID, tags: ['engine'], materialSlot: 'engine-metal',
      material: createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('motor'), color: '#b4b8bc', agingScale: 1 }), mesh: engine.metal,
    });
    parts.push({
      partId: 'powertrain.motor-covers', label: 'Tampas do motor', ownerModule: POWERTRAIN_MODULE_ID, tags: ['engine'], materialSlot: 'engine-plastic',
      material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('motor-cover'), color: '#16171a' }), mesh: engine.plastic,
    });
    if (engine.orange) {
      parts.push({
        partId: 'powertrain.hv-cables', label: 'Cabos de alta tensão', ownerModule: POWERTRAIN_MODULE_ID, tags: ['engine'], materialSlot: 'hv-cable',
        material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('hv'), color: '#e8641a' }), mesh: engine.orange,
      });
    }
    occupied.push(sockets.engineBay.id);
  }
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: occupied, groundContacts: [] };
}
