// lights v6 taillamp grammar (docs/research/lanternas.md): eight styles on top of the four older ones, each with its own
// outline and its own emitters, fitted to the rear skin (ADR-12) with either fender-offset extreme, and a full-width bar
// that crosses the lid and rides its pivot. Every check reads geometry, not code: a style that stops being what its
// card says (or leaves the rear, or drops a light function) fails here.
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { PLATE_HEIGHT, rearPlateY } from '../src/generators/ground/car/details';
import { bumperTopY, halfWidthAt, lowerTopAt, rearPortalHalfWidth } from '../src/generators/ground/car/sections';
import { buildLights, lampOpenings } from '../src/generators/modules/lights';
import { createBuildContext } from '../src/generators/shared/build-context';
import { createSurfaceFrame } from '../src/generators/shared/panel';
import type { AssetPart, AssetResult, LightChannelId, MeshData, ParameterRecord } from '../src/model/assets/contract';
import { SHUT_LINE_GAP_METERS, computeCarLayout } from '../src/model/families/ground/car';
import { archetypeWeights } from '../src/model/families/ground/car/archetypes';
import type { LampSocket } from '../src/model/modules/lights';
import { tailLampProfile } from '../src/model/modules/lights';
import { PRESETS, BODY_DOORS, BODY_STYLES, FLARE_EXTREMES, car, errorsOf, generateValid, hashParts, recipeWith } from './helpers';

type Vec = readonly [number, number, number];
type Box = { x0: number; x1: number; y0: number; y1: number };

const OLD_SHAPES = ['vertical-strip', 'horizontal-bar', 'round', 'wraparound'] as const;
const NEW_SHAPES = ['tricolor-block', 'pillar', 'l-cell', 'dual-round', 'triple-round', 'tri-bar', 'slim-strip', 'full-bar'] as const;
const ALL_SHAPES = [...OLD_SHAPES, ...NEW_SHAPES];
/** Separate lamp cells per side: the lens of each cell is its own island. */
const CELLS: Readonly<Record<string, number>> = {
  'vertical-strip': 1, 'horizontal-bar': 1, round: 1, wraparound: 1,
  'tricolor-block': 1, pillar: 1, 'l-cell': 2, 'dual-round': 2, 'triple-round': 3, 'tri-bar': 3, 'slim-strip': 1, 'full-bar': 1,
};
/** A pickup's lamp lives on the bed wall (5–8 cm): only these fit there. */
const PICKUP_SHAPES: readonly string[] = [...OLD_SHAPES, 'pillar', 'slim-strip'];
const BUDGET = CAR_TRIANGLE_BUDGET;
const LODS = [0, 1, 2] as const;
const FUNCTIONS: readonly LightChannelId[] = ['tail', 'brake', 'reverse', 'indicator-left', 'indicator-right'];

const bodyOf = (style: string): ParameterRecord => ({ 'car.bodyStyle': style, 'car.doorCount': BODY_DOORS[style as keyof typeof BODY_DOORS] });
const shapesFor = (style: string): readonly string[] => (style === 'pickup' ? PICKUP_SHAPES : ALL_SHAPES);
const make = (shape: string, style = 'hatch', extra: ParameterRecord = {}, lod: 0 | 1 | 2 = 0): AssetResult =>
  generateValid(recipeWith({ ...bodyOf(style), 'lights.taillampShape': shape, ...extra }, { lod }));

const part = (asset: AssetResult, partId: string): AssetPart | undefined => asset.parts.find((candidate) => candidate.partId === partId);

/** Anything with a mesh and a node origin: a part of the asset (`transform`) or one a module just built (`position`). */
interface Placed {
  readonly mesh: MeshData;
  readonly transform?: { readonly position: readonly number[] };
  readonly position?: readonly number[];
}

function vertices(target: Placed | undefined): Vec[] {
  if (!target) return [];
  const [px = 0, py = 0, pz = 0] = target.transform?.position ?? target.position ?? [0, 0, 0];
  const out: Vec[] = [];
  for (let i = 0; i < target.mesh.positions.length; i += 3) out.push([(target.mesh.positions[i] ?? 0) + px, (target.mesh.positions[i + 1] ?? 0) + py, (target.mesh.positions[i + 2] ?? 0) + pz]);
  return out;
}

/** Triangles of a part as world-space corner triples. */
function triangles(target: AssetPart | undefined): [Vec, Vec, Vec][] {
  const v = vertices(target);
  const out: [Vec, Vec, Vec][] = [];
  for (let t = 0; target && t < target.mesh.indices.length; t += 3) {
    const a = v[target.mesh.indices[t] ?? 0];
    const b = v[target.mesh.indices[t + 1] ?? 0];
    const c = v[target.mesh.indices[t + 2] ?? 0];
    if (a && b && c) out.push([a, b, c]);
  }
  return out;
}

const area = (a: Vec, b: Vec, c: Vec): number => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
};

/** Whether any triangle of a part (on the rear plane, z < −1.75) covers the point (x, y) seen from behind. */
function covers(asset: AssetResult, partId: string, x: number, y: number): boolean {
  return triangles(part(asset, partId)).some((tri) => {
    if (tri.some(([, , z]) => z > -1.75)) return false;
    const [a, b, c] = tri;
    const side = (p: Vec, q: Vec): number => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const signs = [side(a, b), side(b, c), side(c, a)];
    return signs.every((value) => value > 1e-9) || signs.every((value) => value < -1e-9);
  });
}

