// Visual-regression metric of the quality gauntlet (docs/gauntlet/README.md, "Ferramentas"). Pure: no DOM, no Three.js,
// so the same functions run in the capture page (decoded canvas pixels) and in tests/capture-image-difference.test.ts.

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  /** Row-major RGBA, 4 bytes per pixel, as returned by CanvasRenderingContext2D.getImageData. */
  readonly data: Uint8ClampedArray | Uint8Array;
}

export interface ImageDifference {
  readonly pixelCount: number;
  /** Pixels whose largest channel delta is above the channel threshold. */
  readonly changedPixelCount: number;
  readonly changedPixelFraction: number;
  /** Mean over all pixels of the largest channel delta, in 0-255 units. */
  readonly meanChannelDelta: number;
}

export interface DifferenceLimits {
  readonly changedPixelFraction: number;
  readonly meanChannelDelta: number;
}

/** A pixel counts as changed when any channel moves by more than this (0-255); tuned above JPEG re-encode noise. */
export const DEFAULT_CHANNEL_THRESHOLD = 24;

/**
 * Calibrated by the smallest change that matters, not by noise: noise is 0 here (SwiftShader, two runs). Against the
 * approved base of the 36 sentinel shots (1000×600), a door handle moved 5 mm changed 30 to 329 pixels (0.005 % to 0.055 %)
 * and a mirror moved 10 mm changed 111 to 1112 (0.019 % to 0.185 %); the old 0.2 % limit missed both. 0.002 % (12 pixels)
 * is the margin below the smallest of them; a single stray pixel (0.0002 %) still passes. The mean limit stays high on
 * purpose: it exists for a global shift (tint, exposure), which a handful of pixels cannot reach. RELATORIO-2.md of wave 0.
 */
export const DEFAULT_DIFFERENCE_LIMITS: DifferenceLimits = { changedPixelFraction: 0.00002, meanChannelDelta: 0.5 };

function describeSize(image: RgbaImage): string {
  return `${image.width}×${image.height}`;
}

function assertWellFormed(image: RgbaImage, role: string): void {
  const isValidSize = Number.isInteger(image.width) && Number.isInteger(image.height) && image.width > 0 && image.height > 0;
  if (!isValidSize || image.data.length !== image.width * image.height * 4) {
    throw new Error(`A imagem ${role} é inválida: ${describeSize(image)} não casa com ${image.data.length} bytes RGBA. Decodifique a captura de novo antes de comparar.`);
  }
}

function assertComparable(base: RgbaImage, current: RgbaImage): void {
  assertWellFormed(base, 'base');
  assertWellFormed(current, 'atual');
  if (base.width !== current.width || base.height !== current.height) {
    throw new Error(`As imagens têm tamanhos diferentes: base ${describeSize(base)} e atual ${describeSize(current)}. Capture com a mesma resolução da base ou regrave a base com --approve.`);
  }
}

function largestChannelDelta(base: RgbaImage, current: RgbaImage, pixelIndex: number): number {
  const offset = pixelIndex * 4;
  const red = Math.abs((base.data[offset] ?? 0) - (current.data[offset] ?? 0));
  const green = Math.abs((base.data[offset + 1] ?? 0) - (current.data[offset + 1] ?? 0));
  const blue = Math.abs((base.data[offset + 2] ?? 0) - (current.data[offset + 2] ?? 0));
  return Math.max(red, green, blue);
}

export function measureImageDifference(base: RgbaImage, current: RgbaImage, channelThreshold: number = DEFAULT_CHANNEL_THRESHOLD): ImageDifference {
  assertComparable(base, current);
  const pixelCount = base.width * base.height;
  let changedPixelCount = 0;
  let deltaSum = 0;
  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
    const delta = largestChannelDelta(base, current, pixelIndex);
    deltaSum += delta;
    if (delta > channelThreshold) changedPixelCount += 1;
  }
  return { pixelCount, changedPixelCount, changedPixelFraction: changedPixelCount / pixelCount, meanChannelDelta: deltaSum / pixelCount };
}

export function exceedsDifferenceLimits(difference: ImageDifference, limits: DifferenceLimits = DEFAULT_DIFFERENCE_LIMITS): boolean {
  return difference.changedPixelFraction > limits.changedPixelFraction || difference.meanChannelDelta > limits.meanChannelDelta;
}

const DIMMED_BASE_WEIGHT = 0.35;
const CHANGED_PIXEL_RED = [255, 40, 40] as const;

/** Dimmed grayscale of the base with the changed pixels painted red, to see where a regression is. */
export function renderDifferenceImage(base: RgbaImage, current: RgbaImage, channelThreshold: number = DEFAULT_CHANNEL_THRESHOLD): RgbaImage {
  assertComparable(base, current);
  const data = new Uint8ClampedArray(base.data.length);
  for (let pixelIndex = 0; pixelIndex < base.width * base.height; pixelIndex += 1) {
    const offset = pixelIndex * 4;
    if (largestChannelDelta(base, current, pixelIndex) > channelThreshold) {
      data.set([...CHANGED_PIXEL_RED, 255], offset);
      continue;
    }
    const gray = (0.299 * (base.data[offset] ?? 0) + 0.587 * (base.data[offset + 1] ?? 0) + 0.114 * (base.data[offset + 2] ?? 0)) * DIMMED_BASE_WEIGHT + 255 * (1 - DIMMED_BASE_WEIGHT) * 0.5;
    data.set([gray, gray, gray, 255], offset);
  }
  return { width: base.width, height: base.height, data };
}
