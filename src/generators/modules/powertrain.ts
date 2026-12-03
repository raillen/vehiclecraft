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
  type ExhaustSocket,
} from '../../model/modules/powertrain';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, resolveSegments, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildLatheMesh } from '../shared/lathe';
import { buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline } from '../shared/panel';

const LAYOUT_SLOTS: Readonly<Record<string, readonly ExhaustSocket['slot'][]>> = {
  single: ['right'],
  'dual-side': ['left', 'right'],
  'center-twin': ['center'],
};

function buildTip(socket: ExhaustSocket, diameter: number, lateralOffset: number, segments: number): MeshData {
  const outer = diameter / 2;
  const inner = outer * 0.82;
  const length = 0.09;
  // Along +x = outflow: outer skin, outlet lip, inner bore walked back toward the vehicle.
  const tube = buildLatheMesh({ profile: [[0, outer], [length, outer], [length, inner], [length * 0.2, inner]], segments });
  const yaw = Math.atan2(-socket.direction[2], socket.direction[0]);
  const oriented = rotateMeshEulerXYZ(tube, 0, yaw, 0);
  return translateMesh(oriented, socket.position[0] + lateralOffset, socket.position[1], socket.position[2] - length * 0.5 * Math.sign(socket.direction[2]));
}

export function buildPowertrain(
  context: BuildContext,
  exhaustSockets: readonly ExhaustSocket[],
  chargePort: ChargePortSocket | null,
): ModuleBuildOutput {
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
        tips.push(buildTip(socket, diameter, -diameter * 0.7, segments), buildTip(socket, diameter, diameter * 0.7, segments));
      } else {
        tips.push(buildTip(socket, diameter, 0, segments));
      }
      occupied.push(socket.id);
    }
    if (tips.length > 0) {
      parts.push({
        partId: 'powertrain.exhaust', label: 'Ponteiras de escapamento', ownerModule: POWERTRAIN_MODULE_ID, tags: ['exhaust'],
        materialSlot: 'exhaust', material: createMaterial(context, { preset: layout === 'single' ? 'metal-dark' : 'chrome', textureSeed: seed('exhaust') }),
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
      materialSlot: 'paint', material: createPaintMaterial(context, context.palette.primary, seed('charge-door')),
      mesh: buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.12, 0.09, 0.016, 3), frame, depth: 0.003, backOffset: 0.0005 }),
    });
    occupied.push(chargePort.id);
  }
  return { parts, pivots: [], occupiedSocketIds: occupied, groundContacts: [] };
}