/** The car's left (+x) lamp of a part, as its cells: connected components of the triangles, each with its box. */
function islands(target: AssetPart | undefined): Box[] {
  const tris = triangles(target).filter(([a, b, c]) => (a[0] + b[0] + c[0]) / 3 > 0);
  const parent = new Map<string, string>();
  const key = (v: Vec): string => `${v[0].toFixed(5)},${v[1].toFixed(5)},${v[2].toFixed(5)}`;
  const find = (k: string): string => {
    let root = k;
    while ((parent.get(root) ?? root) !== root) root = parent.get(root) ?? root;
    parent.set(k, root);
    return root;
  };
  const union = (a: string, b: string): void => void parent.set(find(a), find(b));
  for (const tri of tris) {
    const keys = tri.map(key);
    for (const k of keys) if (!parent.has(k)) parent.set(k, k);
    union(keys[0] as string, keys[1] as string);
    union(keys[1] as string, keys[2] as string);
  }
  const boxes = new Map<string, Box>();
  for (const tri of tris) {
    const root = find(key(tri[0]));
    const box = boxes.get(root) ?? { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    for (const [x, y] of tri) {
      box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
    }
    boxes.set(root, box);
  }
  return [...boxes.values()].sort((a, b) => b.x1 - a.x1); // outermost first
}

function boxOf(points: readonly Vec[], keep: (v: Vec) => boolean = () => true): Box {
  const box: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const v of points) {
    if (!keep(v)) continue;
    box.x0 = Math.min(box.x0, v[0]); box.x1 = Math.max(box.x1, v[0]);
    box.y0 = Math.min(box.y0, v[1]); box.y1 = Math.max(box.y1, v[1]);
  }
  return box;
}

/** Parts of a light channel (the lid emitter included). */
const channelParts = (asset: AssetResult, channel: LightChannelId): AssetPart[] =>
  (asset.metadata.lightChannels.find((candidate) => candidate.id === channel)?.partIds ?? []).map((id) => part(asset, id)).filter((p): p is AssetPart => p !== undefined);

/** Rear left-lamp emitter vertices of a channel, excluding the lid strip (it spans both sides). The turn channels also hold the front lamps. */
const emitterBox = (asset: AssetResult, channel: LightChannelId, cell?: Box): Box =>
  boxOf(
    channelParts(asset, channel).filter((p) => p.partId !== 'lights.emitter.tail.lid').flatMap((p) => vertices(p)),
    ([x, y, z]) => z < -1 && x > 0 && (!cell || (x >= cell.x0 - 1e-4 && x <= cell.x1 + 1e-4 && y >= cell.y0 - 1e-4 && y <= cell.y1 + 1e-4)),
  );

const emitterArea = (asset: AssetResult, channel: LightChannelId): number =>
  channelParts(asset, channel)
    .filter((p) => p.partId !== 'lights.emitter.tail.lid')
    .flatMap((p) => triangles(p))
    .filter(([a, b, c]) => (a[0] + b[0] + c[0]) / 3 > 0 && (a[2] + b[2] + c[2]) / 3 < -1)
    .reduce((sum, [a, b, c]) => sum + area(a, b, c), 0);

const lensAreaLeft = (asset: AssetResult): number =>
  triangles(part(asset, 'lights.taillamp.lens')).filter(([a, b, c]) => (a[0] + b[0] + c[0]) / 3 > 0).reduce((sum, [a, b, c]) => sum + area(a, b, c), 0);

const size = (box: Box): { w: number; h: number } => ({ w: box.x1 - box.x0, h: box.y1 - box.y0 });
const centerY = (box: Box): number => (box.y0 + box.y1) / 2;

describe('taillamp grammar — the cards', () => {
  const definition = car.schema.find((candidate) => candidate.key === 'lights.taillampShape');

  it('twelve part cards: the four older ones first and untouched, eight new ones with pt-BR text and an icon each', () => {
    assert.ok(definition && definition.type === 'part' && definition.group === 'lights');
    assert.deepEqual(definition.choices.map((choice) => choice.value), ALL_SHAPES);
    assert.equal(new Set(definition.choices.map((choice) => choice.icon)).size, ALL_SHAPES.length, 'one icon per card');
    for (const choice of definition.choices) {
      assert.ok(choice.label.length >= 5 && choice.description.length >= 10, `${choice.value}: a label and a description`);
      if ((NEW_SHAPES as readonly string[]).includes(choice.value)) assert.ok(choice.description.length >= 60 && /[ãõáéíóúâêôç,]/.test(choice.description), `${choice.value}: a didactic pt-BR description`);
    }
    assert.equal(definition.defaultValue, 'vertical-strip', 'the default is still the old strip: existing recipes keep their look');
  });

  it('part.select picks each new style on a hatch; part.listChoices lists them all with their icons', () => {
    const agent = createStudioAgent();
    const listed = agent.registry.dispatch<{ choices: { value: string; icon: string; available?: boolean }[] }>('part.listChoices', { key: 'lights.taillampShape' });
    assert.deepEqual(listed.data?.choices.map((choice) => choice.value), ALL_SHAPES);
    assert.ok(listed.data?.choices.every((choice) => choice.icon && choice.available !== false), 'all twelve are available on the default hatch');
    const seen = new Set<string>();
    for (const shape of NEW_SHAPES) {
      const picked = agent.registry.dispatch('part.select', { key: 'lights.taillampShape', value: shape });
      assert.ok(picked.ok, `${shape}: ${JSON.stringify(picked.diagnostics)}`);
      assert.equal(agent.getSnapshot().recipe.parameters['lights.taillampShape'], shape);
      seen.add(hashParts(agent.getSnapshot().asset?.parts ?? []));
    }
    assert.equal(seen.size, NEW_SHAPES.length, 'each card changes the car differently');
  });

  it('the commands refuse what the body cannot carry: unknown card, multi-cell and full-bar styles on a pickup', () => {
    const agent = createStudioAgent();
    const unknown = agent.registry.dispatch('part.select', { key: 'lights.taillampShape', value: 'comet' });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.diagnostics[0]?.code, 'PART_CHOICE_UNKNOWN');
    assert.ok(unknown.diagnostics[0]?.hint?.includes('full-bar'), 'the hint lists the real cards');
    // A raw recipe that asks for it is an error with a pt-BR reason (the validator, ADR-11).
    const raw = recipeWith({ ...bodyOf('pickup'), 'lights.taillampShape': 'tri-bar' });
    const validation = car.validateRecipe(raw);
    const diagnostic = validation.diagnostics.find((candidate) => candidate.code === 'PARAM_CHOICE_UNAVAILABLE');
    assert.ok(diagnostic && diagnostic.severity === 'error' && diagnostic.path === 'parameters.lights.taillampShape');
    assert.match(diagnostic.hint ?? '', /picape|caçamba/i);
    // The cards say so too, and the editing command couples the choice to the one that fits.
    agent.registry.dispatch('recipe.patch', { parameters: bodyOf('pickup') });
    const listed = agent.registry.dispatch<{ choices: { value: string; available?: boolean; unavailableHint?: string }[] }>('part.listChoices', { key: 'lights.taillampShape' });
    for (const choice of listed.data?.choices ?? []) {
      assert.equal(choice.available !== false, PICKUP_SHAPES.includes(choice.value), `${choice.value} on a pickup`);
      if (choice.available === false) assert.ok((choice.unavailableHint ?? '').length > 20, `${choice.value}: a hint`);
    }
    agent.registry.dispatch('part.select', { key: 'lights.taillampShape', value: 'full-bar' });
    assert.equal(agent.getSnapshot().recipe.parameters['lights.taillampShape'], 'pillar');
  });
});

