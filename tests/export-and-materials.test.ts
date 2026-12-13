import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { describe, it } from 'node:test';
import { createStudioAgent, type ExportPayload } from '../src/agent/commands';
import { zlibCompress } from '../src/core/encoding/deflate';
import { crc32, encodePngRgba } from '../src/core/encoding/png';
import { createMulberry32 } from '../src/core/random/prng';
import { voronoi2D } from '../src/core/materials/noise';
import { bakeMaterialMaps, bakeTexture, type TextureBakeInput } from '../src/core/materials/texture-recipes';
import { exportAssetToGlb, parseGlb } from '../src/export/glb';
import type { AssetRecipe } from '../src/model/assets/contract';
import { car, generateValid, hashParts, PRESETS, presetRecipe } from './helpers';

describe('GLB export round-trip', () => {
  it('writes a valid GLB whose counts, metadata and recipe regenerate the same geometry', () => {
    for (const preset of PRESETS.slice(0, 3)) {
      const asset = generateValid(presetRecipe(preset, 1));
      const summary = parseGlb(exportAssetToGlb(asset));
      assert.equal(summary.meshCount, asset.parts.length);
      assert.equal(summary.nodeCount, asset.parts.length + asset.metadata.pivots.length + 1);
      assert.equal(summary.animationCount, asset.metadata.animations.length);
      assert.equal(summary.triangleCount, asset.metrics.triangleCount);
      assert.ok(summary.imageCount > 0 && summary.materialCount > 0);
      const root = (summary.json['nodes'] as { extras?: { vehiclecraft?: { recipe: AssetRecipe; pivots: unknown[] } } }[])[0];
      const embedded = root?.extras?.vehiclecraft;
      assert.ok(embedded);
      assert.equal(embedded.pivots.length, asset.metadata.pivots.length);
      const regenerated = generateValid(embedded.recipe);
      assert.equal(hashParts(regenerated.parts), hashParts(asset.parts));
    }
  });

  it('nests parts under their pivots so world positions equal the part transforms (ADR-09)', () => {
    const asset = generateValid(car.createDefaultRecipe(2));
    const nodes = parseGlb(exportAssetToGlb(asset)).json['nodes'] as { name: string; translation?: number[]; children?: number[] }[];
    const parent = new Map<number, number>();
    nodes.forEach((node, index) => node.children?.forEach((child) => parent.set(child, index)));
    const world = (index: number): number[] => {
      const own = nodes[index]?.translation ?? [0, 0, 0];
      const up = parent.get(index);
      return up === undefined ? own : world(up).map((value, axis) => value + (own[axis] ?? 0));
    };
    for (const part of asset.parts) {
      const index = nodes.findIndex((node) => node.name === part.partId);
      world(index).forEach((value, axis) => assert.ok(Math.abs(value - (part.transform.position[axis] ?? 0)) < 1e-5, part.partId));
    }
    const tire = nodes.findIndex((node) => node.name === 'wheel.front.left.tire');
    assert.equal(nodes[parent.get(tire) ?? -1]?.name, 'wheel.front.left.spin', 'the tire rides on the spin pivot');
  });

  it('writes KHR_materials_ior on glass (1.52) and lamp lenses (1.56), and nowhere at the glTF default (Fase 4.3)', () => {
    const json = parseGlb(exportAssetToGlb(generateValid(car.createDefaultRecipe(2)))).json;
    type GlbMaterial = { alphaMode?: string; extras?: { texture?: string }; extensions?: { KHR_materials_ior?: { ior: number } } };
    const materials = json['materials'] as GlbMaterial[];
    const iorOf = (texture: string): number[] => materials.filter((m) => m.extras?.texture === texture).map((m) => m.extensions?.KHR_materials_ior?.ior ?? 1.5);
    assert.ok(iorOf('glass').length > 0 && iorOf('lamp-lens').length > 0, 'the default car exports glass and lenses');
    assert.deepEqual([...new Set(iorOf('glass'))], [1.52]);
    assert.deepEqual([...new Set(iorOf('lamp-lens'))], [1.56]);
    assert.ok(materials.filter((m) => m.extras?.texture === 'glass').every((m) => m.alphaMode === 'BLEND'), 'glass still blends');
    for (const material of materials.filter((m) => m.extras?.texture !== 'glass' && m.extras?.texture !== 'lamp-lens')) {
      assert.equal(material.extensions?.KHR_materials_ior, undefined, material.extras?.texture);
    }
    assert.ok((json['extensionsUsed'] as string[]).includes('KHR_materials_ior'));
  });

  it('gives every vertex of every preset and LOD a unit normal, as glTF requires (ACCESSOR_VECTOR3_NON_UNIT)', () => {
    for (const preset of PRESETS) {
      for (const lod of [0, 1, 2] as const) {
        for (const part of generateValid(presetRecipe(preset, lod)).parts) {
          const normals = part.mesh.normals;
          for (let i = 0; i < normals.length; i += 3) {
            const length = Math.hypot(normals[i] ?? 0, normals[i + 1] ?? 0, normals[i + 2] ?? 0);
            if (Math.abs(length - 1) > 5e-4) assert.fail(`${preset.id} LOD${lod} ${part.partId} vértice ${i / 3}: |n| = ${length}`);
          }
        }
      }
    }
  });

  it('rejects corrupted GLB bytes', () => {
    const bytes = exportAssetToGlb(generateValid(car.createDefaultRecipe(2)));
    const corrupted = bytes.slice();
    corrupted[0] = 0;
    assert.throws(() => parseGlb(corrupted), /assinatura/);
    assert.throws(() => parseGlb(bytes.slice(0, bytes.length - 8)), /comprimento/);
  });

  it('round-trips the JSON recipe through export and import commands', () => {
    const agent = createStudioAgent();
    agent.registry.dispatch('preset.apply', { presetId: 'car.hot-hatch' });
    const exported = agent.registry.dispatch<ExportPayload>('asset.export', { format: 'json' });
    assert.ok(exported.data?.text);
    const before = agent.getSnapshot().recipe;
    agent.registry.dispatch('recipe.create', { familyId: 'ground.car' });
    assert.ok(agent.registry.dispatch('recipe.import', { json: exported.data.text }).ok);
    assert.deepEqual(agent.getSnapshot().recipe, before);
  });
});

