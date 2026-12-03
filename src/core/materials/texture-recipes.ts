// Deterministic CPU texture baking (docs/decisoes/adr-02-materiais-cpu.md, docs/materials/README.md).
// Algorithms adapted from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies:
// - wear scratches: wear/lib/01_directional_scuff_scratches.glsl (row-keyed grooves with a gaussian trench);
// - rust front:     wear/lib/12_rust_spread.glsl (fbm threshold field, dark fringe at the front);
// - metallic flake: metals/lib/03_metallic_flake_clearcoat_car_paint.glsl (cellular per-flake brightness).
// Turned metal, tread, lens and honeycomb are original VehicleCraft code (the studies 01 radial turned
// aluminum and 11 honeycomb were read but are scene/SDF renders with no 2D texture to port).
// Changes: 2D UV space instead of ray-marched scenes, no lighting (PBR factors carry it), periodic in U.
// See THIRD_PARTY_NOTICES.md and docs/materials/porting-log.md.
import { getStyleDescriptor, type ArtisticStyleId, type PartMaterialSpec, type TextureRecipeId } from '../../model/assets/contract';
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
}

export interface TextureImage {
  readonly width: number;
  readonly height: number;
  /** RGBA8, row 0 = V 0 (glTF/WebGL convention without flipY). */
  readonly data: Uint8ClampedArray;
}

type Rgb = [number, number, number];

const PRIMER: Rgb = [0.55, 0.57, 0.58];
const MUD: Rgb = [0.37, 0.32, 0.25];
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

/** Row-keyed scuff grooves along U; returns [trench, contact] in [0, 1]. Periodic in U. */
function scratchField(u: number, v: number, wear: number, seed: number): readonly [number, number] {
  const rows = 70;
  const rowPosition = v * rows;
  let trench = 0;
  let contact = 0;
  const baseRow = Math.floor(rowPosition);
  for (let offset = -1; offset <= 1; offset += 1) {
    const row = baseRow + offset;
    const presence = hash2(row, 0, seed + 11);
    if (presence > wear * 0.55) continue;
    const start = hash2(row, 1, seed + 13);
    const length = 0.08 + 0.45 * hash2(row, 2, seed + 17);
    const along = (((u - start) % 1) + 1) % 1;
    if (along > length) continue;
    const extent = smoothstep(0, 0.04, along) * (1 - smoothstep(length - 0.06, length, along));
    const width = 0.05 + 0.18 * hash2(row, 3, seed + 19);
    const distance = (rowPosition - row - 0.5 - 0.3 * (hash2(row, 4, seed + 23) - 0.5)) / width;
    const groove = gauss(distance) * extent;
    trench = Math.max(trench, groove);
    contact = Math.max(contact, extent);
  }
  return [trench, contact];
}

function applyWearOverlays(color: Rgb, u: number, v: number, input: TextureBakeInput, metallicSubstrate: boolean): Rgb {
  let result = color;
  if (input.wear > 0) {
    const [trench] = scratchField(u, v, input.wear, input.seed);
    result = mix(result, metallicSubstrate ? [0.72, 0.74, 0.76] : PRIMER, trench * 0.85);
    const edge = Math.max(smoothstep(0.12, 0, v), smoothstep(0.9, 1, v));
    const chip = smoothstep(0.55, 0.75, fbm(u, v, 12, input.seed + 5)) * edge * input.wear;
    result = mix(result, PRIMER, chip);
  }
  if (input.rust > 0) {
    const field = fbm(u, v, 4, input.seed + 3) * 0.65 + (1 - v) * 0.55;
    const threshold = 1.2 - input.rust;
    const front = field - threshold;
    if (front > 0) {
      const grit = fbm(u, v, 24, input.seed + 29);
      const oxide = mix(OXIDE_DARK, OXIDE_LIGHT, smoothstep(0.27, 0.68, grit));
      result = mix(result, oxide, smoothstep(0, 0.04, front));
    }
    result = scale(result, 1 - 0.34 * Math.exp(-Math.abs(front) * 60) * input.rust);
  }
  if (input.dirt > 0) {
    const amount = input.dirt * Math.pow(1 - v, 1.5) * (0.6 + 0.8 * fbm(u, v, 6, input.seed + 31));
    result = mix(result, MUD, amount);
  }
  return result;
}

function shadePaint(base: Rgb, u: number, v: number, input: TextureBakeInput): Rgb {
  const peel = fbm(u, v, 8, input.seed) - 0.5;
  let color = scale(base, 1 + 0.05 * peel);
  if (input.variant === 'metallic') {
    const cell = hash2(Math.floor(u * 96), Math.floor(v * 96), input.seed + 7);
    color = scale(color, 1 + (cell > 0.94 ? 0.28 : (cell - 0.5) * 0.1));
  } else if (input.variant === 'matte') {
    color = mix(color, [0.5, 0.5, 0.5], 0.08);
  }
  return applyWearOverlays(color, u, v, input, false);
}

