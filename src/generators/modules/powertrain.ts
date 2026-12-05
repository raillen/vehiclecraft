// Geometry of capability module `powertrain` (docs/vehicles/modules/powertrain.md): exhaust tips and the
// charging-port door. Engines, motors and batteries are not modeled (no interior in this slice).
import { mergeMeshes, rotateMeshEulerXYZ, translateMesh } from '../../core/geometry/mesh-math';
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
import { buildLatheMesh } from '../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, roundedRectOutline } from '../shared/panel';

const LAYOUT_SLOTS: Readonly<Record<string, readonly ExhaustSocket['slot'][]>> = {
  single: ['right'],
  'dual-side': ['left', 'right'],
  'center-twin': ['center'],
  'quad-sport': ['left', 'right'],
  'jdm-angled': ['right'],
};

function buildTip(
  socket: ExhaustSocket,
  diameter: number,
  lateralOffset: number,
  segments: number,
  style: 'standard' | 'jdm' = 'standard',
): MeshData {
  const outer = (diameter / 2) * (style === 'jdm' ? 1.28 : 1);
  const barrelR = outer * (style === 'jdm' ? 1.32 : 1.06);
  const inner = outer * 0.8;
  const length = style === 'jdm' ? 0.145 : 0.115;
  // Along +x = outflow: recessed muffler barrel, tapered neck, rolled outer tip lip, and deep inner bore.
  const tube = buildLatheMesh({
    profile: [
      [-0.04, barrelR * 0.65],
      [0, barrelR],
      [length * 0.42, barrelR],
      [length * 0.48, outer],
      [length * 0.96, outer],
      [length, outer * 0.93],
      [length * 0.98, inner],
      [length * 0.12, inner],
      [length * 0.12, 0.002],
    ],
    segments,
  });
  const baseYaw = Math.atan2(-socket.direction[2], socket.direction[0]);
  const yaw = style === 'jdm' ? baseYaw - 0.14 : baseYaw;
  const pitch = style === 'jdm' ? 0.06 : 0;
  const oriented = rotateMeshEulerXYZ(tube, 0, yaw, pitch);
  return translateMesh(
    oriented,
    socket.position[0] + lateralOffset,
    socket.position[1],
    socket.position[2] - length * 0.42 * Math.sign(socket.direction[2]),
  );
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
    const segments = resolveSegments(context, 20, 6);
    const tips: MeshData[] = [];
    for (const slot of LAYOUT_SLOTS[layout] ?? []) {
      const socket = exhaustSockets.find((candidate) => candidate.slot === slot);
      if (!socket) continue;
      if (slot === 'center') {
        tips.push(buildTip(socket, diameter, -diameter * 0.68, segments), buildTip(socket, diameter, diameter * 0.68, segments));
      } else if (layout === 'quad-sport') {
        const quadD = Math.min(diameter, 0.068);
        tips.push(
          buildTip(socket, quadD, -quadD * 0.62, segments),
          buildTip(socket, quadD, quadD * 0.62, segments),
        );
      } else if (layout === 'jdm-angled') {
        tips.push(buildTip(socket, diameter, 0, segments, 'jdm'));
      } else {
        tips.push(buildTip(socket, diameter, 0, segments));
      }
      occupied.push(socket.id);
    }
    if (tips.length > 0) {
      parts.push({
        partId: 'powertrain.exhaust', label: 'Ponteiras de escapamento', ownerModule: POWERTRAIN_MODULE_ID, tags: ['exhaust'],
        materialSlot: 'exhaust', material: createMaterial(context, { preset: layout === 'single' ? 'metal-dark' : 'chrome', textureSeed: seed('exhaust'), variant: 'heat-tint' }),
        mesh: mergeMeshes(tips),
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
      material: createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('motor'), color: '#8c9196', agingScale: 1 }), mesh: engine.metal,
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
