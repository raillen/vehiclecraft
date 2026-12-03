// Body of ground.car: lower body + greenhouse as station lofts, plus the exact window apertures
// (docs/vehicles/families/ground.car.md §Anatomia, docs/decisoes/adr-08-carroceria-loft.md).
// Wheel arches are open because the lower edge of the side section rises along the arch curve.
import type { VectorTuple } from '../../../model/assets/contract';
import { computeHoodHeightAt, type CarLayout } from '../../../model/families/ground/car';
import type { ApertureSocket } from '../../../model/modules/glazing';
import { buildStationLoftMesh, type LoftStation, type ProfilePoint } from '../../shared/loft';

export interface BodyResolution {
  readonly lengthStations: number;
  readonly archStations: number;
  readonly cornerStations: number;
  readonly arcSegments: number;
  readonly cabinStations: number;
}

const SILL_RADIUS = 0.04;
const SHOULDER_RADIUS = 0.06;
const HOOD_CROWN = 0.015;

export function halfWidthAt(layout: CarLayout, z: number, flare: number): number {
  let width = layout.halfWidth;
  const rf = layout.noseCornerRadius;
  const rr = layout.tailCornerRadius;
  if (z > layout.zNose - rf) {
    const d = z - (layout.zNose - rf);
    width = layout.halfWidth - rf + Math.sqrt(Math.max(0, rf * rf - d * d));
  } else if (z < layout.zTail + rr) {
    const d = layout.zTail + rr - z;
    width = layout.halfWidth - rr + Math.sqrt(Math.max(0, rr * rr - d * d));
  }
  for (const axle of [layout.zFrontAxle, layout.zRearAxle]) {
    const reach = layout.archRadius * 1.3;
    const d = Math.abs(z - axle);
    if (d < reach) width += flare * (0.5 + 0.5 * Math.cos((Math.PI * d) / reach));
  }
  return width;
}

/** Height of the lower edge of the side skin: the arch curve inside an arch, the floor elsewhere. */
function archEdgeAt(layout: CarLayout, z: number, axle: number): number {
  const d = Math.min(Math.abs(z - axle), layout.archRadius - 1e-6);
  return Math.max(layout.yFloor, layout.wheel.tireRadius + Math.sqrt(layout.archRadius ** 2 - d * d));
}

function arcPoints(cx: number, cy: number, radius: number, from: number, to: number, segments: number): ProfilePoint[] {
  return Array.from({ length: segments + 1 }, (_, k): ProfilePoint => {
    const a = from + ((to - from) * k) / segments;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  });
}

function lowerSection(layout: CarLayout, z: number, sideBottom: number, flare: number, arcSegments: number): ProfilePoint[] {
  const hw = halfWidthAt(layout, z, flare);
  const yTop = z < layout.zCabinRearBase ? layout.yBelt : computeHoodHeightAt(layout, z);
  const yShoulder = yTop - HOOD_CROWN;
  const wellX = Math.min(layout.halfTrack - layout.wheel.tireWidth / 2 - 0.04, hw - SILL_RADIUS - 0.01);
  const sideTop = Math.max(sideBottom + SILL_RADIUS + 0.005, yShoulder - SHOULDER_RADIUS);
  return [
    [0, layout.yFloor],
    [wellX, layout.yFloor],
    [wellX, sideBottom],
    ...arcPoints(hw - SILL_RADIUS, sideBottom + SILL_RADIUS, SILL_RADIUS, -Math.PI / 2, 0, arcSegments),
    ...arcPoints(hw - SHOULDER_RADIUS, sideTop, SHOULDER_RADIUS, 0, Math.PI / 2, arcSegments).map(
      ([x, y]): ProfilePoint => [x, Math.min(y, yShoulder)],
    ),
    [(hw - SHOULDER_RADIUS) * 0.5, yTop - HOOD_CROWN * 0.25],
    [0, yTop],
  ];
}

type StationKind = 'regular' | 'outside' | 'inside';

