// The buildings of downtown Belo Horizonte (ADR-26), extruded from their BHMap footprints. Walls wear a facade
// kit (ADR-26 addendum, model/play/facade-kits.ts): one geometry per kit, so each kit gets its own texture.
// Roofs share one geometry with the plain concrete material. The surveyed height is the roof over the lowest
// ground, so the top is measured from the lowest corner.
import * as THREE from 'three';
import { groundHeight } from '../../model/play/drive-physics';
import { chooseFacadeKit, sliceFacadeWall, type FacadeKit } from '../../model/play/facade-kits';
import type { TrackBuilding } from '../../model/play/track-buildings';

/** Texture tiles per meter on roofs. */
const TEXTURE_METERS = 4;
/** The base sinks this far under the lowest corner, so a building on a slope never floats. */
const FOUNDATION_DEPTH_METERS = 0.6;
/** Wall tint: near white so the kit's own colours show; a little darker on some buildings so neighbours differ. */
const WALL_BRIGHTNESS_LEVELS: readonly number[] = [1, 0.94, 0.88, 0.97, 0.91];
/** Roof tones: grey concrete and terracotta, the same family the plain blocks used. */
const ROOF_TINTS: readonly number[] = [0xb9b6ae, 0x9e9a92, 0xa89f93, 0xb5735a, 0x8f9ea8];
const ROOF_SHADE = 0.82;
/**
 * Architectural trim in relief, so a facade is not a flat picture on a box: a plinth at the street, a string
 * course on every slice boundary, and a cornice under the roof. Each band stands proud of the wall and has a
 * top face, so it catches the sun and casts a shadow line. Trim is one merged geometry with a tint per building.
 */
const PLINTH_HEIGHT_METERS = 0.5;
const PLINTH_PROUD_METERS = 0.1;
const STRING_COURSE_HEIGHT_METERS = 0.16;
const STRING_COURSE_PROUD_METERS = 0.1;
const CORNICE_HEIGHT_METERS = 0.5;
const CORNICE_PROUD_METERS = 0.28;
/**
 * Trim tint relative to the wall tint of the same building: mid warm grey, so a sunlit ledge top reads as a
 * shadow line on the facade instead of a white bar floating over the windows (verified in headless capture).
 */
const TRIM_TINT: readonly [number, number, number] = [0.58, 0.56, 0.53];

export interface StreetBuildingGeometries {
  readonly roofs: THREE.BufferGeometry;
  /** Wall geometry per facade kit that at least one building wears. */
  readonly facades: ReadonlyMap<FacadeKit, THREE.BufferGeometry>;
  /** Plinth, string courses and cornices of every building, in relief over the walls. */
  readonly trims: THREE.BufferGeometry;
}

interface MeshArrays {
  readonly positions: number[];
  readonly uvs: number[];
  readonly colors: number[];
}

function pushVertex(arrays: MeshArrays, position: readonly [number, number, number], uv: readonly [number, number], color: THREE.Color): void {
  arrays.positions.push(...position);
  arrays.uvs.push(...uv);
  arrays.colors.push(color.r, color.g, color.b);
}

const cornersOf = (building: TrackBuilding): [number, number][] =>
  Array.from({ length: building.footprint.length / 2 }, (_, index) => [building.footprint[index * 2] ?? 0, building.footprint[index * 2 + 1] ?? 0]);

interface WallSpan {
  readonly bottom: number;
  readonly top: number;
  /** Where the lowest ground is, so the kit's slices (measured from it) land at the right height. */
  readonly groundLevel: number;
}

/** One protruding horizontal band of trim along one wall edge, in world heights. */
interface TrimBand {
  readonly bottom: number;
  readonly top: number;
  readonly proudMeters: number;
}

interface WallQuad {
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
  readonly bottom: number;
  readonly top: number;
  readonly bottomV: number;
  readonly topV: number;
  readonly u0: number;
  readonly u1: number;
}

