// Composes the capability modules (wheels, lights, glazing, powertrain, seating) onto the finished body: each one is
// built against the sockets the car offers, its parts go through the same sink as the body's, and every socket it
// consumes is recorded on the assembly.
import type { Diagnostic, SocketRecord, VectorTuple } from '../../../model/assets/contract';
import type { CarLayout } from '../../../model/families/ground/car';
import { tailLampProfile, type LampSocket } from '../../../model/modules/lights';
import { buildGlazing } from '../../modules/glazing';
import { buildLights } from '../../modules/lights';
import { buildPowertrain } from '../../modules/powertrain';
import { buildSeating } from '../../modules/seating';
import { buildWheelSet } from '../../modules/wheel-set';
import type { AddPartInput, AssemblyBuilder } from '../../shared/assembly';
import type { BuildContext } from '../../shared/build-context';
import { createSurfaceFrame } from '../../shared/panel';
import { createHeightField, type ShellMesh } from '../../shared/surface-probe';
import type { BodyBuild } from './body';
import { computeFascia } from './details';
import { centerOf, socketRecords, type CarSockets } from './sockets';

export interface CarModuleInputs {
  readonly context: BuildContext;
  readonly layout: CarLayout;
  readonly body: BodyBuild;
  readonly sockets: CarSockets;
  readonly assembly: AssemblyBuilder;
  readonly add: (part: AddPartInput) => void;
  /** Uncut body shells; complete only once every body feature has been added. */
  readonly bodyShells: readonly ShellMesh[];
}

/** Flush lamps read the body around them so their lens and housing follow its curvature. */
function probeLampSockets({ body, sockets, bodyShells }: CarModuleInputs): LampSocket[] {
  return sockets.lamps.map((socket): LampSocket => {
    if (!socket.flush) return socket;
    // The rear bar lies on the lid's flat rear panel (the plane of the tail): there is no curvature to probe.
    if (socket.role === 'tail-bar') return { ...socket, surface: () => 0, ...(socket.attachGroup && body.groupOrigins.has(socket.attachGroup) ? { attachOrigin: body.groupOrigins.get(socket.attachGroup) as VectorTuple } : {}) };
    const frame = createSurfaceFrame(socket.position, socket.normal, socket.up);
    const reachU = socket.maxWidth / 2 + 0.06;
    const reachV = socket.maxHeight / 2 + 0.06;
    const surface = createHeightField(bodyShells, frame, { uMin: -reachU, uMax: reachU, vMin: -reachV, vMax: reachV, wMin: -0.2, wMax: 0.2 });
    if (!socket.retract) return { ...socket, surface };
    // The pop-up pocket probe reaches past the opening: the pod checks it clears the body ahead when open.
    const mount = socket.retract;
    const span = (axis: 0 | 1): number => Math.max(...mount.outline.map((point) => Math.abs(point[axis])));
    const pocketFrame = createSurfaceFrame(mount.position, mount.normal, mount.forward);
    const pocketSurface = createHeightField(bodyShells, pocketFrame, { uMin: -span(0) - 0.08, uMax: span(0) + 0.08, vMin: -span(1) - 0.12, vMax: span(1) + 0.3, wMin: -0.3, wMax: 0.25 });
    return { ...socket, surface, retract: { ...mount, surface: pocketSurface } };
  });
}

/** Warnings for features that did not fit the body (their rest of the car is unaffected). */
function noRoomDiagnostics(layout: CarLayout, sockets: CarSockets): Diagnostic[] {
  const noRoom: Diagnostic[] = layout.lightBarFront && !computeFascia(layout).lightBar
    ? [{
        code: 'CAR_LIGHT_BAR_NO_ROOM',
        severity: 'warning',
        path: 'parameters.lights.lightBarFront',
        message: 'A barra de luz dianteira não coube: entre o para-choque e o capô sobra pouco espaço, e a grade ficaria com menos de 6 cm de altura.',
        hint: 'Aumente a altura do carro ou o comprimento do capô, use um para-choque mais baixo, ou desligue a barra.',
        relatedPaths: ['lights.lightBarFront', 'car.heightMeters', 'car.frontBumperLengthMm'],
      }]
    : [];
  const noTailBarRoom: Diagnostic[] = tailLampProfile(layout.taillampShape).connected && layout.rearOpening !== 'tailgate' && !sockets.lamps.some((socket) => socket.role === 'tail-bar')
    ? [{
        code: 'CAR_TAIL_BAR_NO_ROOM',
        severity: 'warning',
        path: 'parameters.lights.taillampShape',
        message: 'A barra traseira não coube: entre a placa e o topo da traseira sobra menos de 7 cm, e a faixa de LED cruzaria a placa. Só as duas lanternas de canto foram desenhadas.',
        hint: 'Escolha outro formato de lanterna, aumente a altura do carro ou use um para-choque mais baixo na traseira.',
        relatedPaths: ['lights.taillampShape', 'car.heightMeters', 'car.licensePlates'],
      }]
    : [];
  return [...noRoom, ...noTailBarRoom];
}

/** Builds the five modules, adds their parts, pivots, light channels, ground contacts and socket records; returns the car's own "no room" warnings. */
export function assembleCarModules(inputs: CarModuleInputs): Diagnostic[] {
  const { context, layout, body, sockets, assembly, add } = inputs;
  const wheels = buildWheelSet(context, sockets.axles);
  const lampSockets = probeLampSockets(inputs);
  const lights = buildLights(context, lampSockets);
  const glazing = buildGlazing(context, body.apertures);
  const powertrain = buildPowertrain(context, { exhausts: sockets.exhausts, chargePort: sockets.chargePort, fuelPort: sockets.fuelPort, engineBay: sockets.engineBay });
  const seating = buildSeating(context, sockets.seats);
  for (const output of [wheels, lights, glazing, powertrain, seating]) {
    output.parts.forEach(add);
    for (const pivot of output.pivots) assembly.addPivot(pivot);
    for (const channel of output.lightChannels) assembly.addLightChannel(channel);
    for (const contact of output.groundContacts) assembly.addGroundContact(contact);
  }

  const records: SocketRecord[] = [
    ...socketRecords('axle', 'wheel-set', sockets.axles.map((axle) => ({ id: axle.id, position: [0, layout.wheel.tireRadius, axle.positionZ], normal: [0, -1, 0] })), wheels),
    ...socketRecords('lamp', 'lights', lampSockets, lights),
    ...socketRecords('aperture', 'glazing', body.apertures.map((aperture) => ({ id: aperture.id, position: centerOf(aperture.corners), normal: aperture.normal })), glazing),
    ...socketRecords('exhaust', 'powertrain', sockets.exhausts.map((socket) => ({ id: socket.id, position: socket.position, normal: socket.direction })), powertrain),
    ...socketRecords('charge-port', 'powertrain', [sockets.chargePort], powertrain),
    ...socketRecords('fuel-port', 'powertrain', [sockets.fuelPort], powertrain),
    ...socketRecords('seat', 'seating', sockets.seats.map((seat) => ({ id: seat.id, position: seat.origin, normal: seat.forward })), seating),
  ];
  for (const record of records) assembly.addSocket(record);
  return noRoomDiagnostics(layout, sockets);
}
