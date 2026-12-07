// Transverse crown (camber) of the car's top skins: hood and roof (ADR-08, emenda 5).
//
// The crown is one smooth height function over the half width, not a few hand-placed points: the drop below the
// centerline is `crown · h(u)` with `u = x / xEdge`, where `h(0) = 0`, `h'(0) = 0` (flat on the centerline), `h(1) = 1` and
// `h'(1) = 0` (the surface meets the shoulder arc or the roof corner arc, whose tangent is horizontal, without a kink).
// `h' = c·u^(p-1)·(1 - u^n)` with `c = p(p+n)/n`; `p` sets how flat the middle stays, `n` how tight the roll onto the edge is.
// Integer powers only (`*`, never `Math.pow`): the same numbers on every JS engine.
//
// The sample table spreads points where the curve needs them: the spacing follows the curvature so every segment has about
// the same sagitta, and none turns more than the bend budget. One table per (shape, segment count); every station of a loft
// uses the same one, so the loft keeps one point layout.

export interface CrownShape {
  /** Power of the flat middle (`h ~ u^p` near the centerline). */
  readonly p: number;
  /** Sharpness of the roll onto the edge (`h''(1) = -p·(p+n)`). */
  readonly n: number;
  /** Largest crown depth the surface carries (m): sizes the sample density. */
  readonly designDepth: number;
  /** Narrowest half width the crown spans (m): crown depth over it is the steepest slope the density must follow. */
  readonly designHalfWidth: number;
}

/** Hood crown (34 mm over 0,52–0,84 m): flat middle, drop concentrated toward the fender. */
export const HOOD_CROWN_SHAPE: CrownShape = { p: 3, n: 6, designDepth: 0.034, designHalfWidth: 0.5 };
/** Roof crown (20 mm over 0,57–0,68 m). */
export const ROOF_CROWN_SHAPE: CrownShape = { p: 2, n: 8, designDepth: 0.02, designHalfWidth: 0.55 };

/** The sagitta (m) each segment is sized for; the 0,5 mm limit of the spec leaves the rest as margin. */
const TARGET_SAGITTA_METERS = 0.0004;
/** The bend (rad) between two neighbor segments each is sized for: 2,4° against the 3° limit. */
const TARGET_BEND_RADIANS = (2.4 * Math.PI) / 180;
/** Floor of the sample density (points per unit u): the longest segment of a flat stretch is 1/MIN_DENSITY of the half width. */
const MIN_DENSITY = 2;
const INTEGRATION_STEPS = 1024;

function ipow(base: number, exponent: number): number {
  let result = 1;
  for (let k = 0; k < exponent; k += 1) result *= base;
  return result;
}

const scaleOf = (shape: CrownShape): number => (shape.p * (shape.p + shape.n)) / shape.n;

/** Drop below the centerline as a share of the crown depth: 0 on the centerline, 1 at the edge (`u` in [0, 1]). */
export function crownDrop(shape: CrownShape, u: number): number {
  const c = scaleOf(shape);
  return c * (ipow(u, shape.p) / shape.p - ipow(u, shape.p + shape.n) / (shape.p + shape.n));
}

/** `d(drop)/du`: 0 at both ends. */
export function crownSlope(shape: CrownShape, u: number): number {
  return scaleOf(shape) * ipow(u, shape.p - 1) * (1 - ipow(u, shape.n));
}

/** `d²(drop)/du²`. */
function crownCurvature(shape: CrownShape, u: number): number {
  const c = scaleOf(shape);
  return c * ((shape.p - 1) * ipow(u, shape.p - 2) - (shape.p + shape.n - 1) * ipow(u, shape.p + shape.n - 2));
}

const tables = new Map<string, readonly number[]>();

/**
 * `segments + 1` values of u from 1 (the edge) down to 0 (the centerline), spaced by what the curve needs: the density is the
 * larger of what the sagitta budget asks (`sqrt(depth · |h''| / 8s)`) and what the bend budget asks (`depth/halfWidth · |h''| / bend`).
 */
export function crownSamples(shape: CrownShape, segments: number): readonly number[] {
  const key = `${shape.p}/${shape.n}/${segments}`;
  const cached = tables.get(key);
  if (cached) return cached;
  const slopeScale = shape.designDepth / shape.designHalfWidth;
  const density = (u: number): number => {
    const curvature = Math.abs(crownCurvature(shape, u));
    return Math.max(MIN_DENSITY, Math.sqrt((shape.designDepth * curvature) / (8 * TARGET_SAGITTA_METERS)), (slopeScale * curvature) / TARGET_BEND_RADIANS);
  };
  // Cumulative density on a fine grid (trapezoids), inverted at equal shares by linear interpolation: the points sit
  // where the curve is dear, with no search or iteration to differ between engines.
  const cumulative = [0];
  for (let k = 1; k <= INTEGRATION_STEPS; k += 1) {
    cumulative.push((cumulative[k - 1] as number) + ((density((k - 1) / INTEGRATION_STEPS) + density(k / INTEGRATION_STEPS)) / 2) / INTEGRATION_STEPS);
  }
  const total = cumulative[INTEGRATION_STEPS] as number;
  // From the centerline outward the cell index only grows; the table is stored edge first.
  const values: number[] = [0];
  let cell = 1;
  for (let k = 1; k < segments; k += 1) {
    const share = (total * k) / segments;
    while (cell < INTEGRATION_STEPS && (cumulative[cell] as number) < share) cell += 1;
    const [before, after] = [cumulative[cell - 1] as number, cumulative[cell] as number];
    values.push((cell - 1 + (after > before ? (share - before) / (after - before) : 0)) / INTEGRATION_STEPS);
  }
  values.push(1);
  values.reverse();
  tables.set(key, values);
  return values;
}