describe('taillamp grammar — every style has its own outline and its own emitters', () => {
  it('each style draws a different lamp, with the number of cells its real counterpart has', () => {
    const lenses = new Set<string>();
    for (const shape of ALL_SHAPES) {
      const asset = make(shape);
      const cells = islands(part(asset, 'lights.taillamp.lens'));
      assert.equal(cells.length, CELLS[shape], `${shape}: ${cells.length} cells per side`);
      lenses.add(hashParts(asset.parts.filter((p) => p.partId === 'lights.taillamp.lens')));
    }
    assert.equal(lenses.size, ALL_SHAPES.length, 'no two styles share a lens');
  });

  it('every style lights the five functions of a rear lamp, on the right side and with a plausible area', () => {
    for (const shape of NEW_SHAPES) {
      const asset = make(shape);
      const lens = lensAreaLeft(asset);
      assert.ok(lens > 0.001 && lens < 0.06, `${shape}: lens ${(lens * 10000).toFixed(0)} cm²`);
      const ids = new Set(asset.metadata.lightChannels.map((channel) => channel.id));
      for (const channel of FUNCTIONS) assert.ok(ids.has(channel), `${shape}: no ${channel} channel`);
      let lit = 0;
      for (const channel of ['tail', 'brake', 'reverse'] as const) {
        const a = emitterArea(asset, channel);
        assert.ok(a > 0.0002 && a < lens, `${shape} ${channel}: ${(a * 10000).toFixed(1)} cm² of ${(lens * 10000).toFixed(0)} cm² of lens`);
        lit += a;
      }
      assert.ok(lit < lens * 0.95, `${shape}: the emitters fit inside the lens`);
      // Left lamp = +x = indicator-left; the right lamp's turn signal lives on the other channel.
      for (const [channel, sign] of [['indicator-left', 1], ['indicator-right', -1]] as const) {
        const rear = channelParts(asset, channel).flatMap((p) => vertices(p)).filter(([, , z]) => z < -1);
        assert.ok(rear.length > 0 && rear.every(([x]) => x * sign > 0), `${shape} ${channel} must sit on its own side at the rear`);
      }
    }
  });

  it('tricolor block: amber, red and white bands, the red one at least as wide as the other two together', () => {
    const asset = make('tricolor-block');
    const [cell] = islands(part(asset, 'lights.taillamp.lens'));
    assert.ok(cell);
    const { w, h } = size(cell);
    assert.ok(w / h > 1.5 && w / h < 2.6, `a wide block, not a strip or a square: ${(w / h).toFixed(2)}`);
    const widths = Object.fromEntries((['tail', 'indicator-left', 'reverse'] as const).map((channel) => [channel, size(emitterBox(asset, channel)).w]));
    assert.ok((widths['tail'] ?? 0) >= (widths['indicator-left'] ?? 0) + (widths['reverse'] ?? 0), `red ${widths['tail']} vs amber + white ${(widths['indicator-left'] ?? 0) + (widths['reverse'] ?? 0)}`);
    const amber = emitterBox(asset, 'indicator-left');
    const white = emitterBox(asset, 'reverse');
    assert.ok(amber.x0 > white.x1 || white.x0 > amber.x1, 'bands side by side, not on top of each other');
    assert.ok(amber.x1 > white.x1, 'the turn signal is on the outer side of the white reverse lamp');
  });

  it('pillar: a tall slim unit with stacked cells — tail and brake above, turn signal, then reverse', () => {
    const asset = make('pillar');
    const [cell] = islands(part(asset, 'lights.taillamp.lens'));
    assert.ok(cell);
    const { w, h } = size(cell);
    assert.ok(h / w >= 2.2 && h >= 0.2, `${(h * 1000).toFixed(0)} × ${(w * 1000).toFixed(0)} mm`);
    const [tail, brake, turn, back] = (['tail', 'brake', 'indicator-left', 'reverse'] as const).map((channel) => emitterBox(asset, channel));
    assert.ok(tail && brake && turn && back);
    assert.ok(centerY(tail) > centerY(turn) && centerY(turn) > centerY(back), 'order from the top: red, amber, white');
    assert.ok(size(tail).h > size(turn).h * 2, 'the red cell is the biggest');
    assert.ok(Math.abs(centerY(brake) - centerY(tail)) < 0.01, 'the brake core sits in the red cell');
  });

  it('L cell: a tall outer leg and a lower foot inboard of it, as two separate pieces', () => {
    const asset = make('l-cell');
    const [leg, foot] = islands(part(asset, 'lights.taillamp.lens'));
    assert.ok(leg && foot);
    assert.ok(size(leg).h > size(foot).h * 1.8 && size(foot).w > size(leg).w, 'the leg is tall and narrow, the foot wide and low');
    assert.ok(centerY(foot) < centerY(leg) - 0.02, 'the foot sits at the bottom of the leg');
    assert.ok(foot.x1 < leg.x0 && leg.x0 - foot.x1 < 0.04, 'the foot is inboard of the leg and close to it');
    const brake = emitterBox(asset, 'brake');
    assert.ok(brake.x0 >= leg.x0 - 1e-4 && brake.x1 <= leg.x1 + 1e-4, 'the brake lights the leg');
    const back = emitterBox(asset, 'reverse');
    assert.ok(back.x1 <= foot.x1 + 1e-4 && back.x0 >= foot.x0 - 1e-4, 'the reverse lamp is in the foot');
  });

  it('round pairs: circular cells, the brake in the outer ones and turn signal + reverse in the innermost', () => {
    for (const [shape, count] of [['dual-round', 2], ['triple-round', 3]] as const) {
      const asset = make(shape);
      const cells = islands(part(asset, 'lights.taillamp.lens'));
      assert.equal(cells.length, count);
      for (const cell of cells) assert.ok(Math.abs(size(cell).w / size(cell).h - 1) < 0.1, `${shape}: a round cell is as wide as it is tall`);
      assert.ok(cells.every((cell) => Math.abs(size(cell).w - size(cells[0] ?? cell).w) < 0.002), `${shape}: equal lamps`);
      const inner = cells[cells.length - 1] as Box;
      for (const channel of ['indicator-left', 'reverse'] as const) {
        const box = emitterBox(asset, channel);
        assert.ok(box.x0 >= inner.x0 - 1e-4 && box.x1 <= inner.x1 + 1e-4, `${shape}: ${channel} belongs to the innermost lamp`);
      }
      const brakeOuter = emitterBox(asset, 'brake', cells[0]);
      assert.ok(Number.isFinite(brakeOuter.x0), `${shape}: the outer lamp brakes`);
      assert.ok(!Number.isFinite(emitterBox(asset, 'brake', inner).x0), `${shape}: the innermost lamp does not`);
      assert.ok(centerY(emitterBox(asset, 'indicator-left')) > centerY(emitterBox(asset, 'reverse')), `${shape}: turn above reverse`);
    }
  });

  it('three bars: equal vertical bars, turn signal at the foot of the outer one and reverse at the foot of the inner one', () => {
    const asset = make('tri-bar');
    const bars = islands(part(asset, 'lights.taillamp.lens'));
    assert.equal(bars.length, 3);
    for (const bar of bars) assert.ok(size(bar).h > size(bar).w * 2.2, 'a bar is a tall rectangle');
    assert.ok(bars.every((bar) => Math.abs(size(bar).w - size(bars[0] ?? bar).w) < 0.002 && Math.abs(size(bar).h - size(bars[0] ?? bar).h) < 0.002));
    const [outer, , inner] = bars as [Box, Box, Box];
    const turn = emitterBox(asset, 'indicator-left');
    const back = emitterBox(asset, 'reverse');
    assert.ok(turn.x0 >= outer.x0 && turn.x1 <= outer.x1 && centerY(turn) < centerY(outer), 'the amber cell is at the foot of the outer bar');
    assert.ok(back.x0 >= inner.x0 && back.x1 <= inner.x1 && centerY(back) < centerY(inner), 'the white cell is at the foot of the inner bar');
    const brake = emitterBox(asset, 'brake');
    assert.ok(brake.x0 >= inner.x0 - 1e-4 && brake.x1 <= outer.x1 + 1e-4 && centerY(brake) > centerY(outer), 'the brake lights the upper part of the three bars');
  });

  it('slim strip: a thin LED strip, at most 45 mm tall and at least 3.5 times as long as it is tall', () => {
    const asset = make('slim-strip');
    const [cell] = islands(part(asset, 'lights.taillamp.lens'));
    assert.ok(cell);
    const { w, h } = size(cell);
    assert.ok(h <= 0.046 && h >= 0.025 && w / h >= 3.5, `${(w * 1000).toFixed(0)} × ${(h * 1000).toFixed(0)} mm`);
  });
});

