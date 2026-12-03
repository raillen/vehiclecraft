// Generator of ground.car. Builds the body, offers typed sockets to the composed modules and assembles.
import type { AssetLod, AssetRecipe, AssetResult, Diagnostic, SocketKind, SocketRecord, VectorTuple } from '../../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../../model/assets/parameter-schema';
import {
  CAR_FAMILY_ID,
  CAR_GENERATOR_VERSION,
  CAR_MODULES,
  computeCarLayout,
  type CarLayout,
} from '../../../model/families/ground/car';
import type { ApertureSocket } from '../../../model/modules/glazing';
import type { LampSocket } from '../../../model/modules/lights';
import type { ChargePortSocket, ExhaustSocket } from '../../../model/modules/powertrain';
import type { AxleSocket } from '../../../model/modules/wheel-set';
import { buildGlazing } from '../../modules/glazing';
import { buildLights } from '../../modules/lights';
import { buildPowertrain } from '../../modules/powertrain';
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
import { buildGreenhouseMesh, buildLowerBodyMesh, computeApertures, computeCabinSplits, halfWidthAt, type BodyResolution } from './body';
import {
  BUMPER_BOTTOM_OFFSET,
  BUMPER_DEPTH,
  BUMPER_HEIGHT,
  buildBumpers,
  buildDoorTrim,
  buildGrille,
  buildMirrors,
  buildPlates,
  buildRoofCap,
  buildRoofRails,
  buildSpoiler,
  buildWheelLiners,
  computeFascia,
} from './details';

/** Triangle budgets per LOD (docs/vehicles/families/ground.car.md §LODs). */
export const CAR_TRIANGLE_BUDGET: Readonly<Record<AssetLod, number>> = { 0: 20000, 1: 10000, 2: 5000 };

function resolveBodyResolution(context: BuildContext): BodyResolution {
  return {
    lengthStations: resolveSegments(context, 40, 8),
    archStations: resolveSegments(context, 12, 3),
    cornerStations: resolveSegments(context, 6, 2),
    arcSegments: resolveSegments(context, 4, 1),
    cabinStations: resolveSegments(context, 8, 2),
  };
}

interface CarSockets {
  readonly axles: readonly AxleSocket[];
  readonly lamps: readonly LampSocket[];
  readonly apertures: readonly ApertureSocket[];
  readonly exhausts: readonly ExhaustSocket[];
  readonly chargePort: ChargePortSocket;
}

