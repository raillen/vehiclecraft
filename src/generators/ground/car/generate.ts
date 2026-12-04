// Generator of ground.car v2. Builds the body (with movable panels and hollow window openings), offers
// typed sockets to the six composed modules and assembles everything with pivots, light channels and clips.
import { relativeToOrigin } from '../../../core/geometry/mesh-math';
import type { AssetLod, AssetRecipe, AssetResult, Diagnostic, SocketKind, SocketRecord, VectorTuple } from '../../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID, CAR_GENERATOR_VERSION, CAR_MODULES, computeCarLayout, type CarLayout } from '../../../model/families/ground/car';
import type { LampSocket } from '../../../model/modules/lights';
import type { ChargePortSocket, EngineBaySocket, ExhaustSocket, FuelPortSocket } from '../../../model/modules/powertrain';
import type { SeatSocket } from '../../../model/modules/seating';
import type { AxleSocket } from '../../../model/modules/wheel-set';
import { buildGlazing } from '../../modules/glazing';
import { buildLights } from '../../modules/lights';
import { buildPowertrain } from '../../modules/powertrain';
import { buildSeating } from '../../modules/seating';
import { buildWheelSet } from '../../modules/wheel-set';
import { createAssemblyBuilder, type AddPartInput } from '../../shared/assembly';
import {
  createBuildContext,
  createMaterial,
  createPaintMaterial,
  deriveComponentSeed,
  resolveSegments,
  type BuildContext,
  type ModuleBuildOutput,
} from '../../shared/build-context';
import { buildCarBody, type BodyResolution } from './body';
import {
  BUMPER_BOTTOM_OFFSET,
  BUMPER_HEIGHT,
  BUMPER_PROUD,
  buildBumpers,
  buildCladding,
  buildDoorHandle,
  buildExteriorAccents,
  buildGrille,
  buildMirror,
  buildPlates,
  buildRoofCap,
  buildRoofRails,
  buildSpoiler,
  buildWheelLiners,
  computeFascia,
} from './details';
import { buildDoorCard, buildInterior } from './interior';
import { greenhouseSideX, halfWidthAt, lowerTopAt } from './sections';

/** Triangle budgets per LOD (docs/vehicles/families/ground.car.md §8). */
export const CAR_TRIANGLE_BUDGET: Readonly<Record<AssetLod, number>> = { 0: 36000, 1: 18000, 2: 9000 };

const OWNER = CAR_FAMILY_ID;

function resolveBodyResolution(context: BuildContext): BodyResolution {
  return {
    lengthStations: resolveSegments(context, 42, 10),
    archStations: resolveSegments(context, 14, 4),
    cornerStations: resolveSegments(context, 8, 2),
    arcSegments: resolveSegments(context, 4, 1),
    cabinStations: resolveSegments(context, 8, 2),
    panelStations: resolveSegments(context, 10, 3),
  };
}

interface CarSockets {
  readonly axles: readonly AxleSocket[];
  readonly lamps: readonly LampSocket[];
  readonly exhausts: readonly ExhaustSocket[];
  readonly chargePort: ChargePortSocket;
  readonly fuelPort: FuelPortSocket;
  readonly engineBay: EngineBaySocket;
  readonly seats: readonly SeatSocket[];
}