describe('taillamp grammar — fitted to the rear (ADR-12)', () => {
  /** What a rear lamp must satisfy on any body: inside the useful width and height, never proud of the tail, clear of the portal. */
  function assertFitted(asset: AssetResult, label: string): void {
    const layout = computeCarLayout(asset.recipe.parameters);
    const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
    const portal = rearPortalHalfWidth(layout);
    const top = layout.bed ? layout.bed.yRail : lowerTopAt(layout, layout.zTail);
    const bottom = bumperTopY(layout, -1);
    for (const id of ['lights.taillamp.lens', 'lights.taillamp.bezel', 'lights.taillamp.reflector']) {
      for (const [x, y, z] of vertices(part(asset, id))) {
        if (z > -1) continue; // the front fog lamps share no part with these, but be explicit about the rear
        const ax = Math.abs(x);
        assert.ok(ax <= tailHalf + 0.006, `${label} ${id}: ${((ax - tailHalf) * 1000).toFixed(1)} mm past the side of the tail at x ${x.toFixed(3)}`);
        if (!layout.bed) assert.ok(ax >= portal - 0.001, `${label} ${id}: reaches into the lid portal (x ${ax.toFixed(3)} < ${portal.toFixed(3)})`);
        assert.ok(y >= bottom - 0.001, `${label} ${id}: ${((bottom - y) * 1000).toFixed(1)} mm into the bumper at y ${y.toFixed(3)}`);
        assert.ok(y <= top + 0.001, `${label} ${id}: ${((y - top) * 1000).toFixed(1)} mm above the lower-body top`);
        assert.ok(z >= layout.zTail - 0.0005, `${label} ${id}: ${((layout.zTail - z) * 1000).toFixed(1)} mm proud of the tail`);
      }
    }
    // The lens sits on the skin: under it by a couple of millimeters, never sunk deeper than a few more.
    for (const [, , z] of vertices(part(asset, 'lights.taillamp.lens'))) {
      assert.ok(z - layout.zTail <= 0.012, `${label}: the lens is ${((z - layout.zTail) * 1000).toFixed(1)} mm behind the tail plane`);
    }
    // The plate stays in the middle: no lamp cell reaches its box in the rear view.
    const plateY = rearPlateY(layout);
    for (const [x, y] of vertices(part(asset, 'lights.taillamp.lens'))) {
      assert.ok(!(Math.abs(x) < 0.2 + 0.01 && Math.abs(y - plateY) < PLATE_HEIGHT / 2 + 0.005), `${label}: a lamp over the rear plate at x ${x.toFixed(3)} y ${y.toFixed(3)}`);
    }
  }

  it('every style on every body, at every LOD: inside the useful rear, clean geometry, inside the triangle budget', () => {
    for (const style of BODY_STYLES) {
      for (const shape of shapesFor(style)) {
        let previous = Infinity;
        for (const lod of LODS) {
          const asset = make(shape, style, {}, lod);
          const label = `${style} ${shape} lod${lod}`;
          assert.deepEqual(errorsOf(asset), [], label);
          assert.ok(!asset.diagnostics.some((d) => d.code.startsWith('GEOM_')), `${label}: ${asset.diagnostics.map((d) => d.code).join(',')}`);
          assert.ok(!asset.diagnostics.some((d) => d.code === 'BUDGET_TRIANGLES_EXCEEDED'), label);
          assert.ok(asset.metrics.triangleCount <= BUDGET[lod], `${label}: ${asset.metrics.triangleCount} > ${BUDGET[lod]}`);
          assert.ok(asset.metrics.triangleCount < previous, `${label}: each LOD is lighter than the one before`);
          previous = asset.metrics.triangleCount;
          assert.ok(part(asset, 'lights.taillamp.lens')?.mesh.positions.every(Number.isFinite), `${label}: finite vertices`);
          assertFitted(asset, label);
        }
      }
    }
  });

  it('either fender-offset extreme (−25 mm tuck, +55 mm flare) moves the lamps with the tail: still inside it, still on the skin', () => {
    const gap = (asset: AssetResult): number => {
      const layout = computeCarLayout(asset.recipe.parameters);
      const widest = Math.max(...vertices(part(asset, 'lights.taillamp.bezel')).filter(([, , z]) => z < -1).map(([x]) => Math.abs(x)));
      return halfWidthAt(layout, layout.zTail, layout.archFlare) - widest;
    };
    for (const style of BODY_STYLES) {
      for (const shape of shapesFor(style)) {
        if (!(NEW_SHAPES as readonly string[]).includes(shape)) continue;
        const reference = gap(make(shape, style));
        for (const flare of FLARE_EXTREMES) {
          const asset = make(shape, style, flare);
          const label = `${style} ${shape} ${JSON.stringify(flare)}`;
          assert.deepEqual(errorsOf(asset), [], label);
          assertFitted(asset, label);
          // The lamp rides the widened (or tucked) tail: its distance to the tail corner is the one it has without the offset.
          assert.ok(Math.abs(gap(asset) - reference) < 0.015, `${label}: ${(gap(asset) * 1000).toFixed(1)} mm from the tail corner, ${(reference * 1000).toFixed(1)} mm without the offset`);
        }
      }
    }
  });

  it('opens the body: no skin is left across any cell of the lens, with the lamp seen from behind', () => {
    for (const shape of NEW_SHAPES) {
      const asset = make(shape);
      for (const cell of islands(part(asset, 'lights.taillamp.lens'))) {
        const width = cell.x1 - cell.x0;
        const cx = (cell.x0 + cell.x1) / 2;
        const cy = (cell.y0 + cell.y1) / 2;
        for (const [x, y] of [[cx, cy], [cx - width * 0.25, cy], [cx + width * 0.25, cy]] as const) {
          for (const id of ['body.rear-face', 'body.lower']) assert.ok(!covers(asset, id, x, y), `${shape}: ${id} still covers a lens at x ${x.toFixed(3)} y ${y.toFixed(3)}`);
        }
      }
    }
    // The check is meaningful: the skin is there a few centimeters away from the lamp.
    const asset = make('slim-strip');
    const [cell] = islands(part(asset, 'lights.taillamp.lens'));
    assert.ok(cell);
    assert.ok(covers(asset, 'body.rear-face', (cell.x0 + cell.x1) / 2, cell.y1 + 0.05) || covers(asset, 'body.lower', (cell.x0 + cell.x1) / 2, cell.y1 + 0.05), 'skin above the strip');
  });

  it('a lens on a curved skin follows it millimeter by millimeter, in plan and in profile, and its housing reaches behind', () => {
    // Doubly curved synthetic tail: bows forward with x² in plan, rolls with height in profile (frame: u = −x, v = up, w = −z).
    const surface = (u: number, v: number): number => -0.6 * u * u - 0.2 * v;
    for (const shape of NEW_SHAPES.filter((candidate) => candidate !== 'full-bar')) {
      for (const lod of [1, 2] as const) {
        const context = createBuildContext(recipeWith({ 'lights.taillampShape': shape }, { lod }));
        const sockets: LampSocket[] = (['left', 'right'] as const).map((side) => ({
          id: `lamp.tail.${side}`, role: 'taillamp', side,
          position: [side === 'left' ? 0.6 : -0.6, 0.6, -1.8], normal: [side === 'left' ? 0.07 : -0.07, 0.01, -0.997], up: [0, 1, 0],
          maxWidth: 0.22, maxHeight: shape === 'pillar' ? 0.3 : 0.19, flush: true, surface,
        }));
        const out = buildLights(context, sockets);
        const lens = out.parts.find((p) => p.partId === 'lights.taillamp.lens');
        assert.ok(lens, shape);
        // Left socket only: its frame.
        const left = createSurfaceFrame(sockets[0]?.position ?? [0, 0, 0], sockets[0]?.normal ?? [0, 0, 1], [0, 1, 0]);
        let checked = 0;
        const offsets: number[] = [];
        const loose: number[] = [];
        for (const [x, y, z] of vertices(lens)) {
          if (x < 0) continue;
          const d: Vec = [x - left.origin[0], y - left.origin[1], z - left.origin[2]];
          const dot = (axis: readonly number[]): number => d[0] * (axis[0] ?? 0) + d[1] * (axis[1] ?? 0) + d[2] * (axis[2] ?? 0);
          const [u, v, w] = [dot(left.right), dot(left.up), dot(left.normal)];
          offsets.push(w);
          const off = Math.abs(w - (surface(u, v) - 0.002));
          assert.ok(off < 0.008, `${shape} lod${lod}: a lens vertex is ${(off * 1000).toFixed(2)} mm off the skin`);
          if (off > 1e-6) loose.push(off);
          checked += 1;
        }
        assert.ok(checked > 8, shape);
        // The edge of every cell is exactly 2 mm under the skin; only each cell's center vertex is blended with its ring.
        assert.ok(loose.length <= (CELLS[shape] ?? 1), `${shape} lod${lod}: ${loose.length} lens vertices off the skin for ${CELLS[shape]} cells`);
        assert.ok(Math.max(...offsets) - Math.min(...offsets) > 0.004, `${shape} lod${lod}: the lens bends with the skin (a flat plate would not)`);
        const housing = vertices(out.parts.find((p) => p.partId === 'lights.taillamp.bezel')).filter(([x]) => x > 0).map(([, , z]) => z);
        const lensZ = vertices(lens).filter(([x]) => x > 0).map(([, , z]) => z);
        assert.ok(Math.max(...housing) > Math.max(...lensZ) + 0.025, `${shape}: the housing must reach behind the lens`);
      }
    }
  });

  it('openings declare every cell of the lamp (the family cuts one hole per cell), each inside the socket box', () => {
    for (const shape of NEW_SHAPES.filter((candidate) => candidate !== 'full-bar')) {
      const context = createBuildContext(recipeWith({ 'lights.taillampShape': shape }));
      const socket: LampSocket = {
        id: 'lamp.tail.left', role: 'taillamp', side: 'left', position: [0.6, 0.6, -1.8], normal: [0, 0, -1], up: [0, 1, 0],
        maxWidth: 0.22, maxHeight: shape === 'pillar' ? 0.3 : 0.19, flush: true,
      };
      const [opening] = lampOpenings(context, socket);
      assert.ok(opening, shape);
      assert.equal(opening.outlines.length, CELLS[shape], `${shape}: one hole per cell`);
      for (const outline of opening.outlines) {
        for (const [u, v] of outline) {
          assert.ok(Math.abs(u) <= socket.maxWidth / 2 + 0.01 && Math.abs(v) <= socket.maxHeight / 2 + 0.01, `${shape}: the hole leaves the socket box at (${u.toFixed(3)}, ${v.toFixed(3)})`);
        }
      }
    }
  });
});

