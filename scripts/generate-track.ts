// Generates the drivable Belo Horizonte slice (ADR-18, ADR-26) from the files scripts/fetch-bh-streets.ts saved:
// - src/model/play/track-layout.ts: the curb rings of the city blocks (inside = sidewalk, outside = street), the
//   medians, the square boundary wall, the start on Avenida Afonso Pena and the terrain grid interpolated from the
//   city's 1 m contour lines, heights relative to the start;
// - src/model/play/track-buildings.ts: every building footprint with its LiDAR height.
// Fails instead of writing when the data cannot give a start on open asphalt or a terrain.
// Usage: npx tsx scripts/generate-track.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { sampleTerrainHeight, type TerrainGrid } from '../src/model/play/terrain';
import { AREA_HALF_SIDE_METERS, project, type Point } from './bh-geodata';

const RESEARCH_FOLDER = new URL('../docs/research/pista-bh/', import.meta.url);
const LAYOUT_OUTPUT_PATH = new URL('../src/model/play/track-layout.ts', import.meta.url);
const BUILDINGS_OUTPUT_PATH = new URL('../src/model/play/track-buildings.ts', import.meta.url);

/** The terrain grid reaches this far past the boundary, so the blocks cut by it still drape onto real ground. */
const TERRAIN_MARGIN_METERS = 120;
const TERRAIN_STEP_METERS = 8;
/** Box-blur radius (two passes): irons out the creases where the nearest contour switches, keeps the real grade. */
const TERRAIN_SMOOTHING_CELLS = 2;
const TERRAIN_SMOOTHING_PASSES = 2;
const START_STREET_NAME = 'Avenida Afonso Pena';
/** The start sits about this far from the obelisk, heading away from it. */
const START_DISTANCE_METERS = 100;
const START_DISTANCE_TOLERANCE_METERS = 40;
/** Open asphalt this wide around the start: no curb, median or building closer. */
const START_CLEARANCE_METERS = 3;
const START_PROBE_STEP_METERS = 1;
/** Consecutive points closer than this are one point. */
const DUPLICATE_POINT_METERS = 0.05;
const MINIMUM_BUILDING_HEIGHT_METERS = 3;
/**
 * The building height is the midpoint between the dominant roof level and the highest LiDAR return: the mode alone
 * understates stepped towers (the median gap to the maximum is 4.6 m in this data), and the maximum alone counts
 * water tanks and antennas as storeys.
 */
const ROOF_HEIGHT_BETWEEN_MODE_AND_MAXIMUM = 0.5;
/** Lane dashes painted from the OpenStreetMap centrelines: 3 m of paint in every 12 m. */
const LANE_DASH_LENGTH_METERS = 3;
const LANE_DASH_CYCLE_METERS = 12;
const LANE_SAMPLE_STEP_METERS = 1;

interface StoredFeature {
  readonly properties: Readonly<Record<string, unknown>>;
  readonly type: string;
  readonly coordinates: unknown;
}

interface StreetWay {
  readonly tags: Readonly<Record<string, string>>;
  readonly points: readonly (readonly [number, number])[];
}

