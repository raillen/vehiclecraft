// ADR-35: Manifold solids. The scope frees every WASM handle even when the build throws, and the honeycomb grille
// is the first part cut with real booleans (LOD 0 only; LOD 1 and 2 keep the textured plate).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Manifold } from 'manifold-3d';
import { buildBumpers } from '../src/generators/ground/car/details/bumpers';
import { createSurfaceFrame } from '../src/generators/shared/panel';
import { counterClockwise, requireSolidKernel, solidToFrameMesh, withSolidScope } from '../src/generators/shared/solid';
import type { AssetPart, MeshData } from '../src/model/assets/contract';
import { computeCarLayout } from '../src/model/families/ground/car';
import { describePowertrainFeatures, type ExhaustSlot } from '../src/model/modules/powertrain';
import { errorsOf, generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

function partOf(parts: readonly AssetPart[], partId: string): AssetPart | undefined {
  return parts.find((part) => part.partId === partId);
}

describe('solid kernel (Manifold, ADR-35)', () => {
  it('frees every owned handle, also when the build throws', () => {
    const deleted: string[] = [];
    // Only delete() matters to the scope, so a stand-in avoids allocating WASM memory here.
    const fake = (name: string): Manifold => ({ delete: () => deleted.push(name) }) as unknown as Manifold;
    assert.throws(() =>
      withSolidScope((own) => {
        own(fake('a'));
        own(fake('b'));
        throw new Error('falha no meio');
      }),
    );
    assert.deepEqual(deleted, ['a', 'b']);
  });

  it('turns a clockwise outline counter-clockwise and keeps a counter-clockwise one', () => {
    const counter: [number, number][] = [[0, 0], [1, 0], [1, 1]];
    assert.deepEqual(counterClockwise(counter), counter);
    assert.deepEqual(counterClockwise([...counter].reverse()), counter);
  });

  it('converts a solid to world MeshData with unit normals and planar UVs in [0, 1]', () => {
    const kernel = requireSolidKernel();
    const mesh = withSolidScope((own) => {
      const cube = own(kernel.Manifold.cube([0.2, 0.1, 0.05]));
      return solidToFrameMesh(cube, createSurfaceFrame([1, 2, 3], [0, 0, 1], [0, 1, 0]));
    });
    assert.equal(mesh.indices.length / 3, 12);
    for (let index = 0; index < mesh.normals.length; index += 3) {
      const length = Math.hypot(mesh.normals[index] ?? 0, mesh.normals[index + 1] ?? 0, mesh.normals[index + 2] ?? 0);
      assert.ok(Math.abs(length - 1) < 1e-5, `normal ${index / 3}: ${length}`);
    }
    for (const value of mesh.uvs) assert.ok(value >= 0 && value <= 1);
  });
});

describe('honeycomb grille (first Manifold part)', () => {
  it('cuts real holes at LOD 0, with a dark radiator behind, and is error-free', () => {
    const asset = generateValid(recipeWith({ 'car.grilleStyle': 'mesh' }, { lod: 0 }));
    assert.deepEqual(errorsOf(asset), []);
    const insert = partOf(asset.parts, 'grille.insert');
    assert.ok(insert);
    // A plain plate is 34 triangles; the cut plate carries the walls of every hexagon.
    assert.ok(insert.mesh.indices.length / 3 > 1000, `${insert.mesh.indices.length / 3} triângulos`);
    assert.ok(partOf(asset.parts, 'grille.radiator'));
  });

  it('keeps the light textured plate (no radiator) at LOD 1 and 2, and on the other grille styles', () => {
    for (const lod of [1, 2] as const) {
      const asset = generateValid(recipeWith({ 'car.grilleStyle': 'mesh' }, { lod }));
      assert.equal(partOf(asset.parts, 'grille.radiator'), undefined, `LOD ${lod}`);
    }
    const slot = generateValid(recipeWith({ 'car.grilleStyle': 'slot' }, { lod: 0 }));
    assert.equal(partOf(slot.parts, 'grille.radiator'), undefined);
  });

  it('is identical across two generations (deterministic booleans)', () => {
    const first = partOf(generateValid(recipeWith({ 'car.grilleStyle': 'mesh' })).parts, 'grille.insert');
    const second = partOf(generateValid(recipeWith({ 'car.grilleStyle': 'mesh' })).parts, 'grille.insert');
    assert.ok(first && second);
    assert.deepEqual(Array.from(first.mesh.positions), Array.from(second.mesh.positions));
    assert.deepEqual(Array.from(first.mesh.indices), Array.from(second.mesh.indices));
  });
});

describe('cast wheel face (Manifold, wheel-set v8)', () => {
  const WINDOWED_STYLES = ['five-spoke', 'split-spoke', 'deep-dish', 'eight-spoke', 'multi-spoke'] as const;
  const rimTriangles = (style: string, lod: 0 | 1): number => {
    const asset = generateValid(recipeWith({ 'wheels.rimStyle': style }, { lod }));
    assert.deepEqual(errorsOf(asset), [], `${style} LOD ${lod}`);
    const rim = partOf(asset.parts, 'wheel.front.left.rim');
    assert.ok(rim, style);
    return rim.mesh.indices.length / 3;
  };

  it('casts the windowed rims as one filleted face at LOD 0, error-free, and keeps the light blades at LOD 1', () => {
    for (const style of WINDOWED_STYLES) {
      // The filleted window corners carry far more triangles than the separate prisms of LOD 1.
      assert.ok(rimTriangles(style, 0) > 3 * rimTriangles(style, 1), style);
    }
  });

  it('is identical across two generations', () => {
    const rimOf = () => partOf(generateValid(recipeWith({ 'wheels.rimStyle': 'split-spoke' })).parts, 'wheel.front.left.rim');
    const first = rimOf();
    const second = rimOf();
    assert.ok(first && second);
    assert.deepEqual(Array.from(first.mesh.positions), Array.from(second.mesh.positions));
    assert.deepEqual(Array.from(first.mesh.indices), Array.from(second.mesh.indices));
  });
});

describe('carved bumper recesses (Manifold, generatorVersion 25)', () => {
  // The hot hatch has room for the corner fog pods (the default car's nose is too narrow for them).
  const hotHatch = PRESETS.find((preset) => preset.id === 'car.hot-hatch');
  assert.ok(hotHatch);
  const layout = computeCarLayout(presetRecipe(hotHatch).parameters);
  const shellVolume = (lod: 0 | 1, slots: readonly ExhaustSlot[]): number => {
    const shells: MeshData = buildBumpers(layout, 6, lod, 'body-color', slots).shells;
    const kernel = requireSolidKernel();
    return withSolidScope((own) => {
      const mesh = new kernel.Mesh({ numProp: 3, vertProperties: Float32Array.from(shells.positions), triVerts: Uint32Array.from(shells.indices) });
      return own(new kernel.Manifold(mesh.merge())).volume();
    });
  };

  it('opens an exhaust cutout only where a tip exits, and none on an electric car', () => {
    assert.deepEqual(describePowertrainFeatures(recipeWith({ 'powertrain.type': 'electric' }).parameters).exhaustSlots, []);
    assert.deepEqual(describePowertrainFeatures(recipeWith({ 'powertrain.type': 'combustion', 'powertrain.exhaustLayout': 'center-twin' }).parameters).exhaustSlots, ['center']);
    const none = shellVolume(0, []);
    const one = none - shellVolume(0, ['right']);
    const two = none - shellVolume(0, ['left', 'right']);
    assert.ok(one > 1e-5, `one cutout removes ${one} m³`);
    assert.ok(Math.abs(two - 2 * one) < 0.05 * two, `two cutouts remove ${two} m³, one ${one} m³`);
  });

  it('carves the fog-lamp pockets at LOD 0 and keeps the flat stand-ins at LOD 1', () => {
    assert.ok(shellVolume(0, []) < shellVolume(1, []) - 1e-5);
  });
});