describe('taillamp grammar — the full-width bar crosses the lid and rides it', () => {
  const lidOf = (style: string): 'hatch' | 'trunk' => (style === 'sedan' ? 'trunk' : 'hatch');

  it('exists only with the style chosen, on bodies with a lid, as one more lamp socket on the symmetry plane', () => {
    for (const style of BODY_STYLES.filter((candidate) => candidate !== 'pickup')) {
      const withBar = make('full-bar', style);
      const socket = withBar.metadata.sockets.find((candidate) => candidate.id === 'lamp.bar.rear');
      assert.ok(socket && socket.kind === 'lamp' && socket.occupied && socket.consumer === 'lights', `${style}: bar socket`);
      assert.ok(Math.abs(socket.position[0]) < 1e-9 && socket.normal[2] < -0.99, 'on the symmetry plane, facing back');
      for (const id of ['lights.tail-bar.bezel', 'lights.tail-bar.lens', 'lights.emitter.tail.lid']) assert.ok(part(withBar, id)?.mesh.indices.length, `${style}: ${id}`);
    }
    for (const shape of ALL_SHAPES.filter((candidate) => candidate !== 'full-bar')) {
      const asset = make(shape);
      assert.ok(!asset.metadata.sockets.some((candidate) => candidate.id === 'lamp.bar.rear'), `${shape}: no bar socket`);
      assert.equal(part(asset, 'lights.tail-bar.lens'), undefined, shape);
    }
    assert.equal(tailLampProfile('full-bar').connected, true);
    assert.equal(tailLampProfile('pillar').tall, true);
    assert.equal(tailLampProfile('round').connected, false);
  });

  it('rides the lid pivot: the strip opens with the tailgate or the trunk, and its emitter still belongs to the tail channel', () => {
    for (const style of ['hatch', 'wagon', 'suv', 'sedan'] as const) {
      const asset = make('full-bar', style);
      const pivot = asset.metadata.pivots.find((candidate) => candidate.id === lidOf(style));
      assert.ok(pivot, `${style}: the lid pivot`);
      for (const id of ['lights.tail-bar.bezel', 'lights.tail-bar.lens', 'lights.emitter.tail.lid']) assert.ok(pivot.partIds.includes(id), `${style}: ${id} must move with ${pivot.id}`);
      for (const id of ['lights.tail-bar.bezel', 'lights.tail-bar.lens']) {
        const node = part(asset, id);
        assert.ok(node && node.transform.position.every((value, k) => Math.abs(value - (pivot.origin[k] ?? 0)) < 1e-6), `${style}: ${id} node origin = the lid hinge`);
      }
      const tail = asset.metadata.lightChannels.find((channel) => channel.id === 'tail');
      assert.ok(tail?.partIds.includes('lights.emitter.tail.lid') && tail.partIds.includes('lights.emitter.tail'), `${style}: both emitters in the tail channel`);
      // The corner lamps stay on the fixed body.
      for (const id of ['lights.taillamp.lens', 'lights.taillamp.bezel', 'lights.emitter.tail']) assert.ok(!pivot.partIds.includes(id), `${style}: ${id} is fixed`);
    }
  });

  // Where the plate pushes the line above its usual place: a higher ground clearance, a lower roof, a ramped diffuser.
  const VARIANTS: readonly ParameterRecord[] = [{}, { 'car.groundClearanceMeters': 0.22 }, { 'car.heightMeters': 1.32 }, { 'car.rampAngleDegrees': 12, 'car.groundClearanceMeters': 0.2 }];

  it('is a thin 8–18 mm strip across the lid, on the line of the corner units, clear of the plate and the lid edge', () => {
    for (const [style, extra] of (['hatch', 'wagon', 'suv', 'sedan'] as const).flatMap((candidate) => VARIANTS.map((variant) => [candidate, variant] as const))) {
      const asset = make('full-bar', style, extra);
      const layout = computeCarLayout(asset.recipe.parameters);
      const bar = boxOf(vertices(part(asset, 'lights.tail-bar.lens')));
      const label = `${style} ${JSON.stringify(extra)}`;
      assert.ok(bar.y1 - bar.y0 >= 0.008 && bar.y1 - bar.y0 <= 0.018 + 5e-4, `${label}: ${((bar.y1 - bar.y0) * 1000).toFixed(1)} mm`);
      const lid = rearPortalHalfWidth(layout) - SHUT_LINE_GAP_METERS;
      assert.ok(bar.x1 <= lid - 0.01 && bar.x0 >= -lid + 0.01, `${label}: the strip stays 1 cm inside the lid edge (±${lid.toFixed(3)}), it spans ${bar.x0.toFixed(3)}…${bar.x1.toFixed(3)}`);
      assert.ok(bar.x1 - bar.x0 > lid * 2 * 0.9, `${label}: ponta a ponta — it covers 90 % of the lid`);
      assert.ok(bar.y0 >= rearPlateY(layout) + PLATE_HEIGHT / 2 + 0.02, `${label}: ${((bar.y0 - rearPlateY(layout) - PLATE_HEIGHT / 2) * 1000).toFixed(0)} mm over the plate`);
      assert.ok(bar.y1 <= lowerTopAt(layout, layout.zTail), `${label}: under the top of the tail`);
      const [corner] = islands(part(asset, 'lights.taillamp.lens'));
      assert.ok(corner && Math.abs(centerY(corner) - (bar.y0 + bar.y1) / 2) < 0.002, `${label}: the corner unit and the strip share one line`);
      // Wedge: thin where it meets the strip, tall at the corner.
      const thirds = (box: Box, k: 0 | 2): number => {
        const lens = vertices(part(asset, 'lights.taillamp.lens')).filter(([x]) => x > 0);
        const from = box.x0 + ((box.x1 - box.x0) * k) / 3;
        const to = box.x0 + ((box.x1 - box.x0) * (k + 1)) / 3;
        const ys = lens.filter(([x]) => x >= from && x <= to).map(([, y]) => y);
        return Math.max(...ys) - Math.min(...ys);
      };
      assert.ok(thirds(corner, 2) > thirds(corner, 0) * 1.6, `${label}: the corner unit is a wedge, tall at the outer end (${(thirds(corner, 2) * 1000).toFixed(0)} mm) and thin where it meets the strip (${(thirds(corner, 0) * 1000).toFixed(0)} mm)`);
      const zs = vertices(part(asset, 'lights.tail-bar.lens')).map(([, , z]) => z - layout.zTail);
      assert.ok(Math.min(...zs) >= -0.0005 && Math.max(...zs) <= 0.004, `${label}: the strip lies on the panel, ${(Math.min(...zs) * 1000).toFixed(1)}…${(Math.max(...zs) * 1000).toFixed(1)} mm behind the tail plane`);
    }
  });

  it('opens the lid skin and its inner shell along the strip, and leaves the lid closed without it', () => {
    const plain = make('slim-strip');
    const asset = make('full-bar');
    const bar = boxOf(vertices(part(asset, 'lights.tail-bar.lens')));
    const line = (bar.y0 + bar.y1) / 2;
    const samples = [-0.8, -0.4, 0, 0.4, 0.8].map((k) => ((bar.x0 + bar.x1) / 2) + ((bar.x1 - bar.x0) / 2) * k);
    const lidParts = asset.parts.map((candidate) => candidate.partId).filter((id) => id.startsWith('hatch.') && (id.includes('skin') || id.endsWith('inner')));
    assert.ok(lidParts.length >= 2, 'the lid skins and their inner shell');
    for (const id of lidParts) for (const x of samples) assert.ok(!covers(asset, id, x, line), `${id} still covers the strip at x ${x.toFixed(3)}`);
    assert.ok(lidParts.some((id) => samples.every((x) => covers(plain, id, x, line))), 'without the bar the lid is closed there (the check is meaningful)');
    assert.ok(boxOf(vertices(part(asset, 'lights.tail-bar.bezel'))).x1 > bar.x1 - 0.01, 'the housing spans the strip');
  });

  it('says so when the panel above the plate is too short: a warning, the corner units kept, no strip, no error', () => {
    const tight = make('full-bar', 'hatch', { 'car.groundClearanceMeters': 0.27, 'car.heightMeters': 1.32 });
    assert.deepEqual(errorsOf(tight), []);
    const warning = tight.diagnostics.find((d) => d.code === 'CAR_TAIL_BAR_NO_ROOM');
    assert.ok(warning && warning.severity === 'warning' && warning.path === 'parameters.lights.taillampShape' && (warning.hint ?? '').length > 20);
    assert.ok(!tight.metadata.sockets.some((socket) => socket.id === 'lamp.bar.rear'));
    assert.equal(part(tight, 'lights.tail-bar.lens'), undefined);
    assert.equal(islands(part(tight, 'lights.taillamp.lens')).length, 1, 'the corner units are still drawn');
    assert.ok(!make('full-bar').diagnostics.some((d) => d.code === 'CAR_TAIL_BAR_NO_ROOM'), 'no warning when it fits');
  });
});