describe('PNG encoder', () => {
  it('produces a standard PNG that zlib inflates back to the original pixels', () => {
    const rgba = new Uint8ClampedArray(3 * 2 * 4).map((_, i) => (i * 37) % 256);
    const png = encodePngRgba(3, 2, rgba);
    assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(png.buffer);
    const idatLength = view.getUint32(33);
    assert.equal(String.fromCharCode(...png.subarray(37, 41)), 'IDAT');
    assert.equal(view.getUint32(41 + idatLength), crc32(png, 37, 41 + idatLength));
    const raw = inflateSync(png.subarray(41, 41 + idatLength));
    assert.deepEqual([...raw.subarray(1, 13)], [...rgba.subarray(0, 12)]);
  });

  it('drops the alpha channel only when every pixel is opaque', () => {
    const colorTypeOf = (rgba: Uint8ClampedArray): number | undefined => encodePngRgba(2, 1, rgba)[25];
    assert.equal(colorTypeOf(Uint8ClampedArray.of(1, 2, 3, 255, 4, 5, 6, 255)), 2);
    assert.equal(colorTypeOf(Uint8ClampedArray.of(1, 2, 3, 255, 4, 5, 6, 254)), 6);
  });

  it('compresses into streams zlib accepts, whatever the symbol statistics', () => {
    const random = createMulberry32(7);
    const bytes = (length: number, valueAt: (index: number) => number): Uint8Array => Uint8Array.from({ length }, (_, index) => valueAt(index));
    // Fibonacci-weighted symbols build the deepest possible tree and force the 15-bit limit.
    const fibonacci = [1, 1];
    while (fibonacci.length < 26) fibonacci.push((fibonacci.at(-1) ?? 0) + (fibonacci.at(-2) ?? 0));
    const weighted = fibonacci.flatMap((count, symbol) => new Array<number>(count).fill(symbol));
    for (let last = weighted.length - 1; last > 0; last -= 1) {
      const other = random.nextInt(0, last);
      [weighted[last], weighted[other]] = [weighted[other] ?? 0, weighted[last] ?? 0];
    }
    const samples: Record<string, Uint8Array> = {
      empty: new Uint8Array(0),
      singleByte: Uint8Array.of(9),
      noMatch: bytes(256, (index) => index),
      flat: new Uint8Array(100_000),
      periodic: bytes(90_000, (index) => (index % 700) % 251),
      noise: bytes(70_000, () => random.nextInt(0, 255)),
      deepTree: Uint8Array.from(weighted),
    };
    for (const [name, raw] of Object.entries(samples)) {
      assert.deepEqual(new Uint8Array(inflateSync(zlibCompress(raw))), raw, name);
    }
  });
});

