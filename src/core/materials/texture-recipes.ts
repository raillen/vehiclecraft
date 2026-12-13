// Deterministic CPU material baking v3 (docs/decisoes/adr-02-materiais-cpu.md, docs/materials/README.md).
// Every recipe samples, per texel, a color, a height (for the tangent-space normal map), a roughness and a
// metalness, so the viewport and the GLB get three PBR maps from the same buffer.
// Algorithms adapted from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies:
// - wear scratches: wear/lib/01_directional_scuff_scratches.glsl (row-keyed grooves with a gaussian trench);
// - rust front:     wear/lib/12_rust_spread.glsl (fbm threshold field, dark fringe at the front);
// - road dust:      wear/lib/09_rain_cleaned_tracks_through_dust.glsl (dust tones, rain channels, silt edges);
// - cast iron:      metals/lib/05_sand_cast_iron_stipple_and_parting_line.glsl (sand pebble stipple, matte iron);
// - heat tint:      thermal/lib/02_steel_heat_tempering_oxide_band.glsl (iron-oxide tempering spectrum);
// - metallic flake: metals/lib/03_metallic_flake_clearcoat_car_paint.glsl (dual-scale micro-flakes + metallic glint);
// - orange peel:    metals/lib/06_powder_coat_orange_peel_texture.glsl (multi-scale polymer/clearcoat micro-undulation);
// - brushed metal:  metals/lib/01_radial_turned_brushed_aluminum.glsl (fine directional brushed micro-grooves);
// - leather grain:  materials/lib/15_leather.glsl (hierarchical anisotropic Voronoi pebbles, valleys, dome, pores);
// - woven textile:  textiles/lib/10_woven_selvedge.glsl (warp/weft yarn crown, twist micro-striations, shadow);
// - lens optics:    optics/lib/01_fresnel_lens_grooves.glsl & optics/lib/04_corner_cube_retroreflector.glsl.
// Changes: 2D UV space instead of ray-marched scenes, lighting left to PBR, periodic in U/V. See THIRD_PARTY_NOTICES.md.
import {
  getStyleDescriptor,
  type ArtisticStyleId,
  type PaintLayerSpec,
  type PartMaterialSpec,
  type TextureRecipeId,
} from '../../model/assets/contract';
import { quantizeRgbaImageBufferPs1 } from '../color/ps1-quantize';
import { fbm, gauss, hash2, smoothstep, valueNoise, voronoi2D, type VoronoiSample } from './noise';

export interface TextureBakeInput {
  readonly recipe: TextureRecipeId;
  readonly variant: string;
  readonly baseColor: string;
  readonly wear: number;
  readonly dirt: number;
  readonly rust: number;
  readonly seed: number;
  readonly resolution: number;
  readonly quantizeRgb555: boolean;
  readonly saturation: number;
  readonly roughness: number;
  readonly metalness: number;
  readonly paint: PaintLayerSpec | null;
  /** Paint zone: `lower` body, `upper` greenhouse, `detail` small parts (wrap graphics differ per zone). */
  readonly zone: string;
}

export interface TextureImage {
  readonly width: number;
  readonly height: number;
  /** RGBA8, row 0 = V 0 (glTF/WebGL convention without flipY). */
  readonly data: Uint8ClampedArray;
}

export interface MaterialMaps {
  readonly baseColor: TextureImage;
  /** Tangent-space normal map (OpenGL / glTF convention). */
  readonly normal: TextureImage;
  /** glTF metallicRoughness: G = roughness, B = metalness. */
  readonly metallicRoughness: TextureImage;
}

type Rgb = readonly [number, number, number];

interface MutableSample {
  r: number;
  g: number;
  b: number;
  height: number;
  roughness: number;
  metalness: number;
}

const PRIMER_R = 0.55;
const PRIMER_G = 0.57;
const PRIMER_B = 0.58;
const STEEL_R = 0.7;
const STEEL_G = 0.72;
const STEEL_B = 0.74;
// Dust tones of wear/lib/09 (dark road grime → pale dry silt).
const DUST_DARK_R = 0.38;
const DUST_DARK_G = 0.32;
const DUST_DARK_B = 0.24;
const DUST_LIGHT_R = 0.74;
const DUST_LIGHT_G = 0.66;
const DUST_LIGHT_B = 0.51;
const OXIDE_DARK_R = 0.17;
const OXIDE_DARK_G = 0.094;
const OXIDE_DARK_B = 0.072;
const OXIDE_LIGHT_R = 0.614;
const OXIDE_LIGHT_G = 0.315;
const OXIDE_LIGHT_B = 0.153;
// Iron F0 (linear 0.531/0.512/0.496, physicallybased.info) in sRGB: a bare metal needs a metal albedo (ADR-16).
const IRON_R = 0.757;
const IRON_G = 0.745;
const IRON_B = 0.735;

export function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  if (clean.length !== 6 || !Number.isFinite(value)) return [0.6, 0.6, 0.6];
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function adjustSaturation(color: Rgb, saturation: number): [number, number, number] {
  const luma = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
  return [luma + (color[0] - luma) * saturation, luma + (color[1] - luma) * saturation, luma + (color[2] - luma) * saturation];
}

function mixInto(sample: MutableSample, tr: number, tg: number, tb: number, t: number): void {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  sample.r += (tr - sample.r) * k;
  sample.g += (tg - sample.g) * k;
  sample.b += (tb - sample.b) * k;
}

function scaleInto(sample: MutableSample, factor: number): void {
  sample.r *= factor;
  sample.g *= factor;
  sample.b *= factor;
}

const wrap01 = (x: number): number => ((x % 1) + 1) % 1;

