// Pop-up (retractable) headlamps, ADR-12: pocket cut in the nose, flush lid when closed, lens upright and clear of the
// body when open, a swing that never passes through the skin, one shared hinge pivot and its animation.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb } from '../src/export/glb';
import { popupPocketMount } from '../src/generators/ground/car/details';
import { skinTopAt } from '../src/generators/ground/car/sections';
import { createSurfaceFrame } from '../src/generators/shared/panel';
import type { AssetPart, AssetResult, NamedPivot, ParameterRecord, VectorTuple } from '../src/model/assets/contract';
import { computeCarLayout } from '../src/model/families/ground/car';
import { FLARE_EXTREMES, generateValid, PRESETS, presetRecipe, recipeWith, TAPER_EXTREMES } from './helpers';

const rx7 = (extra: ParameterRecord = {}): AssetResult => {
  const recipe = presetRecipe(PRESETS.find((preset) => preset.id === 'car.tuner-rx7') ?? PRESETS[0]!, 0);
  return generateValid({ ...recipe, parameters: { ...recipe.parameters, ...extra } });
};
/**
 * The preset and the same car at both plan-taper extremes and both fender-offset extremes (ADR-14): the pocket follows
 * the narrower or straighter nose, and the wider or tucked fender that now reaches the tip.
 */
const rx7Variants = (): AssetResult[] => [rx7(), ...[...TAPER_EXTREMES, ...FLARE_EXTREMES].map((extreme) => rx7(extreme))];

const POD_PARTS = ['lights.popup.lid', 'lights.popup.bezel', 'lights.popup.reflector', 'lights.popup.lens'];

function popupPivot(asset: AssetResult): NamedPivot {
  const pivot = asset.metadata.pivots.find((candidate) => candidate.id === 'headlamps');
  assert.ok(pivot, 'pop-up headlamps declare the "headlamps" pivot');
  return pivot;
}

/** World vertices of a part rotated by `degrees` about the pivot (axis −x, positive lifts the front). */
function posed(part: AssetPart, pivot: NamedPivot, degrees: number): VectorTuple[] {
  const a = (degrees * Math.PI) / 180;
  const [, oy, oz] = pivot.origin;
  const points: VectorTuple[] = [];
  for (let i = 0; i < part.mesh.positions.length; i += 3) {
    const x = (part.mesh.positions[i] ?? 0) + part.transform.position[0];
    const dy = (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1] - oy;
    const dz = (part.mesh.positions[i + 2] ?? 0) + part.transform.position[2] - oz;
    points.push([x, oy + dz * Math.sin(a) + dy * Math.cos(a), oz + dz * Math.cos(a) - dy * Math.sin(a)]);
  }
  return points;
}

