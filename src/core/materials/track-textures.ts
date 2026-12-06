// Tileable ground textures of the play circuit, baked on the CPU (ADR-02). Surface patterns ported from
// GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies
// - asphalt: urban/lib/01_asphalt_aggregate_and_tar_crack.glsl (two Voronoi stone sizes in bitumen, polished crests).
// - grass: fungi_marine/lib/04_sphagnum_moss_star_carpet.glsl (star-headed tufts, dark peat in the hollows).
// - concrete: urban/lib/02_board_formed_architectural_concrete.glsl (mottling, bug holes, faint board seams).
// - bump: urban/lib/03_retroreflective_road_paint_beads.glsl (worn yellow thermoplastic with glass beads).
// Changes: only the 2D surface patterns (no SDF scene or lighting), integer hash and periodic noise, and stone
// sizes enlarged so they still read from a chase camera. See THIRD_PARTY_NOTICES.md.
import { fbm, hash2, smoothstep, voronoi2D, type VoronoiSample } from './noise';

export type TrackTextureKind = 'asphalt' | 'grass' | 'concrete' | 'bump';

export interface TrackTexture {
  readonly size: number;
  /** sRGB color and tangent-space normal, RGBA8, tileable in both directions. */
  readonly color: Uint8Array<ArrayBuffer>;
  readonly normal: Uint8Array<ArrayBuffer>;
}

type Rgb = readonly [number, number, number];
/** Linear albedo and height of one texel. */
interface Texel {
  readonly albedo: Rgb;
  readonly height: number;
}

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cell: VoronoiSample = { edge: 0, f1: 0, cellId: 0 };

function asphalt(u: number, v: number, seed: number): Texel {
  voronoi2D(u * 44, v * 44, 0.72, seed, 44, 44, cell);
  const coarse = cell.cellId > 0.2 ? smoothstep(0.05, 0.25, cell.edge) : 0;
  const coarseId = cell.cellId;
  voronoi2D(u * 96, v * 96, 0.72, seed + 7, 96, 96, cell);
  const medium = cell.cellId > 0.18 ? smoothstep(0.05, 0.24, cell.edge) * 0.65 : 0;
  const stone = Math.max(coarse, medium);
  const grit = fbm(u, v, 64, seed + 11, 3);
  const binder = mixRgb([0.02, 0.021, 0.024], [0.04, 0.041, 0.044], grit);
  const tone = coarse >= medium ? coarseId : cell.cellId;
  const rock = mixRgb([0.04, 0.042, 0.047], [0.13, 0.128, 0.125], tone * tone);
  // Tire polish on the flattened crests, plus broad patches of wear.
  const worn = 1 + smoothstep(0.75, 1, coarse) * 0.3 + (fbm(u, v, 3, seed + 29) - 0.5) * 0.5;
  const albedo = mixRgb(binder, rock, stone * 0.85);
  return { albedo: [albedo[0] * worn, albedo[1] * worn, albedo[2] * worn], height: stone * 0.8 + grit * 0.2 };
}

function grass(u: number, v: number, seed: number): Texel {
  const cells = 22;
  const x = u * cells;
  const y = v * cells;
  let tip = 0;
  let variety = 0;
  for (let oy = -1; oy <= 1; oy += 1) {
    for (let ox = -1; ox <= 1; ox += 1) {
      const cx = ((Math.floor(x) + ox) % cells + cells) % cells;
      const cy = ((Math.floor(y) + oy) % cells + cells) % cells;
      const dx = x - (Math.floor(x) + ox + 0.2 + 0.6 * hash2(cx, cy, seed));
      const dy = y - (Math.floor(y) + oy + 0.2 + 0.6 * hash2(cx, cy, seed + 1));
      const id = hash2(cx, cy, seed + 2);
      // Star rosette: five or six tapering arms.
      const arms = id > 0.5 ? 6 : 5;
      const reach = 0.85 * (0.62 + 0.38 * Math.abs(Math.cos((Math.atan2(dy, dx) * arms) / 2 + id * 6.283)) ** 2);
      const value = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      if (value > tip) {
        tip = value;
        variety = id;
      }
    }
  }
  const fine = fbm(u, v, 80, seed + 5, 3);
  const leaf = mixRgb(mixRgb([0.03, 0.085, 0.012], [0.13, 0.27, 0.035], tip), [0.2, 0.25, 0.05], variety * 0.45);
  const albedo = mixRgb([0.028, 0.045, 0.016], leaf, smoothstep(0, 0.3, tip));
  const patch = 0.8 + fbm(u, v, 4, seed + 9) * 0.45;
  const speck = 0.85 + fine * 0.3;
  return { albedo: [albedo[0] * patch * speck, albedo[1] * patch * speck, albedo[2] * patch * speck], height: tip * 0.8 + fine * 0.2 };
}

