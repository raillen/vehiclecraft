// Body of ground.car (ADR-08, ADR-11): lower body and greenhouse lofts with holes where movable panels
// are cut out; each panel is rebuilt from the same sections with a 5 mm shut-line gap, an inner shell and
// a hinge pivot. Window apertures are computed on the exact surfaces and attached to the panel they ride on.
import { buildInnerShell, mergeMeshes, relativeToOrigin } from '../../../core/geometry/mesh-math';
import type { MeshData, NamedPivot, PartMaterialSpec, VectorTuple } from '../../../model/assets/contract';
import { SHUT_LINE_GAP_METERS as GAP, type CarLayout, type DoorSpan } from '../../../model/families/ground/car';
import type { ApertureSocket } from '../../../model/modules/glazing';
import type { AddPartInput } from '../../shared/assembly';
import { buildStationLoftGroups, profileArcLength, trimProfile, type LoftStation, type ProfilePoint } from '../../shared/loft';
import { buildExtrudedOutlineMesh, createSurfaceFrame, type OutlinePoint } from '../../shared/panel';
import { clipPolygonHalfPlane, normalizePolygon, type Point2 } from '../../shared/polygon';
import {
  archEdgeAt,
  cabinSection,
  cabinTopAt,
  greenhouseSideX,
  halfWidthAt,
  lowerIndices,
  lowerSection,
  lowerTopAt,
  rearZAt,
} from './sections';

export interface BodyResolution {
  readonly lengthStations: number;
  readonly archStations: number;
  readonly cornerStations: number;
  readonly arcSegments: number;
  readonly cabinStations: number;
  readonly panelStations: number;
}

export interface BodyMaterials {
  readonly lower: PartMaterialSpec;
  readonly upper: PartMaterialSpec;
  readonly inner: PartMaterialSpec;
  readonly jamb: PartMaterialSpec;
}

export interface BodyBuild {
  readonly parts: AddPartInput[];
  readonly pivots: { readonly pivot: NamedPivot; readonly groups: readonly string[] }[];
  readonly apertures: ApertureSocket[];
  /** Node origin of every movable group, for anything else that rides on it (mirrors, handles, plates…). */
  readonly groupOrigins: ReadonlyMap<string, VectorTuple>;
  readonly hatchInnerHalfWidth: number;
}

const OWNER = 'ground.car';
const INNER_SHELL = 0.028;

type Kind = 'regular' | 'outside' | 'inside' | 'key' | 'bed-start' | 'cab-start';

interface StationEntry {
  readonly z: number;
  readonly kind: Kind;
  readonly order: number;
}

function inArch(layout: CarLayout, z: number): number | null {
  for (const axle of [layout.zRearAxle, layout.zFrontAxle]) {
    if (Math.abs(z - axle) < layout.archRadius) return axle;
  }
  return null;
}