function shadeRubber(base: Rgb, u: number, v: number, input: TextureBakeInput): Rgb {
  let factor = 1 + 0.08 * (valueNoise(u * 128, v * 64, input.seed, 128, 64) - 0.5);
  const inTread = v > 0.3 && v < 0.7;
  if (!inTread) factor *= 1.18;
  if (inTread && input.variant === 'street') {
    for (const groove of [0.4, 0.5, 0.6]) factor *= 1 - 0.65 * gauss((v - groove) / 0.012);
    const sipe = (((u * 90 + v * 4) % 1) + 1) % 1;
    factor *= sipe < 0.07 ? 0.7 : 1;
  } else if (inTread && input.variant === 'all-terrain') {
    const row = Math.floor((v - 0.3) / 0.4 * 3);
    const shifted = u * 36 + (row % 2) * 0.5;
    const across = ((v - 0.3) / 0.4 * 3) % 1;
    const gap = (shifted % 1) < 0.22 || across < 0.12;
    factor *= gap ? 0.45 : 1.05;
  }
  return applyWearOverlays(scale(base, factor), u, v, { ...input, wear: 0, rust: 0 }, false);
}

function shadeTurnedMetal(base: Rgb, u: number, v: number, input: TextureBakeInput): Rgb {
  const turning = valueNoise(v * 420, 0.5, input.seed, 420, 0) - 0.5;
  const swirl = valueNoise(u * 32, v * 8, input.seed + 3, 32, 8) - 0.5;
  return applyWearOverlays(scale(base, 1 + 0.12 * turning + 0.04 * swirl), u, v, { ...input, wear: 0, rust: input.rust * 0.5 }, true);
}

function shadeHoneycomb(base: Rgb, u: number, v: number, input: TextureBakeInput): Rgb {
  const cells = 16;
  const x = u * cells;
  const y = v * cells * 1.1547;
  const row = Math.floor(y);
  const shifted = x + (row % 2) * 0.5;
  const cx = shifted - Math.floor(shifted) - 0.5;
  const cy = y - row - 0.5;
  const distance = Math.max(Math.abs(cx) * 1.1547 + Math.abs(cy) * 0.5, Math.abs(cy));
  const hole = smoothstep(0.42, 0.36, distance);
  return applyWearOverlays(scale(base, hole > 0.5 ? 0.35 : 1.7), u, v, { ...input, wear: 0, rust: 0 }, false);
}

function shadePixel(base: Rgb, u: number, v: number, input: TextureBakeInput): Rgb {
  switch (input.recipe) {
    case 'paint':
      return shadePaint(base, u, v, input);
    case 'rubber-tread':
      return shadeRubber(base, u, v, input);
    case 'turned-metal':
      return shadeTurnedMetal(base, u, v, input);
    case 'plastic-grain':
      return applyWearOverlays(
        scale(base, 1 + 0.08 * (valueNoise(u * 128, v * 128, input.seed, 128, 128) - 0.5)),
        u,
        v,
        { ...input, wear: input.wear * 0.3, rust: 0 },
        false,
      );
    case 'glass':
      return applyWearOverlays(base, u, v, { ...input, wear: 0, rust: 0, dirt: input.dirt * 0.5 }, false);
    case 'lamp-lens': {
      const prism = 0.92 + 0.08 * Math.abs(Math.sin(u * Math.PI * 20)) * Math.abs(Math.sin(v * Math.PI * 10));
      return scale(base, prism);
    }
    case 'honeycomb-grille':
      return shadeHoneycomb(base, u, v, input);
    case 'flat':
      return base;
  }
}

export function textureCacheKey(input: TextureBakeInput): string {
  return JSON.stringify([
    input.recipe,
    input.variant,
    input.baseColor,
    Math.round(input.wear * 100),
    Math.round(input.dirt * 100),
    Math.round(input.rust * 100),
    input.seed,
    input.resolution,
    input.quantizeRgb555,
    Math.round(input.saturation * 100),
  ]);
}

export function bakeTexture(input: TextureBakeInput): TextureImage {
  const size = Math.max(4, Math.round(input.resolution));
  const data = new Uint8ClampedArray(size * size * 4);
  const base = adjustSaturation(parseHexColor(input.baseColor), input.saturation);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const color = shadePixel(base, (x + 0.5) / size, (y + 0.5) / size, input);
      const index = (y * size + x) * 4;
      data[index] = Math.round(Math.min(1, Math.max(0, color[0])) * 255);
      data[index + 1] = Math.round(Math.min(1, Math.max(0, color[1])) * 255);
      data[index + 2] = Math.round(Math.min(1, Math.max(0, color[2])) * 255);
      data[index + 3] = 255;
    }
  }
  if (input.quantizeRgb555) {
    quantizeRgbaImageBufferPs1(data, size, size);
  }
  return { width: size, height: size, data };
}

/** The bake input of a part material under a style (shared by viewport and GLB export). */
export function createTextureBakeInput(material: PartMaterialSpec, styleId: ArtisticStyleId): TextureBakeInput {
  const style = getStyleDescriptor(styleId);
  return {
    recipe: material.texture,
    variant: material.textureVariant,
    baseColor: material.baseColor,
    wear: material.wear,
    dirt: material.dirt,
    rust: material.rust,
    seed: material.textureSeed,
    resolution: material.texture === 'flat' ? 4 : style.textureResolution,
    quantizeRgb555: style.quantizeRgb555,
    saturation: style.saturationMultiplier,
  };
}
