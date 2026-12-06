// lights v5 (plan 3.2): headlamp size and height grammar limited by the fascia socket, wider taillamps that narrow the
// portal, three more DRL signatures, and slim-LED units under 75 mm.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { rearPortalHalfWidth, rearTaillampMaxWidth } from '../src/generators/ground/car/sections';
import type { AssetResult, MeshData } from '../src/model/assets/contract';
import { computeCarLayout } from '../src/model/families/ground/car';
import { car, generateValid, hashParts, recipeWith } from './helpers';

type Box = { x0: number; x1: number; y0: number; y1: number };

/** xy bounds of the left (x > 0) part of a lights part, in vehicle space (lights parts sit at their own center). */
function leftBox(asset: AssetResult, partId: string): Box {
  const part = asset.parts.find((candidate) => candidate.partId === partId);
  assert.ok(part, partId);
  const [px, py] = part.transform.position;
  const box: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const mesh: MeshData = part.mesh;
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = (mesh.positions[i] ?? 0) + px;
    if (x <= 0) continue;
    const y = (mesh.positions[i + 1] ?? 0) + py;
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
  }
  return box;
}

const rect = { rectangular: { 'lights.headlampShape': 'rectangular' } } as const;
const width = (box: Box): number => box.x1 - box.x0;
const height = (box: Box): number => box.y1 - box.y0;
const centerY = (box: Box): number => (box.y0 + box.y1) / 2;

describe('lights v5 — headlamp grammar', () => {
  it('width fraction narrows the lens and the body opening follows', () => {
    const full = generateValid(recipeWith({ ...rect.rectangular }));
    const slim = generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampWidthFrac': 0.6 }));
    const ratio = width(leftBox(slim, 'lights.headlamp.lens')) / width(leftBox(full, 'lights.headlamp.lens'));
    assert.ok(ratio > 0.55 && ratio < 0.68, `lens width ratio ${ratio.toFixed(2)}`);
    assert.notEqual(hashParts(full.parts.filter((p) => p.partId === 'body.front-face')), hashParts(slim.parts.filter((p) => p.partId === 'body.front-face')), 'the cut follows the lamp');
  });

  it('a smaller lamp stays anchored to the fender corner and to the hood line, like a real one', () => {
    const full = leftBox(generateValid(recipeWith({ ...rect.rectangular })), 'lights.headlamp.lens');
    const narrow = leftBox(generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampWidthFrac': 0.6 })), 'lights.headlamp.lens');
    const short = leftBox(generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 50 })), 'lights.headlamp.lens');
    assert.ok(Math.abs(narrow.x1 - full.x1) < 0.012, `outer edge moved ${(narrow.x1 - full.x1).toFixed(3)} m`);
    assert.ok(narrow.x0 > full.x0 + 0.05, 'the inner edge gives way (the grille side)');
    assert.ok(Math.abs(short.y1 - full.y1) < 0.012, `top edge moved ${(short.y1 - full.y1).toFixed(3)} m`);
    assert.ok(short.y0 > full.y0 + 0.02, 'the lower edge gives way (the bumper side)');
  });

  it('height in mm limits the lamp to the fascia and never exceeds the space it offers', () => {
    const auto = generateValid(recipeWith({ ...rect.rectangular }));
    const low = generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 50 }));
    const huge = generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 220 }));
    assert.ok(height(leftBox(low, 'lights.headlamp.lens')) < height(leftBox(auto, 'lights.headlamp.lens')) * 0.8);
    assert.equal(hashParts(huge.parts.filter((p) => p.ownerModule === 'lights')), hashParts(auto.parts.filter((p) => p.ownerModule === 'lights')), 'a taller request than the fascia offers changes nothing');
  });

  it('center height moves the lamp, but only inside the free space of the fascia', () => {
    const base = recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 70 });
    const auto = leftBox(generateValid(base), 'lights.headlamp.lens');
    const up = leftBox(generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 70, 'lights.headlampCenterHeightMm': 1100 })), 'lights.headlamp.lens');
    const down = leftBox(generateValid(recipeWith({ ...rect.rectangular, 'lights.headlampHeightMm': 70, 'lights.headlampCenterHeightMm': 500 })), 'lights.headlamp.lens');
    assert.ok(centerY(down) < centerY(auto) - 0.002 || centerY(up) > centerY(auto) + 0.002, 'the lamp slid');
    assert.ok(centerY(down) <= centerY(auto) + 1e-6 && centerY(up) >= centerY(auto) - 1e-6, 'sliding follows the requested direction');
    assert.ok(centerY(up) - centerY(down) < 0.2, 'bounded by the fascia');
  });

  it('slim-LED units stay under 75 mm tall', () => {
    for (const bodyStyle of ['hatch', 'suv'] as const) {
      const asset = generateValid(recipeWith({ 'car.bodyStyle': bodyStyle, 'car.doorCount': '5', 'lights.headlampShape': 'slim-led' }));
      assert.ok(height(leftBox(asset, 'lights.headlamp.lens')) < 0.075 + 0.01, `${bodyStyle}: ${height(leftBox(asset, 'lights.headlamp.lens')).toFixed(3)}`);
    }
  });
});

describe('lights v5 — DRL signatures and taillamps', () => {
  it('each DRL style makes its own signature, all on the drl channel', () => {
    const hashes = new Map<string, string>();
    for (const style of ['none', 'strip', 'ring', 'eyebrow', 'four-point', 'light-bar']) {
      const asset = generateValid(recipeWith({ 'lights.headlampShape': 'rectangular', 'lights.drlStyle': style }));
      const drl = asset.parts.find((part) => part.partId === 'lights.emitter.drl');
      if (style === 'none') { assert.ok(!drl, 'no DRL emitter without a DRL'); continue; }
      assert.ok(drl && drl.mesh.indices.length > 0, style);
      hashes.set(style, hashParts([drl]));
    }
    assert.equal(new Set(hashes.values()).size, hashes.size, 'every signature is different');
    const names = car.schema.find((definition) => definition.key === 'lights.drlStyle');
    assert.ok(names?.type === 'part' && ['eyebrow', 'four-point', 'light-bar'].every((value) => names.choices.some((choice) => choice.value === value && choice.icon)));
  });

  it('a wider taillamp narrows the liftgate portal (and with it the rear glass); defaults are unchanged', () => {
    const at = (frac: number) => computeCarLayout(recipeWith({ 'lights.taillampWidthFrac': frac }).parameters);
    assert.ok(rearTaillampMaxWidth(at(1.4)) > rearTaillampMaxWidth(at(1)) * 1.3);
    assert.ok(rearTaillampMaxWidth(at(1)) <= 0.22 + 1e-9, 'the default keeps the old cap');
    assert.ok(rearPortalHalfWidth(at(1.4)) <= rearPortalHalfWidth(at(1)) + 1e-9);
    const wide = leftBox(generateValid(recipeWith({ 'lights.taillampWidthFrac': 1.4 })), 'lights.taillamp.lens');
    const normal = leftBox(generateValid(recipeWith({})), 'lights.taillamp.lens');
    assert.ok(width(wide) > width(normal), 'the lamp itself grows');
  });
});
