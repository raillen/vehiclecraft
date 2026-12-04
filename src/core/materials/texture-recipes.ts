// Deterministic CPU material baking v2 (docs/decisoes/adr-02-materiais-cpu.md, docs/materials/README.md).
// Every recipe samples, per texel, a color, a height (for the tangent-space normal map), a roughness and a
// metalness, so the viewport and the GLB get three PBR maps from the same buffer.
// Algorithms adapted from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies:
// - wear scratches: wear/lib/01_directional_scuff_scratches.glsl (row-keyed grooves with a gaussian trench);
// - rust front:     wear/lib/12_rust_spread.glsl (fbm threshold field, dark fringe at the front);
// - metallic flake: metals/lib/03_metallic_flake_clearcoat_car_paint.glsl (cellular per-flake brightness and tilt).
// Tread, turned metal, lens, honeycomb, carbon weave, fabric, leather and the wrap graphics are original code.
// Changes: 2D UV space instead of ray-marched scenes, lighting left to PBR, periodic in U. See THIRD_PARTY_NOTICES.md.
import {
  getStyleDescriptor,
  type ArtisticStyleId,
  type PaintLayerSpec,
  type PartMaterialSpec,
  type TextureRecipeId,
} from '../../model/assets/contract';
import { quantizeRgbaImageBufferPs1 } from '../color/ps1-quantize';
import { fbm, gauss, hash2, smoothstep, valueNoise } from './noise';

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
const MUD_R = 0.36;
const MUD_G = 0.31;
const MUD_B = 0.24;
const OXIDE_DARK_R = 0.17;
const OXIDE_DARK_G = 0.094;
const OXIDE_DARK_B = 0.072;
const OXIDE_LIGHT_R = 0.614;
const OXIDE_LIGHT_G = 0.315;
const OXIDE_LIGHT_B = 0.153;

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
    const field = fbm(u, v, 4, seed + 3, 3) * 0.65 + (1 - v) * 0.55;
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
  if (dirt > 0) {
    const vFactor = Math.pow(1 - v, 1.5);
    if (vFactor > 0.002) {
      const amount = Math.min(1, dirt * vFactor * (0.6 + 0.8 * fbm(u, v, 6, seed + 31, 3)));
      mixInto(sample, MUD_R, MUD_G, MUD_B, amount);
      sample.roughness += (0.95 - sample.roughness) * amount;
      sample.metalness *= 1 - amount * 0.8;
    }
  }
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
      const cells = 64;
      const cu = Math.floor(u * cells);
      const cv = Math.floor(v * cells);
      const horizontal = (cu + cv) % 4 < 2;
      const across = horizontal ? wrap01(v * cells) : wrap01(u * cells);
      const tow = Math.sin(across * Math.PI);
      sample.height += tow * 0.35;
      sample.roughness = 0.18 + 0.12 * (1 - tow);
      sample.metalness = 0.1;
      const shade = horizontal ? 0.16 : 0.11;
      sample.r = shade;
      sample.g = shade;
      sample.b = shade * 1.08;
      return;
    }
    case 'none':
      return;
  }
}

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
  const flake = paint?.flake ?? (input.variant === 'metallic' ? 1 : 0);
  if (flake > 0 && paint?.wrap !== 'carbon') {
    const cx = Math.floor(u * 220);
    const cy = Math.floor(v * 220);
    const cell = hash2(cx, cy, input.seed + 7);
    const factor = 1 + flake * (cell > 0.95 ? 0.055 : (cell - 0.5) * 0.024);
    scaleInto(sample, factor);
  }
  if (paint?.finish === 'pearl') {
    const tint = valueNoise(u * 6, v * 3, input.seed + 41, 6, 3);
    mixInto(sample, sample.r * 0.92, sample.g * 1.02, sample.b * 1.12, tint * 0.5);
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
  scaleInto(sample, 1 + 0.06 * (valueNoise(u * 96, v * 48, input.seed, 96, 48) - 0.5));
  const inTread = v > 0.3 && v < 0.7;
  if (!inTread) {
    scaleInto(sample, 1.14);
    sample.height += 0.06 * Math.sin(v * Math.PI * 36) * smoothstep(0.3, 0.2, Math.abs(v - 0.15));
    if (extra === 'whitewall' && (Math.abs(v - 0.12) < 0.045 || Math.abs(v - 0.88) < 0.045)) {
      sample.r = 0.9;
      sample.g = 0.9;
      sample.b = 0.88;
    }
  } else if (pattern === 'street') {
    const g0 = gauss((v - 0.4) / 0.015);
    const g1 = gauss((v - 0.5) / 0.015);
    const g2 = gauss((v - 0.6) / 0.015);
    const gSum = g0 + g1 + g2;
    if (gSum > 0.001) {
      scaleInto(sample, 1 - 0.6 * Math.min(1, gSum));
      sample.height -= gSum;
    }
    const sipe = wrap01(u * 72 + v * 3.5);
    if (sipe < 0.08) {
      scaleInto(sample, 0.72);
      sample.height -= 0.45;
    }
  } else if (pattern === 'all-terrain') {
    const t = (v - 0.3) / 0.4;
    const row = Math.floor(t * 3);
    const shifted = u * 36 + (row % 2) * 0.5;
    const gap = wrap01(shifted) < 0.22 || wrap01(t * 3) < 0.12;
    scaleInto(sample, gap ? 0.45 : 1.05);
    sample.height += gap ? -1 : 0.2;
  }
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

function shadeTurnedMetal(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const turning = valueNoise(v * 256, 0.5, input.seed, 256, 0) - 0.5;
  const swirl = valueNoise(u * 24, v * 8, input.seed + 3, 24, 8) - 0.5;
  scaleInto(sample, 1 + 0.1 * turning + 0.04 * swirl);
  sample.height += turning * 0.14;
  sample.roughness += turning * 0.05;
  if (input.dirt > 0 || input.rust > 0) {
    applyAging(sample, u, v, 0, input.dirt, input.rust * 0.5, input.seed, STEEL_R, STEEL_G, STEEL_B);
  }
}

function shadeHoneycomb(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const cells = 16;
  const x = u * cells;
  const y = v * cells * 1.1547;
  const row = Math.floor(y);
  const shifted = x + (row % 2) * 0.5;
  const cx = shifted - Math.floor(shifted) - 0.5;
  const cy = y - row - 0.5;
  const distance = Math.max(Math.abs(cx) * 1.1547 + Math.abs(cy) * 0.5, Math.abs(cy));
  const hole = smoothstep(0.42, 0.36, distance);
  scaleInto(sample, hole > 0.5 ? 0.28 : 1.65);
  sample.height -= hole;
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

function shadeFabric(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const threads = 64;
  const warp = Math.sin(wrap01(u * threads) * Math.PI);
  const weft = Math.sin(wrap01(v * threads) * Math.PI);
  const over = (Math.floor(u * threads) + Math.floor(v * threads)) % 2 === 0;
  const fiber = over ? warp : weft;
  sample.height += fiber * 0.35;
  scaleInto(sample, 0.86 + 0.18 * fiber + 0.05 * (valueNoise(u * 48, v * 48, input.seed, 48, 48) - 0.5));
  if (input.dirt > 0) {
    applyAging(sample, u, v, 0, input.dirt, 0, input.seed, PRIMER_R, PRIMER_G, PRIMER_B);
  }
}

function shadeLeather(sample: MutableSample, u: number, v: number, input: TextureBakeInput): void {
  const vinyl = input.variant === 'vinyl';
  const grain = valueNoise(u * 96, v * 96, input.seed, 96, 96);
  const pores = smoothstep(0.62, 0.8, grain);
  sample.height -= vinyl ? 0 : pores * 0.55;
  scaleInto(sample, 1 - (vinyl ? 0.02 : 0.09) * pores);
  sample.roughness = vinyl ? 0.32 : sample.roughness + pores * 0.14;
  if (input.wear > 0 || input.dirt > 0) {
    applyAging(sample, u, v, input.wear, input.dirt, 0, input.seed, sample.r * 1.3, sample.g * 1.3, sample.b * 1.3);
  }
}

/** Normal strength per recipe: how many texels of slope one unit of height means. */
const NORMAL_STRENGTH: Readonly<Record<TextureRecipeId, number>> = {
  // Automotive clearcoat is smooth: normals only appear for carbon weave or scratches/chips/rust.
  paint: 0.45,
  'rubber-tread': 2.8,
  'turned-metal': 0.9,
  'plastic-grain': 1.3,
  glass: 0.25,
  'lamp-lens': 1.8,
  'honeycomb-grille': 2.8,
  fabric: 1.8,
  leather: 1.5,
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
          shadeTurnedMetal(sample, u, v, input);
          break;
        case 'plastic-grain':
          sample.height += (valueNoise(u * 128, v * 128, input.seed, 128, 128) - 0.5) * 0.3;
          scaleInto(sample, 1 + 0.05 * (valueNoise(u * 80, v * 80, input.seed + 2, 80, 80) - 0.5));
          if (input.wear > 0 || input.dirt > 0) {
            applyAging(sample, u, v, input.wear * 0.3, input.dirt, 0, input.seed, base[0] * 1.4, base[1] * 1.4, base[2] * 1.4);
          }
          break;
        case 'glass':
          applyAging(sample, u, v, 0, input.dirt * 0.5, 0, input.seed, base[0], base[1], base[2]);
          break;
        case 'lamp-lens': {
          const prism = Math.abs(Math.sin(u * Math.PI * 24)) * Math.abs(Math.sin(v * Math.PI * 12));
          scaleInto(sample, 0.94 + 0.06 * prism);
          sample.height += prism * 0.5;
          break;
        }
        case 'honeycomb-grille':
          shadeHoneycomb(sample, u, v, input);
          break;
        case 'fabric':
          shadeFabric(sample, u, v, input);
          break;
        case 'leather':
          shadeLeather(sample, u, v, input);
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
        const invLen = 1 / Math.hypot(dx, dy, 1);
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
    : material.texture === 'paint'
      ? Math.min(256, style.textureResolution)
      : Math.min(128, style.textureResolution);
  if (maxResolution !== undefined) resolution = Math.min(resolution, maxResolution);
  return { ...baseInput, resolution: Math.max(4, resolution) };
}