interface Building {
  readonly id: number;
  readonly heightMeters: number;
  readonly footprint: readonly Point[];
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => value !== null && typeof value === 'object' && !Array.isArray(value);

function readLayer(name: string): readonly StoredFeature[] {
  const body: unknown = JSON.parse(readFileSync(new URL(`pbh/${name}.json`, RESEARCH_FOLDER), 'utf8'));
  const features = isRecord(body) ? body.features : undefined;
  if (!Array.isArray(features)) throw new Error(`docs/research/pista-bh/pbh/${name}.json não tem "features"; rode scripts/fetch-bh-streets.ts de novo.`);
  return features.filter((feature): feature is StoredFeature => isRecord(feature) && isRecord(feature.properties) && typeof feature.type === 'string');
}

function readStreets(): readonly StreetWay[] {
  const body: unknown = JSON.parse(readFileSync(new URL('streets.json', RESEARCH_FOLDER), 'utf8'));
  if (!Array.isArray(body)) throw new Error('docs/research/pista-bh/streets.json não é uma lista de vias; rode scripts/fetch-bh-streets.ts de novo.');
  return body.filter((way): way is StreetWay => isRecord(way) && isRecord(way.tags) && Array.isArray(way.points));
}

/** GeoJSON [longitude, latitude] pairs → play meters. */
function toPlay(coordinates: unknown): Point[] {
  if (!Array.isArray(coordinates)) return [];
  return coordinates.flatMap((pair: unknown): Point[] => (Array.isArray(pair) && typeof pair[0] === 'number' && typeof pair[1] === 'number' ? [project(pair[1], pair[0])] : []));
}

/** Outer rings of polygons (holes are courtyards, out of reach of a car) and the parts of line layers. */
function partsOf(feature: StoredFeature): Point[][] {
  const coordinates = Array.isArray(feature.coordinates) ? (feature.coordinates as unknown[]) : [];
  if (feature.type === 'Polygon') return [toPlay(coordinates[0])];
  if (feature.type === 'MultiPolygon') return coordinates.map((polygon) => toPlay(Array.isArray(polygon) ? polygon[0] : undefined));
  if (feature.type === 'MultiLineString') return coordinates.map(toPlay);
  if (feature.type === 'LineString') return [toPlay(coordinates)];
  return [];
}

const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const isClosed = (points: readonly Point[]): boolean => points.length > 2 && distance(points[0] as Point, points[points.length - 1] as Point) < DUPLICATE_POINT_METERS;
const signedArea = (ring: readonly Point[]): number =>
  ring.reduce((sum, [x, z], index) => {
    const [nextX, nextZ] = ring[(index + 1) % ring.length] as Point;
    return sum + (x * nextZ - nextX * z) / 2;
  }, 0);

/** Open (no repeated closing point), deduplicated, rounded to the centimetre, counter-clockwise seen from above. */
function normalizeRing(points: readonly Point[]): Point[] {
  const open = isClosed(points) ? points.slice(0, -1) : points;
  const kept: Point[] = [];
  for (const [x, z] of open) {
    const rounded: Point = [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
    if (kept.length === 0 || distance(kept[kept.length - 1] as Point, rounded) >= DUPLICATE_POINT_METERS) kept.push(rounded);
  }
  return signedArea(kept) < 0 ? kept.reverse() : kept;
}

const isOutsideSquare = ([x, z]: Point): boolean => Math.abs(x) > AREA_HALF_SIDE_METERS || Math.abs(z) > AREA_HALF_SIDE_METERS;

/**
 * Curb lines become sidewalk rings. A few curbs at the edge of the data are open lines; when both ends lie
 * outside the drivable square the closing chord runs outside it too, so closing them changes nothing the car
 * can reach. Any other open curb is dropped and counted.
 */
function curbRings(features: readonly StoredFeature[]): { readonly rings: Point[][]; readonly dropped: number } {
  const rings: Point[][] = [];
  let dropped = 0;
  for (const part of features.flatMap(partsOf)) {
    const closable = isClosed(part) || (part.length > 2 && isOutsideSquare(part[0] as Point) && isOutsideSquare(part[part.length - 1] as Point));
    if (closable) rings.push(normalizeRing(part));
    else dropped += 1;
  }
  return { rings: rings.filter((ring) => ring.length >= 3), dropped };
}

/**
 * Height of a building above the lowest ground under it, from the city's LiDAR survey (BHMap EDIFICACAO):
 * MAXMDE is the highest return over the footprint (water tanks, antennas), MODAMDE the most common roof level.
 * Decision (ADR-26 addendum, 14/12/2026): the midpoint between the two, falling back to whichever estimate the
 * survey carries, and never below one storey.
 */
function buildingHeightOf(properties: Readonly<Record<string, unknown>>): number {
  const roofMode = properties.ALT_EST_MODAMDE_MINMDT;
  const roofMaximum = properties.ALT_EST_MAXMDE_MINMDT;
  const isMeasured = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
  const estimatedMeters =
    isMeasured(roofMode) && isMeasured(roofMaximum) && roofMaximum >= roofMode
      ? roofMode + (roofMaximum - roofMode) * ROOF_HEIGHT_BETWEEN_MODE_AND_MAXIMUM
      : isMeasured(roofMode)
        ? roofMode
        : isMeasured(roofMaximum)
          ? roofMaximum
          : MINIMUM_BUILDING_HEIGHT_METERS;
  return Math.max(MINIMUM_BUILDING_HEIGHT_METERS, estimatedMeters);
}

function readBuildings(features: readonly StoredFeature[]): Building[] {
  return features.flatMap((feature) => {
    const id = feature.properties.ID_EDIF;
    if (typeof id !== 'number') return [];
    const heightMeters = buildingHeightOf(feature.properties);
    return partsOf(feature)
      .map(normalizeRing)
      .filter((footprint) => footprint.length >= 3)
      .map((footprint) => ({ id, heightMeters, footprint }));
  });
}

/** Point layers (street lights, traffic signals): [longitude, latitude] projected, kept inside the square. */
function pointFeatures(layerName: string): Point[] {
  return readLayer(layerName)
    .flatMap((feature): Point[] => {
      const coordinates = feature.coordinates;
      return Array.isArray(coordinates) && typeof coordinates[0] === 'number' && typeof coordinates[1] === 'number'
        ? [project(coordinates[1], coordinates[0])]
        : [];
    })
    .filter(([x, z]) => Math.abs(x) <= AREA_HALF_SIDE_METERS && Math.abs(z) <= AREA_HALF_SIDE_METERS);
}

interface RingBounds {
  readonly ring: readonly Point[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

const boundsOf = (ring: readonly Point[]): RingBounds => ({
  ring,
  minX: Math.min(...ring.map(([x]) => x)),
  maxX: Math.max(...ring.map(([x]) => x)),
  minZ: Math.min(...ring.map(([, z]) => z)),
  maxZ: Math.max(...ring.map(([, z]) => z)),
});

/**
 * Lane dashes from the OpenStreetMap centrelines (streets.json): sampled every metre, kept only where both ends
 * sit on PBH asphalt (outside every curb, median and building), and merged into 3 m dashes on a 12 m cycle.
 * Link ramps are skipped: their centrelines hug the junction, not a lane.
 */
function laneMarkings(streets: readonly StreetWay[], obstacles: readonly (readonly Point[])[]): readonly (readonly [number, number, number, number])[] {
  const bounds = obstacles.map(boundsOf);
  const isAsphalt = (point: Point): boolean =>
    Math.abs(point[0]) <= AREA_HALF_SIDE_METERS &&
    Math.abs(point[1]) <= AREA_HALF_SIDE_METERS &&
    !bounds.some(
      (bound) =>
        point[0] >= bound.minX && point[0] <= bound.maxX && point[1] >= bound.minZ && point[1] <= bound.maxZ && insidePolygon(point, bound.ring),
    );
  const segments: [number, number, number, number][] = [];
  for (const way of streets) {
    const highway = way.tags.highway ?? '';
    if (highway.endsWith('_link')) continue;
    const laneCount = Number.parseInt(way.tags.lanes ?? '', 10);
    const hasPaintedLanes = laneCount >= 2 || (!Number.isFinite(laneCount) && (highway === 'primary' || highway === 'secondary'));
    if (!hasPaintedLanes) continue;
    const line = way.points.map(([latitude, longitude]) => project(latitude, longitude));
    let travelledMeters = 0;
    let dashStart: Point | undefined;
    let previous: Point | undefined;
    const flushDash = (end: Point): void => {
      if (dashStart !== undefined && distance(dashStart, end) >= LANE_SAMPLE_STEP_METERS) {
        segments.push([dashStart[0], dashStart[1], end[0], end[1]]);
      }
      dashStart = undefined;
    };
    for (let index = 1; index < line.length; index += 1) {
      const from = line[index - 1] as Point;
      const to = line[index] as Point;
      const steps = Math.max(1, Math.ceil(distance(from, to) / LANE_SAMPLE_STEP_METERS));
      for (let step = 1; step <= steps; step += 1) {
        const point: Point = [from[0] + ((to[0] - from[0]) * step) / steps, from[1] + ((to[1] - from[1]) * step) / steps];
        const stepMeters = distance(previous ?? from, point);
        const inDash = previous !== undefined && travelledMeters % LANE_DASH_CYCLE_METERS < LANE_DASH_LENGTH_METERS;
        if (inDash && isAsphalt(previous as Point) && isAsphalt(point)) {
          dashStart ??= previous;
        } else {
          flushDash(previous ?? point);
        }
        travelledMeters += stepMeters;
        previous = point;
      }
    }
    if (previous !== undefined) flushDash(previous);
  }
  return segments.map((segment): readonly [number, number, number, number] => [
    Math.round(segment[0] * 100) / 100,
    Math.round(segment[1] * 100) / 100,
    Math.round(segment[2] * 100) / 100,
    Math.round(segment[3] * 100) / 100,
  ]);
}

function insidePolygon([x, z]: Point, ring: readonly Point[]): boolean {
  let inside = false;
  ring.forEach(([xi, zi], index) => {
    const [xj, zj] = ring[(index + 1) % ring.length] as Point;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  });
  return inside;
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared));
  return Math.hypot(point[0] - (a[0] + t * dx), point[1] - (a[1] + t * dz));
}

const distanceToRing = (point: Point, ring: readonly Point[]): number =>
  Math.min(...ring.map((corner, index) => distanceToSegment(point, corner, ring[(index + 1) % ring.length] as Point)));

const isOpenAsphalt = (point: Point, obstacles: readonly (readonly Point[])[]): boolean =>
  obstacles.every((ring) => !insidePolygon(point, ring) && distanceToRing(point, ring) >= START_CLEARANCE_METERS);

/** heading 0 = +Z (south), π/2 = +X (east). */
const headingOf = (from: Point, to: Point): number => Math.atan2(to[0] - from[0], to[1] - from[1]);

/**
 * The start: a point of a one-way Afonso Pena carriageway about START_DISTANCE_METERS from the obelisk, heading
 * away from it, with open asphalt all around.
 */
function findStart(streets: readonly StreetWay[], obstacles: readonly (readonly Point[])[]): { readonly point: Point; readonly heading: number } {
  const candidates = streets
    .filter((way) => way.tags.name === START_STREET_NAME && way.tags.oneway === 'yes')
    .flatMap((way) => {
      const line = way.points.map(([latitude, longitude]) => project(latitude, longitude));
      return line.slice(1).flatMap((to, index) => {
        const from = line[index] as Point;
        const steps = Math.max(1, Math.floor(distance(from, to) / START_PROBE_STEP_METERS));
        return Array.from({ length: steps }, (_, step): { readonly point: Point; readonly heading: number } => ({
          point: [from[0] + ((to[0] - from[0]) * step) / steps, from[1] + ((to[1] - from[1]) * step) / steps],
          heading: headingOf(from, to),
        }));
      });
    })
    .filter(({ point, heading }) => Math.abs(Math.hypot(point[0], point[1]) - START_DISTANCE_METERS) < START_DISTANCE_TOLERANCE_METERS && point[0] * Math.sin(heading) + point[1] * Math.cos(heading) > 0)
    .sort((first, second) => Math.abs(Math.hypot(...first.point) - START_DISTANCE_METERS) - Math.abs(Math.hypot(...second.point) - START_DISTANCE_METERS));
  const start = candidates.find(({ point }) => isOpenAsphalt(point, obstacles));
  if (start === undefined) throw new Error(`Nenhum ponto da ${START_STREET_NAME} a ~${START_DISTANCE_METERS} m da Praça Sete tem ${START_CLEARANCE_METERS} m de asfalto livre; confira streets.json e MEIO_FIO_QUADRA.json.`);
  return start;
}

interface ContourSegment {
  readonly a: Point;
  readonly b: Point;
  readonly levelIndex: number;
}

/**
 * Ground height between contour lines: the nearest line and the nearest line one metre above or below it,
 * blended by distance. Exact on every line and linear across a slope; a hilltop inside one ring reads flat.
 */
function contourInterpolator(features: readonly StoredFeature[]): (point: Point) => number {
  const lines = features.flatMap((feature) => {
    const level = feature.properties.COTA_CURVA_NIVEL;
    return typeof level === 'number' ? partsOf(feature).map((points) => ({ level, points })) : [];
  });
  const levels = [...new Set(lines.map(({ level }) => level))].sort((first, second) => first - second);
  if (levels.length < 2) throw new Error('CURVA_NIVEL_SEGMENTADA_1M.json tem menos de duas cotas; rode scripts/fetch-bh-streets.ts de novo.');
  const segments: ContourSegment[] = lines.flatMap(({ level, points }) =>
    points.slice(1).map((b, index) => ({ a: points[index] as Point, b, levelIndex: levels.indexOf(level) })),
  );
  const nearestByLevel = new Float64Array(levels.length);
  return (point) => {
    nearestByLevel.fill(Number.POSITIVE_INFINITY);
    for (const { a, b, levelIndex } of segments) nearestByLevel[levelIndex] = Math.min(nearestByLevel[levelIndex] as number, distanceToSegment(point, a, b));
    let nearest = 0;
    nearestByLevel.forEach((meters, index) => {
      if (meters < (nearestByLevel[nearest] as number)) nearest = index;
    });
    const below = nearestByLevel[nearest - 1] ?? Number.POSITIVE_INFINITY;
    const above = nearestByLevel[nearest + 1] ?? Number.POSITIVE_INFINITY;
    const neighbour = below < above ? nearest - 1 : nearest + 1;
    const nearestMeters = nearestByLevel[nearest] as number;
    const neighbourMeters = Math.min(below, above);
    if (!Number.isFinite(neighbourMeters)) return levels[nearest] as number;
    const share = nearestMeters / (nearestMeters + neighbourMeters);
    return (levels[nearest] as number) + ((levels[neighbour] as number) - (levels[nearest] as number)) * share;
  };
}

function boxBlur(heights: readonly number[], columns: number): number[] {
  return heights.map((_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    let sum = 0;
    let count = 0;
    for (let neighbourRow = row - TERRAIN_SMOOTHING_CELLS; neighbourRow <= row + TERRAIN_SMOOTHING_CELLS; neighbourRow += 1) {
      for (let neighbourColumn = column - TERRAIN_SMOOTHING_CELLS; neighbourColumn <= column + TERRAIN_SMOOTHING_CELLS; neighbourColumn += 1) {
        const height = neighbourColumn >= 0 && neighbourColumn < columns ? heights[neighbourRow * columns + neighbourColumn] : undefined;
        if (height === undefined) continue;
        sum += height;
        count += 1;
      }
    }
    return sum / count;
  });
}

function buildTerrain(heightAt: (point: Point) => number): TerrainGrid {
  const extent = AREA_HALF_SIDE_METERS + TERRAIN_MARGIN_METERS;
  const columns = Math.round((2 * extent) / TERRAIN_STEP_METERS) + 1;
  let heights = Array.from({ length: columns * columns }, (_, index) =>
    heightAt([-extent + (index % columns) * TERRAIN_STEP_METERS, -extent + Math.floor(index / columns) * TERRAIN_STEP_METERS]),
  );
  for (let pass = 0; pass < TERRAIN_SMOOTHING_PASSES; pass += 1) heights = boxBlur(heights, columns);
  return { originX: -extent, originZ: -extent, stepX: TERRAIN_STEP_METERS, stepZ: TERRAIN_STEP_METERS, columns, rows: columns, heights };
}

const formatRing = (ring: readonly Point[]): string => {
  const cells = ring.map(([x, z]) => `[${x.toFixed(2)}, ${z.toFixed(2)}]`);
  const lines: string[] = [];
  for (let index = 0; index < cells.length; index += 8) lines.push(`    ${cells.slice(index, index + 8).join(', ')},`);
  return `  [\n${lines.join('\n')}\n  ]`;
};
const formatRings = (rings: readonly (readonly Point[])[]): string => `[\n${rings.map(formatRing).join(',\n')},\n]`;
const formatPoints = (points: readonly Point[]): string =>
  `[\n${points.map(([x, z]) => `  [${x.toFixed(2)}, ${z.toFixed(2)}],`).join('\n')}\n]`;
const formatLaneMarkings = (segments: readonly (readonly [number, number, number, number])[]): string =>
  `[\n${segments.map(([x, z, endX, endZ]) => `  [${x.toFixed(2)}, ${z.toFixed(2)}, ${endX.toFixed(2)}, ${endZ.toFixed(2)}],`).join('\n')}\n]`;
const formatHeights = (heights: readonly number[], columns: number): string => {
  const lines: string[] = [];
  for (let index = 0; index < heights.length; index += columns) lines.push(`    ${heights.slice(index, index + columns).map((height) => height.toFixed(1)).join(', ')},`);
  return `[\n${lines.join('\n')}\n  ]`;
};

const curbs = curbRings(readLayer('MEIO_FIO_QUADRA'));
const medians = readLayer('CANTEIRO_CENTRAL').flatMap(partsOf).map(normalizeRing).filter((ring) => ring.length >= 3);
const buildings = readBuildings(readLayer('EDIFICACAO'));
const streets = readStreets();
const start = findStart(streets, [...curbs.rings, ...medians, ...buildings.map(({ footprint }) => footprint)]);
const streetLightPoints = pointFeatures('POSTE');
const trafficLightPoints = pointFeatures('SINALIZACAO_SEMAFORICA');
const laneMarkingSegments = laneMarkings(streets, [...curbs.rings, ...medians, ...buildings.map(({ footprint }) => footprint)]);
const rawTerrain = buildTerrain(contourInterpolator(readLayer('CURVA_NIVEL_SEGMENTADA_1M')));
const startHeight = sampleTerrainHeight(rawTerrain, start.point[0], start.point[1]);
const terrain: TerrainGrid = { ...rawTerrain, heights: rawTerrain.heights.map((height) => height - startHeight) };
const half = AREA_HALF_SIDE_METERS;
const boundary: Point[] = [[-half, -half], [-half, half], [half, half], [half, -half]];

writeFileSync(
  LAYOUT_OUTPUT_PATH,
  `// Generated by scripts/generate-track.ts from docs/research/pista-bh (BHMap/IDE-BHGEO, PBH/Prodabel, CC-BY;
// © OpenStreetMap contributors, ODbL); change the script or the data and run it again, never this file.
// ${curbs.rings.length} curb rings (${curbs.dropped} open curbs dropped), ${medians.length} medians, a ${2 * half} m square.
import type { TerrainGrid } from './terrain';

export type TrackPoint = readonly [x: number, z: number];

/** A speed bump across the street: \`heading\` is the direction of travel over it, \`span\` its width. */
export interface TrackBump {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly span: number;
}

/** Curb lines of the city blocks and traffic islands (BHMap MEIO_FIO_QUADRA): inside any of them is sidewalk. */
export const TRACK_CURBS: readonly (readonly TrackPoint[])[] = ${formatRings(curbs.rings)};

/** Medians of the avenues (BHMap CANTEIRO_CENTRAL): planted, raised strips inside the street. */
export const TRACK_MEDIANS: readonly (readonly TrackPoint[])[] = ${formatRings(medians)};

/** The edge of the drivable square: an invisible wall. */
export const TRACK_BOUNDARY: readonly TrackPoint[] = ${formatRing(boundary).trim()};

/** Street-light poles inside the square, from BHMap POSTE: the scene stands a PropCraft light on each point. */
export const TRACK_STREET_LIGHT_POINTS: readonly TrackPoint[] = ${formatPoints(streetLightPoints)};

/** Traffic signals inside the square, from BHMap SINALIZACAO_SEMAFORICA: the scene raises a signal head on each point. */
export const TRACK_TRAFFIC_LIGHT_POINTS: readonly TrackPoint[] = ${formatPoints(trafficLightPoints)};

/** Centreline lane dashes [x, z, endX, endZ] from the OpenStreetMap ways, clipped to PBH asphalt by the generator. */
export const TRACK_LANE_MARKINGS: readonly (readonly [number, number, number, number])[] = ${formatLaneMarkings(laneMarkingSegments)};

/** On ${START_STREET_NAME}, ~${START_DISTANCE_METERS} m from Praça Sete, heading away from it (heading 0 = +Z, π/2 = +X). */
export const TRACK_START = { x: ${start.point[0].toFixed(2)}, z: ${start.point[1].toFixed(2)}, heading: ${start.heading.toFixed(4)} } as const;

/** These streets have no speed bumps; the physics and the scene still support them as data. */
export const TRACK_BUMPS: readonly TrackBump[] = [];

/** Ground heights relative to TRACK_START, interpolated from the city's 1 m contour lines (BHMap)
 * and smoothed over ${TERRAIN_SMOOTHING_CELLS * TERRAIN_STEP_METERS} m. */
export const TRACK_TERRAIN: TerrainGrid = {
  originX: ${terrain.originX.toFixed(2)},
  originZ: ${terrain.originZ.toFixed(2)},
  stepX: ${terrain.stepX.toFixed(3)},
  stepZ: ${terrain.stepZ.toFixed(3)},
  columns: ${terrain.columns},
  rows: ${terrain.rows},
  heights: ${formatHeights(terrain.heights, terrain.columns)},
};
`,
);

const formatBuilding = ({ id, heightMeters, footprint }: Building): string =>
  `  { id: ${id}, heightMeters: ${heightMeters.toFixed(1)}, footprint: [${footprint.flatMap(([x, z]) => [x, z]).join(', ')}] },`;
writeFileSync(
  BUILDINGS_OUTPUT_PATH,
  `// Generated by scripts/generate-track.ts from docs/research/pista-bh/pbh/EDIFICACAO.json (BHMap/IDE-BHGEO,
// PBH/Prodabel, CC-BY); change the script or the data and run it again, never this file. ${buildings.length} footprints.

export interface TrackBuilding {
  /** BHMap ID_EDIF; the parts of one building share it. */
  readonly id: number;
  /** From the lowest ground under the footprint to the roof (city LiDAR survey). */
  readonly heightMeters: number;
  /** Flat x, z pairs in play meters, counter-clockwise seen from above. */
  readonly footprint: readonly number[];
}

export const TRACK_BUILDINGS: readonly TrackBuilding[] = [
${buildings.map(formatBuilding).join('\n')}
];
`,
);

const groundHeights = terrain.heights.filter((_, index) => Math.abs(-half - TERRAIN_MARGIN_METERS + (index % terrain.columns) * TERRAIN_STEP_METERS) <= half);
console.log(`curbs ${curbs.rings.length} (${curbs.dropped} dropped), medians ${medians.length}, buildings ${buildings.length}`);
console.log(`street lights ${streetLightPoints.length}, traffic lights ${trafficLightPoints.length}, lane marking dashes ${laneMarkingSegments.length}`);
console.log(`start (${start.point[0].toFixed(1)}, ${start.point[1].toFixed(1)}) heading ${start.heading.toFixed(3)}, raw ground ${startHeight.toFixed(1)} m`);
console.log(`terrain ${terrain.columns}×${terrain.rows}, relative heights ${Math.min(...groundHeights).toFixed(1)}…${Math.max(...groundHeights).toFixed(1)} m`);
