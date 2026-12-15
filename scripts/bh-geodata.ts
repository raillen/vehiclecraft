// The geographic frame shared by the BH fetch and generator scripts: the drivable slice and the projection
// from latitude/longitude to the game's metres (X east, Z south, origin at Praça Sete).

/** Praça Sete de Setembro, where the obelisk stands: the world origin. */
export const ORIGIN = { latitude: -19.91916, longitude: -43.93868 } as const;
export const METERS_PER_DEGREE_LATITUDE = 111_320;
const METERS_PER_DEGREE_LONGITUDE = METERS_PER_DEGREE_LATITUDE * Math.cos((ORIGIN.latitude * Math.PI) / 180);

/** Half the side of the drivable square; grow it to expand the city. */
export const AREA_HALF_SIDE_METERS = 350;

/** South, west, north, east of the drivable square, in degrees. */
export const AREA = {
  south: ORIGIN.latitude - AREA_HALF_SIDE_METERS / METERS_PER_DEGREE_LATITUDE,
  west: ORIGIN.longitude - AREA_HALF_SIDE_METERS / METERS_PER_DEGREE_LONGITUDE,
  north: ORIGIN.latitude + AREA_HALF_SIDE_METERS / METERS_PER_DEGREE_LATITUDE,
  east: ORIGIN.longitude + AREA_HALF_SIDE_METERS / METERS_PER_DEGREE_LONGITUDE,
} as const;

export type Point = readonly [number, number];

/** Equirectangular projection: at 700 m the error is far below a centimetre. */
export function project(latitude: number, longitude: number): Point {
  return [(longitude - ORIGIN.longitude) * METERS_PER_DEGREE_LONGITUDE, -(latitude - ORIGIN.latitude) * METERS_PER_DEGREE_LATITUDE];
}
