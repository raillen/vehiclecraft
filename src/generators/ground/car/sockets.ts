// The typed sockets the car offers to its composed modules (axles, lamps, exhausts, ports, engine bay, seats).
import type { SocketKind, SocketRecord, VectorTuple } from '../../../model/assets/contract';
import { CAR_FAMILY_ID as OWNER, CAR_MAX_STEER_DEGREES, FRONT_SEAT_AHEAD_OF_B_PILLAR, rearBenchMeetsWheelArch, SHUT_LINE_GAP_METERS, WHEEL_TUB_CABIN_CLEARANCE, type CarLayout } from '../../../model/families/ground/car';
import { tailLampProfile, type LampSocket } from '../../../model/modules/lights';
import type { ChargePortSocket, EngineBaySocket, ExhaustSocket, FuelPortSocket } from '../../../model/modules/powertrain';
import { seatFloorUnderRoof, type SeatSocket } from '../../../model/modules/seating';
import type { AxleSocket } from '../../../model/modules/wheel-set';
import type { ModuleBuildOutput } from '../../shared/build-context';
import { BUMPER_BOTTOM_OFFSET, bumperHeightFor, BUMPER_PROUD, computeFascia, PLATE_HEIGHT, pontoonLampPose, popupPocketMount, rearPlateY as rearPlateHeight } from './details';
import { bedWallAt, bumperTopY, cabinTopAt, greenhouseSideX, halfWidthAt, lowerTopAt, rearPortalHalfWidth, rearTaillampMaxWidth, underbodyRiseAt } from './sections';

export interface CarSockets {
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
/** Round headlamp and small upright taillamp that sit on pontoon fenders (Beetle, ADR-20). */
const PONTOON_HEADLAMP_SIZE = 0.2;
/** How far behind the bench origin its reclined backrest and headrest reach, meters. */
const REAR_BACKREST_REACH = 0.32;
/** How far behind the bench origin the backrest's molded shell ends, meters (seating module, 0,5 m deep bench). */
const REAR_SEAT_FOOTPRINT = 0.45;
const PONTOON_TAILLAMP_WIDTH = 0.08;
const PONTOON_TAILLAMP_HEIGHT = 0.13;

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
  // A split tailgate's lower half is the one at bar height.
  const group = layout.hatchStyle === 'split' ? 'hatch-lower' : layout.rearOpening;
  const tailTop = lowerTopAt(layout, layout.zTail);
  const bumperTop = bumperTopY(layout, -1);
  const usual = tailTop - Math.max(0.085, Math.min(0.2, tailTop - bumperTop - 0.04)) * 0.55 - 0.026;
  const lineY = Math.max(usual, rearPlateHeight(layout) + PLATE_HEIGHT / 2 + REAR_BAR_PLATE_GAP + REAR_BAR_ZONE_HEIGHT / 2);
  if (lineY + REAR_BAR_ZONE_HEIGHT / 2 + 0.02 > tailTop) return null;
  const cornerHeight = Math.max(0.05, Math.min(0.2, 2 * (lineY - bumperTop - 0.02), 2 * (tailTop - lineY - 0.02)));
  return { lineY, maxWidth: 2 * (rearPortalHalfWidth(layout) - SHUT_LINE_GAP_METERS - REAR_BAR_EDGE_CLEARANCE), cornerHeight, group };
}

export function offerSockets(layout: CarLayout, tumblehome: number, roofType = 'hardtop'): CarSockets {
  const fascia = computeFascia(layout);
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  const bumperTop = bumperTopY(layout, -1);
  const fogY = layout.yFloor + BUMPER_BOTTOM_OFFSET + bumperHeightFor(layout, 1) * 0.36;
  const lamps: LampSocket[] = [];
  for (const [side, sign] of [['left', 1], ['right', -1]] as const) {
    if (layout.fenderStyle === 'pontoon') {
      // Pontoon fenders carry their lamps proud on top (ADR-20), so neither unit cuts the body.
      const head = pontoonLampPose(layout, 'front', sign);
      lamps.push({ id: `lamp.head.${side}`, role: 'headlamp', side, ...head, up: [0, 1, 0], maxWidth: PONTOON_HEADLAMP_SIZE, maxHeight: PONTOON_HEADLAMP_SIZE, flush: false });
    } else {
      lamps.push({
        id: `lamp.head.${side}`, role: 'headlamp', side,
        position: [sign * fascia.lampCenterX, fascia.lampCenterY, fascia.lampCenterZ],
        normal: [sign * fascia.lampNormal[0], 0.02, fascia.lampNormal[1]],
        up: [0, 1, 0],
        maxWidth: fascia.lampMaxWidth, maxHeight: fascia.lampMaxHeight,
        flush: true,
        ...(layout.noseShape === 'wedge' || layout.noseShape === 'rounded' ? { retract: popupPocketMount(layout, sign) } : {}),
      });
    }
    if (layout.fenderStyle === 'pontoon') {
      const tail = pontoonLampPose(layout, 'rear', sign);
      lamps.push({ id: `lamp.tail.${side}`, role: 'taillamp', side, ...tail, up: [0, 1, 0], maxWidth: PONTOON_TAILLAMP_WIDTH, maxHeight: PONTOON_TAILLAMP_HEIGHT, flush: false });
    } else if (layout.bed) {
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
    const cabinHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.11;
    // A bench that leans into the rear arches sits between the wheel tubs, like the rear seat of a real coupé.
    // An upright 60s rear glass stands right over the cabin's rear wall (ADR-20): the bench moves forward so its backrest stays inside.
    const benchZ = Math.max(rearZ, cabinRear + REAR_SEAT_FOOTPRINT);
    const benchHalf = rearBenchMeetsWheelArch(layout, floorY, benchZ) ? Math.min(cabinHalf, layout.wheelInnerFaceX - WHEEL_TUB_CABIN_CLEARANCE) : cabinHalf;
    // A short cabin (Mini, ADR-20) brings the rear glass over the bench: the headrest stays under the roof above the backrest.
    const roofOverBackrest = cabinTopAt(layout, benchZ - REAR_BACKREST_REACH) - floorY - 0.07;
    seats.push({ id: 'seat.rear', row: 'rear', origin: [0, floorY, benchZ], forward: [0, 0, 1], width: benchHalf * 2, depth: 0.5, maxHeight: Math.min(seatHeight - 0.03, roofOverBackrest) });
  }

  return {
    axles: [
      { id: 'front', positionZ: layout.zFrontAxle, halfTrack: layout.halfTrack, steerable: true, maxSteerDegrees: CAR_MAX_STEER_DEGREES },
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

export function socketRecords(kind: SocketKind, consumer: string, offers: readonly { id: string; position: VectorTuple; normal: VectorTuple }[], output: ModuleBuildOutput): SocketRecord[] {
  return offers.map((offer) => ({
    id: offer.id, kind, provider: OWNER, consumer, position: offer.position, normal: offer.normal,
    occupied: output.occupiedSocketIds.includes(offer.id),
  }));
}

export function centerOf(corners: readonly VectorTuple[]): VectorTuple {
  const sum = corners.reduce<[number, number, number]>((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0]);
  return [sum[0] / corners.length, sum[1] / corners.length, sum[2] / corners.length];
}