export function buildLowerBodyMesh(layout: CarLayout, flare: number, resolution: BodyResolution) {
  const axles = [layout.zRearAxle, layout.zFrontAxle];
  const margin = 0.02;
  const nearArch = (z: number): boolean => axles.some((axle) => Math.abs(z - axle) < layout.archRadius + margin);
  const entries: { z: number; kind: StationKind; order: number }[] = [];
  const span = layout.zNose - layout.zTail;
  for (let k = 0; k <= resolution.lengthStations; k += 1) {
    const z = layout.zTail + (span * k) / resolution.lengthStations;
    if (k === 0 || k === resolution.lengthStations || !nearArch(z)) entries.push({ z, kind: 'regular', order: 1 });
  }
  for (let k = 1; k < resolution.cornerStations; k += 1) {
    const t = k / resolution.cornerStations;
    entries.push({ z: layout.zNose - layout.noseCornerRadius * (1 - t), kind: 'regular', order: 1 });
    entries.push({ z: layout.zTail + layout.tailCornerRadius * (1 - t), kind: 'regular', order: 1 });
  }
  for (const axle of axles) {
    const start = axle - layout.archRadius;
    const end = axle + layout.archRadius;
    entries.push({ z: start, kind: 'outside', order: 0 }, { z: start, kind: 'inside', order: 1 });
    for (let k = 1; k < resolution.archStations; k += 1) {
      entries.push({ z: start + ((end - start) * k) / resolution.archStations, kind: 'inside', order: 1 });
    }
    entries.push({ z: end, kind: 'inside', order: 0 }, { z: end, kind: 'outside', order: 1 });
  }
  entries.sort((a, b) => a.z - b.z || a.order - b.order);
  const deduped = entries.filter((entry, index) => {
    const previous = entries[index - 1];
    return !previous || entry.kind !== 'regular' || entry.z - previous.z > 0.004;
  });

  const stations: LoftStation[] = deduped.map((entry) => {
    const axle = axles.reduce((best, current) => (Math.abs(entry.z - current) < Math.abs(entry.z - best) ? current : best));
    // `nearArch` only thins the uniform stations; the arch itself uses the exact radius.
    const insideArch = entry.kind === 'inside' || (entry.kind === 'regular' && Math.abs(entry.z - axle) < layout.archRadius);
    const sideBottom = insideArch ? archEdgeAt(layout, entry.z, axle) : layout.yFloor;
    return { z: entry.z, points: lowerSection(layout, entry.z, sideBottom, flare, resolution.arcSegments) };
  });
  return buildStationLoftMesh({ stations, capStart: true, capEnd: true, uScaleMeters: 2 });
}

/** Plane of the greenhouse side: half width as a function of height (tumblehome). */
export function greenhouseSideX(layout: CarLayout, tumblehome: number, y: number): number {
  const base = layout.halfWidth - layout.greenhouseInset;
  const roof = base * (1 - tumblehome);
  return base + ((roof - base) * (y - layout.yBelt)) / (layout.yRoof - layout.yBelt);
}

export function windshieldZAt(layout: CarLayout, y: number): number {
  return layout.zCowl - (y - layout.yBelt) * Math.tan(layout.windshieldRakeRadians);
}

export function rearZAt(layout: CarLayout, y: number): number {
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  if (y <= vertical) return layout.zCabinRearBase;
  return layout.zCabinRearBase + (y - vertical) * Math.tan(layout.rearAngleRadians);
}

function cabinTopAt(layout: CarLayout, z: number): number {
  const fromWindshield = layout.yBelt + (layout.zCowl - z) / Math.tan(layout.windshieldRakeRadians);
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const fromRear = vertical + (z - layout.zCabinRearBase) / Math.tan(layout.rearAngleRadians);
  return Math.max(layout.yBelt, Math.min(layout.yRoof, fromWindshield, fromRear));
}

function cabinSection(layout: CarLayout, tumblehome: number, yTop: number, arcSegments: number): ProfilePoint[] {
  const radius = Math.min(layout.roofCornerRadius, (yTop - layout.yBelt) * 0.5);
  const sideTopY = yTop - radius;
  const cornerX = greenhouseSideX(layout, tumblehome, sideTopY) - radius;
  return [
    [greenhouseSideX(layout, tumblehome, layout.yBelt), layout.yBelt],
    ...arcPoints(cornerX, sideTopY, radius, 0, Math.PI / 2, arcSegments),
    [0, yTop],
  ];
}

export function buildGreenhouseMesh(layout: CarLayout, tumblehome: number, resolution: BodyResolution) {
  const zValues: { z: number; top: number }[] = [];
  const n = resolution.cabinStations;
  const rearVerticalTop = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  zValues.push({ z: layout.zCabinRearBase, top: layout.yBelt });
  if (layout.rearVerticalFraction > 0) zValues.push({ z: layout.zCabinRearBase, top: rearVerticalTop });
  const segments: readonly (readonly [number, number])[] = [
    [layout.zCabinRearBase, layout.zRoofRear],
    [layout.zRoofRear, layout.zRoofFront],
    [layout.zRoofFront, layout.zCowl],
  ];
  for (const [from, to] of segments) {
    for (let k = 1; k <= n; k += 1) {
      const z = from + ((to - from) * k) / n;
      zValues.push({ z, top: cabinTopAt(layout, z) });
    }
  }
  const stations: LoftStation[] = zValues.map(({ z, top }) => ({ z, points: cabinSection(layout, tumblehome, top, resolution.arcSegments) }));
  return buildStationLoftMesh({ stations, capStart: false, capEnd: false, uScaleMeters: 2 });
}