describe('pop-up headlamps', () => {
  it('ride one hinge pivot on the x axis, with the beam emitters as child nodes', () => {
    const asset = rx7();
    const pivot = popupPivot(asset);
    assert.equal(pivot.role, 'headlamp-hinge');
    assert.deepEqual(pivot.axis, [-1, 0, 0]);
    assert.equal(pivot.origin[0], 0);
    assert.ok(pivot.limits[0] === 0 && pivot.limits[1] >= 36 && pivot.limits[1] <= 80, `open angle ${pivot.limits[1]}`);
    for (const partId of [...POD_PARTS, 'lights.emitter.low-beam', 'lights.emitter.high-beam']) assert.ok(pivot.partIds.includes(partId), partId);
    for (const partId of POD_PARTS) assert.deepEqual(asset.parts.find((part) => part.partId === partId)?.transform.position, pivot.origin, partId);
    assert.ok(!pivot.partIds.includes('lights.popup.pocket'), 'the pocket tub stays with the body');
    assert.ok(asset.metadata.animations.some((clip) => clip.name === 'headlamps_open'));
    const low = asset.metadata.animations.find((clip) => clip.name === 'lights_low');
    assert.ok(low?.tracks.some((track) => track.target.kind === 'pivot' && track.target.id === 'headlamps'), 'lighting the low beam raises the pods');
  });

  it('closed, every pod part lies flush or under the body skin', () => {
    for (const asset of rx7Variants()) {
      const pivot = popupPivot(asset);
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const partId of [...POD_PARTS, 'lights.emitter.low-beam', 'lights.emitter.high-beam']) {
        const part = asset.parts.find((candidate) => candidate.partId === partId);
        assert.ok(part, partId);
        for (const [x, y, z] of posed(part, pivot, 0)) {
          // 6 mm: the analytic section bulges over the loft's flat facets between stations.
          assert.ok(y <= skinTopAt(layout, z, Math.abs(x)) + 0.006, `${partId} stands proud when closed at x ${x.toFixed(3)} z ${z.toFixed(3)}`);
        }
      }
    }
  });

  it('open, the lens stands upright facing forward and clears the body', () => {
    for (const asset of rx7Variants()) {
      const pivot = popupPivot(asset);
      const layout = computeCarLayout(asset.recipe.parameters);
      const lens = asset.parts.find((part) => part.partId === 'lights.popup.lens');
      assert.ok(lens);
      const open = posed(lens, pivot, pivot.limits[1]);
      for (const side of [1, -1]) {
        const own = open.filter(([x]) => Math.sign(x) === side);
        const zs = own.map(([, , z]) => z);
        // A vertical lens is only as deep as its glass (9 mm) plus rounding.
        assert.ok(Math.max(...zs) - Math.min(...zs) < 0.02, `lens tilted when open: depth ${(Math.max(...zs) - Math.min(...zs)).toFixed(3)}`);
        for (const [x, y, z] of own) assert.ok(y > skinTopAt(layout, z, Math.abs(x)) + 0.005, `open lens below the body at x ${x.toFixed(3)} z ${z.toFixed(3)}`);
      }
    }
  });

  it('swings without passing through the body: every pod point is in the pocket or above the skin', () => {
    for (const asset of [
      ...rx7Variants(),
      ...[{}, ...TAPER_EXTREMES, ...FLARE_EXTREMES].map((extreme) => generateValid(recipeWith({ 'car.noseShape': 'rounded', 'lights.headlampShape': 'popup', ...extreme }))),
    ]) {
      const pivot = popupPivot(asset);
      const layout = computeCarLayout(asset.recipe.parameters);
      const pockets = [1, -1].map((sign) => {
        const mount = popupPocketMount(layout, sign as 1 | -1);
        return { mount, frame: createSurfaceFrame(mount.position, mount.normal, mount.forward) };
      });
      const inPocket = (p: VectorTuple): boolean =>
        pockets.some(({ mount, frame }) => {
          const d: VectorTuple = [p[0] - mount.position[0], p[1] - mount.position[1], p[2] - mount.position[2]];
          const u = d[0] * frame.right[0] + d[1] * frame.right[1] + d[2] * frame.right[2];
          const v = d[0] * frame.up[0] + d[1] * frame.up[1] + d[2] * frame.up[2];
          return mount.outline.every(([u0, v0], k) => {
            const [u1, v1] = mount.outline[(k + 1) % mount.outline.length] ?? [u0, v0];
            return (u1 - u0) * (v - v0) - (v1 - v0) * (u - u0) >= -1e-4;
          }) || mount.outline.every(([u0, v0], k) => {
            const [u1, v1] = mount.outline[(k + 1) % mount.outline.length] ?? [u0, v0];
            return (u1 - u0) * (v - v0) - (v1 - v0) * (u - u0) <= 1e-4;
          });
        });
      for (let degrees = 0; degrees <= pivot.limits[1]; degrees += 6) {
        for (const partId of POD_PARTS) {
          const part = asset.parts.find((candidate) => candidate.partId === partId);
          assert.ok(part, partId);
          for (const point of posed(part, pivot, degrees)) {
            const [x, y, z] = point;
            assert.ok(inPocket(point) || y >= skinTopAt(layout, z, Math.abs(x)) - 0.004, `${asset.recipe.parameters['car.noseShape']}: ${partId} cuts through the body at ${degrees}° (x ${x.toFixed(3)} y ${y.toFixed(3)} z ${z.toFixed(3)})`);
          }
        }
      }
    }
  });

  it('the pocket is empty: no other part reaches into it', () => {
    for (const asset of rx7Variants()) {
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const sign of [1, -1] as const) {
        const mount = popupPocketMount(layout, sign);
        const frame = createSurfaceFrame(mount.position, mount.normal, mount.forward);
        const insideBy = (u: number, v: number, margin: number): boolean => {
          let turn = 0;
          return mount.outline.every(([u0, v0], k) => {
            const [u1, v1] = mount.outline[(k + 1) % mount.outline.length] ?? [u0, v0];
            const length = Math.hypot(u1 - u0, v1 - v0);
            if (length < 1e-6) return true;
            const side = ((u1 - u0) * (v - v0) - (v1 - v0) * (u - u0)) / length;
            if (Math.abs(side) < margin) return false;
            turn ||= Math.sign(side);
            return Math.sign(side) === turn;
          });
        };
        for (const part of asset.parts) {
          if (part.partId.startsWith('lights.')) continue;
          const [px, py, pz] = part.transform.position;
          const vertex = (index: number, axis: 0 | 1 | 2): number => (part.mesh.positions[index * 3 + axis] ?? 0) + ([px, py, pz][axis] ?? 0);
          for (let t = 0; t < part.mesh.indices.length; t += 3) {
            const corners = [part.mesh.indices[t] ?? 0, part.mesh.indices[t + 1] ?? 0, part.mesh.indices[t + 2] ?? 0];
            const d = ([0, 1, 2] as const).map((axis) => corners.reduce((sum, index) => sum + vertex(index, axis), 0) / 3 - mount.position[axis]) as [number, number, number];
            const dotWith = (axis: VectorTuple): number => d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
            const w = dotWith(frame.normal);
            assert.ok(!(insideBy(dotWith(frame.right), dotWith(frame.up), 0.006) && w > -0.14 && w < 0.05), `${part.partId} reaches into the ${sign > 0 ? 'left' : 'right'} pop-up pocket`);
          }
        }
      }
    }
  });

  it('exports to GLB as one hinge node carrying the pods and the beam emitters, with its open animation', () => {
    const asset = rx7();
    const bytes = exportAssetToGlb(asset);
    const jsonLength = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
    const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength))) as {
      nodes: { name?: string; children?: number[] }[];
      animations?: { name?: string; channels: { target: { node: number; path: string } }[] }[];
    };
    const hinge = gltf.nodes.findIndex((node) => node.name === 'headlamps');
    assert.ok(hinge >= 0, 'a "headlamps" node exists');
    const children = new Set((gltf.nodes[hinge]?.children ?? []).map((index) => gltf.nodes[index]?.name));
    for (const partId of ['lights.popup.lid', 'lights.popup.lens', 'lights.emitter.low-beam', 'lights.emitter.high-beam']) assert.ok(children.has(partId), `${partId} rides the hinge node`);
    assert.ok(!children.has('lights.popup.pocket'));
    const clip = gltf.animations?.find((animation) => animation.name === 'headlamps_open');
    assert.ok(clip?.channels.some((channel) => channel.target.node === hinge && channel.target.path === 'rotation'), 'headlamps_open rotates the hinge node');
  });

  it('fixed headlamps declare no pop-up pivot, pocket or clip', () => {
    const asset = generateValid(recipeWith({ 'lights.headlampShape': 'rectangular' }));
    assert.ok(!asset.metadata.pivots.some((pivot) => pivot.role === 'headlamp-hinge'));
    assert.ok(!asset.parts.some((part) => part.partId.startsWith('lights.popup.')));
    assert.ok(!asset.metadata.animations.some((clip) => clip.name === 'headlamps_open'));
  });
});