function concrete(u: number, v: number, seed: number): Texel {
  voronoi2D(u * 28, v * 28, 0.9, seed, 28, 28, cell);
  const hole = cell.cellId > 0.8 ? 1 - smoothstep(0.08, 0.22, cell.f1) : 0;
  const mottle = fbm(u, v, 5, seed + 3);
  const grain = fbm(u, v, 48, seed + 4, 3);
  const seam = 1 - smoothstep(0, 0.02, Math.abs(((v * 4) % 1) - 0.5));
  // Near white: the barrier's own color (red or white) multiplies this.
  const shade = 0.62 + mottle * 0.4 + (grain - 0.5) * 0.18 - hole * 0.3 - seam * 0.12;
  return { albedo: [shade, shade, shade * 0.98], height: 0.5 + grain * 0.2 - hole * 0.6 - seam * 0.2 };
}

function bump(u: number, v: number, seed: number): Texel {
  // Diagonal stripes, half yellow paint and half black rubber, with hot-poured wobbly edges.
  const wobble = (fbm(u, v, 16, seed, 3) - 0.5) * 0.05;
  const painted = (((u + v) * 2 + wobble) % 1 + 1) % 1 < 0.5;
  const scuff = smoothstep(0.45, 0.8, fbm(u, v, 7, seed + 2));
  voronoi2D(u * 64, v * 64, 0.64, seed + 6, 64, 64, cell);
  const bead = painted && cell.cellId > 0.55 ? 1 - smoothstep(0.12, 0.3, cell.f1) : 0;
  const base: Rgb = painted ? mixRgb([0.82, 0.54, 0.032], [0.56, 0.39, 0.055], scuff * 0.7) : mixRgb([0.012, 0.012, 0.014], [0.03, 0.03, 0.033], scuff);
  return { albedo: mixRgb(base, [0.95, 0.9, 0.7], bead * 0.7), height: (painted ? 0.6 : 0.4) + bead * 0.4 };
}

const PATTERNS: Readonly<Record<TrackTextureKind, (u: number, v: number, seed: number) => Texel>> = { asphalt, grass, concrete, bump };

export function bakeTrackTexture(kind: TrackTextureKind, size: number, seed: number): TrackTexture {
  const color = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const pattern = PATTERNS[kind];
  const srgb = (linear: number): number => Math.round(Math.min(1, Math.max(0, linear)) ** (1 / 2.2) * 255);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const { albedo, height: h } = pattern((x + 0.5) / size, (y + 0.5) / size, seed);
      const index = y * size + x;
      color.set([srgb(albedo[0]), srgb(albedo[1]), srgb(albedo[2]), 255], index * 4);
      height[index] = h;
    }
  }
  const at = (x: number, y: number): number => height[((y + size) % size) * size + ((x + size) % size)] ?? 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * 1.6;
      const ny = (at(x, y - 1) - at(x, y + 1)) * 1.6;
      const length = Math.hypot(nx, ny, 1);
      normal.set([Math.round((nx / length + 1) * 127.5), Math.round((ny / length + 1) * 127.5), Math.round((1 / length + 1) * 127.5), 255], (y * size + x) * 4);
    }
  }
  return { size, color, normal };
}