function offerSockets(layout: CarLayout, tumblehome: number, doorCount: string): CarSockets {
  const fascia = computeFascia(layout);
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT;
  const tailMaxHeight = Math.max(0.08, layout.yBelt - bumperTop - 0.1);
  const tailMaxWidth = Math.min(0.32, tailHalf * 0.5);
  const tailY = (bumperTop + 0.04 + layout.yBelt) / 2;
  const fogY = layout.yFloor + BUMPER_BOTTOM_OFFSET + BUMPER_HEIGHT * 0.45;
  const lamps: LampSocket[] = [];
  for (const [side, sign] of [['left', 1], ['right', -1]] as const) {
    lamps.push({
      id: `lamp.head.${side}`, role: 'headlamp', side,
      position: [sign * fascia.lampCenterX, fascia.lampCenterY, layout.zNose], normal: [0, 0, 1], up: [0, 1, 0],
      maxWidth: fascia.lampMaxWidth, maxHeight: fascia.lampMaxHeight,
    });
    lamps.push({
      id: `lamp.tail.${side}`, role: 'taillamp', side,
      position: [sign * (tailHalf - tailMaxWidth / 2 - 0.03), tailY, layout.zTail], normal: [0, 0, -1], up: [0, 1, 0],
      maxWidth: tailMaxWidth, maxHeight: tailMaxHeight,
    });
    lamps.push({
      id: `lamp.fog.${side}`, role: 'fog', side,
      position: [sign * (fascia.halfWidth - 0.14), fogY, layout.zNose + 0.01 + BUMPER_DEPTH / 2], normal: [0, 0, 1], up: [0, 1, 0],
      maxWidth: 0.09, maxHeight: 0.07,
    });
  }
  const exhaustY = layout.yFloor + 0.05;
  const exhaustZ = layout.zTail - 0.01 - BUMPER_DEPTH / 2;
  const exhausts: ExhaustSocket[] = [
    { id: 'exhaust.left', slot: 'left', position: [tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
    { id: 'exhaust.center', slot: 'center', position: [0, exhaustY, exhaustZ], direction: [0, 0, -1] },
    { id: 'exhaust.right', slot: 'right', position: [-tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
  ];
  const chargeZ = layout.zRearAxle + layout.archRadius + 0.2;
  return {
    axles: [
      { id: 'front', positionZ: layout.zFrontAxle, halfTrack: layout.halfTrack, steerable: true, maxSteerDegrees: 35 },
      { id: 'rear', positionZ: layout.zRearAxle, halfTrack: layout.halfTrack, steerable: false, maxSteerDegrees: 0 },
    ],
    lamps,
    apertures: computeApertures(layout, tumblehome, doorCount),
    exhausts,
    chargePort: { id: 'charge-port', position: [halfWidthAt(layout, chargeZ, 0), layout.yBelt - 0.14, chargeZ], normal: [1, 0, 0], up: [0, 1, 0] },
  };
}

function bumperMaterial(context: BuildContext, style: string, seed: number) {
  if (style === 'body-color') return createPaintMaterial(context, context.palette.primary, seed);
  if (style === 'chrome') return createMaterial(context, { preset: 'chrome', textureSeed: seed });
  return createMaterial(context, { preset: 'plastic-trim', textureSeed: seed, color: context.palette.trim });
}

function buildCarBodyParts(context: BuildContext, layout: CarLayout): AddPartInput[] {
  const p = context.parameters;
  const tumblehome = readNumber(p, 'car.tumblehomeRatio');
  const flare = readNumber(p, 'car.archFlareMeters');
  const doorCount = readString(p, 'car.doorCount');
  const resolution = resolveBodyResolution(context);
  const seed = (component: string): number => deriveComponentSeed(context, CAR_FAMILY_ID, CAR_GENERATOR_VERSION, component);
  const paint = createPaintMaterial(context, context.palette.primary, seed('paint'), 2);
  const trim = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('trim'), color: context.palette.trim });
  const owner = CAR_FAMILY_ID;
  const parts: AddPartInput[] = [
    { partId: 'body.lower', label: 'Carroceria', ownerModule: owner, tags: ['body'], materialSlot: 'paint', material: paint, mesh: buildLowerBodyMesh(layout, flare, resolution) },
    { partId: 'body.greenhouse', label: 'Cabine', ownerModule: owner, tags: ['body'], materialSlot: 'paint', material: paint, mesh: buildGreenhouseMesh(layout, tumblehome, resolution) },
    {
      partId: 'body.bumpers', label: 'Para-choques', ownerModule: owner, tags: ['bumper'], materialSlot: 'bumper',
      material: bumperMaterial(context, readString(p, 'car.bumperStyle'), seed('bumper')), mesh: buildBumpers(layout),
    },
    {
      partId: 'body.wheel-liners', label: 'Caixas de roda', ownerModule: owner, tags: ['body', 'liner'], materialSlot: 'trim',
      material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('liner'), color: '#121314' }),
      mesh: buildWheelLiners(layout, resolveSegments(context, 24, 4)),
    },
    {
      partId: 'body.door-trim', label: 'Frestas e maçanetas', ownerModule: owner, tags: ['body', 'trim'], materialSlot: 'trim',
      material: trim, mesh: buildDoorTrim(layout, computeCabinSplits(layout, doorCount)),
    },
  ];

  const grilleStyle = readString(p, 'car.grilleStyle');
  const grille = buildGrille(layout, computeFascia(layout), grilleStyle);
  parts.push({ partId: 'grille.frame', label: 'Moldura da grade', ownerModule: owner, tags: ['grille'], materialSlot: 'trim', material: trim, mesh: grille.frame });
  parts.push({
    partId: 'grille.insert', label: 'Grade', ownerModule: owner, tags: ['grille'], materialSlot: 'grille',
    material:
      grilleStyle === 'closed'
        ? createPaintMaterial(context, context.palette.primary, seed('grille'))
        : grilleStyle === 'mesh'
          ? createMaterial(context, { preset: 'grille-mesh', textureSeed: seed('grille'), textureScaleMeters: 0.25 })
          : createMaterial(context, { preset: 'interior-dark', textureSeed: seed('grille') }),
    mesh: grille.insert,
  });
  if (grille.bar) {
    parts.push({
      partId: 'grille.bars', label: 'Frisos da grade', ownerModule: owner, tags: ['grille'], materialSlot: 'grille-bars',
      material: grilleStyle === 'bar' ? createMaterial(context, { preset: 'chrome', textureSeed: seed('grille-bar') }) : trim,
      mesh: grille.bar,
    });
  }

  if (readBoolean(p, 'car.twoToneRoof')) {
    parts.push({
      partId: 'body.roof-cap', label: 'Teto', ownerModule: owner, tags: ['body', 'roof'], materialSlot: 'paint-secondary',
      material: createPaintMaterial(context, context.palette.secondary, seed('roof'), 2), mesh: buildRoofCap(layout, tumblehome),
    });
  }
  if (readBoolean(p, 'car.roofRails')) {
    parts.push({ partId: 'body.roof-rails', label: 'Rack de teto', ownerModule: owner, tags: ['roof-rails'], materialSlot: 'trim', material: trim, mesh: buildRoofRails(layout, tumblehome) });
  }
  if (readBoolean(p, 'car.mirrors')) {
    const mirrors = buildMirrors(layout, tumblehome);
    parts.push({ partId: 'body.mirrors', label: 'Retrovisores', ownerModule: owner, tags: ['mirror'], materialSlot: 'paint', material: paint, mesh: mirrors.housing });
    parts.push({ partId: 'body.mirror-stalks', label: 'Hastes dos retrovisores', ownerModule: owner, tags: ['mirror'], materialSlot: 'trim', material: trim, mesh: mirrors.stalk });
  }
  if (readBoolean(p, 'car.licensePlates')) {
    const plates = buildPlates(layout);
    parts.push({
      partId: 'body.plates', label: 'Placas', ownerModule: owner, tags: ['plate'], materialSlot: 'plate',
      material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate'), color: '#f1f1ec' }), mesh: plates.plate,
    });
    parts.push({
      partId: 'body.plate-bands', label: 'Faixas das placas', ownerModule: owner, tags: ['plate'], materialSlot: 'plate-band',
      material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate-band'), color: '#1c3f94' }), mesh: plates.band,
    });
  }
  const spoiler = buildSpoiler(layout, tumblehome, readString(p, 'car.spoiler'));
  if (spoiler) {
    parts.push({ partId: 'body.spoiler', label: 'Aerofólio', ownerModule: owner, tags: ['spoiler'], materialSlot: 'paint', material: paint, mesh: spoiler });
  }
  return parts;
}