/** Row-keyed scuff grooves along U; returns trench intensity in [0, 1]. Periodic in U. */
function scratchTrench(u: number, v: number, wear: number, seed: number): number {
  const rows = 70;
  const rowPosition = v * rows;
  let trench = 0;
  const baseRow = Math.floor(rowPosition);
  const threshold = wear * 0.55;
  for (let offset = -1; offset <= 1; offset += 1) {
    const row = baseRow + offset;
    if (hash2(row, 0, seed + 11) > threshold) continue;
    const start = hash2(row, 1, seed + 13);
    const length = 0.08 + 0.45 * hash2(row, 2, seed + 17);
    const along = wrap01(u - start);
    if (along > length) continue;
    const extent = smoothstep(0, 0.04, along) * (1 - smoothstep(length - 0.06, length, along));
    const width = 0.05 + 0.18 * hash2(row, 3, seed + 19);
    const distance = (rowPosition - row - 0.5 - 0.3 * (hash2(row, 4, seed + 23) - 0.5)) / width;
    const g = gauss(distance) * extent;
    if (g > trench) trench = g;
  }
  return trench;
}

/** Wear, rust and dirt over any sample (zero-allocation in-place mutation). */
function applyAging(
  sample: MutableSample,
  u: number,
  v: number,
  wear: number,
  dirt: number,
  rust: number,
  seed: number,
  subR: number,
  subG: number,
  subB: number,
): void {
  if (wear > 0) {
    const trench = scratchTrench(u, v, wear, seed);
    if (trench > 0.001) {
      mixInto(sample, subR, subG, subB, trench * 0.85);
      sample.height -= trench * 0.5;
      sample.roughness += (0.55 - sample.roughness) * trench;
    }
    const edge = Math.max(smoothstep(0.12, 0, v), smoothstep(0.9, 1, v));
    if (edge > 0.001) {
      const chip = smoothstep(0.55, 0.75, fbm(u, v, 12, seed + 5, 3)) * edge * wear;
      if (chip > 0.001) {
        mixInto(sample, PRIMER_R, PRIMER_G, PRIMER_B, chip);
        sample.height -= chip * 0.3;
      }
    }
  }
  if (rust > 0) {
    // A ferrugem sobe da soleira (V 0) e também nasce na borda de cima do painel (V 1), onde a água para.
    const field = fbm(u, v, 4, seed + 3, 3) * 0.65 + Math.max(1 - v, smoothstep(0.9, 1, v) * 0.9) * 0.55;
    const front = field - (1.2 - rust);
    if (front > 0) {
      const grit = fbm(u, v, 24, seed + 29, 3);
      const amount = smoothstep(0, 0.04, front);
      const gt = smoothstep(0.27, 0.68, grit);
      const oxR = OXIDE_DARK_R + (OXIDE_LIGHT_R - OXIDE_DARK_R) * gt;
      const oxG = OXIDE_DARK_G + (OXIDE_LIGHT_G - OXIDE_DARK_G) * gt;
      const oxB = OXIDE_DARK_B + (OXIDE_LIGHT_B - OXIDE_DARK_B) * gt;
      mixInto(sample, oxR, oxG, oxB, amount);
      sample.roughness += (0.92 - sample.roughness) * amount;
      sample.metalness *= 1 - amount;
      sample.height += amount * (grit - 0.5) * 0.6;
    }
    const halo = Math.abs(front);
    if (halo < 0.12) {
      scaleInto(sample, 1 - 0.34 * Math.exp(-halo * 60) * rust);
    }
  }
  if (dirt > 0) applyRainWashedDust(sample, u, v, dirt, seed);
}

/** Rain channels per texture tile along U (one tile covers 2 m of body length). */
const RAIN_CHANNELS_PER_TILE = 6;
/** Each texel looks at its own lane and both neighbours, so the row keeps one wrapped channel past each tile edge. */
const RAIN_ROW_SLOTS = RAIN_CHANNELS_PER_TILE + 2;
/** Beyond this many sigmas the sediment gaussian is below 1e-21 and cannot change an 8-bit texel. */
const SEDIMENT_CUTOFF_SIGMAS = 7;

/** Channel geometry shared by every texel of one texture row: it depends on V and the seed, never on U. */
interface RainRow {
  readonly lines: Float64Array;
  readonly widths: Float64Array;
  readonly caps: Float64Array;
}

function buildRainRow(v: number, seed: number): RainRow {
  const lines = new Float64Array(RAIN_ROW_SLOTS);
  const widths = new Float64Array(RAIN_ROW_SLOTS);
  const caps = new Float64Array(RAIN_ROW_SLOTS);
  for (let slot = 0; slot < RAIN_ROW_SLOTS; slot += 1) {
    const index = slot - 1;
    const wrapped = (index + RAIN_CHANNELS_PER_TILE) % RAIN_CHANNELS_PER_TILE;
    const phase = 6.28 * hash2(wrapped, 41, seed);
    const center = (index + 0.5 + 0.38 * (hash2(wrapped, 3, seed) - 0.5)) / RAIN_CHANNELS_PER_TILE;
    // Channels start where the rain sheets off a crease (random height) and run down to the sill.
    const top = 0.35 + 0.6 * hash2(wrapped, 6, seed);
    lines[slot] = center + 0.006 * Math.sin(3.3 * v * 6 + phase) + 0.003 * Math.sin(7.7 * v * 6 + 0.4 * phase) + 0.002 * Math.sin(12.2 * v * 6 + phase);
    widths[slot] = (0.0035 + 0.005 * hash2(wrapped, 18, seed)) * (0.88 + 0.19 * valueNoise(v * 54, phase, seed + 59));
    caps[slot] = smoothstep(top + 0.02, top - 0.04, v);
  }
  return { lines, widths, caps };
}

let lastRainRow: { readonly v: number; readonly seed: number; readonly row: RainRow } | null = null;

/** Memo of the last row: textures are baked row by row, so every texel after the first reuses it. */
function rainRowAt(v: number, seed: number): RainRow {
  if (lastRainRow === null || lastRainRow.v !== v || lastRainRow.seed !== seed) {
    lastRainRow = { v, seed, row: buildRainRow(v, seed) };
  }
  return lastRainRow.row;
}

/**
 * Road dust that thickens toward the sills (V 0), with vertical rain-washed channels where water ran off the
 * panel, dust clumps and a silt band dragged along each channel edge. Port of wear/lib/09_rain_cleaned_tracks_
 * through_dust.glsl: same channel centerline (sum of three sines), noise-modulated width and gaussian sediment
 * and wet-edge bands; periodic in U, channels start at random heights instead of at drops on glass.
 */
