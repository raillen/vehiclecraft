// Visual-regression metric of the quality gauntlet (tools/capture/image-difference.ts, docs/gauntlet/README.md "Ferramentas").
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_CHANNEL_THRESHOLD,
  DEFAULT_DIFFERENCE_LIMITS,
  exceedsDifferenceLimits,
  measureImageDifference,
  renderDifferenceImage,
  type RgbaImage,
} from '../tools/capture/image-difference';

const SIDE = 10;

function solidImage(width: number, height: number, red: number, green: number, blue: number): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let offset = 0; offset < data.length; offset += 4) data.set([red, green, blue, 255], offset);
  return { width, height, data };
}

function withRepaintedPixels(image: RgbaImage, pixelCount: number, red: number, green: number, blue: number): RgbaImage {
  const data = new Uint8ClampedArray(image.data);
  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) data.set([red, green, blue, 255], pixelIndex * 4);
  return { width: image.width, height: image.height, data };
}

describe('capture image difference', () => {
  it('reports zero for identical images and stays inside the limits', () => {
    const image = solidImage(SIDE, SIDE, 120, 130, 140);
    const difference = measureImageDifference(image, solidImage(SIDE, SIDE, 120, 130, 140));
    assert.equal(difference.pixelCount, SIDE * SIDE);
    assert.equal(difference.changedPixelCount, 0);
    assert.equal(difference.changedPixelFraction, 0);
    assert.equal(difference.meanChannelDelta, 0);
    assert.equal(exceedsDifferenceLimits(difference), false);
  });

  it('ignores a small tonal change below the channel threshold', () => {
    const difference = measureImageDifference(solidImage(SIDE, SIDE, 120, 130, 140), solidImage(SIDE, SIDE, 123, 128, 141));
    assert.equal(difference.changedPixelCount, 0);
    assert.equal(difference.changedPixelFraction, 0);
    assert.ok(difference.meanChannelDelta > 0 && difference.meanChannelDelta <= 3);
    assert.equal(exceedsDifferenceLimits(difference, { changedPixelFraction: 0.002, meanChannelDelta: 5 }), false);
  });

  it('counts a repainted region and passes the limits when it is large', () => {
    const base = solidImage(SIDE, SIDE, 200, 30, 30);
    const repainted = withRepaintedPixels(base, 25, 30, 30, 200);
    const difference = measureImageDifference(base, repainted);
    assert.equal(difference.changedPixelCount, 25);
    assert.equal(difference.changedPixelFraction, 0.25);
    assert.equal(difference.meanChannelDelta, (25 * 170) / (SIDE * SIDE));
    assert.equal(exceedsDifferenceLimits(difference), true);
  });

  it('uses the largest channel delta, not the sum, against the threshold', () => {
    const base = solidImage(2, 1, 100, 100, 100);
    const justBelow = solidImage(2, 1, 100 + DEFAULT_CHANNEL_THRESHOLD, 100, 100);
    const justAbove = solidImage(2, 1, 100 + DEFAULT_CHANNEL_THRESHOLD + 1, 100, 100);
    assert.equal(measureImageDifference(base, justBelow).changedPixelCount, 0);
    assert.equal(measureImageDifference(base, justAbove).changedPixelCount, 2);
  });

  it('honors a custom channel threshold', () => {
    const base = solidImage(SIDE, SIDE, 100, 100, 100);
    const slightlyBrighter = solidImage(SIDE, SIDE, 110, 100, 100);
    assert.equal(measureImageDifference(base, slightlyBrighter, 5).changedPixelFraction, 1);
    assert.equal(measureImageDifference(base, slightlyBrighter, 12).changedPixelFraction, 0);
  });

  it('exceeds when only one of the two limits is passed', () => {
    const onlyFraction = { pixelCount: 100, changedPixelCount: 1, changedPixelFraction: 0.01, meanChannelDelta: 0.1 };
    const onlyMean = { pixelCount: 100, changedPixelCount: 0, changedPixelFraction: 0, meanChannelDelta: 9 };
    assert.equal(exceedsDifferenceLimits(onlyFraction, DEFAULT_DIFFERENCE_LIMITS), true);
    assert.equal(exceedsDifferenceLimits(onlyMean, DEFAULT_DIFFERENCE_LIMITS), true);
    assert.equal(exceedsDifferenceLimits({ ...onlyMean, meanChannelDelta: DEFAULT_DIFFERENCE_LIMITS.meanChannelDelta }, DEFAULT_DIFFERENCE_LIMITS), false);
  });

  it('flags the smallest real change measured on the sentinels and ignores a stray pixel at the capture size', () => {
    const base = solidImage(1000, 600, 90, 90, 90);
    const handleShiftedFiveMillimeters = measureImageDifference(base, withRepaintedPixels(base, 30, 255, 255, 255));
    const strayPixel = measureImageDifference(base, withRepaintedPixels(base, 1, 255, 255, 255));
    assert.equal(exceedsDifferenceLimits(handleShiftedFiveMillimeters), true);
    assert.equal(exceedsDifferenceLimits(strayPixel), false);
  });

  it('refuses images of different sizes with a message that says how to fix it', () => {
    assert.throws(() => measureImageDifference(solidImage(10, 10, 0, 0, 0), solidImage(10, 12, 0, 0, 0)), /tamanhos diferentes: base 10×10 e atual 10×12.*--approve/);
    assert.throws(() => renderDifferenceImage(solidImage(8, 8, 0, 0, 0), solidImage(9, 8, 0, 0, 0)), /tamanhos diferentes/);
  });

  it('refuses a malformed image instead of reading past its buffer', () => {
    const truncated: RgbaImage = { width: 4, height: 4, data: new Uint8ClampedArray(8) };
    assert.throws(() => measureImageDifference(truncated, solidImage(4, 4, 0, 0, 0)), /imagem base é inválida/);
    assert.throws(() => measureImageDifference(solidImage(4, 4, 0, 0, 0), truncated), /imagem atual é inválida/);
  });

  it('paints only the changed pixels red in the difference image', () => {
    const base = solidImage(4, 1, 100, 100, 100);
    const current = withRepaintedPixels(base, 1, 255, 255, 255);
    const picture = renderDifferenceImage(base, current);
    assert.deepEqual([...picture.data.slice(0, 4)], [255, 40, 40, 255]);
    const [red, green, blue] = picture.data.slice(4, 7);
    assert.equal(red, green);
    assert.equal(green, blue);
    assert.equal(picture.width, 4);
    assert.equal(picture.height, 1);
  });
});
