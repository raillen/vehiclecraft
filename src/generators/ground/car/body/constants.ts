// Tuning constants shared by the body builders of ground.car.
import { SHUT_LINE_GAP_METERS as GAP } from '../../../../model/families/ground/car';

export const OWNER = 'ground.car';
export const INNER_SHELL = 0.024;
/** Outward offset (meters) for gloss-black beltline & pillar appliques so they never Z-fight with body paint. */
export const TRIM_NORMAL_OFFSET = 0.0045;
/** Vertices of different body panels closer than this share one normal: wider than any shut line (one gap, up to 4,2 mm on the diagonal of the curved hood corner). */
export const SEAM_WELD_DISTANCE_METERS = 2 * GAP + 0.0002;
/** Neighbors turned more than this are a real edge (the belt, the wheel-well walls) and keep their own normals. */
export const SEAM_WELD_MAX_ANGLE_RADIANS = (25 * Math.PI) / 180;
/** Closest two stations of one skin may sit (m): a thinner slice is a sliver whose normals the shading cannot follow (ADR-08, emenda 4). */
export const MIN_STATION_GAP_METERS = 0.005;
/** The roof crown's normal may stray this far (radians) from the surface: 0,25°, under the hood's 0,3° limit. */
export const ROOF_NORMAL_TOLERANCE_RADIANS = (0.25 * Math.PI) / 180;
/** Half-width (m) of the window the roof curvature is read over. */
export const CROWN_PROBE_METERS = 0.01;
/** Stations per corner at full detail (LOD 0): a coarser LOD with fewer lets its facets sag with the square of the ratio. */
export const FULL_CORNER_STATIONS = 8;
/** A plan-corner facet (chord) may sag this far (m) from the ideal outline at full detail. */
export const FACET_SAGITTA_METERS = 0.00055;
/** Samples taken along a facet to measure its sag (twice: evenly in z and crowded toward the end, where the outline runs across z). */
export const FACET_SAG_SAMPLES = 16;
/** Closest a plan-corner station may sit to another or to an end cap, within 12 mm of the cap (m): the last slice of a corner is thin by nature. */
export const MIN_END_SLICE_METERS = 0.003;
/** A uniform body station this close to a fixed one only crowds a shut line and is dropped (m), or within this share of the uniform step. */
export const CROWDED_STATION_METERS = 0.012;
export const CROWDED_STATION_STEP_SHARE = 0.25;
/** Painted header above the rear glass (m), measured along the glass. */
export const REAR_HEADER_BAND = 0.04;
/** The rear glass ends this far (m, along the glass) below the roof header fillet, so it stays flat. */
export const REAR_FILLET_CLEARANCE = 0.005;
