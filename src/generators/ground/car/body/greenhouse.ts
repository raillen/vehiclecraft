// Greenhouse side of ground.car: cant rail, exact window polygons in side view and the framed side mesh.
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import { createMeshBuilder, finalizeMesh, pushTriangle, pushVertex } from '../../../../core/geometry/mesh-math';
import type { CarLayout } from '../../../../model/families/ground/car';
import { normalize } from '../../../shared/panel';
import { clipPolygonHalfPlane, normalizePolygon, type Point2 } from '../../../shared/polygon';
import { cabinSideTopY, cabinTopAt, greenhouseSideX, greenhouseWallX } from '../sections';

/** Half-plane a·z + b·y + c ≥ 0 in the side-view plane (z forward, y up). */
export type Bound = readonly [a: number, b: number, c: number];

export const zAtMost = (value: number): Bound => [-1, 0, value];
export const zAtLeast = (value: number): Bound => [1, 0, -value];

/** Linearly rising automotive beltline from `yFront` at zCowl to `yFront + rise` at zCabinRearBase. */
export function aboveBeltline(layout: CarLayout, yFront: number, rise: number): Bound {
  const span = Math.max(0.4, layout.zCowl - layout.zCabinRearBase);
  const slope = -rise / span; // negative: rises as z moves rearward
  return [-slope, 1, -(yFront - slope * layout.zCowl)];
}

/** Below the same rising beltline (for the sleek beltline weatherstrip molding). */
export function belowBeltline(layout: CarLayout, yFront: number, rise: number): Bound {
  const [a, b, c] = aboveBeltline(layout, yFront, rise);
  return [-a, -b, -c];
}

/** Exact cant-rail bottom height at z (matches `cabinSection(z).points[1][1]` to 0.000 mm). */
export function sideTopAt(layout: CarLayout, z: number): number {
  return cabinSideTopY(layout, cabinTopAt(layout, z));
}

/**
 * Builds the exact watertight outer polygon in (z, y) for a greenhouse side segment `[zRear, zFront]`.
 * Its upper boundary uses the exact `(z, sideTopAt(z))` points from `sampleZs` so every edge matches
 * `roofLoft`'s `points[1]` cant-rail vertices with zero gap and guaranteed convexity.
 */
export function buildSideSpanOuter(layout: CarLayout, zRear: number, zFront: number, sampleZs: readonly number[]): Point2[] {
  if (zFront - zRear < 1e-4) return [];
  const zs: number[] = [zRear];
  for (const z of sampleZs) {
    if (z > zRear + 1e-4 && z < zFront - 1e-4) zs.push(z);
  }
  zs.push(zFront);

  const pts: Point2[] = [[zRear, layout.yBelt], [zFront, layout.yBelt]];
  for (let k = zs.length - 1; k >= 0; k -= 1) {
    const z = zs[k] as number;
    const y = sideTopAt(layout, z);
    if (y > layout.yBelt + 1e-4) pts.push([z, y]);
  }
  return normalizePolygon(pts);
}

/**
 * Generates inward half-plane bounds parallel to every segment of the exact cant-rail curve `(z, sideTopAt(z))`.
 * Because `sideTopAt(z)` is strictly concave down, clipping any side span against these bounds produces a
 * strictly convex, smoothly arched window opening that stays strictly inside the watertight outer frame.
 */
export function cantRailInsetBounds(
  layout: CarLayout,
  sampleZs: readonly number[],
  insets: { readonly aPillar: number; readonly roof: number; readonly cPillar: number },
): Bound[] {
  const bounds: Bound[] = [];
  for (let k = 0; k < sampleZs.length - 1; k += 1) {
    const z0 = sampleZs[k] as number;
    const z1 = sampleZs[k + 1] as number;
    const dz = z1 - z0;
    if (dz < 1e-4) continue;
    const y0 = sideTopAt(layout, z0);
    const y1 = sideTopAt(layout, z1);
    const dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    if (len < 1e-5) continue;
    const zMid = (z0 + z1) / 2;
    const inset =
      zMid >= layout.zRoofFront - 1e-4
        ? insets.aPillar
        : zMid <= layout.zRoofRear + 1e-4
          ? insets.cPillar
          : insets.roof;
    // Inward unit normal pointing down/into cabin from the top boundary segment (z0,y0)->(z1,y1).
    const nx = dy / len;
    const ny = -dz / len;
    bounds.push([nx, ny, -(nx * z0 + ny * y0 + inset)]);
  }
  return bounds;
}

/** Clips an initial CCW convex polygon by every half-plane bound in (z, y). */
export function clipPolygonByBounds(initial: readonly Point2[], bounds: readonly Bound[]): Point2[] {
  let polygon: Point2[] = [...initial];
  for (const [a, b, c] of bounds) {
    if (polygon.length < 3) return [];
    polygon = clipPolygonHalfPlane(polygon, a, b, c);
  }
  return normalizePolygon(polygon);
}

/** Exact convex window polygon in 2D (z, y) side-view space; null when too small. */
export function windowPolygon2D(outer: readonly Point2[], bounds: readonly Bound[], minSpan = 0.12): Point2[] | null {
  if (outer.length < 3) return null;
  const cleaned = clipPolygonByBounds(outer, bounds);
  for (;;) {
    const index = cleaned.findIndex((p, i) => {
      const next = cleaned[(i + 1) % cleaned.length] as Point2;
      return Math.hypot(next[0] - p[0], next[1] - p[1]) < 0.025;
    });
    if (index < 0 || cleaned.length <= 3) break;
    cleaned.splice((index + 1) % cleaned.length, 1);
  }
  if (cleaned.length < 3) return null;
  const zs = cleaned.map(([z]) => z);
  const ys = cleaned.map(([, y]) => y);
  if (Math.max(...zs) - Math.min(...zs) < minSpan) return null;
  if (Math.max(...ys) - Math.min(...ys) < 0.08) return null;
  return cleaned;
}