function applyRainWashedDust(sample: MutableSample, u: number, v: number, dirt: number, seed: number): void {
  const coverage = Math.pow(1 - v, 1.35) * (0.55 + 0.9 * fbm(u, v, 5, seed + 31, 3));
  const amount = Math.min(1, dirt * coverage * 1.35);
  if (amount < 0.002) return;
  const coarse = fbm(u, v, 8, seed + 41, 3);
  const grit = valueNoise(u * 160, v * 160, seed + 43, 160, 160);
  const clumps = smoothstep(0.56, 0.79, valueNoise(u * 64, v * 64, seed + 47, 64, 64)) * (0.22 + 0.78 * coarse);
  // Dust tone: dry pale silt over darker road grime, as in the study's dust mix.
  const tone = 0.42 * coarse + 0.36 * fbm(u, v, 3, seed + 53, 2) + 0.22 * grit;
  let dustR = DUST_DARK_R + (DUST_LIGHT_R - DUST_DARK_R) * tone + 0.067 * (clumps - 0.19);
  let dustG = DUST_DARK_G + (DUST_LIGHT_G - DUST_DARK_G) * tone + 0.067 * (clumps - 0.19);
  let dustB = DUST_DARK_B + (DUST_LIGHT_B - DUST_DARK_B) * tone + 0.067 * (clumps - 0.19);

  let clear = 0;
  let sediment = 0;
  const rainRow = rainRowAt(v, seed);
  const lane = Math.floor(u * RAIN_CHANNELS_PER_TILE);
  for (let slot = lane; slot <= lane + 2; slot += 1) {
    const cap = rainRow.caps[slot] ?? 0;
    if (cap === 0) continue;
    const d = Math.abs(u - (rainRow.lines[slot] ?? 0)) - (rainRow.widths[slot] ?? 0) + 0.0008 * (coarse - 0.5) + 0.0005 * (grit - 0.5);
    clear = Math.max(clear, cap * (1 - smoothstep(-0.0009, 0.0009, d)));
    const sigmas = (d - 0.0016) / 0.0014;
    if (Math.abs(sigmas) < SEDIMENT_CUTOFF_SIGMAS) sediment = Math.max(sediment, cap * gauss(sigmas) * (0.23 + 0.67 * coarse));
  }
  // Silt dragged to the channel edges is darker and denser than the open dust.
  const silt = 0.55 + 0.43 * clumps;
  dustR = dustR + (dustR * silt - dustR) * sediment * 0.91;
  dustG = dustG + (dustG * silt - dustG) * sediment * 0.91;
  dustB = dustB + (dustB * silt - dustB) * sediment * 0.91;
  const dustAmount = amount * (1 - clear * 0.92);
  mixInto(sample, Math.max(0, dustR), Math.max(0, dustG), Math.max(0, dustB), dustAmount);
  sample.roughness += (0.95 - sample.roughness) * dustAmount;
  sample.metalness *= 1 - dustAmount * 0.8;
  sample.height += dustAmount * (clumps * 0.25 + sediment * 0.15);
}

/** Wrap graphics (vinyl livery) using the paint layer's secondary color. Mutates sample RGB in place. */
function applyWrap(
  sample: MutableSample,
  secR: number,
  secG: number,
  secB: number,
  u: number,
  v: number,
  paint: PaintLayerSpec,
  zone: string,
  seed: number,
): void {
  switch (paint.wrap) {
    case 'racing-stripes':
      if (zone !== 'detail' && v > 0.87 && v < 0.972) {
        sample.r = secR;
        sample.g = secG;
        sample.b = secB;
      }
      return;
    case 'side-stripe':
      if (zone === 'lower' && Math.abs(v - 0.62) < 0.035) {
        sample.r = secR;
        sample.g = secG;
        sample.b = secB;
      }
      return;
    case 'two-tone':
      if (zone === 'lower' && v < 0.42) {
        sample.r = secR;
        sample.g = secG;
        sample.b = secB;
      }
      return;
    case 'fade':
      if (zone !== 'upper') {
        const k = 1 - smoothstep(0.15, 0.75, v);
        mixInto(sample, secR, secG, secB, k);
      }
      return;
    case 'camo': {
      const field = fbm(u * 2, v, 3, seed + 77, 3);
      if (field > 0.56) {
        sample.r = secR;
        sample.g = secG;
        sample.b = secB;
      } else if (field < 0.42) {
        sample.r = (sample.r + secR) * 0.3;
        sample.g = (sample.g + secG) * 0.3;
        sample.b = (sample.b + secB) * 0.3;
      }
      return;
    }
    case 'carbon': {
      // 2x2 twill carbon fiber weave with directional specular tow crown
      const cells = 72;
      const cu = Math.floor(u * cells);
      const cv = Math.floor(v * cells);
      const phase = ((cu + cv) % 4 + 4) % 4;
      const horizontal = phase < 2;
      const across = horizontal ? wrap01(v * cells) : wrap01(u * cells);
      const along = horizontal ? wrap01(u * cells) : wrap01(v * cells);
      const tow = Math.sin(across * Math.PI);
      const microFiber = 0.92 + 0.08 * Math.sin(along * Math.PI * 6);
      sample.height += tow * 0.42;
      sample.roughness = 0.14 + 0.16 * (1 - tow);
      sample.metalness = 0;
      const shade = (horizontal ? 0.145 : 0.088) * (0.76 + 0.34 * tow) * microFiber;
      sample.r = shade;
      sample.g = shade * 1.01;
      sample.b = shade * 1.06;
      return;
    }
    case 'none':
      return;
  }
}

/**
 * Dual-scale metallic micro-flakes (`metals/lib/03_metallic_flake_clearcoat_car_paint.glsl`).
 * Clearcoat orange-peel lives on the separate `clearcoatNormalMap` layer in the renderer so the
 * top resin reflects smooth studio ribbons while metallic aluminum flakes sparkle underneath.
 */