function socketRecords(kind: SocketKind, consumer: string, offers: readonly { id: string; position: VectorTuple; normal: VectorTuple }[], output: ModuleBuildOutput): SocketRecord[] {
  return offers.map((offer) => ({
    id: offer.id, kind, provider: CAR_FAMILY_ID, consumer, position: offer.position, normal: offer.normal,
    occupied: output.occupiedSocketIds.includes(offer.id),
  }));
}

function apertureCenter(aperture: ApertureSocket): VectorTuple {
  const sum = aperture.corners.reduce<[number, number, number]>((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0]);
  return [sum[0] / 4, sum[1] / 4, sum[2] / 4];
}

export function generateCarAsset(recipe: AssetRecipe, extraDiagnostics: readonly Diagnostic[] = []): AssetResult {
  const context = createBuildContext(recipe);
  const layout = computeCarLayout(recipe.parameters);
  const sockets = offerSockets(layout, readNumber(recipe.parameters, 'car.tumblehomeRatio'), readString(recipe.parameters, 'car.doorCount'));
  const assembly = createAssemblyBuilder();

  for (const part of buildCarBodyParts(context, layout)) assembly.addPart(part);

  const wheels = buildWheelSet(context, sockets.axles);
  const lights = buildLights(context, sockets.lamps);
  const glazing = buildGlazing(context, sockets.apertures);
  const powertrain = buildPowertrain(context, sockets.exhausts, sockets.chargePort);
  for (const output of [wheels, lights, glazing, powertrain]) {
    for (const part of output.parts) assembly.addPart(part);
    for (const pivot of output.pivots) assembly.addPivot(pivot);
    for (const contact of output.groundContacts) assembly.addGroundContact(contact);
  }

  const records: SocketRecord[] = [
    ...socketRecords('axle', 'wheel-set', sockets.axles.map((axle) => ({ id: axle.id, position: [0, layout.wheel.tireRadius, axle.positionZ], normal: [0, -1, 0] })), wheels),
    ...socketRecords('lamp', 'lights', sockets.lamps, lights),
    ...socketRecords('aperture', 'glazing', sockets.apertures.map((aperture) => ({ id: aperture.id, position: apertureCenter(aperture), normal: aperture.normal })), glazing),
    ...socketRecords('exhaust', 'powertrain', sockets.exhausts.map((socket) => ({ id: socket.id, position: socket.position, normal: socket.direction })), powertrain),
    ...socketRecords('charge-port', 'powertrain', [sockets.chargePort], powertrain),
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