function offerSockets(layout: CarLayout, tumblehome: number): CarSockets {
  const fascia = computeFascia(layout);
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT;
  const fogY = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT * 0.34;
  const lamps: LampSocket[] = [];
  for (const [side, sign] of [['left', 1], ['right', -1]] as const) {
    lamps.push({
      id: `lamp.head.${side}`, role: 'headlamp', side,
      position: [sign * fascia.lampCenterX, fascia.lampCenterY, layout.zNose - 0.008],
      normal: [sign * 0.08, 0.02, 0.996],
      up: [0, 1, 0],
      maxWidth: fascia.lampMaxWidth, maxHeight: fascia.lampMaxHeight,
    });
    if (layout.bed) {
      const wall = layout.bed.wall;
      lamps.push({
        id: `lamp.tail.${side}`, role: 'taillamp', side,
        position: [sign * (tailHalf - wall / 2), (layout.bed.yFloor + layout.bed.yRail) / 2 + 0.03, layout.zTail], normal: [0, 0, -1], up: [0, 1, 0],
        maxWidth: wall - 0.025, maxHeight: Math.max(0.08, layout.bed.yRail - layout.bed.yFloor - 0.08),
      });
    } else {
      const maxWidth = Math.min(0.38, tailHalf * 0.48);
      const tailTop = lowerTopAt(layout, layout.zTail);
      const maxHeight = Math.max(0.085, Math.min(0.145, tailTop - bumperTop - 0.06));
      lamps.push({
        id: `lamp.tail.${side}`, role: 'taillamp', side,
        position: [sign * (tailHalf - maxWidth * 0.52 - 0.012), tailTop - maxHeight * 0.55 - 0.028, layout.zTail + 0.004],
        normal: [sign * 0.07, 0.01, -0.997],
        up: [0, 1, 0],
        maxWidth, maxHeight,
      });
    }
    lamps.push({
      id: `lamp.fog.${side}`, role: 'fog', side,
      position: [sign * (fascia.halfWidth - 0.14), fogY, layout.zNose + BUMPER_PROUD - 0.006],
      normal: [sign * 0.12, 0, 0.99],
      up: [0, 1, 0],
      maxWidth: 0.088, maxHeight: 0.056,
    });
  }
  const exhaustY = layout.yFloor + 0.05;
  const exhaustZ = layout.zTail - 0.025;
  const portZ = layout.zRearAxle + 0.02;
  const portY = layout.yBelt - 0.13;
  const bayFloor = layout.yFloor + 0.16;
  const bayFrontZ = Math.max(layout.zCowl + 0.18, layout.zHoodEnd - 0.08);
  const bayTop = Math.max(bayFloor + 0.16, Math.min(lowerTopAt(layout, bayFrontZ) - 0.1, layout.yHoodFront - 0.06, layout.yBelt - 0.18));
  const bayMid = (layout.zCowl + 0.02 + bayFrontZ) / 2;

  // Seats: front row ahead of the B pillar; rear bench only when there is cabin behind it.
  const floorY = layout.yFloor + 0.11;
  const seatWidth = Math.min(0.52, (layout.halfWidth - 0.14) * 0.88);
  const seatHeight = layout.yRoof - floorY - 0.07;
  const frontZ = layout.zBPillar + 0.34;
  const seats: SeatSocket[] = [-1, 1].map((sign) => ({
    id: `seat.front.${sign === 1 ? 'left' : 'right'}`, row: 'front', origin: [sign * (seatWidth / 2 + 0.085), floorY, frontZ] as VectorTuple,
    forward: [0, 0, 1], width: seatWidth, depth: 0.52, maxHeight: seatHeight,
  }));
  const rearZ = layout.zBPillar - 0.42;
  const cabinRear = layout.rearOpening === 'hatch' ? layout.zTail + 0.25 : layout.zCabinRearBase;
  if (rearZ - 0.3 > cabinRear && !(layout.bed && layout.sideDoorCount === 2)) {
    seats.push({ id: 'seat.rear', row: 'rear', origin: [0, floorY, rearZ], forward: [0, 0, 1], width: (greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.11) * 2, depth: 0.5, maxHeight: seatHeight - 0.03 });
  }

  return {
    axles: [
      { id: 'front', positionZ: layout.zFrontAxle, halfTrack: layout.halfTrack, steerable: true, maxSteerDegrees: 35 },
      { id: 'rear', positionZ: layout.zRearAxle, halfTrack: layout.halfTrack, steerable: false, maxSteerDegrees: 0 },
    ],
    lamps,
    exhausts: [
      { id: 'exhaust.left', slot: 'left', position: [tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
      { id: 'exhaust.center', slot: 'center', position: [0, exhaustY, exhaustZ], direction: [0, 0, -1] },
      { id: 'exhaust.right', slot: 'right', position: [-tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
    ],
    chargePort: { id: 'charge-port', position: [halfWidthAt(layout, portZ, 0) + 0.001, portY, portZ], normal: [1, 0, 0], up: [0, 1, 0] },
    fuelPort: { id: 'fuel-port', position: [-(halfWidthAt(layout, portZ, 0) + 0.001), portY, portZ], normal: [-1, 0, 0], up: [0, 1, 0] },
    engineBay: {
      id: 'engine-bay', origin: [0, bayFloor, bayMid], width: (halfWidthAt(layout, bayMid, 0) - 0.15) * 2,
      length: layout.zHoodEnd - layout.zCowl - 0.1, height: Math.max(0.2, bayTop - bayFloor),
    },
    seats,
  };
}

function socketRecords(kind: SocketKind, consumer: string, offers: readonly { id: string; position: VectorTuple; normal: VectorTuple }[], output: ModuleBuildOutput): SocketRecord[] {
  return offers.map((offer) => ({
    id: offer.id, kind, provider: OWNER, consumer, position: offer.position, normal: offer.normal,
    occupied: output.occupiedSocketIds.includes(offer.id),
  }));
}

function bumperMaterial(context: BuildContext, style: string, seed: number) {
  if (style === 'body-color') return createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed, zone: 'lower' });
  if (style === 'chrome') return createMaterial(context, { preset: 'chrome', textureSeed: seed });
  return createMaterial(context, { preset: 'plastic-trim', textureSeed: seed, color: context.palette.trim });
}

function centerOf(corners: readonly VectorTuple[]): VectorTuple {
  const sum = corners.reduce<[number, number, number]>((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0]);
  return [sum[0] / corners.length, sum[1] / corners.length, sum[2] / corners.length];
}

export function generateCarAsset(recipe: AssetRecipe, extraDiagnostics: readonly Diagnostic[] = []): AssetResult {
  const context = createBuildContext(recipe);
  const p = recipe.parameters;
  const layout = computeCarLayout(p);
  const tumblehome = readNumber(p, 'car.tumblehomeRatio');
  const flare = readNumber(p, 'car.archFlareMeters');
  const twoTone = readBoolean(p, 'car.twoToneRoof');
  const seed = (component: string): number => deriveComponentSeed(context, OWNER, CAR_GENERATOR_VERSION, component);
  const paintSeed = seed('paint');
  const trim = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('trim'), color: context.palette.trim });
  const glossBlack = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('pillar-trim'), color: '#111318', agingScale: 0.15 });
  const assembly = createAssemblyBuilder();
  const add = (part: AddPartInput): void => assembly.addPart(part);

  // ---- Body, movable panels and hollow window apertures ----
  const body = buildCarBody(
    layout, tumblehome, flare, resolveBodyResolution(context),
    {
      lower: createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'lower' }),
      upper: createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'upper' }),
      inner: createMaterial(context, { preset: 'interior-plastic', textureSeed: seed('inner'), color: '#2b2d31', agingScale: 0.2 }),
      jamb: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('jamb'), agingScale: 0 }),
      pillarTrim: glossBlack,
    },
    readString(p, 'car.sunroof'),
    layout.yRoof + (twoTone ? 0.006 : 0.002),
  );
  body.parts.forEach(add);
  for (const { pivot, groups } of body.pivots) assembly.addPivot(pivot, groups);
  const attachTo = (group: string, part: Omit<AddPartInput, 'position' | 'attachGroup'>): AddPartInput => {
    const origin = body.groupOrigins.get(group) ?? [0, 0, 0];
    return { ...part, mesh: relativeToOrigin(part.mesh, origin), position: origin, attachGroup: group };
  };

  // ---- Bumpers, grille, liners, cladding ----
  const bumpers = buildBumpers(layout, resolveSegments(context, 6, 2));
  add({ partId: 'body.bumpers', label: 'Para-choques', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'bumper', material: bumperMaterial(context, readString(p, 'car.bumperStyle'), seed('bumper')), mesh: bumpers.shells });
  add({ partId: 'body.bumper-intakes', label: 'Entradas de ar e difusor', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'trim', material: trim, mesh: bumpers.intakes });
  const grilleStyle = readString(p, 'car.grilleStyle');
  const grille = buildGrille(layout, computeFascia(layout), grilleStyle);
  add({ partId: 'grille.frame', label: 'Moldura da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'trim', material: trim, mesh: grille.frame });
  add({
    partId: 'grille.insert', label: 'Grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille',
    material:
      grilleStyle === 'closed'
        ? createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false })
        : grilleStyle === 'mesh'
          ? createMaterial(context, { preset: 'grille-mesh', textureSeed: seed('grille'), textureScaleMeters: 0.25 })
          : createMaterial(context, { preset: 'interior-dark', textureSeed: seed('grille') }),
    mesh: grille.insert,
  });
  if (grille.bar) {
    add({
      partId: 'grille.bars', label: 'Frisos e emblema', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-bars',
      material: grilleStyle === 'bar' || grilleStyle === 'mesh' || grilleStyle === 'closed' ? createMaterial(context, { preset: 'chrome', textureSeed: seed('grille-bar') }) : trim,
      mesh: grille.bar,
    });
  }
  add({
    partId: 'body.wheel-liners', label: 'Caixas de roda', ownerModule: OWNER, tags: ['body', 'liner'], materialSlot: 'liner',
    material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('liner'), color: '#121314' }), mesh: buildWheelLiners(layout, resolveSegments(context, 24, 4)),
  });
  const cladding = buildCladding(layout, flare, readString(p, 'car.cladding'), resolveSegments(context, 14, 4));
  if (cladding) add({ partId: 'body.cladding', label: 'Proteções laterais', ownerModule: OWNER, tags: ['cladding'], materialSlot: 'trim', material: trim, mesh: cladding });
  if (context.lod < 2) {
    add({ partId: 'body.accents', label: 'Limpadores e antena', ownerModule: OWNER, tags: ['trim'], materialSlot: 'trim', material: glossBlack, mesh: buildExteriorAccents(layout, tumblehome) });
  }

  // ---- Doors: handles, inner door cards, and mirrors ride on the doors ----
  const handleStyle = readString(p, 'car.handleStyle');
  const mirrorsOn = readBoolean(p, 'car.mirrors');
  const detailPaint = createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false });
  const cabinPlastic = createMaterial(context, { preset: 'interior-plastic', textureSeed: seed('cabin'), color: '#222429', agingScale: 0.2 });
  for (const door of layout.doors) {
    const handle = buildDoorHandle(layout, door, handleStyle);
    add(attachTo(door.id, { partId: `${door.id}.handle`, label: 'Maçaneta', ownerModule: OWNER, tags: ['door', 'handle'], materialSlot: 'handle', material: handleStyle === 'flush' ? trim : detailPaint, mesh: handle.handle }));
    add(attachTo(door.id, { partId: `${door.id}.handle-recess`, label: 'Concha da maçaneta', ownerModule: OWNER, tags: ['door'], materialSlot: 'trim', material: trim, mesh: handle.recess }));
    if (context.lod < 2) {
      add(attachTo(door.id, { partId: `${door.id}.card`, label: 'Forro de porta', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior', material: cabinPlastic, mesh: buildDoorCard(layout, door) }));
    }
    if (mirrorsOn && door.row === 'front') {
      const mirror = buildMirror(layout, tumblehome, door, readString(p, 'car.mirrorStyle'));
      add(attachTo(door.id, { partId: `${door.id}.mirror`, label: 'Retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'paint', material: detailPaint, mesh: mirror.housing }));
      add(attachTo(door.id, { partId: `${door.id}.mirror-glass`, label: 'Espelho', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'mirror-glass', material: createMaterial(context, { preset: 'chrome', textureSeed: seed('mirror-glass'), agingScale: 0.2 }), mesh: mirror.glass }));
      add(attachTo(door.id, { partId: `${door.id}.mirror-stalk`, label: 'Base do retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'trim', material: glossBlack, mesh: mirror.stalk }));
    }
  }

  // ---- Roof extras, spoiler, plates ----
  if (twoTone) {
    add({ partId: 'body.roof-cap', label: 'Teto', ownerModule: OWNER, tags: ['body', 'roof'], materialSlot: 'paint-secondary', material: createPaintMaterial(context, { color: context.palette.secondary, textureSeed: paintSeed, zone: 'detail', applyWrap: false }), mesh: buildRoofCap(layout, tumblehome) });
  }
  if (readBoolean(p, 'car.roofRails')) add({ partId: 'body.roof-rails', label: 'Rack de teto', ownerModule: OWNER, tags: ['roof-rails'], materialSlot: 'trim', material: trim, mesh: buildRoofRails(layout, tumblehome) });
  const spoiler = buildSpoiler(layout, tumblehome, readString(p, 'car.spoiler'));
  if (spoiler) {
    const part = { partId: 'body.spoiler', label: 'Aerofólio', ownerModule: OWNER, tags: ['spoiler'], materialSlot: 'paint', material: detailPaint, mesh: spoiler.mesh };
    add(spoiler.attach && body.groupOrigins.has(spoiler.attach) ? attachTo(spoiler.attach, part) : part);
  }
  if (readBoolean(p, 'car.licensePlates')) {
    const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT;
    const rearCenter: VectorTuple = layout.bed
      ? [0, layout.yFloor + BUMPER_BOTTOM_OFFSET + 0.105, layout.zTail - BUMPER_PROUD + 0.002]
      : [0, bumperTop + 0.095, layout.zTail - 0.002];
    const plates = buildPlates(layout, rearCenter);
    const plateMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate'), color: '#f1f1ec' });
    const bandMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate-band'), color: '#1c3f94' });
    add({ partId: 'body.plate-front', label: 'Placa dianteira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.front.plate });
    add({ partId: 'body.plate-front-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.front.band });
    const rearPlate = { partId: 'body.plate-rear', label: 'Placa traseira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.rear.plate };
    const rearBand = { partId: 'body.plate-rear-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.rear.band };
    const onHatch = layout.rearOpening === 'hatch' && body.groupOrigins.has('hatch');
    add(onHatch ? attachTo('hatch', rearPlate) : rearPlate);
    add(onHatch ? attachTo('hatch', rearBand) : rearBand);
  }

  // ---- Interior ----
  const interior = buildInterior(layout, tumblehome, resolveSegments(context, 24, 8));
  add({ partId: 'interior.carpet', label: 'Carpete', ownerModule: OWNER, tags: ['interior'], materialSlot: 'carpet', material: createMaterial(context, { preset: 'seat-fabric', textureSeed: seed('carpet'), color: '#1a1c20', agingScale: 0.4 }), mesh: interior.carpet });
  add({ partId: 'interior.trim', label: 'Acabamento interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: cabinPlastic, mesh: interior.trim });
  add({ partId: 'interior.dashboard', label: 'Painel e console', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard', material: cabinPlastic, mesh: interior.dashboard });
  add({
    partId: 'interior.screens', label: 'Telas do painel', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard-screen',
    material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('screens'), color: '#101c2c', emissiveColor: '#2a6898', emissiveIntensity: 0.35, agingScale: 0 }),
    mesh: interior.screens,
  });
  add({ partId: 'interior.steering-wheel', label: 'Volante', ownerModule: OWNER, tags: ['interior', 'steering'], materialSlot: 'steering', material: createMaterial(context, { preset: 'seat-leather', textureSeed: seed('steering'), color: '#141518', variant: 'leather' }), mesh: interior.steeringWheel });
  add({ partId: 'interior.bays', label: 'Cofre e porta-malas', ownerModule: OWNER, tags: ['interior', 'bay'], materialSlot: 'jamb', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('bay'), agingScale: 0.6 }), mesh: interior.bays });

  // ---- Modules ----
  const sockets = offerSockets(layout, tumblehome);
  const wheels = buildWheelSet(context, sockets.axles);
  const lights = buildLights(context, sockets.lamps);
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
    ...socketRecords('lamp', 'lights', sockets.lamps, lights),
    ...socketRecords('aperture', 'glazing', body.apertures.map((aperture) => ({ id: aperture.id, position: centerOf(aperture.corners), normal: aperture.normal })), glazing),
    ...socketRecords('exhaust', 'powertrain', sockets.exhausts.map((socket) => ({ id: socket.id, position: socket.position, normal: socket.direction })), powertrain),
    ...socketRecords('charge-port', 'powertrain', [sockets.chargePort], powertrain),
    ...socketRecords('fuel-port', 'powertrain', [sockets.fuelPort], powertrain),
    ...socketRecords('seat', 'seating', sockets.seats.map((seat) => ({ id: seat.id, position: seat.origin, normal: seat.forward })), seating),
  ];
  for (const record of records) assembly.addSocket(record);

  return assembly.finalize({
    recipe,
    diagnostics: extraDiagnostics,
    modules: CAR_MODULES.map((module) => ({ id: module.id, version: module.version })).concat({ id: CAR_FAMILY_ID, version: CAR_GENERATOR_VERSION }),
    triangleBudget: CAR_TRIANGLE_BUDGET[recipe.lod],
    pivotAnchors: { 'ground-center': [0, 0, 0], 'rear-axle': [0, 0, layout.zRearAxle] },
  });
}
