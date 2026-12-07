// Generator of ground.car v3. Builds the body (with movable panels, tight aperture-sealed shut lines,
// era-driven styling and hollow window openings), sculpted exterior bumpers/grilles/moldings,
// multi-material cabin interior, offers typed sockets to the six composed modules and assembles everything.
import { relativeToOrigin } from '../../../core/geometry/mesh-math';
import type { AssetLod, AssetRecipe, AssetResult, Diagnostic, SocketKind, SocketRecord, VectorTuple } from '../../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID, CAR_GENERATOR_VERSION, CAR_MODULES, computeCarLayout, FRONT_SEAT_AHEAD_OF_B_PILLAR, SHUT_LINE_GAP_METERS, type CarLayout } from '../../../model/families/ground/car';
import { tailLampProfile, type LampSocket } from '../../../model/modules/lights';
import type { ChargePortSocket, EngineBaySocket, ExhaustSocket, FuelPortSocket } from '../../../model/modules/powertrain';
import { seatFloorUnderRoof, type SeatSocket } from '../../../model/modules/seating';
import type { AxleSocket } from '../../../model/modules/wheel-set';
import { buildGlazing } from '../../modules/glazing';
import { buildLights, lampOpenings } from '../../modules/lights';
import { buildPowertrain } from '../../modules/powertrain';
import { buildSeating } from '../../modules/seating';
import { buildWheelSet } from '../../modules/wheel-set';
import { createAssemblyBuilder, type AddPartInput } from '../../shared/assembly';
import { cutMeshWithPrism, type PrismCut } from '../../shared/mesh-cut';
import { createHeightField, type ShellMesh } from '../../shared/surface-probe';
import { createSurfaceFrame } from '../../shared/panel';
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
  bumperHeightFor,
  rearPlateCenterY,
  BUMPER_PROUD,
  buildBumpers,
  buildDiffuserStrakes,
  buildCladding,
  buildDoorHandle,
  buildDoorMolding,
  buildExteriorAccents,
  buildGrille,
  grilleOpenings,
  buildHoodDetails,
  buildMirror,
  buildPlates,
  buildRoofCap,
  buildRoofRails,
  buildSideSkirts,
  buildSpecialBodyDetails,
  buildSpoiler,
  buildWheelLiners,
  computeFascia,
  PLATE_HEIGHT,
  popupPocketMount,
  rearPlateY as rearPlateHeight,
  type HandlePose,
  type MirrorPose,
} from './details';
import { buildDoorCard, buildInterior } from './interior';
import { bedWallAt, bumperTopY, greenhouseSideX, halfWidthAt, HOOD_CROWN_SEGMENTS, lowerTopAt, rearPortalHalfWidth, rearTaillampMaxWidth, ROOF_CROWN_SEGMENTS, underbodyRiseAt } from './sections';

/** Triangle budgets per LOD (docs/vehicles/families/ground.car.md §8): 40 000 / 20 000 / 10 000 since the plan corners and the roof crown got their own stations (ADR-08, emenda 4).*/
export const CAR_TRIANGLE_BUDGET: Readonly<Record<AssetLod, number>> = { 0: 40000, 1: 20000, 2: 10000 };

const OWNER = CAR_FAMILY_ID;
/** Fixed body shells a flush lamp can sit in (movable panels never carry lamps). */
// Every opening also clears what lies inside it: the hood (pop-up pockets open its front corners, like the cutouts
// of a real FD hood), its inner shell and seals, and the engine bay behind a lamp housing.
const LAMP_CUT_PARTS: ReadonlySet<string> = new Set(['body.lower', 'body.front-face', 'body.rear-face', 'body.bumpers', 'hood.skin', 'hood.inner', 'interior.aperture-seals', 'interior.bays']);
/**
 * What the rear bar's opening cuts: the lid it crosses (skins and their inner shell), the cargo shells behind it. The corner
 * lamps' openings never reach the lid, and the bar's never reaches the fixed body.
 */
const LID_CUT_PARTS = (partId: string): boolean => partId.startsWith('hatch.') || partId.startsWith('trunk.') || partId === 'interior.bays' || partId === 'interior.aperture-seals';

/** A body opening and the parts it may cut (the default set is `LAMP_CUT_PARTS`). */
interface LampCut extends PrismCut {
  readonly parts?: (partId: string) => boolean;
}

/** Skins the surface probe reads (the bumper stands proud of them and would make a lens jump onto it). */
const SHELL_PARTS: ReadonlySet<string> = new Set(['body.lower', 'body.front-face', 'body.rear-face', 'hood.skin']);