export function sidePolygonTo3D(side: 1 | -1, layout: CarLayout, tumblehome: number, poly: readonly Point2[]): VectorTuple[] {
  return poly.map(([z, y]): VectorTuple => [side * greenhouseSideX(layout, tumblehome, y), y, z]);
}

export function greenhouseSideNormal(side: 1 | -1, layout: CarLayout, tumblehome: number): VectorTuple {
  const slope = (greenhouseSideX(layout, tumblehome, layout.yRoof) - greenhouseSideX(layout, tumblehome, layout.yBelt)) / Math.max(1e-6, layout.yRoof - layout.yBelt);
  return normalize([side, -slope, 0]);
}

/** Intersects ray C + t * dir (t > 0) with CCW convex polygon `outer`, returning hit point and edge coordinate [0..N). */
function rayHitConvex(origin: Point2, dir: Point2, outer: readonly Point2[]): { readonly point: Point2; readonly coord: number } | null {
  const n = outer.length;
  let bestT = Infinity;
  let bestPoint: Point2 | null = null;
  let bestCoord = 0;
  for (let j = 0; j < n; j += 1) {
    const a = outer[j] as Point2;
    const b = outer[(j + 1) % n] as Point2;
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const denom = dir[0] * ey - dir[1] * ex;
    if (Math.abs(denom) < 1e-10) continue;
    const qx = a[0] - origin[0];
    const qy = a[1] - origin[1];
    const t = (qx * ey - qy * ex) / denom;
    const u = (qx * dir[1] - qy * dir[0]) / denom;
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && t < bestT) {
      bestT = t;
      const clampedU = Math.max(0, Math.min(1, u));
      bestPoint = [a[0] + ex * clampedU, a[1] + ey * clampedU];
      bestCoord = j + clampedU;
    }
  }
  return bestPoint ? { point: bestPoint, coord: bestCoord } : null;
}

/**
 * Builds a single-sided mesh on the greenhouse side plane covering `outer` minus an optional convex `hole`.
 * Optional `normalOffset` shifts the mesh outward along the plane normal (eliminating Z-fighting on trim overlays).
 */
export function buildSideFrameMesh(
  side: 1 | -1,
  layout: CarLayout,
  tumblehome: number,
  outer: readonly Point2[],
  hole: readonly Point2[] | null,
  normalOffset = 0,
): MeshData | null {
  if (outer.length < 3) return null;
  const builder = createMeshBuilder();
  const normal = greenhouseSideNormal(side, layout, tumblehome);
  const ySpan = Math.max(0.1, layout.yRoof - layout.yBelt);

  const emitVertex = (p: Point2): number => {
    const x = side * greenhouseWallX(layout, tumblehome, p[0], p[1]) + normal[0] * normalOffset;
    const y = p[1] + normal[1] * normalOffset;
    return pushVertex(builder, x, y, p[0], normal[0], normal[1], normal[2], p[0] / 2, (p[1] - layout.yBelt) / ySpan);
  };
  const emitTri = (a: Point2, b: Point2, c: Point2): void => {
    // (+Z) × (+Y) = -X, so CCW in (z,y) faces -X (side === -1); side === +1 reverses to (a, c, b).
    const area2 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area2) < 1e-8) return;
    const ia = emitVertex(a);
    const ib = emitVertex(b);
    const ic = emitVertex(c);
    if (side === -1) pushTriangle(builder, ia, ib, ic);
    else pushTriangle(builder, ia, ic, ib);
  };

  if (!hole || hole.length < 3) {
    let cz = 0;
    let cy = 0;
    for (const p of outer) {
      cz += p[0];
      cy += p[1];
    }
    const center: Point2 = [cz / outer.length, cy / outer.length];
    for (let k = 0; k < outer.length; k += 1) {
      emitTri(center, outer[k] as Point2, outer[(k + 1) % outer.length] as Point2);
    }
    return builder.indices.length > 0 ? finalizeMesh(builder) : null;
  }

  // Hollow surround: project rays from hole centroid through each hole vertex to outer perimeter.
  let cz = 0;
  let cy = 0;
  for (const p of hole) {
    cz += p[0];
    cy += p[1];
  }
  const centroid: Point2 = [cz / hole.length, cy / hole.length];
  const hits: { readonly point: Point2; readonly coord: number }[] = [];
  for (const p of hole) {
    const hit = rayHitConvex(centroid, [p[0] - centroid[0], p[1] - centroid[1]], outer);
    if (!hit) return null;
    hits.push(hit);
  }

  const outerCount = outer.length;
  for (let k = 0; k < hole.length; k += 1) {
    const p0 = hole[k] as Point2;
    const p1 = hole[(k + 1) % hole.length] as Point2;
    const h0 = hits[k]!;
    const h1 = hits[(k + 1) % hole.length]!;

    const chain: Point2[] = [h0.point];
    let stepCoord = Math.floor(h0.coord) + 1;
    let targetCoord = h1.coord;
    if (targetCoord < h0.coord - 1e-6) targetCoord += outerCount;
    for (let guard = 0; guard < outerCount && stepCoord < targetCoord - 1e-5; guard += 1) {
      chain.push(outer[stepCoord % outerCount] as Point2);
      stepCoord += 1;
    }
    chain.push(h1.point);

    for (let r = 0; r < chain.length - 1; r += 1) {
      emitTri(p0, chain[r] as Point2, chain[r + 1] as Point2);
    }
    emitTri(p0, chain[chain.length - 1] as Point2, p1);
  }

  return builder.indices.length > 0 ? finalizeMesh(builder) : null;
}
