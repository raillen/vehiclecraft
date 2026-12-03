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

type Rgb = [number, number, number];

interface Sample {
  color: Rgb;
  height: number;
  roughness: number;
  metalness: number;
}

const PRIMER: Rgb = [0.55, 0.57, 0.58];
const BARE_STEEL: Rgb = [0.7, 0.72, 0.74];
const MUD: Rgb = [0.36, 0.31, 0.24];
const OXIDE_DARK: Rgb = [0.17, 0.094, 0.072];
const OXIDE_LIGHT: Rgb = [0.614, 0.315, 0.153];

export function parseHexColor(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  if (clean.length !== 6 || !Number.isFinite(value)) return [0.6, 0.6, 0.6];
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function adjustSaturation(color: Rgb, saturation: number): Rgb {
  const luma = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
  return [luma + (color[0] - luma) * saturation, luma + (color[1] - luma) * saturation, luma + (color[2] - luma) * saturation];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function scale(color: Rgb, factor: number): Rgb {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

const wrap01 = (x: number): number => ((x % 1) + 1) % 1;

/** Row-keyed scuff grooves along U; returns [trench, contact] in [0, 1]. Periodic in U. */
function scratchField(u: number, v: number, wear: number, seed: number): readonly [number, number] {
  const rows = 70;
  const rowPosition = v * rows;
  let trench = 0;
  let contact = 0;
  const baseRow = Math.floor(rowPosition);
  for (let offset = -1; offset <= 1; offset += 1) {
    const row = baseRow + offset;
    if (hash2(row, 0, seed + 11) > wear * 0.55) continue;
    const start = hash2(row, 1, seed + 13);
    const length = 0.08 + 0.45 * hash2(row, 2, seed + 17);
    const along = wrap01(u - start);
    if (along > length) continue;
    const extent = smoothstep(0, 0.04, along) * (1 - smoothstep(length - 0.06, length, along));
    const width = 0.05 + 0.18 * hash2(row, 3, seed + 19);
    const distance = (rowPosition - row - 0.5 - 0.3 * (hash2(row, 4, seed + 23) - 0.5)) / width;
    trench = Math.max(trench, gauss(distance) * extent);
    contact = Math.max(contact, extent);
  }
  return [trench, contact];
}

/** Wear, rust and dirt over any sample. Height dips in scratches and rust pits; roughness rises with grime. */
function applyAging(sample: Sample, u: number, v: number, input: TextureBakeInput, substrate: Rgb): void {
  if (input.wear > 0) {
    const [trench] = scratchField(u, v, input.wear, input.seed);
    sample.color = mix(sample.color, substrate, trench * 0.85);
    sample.height -= trench * 0.5;
    sample.roughness = sample.roughness + (0.55 - sample.roughness) * trench;
    const edge = Math.max(smoothstep(0.12, 0, v), smoothstep(0.9, 1, v));
    const chip = smoothstep(0.55, 0.75, fbm(u, v, 12, input.seed + 5)) * edge * input.wear;
    sample.color = mix(sample.color, PRIMER, chip);
    sample.height -= chip * 0.3;
  }
  if (input.rust > 0) {
    const field = fbm(u, v, 4, input.seed + 3) * 0.65 + (1 - v) * 0.55;
    const front = field - (1.2 - input.rust);
    if (front > 0) {
      const grit = fbm(u, v, 24, input.seed + 29);
      const amount = smoothstep(0, 0.04, front);
      sample.color = mix(sample.color, mix(OXIDE_DARK, OXIDE_LIGHT, smoothstep(0.27, 0.68, grit)), amount);
      sample.roughness = sample.roughness + (0.92 - sample.roughness) * amount;
      sample.metalness *= 1 - amount;
      sample.height += amount * (grit - 0.5) * 0.6;
    }
    sample.color = scale(sample.color, 1 - 0.34 * Math.exp(-Math.abs(front) * 60) * input.rust);
  }
  if (input.dirt > 0) {
    const amount = Math.min(1, input.dirt * Math.pow(1 - v, 1.5) * (0.6 + 0.8 * fbm(u, v, 6, input.seed + 31)));
    sample.color = mix(sample.color, MUD, amount);
    sample.roughness = sample.roughness + (0.95 - sample.roughness) * amount;
    sample.metalness *= 1 - amount * 0.8;
  }
}

/** Wrap graphics (vinyl livery) using the paint layer's secondary color. Returns the wrapped base color. */
function applyWrap(base: Rgb, secondary: Rgb, u: number, v: number, paint: PaintLayerSpec, zone: string, seed: number, sample: Sample): Rgb {
  switch (paint.wrap) {
    case 'racing-stripes':
      // Two stripes either side of the centerline: on each mirrored half the centerline is V = 1.
      return zone === 'detail' ? base : v > 0.87 && v < 0.972 ? secondary : base;
    case 'side-stripe':
      return zone === 'lower' && Math.abs(v - 0.62) < 0.035 ? secondary : base;
    case 'two-tone':
      return zone === 'lower' && v < 0.42 ? secondary : base;
    case 'fade':
      return zone === 'upper' ? base : mix(secondary, base, smoothstep(0.15, 0.75, v));
    case 'camo': {
      const field = fbm(u * 2, v, 3, seed + 77);
      const darker = scale(mix(base, secondary, 0.5), 0.6);
      return field > 0.56 ? secondary : field < 0.42 ? darker : base;
    }
    case 'carbon': {
      // 2×2 twill: tows alternate over/under, offset by one cell per row.
      const cells = 64;
      const cu = Math.floor(u * cells);
      const cv = Math.floor(v * cells);
      const horizontal = (cu + cv) % 4 < 2;
      const fu = wrap01(u * cells);
      const fv = wrap01(v * cells);
      const across = horizontal ? fv : fu;
      const tow = Math.sin(across * Math.PI);
      sample.height += tow * 0.35;
      sample.roughness = 0.18 + 0.12 * (1 - tow);
      sample.metalness = 0.1;
      const shade = horizontal ? 0.16 : 0.11;
      return [shade, shade, shade * 1.08];
    }
    case 'none':
      return base;
  }
}

function shadePaint(sample: Sample, u: number, v: number, input: TextureBakeInput, base: Rgb): void {
  const paint = input.paint;
  const secondary = paint ? adjustSaturation(parseHexColor(paint.secondaryColor), input.saturation) : base;
  let color = paint ? applyWrap(base, secondary, u, v, paint, input.zone, input.seed, sample) : base;
  // Orange peel of the clear coat: a soft, low-amplitude height field.
  sample.height += (fbm(u, v, 24, input.seed) - 0.5) * 0.12;
  const flake = paint?.flake ?? (input.variant === 'metallic' ? 1 : 0);
  if (flake > 0 && paint?.wrap !== 'carbon') {
    const cell = hash2(Math.floor(u * 180), Math.floor(v * 180), input.seed + 7);
    color = scale(color, 1 + flake * (cell > 0.93 ? 0.3 : (cell - 0.5) * 0.12));
    sample.height += flake * (hash2(Math.floor(u * 180), Math.floor(v * 180), input.seed + 9) - 0.5) * 0.05;
  }
  if (paint?.finish === 'pearl') {
    const tint = valueNoise(u * 6, v * 3, input.seed + 41, 6, 3);
    color = mix(color, [color[0] * 0.92, color[1] * 1.02, color[2] * 1.12], tint * 0.5);
  }
  sample.color = color;
  applyAging(sample, u, v, input, input.metalness > 0.5 ? BARE_STEEL : PRIMER);
}

function shadeRubber(sample: Sample, u: number, v: number, input: TextureBakeInput): void {
  const [pattern, extra] = input.variant.split('|');
  sample.color = scale(sample.color, 1 + 0.08 * (valueNoise(u * 128, v * 64, input.seed, 128, 64) - 0.5));
  const inTread = v > 0.3 && v < 0.7;
  if (!inTread) {
    sample.color = scale(sample.color, 1.18);
    sample.height += 0.08 * Math.sin(v * Math.PI * 40) * smoothstep(0.3, 0.2, Math.abs(v - 0.15) + 0.0);
    if (extra === 'whitewall' && (Math.abs(v - 0.12) < 0.045 || Math.abs(v - 0.88) < 0.045)) sample.color = [0.9, 0.9, 0.88];
  } else if (pattern === 'street') {
    for (const groove of [0.4, 0.5, 0.6]) {
      const g = gauss((v - groove) / 0.014);
      sample.color = scale(sample.color, 1 - 0.65 * g);
      sample.height -= g;
    }
    const sipe = wrap01(u * 90 + v * 4);
    if (sipe < 0.07) {
      sample.color = scale(sample.color, 0.7);
      sample.height -= 0.5;
    }
  } else if (pattern === 'all-terrain') {
    const t = (v - 0.3) / 0.4;
    const row = Math.floor(t * 3);
    const shifted = u * 36 + (row % 2) * 0.5;
    const gap = wrap01(shifted) < 0.22 || wrap01(t * 3) < 0.12;
    sample.color = scale(sample.color, gap ? 0.45 : 1.05);
    sample.height += gap ? -1 : 0.2;
  }
  applyAging(sample, u, v, { ...input, wear: 0, rust: 0 }, PRIMER);
}

function shadeTurnedMetal(sample: Sample, u: number, v: number, input: TextureBakeInput): void {
  const turning = valueNoise(v * 420, 0.5, input.seed, 420, 0) - 0.5;
  const swirl = valueNoise(u * 32, v * 8, input.seed + 3, 32, 8) - 0.5;
  sample.color = scale(sample.color, 1 + 0.12 * turning + 0.04 * swirl);
  sample.height += turning * 0.15;
  sample.roughness += turning * 0.06;
  applyAging(sample, u, v, { ...input, wear: 0, rust: input.rust * 0.5 }, BARE_STEEL);
}

function shadeHoneycomb(sample: Sample, u: number, v: number, input: TextureBakeInput): void {
  const cells = 16;
  const x = u * cells;
  const y = v * cells * 1.1547;
  const row = Math.floor(y);
  const shifted = x + (row % 2) * 0.5;
  const cx = shifted - Math.floor(shifted) - 0.5;
  const cy = y - row - 0.5;
  const distance = Math.max(Math.abs(cx) * 1.1547 + Math.abs(cy) * 0.5, Math.abs(cy));
  const hole = smoothstep(0.42, 0.36, distance);
  sample.color = scale(sample.color, hole > 0.5 ? 0.3 : 1.7);
  sample.height -= hole;
  applyAging(sample, u, v, { ...input, wear: 0, rust: 0 }, PRIMER);
}

function shadeFabric(sample: Sample, u: number, v: number, input: TextureBakeInput): void {
  const threads = 96;
  const warp = Math.sin(wrap01(u * threads) * Math.PI);
  const weft = Math.sin(wrap01(v * threads) * Math.PI);
  const over = (Math.floor(u * threads) + Math.floor(v * threads)) % 2 === 0;
  const fiber = over ? warp : weft;
  sample.height += fiber * 0.4;
  sample.color = scale(sample.color, 0.85 + 0.2 * fiber + 0.06 * (valueNoise(u * 64, v * 64, input.seed, 64, 64) - 0.5));
  applyAging(sample, u, v, { ...input, wear: 0, rust: 0 }, PRIMER);
}

function shadeLeather(sample: Sample, u: number, v: number, input: TextureBakeInput): void {
  const vinyl = input.variant === 'vinyl';
  const grain = valueNoise(u * 140, v * 140, input.seed, 140, 140);
  const pores = smoothstep(0.62, 0.8, grain);
  sample.height -= vinyl ? 0 : pores * 0.6;
  sample.color = scale(sample.color, 1 - (vinyl ? 0.02 : 0.1) * pores);
  sample.roughness = vinyl ? 0.32 : sample.roughness + pores * 0.15;
  applyAging(sample, u, v, { ...input, rust: 0 }, scale(sample.color, 1.3));
}

function shadePixel(u: number, v: number, input: TextureBakeInput, base: Rgb): Sample {
  const sample: Sample = { color: base, height: 0.5, roughness: input.roughness, metalness: input.metalness };
  switch (input.recipe) {
    case 'paint':
      shadePaint(sample, u, v, input, base);
      break;
    case 'rubber-tread':
      shadeRubber(sample, u, v, input);
      break;
    case 'turned-metal':
      shadeTurnedMetal(sample, u, v, input);
      break;
    case 'plastic-grain':
      sample.height += (valueNoise(u * 160, v * 160, input.seed, 160, 160) - 0.5) * 0.35;
      sample.color = scale(sample.color, 1 + 0.06 * (valueNoise(u * 96, v * 96, input.seed + 2, 96, 96) - 0.5));
      applyAging(sample, u, v, { ...input, wear: input.wear * 0.3, rust: 0 }, scale(base, 1.4));
      break;
    case 'glass':
      applyAging(sample, u, v, { ...input, wear: 0, rust: 0, dirt: input.dirt * 0.5 }, base);
      break;
    case 'lamp-lens': {
      const prism = Math.abs(Math.sin(u * Math.PI * 24)) * Math.abs(Math.sin(v * Math.PI * 12));
      sample.color = scale(base, 0.94 + 0.06 * prism);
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
  return sample;
}

/** Normal strength per recipe: how many texels of slope one unit of height means. */
const NORMAL_STRENGTH: Readonly<Record<TextureRecipeId, number>> = {
  // Clear coat is near-mirror: only scratches and chips should bend the reflection, not the flake or peel.
  paint: 0.3, 'rubber-tread': 3, 'turned-metal': 1, 'plastic-grain': 1.6, glass: 0.4, 'lamp-lens': 2,
  'honeycomb-grille': 3, fabric: 2, leather: 1.8, flat: 0,
};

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
  const color = new Uint8ClampedArray(size * size * 4);
  const mr = new Uint8ClampedArray(size * size * 4);
  const heights = new Float32Array(size * size);
  const base = adjustSaturation(parseHexColor(input.baseColor), input.saturation);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sample = shadePixel((x + 0.5) / size, (y + 0.5) / size, input, base);
      const index = (y * size + x) * 4;
      color[index] = clampByte(sample.color[0]);
      color[index + 1] = clampByte(sample.color[1]);
      color[index + 2] = clampByte(sample.color[2]);
      color[index + 3] = 255;
      mr[index] = 255;
      mr[index + 1] = clampByte(sample.roughness);
      mr[index + 2] = clampByte(sample.metalness);
      mr[index + 3] = 255;
      heights[y * size + x] = sample.height;
    }
  }
  const normal = new Uint8ClampedArray(size * size * 4);
  const strength = (NORMAL_STRENGTH[input.recipe] * size) / 256;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const h = (xx: number, yy: number): number => heights[((yy + size) % size) * size + ((xx + size) % size)] ?? 0.5;
      const dx = (h(x + 1, y) - h(x - 1, y)) * 0.5 * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * 0.5 * strength;
      const length = Math.hypot(dx, dy, 1);
      const index = (y * size + x) * 4;
      normal[index] = clampByte((-dx / length) * 0.5 + 0.5);
      normal[index + 1] = clampByte((-dy / length) * 0.5 + 0.5);
      normal[index + 2] = clampByte((1 / length) * 0.5 + 0.5);
      normal[index + 3] = 255;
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
export function createTextureBakeInput(material: PartMaterialSpec, styleId: ArtisticStyleId): TextureBakeInput {
  const style = getStyleDescriptor(styleId);
  // Paint carries the vehicle's character: one step sharper than the style default (max 512 px).
  const resolution = material.texture === 'flat' ? 4 : material.texture === 'paint' ? Math.min(512, style.textureResolution * 2) : style.textureResolution;
  return {
    recipe: material.texture,
    variant: material.textureVariant,
    baseColor: material.baseColor,
    wear: material.wear,
    dirt: material.dirt,
    rust: material.rust,
    seed: material.textureSeed,
    resolution,
    quantizeRgb555: style.quantizeRgb555,
    saturation: style.saturationMultiplier,
    roughness: material.roughness,
    metalness: material.metalness,
    paint: material.paint,
    zone: material.paint?.zone ?? 'detail',
  };
}
