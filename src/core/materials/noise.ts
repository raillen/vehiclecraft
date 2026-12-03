// Ported from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies
// - hash2: integer hash of wear/lib/01_directional_scuff_scratches.glsl (`hash(vec2)`), uint32 via Math.imul.
// - valueNoise: smoothstep-interpolated lattice noise of the same file (`noise(vec2)`).
// - fbm: 4-octave fbm with the octave rotation of wear/lib/12_rust_spread.glsl (`fbm`).
// Changes: explicit seed, lattice wrap (periodic noise) so textures tile without seams, and no sin()-based
// hashes, because CPU output must be bit-identical across engines (docs/decisoes/adr-02-materiais-cpu.md).
// See THIRD_PARTY_NOTICES.md.

/** Uniform float in [0, 1) for an integer lattice cell. Deterministic on every JS engine. */
export function hash2(cellX: number, cellY: number, seed: number): number {
  let h =
    Math.imul((cellX + 731) | 0, 15485863) ^ Math.imul((cellY + 1871) | 0, 32452843) ^ Math.imul(seed | 0, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 13), 49979687);
  h = Math.imul(h ^ (h >>> 16), 67867967);
  return ((h ^ (h >>> 11)) >>> 8) / 16777216;
}

function wrap(value: number, period: number): number {
  return period > 0 ? ((value % period) + period) % period : value;
}

/** Value noise in [0, 1]; periodic with `periodX`/`periodY` lattice cells (0 disables wrapping). */
export function valueNoise(x: number, y: number, seed: number, periodX = 0, periodY = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = wrap(ix, periodX);
  const x1 = wrap(ix + 1, periodX);
  const y0 = wrap(iy, periodY);
  const y1 = wrap(iy + 1, periodY);
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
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

export function gauss(x: number): number {
  return Math.exp(-x * x);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