/** Station and segment counts of the body loft at the context's LOD and style. */
export function resolveBodyResolution(context: BuildContext): BodyResolution {
  return {
    lengthStations: resolveSegments(context, 40, 10),
    archStations: resolveSegments(context, 14, 4),
    cornerStations: resolveSegments(context, 8, 2),
    arcSegments: resolveSegments(context, 4, 1),
    hoodCrownSegments: resolveSegments(context, HOOD_CROWN_SEGMENTS, 3),
    roofCrownSegments: resolveSegments(context, ROOF_CROWN_SEGMENTS, 2),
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

/** Height a pillar-style taillamp may take (real SUV and wagon units run 25–35 cm). */
const TALL_TAILLAMP_HEIGHT = 0.3;
/** The rear bar's zone: an 18 mm lens, its 4 mm bezel on each side and 2 mm of clearance, like the front one. */
const REAR_BAR_ZONE_HEIGHT = 0.028;
/** Clear skin between the top of the rear plate and the bar's zone, meters. */
const REAR_BAR_PLATE_GAP = 0.03;
/** The bar stops this far inside the lid's edge so its opening never touches the shut line, meters. */
const REAR_BAR_EDGE_CLEARANCE = 0.012;

interface RearBarPlan {
  /** Height of the bar's center line (also the corner units' center). */
  readonly lineY: number;
  readonly maxWidth: number;
  /** Room the corner unit has above and below the line. */
  readonly cornerHeight: number;
  /** The lid the strip rides: its group (the pivot id); the family fills in the hinge once the body is built. */
  readonly group: string;
}

/**
 * Where the full-width bar crosses the lid: on the corner units' usual line, lifted clear of the rear plate; null when the
 * body has no lid (pickups), the lid's group is unknown or the panel above the plate is too short for it (a warning says so).
 */
function planRearBar(layout: CarLayout): RearBarPlan | null {
  if (layout.rearOpening === 'tailgate') return null;
  const group = layout.rearOpening;
  const tailTop = lowerTopAt(layout, layout.zTail);
  const bumperTop = bumperTopY(layout, -1);
  const usual = tailTop - Math.max(0.085, Math.min(0.2, tailTop - bumperTop - 0.04)) * 0.55 - 0.026;
  const lineY = Math.max(usual, rearPlateHeight(layout) + PLATE_HEIGHT / 2 + REAR_BAR_PLATE_GAP + REAR_BAR_ZONE_HEIGHT / 2);
  if (lineY + REAR_BAR_ZONE_HEIGHT / 2 + 0.02 > tailTop) return null;
  const cornerHeight = Math.max(0.05, Math.min(0.2, 2 * (lineY - bumperTop - 0.02), 2 * (tailTop - lineY - 0.02)));
  return { lineY, maxWidth: 2 * (rearPortalHalfWidth(layout) - SHUT_LINE_GAP_METERS - REAR_BAR_EDGE_CLEARANCE), cornerHeight, group };
}

function offerSockets(layout: CarLayout, tumblehome: number, roofType = 'hardtop'): CarSockets {
  const fascia = computeFascia(layout);
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  const bumperTop = bumperTopY(layout, -1);
  const fogY = layout.yFloor + BUMPER_BOTTOM_OFFSET + bumperHeightFor(layout, 1) * 0.36;
  const lamps: LampSocket[] = [];
  for (const [side, sign] of [['left', 1], ['right', -1]] as const) {
    lamps.push({
      id: `lamp.head.${side}`, role: 'headlamp', side,
      position: [sign * fascia.lampCenterX, fascia.lampCenterY, fascia.lampCenterZ],
      normal: [sign * fascia.lampNormal[0], 0.02, fascia.lampNormal[1]],
      up: [0, 1, 0],
      maxWidth: fascia.lampMaxWidth, maxHeight: fascia.lampMaxHeight,
      flush: true,
      ...(layout.noseShape === 'wedge' || layout.noseShape === 'rounded' ? { retract: popupPocketMount(layout, sign) } : {}),
    });
    if (layout.bed) {
      const wall = bedWallAt(layout, layout.zTail);
      lamps.push({
        id: `lamp.tail.${side}`, role: 'taillamp', side,
        position: [sign * (tailHalf - wall / 2), (layout.bed.yFloor + layout.bed.yRail) / 2 + 0.03, layout.zTail + 0.002], normal: [0, 0, -1], up: [0, 1, 0],
        maxWidth: wall - 0.025, maxHeight: Math.max(0.08, layout.bed.yRail - layout.bed.yFloor - 0.08),
        flush: true,
      });
    } else {
      const portalHalf = rearPortalHalfWidth(layout);
      const colSpan = Math.max(0.12, tailHalf - portalHalf);
      const maxWidth = Math.min(rearTaillampMaxWidth(layout), colSpan - 0.012);
      const centerX = portalHalf + colSpan * 0.52;
      const tailTop = lowerTopAt(layout, layout.zTail);
      // A tall style (the pillar unit) takes the whole height between the bumper and the lower-body top.
      const maxHeight = Math.max(0.085, Math.min(tailLampProfile(layout.taillampShape).tall ? TALL_TAILLAMP_HEIGHT : 0.2, tailTop - bumperTop - 0.04));
      // The full-bar style centers its corner unit on the bar's line, so the strip and the unit read as one.
      const bar = tailLampProfile(layout.taillampShape).connected ? planRearBar(layout) : null;
      lamps.push({
        id: `lamp.tail.${side}`, role: 'taillamp', side,
        position: [sign * centerX, bar ? bar.lineY : tailTop - maxHeight * 0.55 - 0.026, layout.zTail + 0.004],
        normal: [sign * 0.07, 0.01, -0.997],
        up: [0, 1, 0],
        maxWidth, maxHeight: bar ? bar.cornerHeight : maxHeight,
        flush: true,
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
  // The rear bar: one strip across the lid, on the line of the two corner units, clear of the plate.
  const rearBar = !layout.bed && tailLampProfile(layout.taillampShape).connected ? planRearBar(layout) : null;
  if (rearBar) {
    lamps.push({
      id: 'lamp.bar.rear', role: 'tail-bar', side: 'center',
      position: [0, rearBar.lineY, layout.zTail], normal: [0, 0, -1], up: [0, 1, 0],
      maxWidth: rearBar.maxWidth, maxHeight: REAR_BAR_ZONE_HEIGHT,
      flush: true, attachGroup: rearBar.group,
    });
  }
  // One strip across the fascia, level with the lamps' top edge; the grille already ceded that band (computeFascia).
  if (fascia.lightBar) {
    lamps.push({
      id: 'lamp.bar.front', role: 'light-bar', side: 'center',
      position: [0, fascia.lightBar.centerY, fascia.lightBar.centerZ], normal: [0, 0.02, 1], up: [0, 1, 0],
      maxWidth: fascia.lightBar.maxWidth, maxHeight: fascia.lightBar.maxHeight,
      flush: true,
    });
  }
  // Tips exit under the rear bumper, which a diffuser or ramp lifts (ADR-14).
  const exhaustY = layout.yFloor + 0.05 + underbodyRiseAt(layout, layout.zTail + 0.02);
  const exhaustZ = layout.zTail - 0.025;
  const portZ = layout.zRearAxle + 0.02;
  const portY = layout.yBelt - 0.13;
  const bayFloor = layout.yFloor + 0.16;
  const bayFrontZ = Math.max(layout.zCowl + 0.18, layout.zHoodEnd - 0.08);
  const bayTop = Math.max(bayFloor + 0.16, Math.min(lowerTopAt(layout, bayFrontZ) - 0.1, layout.yHoodFront - 0.06, layout.yBelt - 0.18));
  const bayMid = (layout.zCowl + 0.02 + bayFrontZ) / 2;

  // Seats: monoposto single central seat for F1 open-cockpit; front row ahead of B pillar + rear bench otherwise.
  // Automatic: the floor 11 cm over the ground clearance. With an H-point request: the floor that puts the hip there.
  const autoFloorY = layout.yFloor + 0.11;
  const floorY =
    layout.seatHPoint > 0
      ? Math.max(layout.yFloor + 0.04, Math.min(layout.yRoof - 0.9, seatFloorUnderRoof(layout.seatHPoint, layout.yRoof)))
      : autoFloorY;
  const seatWidth = Math.min(0.52, (layout.halfWidth - 0.14) * 0.88);
  const seatHeight = layout.yRoof - floorY - 0.07;
  const frontZ = layout.zBPillar + FRONT_SEAT_AHEAD_OF_B_PILLAR;
  const isMonoposto = roofType === 'open-cockpit' && layout.noseShape === 'aero-formula';
  const seats: SeatSocket[] = isMonoposto
    ? [{ id: 'seat.front.center', row: 'front', origin: [0, floorY, frontZ], forward: [0, 0, 1], width: seatWidth, depth: 0.52, maxHeight: seatHeight }]
    : [-1, 1].map((sign) => ({
        id: `seat.front.${sign === 1 ? 'left' : 'right'}`, row: 'front', origin: [sign * (seatWidth / 2 + 0.085), floorY, frontZ] as VectorTuple,
        forward: [0, 0, 1], width: seatWidth, depth: 0.52, maxHeight: seatHeight,
      }));
  const rearZ = layout.zBPillar - 0.42;
  const cabinRear = layout.rearOpening === 'hatch' ? layout.zTail + 0.25 : layout.zCabinRearBase;
  // Open convertibles keep the stowed top behind the front seats (two side doors only, roofAvailable): no rear row.
  const isRoadsterTonneau = roofType === 'convertible-open';
  if (!isMonoposto && !isRoadsterTonneau && rearZ - 0.3 > cabinRear && !(layout.bed && layout.sideDoorCount === 2)) {
    seats.push({ id: 'seat.rear', row: 'rear', origin: [0, floorY, rearZ], forward: [0, 0, 1], width: (greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.11) * 2, depth: 0.5, maxHeight: seatHeight - 0.03 });
  }

  return {
    axles: [
      { id: 'front', positionZ: layout.zFrontAxle, halfTrack: layout.halfTrack, steerable: true, maxSteerDegrees: 35 },
      { id: 'rear', positionZ: layout.zRearAxle, halfTrack: layout.rearHalfTrack, steerable: false, maxSteerDegrees: 0, tireSet: 'rear' },
    ],
    lamps,
    exhausts: [
      { id: 'exhaust.left', slot: 'left', position: [tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
      { id: 'exhaust.center', slot: 'center', position: [0, exhaustY, exhaustZ], direction: [0, 0, -1] },
      { id: 'exhaust.right', slot: 'right', position: [-tailHalf * 0.55, exhaustY, exhaustZ], direction: [0, 0, -1] },
    ],
    chargePort: { id: 'charge-port', position: [halfWidthAt(layout, portZ, layout.archFlare) + 0.001, portY, portZ], normal: [1, 0, 0], up: [0, 1, 0] },
    fuelPort: { id: 'fuel-port', position: [-(halfWidthAt(layout, portZ, layout.archFlare) + 0.001), portY, portZ], normal: [-1, 0, 0], up: [0, 1, 0] },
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
  if (style === 'body-color' || style === 'tuner-splitter') return createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed, zone: 'lower' });
  if (style === 'chrome' || style === 'vintage-bar') return createMaterial(context, { preset: 'chrome', textureSeed: seed });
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
  const flare = layout.archFlare;
  const twoTone = readBoolean(p, 'car.twoToneRoof');
  const roofType = readString(p, 'car.roofType') || 'hardtop';
  const hoodStyle = readString(p, 'car.hoodStyle') || 'stock';
  const sideSkirtStyle = readString(p, 'car.sideSkirtStyle') || 'none';
  const moldingStyle = readString(p, 'car.moldingStyle') || 'era-default';
  const bumperStyle = readString(p, 'car.bumperStyle') || 'body-color';
  const seed = (component: string): number => deriveComponentSeed(context, OWNER, CAR_GENERATOR_VERSION, component);
  const paintSeed = seed('paint');
  const trim = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('trim'), color: context.palette.trim });
  const glossBlack = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('pillar-trim'), color: '#111318', agingScale: 0.15 });
  const brightChrome = createMaterial(context, { preset: 'chrome', textureSeed: seed('bright-trim'), agingScale: 0.18 });
  const brushedAluminum = createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('interior-accent'), agingScale: 0.08 });
  const assembly = createAssemblyBuilder();
  // Flush lamps: the body shell is opened along each lamp outline as its parts are added (prism cut, ADR-08 keeps
  // the loft itself boolean-free). The module's deep housing closes the opening from behind.
  const sockets = offerSockets(layout, tumblehome, roofType);
  // Every flush accessory (lamps, grille) declares its opening; the body shells are cut along all of them.
  const grilleOpening = grilleOpenings(layout, computeFascia(layout), readString(p, 'car.grilleStyle'));
  const lampCuts: LampCut[] = [
    ...sockets.lamps.flatMap((socket) =>
      lampOpenings(context, socket, sockets.lamps).flatMap(({ frame, outlines, wMin, wMax }) =>
        outlines.map((outline): LampCut => ({ frame, outline, wMin, wMax, ...(socket.role === 'tail-bar' ? { parts: LID_CUT_PARTS } : {}) })),
      ),
    ),
    ...grilleOpening.outlines.map((outline): LampCut => ({ frame: grilleOpening.frame, outline, wMin: -0.06, wMax: 0.06 })),
  ];
  const cutForLamps = (part: AddPartInput): AddPartInput => {
    const cuts = lampCuts.filter((cut) => (cut.parts ? cut.parts(part.partId) : LAMP_CUT_PARTS.has(part.partId)));
    if (cuts.length === 0) return part;
    const [px, py, pz] = part.position ?? [0, 0, 0];
    const mesh = cuts.reduce(
      (current, cut) => cutMeshWithPrism(current, { ...cut, frame: { ...cut.frame, origin: [cut.frame.origin[0] - px, cut.frame.origin[1] - py, cut.frame.origin[2] - pz] } }),
      part.mesh,
    );
    return { ...part, mesh };
  };
  // Uncut body shells, kept so modules can probe the body's curvature (surface-probe.ts).
  const bodyShells: ShellMesh[] = [];
  const add = (part: AddPartInput): void => {
    if (SHELL_PARTS.has(part.partId)) bodyShells.push({ mesh: part.mesh, position: part.position ?? [0, 0, 0] });
    assembly.addPart(cutForLamps(part));
  };

  // ---- Body, movable panels, aperture seals and hollow window apertures ----
  const upperBodyMaterial =
    roofType === 'convertible-soft'
      ? createMaterial(context, { preset: 'seat-fabric', textureSeed: seed('soft-top'), color: '#1b1d22', agingScale: 0.25 })
      : createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'upper' });

  const body = buildCarBody(
    layout, tumblehome, resolveBodyResolution(context),
    {
      lower: createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'lower' }),
      upper: upperBodyMaterial,
      inner: createMaterial(context, { preset: 'interior-plastic', textureSeed: seed('inner'), color: '#16181d', agingScale: 0.15 }),
      jamb: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('jamb'), agingScale: 0 }),
      pillarTrim: glossBlack,
      brightTrim: brightChrome,
    },
    readString(p, 'car.sunroof'),
    layout.yRoof + (twoTone ? 0.006 : 0.002),
    roofType,
  );
  body.parts.forEach(add);
  for (const { pivot, groups } of body.pivots) assembly.addPivot(pivot, groups);
  const attachTo = (group: string, part: Omit<AddPartInput, 'position' | 'attachGroup'>): AddPartInput => {
    const origin = body.groupOrigins.get(group) ?? [0, 0, 0];
    return { ...part, mesh: relativeToOrigin(part.mesh, origin), position: origin, attachGroup: group };
  };

  // ---- Bumpers, recessed lower intakes & exhaust cutout bays, brightwork accents, rear reflectors & 3D grille ----
  const bumpers = buildBumpers(layout, resolveSegments(context, 6, 2), context.lod, bumperStyle);
  add({ partId: 'body.bumpers', label: 'Para-choques', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'bumper', material: bumperMaterial(context, bumperStyle, seed('bumper')), mesh: bumpers.shells });
  add({ partId: 'body.bumper-intakes', label: 'Entradas de ar, difusor e recortes de escape', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'trim', material: trim, mesh: bumpers.intakes });
  const strakes = buildDiffuserStrakes(layout, context.lod);
  if (strakes) add({ partId: 'body.diffuser-strakes', label: 'Aletas do difusor', ownerModule: OWNER, tags: ['aero', 'underbody'], materialSlot: 'trim', material: trim, mesh: strakes });
  if (bumpers.accents && context.lod < 2) {
    add({ partId: 'body.bumper-accents', label: 'Frisos do para-choque', ownerModule: OWNER, tags: ['bumper', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: bumpers.accents });
  }
  if (bumpers.reflectors && context.lod < 2) {
    add({
      partId: 'body.bumper-reflectors', label: 'Refletores traseiros', ownerModule: OWNER, tags: ['bumper', 'lamp'], materialSlot: 'bumper-reflector',
      material: createMaterial(context, { preset: 'lamp-lens', variant: 'taillamp', textureSeed: seed('reflector'), color: '#c41814', opacity: 0.96, agingScale: 0.15 }),
      mesh: bumpers.reflectors,
    });
  }

  const grilleStyle = readString(p, 'car.grilleStyle');
  const grille = buildGrille(layout, computeFascia(layout), grilleStyle, context.lod);
  const grilleFrameMat = grilleStyle === 'vintage-vertical' || layout.era === 'eighties' || layout.era === 'two-thousands' ? brightChrome : glossBlack;
  add({ partId: 'grille.frame', label: 'Moldura da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-frame', material: grilleFrameMat, mesh: grille.frame });
  add({
    partId: 'grille.insert', label: 'Grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille',
    material:
      grilleStyle === 'closed'
        ? createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false })
        : grilleStyle === 'mesh'
          ? createMaterial(context, { preset: 'grille-mesh', textureSeed: seed('grille'), textureScaleMeters: 0.22 })
          : createMaterial(context, { preset: 'interior-dark', textureSeed: seed('grille') }),
    mesh: grille.insert,
  });
  if (grille.bar) {
    add({
      partId: 'grille.bars', label: 'Frisos da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-bars',
      material: grilleStyle === 'bar' || grilleStyle === 'mesh' || grilleStyle === 'closed' || grilleStyle === 'vintage-vertical' ? brightChrome : glossBlack,
      mesh: grille.bar,
    });
  }
  add({ partId: 'grille.emblem', label: 'Emblema', ownerModule: OWNER, tags: ['grille'], materialSlot: 'bright-trim', material: brightChrome, mesh: grille.emblem });

  add({
    partId: 'body.wheel-liners', label: 'Caixas de roda', ownerModule: OWNER, tags: ['body', 'liner'], materialSlot: 'liner',
    material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('liner'), color: '#121314' }), mesh: buildWheelLiners(layout, resolveSegments(context, 24, 4)),
  });
  const cladding = buildCladding(layout, flare, readString(p, 'car.cladding'), resolveSegments(context, 14, 3));
  if (cladding) add({ partId: 'body.cladding', label: 'Proteções laterais', ownerModule: OWNER, tags: ['cladding'], materialSlot: 'trim', material: trim, mesh: cladding });
  if (context.lod < 2 && roofType !== 'open-cockpit') {
    add({ partId: 'body.accents', label: 'Limpadores e antena', ownerModule: OWNER, tags: ['trim'], materialSlot: 'trim', material: glossBlack, mesh: buildExteriorAccents(layout, tumblehome, roofType) });
  }

  // ---- Doors: sculpted handles, side moldings (frisos), multi-material door cards, and mirrors ----
  const handleStyle = readString(p, 'car.handleStyle');
  const mirrorsOn = readBoolean(p, 'car.mirrors');
  const detailPaint = createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false });
  const cabinPlastic = createMaterial(context, { preset: 'interior-plastic', textureSeed: seed('cabin'), color: '#222429', agingScale: 0.2 });
  const doorSoftTrim = createMaterial(context, { preset: 'seat-leather', textureSeed: seed('door-pad'), color: readString(p, 'seating.color'), textureScaleMeters: 0.36, agingScale: 0.15, variant: 'leather' });
  const mirrorRepeaterMat = createMaterial(context, { preset: 'lamp-lens', variant: 'headlamp', textureSeed: seed('mirror-repeater'), color: '#f3f7fc', opacity: 0.92, agingScale: 0.1 });

  const handlePose: HandlePose = {
    thickness: readNumber(p, 'car.handleThicknessMm') / 1000,
    forward: readNumber(p, 'car.handleShiftForwardMm') / 1000,
    up: readNumber(p, 'car.handleShiftUpMm') / 1000,
  };
  const mirrorPose: MirrorPose = {
    yaw: (readNumber(p, 'car.mirrorYawDegrees') * Math.PI) / 180,
    forward: readNumber(p, 'car.mirrorShiftForwardMm') / 1000,
    up: readNumber(p, 'car.mirrorShiftUpMm') / 1000,
  };
  let handleUpApplied = handlePose.up;
  for (const door of layout.doors) {
    const skinPart = body.parts.find((part) => part.partId === `${door.id}.skin`);
    const handle = buildDoorHandle(layout, door, handleStyle, context.lod, handlePose, skinPart ? { mesh: skinPart.mesh, position: skinPart.position ?? [0, 0, 0] } : undefined);
    handleUpApplied = handle.upApplied;
    const handleMat = handleStyle === 'flush' ? glossBlack : layout.era === 'eighties' ? brightChrome : detailPaint;
    add(attachTo(door.id, { partId: `${door.id}.handle`, label: 'Maçaneta', ownerModule: OWNER, tags: ['door', 'handle'], materialSlot: 'handle', material: handleMat, mesh: handle.handle }));
    add(attachTo(door.id, { partId: `${door.id}.handle-recess`, label: 'Concha da maçaneta', ownerModule: OWNER, tags: ['door'], materialSlot: 'trim', material: trim, mesh: handle.recess }));

    if (context.lod < 2) {
      const molding = buildDoorMolding(layout, door, flare, moldingStyle);
      if (molding.trim) {
        const moldingMat = moldingStyle === 'era-default' && layout.era === 'nineties' ? detailPaint : trim;
        add(attachTo(door.id, { partId: `${door.id}.molding`, label: 'Friso lateral', ownerModule: OWNER, tags: ['door', 'trim'], materialSlot: 'trim', material: moldingMat, mesh: molding.trim }));
      }
      if (molding.bright && context.lod === 0) {
        add(attachTo(door.id, { partId: `${door.id}.molding-bright`, label: 'Detalhe cromado do friso', ownerModule: OWNER, tags: ['door', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: molding.bright }));
      }
    }

    if (context.lod < 2) {
      const doorCard = buildDoorCard(layout, door, context.lod === 0);
      add(attachTo(door.id, { partId: `${door.id}.card`, label: 'Forro de porta', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior', material: cabinPlastic, mesh: doorCard.card }));
      if (context.lod === 0) {
        add(attachTo(door.id, { partId: `${door.id}.card-pad`, label: 'Apoio de braço da porta', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior-pad', material: doorSoftTrim, mesh: doorCard.upholstery }));
        add(attachTo(door.id, { partId: `${door.id}.card-accent`, label: 'Maçaneta interna e friso', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior-accent', material: brushedAluminum, mesh: doorCard.accents }));
      }
    }
    if (mirrorsOn && door.row === 'front') {
      // The foot stands on what the body built there: this door, its pillar trim and the greenhouse.
      const cabin = body.parts
        .filter((part) => part.partId === 'body.greenhouse' || part.partId === 'body.greenhouse-trim' || (part.partId.startsWith(`${door.id}.`) && /\.(skin|skin-1|pillar-trim)$/.test(part.partId)))
        .map((part): ShellMesh => ({ mesh: part.mesh, position: part.position ?? [0, 0, 0] }));
      const mirror = buildMirror(layout, tumblehome, door, readString(p, 'car.mirrorStyle'), context.lod, mirrorPose, cabin);
      add(attachTo(door.id, { partId: `${door.id}.mirror`, label: 'Retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'paint', material: detailPaint, mesh: mirror.housing }));
      add(attachTo(door.id, { partId: `${door.id}.mirror-glass`, label: 'Espelho', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'mirror-glass', material: createMaterial(context, { preset: 'chrome', textureSeed: seed('mirror-glass'), agingScale: 0.2 }), mesh: mirror.glass }));
      add(attachTo(door.id, { partId: `${door.id}.mirror-stalk`, label: 'Base do retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'trim', material: glossBlack, mesh: mirror.stalk }));
      if (mirror.repeater && context.lod < 2) {
        add(attachTo(door.id, { partId: `${door.id}.mirror-repeater`, label: 'Seta do retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'mirror-repeater', material: mirrorRepeaterMat, mesh: mirror.repeater }));
      }
    }
  }

  // A handle shift that would take it off the flat of the door is shortened: say so.
  const fixtureDiagnostics: Diagnostic[] = [];
  const mm = (meters: number): string => String(Math.round(meters * 1000));
  if (handleUpApplied < handlePose.up - 1e-9) {
    fixtureDiagnostics.push({
      code: 'CAR_HANDLE_UP_LIMITED', severity: 'warning', path: 'parameters.car.handleShiftUpMm',
      message: `A maçaneta sobe só ${mm(handleUpApplied)} mm (pedido: ${mm(handlePose.up)} mm): acima disso a concha chega ao ombro da porta, onde a lataria curva para dentro e a peça ficaria solta no ar.`,
      hint: 'Use um valor até esse limite. Ombros mais retos (anos 80) e uma linha de cintura mais alta dão mais curso.',
      relatedPaths: ['car.handleShiftUpMm', 'car.era', 'car.beltLineRatio'],
    });
  }

  // ---- Custom Hood details (attached to 'hood' pivot group), Side Skirts, Convertible/F1/Vintage details, Roof extras, Spoiler, Plates ----
  const hoodDetails = buildHoodDetails(layout, hoodStyle);
  const hoodPrimaryMat =
    hoodStyle === 'carbon-tuner'
      ? createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('carbon-hood'), color: '#15171b', agingScale: 0.1 })
      : detailPaint;
  if (hoodDetails.primary) {
    const part = { partId: 'hood.custom-primary', label: 'Tomada e relevo do capô', ownerModule: OWNER, tags: ['hood', 'body'], materialSlot: 'paint', material: hoodPrimaryMat, mesh: hoodDetails.primary };
    add(body.groupOrigins.has('hood') ? attachTo('hood', part) : part);
  }
  if (hoodDetails.dark) {
    const part = { partId: 'hood.custom-dark', label: 'Grelha e extrator do capô', ownerModule: OWNER, tags: ['hood', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: hoodDetails.dark };
    add(body.groupOrigins.has('hood') ? attachTo('hood', part) : part);
  }

  const skirts = buildSideSkirts(layout, flare, sideSkirtStyle);
  if (skirts.primary) {
    add({ partId: 'body.side-skirts', label: 'Saias laterais', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: detailPaint, mesh: skirts.primary });
  }
  if (skirts.dark) {
    add({ partId: 'body.side-skirts-lip', label: 'Lâmina e duto das saias', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: skirts.dark });
  }

  const special = buildSpecialBodyDetails(layout, tumblehome, roofType, layout.noseShape);
  if (special.paint) {
    add({ partId: 'body.special-paint', label: 'Carenagem especial', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: detailPaint, mesh: special.paint });
  }
  if (special.trim) {
    add({ partId: 'body.special-trim', label: 'Cobertura e elementos aero', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: special.trim });
  }
  if (special.bright) {
    add({ partId: 'body.special-bright', label: 'Arco santantônio e metais', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: special.bright });
  }

  if (twoTone && roofType === 'hardtop') {
    add({ partId: 'body.roof-cap', label: 'Teto', ownerModule: OWNER, tags: ['body', 'roof'], materialSlot: 'paint-secondary', material: createPaintMaterial(context, { color: context.palette.secondary, textureSeed: paintSeed, zone: 'detail', applyWrap: false }), mesh: buildRoofCap(layout, tumblehome, resolveSegments(context, ROOF_CROWN_SEGMENTS, 2)) });
  }
  if (readBoolean(p, 'car.roofRails') && roofType === 'hardtop') {
    add({ partId: 'body.roof-rails', label: 'Rack de teto', ownerModule: OWNER, tags: ['roof-rails'], materialSlot: 'trim', material: layout.era === 'modern' ? brushedAluminum : trim, mesh: buildRoofRails(layout, tumblehome, context.lod) });
  }
  const spoilerStyle = readString(p, 'car.spoiler');
  const spoiler = buildSpoiler(layout, tumblehome, spoilerStyle, roofType);
  if (spoiler) {
    const spoilerMat = spoilerStyle === 'gt-wing' ? glossBlack : detailPaint;
    const part = { partId: 'body.spoiler', label: 'Aerofólio', ownerModule: OWNER, tags: ['spoiler'], materialSlot: 'paint', material: spoilerMat, mesh: spoiler.mesh };
    add(spoiler.attach && body.groupOrigins.has(spoiler.attach) ? attachTo(spoiler.attach, part) : part);
  }
  if (readBoolean(p, 'car.licensePlates')) {
    // Tall modern rear bumpers carry the plate (above the diffuser); short ones leave it on the panel above.
    const rearPlateY = rearPlateCenterY(layout);
    const rearCenter: VectorTuple = rearPlateY !== null
      ? [0, rearPlateY, layout.zTail - BUMPER_PROUD + 0.002]
      : [0, bumperTopY(layout, -1) + 0.095, layout.zTail - 0.002];
    const plates = buildPlates(layout, rearCenter);
    const plateMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate'), color: '#f1f1ec' });
    const bandMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate-band'), color: '#1c3f94' });
    add({ partId: 'body.plate-front', label: 'Placa dianteira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.front.plate });
    add({ partId: 'body.plate-front-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.front.band });
    const rearPlate = { partId: 'body.plate-rear', label: 'Placa traseira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.rear.plate };
    const rearBand = { partId: 'body.plate-rear-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.rear.band };
    const rearClosure =
      layout.rearOpening === 'hatch' && body.groupOrigins.has('hatch')
        ? 'hatch'
        : layout.rearOpening === 'trunk' && body.groupOrigins.has('trunk')
          ? 'trunk'
          : null;
    add(rearClosure ? attachTo(rearClosure, rearPlate) : rearPlate);
    add(rearClosure ? attachTo(rearClosure, rearBand) : rearBand);
  }

  // ---- Interior (multi-material: carpet, soft dashboard, cabin trim, brushed aluminum accents, screens, leather wheel) ----
  const interior = buildInterior(layout, tumblehome, resolveSegments(context, 22, 8), context.lod, roofType);
  add({ partId: 'interior.carpet', label: 'Carpete', ownerModule: OWNER, tags: ['interior'], materialSlot: 'carpet', material: createMaterial(context, { preset: 'seat-fabric', textureSeed: seed('carpet'), color: '#1a1c20', agingScale: 0.4 }), mesh: interior.carpet });
  add({ partId: 'interior.trim', label: 'Acabamento interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: cabinPlastic, mesh: interior.trim });
  add({ partId: 'interior.dashboard', label: 'Painel e console', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard', material: createMaterial(context, { preset: 'seat-leather', textureSeed: seed('dash'), color: '#1d2026', variant: 'vinyl', textureScaleMeters: 0.32, agingScale: 0.12 }), mesh: interior.dashboard });
  if (context.lod < 2) {
    add({ partId: 'interior.accents', label: 'Detalhes metálicos internos', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'interior-accent', material: brushedAluminum, mesh: interior.accents });
    add({
      partId: 'interior.screens', label: 'Telas do painel', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard-screen',
      material: createMaterial(context, {
        preset: 'plastic-trim',
        textureSeed: seed('screens'),
        color: layout.era === 'eighties' ? '#1a221c' : '#101c2c',
        emissiveColor: layout.era === 'eighties' ? '#d98a2b' : '#2a78b8',
        emissiveIntensity: 0.42,
        agingScale: 0,
      }),
      mesh: interior.screens,
    });
  }
  add({ partId: 'interior.steering-wheel', label: 'Volante', ownerModule: OWNER, tags: ['interior', 'steering'], materialSlot: 'steering', material: createMaterial(context, { preset: 'seat-leather', textureSeed: seed('steering'), color: '#141518', variant: 'leather' }), mesh: interior.steeringWheel });
  add({ partId: 'interior.bays', label: 'Cofre e porta-malas', ownerModule: OWNER, tags: ['interior', 'bay'], materialSlot: 'jamb', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('bay'), agingScale: 0.6 }), mesh: interior.bays });

  // ---- Modules ----
  const wheels = buildWheelSet(context, sockets.axles);
  // Flush lamps read the body around them so their lens and housing follow its curvature.
  const lampSockets = sockets.lamps.map((socket): LampSocket => {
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

  // The bar is requested and allowed, but the fascia has no room to take it from the grille: say so instead of dropping it silently.
  const noRoom: Diagnostic[] = layout.lightBarFront && !computeFascia(layout).lightBar
    ? [{
        code: 'CAR_LIGHT_BAR_NO_ROOM', severity: 'warning', path: 'parameters.lights.lightBarFront',
        message: 'A barra de luz dianteira não coube: entre o para-choque e o capô sobra pouco espaço, e a grade ficaria com menos de 6 cm de altura.',
        hint: 'Aumente a altura do carro ou o comprimento do capô, use um para-choque mais baixo, ou desligue a barra.',
        relatedPaths: ['lights.lightBarFront', 'car.heightMeters', 'car.frontBumperLengthMm'],
      }]
    : [];
  // The full-width bar was chosen and the body could carry it, but the panel above the rear plate is too short: say so.
  const noTailBarRoom: Diagnostic[] = tailLampProfile(layout.taillampShape).connected && layout.rearOpening !== 'tailgate' && !sockets.lamps.some((socket) => socket.role === 'tail-bar')
    ? [{
        code: 'CAR_TAIL_BAR_NO_ROOM', severity: 'warning', path: 'parameters.lights.taillampShape',
        message: 'A barra traseira não coube: entre a placa e o topo da traseira sobra menos de 7 cm, e a faixa de LED cruzaria a placa. Só as duas lanternas de canto foram desenhadas.',
        hint: 'Escolha outro formato de lanterna, aumente a altura do carro ou use um para-choque mais baixo na traseira.',
        relatedPaths: ['lights.taillampShape', 'car.heightMeters', 'car.licensePlates'],
      }]
    : [];
  return assembly.finalize({
    recipe,
    diagnostics: [...extraDiagnostics, ...noRoom, ...noTailBarRoom, ...fixtureDiagnostics],
    modules: CAR_MODULES.map((module) => ({ id: module.id, version: module.version })).concat({ id: CAR_FAMILY_ID, version: CAR_GENERATOR_VERSION }),
    triangleBudget: CAR_TRIANGLE_BUDGET[recipe.lod],
    pivotAnchors: { 'ground-center': [0, 0, 0], 'rear-axle': [0, 0, layout.zRearAxle] },
  });
}
