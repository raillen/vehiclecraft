// Headless PNG encoder for baking textures into GLB without DOM or zlib: per-row filter selection (None/Sub/Up/Paeth,
// minimum absolute sum) over the deflate encoder in ./deflate. Opaque images drop the alpha channel (RGB8).
import { zlibCompress } from './deflate';

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const COLOR_TYPE_RGB = 2;
const COLOR_TYPE_RGBA = 6;
const RGBA_CHANNELS = 4;
const RGB_CHANNELS = 3;
const OPAQUE = 255;

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc = (CRC_TABLE[(crc ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Uncompressed image samples, `channels` bytes per pixel. */
interface SampleGrid {
  readonly samples: Uint8Array | Uint8ClampedArray;
  readonly channels: number;
  readonly width: number;
  readonly height: number;
}

function isOpaque(rgba: Uint8ClampedArray): boolean {
  for (let alpha = RGBA_CHANNELS - 1; alpha < rgba.length; alpha += RGBA_CHANNELS) if (rgba[alpha] !== OPAQUE) return false;
  return true;
}

function dropAlpha(rgba: Uint8ClampedArray): Uint8Array {
  const rgb = new Uint8Array((rgba.length / RGBA_CHANNELS) * RGB_CHANNELS);
  for (let source = 0, target = 0; source < rgba.length; source += RGBA_CHANNELS, target += RGB_CHANNELS) {
    rgb[target] = rgba[source] ?? 0;
    rgb[target + 1] = rgba[source + 1] ?? 0;
    rgb[target + 2] = rgba[source + 2] ?? 0;
  }
  return rgb;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** PNG scanlines with the cheapest filter per row (None, Sub, Up or Paeth). */
function filterRows({ samples, channels, width, height }: SampleGrid): Uint8Array {
  const stride = width * channels;
  const out = new Uint8Array((stride + 1) * height);
  const candidate = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const row = y * stride;
    const outRow = y * (stride + 1);
    let bestScore = Infinity;
    for (const type of [0, 1, 2, 4]) {
      let score = 0;
      for (let x = 0; x < stride; x += 1) {
        const value = samples[row + x] ?? 0;
        const left = x >= channels ? (samples[row + x - channels] ?? 0) : 0;
        const up = y > 0 ? (samples[row - stride + x] ?? 0) : 0;
        const upLeft = y > 0 && x >= channels ? (samples[row - stride + x - channels] ?? 0) : 0;
        const predicted = type === 0 ? 0 : type === 1 ? left : type === 2 ? up : paeth(left, up, upLeft);
        const filtered = (value - predicted) & 0xff;
        candidate[x] = filtered;
        score += filtered < 128 ? filtered : 256 - filtered;
      }
      if (score < bestScore) {
        bestScore = score;
        out[outRow] = type;
        out.set(candidate, outRow + 1);
      }
    }
  }
  return out;
}

function buildChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(8 + data.length + 4);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk, 4, 8 + data.length));
  return chunk;
}

function buildHeader({ width, height, channels }: SampleGrid): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = channels === RGB_CHANNELS ? COLOR_TYPE_RGB : COLOR_TYPE_RGBA;
  return header;
}

/** Encodes RGBA pixels as PNG; a fully opaque image is written as RGB, which decodes to the same pixels. */
export function encodePngRgba(width: number, height: number, rgba: Uint8ClampedArray): Uint8Array {
  if (rgba.length !== width * height * RGBA_CHANNELS) {
    throw new RangeError('RGBA buffer size does not match width × height × 4.');
  }
  const grid: SampleGrid = isOpaque(rgba)
    ? { samples: dropAlpha(rgba), channels: RGB_CHANNELS, width, height }
    : { samples: rgba, channels: RGBA_CHANNELS, width, height };
  const sections = [
    Uint8Array.from(SIGNATURE),
    buildChunk('IHDR', buildHeader(grid)),
    buildChunk('IDAT', zlibCompress(filterRows(grid))),
    buildChunk('IEND', new Uint8Array(0)),
  ];
  const png = new Uint8Array(sections.reduce((size, section) => size + section.length, 0));
  let offset = 0;
  for (const section of sections) {
    png.set(section, offset);
    offset += section.length;
  }
  return png;
}