/** One quad on the wall from corner a to corner b, wound so it faces out of a counter-clockwise footprint. */
function addWallQuad(arrays: MeshArrays, quad: WallQuad, color: THREE.Color): void {
  const [ax, az] = quad.a;
  const [bx, bz] = quad.b;
  pushVertex(arrays, [bx, quad.bottom, bz], [quad.u1, quad.bottomV], color);
  pushVertex(arrays, [ax, quad.bottom, az], [quad.u0, quad.bottomV], color);
  pushVertex(arrays, [ax, quad.top, az], [quad.u0, quad.topV], color);
  pushVertex(arrays, [bx, quad.bottom, bz], [quad.u1, quad.bottomV], color);
  pushVertex(arrays, [ax, quad.top, az], [quad.u0, quad.topV], color);
  pushVertex(arrays, [bx, quad.top, bz], [quad.u1, quad.topV], color);
}

type TrimPoint = readonly [number, number, number];

/**
 * One trim band along the edge a→b: a front face standing proud of the wall (same winding as the wall quad, so
 * it faces out of a counter-clockwise footprint) plus top and bottom faces closing it back to the wall. The band
 * stops short of both corners by its own projection, so the top faces of two bands meeting at a corner never
 * overlap in the same plane.
 */
function addTrimBand(arrays: MeshArrays, cornerA: readonly [number, number], cornerB: readonly [number, number], band: TrimBand, color: THREE.Color): void {
  const [ax, az] = cornerA;
  const [bx, bz] = cornerB;
  const length = Math.hypot(bx - ax, bz - az);
  if (length === 0) return;
  const [directionX, directionZ] = [(bx - ax) / length, (bz - az) / length];
  const [normalX, normalZ] = [directionZ, -directionX];
  const inset = Math.min(band.proudMeters, length * 0.25);
  const startX = ax + directionX * inset;
  const startZ = az + directionZ * inset;
  const endX = bx - directionX * inset;
  const endZ = bz - directionZ * inset;
  const wallStartBottom: TrimPoint = [startX, band.bottom, startZ];
  const wallStartTop: TrimPoint = [startX, band.top, startZ];
  const wallEndBottom: TrimPoint = [endX, band.bottom, endZ];
  const wallEndTop: TrimPoint = [endX, band.top, endZ];
  const frontStartBottom: TrimPoint = [startX + normalX * band.proudMeters, band.bottom, startZ + normalZ * band.proudMeters];
  const frontStartTop: TrimPoint = [startX + normalX * band.proudMeters, band.top, startZ + normalZ * band.proudMeters];
  const frontEndBottom: TrimPoint = [endX + normalX * band.proudMeters, band.bottom, endZ + normalZ * band.proudMeters];
  const frontEndTop: TrimPoint = [endX + normalX * band.proudMeters, band.top, endZ + normalZ * band.proudMeters];
  // Front face, wound like the wall quad: end bottom, start bottom, start top / end bottom, start top, end top.
  for (const point of [frontEndBottom, frontStartBottom, frontStartTop, frontEndBottom, frontStartTop, frontEndTop]) pushVertex(arrays, point, [0, 0], color);
  // Top face, wound to face up.
  for (const point of [wallStartTop, wallEndTop, frontEndTop, wallStartTop, frontEndTop, frontStartTop]) pushVertex(arrays, point, [0, 0], color);
  // Bottom face, wound to face down.
  for (const point of [frontStartBottom, frontEndBottom, wallEndBottom, frontStartBottom, wallEndBottom, wallStartBottom]) pushVertex(arrays, point, [0, 0], color);
}

/** Where the trim bands sit on a wall of this height: plinth, one string course per slice boundary, cornice. */
function trimBandsOf(kit: FacadeKit, span: WallSpan): readonly TrimBand[] {
  const heightMeters = span.top - span.groundLevel;
  const slices = sliceFacadeWall(kit, heightMeters);
  const bands: TrimBand[] = [{ bottom: span.groundLevel, top: span.groundLevel + Math.min(PLINTH_HEIGHT_METERS, heightMeters), proudMeters: PLINTH_PROUD_METERS }];
  for (const slice of slices.slice(0, -1)) {
    const boundary = span.groundLevel + slice.topMeters;
    bands.push({ bottom: boundary - STRING_COURSE_HEIGHT_METERS, top: boundary, proudMeters: STRING_COURSE_PROUD_METERS });
  }
  bands.push({ bottom: span.top - CORNICE_HEIGHT_METERS, top: span.top, proudMeters: CORNICE_PROUD_METERS });
  return bands;
}

