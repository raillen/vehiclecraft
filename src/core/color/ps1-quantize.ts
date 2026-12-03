/**
 * Hardware-accurate Sony PlayStation 1 (PSX) 15-bit RGB555 color quantization
 * and 4x4 ordered dithering matrix per Martin Korth's nocash PSX-SPX specification.
 *
 * Pure headless core module: deterministic, zero DOM/GPU dependencies.
 */

export const PS1_DITHER_MATRIX_4X4: readonly number[] = [
  -4, 0, -3, 1,
  2, -2, 3, -1,
  -3, 1, -4, 0,
  3, -1, 2, -2,
] as const;

export const PS1_CHANNEL_MAX_LEVEL = 31;

export interface Ps1QuantizeOptions {
  /** Subtle contrast shaping (1.0 = neutral, ~1.12 = classic late-90s punch). */
  readonly contrastBoost?: number;
  /** Optional darkening multiplier for baked PS1 crevice/grime feel (1.0 = neutral). */
  readonly brightnessScale?: number;
}

/**
 * Returns the exact signed PSX GPU dither offset in [-4, +3] for pixel coordinate (x, y).
 */
export function getPs1DitherOffset(x: number, y: number): number {
  const mx = ((Math.trunc(x) % 4) + 4) % 4;
  const my = ((Math.trunc(y) % 4) + 4) % 4;
  const entry = PS1_DITHER_MATRIX_4X4[my * 4 + mx];
  return entry !== undefined ? entry : 0;
}

/**
 * Quantizes an 8-bit channel (0..255) with an optional PSX GPU dither offset to 5-bit RGB555
 * and expands cleanly back to the full 0..255 8-bit range (32 discrete levels).
 */
export function quantizeChannelRgb555(byte8: number, ditherOffset = 0): number {
  const shifted = Math.max(0, Math.min(255, Math.round(byte8 + ditherOffset)));
  const level5 = shifted >> 3;
  // Exact 5-bit -> 8-bit bit replication: (level5 << 3) | (level5 >> 2), mapping 0..31 -> 0..255.
  return (level5 << 3) | (level5 >> 2);
}

/**
 * Applies hardware-accurate PS1 4x4 ordered dithering and 15-bit RGB555 quantization
 * in-place on an RGBA pixel buffer.
 */
export function quantizeRgbaImageBufferPs1(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: Ps1QuantizeOptions = {},
): void {
  const contrast = options.contrastBoost ?? 1.0;
  const brightness = options.brightnessScale ?? 1.0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];
      if (r0 === undefined || g0 === undefined || b0 === undefined) continue;

      const dither = getPs1DitherOffset(x, y);
      const rShaped = ((r0 - 128) * contrast + 128) * brightness;
      const gShaped = ((g0 - 128) * contrast + 128) * brightness;
      const bShaped = ((b0 - 128) * contrast + 128) * brightness;

      data[idx] = quantizeChannelRgb555(rShaped, dither);
      data[idx + 1] = quantizeChannelRgb555(gShaped, dither);
      data[idx + 2] = quantizeChannelRgb555(bShaped, dither);
    }
  }
}