/** Lower body station z values: uniform + plan-corner and nose/tail refinements + exact arch ends + every panel boundary. */
function lowerStations(layout: CarLayout, resolution: BodyResolution): StationEntry[] {
  const axles = [layout.zRearAxle, layout.zFrontAxle];
  const margin = 0.02;
  const nearArch = (z: number): boolean => axles.some((axle) => Math.abs(z - axle) < layout.archRadius + margin);
  const entries: StationEntry[] = [];
  const span = layout.zNose - layout.zTail;
  for (let k = 0; k <= resolution.lengthStations; k += 1) {
    const z = layout.zTail + (span * k) / resolution.lengthStations;
    if (k === 0 || k === resolution.lengthStations || !nearArch(z)) entries.push({ z, kind: 'regular', order: 1 });
  }
  for (let k = 1; k < resolution.cornerStations; k += 1) {
    const t = k / resolution.cornerStations;
    for (const z of [layout.zNose - Math.max(layout.noseCornerRadius, layout.noseRoll) * (1 - t), layout.zTail + Math.max(layout.tailCornerRadius, layout.tailRoll) * (1 - t)]) {
      if (!nearArch(z)) entries.push({ z, kind: 'regular', order: 1 });
    }
  }
  for (const axle of axles) {
    const start = axle - layout.archRadius;
    const end = axle + layout.archRadius;
    entries.push({ z: start, kind: 'outside', order: 0 }, { z: start, kind: 'inside', order: 1 });
    for (let k = 1; k < resolution.archStations; k += 1) entries.push({ z: start + ((end - start) * k) / resolution.archStations, kind: 'inside', order: 1 });
    entries.push({ z: end, kind: 'inside', order: 0 }, { z: end, kind: 'outside', order: 1 });
  }
  const keys = [layout.zCowl, layout.zHoodEnd, ...layout.doors.flatMap((door) => [door.zFront, door.zRear])];
  if (layout.rearOpening === 'trunk') keys.push(layout.zCabinRearBase, layout.zTail + layout.tailRoll);
  for (const z of keys) if (!nearArch(z)) entries.push({ z, kind: 'key', order: 1 });
  if (layout.bed) entries.push({ z: layout.bed.zFront, kind: 'bed-start', order: 0 }, { z: layout.bed.zFront, kind: 'cab-start', order: 1 });
  entries.sort((a, b) => a.z - b.z || a.order - b.order);
  const isFixed = (entry: StationEntry): boolean => entry.kind !== 'regular';
  const kept: StationEntry[] = [];
  for (const entry of entries) {
    // Drop a regular station that would crowd a fixed or already kept one (keeps shut lines straight).
    if (!isFixed(entry) && entries.some((other) => other !== entry && isFixed(other) && Math.abs(other.z - entry.z) < 0.012)) continue;
    if (!isFixed(entry) && kept.some((other) => Math.abs(other.z - entry.z) < 0.012)) continue;
    kept.push(entry);
  }
  return kept;
}

function sectionAt(layout: CarLayout, z: number, kind: Kind, flare: number, arcSegments: number): ProfilePoint[] {
  const axle = inArch(layout, z);
  const nearestAxle = Math.abs(z - layout.zFrontAxle) < Math.abs(z - layout.zRearAxle) ? layout.zFrontAxle : layout.zRearAxle;
  const inside = kind === 'inside' || (kind !== 'outside' && axle !== null);
  const sideBottom = inside ? archEdgeAt(layout, z, axle ?? nearestAxle) : layout.yFloor;
  const bed = layout.bed !== null && (z < layout.bed.zFront - 1e-6 || kind === 'bed-start');
  const bedTubTop = bed && inside ? sideBottom + 0.04 : null;
  return lowerSection(layout, z, { sideBottom, flare, arcSegments, bed, bedTubTop });
}

function within(z: number, a: number, b: number): boolean {
  return z > Math.min(a, b) + 1e-6 && z < Math.max(a, b) - 1e-6;
}

function linspace(from: number, to: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
}

/** Panel cut from a profile index range, inset by the shut-line gap, with the parent's texture mapping. */
function panelStations(
  zs: readonly number[],
  sectionFor: (z: number) => ProfilePoint[],
  from: number,
  to: number,
  gapAtStart: boolean,
  gapAtEnd: boolean,
): LoftStation[] {
  return zs.map((z) => {
    const points = sectionFor(z);
    const total = profileArcLength(points);
    const start = profileArcLength(points, from) + (gapAtStart ? GAP : 0);
    const end = profileArcLength(points, to) - (gapAtEnd ? GAP : 0);
    return { z, points: trimProfile(points, start, end), vStart: start / total, vPerMeter: 1 / total };
  });
}

/** Half-plane a·z + b·y + c ≥ 0 in the side-view plane (z forward, y up). */
type Bound = readonly [a: number, b: number, c: number];

const zAtMost = (value: number): Bound => [-1, 0, value];
const zAtLeast = (value: number): Bound => [1, 0, -value];