function shadePaint(
  sample: MutableSample,
  u: number,
  v: number,
  input: TextureBakeInput,
  secR: number,
  secG: number,
  secB: number,
): void {
  const paint = input.paint;
  if (paint && paint.wrap !== 'none') {
    applyWrap(sample, secR, secG, secB, u, v, paint, input.zone, input.seed);
  }
  const isCarbon = paint?.wrap === 'carbon';
  // Ultra-fine per-texel metallic aluminum shimmer (zero coarse blotches in diffuse albedo!)
  const flake = paint?.flake ?? (input.variant === 'metallic' ? 1 : 0);
  if (flake > 0 && !isCarbon) {
    const res = Math.max(64, input.resolution);
    const px = Math.floor(u * res);
    const py = Math.floor(v * res);
    const f1 = hash2(px, py, input.seed + 7);
    const f2 = hash2(px * 2 + 1, py * 2 + 1, input.seed + 37);
    const micro = ((f1 - 0.5) * 0.02 + (f2 > 0.95 ? (f2 - 0.95) * 0.22 : 0)) * flake;
    scaleInto(sample, 1 + micro);
    // Subtle high-frequency metallic micro-tilt underneath the mirror-smooth clearcoat
    sample.height += ((f1 - 0.5) * 0.028 + (f2 - 0.5) * 0.018) * flake;
    sample.roughness = Math.max(0.06, sample.roughness - Math.max(0, micro) * 0.18);
    sample.metalness = Math.min(0.95, sample.metalness + Math.max(0, micro) * 0.16);
  }
  if (paint?.finish === 'pearl') {
    // Pearlescent flip-flop is driven by physical iridescence; keep base pigment silky smooth
    const shift = (valueNoise(u * 2, v * 2, input.seed + 41, 2, 2) - 0.5) * 0.018;
    sample.r += shift * 0.5;
    sample.b -= shift;
  }
  if (input.wear > 0 || input.dirt > 0 || input.rust > 0) {
    const metallicSub = input.metalness > 0.5;
    applyAging(
      sample,
      u,
      v,
      input.wear,
      input.dirt,
      input.rust,
      input.seed,
      metallicSub ? STEEL_R : PRIMER_R,
      metallicSub ? STEEL_G : PRIMER_G,
      metallicSub ? STEEL_B : PRIMER_B,
    );
  }
}