describe('taillamp grammar — coherent draw (ADR-10) and presets', () => {
  const weights = (style: string, era: string): Readonly<Record<string, number>> => archetypeWeights.taillamp({ 'car.bodyStyle': style, 'car.era': era });

  it('weights follow the era and the body: 80s block, modern strips and bars, tall units on wagons, SUVs and pickups', () => {
    assert.ok((weights('hatch', 'eighties')['tricolor-block'] ?? 0) > (weights('hatch', 'modern')['tricolor-block'] ?? 0));
    for (const era of ['eighties', 'nineties']) assert.equal(weights('hatch', era)['full-bar'], 0, `${era}: no full-width bars before the 2000s`);
    assert.ok((weights('hatch', 'modern')['full-bar'] ?? 0) > (weights('hatch', 'two-thousands')['full-bar'] ?? 0));
    assert.equal(weights('hatch', 'eighties')['l-cell'], 0);
    assert.ok((weights('hatch', 'modern')['slim-strip'] ?? 0) > (weights('hatch', 'eighties')['slim-strip'] ?? 0));
    for (const era of ['nineties', 'modern']) {
      assert.ok((weights('wagon', era)['pillar'] ?? 0) > (weights('hatch', era)['pillar'] ?? 0) * 3, `${era}: wagons`);
      assert.ok((weights('suv', era)['pillar'] ?? 0) > (weights('hatch', era)['pillar'] ?? 0) * 3, `${era}: SUVs`);
      assert.ok((weights('pickup', era)['pillar'] ?? 0) > (weights('sedan', era)['pillar'] ?? 0) * 10, `${era}: pickups`);
    }
    for (const era of ['eighties', 'nineties', 'two-thousands', 'modern']) {
      for (const shape of ['tricolor-block', 'l-cell', 'dual-round', 'triple-round', 'tri-bar', 'full-bar']) assert.equal(weights('pickup', era)[shape], 0, `${era} pickup ${shape}`);
    }
    assert.ok((weights('sedan', 'eighties')['tri-bar'] ?? 0) > (weights('sedan', 'modern')['tri-bar'] ?? 0), 'the bars are a classic coupe look');
  });

  it('the draw only picks styles the body can wear, and favors the style of the era', () => {
    const tally = (style: string, era: string): Record<string, number> => {
      const counts: Record<string, number> = {};
      for (let k = 0; k < 120; k += 1) {
        const base = recipeWith({ ...bodyOf(style), 'car.era': era });
        const outcome = car.randomize(base, { seed: `tail-${style}-${era}-${k}`, owner: 'lights' });
        if (!outcome.ok) continue;
        const shape = String(outcome.parameters['lights.taillampShape']);
        if (style === 'pickup') assert.ok(PICKUP_SHAPES.includes(shape), `a pickup drew ${shape}`);
        const check = car.validateRecipe({ ...base, parameters: outcome.parameters });
        assert.ok(!check.diagnostics.some((d) => d.code === 'PARAM_CHOICE_UNAVAILABLE'), `${style}/${era}/${shape}`);
        counts[shape] = (counts[shape] ?? 0) + 1;
      }
      return counts;
    };
    const eighties = tally('hatch', 'eighties');
    const modern = tally('hatch', 'modern');
    assert.ok((eighties['tricolor-block'] ?? 0) > (modern['tricolor-block'] ?? 0));
    assert.equal(eighties['full-bar'] ?? 0, 0);
    assert.ok((modern['full-bar'] ?? 0) + (modern['slim-strip'] ?? 0) + (modern['l-cell'] ?? 0) > (eighties['full-bar'] ?? 0) + (eighties['slim-strip'] ?? 0) + (eighties['l-cell'] ?? 0) + 20);
    const pickups = tally('pickup', 'modern');
    assert.ok((pickups['pillar'] ?? 0) > 40, `a pickup mostly draws the tall unit: ${JSON.stringify(pickups)}`);
  });

  it('presets wear the lamp of the real car they quote, and docs/research/lanternas.md says which and why', () => {
    const doc = readFileSync('docs/research/lanternas.md', 'utf8');
    const rows = doc.split('\n').filter((line) => line.startsWith('| `car.'));
    assert.equal(rows.length, PRESETS.length, 'one row per preset');
    for (const preset of PRESETS) {
      const row = rows.find((line) => line.includes(`\`${preset.id}\``));
      assert.ok(row, `${preset.id} has a row in the reference table`);
      const shape = String(preset.parameters['lights.taillampShape'] ?? 'vertical-strip');
      assert.ok(row.includes(`\`${shape}\``), `${preset.id}: the table says another style than the preset's \`${shape}\``);
    }
    // The deliberate changes: popular → pillar, golf → L, GR Yaris → full bar, RX-7 → round pair, ID.3 → slim strip, SUV → full bar, wagon and pickups → pillar.
    const shapeOf = (id: string): unknown => PRESETS.find((preset) => preset.id === id)?.parameters['lights.taillampShape'];
    assert.deepEqual(
      ['car.popular-classico', 'car.compacto-moderno', 'car.hot-hatch', 'car.tuner-rx7', 'car.eletrico-urbano', 'car.perua', 'car.suv-urbano', 'car.picape-cabine-dupla', 'car.picape-trabalho'].map(shapeOf),
      ['pillar', 'l-cell', 'full-bar', 'dual-round', 'slim-strip', 'pillar', 'full-bar', 'pillar', 'pillar'],
    );
  });
});
