// Ported from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies
// - hash2: integer hash of wear/lib/01_directional_scuff_scratches.glsl (`hash(vec2)`), uint32 via Math.imul.
// - valueNoise: smoothstep-interpolated lattice noise of the same file (`noise(vec2)`).
// - fbm: 4-octave fbm adapted from wear/lib/12_rust_spread.glsl (`fbm`).
// - voronoi2D: 3x3 cellular Voronoi (F2-F1 edge, F1 distance, cellId) ported from materials/lib/15_leather.glsl (`leather_cells`).
// Changes: explicit seed, lattice wrap (periodic noise) so textures tile without seams, and no sin()-based
// hashes, because CPU output must be bit-identical across engines (docs/decisoes/adr-02-materiais-cpu.md).
// See THIRD_PARTY_NOTICES.md.

// The hash mixes one term per input with XOR, so a lattice lookup computes each column and row term once and shares it.
function columnTerm(cellX: number): number {
  return Math.imul((cellX + 731) | 0, 15485863);
}

function rowTerm(cellY: number): number {
  return Math.imul((cellY + 1871) | 0, 32452843);
}

function seedTerm(seed: number): number {
  return Math.imul(seed | 0, 0x27d4eb2d);
}

function finishHash(terms: number): number {
  let h = Math.imul(terms ^ (terms >>> 13), 49979687);
  h = Math.imul(h ^ (h >>> 16), 67867967);
  return ((h ^ (h >>> 11)) >>> 8) / 16777216;
}

/** Uniform float in [0, 1) for an integer lattice cell. Deterministic on every JS engine. */
export function hash2(cellX: number, cellY: number, seed: number): number {
  return finishHash(columnTerm(cellX) ^ rowTerm(cellY) ^ seedTerm(seed));
}

function wrap(value: number, period: number): number {
  // Texture coordinates are almost always inside the tile already; only its border needs the two remainders.
  if (period <= 0 || (value >= 0 && value < period)) return value;
  return ((value % period) + period) % period;
}

/** Value noise in [0, 1]; periodic with `periodX`/`periodY` lattice cells (0 disables wrapping). */
export function valueNoise(x: number, y: number, seed: number, periodX = 0, periodY = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const column0 = columnTerm(wrap(ix, periodX));
  const column1 = columnTerm(wrap(ix + 1, periodX));
  const seeded = seedTerm(seed);
  const row0 = rowTerm(wrap(iy, periodY)) ^ seeded;
  const row1 = rowTerm(wrap(iy + 1, periodY)) ^ seeded;
  const a = finishHash(column0 ^ row0);
  const b = finishHash(column1 ^ row0);
  const c = finishHash(column0 ^ row1);
  const d = finishHash(column1 ^ row1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/**
 * Periodic fbm in [0, ~1]. The GLSL original rotates each octave; rotation breaks periodicity, so
 * octaves here double the frequency and shift the seed instead (same spectral intent).
 */
export function fbm(u: number, v: number, baseFrequency: number, seed: number, octaves = 4): number {
  let value = 0;
  let weight = 0.53;
  let frequency = baseFrequency;
  for (let octave = 0; octave < octaves; octave += 1) {
    value += weight * valueNoise(u * frequency, v * frequency, seed + octave * 101, frequency, frequency);
    frequency *= 2;
    weight *= 0.5;
  }
  return value;
}

export interface VoronoiSample {
  /** Edge distance (F2 - F1): 0 on a cell border, rising smoothly into the cell interior. */
  edge: number;
  /** Nearest feature-point distance F1 in lattice units. */
  f1: number;
  /** Deterministic per-cell id in [0, 1). */
  cellId: number;
}

/**
 * Periodic 3x3 cellular Voronoi search ported from `materials/lib/15_leather.glsl` (`leather_cells`).
 * Writes into `out` so inner pixel loops allocate zero objects.
 */
export function voronoi2D(
  x: number,
  y: number,
  jitter: number,
  seed: number,
  periodX: number,
  periodY: number,
  out: VoronoiSample,
): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  let f1 = 8;
  let f2 = 8;
  let bestX = 0;
  let bestY = 0;
  const jitterSeedX = seedTerm(seed + 17);
  const jitterSeedY = seedTerm(seed + 53);
  for (let oy = -1; oy <= 1; oy += 1) {
    const cy = wrap(iy + oy, periodY);
    const row = rowTerm(cy);
    for (let ox = -1; ox <= 1; ox += 1) {
      const cx = wrap(ix + ox, periodX);
      const cell = columnTerm(cx) ^ row;
      const jx = finishHash(cell ^ jitterSeedX) - 0.5;
      const jy = finishHash(cell ^ jitterSeedY) - 0.5;
      const rx = ox + 0.5 + jitter * jx - fx;
      const ry = oy + 0.5 + jitter * jy - fy;
      const d = rx * rx + ry * ry;
      if (d < f1) {
        f2 = f1;
        f1 = d;
        bestX = cx;
        bestY = cy;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  const s1 = Math.sqrt(f1);
  const s2 = Math.sqrt(f2);
  out.edge = s2 - s1;
  out.f1 = s1;
  out.cellId = hash2(bestX, bestY, seed + 97);
}

export function gauss(x: number): number {
  return Math.exp(-x * x);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