/**
 * Foundation strip, then the kit's ground floor, floors and cornice, on every wall of the footprint. U starts
 * at the image's left edge on every wall and runs at the kit's real scale, so no wall opens mid-window at a
 * corner and the texture advance never swims; a tile boundary inside a long wall is the one remaining seam.
 */
function addFacadeWalls(arrays: MeshArrays, trimArrays: MeshArrays, corners: readonly [number, number][], kit: FacadeKit, span: WallSpan, color: THREE.Color, trimColor: THREE.Color): void {
  const slices = sliceFacadeWall(kit, span.top - span.groundLevel);
  const bands = trimBandsOf(kit, span);
  corners.forEach((cornerA, index) => {
    const cornerB = corners[(index + 1) % corners.length] as [number, number];
    const length = Math.hypot(cornerB[0] - cornerA[0], cornerB[1] - cornerA[1]);
    const edge = { a: cornerA, b: cornerB, u0: 0, u1: length / kit.widthMeters };
    addWallQuad(arrays, { ...edge, bottom: span.bottom, top: span.groundLevel, bottomV: kit.bands.bottom, topV: kit.bands.bottom }, color);
    for (const slice of slices) {
      addWallQuad(arrays, { ...edge, bottom: span.groundLevel + slice.bottomMeters, top: span.groundLevel + slice.topMeters, bottomV: slice.bottomV, topV: slice.topV }, color);
    }
    for (const band of bands) addTrimBand(trimArrays, cornerA, cornerB, band, trimColor);
  });
}

function addRoof(arrays: MeshArrays, corners: readonly [number, number][], top: number, color: THREE.Color): void {
  const contour = corners.map(([x, z]) => new THREE.Vector2(x, z));
  for (const triangle of THREE.ShapeUtils.triangulateShape(contour, [])) {
    const [a, b, c] = triangle.map((index) => corners[index] as [number, number]) as [[number, number], [number, number], [number, number]];
    // The roof faces up when (b - a) × (c - a) has a positive Y, i.e. a negative X/Z cross product.
    const facesUp = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
    for (const [x, z] of facesUp ? [a, b, c] : [a, c, b]) pushVertex(arrays, [x, top, z], [x / TEXTURE_METERS, z / TEXTURE_METERS], color);
  }
}

function toGeometry(arrays: MeshArrays): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(arrays.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(arrays.uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(arrays.colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Roofs in one geometry; walls in one geometry per kit; trim in one geometry. Flat normals, a tint per building. */
export function buildStreetBuildingsGeometry(buildings: readonly TrackBuilding[]): StreetBuildingGeometries {
  const roofArrays: MeshArrays = { positions: [], uvs: [], colors: [] };
  const trimArrays: MeshArrays = { positions: [], uvs: [], colors: [] };
  const wallArrays = new Map<FacadeKit, MeshArrays>();
  for (const building of buildings) {
    const corners = cornersOf(building);
    const lowestGround = Math.min(...corners.map(([x, z]) => groundHeight(x, z)));
    const top = lowestGround + building.heightMeters;
    const kit = chooseFacadeKit(building.id, building.heightMeters);
    const kitArrays = wallArrays.get(kit) ?? { positions: [], uvs: [], colors: [] };
    wallArrays.set(kit, kitArrays);

    const brightness = WALL_BRIGHTNESS_LEVELS[building.id % WALL_BRIGHTNESS_LEVELS.length] ?? 1;
    const trimColor = new THREE.Color(TRIM_TINT[0] * brightness, TRIM_TINT[1] * brightness, TRIM_TINT[2] * brightness);
    addFacadeWalls(kitArrays, trimArrays, corners, kit, { bottom: lowestGround - FOUNDATION_DEPTH_METERS, top, groundLevel: lowestGround }, new THREE.Color(brightness, brightness, brightness), trimColor);
    addRoof(roofArrays, corners, top, new THREE.Color(ROOF_TINTS[building.id % ROOF_TINTS.length] ?? 0xb9b6ae).multiplyScalar(ROOF_SHADE));
  }
  return { roofs: toGeometry(roofArrays), trims: toGeometry(trimArrays), facades: new Map([...wallArrays].map(([kit, arrays]) => [kit, toGeometry(arrays)])) };
}