describe('procedural textures (ADR-02)', () => {
  const input: TextureBakeInput = {
    recipe: 'paint', variant: 'metallic', baseColor: '#b3261e', wear: 0.6, dirt: 0.5, rust: 0.6, seed: 1234,
    resolution: 64, quantizeRgb555: false, saturation: 1, roughness: 0.35, metalness: 0.4, paint: null, zone: 'lower',
  };

  it('is deterministic for the same input and changes with the seed', () => {
    assert.deepEqual(bakeTexture(input).data, bakeTexture(input).data);
    assert.notDeepEqual(bakeTexture(input).data, bakeTexture({ ...input, seed: 99 }).data);
  });

  it('bakes every recipe without NaN or transparency', () => {
    for (const recipe of ['paint', 'rubber-tread', 'turned-metal', 'plastic-grain', 'leather', 'fabric', 'glass', 'lamp-lens', 'honeycomb-grille', 'flat'] as const) {
      const image = bakeTexture({ ...input, recipe, resolution: 16 });
      for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255);
    }
  });

  it('produces deterministic periodic Voronoi cells and distinct Fresnel vs corner-cube optical lenses', () => {
    const a = { edge: 0, f1: 0, cellId: 0 };
    const b = { edge: 0, f1: 0, cellId: 0 };
    voronoi2D(1.37, 2.81, 0.85, 42, 8, 8, a);
    voronoi2D(1.37 + 8, 2.81 + 8, 0.85, 42, 8, 8, b);
    assert.equal(a.cellId, b.cellId);
    assert.ok(Math.abs(a.edge - b.edge) < 1e-12);
    assert.ok(Math.abs(a.f1 - b.f1) < 1e-12);
    const headlamp = bakeMaterialMaps({ ...input, recipe: 'lamp-lens', variant: 'headlamp', resolution: 32 });
    const taillamp = bakeMaterialMaps({ ...input, recipe: 'lamp-lens', variant: 'taillamp', resolution: 32 });
    assert.notDeepEqual(headlamp.normal.data, taillamp.normal.data, 'headlamp Fresnel and taillamp corner-cube normals must differ');
    const leather = bakeMaterialMaps({ ...input, recipe: 'leather', resolution: 32 });
    const fabric = bakeMaterialMaps({ ...input, recipe: 'fabric', resolution: 32 });
    assert.notDeepEqual(leather.normal.data, fabric.normal.data, 'leather pebble and woven fabric normals must differ');
  });

  it('quantizes retro-ps1 textures to RGB555 levels', () => {
    const image = bakeTexture({ ...input, quantizeRgb555: true });
    for (let i = 0; i < image.data.length; i += 4) {
      const red = image.data[i] ?? 0;
      assert.equal(red, ((red >> 3) << 3) | (red >> 5), `channel ${red} is not an RGB555 level`);
    }
  });

  it('dirt darkens the bottom (v = 0) more than the top', () => {
    const clean = bakeTexture({ ...input, wear: 0, rust: 0, dirt: 0 });
    const dirty = bakeTexture({ ...input, wear: 0, rust: 0, dirt: 1 });
    const rowLuma = (data: Uint8ClampedArray, row: number): number => {
      let sum = 0;
      for (let x = 0; x < 64; x += 1) sum += data[(row * 64 + x) * 4 + 1] ?? 0;
      return sum;
    };
    assert.ok(rowLuma(dirty.data, 1) - rowLuma(clean.data, 1) > rowLuma(dirty.data, 62) - rowLuma(clean.data, 62));
  });
});

describe('GLB physics extras', () => {
  const embeddedExtras = (bytes: Uint8Array): Record<string, unknown> | undefined =>
    (parseGlb(bytes).json['nodes'] as { extras?: { vehiclecraft?: Record<string, unknown> } }[])[0]?.extras?.vehiclecraft;

  it('writes extras.vehiclecraft.physics equal to metadata.physics, whether the car is estimated, electric or out of the drag estimator', () => {
    for (const presetId of ['car.evo-sedan', 'car.eletrico-urbano', 'car.formula-1']) {
      const preset = PRESETS.find((candidate) => candidate.id === presetId);
      assert.ok(preset, presetId);
      const asset = generateValid(presetRecipe(preset, 1));
      assert.ok(asset.metadata.physics, presetId);
      assert.deepStrictEqual(embeddedExtras(exportAssetToGlb(asset))?.['physics'], JSON.parse(JSON.stringify(asset.metadata.physics)), presetId);
    }
  });

  it('exports the same bytes twice: the summary is pure data, with no clock', () => {
    const asset = generateValid(presetRecipe(PRESETS[0] ?? assert.fail('no preset'), 1));
    assert.deepStrictEqual(exportAssetToGlb(asset), exportAssetToGlb(asset));
  });

  it('leaves the key out, and still exports, when the asset carries no physics', () => {
    const asset = generateValid(presetRecipe(PRESETS[0] ?? assert.fail('no preset'), 1));
    const { physics: _physics, ...metadata } = asset.metadata;
    const extras = embeddedExtras(exportAssetToGlb({ ...asset, metadata }));
    assert.ok(extras);
    assert.equal('physics' in extras, false);
    assert.ok(extras['recipe']);
  });
});
