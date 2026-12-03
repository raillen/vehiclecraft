// 2D polygon helpers for flat caps (rear face split into hatch panel and body, pickup tail).
export type Point2 = readonly [number, number];

/** Sutherland–Hodgman clip keeping the side where a·x + b·y + c ≥ 0. Works for any simple polygon. */
export function clipPolygonHalfPlane(polygon: readonly Point2[], a: number, b: number, c: number): Point2[] {
  const out: Point2[] = [];
  const side = (p: Point2): number => a * p[0] + b * p[1] + c;
  for (let i = 0; i < polygon.length; i += 1) {
    const current = polygon[i] as Point2;
    const next = polygon[(i + 1) % polygon.length] as Point2;
    const sc = side(current);
    const sn = side(next);
    if (sc >= 0) out.push(current);
    if ((sc >= 0) !== (sn >= 0)) {
      const t = sc / (sc - sn);
      out.push([current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t]);
    }
  }
  return out;
}

export function signedArea(polygon: readonly Point2[]): number {
  let area = 0;
  for (let i = 0; i < polygon.length; i += 1) {
    const [x0, y0] = polygon[i] as Point2;
    const [x1, y1] = polygon[(i + 1) % polygon.length] as Point2;
    area += x0 * y1 - x1 * y0;
  }
  return area / 2;
}

/** Counter-clockwise copy without near-duplicate consecutive points. */
export function normalizePolygon(polygon: readonly Point2[]): Point2[] {
  const cleaned = polygon.filter((p, i) => {
    const prev = polygon[(i - 1 + polygon.length) % polygon.length] as Point2;
    return Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-5;
  });
  return signedArea(cleaned) < 0 ? cleaned.reverse() : cleaned;
}