export interface CabinSplits {
  /** z of the front door / rear door split (5 doors) or door / quarter split (3 doors) at the window top. */
  readonly doorSplitZ: number;
  /** z of the rear door / quarter window split (5 doors only). */
  readonly quarterSplitZ: number | null;
}

export function computeCabinSplits(layout: CarLayout, doorCount: string): CabinSplits {
  const yHigh = layout.yRoof - layout.roofCornerRadius - 0.025;
  const front = windshieldZAt(layout, yHigh) - 0.08;
  const rear = rearZAt(layout, yHigh) + 0.11;
  if (doorCount === '3') return { doorSplitZ: rear + (front - rear) * 0.3, quarterSplitZ: null };
  return { doorSplitZ: rear + (front - rear) * 0.55, quarterSplitZ: rear + (front - rear) * 0.2 };
}

export function computeApertures(layout: CarLayout, tumblehome: number, doorCount: string): ApertureSocket[] {
  const yLow = layout.yBelt + 0.04;
  const yHigh = layout.yRoof - layout.roofCornerRadius - 0.025;
  const pillarA = (y: number): number => windshieldZAt(layout, y) - 0.08;
  const pillarC = (y: number): number => rearZAt(layout, y) + 0.11;
  const splits = computeCabinSplits(layout, doorCount);
  const gap = 0.04;
  const k = (greenhouseSideX(layout, tumblehome, layout.yRoof) - greenhouseSideX(layout, tumblehome, layout.yBelt)) / (layout.yRoof - layout.yBelt);
  const apertures: ApertureSocket[] = [];

  const sideWindows: { id: string; rear: (y: number) => number; front: (y: number) => number }[] = [];
  const quarter = splits.quarterSplitZ ?? splits.doorSplitZ;
  sideWindows.push({ id: 'quarter', rear: pillarC, front: () => quarter - gap });
  if (splits.quarterSplitZ !== null) {
    sideWindows.push({ id: 'rear-door', rear: () => quarter + gap, front: () => splits.doorSplitZ - gap });
  }
  sideWindows.push({ id: 'front-door', rear: () => splits.doorSplitZ + gap, front: pillarA });

  for (const side of [1, -1] as const) {
    const normal: VectorTuple = [side, -k, 0];
    for (const opening of sideWindows) {
      const corner = (y: number, z: number): VectorTuple => [side * greenhouseSideX(layout, tumblehome, y), y, z];
      apertures.push({
        id: `window.${opening.id}.${side === 1 ? 'left' : 'right'}`,
        role: 'side',
        corners: [corner(yLow, opening.rear(yLow)), corner(yLow, opening.front(yLow)), corner(yHigh, opening.front(yHigh)), corner(yHigh, opening.rear(yHigh))],
        normal,
      });
    }
  }

  const flatHalf = (y: number, pillar: number): number => greenhouseSideX(layout, tumblehome, y) - layout.roofCornerRadius - pillar;
  const wsLow = layout.yBelt + 0.05;
  const wsHigh = layout.yRoof - 0.05;
  apertures.push({
    id: 'window.windshield',
    role: 'windshield',
    corners: [
      [-flatHalf(wsLow, 0.07), wsLow, windshieldZAt(layout, wsLow)],
      [flatHalf(wsLow, 0.07), wsLow, windshieldZAt(layout, wsLow)],
      [flatHalf(wsHigh, 0.07), wsHigh, windshieldZAt(layout, wsHigh)],
      [-flatHalf(wsHigh, 0.07), wsHigh, windshieldZAt(layout, wsHigh)],
    ],
    normal: [0, 1, 1 / Math.tan(layout.windshieldRakeRadians)],
  });

  const rearLow = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt) + 0.06;
  const rearHigh = layout.yRoof - 0.05;
  apertures.push({
    id: 'window.rear',
    role: 'rear',
    corners: [
      [flatHalf(rearLow, 0.08), rearLow, rearZAt(layout, rearLow)],
      [-flatHalf(rearLow, 0.08), rearLow, rearZAt(layout, rearLow)],
      [-flatHalf(rearHigh, 0.08), rearHigh, rearZAt(layout, rearHigh)],
      [flatHalf(rearHigh, 0.08), rearHigh, rearZAt(layout, rearHigh)],
    ],
    normal: [0, 1, -1 / Math.tan(layout.rearAngleRadians)],
  });
  return apertures;
}