function shadeRubber(
  sample: MutableSample,
  u: number,
  v: number,
  input: TextureBakeInput,
  pattern: string,
  extra: string | undefined,
): void {
  const microGrain = valueNoise(u * 128, v * 64, input.seed, 128, 64) - 0.5;
  scaleInto(sample, 1 + 0.06 * microGrain);
  sample.height += microGrain * 0.05;
  const inTread = v > 0.28 && v < 0.72;
  if (!inTread) {
    // Molded tire sidewall: satin shoulder sheen + concentric molded sidewall rings + fine radial micro-ribs
    scaleInto(sample, 1.08);
    sample.roughness = Math.max(0.54, sample.roughness - 0.12);
    const sidewallDist = Math.abs(v - (v < 0.5 ? 0.15 : 0.85));
    const band = smoothstep(0.12, 0.06, sidewallDist);
    const radialRib = Math.sin(u * Math.PI * 128) * 0.04 * band;
    const moldingRing = gauss((sidewallDist - 0.055) / 0.008) * 0.12;
    sample.height += radialRib + moldingRing;
    scaleInto(sample, 1 + radialRib * 0.7);
    if (extra === 'whitewall' && (Math.abs(v - 0.13) < 0.042 || Math.abs(v - 0.87) < 0.042)) {
      sample.r = 0.88;
      sample.g = 0.88;
      sample.b = 0.85;
      sample.roughness = 0.45;
    }
  } else if (pattern === 'street') {
    // 4 deep circumferential water grooves + asymmetric angled shoulder blocks + sipes
    const g0 = gauss((v - 0.37) / 0.013);
    const g1 = gauss((v - 0.46) / 0.014);
    const g2 = gauss((v - 0.54) / 0.014);
    const g3 = gauss((v - 0.63) / 0.013);
    const gSum = Math.min(1, g0 + g1 + g2 + g3);
    if (gSum > 0.001) {
      scaleInto(sample, 1 - 0.65 * gSum);
      sample.height -= gSum * 1.15;
      sample.roughness = Math.min(0.96, sample.roughness + gSum * 0.18);
    }
    const isShoulder = v < 0.37 || v > 0.63;
    const slant = v < 0.5 ? 4.2 : -4.2;
    const blockPhase = wrap01(u * (isShoulder ? 44 : 56) + v * slant);
    const lateralGroove = smoothstep(0.08, 0.02, Math.abs(blockPhase - 0.08));
    if (lateralGroove > 0.01) {
      scaleInto(sample, 1 - 0.48 * lateralGroove);
      sample.height -= lateralGroove * (isShoulder ? 0.72 : 0.42);
    }
    const sipePhase = wrap01(u * 88 - v * 2.5);
    if (sipePhase < 0.055) {
      scaleInto(sample, 0.76);
      sample.height -= 0.32;
    }
  } else if (pattern === 'all-terrain') {
    const t = (v - 0.28) / 0.44;
    const row = Math.floor(t * 4);
    const shifted = u * 34 + (row % 2) * 0.5;
    const lugX = smoothstep(0.16, 0.24, wrap01(shifted)) * smoothstep(0.96, 0.88, wrap01(shifted));
    const lugY = smoothstep(0.1, 0.18, wrap01(t * 4)) * smoothstep(0.96, 0.88, wrap01(t * 4));
    const lug = lugX * lugY;
    scaleInto(sample, 0.42 + 0.66 * lug);
    sample.height += lug * 1.15 - 0.8;
    sample.roughness = 0.92 - lug * 0.16;
  }
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

/**
 * Fine directional brushed / lathe-turned aluminum grooves
 * ported from `metals/lib/01_radial_turned_brushed_aluminum.glsl`.
 */
/** Iron-oxide tempering spectrum of thermal/lib/02 (silver → straw → bronze → crimson → peacock → slate → scale). */
const OXIDE_SPECTRUM: readonly (readonly [number, number, Rgb])[] = [
  [0.1, 0.25, [0.84, 0.74, 0.44]],
  [0.26, 0.42, [0.68, 0.37, 0.12]],
  [0.42, 0.56, [0.46, 0.11, 0.28]],
  [0.56, 0.71, [0.11, 0.24, 0.62]],
  [0.71, 0.85, [0.28, 0.33, 0.39]],
  [0.85, 0.97, [0.16, 0.17, 0.19]],
];

/**
 * Heat-tinted exhaust tip: thin-film oxide band of thermal/lib/02_steel_heat_tempering_oxide_band.glsl, mapped
 * along the lathe profile (V) instead of a bar, with noise in the front so the colors do not form rings.
 */
function applyHeatTint(sample: MutableSample, u: number, v: number, seed: number): void {
  const heat = Math.min(1, Math.max(0, (v - 0.3) / 0.7 + 0.12 * (fbm(u, v, 6, seed + 61, 2) - 0.5)));
  let r = sample.r;
  let g = sample.g;
  let b = sample.b;
  for (const [from, to, [cr, cg, cb]] of OXIDE_SPECTRUM) {
    const t = smoothstep(from, to, heat);
    r += (cr - r) * t;
    g += (cg - g) * t;
    b += (cb - b) * t;
  }
  const band = smoothstep(0.08, 0.22, heat) * (1 - smoothstep(0.76, 0.94, heat) * 0.5);
  mixInto(sample, r, g, b, band * 0.75);
  sample.roughness = Math.min(0.6, sample.roughness + band * 0.12);
}

/**
 * Grey cast iron of a brake disc: green-sand pebble stipple of metals/lib/05_sand_cast_iron_stipple_and_parting_
 * line.glsl (coarse + fine cellular pits, matte 0,68–0,84 roughness, warm oxide in the crevices) under the
 * concentric turning grooves of the friction ring, plus the light flash rust every parked disc shows.
 */
function applyCastIron(sample: MutableSample, u: number, v: number, seed: number, cell: VoronoiSample): void {
  voronoi2D(u * 68, v * 68, 0.85, seed + 67, 68, 68, cell);
  const sandPit = smoothstep(0.14, 0.58, cell.f1);
  voronoi2D(u * 155, v * 155, 0.85, seed + 71, 155, 155, cell);
  const finePebble = smoothstep(0.16, 0.64, cell.f1);
  const crest = sandPit * 0.6 + finePebble * 0.4;
  scaleInto(sample, 0.88 + 0.2 * crest);
  sample.height += (crest - 0.5) * 0.3;
  sample.roughness = 0.84 + (0.68 - 0.84) * (sandPit * 0.55 + finePebble * 0.45);
  sample.metalness = 1;
  const patina = 0.22 * smoothstep(0.45, 0.78, fbm(u, v, 7, seed + 73, 3));
  if (patina > 0.002) {
    mixInto(sample, OXIDE_LIGHT_R, OXIDE_LIGHT_G, OXIDE_LIGHT_B, patina);
    sample.roughness += (0.92 - sample.roughness) * patina;
    sample.metalness *= 1 - patina;
  }
}

function shadeTurnedMetal(sample: MutableSample, u: number, v: number, input: TextureBakeInput, cell: VoronoiSample): void {
  // Cast iron and a heat-tinted tip are bare metal (ADR-16): start from the metal's F0, not a coated preset's dark tint.
  if (input.variant === 'cast-iron') mixInto(sample, IRON_R, IRON_G, IRON_B, 1);
  else if (input.variant === 'heat-tint' && sample.metalness < 1) {
    mixInto(sample, STEEL_R, STEEL_G, STEEL_B, 1);
    sample.metalness = 1;
  }
  const fineGroove = valueNoise(u * 12, v * 256, input.seed, 12, 256) - 0.5;
  const microScratch = valueNoise(u * 48, v * 192, input.seed + 19, 48, 192) - 0.5;
  const band = valueNoise(u * 4, v * 32, input.seed + 3, 4, 32) - 0.5;
  const groove = fineGroove * 0.65 + microScratch * 0.35;
  scaleInto(sample, 1 + 0.11 * groove + 0.05 * band);
  sample.height += groove * 0.22;
  sample.roughness = Math.min(0.85, Math.max(0.03, sample.roughness + groove * 0.08 + band * 0.03));
  if (input.variant === 'cast-iron') applyCastIron(sample, u, v, input.seed, cell);
  else if (input.variant === 'heat-tint') applyHeatTint(sample, u, v, input.seed);
  if (input.dirt > 0 || input.rust > 0) {
    applyAging(sample, u, v, 0, input.dirt, input.rust * 0.5, input.seed, STEEL_R, STEEL_G, STEEL_B);
  }
}

/**
 * Automotive matte/satin soft-touch & powder-coat polymer stipple texture
 * ported from `metals/lib/06_powder_coat_orange_peel_texture.glsl`.
 */
function shadePlasticGrain(
  sample: MutableSample,
  u: number,
  v: number,
  input: TextureBakeInput,
  base: Rgb,
  cell: VoronoiSample,
): void {
  // Fine automotive molded soft-touch stipple + subtle macro undulation
  voronoi2D(u * 72, v * 72, 0.78, input.seed + 11, 72, 72, cell);
  const stipple = smoothstep(0.0, 0.34, cell.edge) * (0.7 + 0.3 * (1 - Math.min(1, cell.f1)));
  const peel = valueNoise(u * 36, v * 36, input.seed + 23, 36, 36) - 0.5;
  sample.height += (stipple - 0.5) * 0.24 + peel * 0.08;
  scaleInto(sample, 0.96 + 0.07 * stipple + 0.02 * peel);
  sample.roughness = Math.min(0.92, Math.max(0.32, sample.roughness + (0.5 - stipple) * 0.09));
  if (input.wear > 0 || input.dirt > 0) {
    applyAging(sample, u, v, input.wear * 0.3, input.dirt, 0, input.seed, base[0] * 1.4, base[1] * 1.4, base[2] * 1.4);
  }
}

/**
 * Chamfered 3D-feel automotive honeycomb mesh with deep matte inner cavities and crisp hex ribs.
 */
function shadeHoneycomb(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const cells = 18;
  const x = u * cells;
  const y = v * cells * 1.1547;
  const row = Math.floor(y);
  const shifted = x + (row % 2) * 0.5;
  const cx = shifted - Math.floor(shifted) - 0.5;
  const cy = y - row - 0.5;
  const distance = Math.max(Math.abs(cx) * 1.1547 + Math.abs(cy) * 0.5, Math.abs(cy));
  const rimBevel = smoothstep(0.46, 0.39, distance);
  const cavity = smoothstep(0.39, 0.33, distance);
  // Crisp satin plastic rib wall surrounding a deep pitch-dark recessed air cell
  const wallShade = 1.65 - 0.35 * rimBevel;
  scaleInto(sample, cavity > 0.5 ? 0.16 : wallShade);
  sample.height += (1 - rimBevel) * 0.45 - cavity * 1.25;
  sample.roughness = cavity > 0.5 ? 0.95 : Math.max(0.26, sample.roughness - 0.14);
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

/**
 * Fine automotive micro-twill upholstery & Alcantara yarn texture ported from
 * `textiles/lib/10_woven_selvedge.glsl` — high thread density with subtle organic tonal depth
 * so seats read as tactile OEM cloth rather than oversized zig-zag stripes.
 */
function shadeFabric(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const threads = 72;
  const gx = u * threads;
  const gy = v * threads;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  // Tight 2/2 automotive upholstery micro-twill
  const warpOver = ((ix + iy) % 4 + 4) % 4 < 2;
  const across = warpOver ? fx : fy;
  const along = warpOver ? fy : fx;
  const crown = Math.sqrt(Math.max(0, 1 - Math.pow((across - 0.5) * 1.85, 2)));
  const twist = 0.5 + 0.5 * Math.sin((along * 2.5 + across * 1.5) * Math.PI * 2);
  const gap = smoothstep(0.0, 0.12, across) * smoothstep(1.0, 0.88, across);
  const yarnTone = 0.97 + 0.05 * (hash2(warpOver ? ix : iy, warpOver ? 1 : 2, input.seed + 5) - 0.5);
  const weaveShade = (0.86 + 0.14 * crown + 0.03 * twist * crown) * (0.92 + 0.08 * gap) * yarnTone;
  const microNap = (valueNoise(u * 48, v * 48, input.seed + 13, 48, 48) - 0.5) * 0.055;
  sample.height += crown * gap * 0.28 + twist * crown * 0.04;
  scaleInto(sample, weaveShade + microNap);
  sample.roughness = Math.min(0.96, Math.max(0.76, sample.roughness + (1 - crown) * 0.08));
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

/**
 * Supple automotive Nappa Voronoi pebble leather ported from `materials/lib/15_leather.glsl`
 * (`leather_cells` + `leather_grainCells`: fine wavy cell borders, soft satin pebble domes,
 * subtle valley dye pooling, and gentle natural hide variation).
 */
function shadeLeather(
  sample: MutableSample,
  u: number,
  v: number,
  input: TextureBakeInput,
  c1: VoronoiSample,
  c2: VoronoiSample,
): void {
  const vinyl = input.variant === 'vinyl';
  const freqX = vinyl ? 54 : 48;
  const freqY = vinyl ? 54 : 42;
  const wx = (valueNoise(u * 20, v * 20, input.seed + 3, 20, 20) - 0.5) * 0.14;
  const wy = (valueNoise(u * 20, v * 20, input.seed + 29, 20, 20) - 0.5) * 0.14;
  voronoi2D(u * freqX + wx, v * freqY + wy, 0.8, input.seed + 7, freqX, freqY, c1);
  voronoi2D(u * freqX * 2 + wx * 2, v * freqY * 2 + wy * 2, 0.78, input.seed + 41, freqX * 2, freqY * 2, c2);

  const valleyWidth = vinyl ? 0.15 : 0.22;
  const s1 = smoothstep(0, valleyWidth, c1.edge);
  const s2 = smoothstep(0, valleyWidth * 0.8, c2.edge);
  const valleyDepth = 0.3 + 0.55 * smoothstep(0.2, 0.8, valueNoise(u * 16, v * 16, input.seed + 61, 16, 16));
  const valMask = 1 - valleyDepth * (1 - s1);
  const dome = s1 * (0.18 * (c1.cellId - 0.5) + 0.30 * (1 - Math.min(1, c1.f1)));
  const pebbleHeight = (valMask + dome) * (1 - 0.12 * (1 - s2));
  const crease = smoothstep(0.88, 0.99, valueNoise(u * 10, v * 22, input.seed + 83, 10, 22));
  const relief = vinyl ? 0.18 : 0.38;
  sample.height += (pebbleHeight - 0.75) * relief - crease * (vinyl ? 0.03 : 0.09);
  const valleyAo = 1 - (1 - valMask) * (vinyl ? 0.05 : 0.11) - crease * 0.035;
  scaleInto(sample, valleyAo * (0.985 + 0.03 * c1.cellId));
  const baseRough = vinyl ? 0.46 : Math.min(0.48, sample.roughness);
  sample.roughness = Math.min(0.76, Math.max(0.24, baseRough + (1 - valMask) * 0.14 - dome * 0.07));
  if (input.wear > 0 || input.dirt > 0) {
    applyAging(sample, u, v, input.wear, input.dirt, 0, input.seed, sample.r * 1.25, sample.g * 1.25, sample.b * 1.25);
  }
}

/**
 * Optical lens textures ported from `optics/lib/01_fresnel_lens_grooves.glsl` (headlamp sawtooth optical flutes)
 * and `optics/lib/04_corner_cube_retroreflector.glsl` (taillamp trihedral retroreflector cells).
 */
function shadeLampLens(sample: MutableSample, u: number, v: number, variant: string): void {
  if (variant === 'taillamp' || variant === 'retroreflector') {
    // Trihedral corner-cube retroreflector lattice (3-facet diamond prism array)
    const cells = 28;
    const x = u * cells;
    const y = v * cells * 1.1547;
    const row = Math.floor(y);
    const fx = wrap01(x + (row % 2) * 0.5) - 0.5;
    const fy = wrap01(y) - 0.5;
    const fA = Math.max(0, 0.5 - (fx * 0.866 + fy * 0.5));
    const fB = Math.max(0, 0.5 - (-fx * 0.866 + fy * 0.5));
    const fC = Math.max(0, 0.5 - -fy);
    const apex = Math.min(fA, Math.min(fB, fC));
    const facet = fA > fB && fA > fC ? 1.08 : fB > fC ? 0.94 : 0.84;
    sample.height += apex * 1.2;
    scaleInto(sample, facet * (0.92 + 0.14 * apex));
    sample.roughness = Math.max(0.03, sample.roughness * 0.6);
    return;
  }
  // Headlamp Fresnel sawtooth optical grooves + subtle vertical flutes (`optics/lib/01_fresnel_lens_grooves.glsl`)
  const flute = wrap01(u * 32);
  const saw = flute < 0.86 ? flute / 0.86 : (1 - flute) / 0.14;
  const ringDist = Math.hypot((u - 0.5) * 1.6, v - 0.5);
  const fresnel = wrap01(ringDist * 16);
  const fresnelSaw = fresnel < 0.84 ? fresnel / 0.84 : (1 - fresnel) / 0.16;
  const groove = saw * 0.5 + fresnelSaw * 0.5;
  sample.height += groove * 0.42;
  scaleInto(sample, 0.96 + 0.06 * groove);
  sample.roughness = Math.max(0.02, sample.roughness * 0.5);
}

/** Normal strength per recipe: calibrated for realistic micro-surface PBR without plastic bump artifacts. */
const NORMAL_STRENGTH: Readonly<Record<TextureRecipeId, number>> = {
  paint: 0.48,
  'rubber-tread': 3.2,
  'turned-metal': 0.95,
  'plastic-grain': 0.9,
  glass: 0.18,
  'lamp-lens': 1.9,
  'honeycomb-grille': 3.1,
  fabric: 0.85,
  leather: 1.05,
  flat: 0,
};

function isUniformMaterial(input: TextureBakeInput): boolean {
  if (input.recipe === 'flat') return true;
  if (input.recipe === 'glass') return input.dirt <= 0;
  if (input.recipe === 'paint') {
    const hasAging = input.wear > 0 || input.dirt > 0 || input.rust > 0;
    const hasWrap = input.paint !== null && input.paint.wrap !== 'none';
    const hasFlake = (input.paint?.flake ?? (input.variant === 'metallic' ? 1 : 0)) > 0;
    const hasPearl = input.paint?.finish === 'pearl';
    return !hasAging && !hasWrap && !hasFlake && !hasPearl;
  }
  return false;
}

export function textureCacheKey(input: TextureBakeInput): string {
  return JSON.stringify([
    input.recipe, input.variant, input.baseColor, Math.round(input.wear * 100), Math.round(input.dirt * 100), Math.round(input.rust * 100),
    input.seed, input.resolution, input.quantizeRgb555, Math.round(input.saturation * 100), Math.round(input.roughness * 100),
    Math.round(input.metalness * 100), input.paint, input.zone,
  ]);
}

const clampByte = (value: number): number => Math.round(Math.min(1, Math.max(0, value)) * 255);

export function bakeMaterialMaps(input: TextureBakeInput): MaterialMaps {
  const size = Math.max(4, Math.round(input.resolution));
  const pixelCount = size * size;
  const color = new Uint8ClampedArray(pixelCount * 4);
  const mr = new Uint8ClampedArray(pixelCount * 4);
  const normal = new Uint8ClampedArray(pixelCount * 4);
  const base = adjustSaturation(parseHexColor(input.baseColor), input.saturation);

  // Fast path: uniform surface needs zero per-pixel noise or Sobel pass.
  if (isUniformMaterial(input)) {
    const cr = clampByte(base[0]);
    const cg = clampByte(base[1]);
    const cb = clampByte(base[2]);
    const roughByte = clampByte(input.roughness);
    const metalByte = clampByte(input.metalness);
    for (let i = 0; i < pixelCount * 4; i += 4) {
      color[i] = cr;
      color[i + 1] = cg;
      color[i + 2] = cb;
      color[i + 3] = 255;
      mr[i] = 255;
      mr[i + 1] = roughByte;
      mr[i + 2] = metalByte;
      mr[i + 3] = 255;
      normal[i] = 128;
      normal[i + 1] = 128;
      normal[i + 2] = 255;
      normal[i + 3] = 255;
    }
    if (input.quantizeRgb555) quantizeRgbaImageBufferPs1(color, size, size);
    return {
      baseColor: { width: size, height: size, data: color },
      normal: { width: size, height: size, data: normal },
      metallicRoughness: { width: size, height: size, data: mr },
    };
  }

  const heights = new Float32Array(pixelCount);
  const secondary = input.paint ? adjustSaturation(parseHexColor(input.paint.secondaryColor), input.saturation) : base;
  const [rubberPattern = 'street', rubberExtra] = input.recipe === 'rubber-tread' ? input.variant.split('|') : ['', undefined];
  const sample: MutableSample = { r: base[0], g: base[1], b: base[2], height: 0.5, roughness: input.roughness, metalness: input.metalness };
  const cellA: VoronoiSample = { edge: 0, f1: 0, cellId: 0 };
  const cellB: VoronoiSample = { edge: 0, f1: 0, cellId: 0 };
  let minHeight = Infinity;
  let maxHeight = -Infinity;

  for (let y = 0; y < size; y += 1) {
    const v = (y + 0.5) / size;
    const rowOffset = y * size;
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size;
      sample.r = base[0];
      sample.g = base[1];
      sample.b = base[2];
      sample.height = 0.5;
      sample.roughness = input.roughness;
      sample.metalness = input.metalness;

      switch (input.recipe) {
        case 'paint':
          shadePaint(sample, u, v, input, secondary[0], secondary[1], secondary[2]);
          break;
        case 'rubber-tread':
          shadeRubber(sample, u, v, input, rubberPattern, rubberExtra);
          break;
        case 'turned-metal':
          shadeTurnedMetal(sample, u, v, input, cellA);
          break;
        case 'plastic-grain':
          shadePlasticGrain(sample, u, v, input, base, cellA);
          break;
        case 'glass':
          applyAging(sample, u, v, 0, input.dirt * 0.5, 0, input.seed, base[0], base[1], base[2]);
          break;
        case 'lamp-lens':
          shadeLampLens(sample, u, v, input.variant);
          break;
        case 'honeycomb-grille':
          shadeHoneycomb(sample, u, v, input);
          break;
        case 'fabric':
          shadeFabric(sample, u, v, input);
          break;
        case 'leather':
          shadeLeather(sample, u, v, input, cellA, cellB);
          break;
        case 'flat':
          break;
      }

      const idx = (rowOffset + x) * 4;
      color[idx] = clampByte(sample.r);
      color[idx + 1] = clampByte(sample.g);
      color[idx + 2] = clampByte(sample.b);
      color[idx + 3] = 255;
      mr[idx] = 255;
      mr[idx + 1] = clampByte(sample.roughness);
      mr[idx + 2] = clampByte(sample.metalness);
      mr[idx + 3] = 255;
      const h = sample.height;
      heights[rowOffset + x] = h;
      if (h < minHeight) minHeight = h;
      if (h > maxHeight) maxHeight = h;
    }
  }

  // Fase 4.4: sujeira e verniz quebrado assentam onde a superfície afunda (risco, borda de lascado, sulco da trama).
  // shortcut: Laplaciano por texel, então um risco mais fino que o texel só conta onde ele baixa o texel inteiro; superamostrar a altura se os riscos sumirem a 64–128 px.
  // Sem desgaste nem sujeira não há o que assentar: o sulco da trama de carbono nova fica limpo.
  const grime = Math.min(1, input.wear + input.dirt);
  if (input.recipe === 'paint' && grime > 0) {
    for (let y = 0; y < size; y += 1) {
      const yUp = ((y + 1) % size) * size;
      const yDn = ((y - 1 + size) % size) * size;
      const yRow = y * size;
      for (let x = 0; x < size; x += 1) {
        const h = heights[yRow + x] ?? 0.5;
        const around = (heights[yRow + ((x + 1) % size)] ?? h) + (heights[yRow + ((x - 1 + size) % size)] ?? h) + (heights[yUp + x] ?? h) + (heights[yDn + x] ?? h);
        const cavity = smoothstep(0.06, 0.25, around * 0.25 - h) * grime;
        if (cavity <= 0) continue;
        const idx = (yRow + x) * 4;
        const darken = 1 - 0.3 * cavity;
        color[idx] = Math.round((color[idx] ?? 0) * darken);
        color[idx + 1] = Math.round((color[idx + 1] ?? 0) * darken);
        color[idx + 2] = Math.round((color[idx + 2] ?? 0) * darken);
        const rough = (mr[idx + 1] ?? 0) / 255;
        // Sujeira só fosqueia: sobre a ferrugem (0,92) a cavidade não pode devolver brilho.
        mr[idx + 1] = clampByte(Math.max(rough, rough + (0.6 - rough) * cavity));
      }
    }
  }

  const strength = (NORMAL_STRENGTH[input.recipe] * size) / 256;
  if (strength === 0 || maxHeight - minHeight < 1e-6) {
    for (let i = 0; i < pixelCount * 4; i += 4) {
      normal[i] = 128;
      normal[i + 1] = 128;
      normal[i + 2] = 255;
      normal[i + 3] = 255;
    }
  } else {
    const halfStrength = 0.5 * strength;
    for (let y = 0; y < size; y += 1) {
      const yUp = ((y + 1) % size) * size;
      const yDn = ((y - 1 + size) % size) * size;
      const yRow = y * size;
      for (let x = 0; x < size; x += 1) {
        const xRt = (x + 1) % size;
        const xLt = (x - 1 + size) % size;
        const dx = ((heights[yRow + xRt] ?? 0.5) - (heights[yRow + xLt] ?? 0.5)) * halfStrength;
        const dy = ((heights[yUp + x] ?? 0.5) - (heights[yDn + x] ?? 0.5)) * halfStrength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (yRow + x) * 4;
        normal[idx] = clampByte(-dx * invLen * 0.5 + 0.5);
        normal[idx + 1] = clampByte(-dy * invLen * 0.5 + 0.5);
        normal[idx + 2] = clampByte(invLen * 0.5 + 0.5);
        normal[idx + 3] = 255;
      }
    }
  }
  if (input.quantizeRgb555) quantizeRgbaImageBufferPs1(color, size, size);
  return {
    baseColor: { width: size, height: size, data: color },
    normal: { width: size, height: size, data: normal },
    metallicRoughness: { width: size, height: size, data: mr },
  };
}

/** Base color only (kept for callers that need a single image). */
export function bakeTexture(input: TextureBakeInput): TextureImage {
  return bakeMaterialMaps(input).baseColor;
}

/** The bake input of a part material under a style (shared by viewport and GLB export). */
export function createTextureBakeInput(
  material: PartMaterialSpec,
  styleId: ArtisticStyleId,
  maxResolution?: number,
): TextureBakeInput {
  const style = getStyleDescriptor(styleId);
  const baseInput: TextureBakeInput = {
    recipe: material.texture,
    variant: material.textureVariant,
    baseColor: material.baseColor,
    wear: material.wear,
    dirt: material.dirt,
    rust: material.rust,
    seed: material.textureSeed,
    resolution: 4,
    quantizeRgb555: style.quantizeRgb555,
    saturation: style.saturationMultiplier,
    roughness: material.roughness,
    metalness: material.metalness,
    paint: material.paint,
    zone: material.paint?.zone ?? 'detail',
  };
  const uniform = isUniformMaterial(baseInput);
  let resolution = uniform
    ? 4
    : material.texture === 'paint' ||
        material.texture === 'leather' ||
        material.texture === 'fabric' ||
        material.texture === 'honeycomb-grille' ||
        material.texture === 'rubber-tread' ||
        material.texture === 'lamp-lens'
      ? Math.min(256, style.textureResolution)
      : Math.min(128, style.textureResolution);
  if (maxResolution !== undefined) resolution = Math.min(resolution, maxResolution);
  return { ...baseInput, resolution: Math.max(4, resolution) };
}
