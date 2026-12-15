// Spatial lookup of the segments of a closed ring (a wall or a surface edge), so the physics only looks at the
// few segments near the car instead of every segment of hundreds of rings. Built lazily per ring.
export type RingPoint = readonly [x: number, z: number];

/** Grid cell side: a few car lengths, so a query touches one to four cells. */
const CELL_METERS = 16;

interface RingIndex {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Segment indices (segment i joins point i to point i + 1) per grid cell, ascending. */
  readonly cells: ReadonlyMap<string, readonly number[]>;
  /** Segment indices whose Z span overlaps each horizontal band of one cell's height, ascending. */
  readonly bands: ReadonlyMap<number, readonly number[]>;
}

const indexes = new WeakMap<readonly RingPoint[], RingIndex>();
const cellOf = (value: number): number => Math.floor(value / CELL_METERS);

function pushTo<K>(map: Map<K, number[]>, key: K, segment: number): void {
  const list = map.get(key) ?? [];
  if (list[list.length - 1] !== segment) list.push(segment);
  map.set(key, list);
}

function buildIndex(ring: readonly RingPoint[]): RingIndex {
  const cells = new Map<string, number[]>();
  const bands = new Map<number, number[]>();
  ring.forEach(([ax, az], segment) => {
    const [bx, bz] = ring[(segment + 1) % ring.length] as RingPoint;
    for (let band = cellOf(Math.min(az, bz)); band <= cellOf(Math.max(az, bz)); band += 1) {
      pushTo(bands, band, segment);
      for (let column = cellOf(Math.min(ax, bx)); column <= cellOf(Math.max(ax, bx)); column += 1) pushTo(cells, `${column},${band}`, segment);
    }
  });
  const xs = ring.map(([x]) => x);
  const zs = ring.map(([, z]) => z);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), cells, bands };
}

function indexOf(ring: readonly RingPoint[]): RingIndex {
  const existing = indexes.get(ring);
  if (existing) return existing;
  const created = buildIndex(ring);
  indexes.set(ring, created);
  return created;
}

/** Every segment whose bounding box may lie within `radius` of (x, z), in ascending order (a superset). */
export function segmentsNear(ring: readonly RingPoint[], x: number, z: number, radius: number): number[] {
  const { minX, maxX, minZ, maxZ, cells } = indexOf(ring);
  // Most rings (one per building) are nowhere near the car: reject them before touching the grid.
  if (x + radius < minX || x - radius > maxX || z + radius < minZ || z - radius > maxZ) return [];
  const found = new Set<number>();
  for (let column = cellOf(x - radius); column <= cellOf(x + radius); column += 1) {
    for (let band = cellOf(z - radius); band <= cellOf(z + radius); band += 1) {
      for (const segment of cells.get(`${column},${band}`) ?? []) found.add(segment);
    }
  }
  return [...found].sort((first, second) => first - second);
}

/** Every segment whose Z span may include `z`: the only ones a horizontal ray at that height can cross. */
export function segmentsAcross(ring: readonly RingPoint[], z: number): readonly number[] {
  const { minZ, maxZ, bands } = indexOf(ring);
  return z < minZ || z > maxZ ? [] : (bands.get(cellOf(z)) ?? []);
}