/** A-pillar line offset: z ≤ windshieldZ(y) − offset. */
function belowPillarA(layout: CarLayout, offset: number): Bound {
  const t = Math.tan(layout.windshieldRakeRadians);
  return [-1, -t, layout.zCowl + layout.yBelt * t - offset];
}

/** C-pillar line offset: z ≥ rearZ(y) + offset on the sloped part (the vertical part is a zAtLeast bound). */
function aboveRearPillar(layout: CarLayout, offset: number): Bound {
  const t = Math.tan(layout.rearAngleRadians);
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  return [1, -t, -(layout.zCabinRearBase - vertical * t + offset)];
}

/** Exact convex window: the band [yLow, yHigh] clipped by every bound; null when too small. */
function windowPolygon(side: 1 | -1, layout: CarLayout, tumblehome: number, bounds: readonly Bound[], yLow: number, yHigh: number): VectorTuple[] | null {
  let polygon: Point2[] = [[layout.zTail - 1, yLow], [layout.zNose + 1, yLow], [layout.zNose + 1, yHigh], [layout.zTail - 1, yHigh]];
  for (const [a, b, c] of bounds) polygon = clipPolygonHalfPlane(polygon, a, b, c);
  // Cut corners whose edges are shorter than 5 cm: frames inset 2–3 cm would fold over them.
  const cleaned = normalizePolygon(polygon);
  for (;;) {
    const index = cleaned.findIndex((p, i) => {
      const next = cleaned[(i + 1) % cleaned.length] as Point2;
      return Math.hypot(next[0] - p[0], next[1] - p[1]) < 0.05;
    });
    if (index < 0 || cleaned.length <= 3) break;
    cleaned.splice((index + 1) % cleaned.length, 1);
  }
  if (cleaned.length < 3) return null;
  const zs = cleaned.map(([z]) => z);
  if (Math.max(...zs) - Math.min(...zs) < 0.12) return null;
  return cleaned.map(([z, y]): VectorTuple => [side * greenhouseSideX(layout, tumblehome, y), y, z]);
}

export function doorHingeOrigin(layout: CarLayout, door: DoorSpan): VectorTuple {
  return [door.side * (layout.halfWidth - 0.01), (layout.yFloor + layout.yBelt) / 2, door.zFront - GAP];
}

export function buildCarBody(
  layout: CarLayout,
  tumblehome: number,
  flare: number,
  resolution: BodyResolution,
  materials: BodyMaterials,
  sunroof: string,
  roofSurfaceY: number,
): BodyBuild {
  const ix = lowerIndices(resolution.arcSegments);
  const parts: AddPartInput[] = [];
  const pivots: { pivot: NamedPivot; groups: string[] }[] = [];
  const groupOrigins = new Map<string, VectorTuple>();
  const lowerFor = (z: number): ProfilePoint[] => sectionAt(layout, z, 'regular', flare, resolution.arcSegments);

  // ---- Lower body with holes ----
  const entries = lowerStations(layout, resolution);
  const stations: LoftStation[] = entries.map((entry) => ({ z: entry.z, points: sectionAt(layout, entry.z, entry.kind, flare, resolution.arcSegments) }));
  const hasTrunk = layout.rearOpening === 'trunk';
  const trunkStart = layout.zTail + layout.tailRoll;
  const lowerGroups = buildStationLoftGroups({
    stations,
    uScaleMeters: 2,
    classify: (s, i, side) => {
      const zMid = ((stations[s]?.z ?? 0) + (stations[s + 1]?.z ?? 0)) / 2;
      for (const door of layout.doors) {
        if (door.side === side && within(zMid, door.zRear, door.zFront) && i >= ix.doorBottom && i < ix.greenhouseBase) return null;
      }
      if (within(zMid, layout.zCowl, layout.zHoodEnd) && i >= ix.greenhouseBase) return null;
      if (hasTrunk && within(zMid, trunkStart, layout.zCabinRearBase) && i >= ix.greenhouseBase) return null;
      return 'body';
    },
  });
  const lowerBody = lowerGroups.get('body');
  if (lowerBody) parts.push({ partId: 'body.lower', label: 'Carroceria', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: lowerBody });

  // ---- Greenhouse with holes ----
  const n = resolution.cabinStations;
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const cabinZs: number[] = [layout.zCabinRearBase];
  for (const [from, to] of [[layout.zCabinRearBase, layout.zRoofRear], [layout.zRoofRear, layout.zRoofFront], [layout.zRoofFront, layout.zCowl]] as const) {
    for (let k = 1; k <= n; k += 1) cabinZs.push(from + ((to - from) * k) / n);
  }
  for (const door of layout.doors) {
    for (const z of [door.zRear, Math.min(door.zFront, layout.zCowl)]) if (z > layout.zCabinRearBase && z < layout.zCowl) cabinZs.push(z);
  }
  const cabinUnique = Array.from(new Set(cabinZs.map((z) => Math.round(z * 1e5) / 1e5))).sort((a, b) => a - b);
  const cabinStations: LoftStation[] = [];
  if (layout.rearVerticalFraction > 0) cabinStations.push({ z: layout.zCabinRearBase, points: cabinSection(layout, tumblehome, layout.yBelt, resolution.arcSegments) });
  for (const z of cabinUnique) {
    const top = z <= layout.zCabinRearBase + 1e-6 ? (layout.rearVerticalFraction > 0 ? vertical : layout.yBelt) : cabinTopAt(layout, z);
    cabinStations.push({ z, points: cabinSection(layout, tumblehome, top, resolution.arcSegments) });
  }
  const hasHatch = layout.rearOpening === 'hatch';
  // On the windshield slope the flat-top segment of every section is the windshield plane: it becomes a hole,
  // so the interior shows through the glass instead of painted (and wrapped) bodywork.
  const flatTop = resolution.arcSegments + 1;
  const onWindshield = (z: number): boolean => z > layout.zRoofFront - 1e-6 && z < layout.zCowl + 1e-6;
  const greenhouseGroups = buildStationLoftGroups({
    stations: cabinStations,
    uScaleMeters: 2,
    classify: (s, i, side) => {
      const zMid = ((cabinStations[s]?.z ?? 0) + (cabinStations[s + 1]?.z ?? 0)) / 2;
      if (hasHatch && zMid < layout.zRoofRear - 1e-6) return null;
      if (i === flatTop && onWindshield(zMid)) return null;
      for (const door of layout.doors) {
        if (door.side === side && within(zMid, door.zRear, Math.min(door.zFront, layout.zCowl)) && i === 0) return null;
      }
      return 'body';
    },
  });
  const greenhouse = greenhouseGroups.get('body');
  if (greenhouse) {
    parts.push({ partId: 'body.greenhouse', label: 'Cabine', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint-upper', material: materials.upper, mesh: greenhouse });
    parts.push({ partId: 'interior.headliner', label: 'Forro interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: materials.inner, mesh: buildInnerShell(greenhouse, INNER_SHELL) });
  }
  const cabinFor = (z: number): ProfilePoint[] => cabinSection(layout, tumblehome, cabinTopAt(layout, z), resolution.arcSegments);

  const addPanel = (group: string, label: string, skins: readonly { mesh: MeshData; material: PartMaterialSpec; slot: string }[], origin: VectorTuple, tags: readonly string[]): void => {
    groupOrigins.set(group, origin);
    skins.forEach((skin, index) => {
      parts.push({
        partId: `${group}.skin${index === 0 ? '' : `-${index}`}`, label, ownerModule: OWNER, tags: ['body', ...tags], materialSlot: skin.slot, material: skin.material,
        mesh: relativeToOrigin(skin.mesh, origin), position: origin, attachGroup: group,
      });
    });
    const inner = mergeMeshes(skins.map((skin) => buildInnerShell(skin.mesh, INNER_SHELL)));
    parts.push({
      partId: `${group}.inner`, label: `${label} (lado interno)`, ownerModule: OWNER, tags: ['interior', ...tags], materialSlot: 'interior', material: materials.inner,
      mesh: relativeToOrigin(inner, origin), position: origin, attachGroup: group,
    });
  };

  // ---- Doors ----
  for (const door of layout.doors) {
    const sides = door.side === 1 ? 'positive' : 'negative';
    const lowerZs = linspace(door.zRear + GAP, door.zFront - GAP, resolution.panelStations);
    const lowerSkin = buildStationLoftGroups({
      stations: panelStations(lowerZs, lowerFor, ix.doorBottom, ix.greenhouseBase, true, false), uScaleMeters: 2, sides,
    }).get('main');
    const frameEnd = Math.min(door.zFront, layout.zCowl);
    const frameZs = linspace(door.zRear + GAP, frameEnd - GAP, Math.max(2, Math.round(resolution.panelStations / 2)));
    const frameSkin = buildStationLoftGroups({ stations: panelStations(frameZs, cabinFor, 0, 1, false, true), uScaleMeters: 2, sides }).get('main');
    const skins = [
      ...(lowerSkin ? [{ mesh: lowerSkin, material: materials.lower, slot: 'paint' }] : []),
      ...(frameSkin ? [{ mesh: frameSkin, material: materials.upper, slot: 'paint-upper' }] : []),
    ];
    const origin = doorHingeOrigin(layout, door);
    addPanel(door.id, door.row === 'front' ? 'Porta dianteira' : 'Porta traseira', skins, origin, ['door']);
    pivots.push({
      pivot: {
        id: door.id, label: `${door.row === 'front' ? 'Porta dianteira' : 'Porta traseira'} ${door.side === 1 ? 'esquerda' : 'direita'}`, parentPivotId: null,
        kind: 'rotation', role: 'door-hinge', ownerModule: OWNER, origin, axis: [0, -door.side, 0], limits: [0, 68], partIds: [],
      },
      groups: [door.id],
    });
    // Door jamb: dark panel behind the opening (seen through the gaps and when the door opens).
    const jambX = door.side * (layout.halfWidth - 0.07);
    const jambFrame = createSurfaceFrame([jambX, (layout.yFloor + layout.yBelt) / 2 + 0.04, (door.zFront + door.zRear) / 2], [door.side, 0, 0], [0, 1, 0]);
    const w = Math.abs(door.zFront - door.zRear);
    const h = layout.yBelt - layout.yFloor - 0.04;
    parts.push({
      partId: `interior.jamb.${door.id}`, label: 'Batente', ownerModule: OWNER, tags: ['interior'], materialSlot: 'jamb', material: materials.jamb,
      mesh: buildExtrudedOutlineMesh({ outline: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], frame: jambFrame, depth: 0 }),
    });
  }

  // ---- Hood ----
  const hoodZs = linspace(layout.zCowl + GAP, layout.zHoodEnd - GAP, resolution.panelStations);
  const hoodSkin = buildStationLoftGroups({ stations: panelStations(hoodZs, lowerFor, ix.greenhouseBase, ix.last, true, false), uScaleMeters: 2 }).get('main');
  if (hoodSkin) {
    const origin: VectorTuple = [0, lowerTopAt(layout, layout.zCowl), layout.zCowl + GAP];
    addPanel('hood', 'Capô', [{ mesh: hoodSkin, material: materials.lower, slot: 'paint' }], origin, ['hood']);
    pivots.push({
      pivot: { id: 'hood', label: 'Capô', parentPivotId: null, kind: 'rotation', role: 'hood-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 58], partIds: [] },
      groups: ['hood'],
    });
  }

  // ---- Trunk lid (sedan) ----
  if (hasTrunk) {
    const trunkZs = linspace(trunkStart + GAP, layout.zCabinRearBase - GAP, Math.max(3, Math.round(resolution.panelStations * 0.6)));
    const trunkSkin = buildStationLoftGroups({ stations: panelStations(trunkZs, lowerFor, ix.greenhouseBase, ix.last, true, false), uScaleMeters: 2 }).get('main');
    if (trunkSkin) {
      const origin: VectorTuple = [0, layout.yBelt, layout.zCabinRearBase - GAP];
      addPanel('trunk', 'Tampa do porta-malas', [{ mesh: trunkSkin, material: materials.lower, slot: 'paint' }], origin, ['trunk']);
      pivots.push({
        pivot: { id: 'trunk', label: 'Porta-malas', parentPivotId: null, kind: 'rotation', role: 'trunk-hinge', ownerModule: OWNER, origin, axis: [1, 0, 0], limits: [0, 72], partIds: [] },
        groups: ['trunk'],
      });
    }
  }

  // ---- Front and rear faces (flat caps); the hatch takes the upper middle of the rear face ----
  const toLoop = (points: readonly ProfilePoint[]): Point2[] => normalizePolygon([...points, ...points.slice(1, -1).reverse().map(([x, y]): Point2 => [-x, y])]);
  const flatCap = (polygon: readonly Point2[], z: number, facing: 1 | -1): MeshData => {
    // Front frame: right = +X; rear frame: right = −X, so mirror x into outline u.
    const frame = createSurfaceFrame([0, 0, z], [0, 0, facing], [0, 1, 0]);
    const outline = normalizePolygon(polygon.map(([x, y]): Point2 => [x * facing, y])) as OutlinePoint[];
    return buildExtrudedOutlineMesh({ outline, frame, depth: 0 });
  };
  const noseSection = sectionAt(layout, layout.zNose, 'regular', flare, resolution.arcSegments);
  parts.push({ partId: 'body.front-face', label: 'Frente', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: flatCap(toLoop(noseSection), layout.zNose, 1) });

  const tailLoop = toLoop(sectionAt(layout, layout.zTail, layout.bed ? 'bed-start' : 'regular', flare, resolution.arcSegments));
  const tailHalf = halfWidthAt(layout, layout.zTail, 0);
  const bumperTop = layout.yFloor + 0.08 + 0.2;
  const lampMaxWidth = Math.min(0.32, tailHalf * 0.5);
  const hatchInnerHalfWidth = Math.max(0.2, tailHalf - lampMaxWidth - 0.05);
  const splitY = layout.bed ? layout.bed.yFloor : bumperTop + 0.02;
  const lowerFace = normalizePolygon(clipPolygonHalfPlane(tailLoop, 0, -1, splitY));
  const rearFaces: MeshData[] = [flatCap(lowerFace, layout.zTail, -1)];
  const upperFace = clipPolygonHalfPlane(tailLoop, 0, 1, -splitY);
  if (layout.bed) {
    // Pickup: only the rail ends above the bed floor; the tailgate fills the middle.
    for (const sign of [1, -1]) {
      const railEnd = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -(tailHalf - layout.bed.wall + 0.001)));
      if (railEnd.length >= 3) rearFaces.push(flatCap(railEnd, layout.zTail, -1));
    }
  } else if (hasHatch) {
    for (const sign of [1, -1]) {
      const sidePiece = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -(hatchInnerHalfWidth + GAP)));
      if (sidePiece.length >= 3) rearFaces.push(flatCap(sidePiece, layout.zTail, -1));
    }
  } else if (upperFace.length >= 3) {
    rearFaces.push(flatCap(normalizePolygon(upperFace), layout.zTail, -1));
  }
  parts.push({ partId: 'body.rear-face', label: 'Traseira', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: mergeMeshes(rearFaces) });

  // ---- Hatch (hatch, wagon, SUV): rear greenhouse + middle of the upper rear face ----
  if (hasHatch) {
    const hatchStations: LoftStation[] = cabinStations.filter((station) => station.z <= layout.zRoofRear + 1e-6);
    const lastHatch = hatchStations[hatchStations.length - 1];
    if (lastHatch) hatchStations[hatchStations.length - 1] = { z: lastHatch.z - GAP, points: cabinFor(lastHatch.z - GAP) };
    const hatchSkin = hatchStations.length >= 2 ? buildStationLoftGroups({ stations: hatchStations, uScaleMeters: 2 }).get('main') : undefined;
    const middle = normalizePolygon(clipPolygonHalfPlane(clipPolygonHalfPlane(upperFace, 1, 0, hatchInnerHalfWidth), -1, 0, hatchInnerHalfWidth));
    const panel = middle.length >= 3 ? flatCap(middle.map(([x, y]): Point2 => [x, Math.max(y, splitY + GAP)]), layout.zTail, -1) : null;
    const origin: VectorTuple = [0, layout.yRoof, layout.zRoofRear];
    const skins = [
      ...(hatchSkin ? [{ mesh: hatchSkin, material: materials.upper, slot: 'paint-upper' }] : []),
      ...(panel ? [{ mesh: panel, material: materials.lower, slot: 'paint' }] : []),
    ];
    addPanel('hatch', 'Tampa traseira', skins, origin, ['hatch']);
    pivots.push({
      pivot: { id: 'hatch', label: 'Tampa traseira', parentPivotId: null, kind: 'rotation', role: 'hatch-hinge', ownerModule: OWNER, origin, axis: [1, 0, 0], limits: [0, 85], partIds: [] },
      groups: ['hatch'],
    });
  }

  // ---- Pickup tailgate ----
  if (layout.bed) {
    const inner = tailHalf - layout.bed.wall;
    const frame = createSurfaceFrame([0, 0, layout.zTail], [0, 0, -1], [0, 1, 0]);
    const outline: OutlinePoint[] = [[-inner + GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yRail - GAP], [-inner + GAP, layout.bed.yRail - GAP]];
    const gate = buildExtrudedOutlineMesh({ outline, frame, depth: 0.05, backOffset: -0.05, includeBack: true });
    const origin: VectorTuple = [0, layout.bed.yFloor, layout.zTail + 0.025];
    groupOrigins.set('tailgate', origin);
    parts.push({ partId: 'tailgate.skin', label: 'Tampa da caçamba', ownerModule: OWNER, tags: ['body', 'tailgate'], materialSlot: 'paint', material: materials.lower, mesh: relativeToOrigin(gate, origin), position: origin, attachGroup: 'tailgate' });
    pivots.push({
      pivot: { id: 'tailgate', label: 'Tampa da caçamba', parentPivotId: null, kind: 'rotation', role: 'tailgate-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 90], partIds: [] },
      groups: ['tailgate'],
    });
  }

  // ---- Windows ----
  const apertures: ApertureSocket[] = [];
  const yLow = layout.yBelt + 0.04;
  const yHigh = layout.yRoof - layout.roofCornerRadius - 0.025;
  const pillarA = belowPillarA(layout, 0.08);
  const pillarC = aboveRearPillar(layout, 0.1);
  const rearVerticalLimit = zAtLeast(layout.zCabinRearBase + 0.1);
  const windowGap = 0.045;
  for (const side of [1, -1] as const) {
    const sideName = side === 1 ? 'left' : 'right';
    const normal: VectorTuple = [side, -(greenhouseSideX(layout, tumblehome, layout.yRoof) - greenhouseSideX(layout, tumblehome, layout.yBelt)) / (layout.yRoof - layout.yBelt), 0];
    for (const door of layout.doors.filter((candidate) => candidate.side === side)) {
      const bounds = [zAtLeast(door.zRear + windowGap), zAtMost(door.zFront - windowGap), pillarA, pillarC, rearVerticalLimit];
      const corners = windowPolygon(side, layout, tumblehome, bounds, yLow, yHigh);
      if (corners) apertures.push({ id: `window.${door.id}`, role: 'side', corners, normal, attachGroup: door.id, attachOrigin: doorHingeOrigin(layout, door), darkBacking: false });
    }
    const quarter = windowPolygon(side, layout, tumblehome, [zAtMost(layout.zDoorsRear - windowGap), pillarC, rearVerticalLimit, pillarA], yLow, yHigh);
    if (quarter) apertures.push({ id: `window.quarter.${sideName}`, role: 'side', corners: quarter, normal, darkBacking: false });
    const firstDoorFront = layout.doors.find((door) => door.side === side && door.row === 'front')?.zFront ?? layout.zCowl;
    const sail = windowPolygon(side, layout, tumblehome, [zAtLeast(firstDoorFront + windowGap), pillarA], yLow, yHigh);
    if (sail) apertures.push({ id: `window.front-quarter.${sideName}`, role: 'side', corners: sail, normal, darkBacking: false });
  }
  const flatHalf = (y: number, pillar: number): number => greenhouseSideX(layout, tumblehome, y) - layout.roofCornerRadius - pillar;
  // The windshield glass follows the hole outline station by station (bottom → top on the right, back down on the left).
  const holeEdge = cabinStations
    .filter((station) => onWindshield(station.z))
    .sort((a, b) => b.z - a.z)
    .map((station): VectorTuple => {
      const [x, y] = station.points[flatTop] ?? [0, 0];
      return [x, y, station.z];
    });
  apertures.push({
    id: 'window.windshield', role: 'windshield', darkBacking: false,
    corners: [...holeEdge, ...holeEdge.map(([x, y, z]): VectorTuple => [-x, y, z]).reverse()],
    normal: [0, 1, 1 / Math.tan(layout.windshieldRakeRadians)],
  });
  const rearLow = vertical + 0.06;
  const rearHigh = layout.yRoof - 0.05;
  if (rearHigh - rearLow > 0.12) {
    apertures.push({
      id: 'window.rear', role: 'rear', darkBacking: false,
      corners: [[flatHalf(rearLow, 0.08), rearLow, rearZAt(layout, rearLow)], [-flatHalf(rearLow, 0.08), rearLow, rearZAt(layout, rearLow)], [-flatHalf(rearHigh, 0.08), rearHigh, rearZAt(layout, rearHigh)], [flatHalf(rearHigh, 0.08), rearHigh, rearZAt(layout, rearHigh)]],
      normal: [0, 1, -1 / Math.tan(layout.rearAngleRadians)],
      ...(hasHatch ? { attachGroup: 'hatch', attachOrigin: groupOrigins.get('hatch') ?? [0, 0, 0] } : {}),
    });
  }

  // ---- Sunroof ----
  if (sunroof !== 'none') {
    const roofLength = layout.zRoofFront - layout.zRoofRear;
    const front = layout.zRoofFront - 0.14;
    const length = sunroof === 'sliding' ? Math.min(0.72, roofLength * 0.45) : Math.max(0.3, roofLength - 0.3);
    const half = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerRadius - (sunroof === 'sliding' ? 0.12 : 0.06);
    const y = roofSurfaceY;
    const origin: VectorTuple = [0, y, front];
    apertures.push({
      id: 'window.sunroof', role: 'canopy', darkBacking: sunroof === 'sliding', normal: [0, 1, 0],
      corners: [[half, y, front - length], [-half, y, front - length], [-half, y, front], [half, y, front]],
      ...(sunroof === 'sliding' ? { attachGroup: 'sunroof', attachOrigin: origin } : {}),
    });
    if (sunroof === 'sliding') {
      groupOrigins.set('sunroof', origin);
      pivots.push({
        pivot: { id: 'sunroof', label: 'Teto solar', parentPivotId: null, kind: 'translation', role: 'sunroof-slide', ownerModule: OWNER, origin, axis: [0, 0, -1], limits: [0, Math.max(0.1, length * 0.75)], partIds: [] },
        groups: ['sunroof'],
      });
    }
  }

  return { parts, pivots, apertures, groupOrigins, hatchInnerHalfWidth };
}
