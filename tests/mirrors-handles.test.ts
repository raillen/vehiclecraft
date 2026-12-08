// Mirrors and door handles (ADR-19), defined like DrivAerNet++ groups C and F. Each parameter is a pose of an existing
// part: the mirror head swings about a vertical hinge in its base and shifts; the handle slides along the door skin
// and projects more or less. The tests pin how much and which way each one moves, what must NOT move, and that the
// parts stay on the door (seated on the skin, inside the panel) at every extreme, at every LOD.
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { buildDoorHandle, buildMirror, handleUpLimit } from '../src/generators/ground/car/details';
import { greenhouseSideX, shoulderStartAt, skinTopAt } from '../src/generators/ground/car/sections';
import { createSurfaceFrame } from '../src/generators/shared/panel';
import { createHeightField } from '../src/generators/shared/surface-probe';
import type { AssetPart, AssetResult, MeshData, ParameterRecord } from '../src/model/assets/contract';
import { computeCarLayout, SHUT_LINE_GAP_METERS, type CarLayout, type DoorSpan } from '../src/model/families/ground/car';
import { car, FLARE_EXTREMES, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const STYLES = ['hatch', 'sedan', 'wagon', 'suv', 'pickup'] as const;
const DOORS = { hatch: '5', sedan: '4', wagon: '5', suv: '5', pickup: '2' } as const;
const LODS = [0, 1, 2] as const;
const BUDGET = CAR_TRIANGLE_BUDGET;
const FIXTURE_KEYS = [
  'car.mirrorYawDegrees', 'car.mirrorShiftForwardMm', 'car.mirrorShiftUpMm',
  'car.handleThicknessMm', 'car.handleShiftForwardMm', 'car.handleShiftUpMm',
] as const;

type Vertex = readonly [number, number, number];
const limits = (key: string): { min: number; max: number; defaultValue: number } => {
  const definition = car.schema.find((candidate) => candidate.key === key);
  assert.ok(definition && (definition.type === 'int' || definition.type === 'float'), key);
  return { min: definition.min, max: definition.max, defaultValue: Number(definition.defaultValue) };
};
const build = (parameters: ParameterRecord, lod: 0 | 1 | 2 = 0): AssetResult => generateValid(recipeWith(parameters, { lod }));
const bodyOf = (bodyStyle: (typeof STYLES)[number], extra: ParameterRecord = {}): ParameterRecord => ({ 'car.bodyStyle': bodyStyle, 'car.doorCount': DOORS[bodyStyle], ...extra });
const partOf = (asset: AssetResult, partId: string): AssetPart => {
  const part = asset.parts.find((candidate) => candidate.partId === partId);
  assert.ok(part, `missing part ${partId}`);
  return part;
};
const vertices = (part: AssetPart): Vertex[] => {
  const [px, py, pz] = part.transform.position;
  const out: Vertex[] = [];
  for (let i = 0; i < part.mesh.positions.length; i += 3) out.push([(part.mesh.positions[i] ?? 0) + px, (part.mesh.positions[i + 1] ?? 0) + py, (part.mesh.positions[i + 2] ?? 0) + pz]);
  return out;
};
const meshVertices = (mesh: MeshData): Vertex[] => {
  const out: Vertex[] = [];
  for (let i = 0; i < mesh.positions.length; i += 3) out.push([mesh.positions[i] ?? 0, mesh.positions[i + 1] ?? 0, mesh.positions[i + 2] ?? 0]);
  return out;
};
const centroid = (points: readonly Vertex[]): Vertex => {
  const sum = points.reduce<[number, number, number]>((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
};
const triangles = (asset: AssetResult): number => asset.parts.reduce((total, part) => total + part.mesh.indices.length / 3, 0);
/** partIds whose geometry differs between two assets (or exists in only one). */
function changedParts(a: AssetResult, b: AssetResult): string[] {
  const hashes = (asset: AssetResult): Map<string, string> => new Map(asset.parts.map((part) => [part.partId, hashParts([part])]));
  const [ha, hb] = [hashes(a), hashes(b)];
  return [...new Set([...ha.keys(), ...hb.keys()])].filter((id) => ha.get(id) !== hb.get(id)).sort();
}
/** Number of leading floats two position arrays share. */
function commonPrefix(a: Float32Array, b: Float32Array): number {
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k += 1;
  return k;
}
const frontDoor = (layout: CarLayout, side: 1 | -1): DoorSpan => {
  const door = layout.doors.find((candidate) => candidate.side === side && candidate.row === 'front');
  assert.ok(door);
  return door;
};
const layoutOf = (asset: AssetResult): CarLayout => computeCarLayout(asset.recipe.parameters);
const tumblehomeOf = (asset: AssetResult): number => Number(asset.recipe.parameters['car.tumblehomeRatio']);
const sideOf = (doorId: string): 1 | -1 => (doorId.endsWith('left') ? 1 : -1);

/** Lowest and highest distance (m) along the door normal from the door's real skin mesh to the vertices of `part`. */
function gapToSkin(asset: AssetResult, doorId: string, part: AssetPart): { min: number; max: number; center: number } {
  const side = sideOf(doorId);
  const skin = partOf(asset, `${doorId}.skin`);
  const points = vertices(part);
  const frame = createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]);
  const zs = points.map((p) => p[2]);
  const ys = points.map((p) => p[1]);
  const us = zs.map((z) => -side * z);
  const field = createHeightField([{ mesh: skin.mesh, position: skin.transform.position }], frame, {
    uMin: Math.min(...us) - 0.1, uMax: Math.max(...us) + 0.1, vMin: Math.min(...ys) - 0.05, vMax: Math.max(...ys) + 0.05, wMin: 0.3, wMax: 1.3,
  });
  const gaps: number[] = [];
  for (const [x, y, z] of points) {
    const w = field(-side * z, y);
    if (w !== null) gaps.push(side * x - w);
  }
  assert.ok(gaps.length > points.length * 0.9, `${part.partId}: ${gaps.length}/${points.length} vertices over the door skin`);
  // The middle of the plate: its vertex nearest the centroid on the door (the hub the face fans from, on the front face).
  const [, cy, cz] = centroid(points);
  const hub = points.reduce((best, p) => (Math.hypot(p[1] - cy, p[2] - cz) < Math.hypot(best[1] - cy, best[2] - cz) ? p : best));
  const wh = field(-side * hub[2], hub[1]);
  assert.ok(wh !== null, `${part.partId}: the middle is over the skin`);
  return { min: Math.min(...gaps), max: Math.max(...gaps), center: side * hub[0] - wh };
}

/**
 * Distances (m) from the door's real skin to the recess's back ring (its vertices, then three points along each edge
 * between them) and to its front ring. The mesh is `ring` cap vertices, then four per wall (back, back, front, front),
 * then the hub of the face fan.
 */
function recessRingGaps(asset: AssetResult, doorId: string): { back: number[]; edges: number[]; front: number[]; face: number[] } {
  const side = sideOf(doorId);
  const recess = partOf(asset, `${doorId}.handle-recess`);
  const points = vertices(recess);
  const ring = (points.length - 1) / 5;
  assert.ok(Number.isInteger(ring), `${doorId}: ${points.length} recess vertices are not 5 per outline vertex plus the hub`);
  const skin = partOf(asset, `${doorId}.skin`);
  const frame = createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]);
  const us = points.map((p) => -side * p[2]);
  const ys = points.map((p) => p[1]);
  const field = createHeightField([{ mesh: skin.mesh, position: skin.transform.position }], frame, {
    uMin: Math.min(...us) - 0.1, uMax: Math.max(...us) + 0.1, vMin: Math.min(...ys) - 0.05, vMax: Math.max(...ys) + 0.05, wMin: 0.3, wMax: 1.3,
  });
  const gapAt = (p: Vertex): number => {
    const w = field(-side * p[2], p[1]);
    assert.ok(w !== null, `${doorId}: a point of the recess is off the skin`);
    return side * p[0] - w;
  };
  const backRing = Array.from({ length: ring }, (_, k) => points[ring + 4 * k] as Vertex);
  const edges = backRing.flatMap((a, k) => {
    const b = backRing[(k + 1) % ring] as Vertex;
    return [1, 2, 3].map((i): number => gapAt([a[0] + ((b[0] - a[0]) * i) / 4, a[1] + ((b[1] - a[1]) * i) / 4, a[2] + ((b[2] - a[2]) * i) / 4]));
  });
  // The face itself: its height over the skin on a grid across the plate (the crease ridge runs through the middle of it).
  const face = createHeightField([{ mesh: recess.mesh, position: recess.transform.position }], frame, {
    uMin: Math.min(...us) - 0.01, uMax: Math.max(...us) + 0.01, vMin: Math.min(...ys) - 0.01, vMax: Math.max(...ys) + 0.01, wMin: 0.3, wMax: 1.3,
  });
  const [zLow, zHigh, yLow, yHigh] = [Math.min(...points.map((p) => p[2])), Math.max(...points.map((p) => p[2])), Math.min(...ys), Math.max(...ys)];
  const across: number[] = [];
  for (let i = 1; i < 12; i += 1) {
    for (let j = 1; j < 6; j += 1) {
      const [z, y] = [zLow + ((zHigh - zLow) * i) / 12, yLow + ((yHigh - yLow) * j) / 6];
      const [onFace, onSkin] = [face(-side * z, y), field(-side * z, y)];
      if (onFace !== null && onSkin !== null) across.push(onFace - onSkin);
    }
  }
  return { back: backRing.map(gapAt), edges, front: points.slice(0, ring).map(gapAt), face: across };
}

describe('mirrors and handles — contract', () => {
  it('six detail parameters, never randomized, default 0 = the previous geometry, DrivAerNet++ ranges kept (mirror shifts widened)', () => {
    for (const key of FIXTURE_KEYS) {
      const definition = car.schema.find((candidate) => candidate.key === key);
      assert.equal(definition?.group, 'details', key);
      assert.equal(definition?.randomPolicy, 'fixed', key);
      assert.equal(limits(key).defaultValue, 0, key);
      assert.match(definition?.description ?? '', /DrivAerNet/, `${key} cites its DrivAerNet group`);
    }
    assert.deepEqual([limits('car.mirrorYawDegrees').min, limits('car.mirrorYawDegrees').max], [-20, 20]);
    assert.deepEqual([limits('car.handleThicknessMm').min, limits('car.handleThicknessMm').max], [-20, 30]);
    assert.deepEqual([limits('car.handleShiftForwardMm').min, limits('car.handleShiftForwardMm').max], [-50, 50]);
    assert.deepEqual([limits('car.handleShiftUpMm').min, limits('car.handleShiftUpMm').max], [-30, 30]);
    // The CFD ranges (−10…+20 and −5…+10 mm) are inside the studio's wider ones.
    assert.ok(limits('car.mirrorShiftForwardMm').min <= -10 && limits('car.mirrorShiftForwardMm').max >= 20);
    assert.ok(limits('car.mirrorShiftUpMm').min <= -5 && limits('car.mirrorShiftUpMm').max >= 10);
  });

  it('randomizing leaves them alone, and the mirror ones hide when the car has no mirrors', () => {
    const recipe = car.createDefaultRecipe();
    for (let k = 0; k < 6; k += 1) {
      const outcome = car.randomize(recipe, { seed: `fixtures-${k}` });
      if (!outcome.ok) continue;
      for (const key of FIXTURE_KEYS) assert.equal(outcome.parameters[key], 0, key);
    }
    for (const key of FIXTURE_KEYS.slice(0, 3)) {
      const definition = car.schema.find((candidate) => candidate.key === key);
      assert.equal(definition?.visibleWhen?.({ ...recipe.parameters, 'car.mirrors': false }), false, key);
      assert.equal(definition?.visibleWhen?.({ ...recipe.parameters, 'car.mirrors': true }), true, key);
    }
  });

  it('every parameter is a command (recipe.patch): in range it moves the part, out of range it fails with a didactic error', () => {
    const base = createStudioAgent().getSnapshot().asset;
    const moved = ['door.front.left.mirror', 'door.front.left.mirror', 'door.front.left.mirror', 'door.front.left.handle', 'door.front.left.handle-recess', 'door.front.left.handle-recess'];
    FIXTURE_KEYS.forEach((key, index) => {
      const agent = createStudioAgent();
      const { max } = limits(key);
      const result = agent.registry.dispatch('recipe.patch', { parameters: { [key]: max } });
      assert.equal(result.ok, true, `${key}: ${JSON.stringify(result.diagnostics)}`);
      const after = agent.getSnapshot().asset;
      assert.ok(changedParts(base, after).includes(moved[index] ?? ''), `${key} must move ${moved[index]}`);
      const failing = createStudioAgent();
      const before = failing.getSnapshot();
      const rejected = failing.registry.dispatch('recipe.patch', { parameters: { [key]: max + 1 } });
      assert.equal(rejected.ok, false, key);
      assert.ok(rejected.diagnostics.every((d) => d.message.length > 0 && (d.hint ?? '').length > 0), key);
      assert.equal(failing.getSnapshot().asset, before.asset, 'the last valid asset is kept');
    });
  });
});

describe('mirrors — yaw swings the head about its hinge, the base stays', () => {
  for (const mirrorStyle of ['aero', 'classic'] as const) {
    it(`${mirrorStyle}: ±20° is a rigid swing about the vertical axis in the base (rearward when positive, on both sides), nothing else moves`, () => {
      const base = build({ 'car.mirrorStyle': mirrorStyle });
      const layout = layoutOf(base);
      for (const yaw of [20, -20, 7]) {
        const swung = build({ 'car.mirrorStyle': mirrorStyle, 'car.mirrorYawDegrees': yaw });
        const expected = (yaw * Math.PI) / 180;
        for (const side of [1, -1] as const) {
          const door = frontDoor(layout, side);
          const hinge: readonly [number, number] = [side * (greenhouseSideX(layout, tumblehomeOf(base), layout.yBelt) + 0.016), door.zFront - 0.075 + 0.024];
          const rest = vertices(partOf(base, `${door.id}.mirror`));
          const turned = vertices(partOf(swung, `${door.id}.mirror`));
          assert.equal(rest.length, turned.length);
          // The tip of the head (farthest from the hinge) swings by exactly the angle, toward the rear for a positive yaw.
          let tip = 0;
          rest.forEach((p, i) => {
            const d = Math.hypot(p[0] - hinge[0], p[2] - hinge[1]);
            if (d > Math.hypot((rest[tip] as Vertex)[0] - hinge[0], (rest[tip] as Vertex)[2] - hinge[1])) tip = i;
          });
          const before = rest[tip] as Vertex;
          const after = turned[tip] as Vertex;
          const radius = Math.hypot(before[0] - hinge[0], before[2] - hinge[1]);
          assert.ok(radius > 0.1, 'the head is well outboard of its hinge');
          assert.ok(Math.abs(Math.hypot(after[0] - hinge[0], after[2] - hinge[1]) - radius) < 1e-4, 'rigid: the distance to the hinge is kept');
          // Along the car the tip moves by about −r·sin(yaw)·cos(its own angle): rearward for yaw > 0, on both sides.
          assert.equal(Math.sign(after[2] - before[2]), -Math.sign(expected) * 1, `${side}: ${yaw}° ${after[2] - before[2]}`);
          const angleBefore = Math.atan2(before[2] - hinge[1], side * (before[0] - hinge[0]));
          const angleAfter = Math.atan2(after[2] - hinge[1], side * (after[0] - hinge[0]));
          assert.ok(Math.abs(angleBefore - angleAfter - expected) < 1e-4, `${side}: swung by ${(angleBefore - angleAfter).toFixed(4)} rad, wanted ${expected.toFixed(4)}`);
          rest.forEach((p, i) => assert.ok(Math.abs(p[1] - (turned[i] as Vertex)[1]) < 1e-5, 'a yaw never lifts or lowers anything'));
        }
        // Only the three mirror parts (and the turn signal, where the era has one) change.
        for (const id of changedParts(base, swung)) assert.match(id, /^door\.front\.(left|right)\.mirror(-glass|-stalk|-repeater)?$/, id);
        assert.ok(changedParts(base, swung).length >= 6, 'both mirrors turn');
      }
    });
  }

  it('the foot stays exactly where it was drawn for every yaw and shift, so it can neither float nor cross the body', () => {
    for (const lod of LODS) {
      const base = build({}, lod);
      const layout = layoutOf(base);
      const prefixes: number[] = [];
      for (const extra of [{ 'car.mirrorYawDegrees': 20 }, { 'car.mirrorYawDegrees': -20 }, { 'car.mirrorShiftForwardMm': 60 }, { 'car.mirrorShiftUpMm': 40 }, { 'car.mirrorShiftUpMm': -10, 'car.mirrorShiftForwardMm': -40, 'car.mirrorYawDegrees': 20 }]) {
        const posed = build(extra, lod);
        for (const side of [1, -1] as const) {
          const id = `${frontDoor(layout, side).id}.mirror-stalk`;
          const [rest, moved] = [partOf(base, id).mesh.positions, partOf(posed, id).mesh.positions];
          prefixes.push(commonPrefix(rest, moved));
        }
      }
      // The base plate is the first piece of the stalk: its vertices (an extruded quad) lead and never differ.
      const sail = Math.min(...prefixes);
      assert.ok(sail >= 3 * 16, `LOD${lod}: only ${sail / 3} leading stalk vertices are shared`);
      const rest = vertices(partOf(base, `${frontDoor(layout, 1).id}.mirror-stalk`)).slice(0, sail / 3);
      // The foot lies on the glass plane (tilted with the tumblehome): up to 26 mm outboard of it at every height, its inner face on the real surface (within 2 mm of the plane).
      for (const p of rest) {
        const outboard = p[0] - greenhouseSideX(layout, tumblehomeOf(base), p[1]);
        assert.ok(outboard >= -0.002 && outboard <= 0.026, `LOD${lod}: foot vertex ${(outboard * 1000).toFixed(1)} mm outboard of the glass plane`);
      }
      assert.ok(Math.min(...rest.map((p) => p[1])) >= layout.yBelt - 1e-6, 'and rests on the belt, never below it');
    }
  });

  it('the arm keeps its root buried in the base and its end inside the head, so the pieces stay joined at every pose', () => {
    for (const mirrorStyle of ['aero', 'classic']) {
      for (const extra of [{}, { 'car.mirrorYawDegrees': 20 }, { 'car.mirrorYawDegrees': -20, 'car.mirrorShiftForwardMm': 60, 'car.mirrorShiftUpMm': 40 }, { 'car.mirrorYawDegrees': 20, 'car.mirrorShiftForwardMm': -40, 'car.mirrorShiftUpMm': -10 }]) {
        const asset = build({ 'car.mirrorStyle': mirrorStyle, ...extra }, 2);
        // The base plate is what two opposite yaws share at the start of the stalk.
        const swungOut = build({ 'car.mirrorStyle': mirrorStyle, 'car.mirrorYawDegrees': 20 }, 2);
        const swungIn = build({ 'car.mirrorStyle': mirrorStyle, 'car.mirrorYawDegrees': -20 }, 2);
        const layout = layoutOf(asset);
        for (const side of [1, -1] as const) {
          const door = frontDoor(layout, side);
          const stalk = vertices(partOf(asset, `${door.id}.mirror-stalk`));
          const sail = commonPrefix(partOf(swungOut, `${door.id}.mirror-stalk`).mesh.positions, partOf(swungIn, `${door.id}.mirror-stalk`).mesh.positions) / 3;
          const baseX = greenhouseSideX(layout, tumblehomeOf(asset), layout.yBelt);
          const arm = stalk.slice(Math.max(1, sail));
          const root = arm.filter((p) => side * p[0] < baseX + 0.03);
          assert.ok(root.length > 0 && root.every((p) => side * p[0] >= baseX + 0.002 - 1e-6), `${mirrorStyle} ${JSON.stringify(extra)}: the arm starts in the base`);
          const hinge: readonly [number, number] = [side * (baseX + 0.016), door.zFront - 0.075 + 0.024];
          const far = arm.reduce((best, p) => (Math.hypot(p[0] - hinge[0], p[2] - hinge[1]) > Math.hypot(best[0] - hinge[0], best[2] - hinge[1]) ? p : best));
          const armEnd = centroid(arm.filter((p) => Math.hypot(p[0] - far[0], p[1] - far[1], p[2] - far[2]) < 0.03));
          const housing = vertices(partOf(asset, `${door.id}.mirror`));
          [0, 1, 2].forEach((axis) => {
            const [low, high] = [Math.min(...housing.map((p) => p[axis] ?? 0)), Math.max(...housing.map((p) => p[axis] ?? 0))];
            assert.ok((armEnd[axis] ?? 0) >= low - 0.001 && (armEnd[axis] ?? 0) <= high + 0.001, `${side} ${mirrorStyle} ${JSON.stringify(extra)}: the arm ends outside the head on axis ${axis}`);
          });
        }
      }
    }
  });
});

describe('mirrors — shifts move the head, not the base, and never into the glass or the door', () => {
  it('the arm bends as much as it did at rest: its middle follows the head instead of kinking when the head moves', () => {
    // LOD 2: the stalk is the base plate (20 vertices) then the arm's three rings of 8 vertices.
    const bend = (asset: AssetResult): number => {
      const points = vertices(partOf(asset, 'door.front.left.mirror-stalk'));
      const ring = (k: number): Vertex => centroid(points.slice(20 + k * 8, 28 + k * 8));
      const [r0, r1, r2] = [ring(0), ring(1), ring(2)];
      const along = [0, 1, 2].map((axis) => (r2[axis] ?? 0) - (r0[axis] ?? 0));
      const middle = [0, 1, 2].map((axis) => (r1[axis] ?? 0) - (r0[axis] ?? 0));
      const t = middle.reduce((sum, m, axis) => sum + m * (along[axis] ?? 0), 0) / along.reduce((sum, a) => sum + a * a, 0);
      return Math.hypot(...middle.map((m, axis) => m - t * (along[axis] ?? 0)));
    };
    for (const mirrorStyle of ['aero', 'classic']) {
      const rest = bend(build({ 'car.mirrorStyle': mirrorStyle }, 2));
      assert.ok(rest > 0.005 && rest < 0.03, `the rest arm bends ${(rest * 1000).toFixed(1)} mm`);
      for (const extra of [{ 'car.mirrorShiftForwardMm': 60, 'car.mirrorShiftUpMm': 40 }, { 'car.mirrorShiftForwardMm': -40, 'car.mirrorShiftUpMm': -10 }, { 'car.mirrorShiftUpMm': 40 }]) {
        assert.ok(Math.abs(bend(build({ 'car.mirrorStyle': mirrorStyle, ...extra }, 2)) - rest) < 0.002, `${mirrorStyle} ${JSON.stringify(extra)}: the arm kinks`);
      }
    }
  });

  it('forward and up move the head exactly by the requested millimeters (and nothing else)', () => {
    for (const mirrorStyle of ['aero', 'classic']) {
      const base = build({ 'car.mirrorStyle': mirrorStyle });
      for (const [key, axis, value] of [['car.mirrorShiftForwardMm', 2, 60], ['car.mirrorShiftForwardMm', 2, -40], ['car.mirrorShiftUpMm', 1, 40], ['car.mirrorShiftUpMm', 1, -10]] as const) {
        const posed = build({ 'car.mirrorStyle': mirrorStyle, [key]: value });
        for (const id of ['door.front.left', 'door.front.right']) {
          for (const piece of ['mirror', 'mirror-glass']) {
            const [a, b] = [centroid(vertices(partOf(base, `${id}.${piece}`))), centroid(vertices(partOf(posed, `${id}.${piece}`)))];
            assert.ok(Math.abs(b[axis] - a[axis] - value / 1000) < 1e-4, `${key}=${value} ${id}.${piece}: moved ${((b[axis] - a[axis]) * 1000).toFixed(2)} mm`);
            for (const other of [0, 1, 2].filter((k) => k !== axis)) assert.ok(Math.abs((b[other] ?? 0) - (a[other] ?? 0)) < 1e-4, `${key}: the other axes stay`);
          }
        }
        for (const id of changedParts(base, posed)) assert.match(id, /^door\.front\.(left|right)\.mirror(-glass|-stalk|-repeater)?$/, id);
      }
    }
  });

  it('at every extreme the head stays outboard of the side glass and above the door top, for every body, era, belt, LOD and style', () => {
    const POSES = [-20, 20].flatMap((yaw) => [-40, 60].flatMap((forward) => [-10, 40].map((up) => ({ yaw: (yaw * Math.PI) / 180, forward: forward / 1000, up: up / 1000 }))));
    let checked = 0;
    for (const bodyStyle of STYLES) {
      for (const era of ['eighties', 'modern']) {
        for (const belt of [0.52, 0.72]) {
          const parameters = recipeWith(bodyOf(bodyStyle, { 'car.era': era, 'car.beltLineRatio': belt, 'car.tumblehomeRatio': 0.25 })).parameters;
          const layout = computeCarLayout(parameters);
          for (const side of [1, -1] as const) {
            const door = frontDoor(layout, side);
            const planeBase = greenhouseSideX(layout, 0.25, layout.yBelt);
            for (const style of ['aero', 'classic']) {
              for (const lod of [0, 2] as const) {
                const rest = buildMirror(layout, 0.25, door, style, lod);
                const sail = commonPrefix(rest.stalk.positions, buildMirror(layout, 0.25, door, style, lod, POSES[0]).stalk.positions) / 3;
                for (const pose of POSES) {
                  const mirror = buildMirror(layout, 0.25, door, style, lod, pose);
                  const head = [...meshVertices(mirror.housing), ...meshVertices(mirror.glass), ...(mirror.repeater ? meshVertices(mirror.repeater) : []), ...meshVertices(mirror.stalk).slice(sail)];
                  for (const [x, y, z] of head) {
                    assert.ok(side * x - greenhouseSideX(layout, 0.25, y) >= 0.004, `${bodyStyle} ${era} ${style} L${lod}: ${(((side * x) - greenhouseSideX(layout, 0.25, y)) * 1000).toFixed(1)} mm from the glass`);
                    // Over the body (not past the widest point of the side) the head clears the door's top surface.
                    if (side * x <= planeBase + 0.1 && Math.abs(x) <= layout.halfWidth) {
                      assert.ok(y - skinTopAt(layout, z, Math.abs(x)) >= 0.006, `${bodyStyle} ${era} ${style} L${lod}: ${((y - skinTopAt(layout, z, Math.abs(x))) * 1000).toFixed(1)} mm above the door`);
                    }
                  }
                  checked += 1;
                }
              }
            }
          }
        }
      }
    }
    assert.ok(checked >= 1000, `${checked} poses checked`);
  });
});

describe('handles — shifts slide the recess and the grip together along the door skin', () => {
  it('forward and up move the whole handle (grip and recess) by the requested millimeters, on every door', () => {
    for (const bodyStyle of ['sedan', 'pickup'] as const) {
      const base = build(bodyOf(bodyStyle));
      for (const [key, axis, value] of [['car.handleShiftForwardMm', 2, 50], ['car.handleShiftForwardMm', 2, -50], ['car.handleShiftUpMm', 1, 10], ['car.handleShiftUpMm', 1, -30]] as const) {
        const posed = build(bodyOf(bodyStyle, { [key]: value }));
        const doors = base.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge');
        assert.equal(doors.length, bodyStyle === 'sedan' ? 4 : 2);
        for (const door of doors) {
          for (const piece of ['handle', 'handle-recess']) {
            const [a, b] = [centroid(vertices(partOf(base, `${door.id}.${piece}`))), centroid(vertices(partOf(posed, `${door.id}.${piece}`)))];
            // The piece also turns a few degrees about the middle of its recess to lie on the skin: the recess centroid
            // stays within 1 mm of the request, the grip (standing 1–3 cm out) within 4 mm.
            const tolerance = piece === 'handle-recess' ? 1e-3 : 4e-3;
            assert.ok(Math.abs(b[axis] - a[axis] - value / 1000) < tolerance, `${bodyStyle} ${door.id}.${piece} ${key}=${value}: moved ${((b[axis] - a[axis]) * 1000).toFixed(2)} mm`);
          }
        }
        for (const id of changedParts(base, posed)) assert.match(id, /^door\.(front|rear)\.(left|right)\.handle(-recess)?$/, id);
        assert.equal(changedParts(base, posed).length, doors.length * 2, 'every handle and recess moves');
      }
    }
  });

  it('the up travel stops where the door starts curling into the shoulder, with a didactic warning; nothing else is limited', () => {
    const limitMm = (parameters: ParameterRecord): number => Math.round(handleUpLimit(layoutOf(build(parameters))) * 1000);
    assert.ok(limitMm({ 'car.era': 'eighties' }) > limitMm({ 'car.era': 'nineties' }), 'a straighter 80s shoulder leaves more travel');
    assert.ok(limitMm({ 'car.era': 'nineties' }) > limitMm({ 'car.era': 'modern' }), 'a full modern shoulder leaves less');
    for (const era of ['nineties', 'modern']) {
      const rest = build({ 'car.era': era });
      const layout = layoutOf(rest);
      const limit = handleUpLimit(layout);
      const asked = build({ 'car.era': era, 'car.handleShiftUpMm': 30 });
      const warning = asked.diagnostics.find((d) => d.code === 'CAR_HANDLE_UP_LIMITED');
      assert.ok(warning, `${era}: a warning explains the limit`);
      assert.equal(warning.severity, 'warning');
      assert.ok(warning.message.length > 0 && (warning.hint ?? '').length > 0 && warning.path === 'parameters.car.handleShiftUpMm' && (warning.relatedPaths ?? []).includes('car.handleShiftUpMm'));
      assert.ok(warning.message.includes(String(Math.round(limit * 1000))), `${warning.message} names the ${Math.round(limit * 1000)} mm that is allowed`);
      // The handle goes up by the limit, not by 30 mm...
      const door = frontDoor(layout, 1);
      const lift = centroid(vertices(partOf(asked, `${door.id}.handle-recess`)))[1] - centroid(vertices(partOf(rest, `${door.id}.handle-recess`)))[1];
      assert.ok(Math.abs(lift - limit) < 1e-3, `${era}: lifted ${(lift * 1000).toFixed(1)} mm, limit ${(limit * 1000).toFixed(1)} mm`);
      // ...which is the same as asking for exactly the limit (and then there is no warning).
      const atLimit = build({ 'car.era': era, 'car.handleShiftUpMm': Math.floor(limit * 1000) });
      assert.ok(!atLimit.diagnostics.some((d) => d.code === 'CAR_HANDLE_UP_LIMITED'));
      assert.ok(!build({ 'car.era': era, 'car.handleShiftUpMm': -30 }).diagnostics.some((d) => d.code === 'CAR_HANDLE_UP_LIMITED'), 'going down is never limited');
    }
    assert.ok(!build({}).diagnostics.some((d) => d.code === 'CAR_HANDLE_UP_LIMITED'), 'the default pose raises nothing');
  });

  it('the recess stays inside the door panel at every extreme: clear of the shut lines, under the shoulder, over the sill', () => {
    let checked = 0;
    for (const bodyStyle of STYLES) {
      for (const era of ['eighties', 'nineties', 'modern']) {
        for (const lod of [0, 2] as const) {
          for (const forward of [-50, 50]) {
            for (const up of [-30, 30]) {
              const asset = build(bodyOf(bodyStyle, { 'car.era': era, 'car.handleShiftForwardMm': forward, 'car.handleShiftUpMm': up }), lod);
              const layout = layoutOf(asset);
              for (const door of layout.doors) {
                const points = vertices(partOf(asset, `${door.id}.handle-recess`));
                const grip = vertices(partOf(asset, `${door.id}.handle`));
                for (const p of [...points, ...grip]) {
                  // 20 mm of clearance to each shut line (the panel itself starts one gap inside the door).
                  assert.ok(p[2] >= door.zRear + SHUT_LINE_GAP_METERS + 0.02 && p[2] <= door.zFront - SHUT_LINE_GAP_METERS - 0.02, `${bodyStyle} ${era} ${door.id}: z ${p[2].toFixed(3)} outside ${door.zRear.toFixed(3)}…${door.zFront.toFixed(3)}`);
                  assert.ok(p[1] >= layout.yFloor + 0.13 + 0.02, `${door.id}: the handle is over the sill`);
                }
                // The recess stops at the start of the shoulder arc (small allowance: the turned plate's corner).
                const top = Math.max(...points.map((p) => p[1]));
                assert.ok(top <= shoulderStartAt(layout, points[0]?.[2] ?? 0) + 0.0005, `${bodyStyle} ${era} ${door.id}: recess top ${(top - shoulderStartAt(layout, points[0]?.[2] ?? 0)) * 1000} mm over the shoulder start`);
                assert.ok(top < layout.yBelt - 0.02, 'well under the belt');
                checked += 1;
              }
            }
          }
        }
      }
    }
    assert.ok(checked >= 200, `${checked} doors checked`);
  });
});

describe('handles — they stay seated on the door skin (barrel side) at every shift, style and LOD', () => {
  const COMBOS = [-50, 0, 50].flatMap((forward) => [-30, 0, 30].map((up) => ({ 'car.handleShiftForwardMm': forward, 'car.handleShiftUpMm': up })));

  it('the rest pose keeps its stand-off from the skin with either fender offset extreme: the offset fades along the doors and the handle turns with it', () => {
    for (const bodyStyle of STYLES) {
      const plain = build(bodyOf(bodyStyle));
      for (const flare of FLARE_EXTREMES) {
        const asset = build(bodyOf(bodyStyle, flare));
        for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
          const label = `${bodyStyle} ${JSON.stringify(flare)} ${door.id}`;
          const gap = gapToSkin(asset, door.id, partOf(asset, `${door.id}.handle-recess`));
          const original = gapToSkin(plain, door.id, partOf(plain, `${door.id}.handle-recess`));
          // The rear door's handle stands where the offset is still fading: the skin is sloped there and the rest pose turns with it.
          assert.ok(Math.abs(gap.min - original.min) < 0.0025, `${label}: lowest point ${(gap.min * 1000).toFixed(1)} mm from the skin, ${(original.min * 1000).toFixed(1)} mm without the offset`);
          assert.ok(Math.abs(gap.max - original.max) < 0.0025, `${label}: highest point ${(gap.max * 1000).toFixed(1)} mm from the skin, ${(original.max * 1000).toFixed(1)} mm without the offset`);
          assert.ok(Math.abs(gap.center - original.center) < 0.002, `${label}: stand-off ${(gap.center * 1000).toFixed(1)} mm, ${(original.center * 1000).toFixed(1)} mm without the offset`);
        }
      }
    }
  });

  it('default era: a moved handle sinks at most 2.5 mm into the real door skin and floats at most 6 mm (recess front face included)', () => {
    let checked = 0;
    for (const bodyStyle of STYLES) {
      for (const lod of LODS) {
        for (const handleStyle of ['pull', 'flush']) {
          for (const extra of COMBOS.filter((combo) => combo['car.handleShiftForwardMm'] !== 0 || combo['car.handleShiftUpMm'] !== 0)) {
            const asset = build(bodyOf(bodyStyle, { 'car.handleStyle': handleStyle, ...extra }), lod);
            for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
              const gap = gapToSkin(asset, door.id, partOf(asset, `${door.id}.handle-recess`));
              assert.ok(gap.min >= -0.0025, `${bodyStyle} L${lod} ${handleStyle} ${JSON.stringify(extra)} ${door.id}: sinks ${(-gap.min * 1000).toFixed(1)} mm`);
              assert.ok(gap.max <= 0.006, `${bodyStyle} L${lod} ${handleStyle} ${JSON.stringify(extra)} ${door.id}: floats ${(gap.max * 1000).toFixed(1)} mm`);
              checked += 1;
            }
          }
        }
      }
    }
    assert.ok(checked >= 700, `${checked} handles checked`);
  });

  it('every era: a moved handle is never farther from the skin, and never less flat against it, than the original pose', () => {
    for (const era of ['eighties', 'two-thousands', 'modern']) {
      for (const bodyStyle of ['hatch', 'pickup'] as const) {
        for (const lod of LODS) {
          const rest = build(bodyOf(bodyStyle, { 'car.era': era }), lod);
          for (const door of rest.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge' && pivot.id.includes('front'))) {
            const original = gapToSkin(rest, door.id, partOf(rest, `${door.id}.handle-recess`));
            for (const extra of COMBOS.filter((combo) => combo['car.handleShiftForwardMm'] !== 0 || combo['car.handleShiftUpMm'] !== 0)) {
              const asset = build(bodyOf(bodyStyle, { 'car.era': era, ...extra }), lod);
              const moved = gapToSkin(asset, door.id, partOf(asset, `${door.id}.handle-recess`));
              const label = `${era} ${bodyStyle} L${lod} ${JSON.stringify(extra)} ${door.id}`;
              assert.ok(moved.max <= original.max + 0.0005, `${label}: floats ${(moved.max * 1000).toFixed(1)} mm, original ${(original.max * 1000).toFixed(1)}`);
              assert.ok(moved.min >= Math.min(original.min, 0) - 0.0015, `${label}: sinks ${(-moved.min * 1000).toFixed(1)} mm, original ${(-original.min * 1000).toFixed(1)}`);
              assert.ok(moved.max - moved.min <= original.max - original.min + 0.0005, `${label}: flatter against the skin than before`);
              // The stand-off at the middle is the original one: sliding never pulls it off or presses it in.
              assert.ok(Math.abs(moved.center - original.center) < 0.0015, `${label}: middle stand-off ${(moved.center * 1000).toFixed(1)} vs ${(original.center * 1000).toFixed(1)} mm`);
            }
          }
        }
      }
    }
  });

  it('the recess follows the grip: both move together and bend onto the skin by the same lift (their stand-off from each other changes by the skin\'s own bend: under 3 mm)', () => {
    for (const handleStyle of ['pull', 'flush']) {
      const rest = build({ 'car.handleStyle': handleStyle });
      const door = 'door.front.left';
      const offset = (asset: AssetResult): number => {
        const [h, r] = [centroid(vertices(partOf(asset, `${door}.handle`))), centroid(vertices(partOf(asset, `${door}.handle-recess`)))];
        return Math.hypot(h[0] - r[0], h[1] - r[1], h[2] - r[2]);
      };
      for (const extra of [{ 'car.handleShiftForwardMm': 50 }, { 'car.handleShiftUpMm': -30 }, { 'car.handleShiftForwardMm': -50, 'car.handleShiftUpMm': 20 }]) {
        assert.ok(Math.abs(offset(build({ 'car.handleStyle': handleStyle, ...extra })) - offset(rest)) < 3e-3, `${handleStyle} ${JSON.stringify(extra)}`);
      }
    }
  });
});

describe('handles — thickness is how far the handle projects, and only that', () => {
  /** Outward reach (m) of the grip over the back of its recess at the middle of the plate, along the recess's own normal (the bent recess leans with the skin). */
  const reach = (asset: AssetResult, side: 1 | -1): number => {
    const door = `door.front.${side === 1 ? 'left' : 'right'}`;
    const recess = partOf(asset, `${door}.handle-recess`);
    // The recess's cap comes first: its normal is the plate's outward normal.
    const [nx, ny, nz] = [recess.mesh.normals[0] ?? 0, recess.mesh.normals[1] ?? 0, recess.mesh.normals[2] ?? 0];
    const along = (part: AssetPart, pick: 'max' | 'min'): number => Math[pick](...vertices(part).map((p) => p[0] * nx + p[1] * ny + p[2] * nz));
    assert.ok(side * nx > 0.8, 'the recess faces outward');
    // The hub (the mesh's last vertex) is on the front face, one plate depth over the back.
    const hub = vertices(recess).at(-1) as Vertex;
    return along(partOf(asset, `${door}.handle`), 'max') - (hub[0] * nx + hub[1] * ny + hub[2] * nz - 0.0025);
  };

  for (const [handleStyle, lod, restMm] of [['pull', 0, 27], ['pull', 1, 27], ['flush', 0, 6.5], ['pull', 2, 20], ['flush', 2, 6.5]] as const) {
    it(`${handleStyle} LOD${lod}: +30 / +10 / −10 mm change the projection by exactly that, down to a ${1.5} mm wafer; the recess does not change`, () => {
      const rest = build({ 'car.handleStyle': handleStyle }, lod);
      // The arch rises 19 mm (pull), the flush bar 4.5 mm, the LOD2 bar 18 mm over the posts / recess back; the least is 1,5 mm.
      const base = handleStyle === 'flush' ? 4.5 : lod === 2 ? 18 : 19;
      for (const side of [1, -1] as const) assert.ok(Math.abs(reach(rest, side) * 1000 - restMm) < 3, `${side}: rest reach ${(reach(rest, side) * 1000).toFixed(1)} ≈ ${restMm}`);
      for (const thickness of [30, 10, -10, -20]) {
        const posed = build({ 'car.handleStyle': handleStyle, 'car.handleThicknessMm': thickness }, lod);
        const expected = Math.max(1.5, base + thickness) - base;
        for (const door of ['door.front.left', 'door.front.right']) {
          // The plate leans differently at every vertex now that it hugs the skin, so the projection is read off the grip itself:
          // every vertex moves along one direction (the plate's lean at the grip) and the farthest moves by exactly the change.
          const moves = vertices(partOf(posed, `${door}.handle`)).map((p, i): Vertex => [p[0] - (vertices(partOf(rest, `${door}.handle`))[i] as Vertex)[0], p[1] - (vertices(partOf(rest, `${door}.handle`))[i] as Vertex)[1], p[2] - (vertices(partOf(rest, `${door}.handle`))[i] as Vertex)[2]]);
          const lengths = moves.map((m) => Math.hypot(m[0], m[1], m[2]));
          const farthest = moves[lengths.indexOf(Math.max(...lengths))] as Vertex;
          const direction = farthest.map((component) => component / Math.hypot(...farthest));
          assert.ok(Math.abs(Math.max(...lengths) * 1000 - Math.abs(expected)) < 1e-2, `${handleStyle} ${thickness}: Δ ${(Math.max(...lengths) * 1000).toFixed(3)} mm, wanted ${Math.abs(expected).toFixed(3)}`);
          moves.forEach((m, i) => assert.ok(Math.abs(m[0] * (direction[0] ?? 0) + m[1] * (direction[1] ?? 0) + m[2] * (direction[2] ?? 0)) >= (lengths[i] ?? 0) - 1e-6, `${handleStyle} ${thickness}: vertex ${i} moved off the common direction`));
        }
        for (const id of changedParts(rest, posed)) assert.match(id, /^door\.(front|rear)\.(left|right)\.handle$/, `${id}: only the grip changes with the thickness`);
        assert.equal(triangles(posed), triangles(rest), 'no triangles added or lost');
      }
    });
  }
});

describe('mirrors and handles — they ride on the door', () => {
  for (const [bodyStyle, doors] of [['sedan', 4], ['pickup', 2], ['hatch', 5]] as const) {
    it(`${bodyStyle}: handle, recess and (front doors only) mirror belong to their door's pivot at every extreme`, () => {
      for (const extra of [{}, { 'car.handleShiftForwardMm': 50, 'car.handleShiftUpMm': 30, 'car.handleThicknessMm': 30, 'car.mirrorYawDegrees': 20, 'car.mirrorShiftForwardMm': 60, 'car.mirrorShiftUpMm': 40 }, { 'car.handleShiftForwardMm': -50, 'car.handleShiftUpMm': -30, 'car.handleThicknessMm': -20, 'car.mirrorYawDegrees': -20, 'car.mirrorShiftForwardMm': -40, 'car.mirrorShiftUpMm': -10 }]) {
        const asset = build(bodyOf(bodyStyle, extra));
        const pivots = asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge');
        assert.equal(pivots.length, doors === 5 ? 4 : doors);
        for (const pivot of pivots) {
          for (const piece of ['handle', 'handle-recess']) assert.ok(pivot.partIds.includes(`${pivot.id}.${piece}`), `${pivot.id}.${piece}`);
          const mirrorIds = ['mirror', 'mirror-glass', 'mirror-stalk'].map((piece) => `${pivot.id}.${piece}`);
          const hasMirror = pivot.id.startsWith('door.front.');
          for (const id of mirrorIds) assert.equal(pivot.partIds.includes(id), hasMirror, id);
          // Their meshes are drawn around the hinge, so opening the door carries them along rigidly.
          for (const id of pivot.partIds.filter((candidate) => /\.(handle|handle-recess|mirror|mirror-glass|mirror-stalk)$/.test(candidate))) {
            assert.deepEqual(partOf(asset, id).transform.position, pivot.origin, `${id} is placed at its door's hinge`);
          }
        }
      }
    });
  }

  it('when the door opens, the handle and the mirror travel with the door skin (the same rigid turn keeps their distance)', () => {
    const asset = build({ 'car.handleShiftForwardMm': -50, 'car.handleShiftUpMm': -30, 'car.mirrorYawDegrees': 20, 'car.mirrorShiftForwardMm': 60 });
    const pivot = asset.metadata.pivots.find((candidate) => candidate.id === 'door.front.left');
    assert.ok(pivot);
    const turn = (v: Vertex, degrees: number): Vertex => {
      const a = (-pivot.axis[1] * degrees * Math.PI) / 180;
      const [dx, dz] = [v[0] - pivot.origin[0], v[2] - pivot.origin[2]];
      return [pivot.origin[0] + dx * Math.cos(a) + dz * Math.sin(a), v[1], pivot.origin[2] - dx * Math.sin(a) + dz * Math.cos(a)];
    };
    const [skin, handle, mirror] = ['skin', 'handle', 'mirror'].map((piece) => centroid(vertices(partOf(asset, `door.front.left.${piece}`))));
    for (const degrees of [30, 68]) {
      const [s, h, m] = [skin as Vertex, handle as Vertex, mirror as Vertex].map((v) => turn(v, degrees));
      assert.ok(Math.abs(Math.hypot((s as Vertex)[0] - (h as Vertex)[0], (s as Vertex)[2] - (h as Vertex)[2]) - Math.hypot((skin as Vertex)[0] - (handle as Vertex)[0], (skin as Vertex)[2] - (handle as Vertex)[2])) < 1e-6);
      assert.ok(Math.abs((m as Vertex)[2] - (mirror as Vertex)[2]) > 0.01, 'the door really swings');
    }
  });
});

describe('mirrors and handles — isolation and robustness', () => {
  it('each parameter moves only its own parts: no other module, panel or detail changes', () => {
    const base = build({});
    const OWN = {
      'car.mirrorYawDegrees': /^door\.front\.(left|right)\.mirror(-glass|-stalk|-repeater)?$/,
      'car.mirrorShiftForwardMm': /^door\.front\.(left|right)\.mirror(-glass|-stalk|-repeater)?$/,
      'car.mirrorShiftUpMm': /^door\.front\.(left|right)\.mirror(-glass|-stalk|-repeater)?$/,
      'car.handleThicknessMm': /^door\.(front|rear)\.(left|right)\.handle$/,
      'car.handleShiftForwardMm': /^door\.(front|rear)\.(left|right)\.handle(-recess)?$/,
      'car.handleShiftUpMm': /^door\.(front|rear)\.(left|right)\.handle(-recess)?$/,
    } as const;
    for (const key of FIXTURE_KEYS) {
      const { min, max } = limits(key);
      for (const value of [min, max]) {
        const changed = changedParts(base, build({ [key]: value }));
        assert.ok(changed.length > 0, `${key}=${value} changes something`);
        for (const id of changed) assert.match(id, OWN[key], `${key}=${value} must not touch ${id}`);
      }
    }
  });

  it('extreme values build finite, in-budget meshes with no error diagnostics and the same triangle count, for every body style and LOD', () => {
    let built = 0;
    for (const key of FIXTURE_KEYS) {
      const { min, max } = limits(key);
      for (const value of [min, max]) {
        for (const bodyStyle of STYLES) {
          for (const lod of LODS) {
            const asset = build(bodyOf(bodyStyle, { [key]: value }), lod);
            assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error').map((d) => `${d.code}@${d.path}`), [], `${key}=${value} ${bodyStyle} LOD${lod}`);
            for (const part of asset.parts) assert.ok(part.mesh.positions.every(Number.isFinite) && part.mesh.normals.every(Number.isFinite), `${key}=${value} ${bodyStyle} LOD${lod}: NaN in ${part.partId}`);
            assert.ok(triangles(asset) <= (BUDGET[lod] ?? 0), `${key}=${value} ${bodyStyle} LOD${lod}: ${triangles(asset)} triangles`);
            assert.equal(triangles(asset), triangles(build(bodyOf(bodyStyle), lod)), `${key}=${value} ${bodyStyle} LOD${lod}: a pose adds or removes no triangles`);
            built += 1;
          }
        }
      }
    }
    assert.equal(built, FIXTURE_KEYS.length * 2 * STYLES.length * LODS.length);
  });

  it('all six together at their extremes still build clean for every body style and LOD', () => {
    for (const bodyStyle of STYLES) {
      for (const lod of LODS) {
        for (const sign of [-1, 1]) {
          const extremes = Object.fromEntries(FIXTURE_KEYS.map((key) => [key, sign < 0 ? limits(key).min : limits(key).max]));
          const asset = build(bodyOf(bodyStyle, extremes), lod);
          assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), [], `${bodyStyle} LOD${lod} ${sign}`);
          assert.ok(triangles(asset) <= (BUDGET[lod] ?? 0));
        }
      }
    }
  });
});

describe('handles — the recess hugs the real door skin all around (every body, era, style, door, LOD, fender offset)', () => {
  const RECESS_DEPTH = 0.0025;
  /** The nearest the back of the plate stands to the skin (a 0,5 mm sink behind it) and the farthest any edge may be from it. */
  const EDGE_LIMIT = 0.0015;

  const expectHugging = (asset: AssetResult, doorId: string, label: string): void => {
    const rings = recessRingGaps(asset, doorId);
    // The back ring sits one fixed sink behind the skin at each of its vertices; between them a straight edge may leave it by what the skin bends.
    assert.ok(rings.back.every((gap) => gap <= 1e-9 && gap >= -0.0006), `${label}: back ring ${rings.back.map((gap) => (gap * 1000).toFixed(1))} mm from the skin`);
    const farthest = Math.max(...[...rings.back, ...rings.edges].map(Math.abs));
    assert.ok(farthest <= EDGE_LIMIT, `${label}: an edge of the recess is ${(farthest * 1000).toFixed(1)} mm from the skin`);
    // The face is never buried under the skin (the flat plate sank 1,5 mm into the crease ridge, a chord between the edges would sink more) nor 3 mm over it.
    assert.ok(rings.face.length > 30, `${label}: ${rings.face.length} face samples`);
    for (const gap of rings.face) assert.ok(gap >= -0.0006 && gap <= 0.003, `${label}: the face is ${(gap * 1000).toFixed(1)} mm over the skin inside the plate`);
    // The face stands one plate depth over the back at every ring vertex, so 2 mm over the skin.
    for (const gap of rings.front) assert.ok(gap >= RECESS_DEPTH - 0.0006 - 1e-9 && gap <= RECESS_DEPTH + 1e-9, `${label}: the face is ${(gap * 1000).toFixed(1)} mm over the skin at its edge`);
  };

  // LOD 0 is the reference skin. LOD 1/2 are seated on their own coarser skin meshes: a kink of the loft can fall under an edge, so the straight edge may leave the ring by a little more there, still inside the limit.
  it('every vertex and edge of the back of the recess is within 1,5 mm of the skin (the flat plate left them up to 5,8 mm away), the face one plate depth over it; the grip bends with it', () => {
    let checked = 0;
    for (const lod of LODS) {
      for (const bodyStyle of STYLES) {
        for (const era of ['eighties', 'nineties', 'two-thousands', 'modern']) {
          for (const handleStyle of ['pull', 'flush']) {
            for (const flare of [{}, ...FLARE_EXTREMES]) {
              const asset = build(bodyOf(bodyStyle, { 'car.era': era, 'car.handleStyle': handleStyle, ...flare }), lod);
              for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
                const label = `L${lod} ${bodyStyle} ${era} ${handleStyle} ${JSON.stringify(flare)} ${door.id}`;
                expectHugging(asset, door.id, label);
                const gap = gapToSkin(asset, door.id, partOf(asset, `${door.id}.handle-recess`));
                assert.ok(gap.min >= -0.0006 && gap.max <= RECESS_DEPTH + 1e-9, `${label}: vertices from ${(gap.min * 1000).toFixed(1)} to ${(gap.max * 1000).toFixed(1)} mm`);
                checked += 1;
              }
            }
          }
        }
      }
    }
    assert.ok(checked >= 1000, `${checked} doors checked`);
  });

  it('every preset with every character line, and the slid and raised handle of every body, keep the edges within 1,5 mm of the skin', () => {
    const SHIFTS = [-50, 0, 50].flatMap((forward) => [-30, 0, 30].map((up) => ({ 'car.handleShiftForwardMm': forward, 'car.handleShiftUpMm': up })));
    let checked = 0;
    for (const preset of PRESETS) {
      for (const line of ['smooth', 'crease', 'sculpted', 'channel']) {
        const base = presetRecipe(preset, 0);
        const asset = generateValid({ ...base, parameters: { ...base.parameters, 'car.characterLine': line } });
        for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
          expectHugging(asset, door.id, `${preset.id}/${line} ${door.id}`);
          checked += 1;
        }
      }
    }
    for (const bodyStyle of STYLES) {
      for (const shift of SHIFTS) {
        const asset = build(bodyOf(bodyStyle, { 'car.era': 'modern', 'car.characterLine': 'sculpted', ...shift }));
        for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
          expectHugging(asset, door.id, `${bodyStyle} ${JSON.stringify(shift)} ${door.id}`);
          checked += 1;
        }
      }
    }
    assert.ok(checked >= 300, `${checked} doors checked`);
  });

  it('the flush bar stays on the plate: its back lies within 1 mm of the plate face wherever it stands, with every era and shift', () => {
    let checked = 0;
    // The rear doors of a fender-offset car (the offset fades along them, the skin slopes under the bar) are where a rigid bar floated 5 mm.
    for (const [era, lod, extra] of [['eighties', 0, {}], ['modern', 0, {}], ['two-thousands', 1, FLARE_EXTREMES[0] as ParameterRecord], ['modern', 0, FLARE_EXTREMES[1] as ParameterRecord]] as const) {
      for (const shift of [{}, { 'car.handleShiftForwardMm': 50, 'car.handleShiftUpMm': -30 }, { 'car.handleShiftForwardMm': -50 }]) {
        const asset = build(bodyOf('sedan', { 'car.era': era, 'car.handleStyle': 'flush', 'car.characterLine': 'sculpted', ...extra, ...shift }), lod);
        for (const door of asset.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge')) {
          const side = sideOf(door.id);
          const recess = partOf(asset, `${door.id}.handle-recess`);
          const bar = vertices(partOf(asset, `${door.id}.handle`));
          const frame = createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]);
          const field = createHeightField([{ mesh: recess.mesh, position: recess.transform.position }], frame, {
            uMin: Math.min(...bar.map((p) => -side * p[2])) - 0.02, uMax: Math.max(...bar.map((p) => -side * p[2])) + 0.02,
            vMin: Math.min(...bar.map((p) => p[1])) - 0.02, vMax: Math.max(...bar.map((p) => p[1])) + 0.02, wMin: 0.3, wMax: 1.3,
          });
          // The bar is the plate-shaped solid: its back is the lower 40 % of its vertices (cap, then four per wall: two back, two front).
          const backs = bar.map((p) => ({ p, over: field(-side * p[2], p[1]) })).filter((entry) => entry.over !== null).map((entry) => side * entry.p[0] - (entry.over as number)).sort((a, b) => a - b);
          const back = backs.slice(0, Math.floor(backs.length * 0.4));
          assert.ok(back.length > 0 && Math.max(...back.map(Math.abs)) <= 0.001, `${era} L${lod} ${JSON.stringify(extra)} ${JSON.stringify(shift)} ${door.id}: the bar's back is ${back.map((gap) => (gap * 1000).toFixed(1))} mm from the plate`);
          checked += 1;
        }
      }
    }
    assert.ok(checked >= 40, `${checked} bars checked`);
  });
});

describe('handles — the up limit is measured on every door, not on the first one', () => {
  it('every door (front and rear, both sides) stops under its own shoulder start; all handles rise by the same amount', () => {
    let checked = 0;
    for (const bodyStyle of STYLES) {
      for (const era of ['eighties', 'nineties', 'two-thousands', 'modern']) {
        const rest = build(bodyOf(bodyStyle, { 'car.era': era }));
        const layout = layoutOf(rest);
        const limit = handleUpLimit(layout);
        for (const forward of [-50, 0, 50]) {
          const asked = build(bodyOf(bodyStyle, { 'car.era': era, 'car.handleShiftUpMm': 30, 'car.handleShiftForwardMm': forward }));
          for (const door of layout.doors) {
            assert.ok(limit <= handleUpLimit(layout, door) + 1e-12, `${door.id}: the shared limit is the lowest of the doors`);
            const before = vertices(partOf(rest, `${door.id}.handle-recess`));
            const after = vertices(partOf(asked, `${door.id}.handle-recess`));
            const lift = centroid(after)[1] - centroid(before)[1];
            const wanted = Math.min(0.03, limit);
            assert.ok(Math.abs(lift - wanted) < 1.5e-3, `${bodyStyle} ${era} ${door.id}: lifted ${(lift * 1000).toFixed(1)} mm, wanted ${(wanted * 1000).toFixed(1)} mm`);
            // The recess's top edge stays under the shoulder start along its whole length.
            const shoulder = Math.min(...after.map((p) => shoulderStartAt(layout, p[2])));
            assert.ok(Math.max(...after.map((p) => p[1])) <= shoulder + 0.0005, `${bodyStyle} ${era} ${door.id} forward ${forward}: the recess pokes above the shoulder`);
            checked += 1;
          }
        }
      }
    }
    assert.ok(checked >= 150, `${checked} doors checked`);
  });

  it('a rear door whose shoulder starts lower (a trunk deck falling over it) lowers the limit for the whole row', () => {
    const layout = layoutOf(build(bodyOf('sedan', { 'car.era': 'nineties' })));
    const rear = layout.doors.find((door) => door.row === 'rear' && door.side === 1);
    const front = layout.doors.find((door) => door.row === 'front' && door.side === 1);
    assert.ok(rear && front);
    // Same car, but the deck starts ahead of the rear door's handle and falls steeply there.
    const dropped: CarLayout = { ...layout, zCabinRearBase: rear.zRear + 0.4, trunkLidSlope: 0.45 };
    assert.equal(handleUpLimit(dropped, front), handleUpLimit(layout, front), 'the front door is unaffected');
    assert.ok(handleUpLimit(dropped, rear) < handleUpLimit(layout, rear) - 0.01, 'the rear door loses travel');
    assert.equal(handleUpLimit(dropped), handleUpLimit(dropped, rear), 'the shared limit follows the most restrictive door');
    for (const door of [front, rear]) {
      const built = buildDoorHandle(dropped, door, 'pull', 0, { thickness: 0, forward: 0, up: 0.03 });
      assert.ok(built.upApplied <= handleUpLimit(dropped, rear) + 1e-12, `${door.id}: applied ${(built.upApplied * 1000).toFixed(1)} mm`);
    }
  });
});

/** Distance (m) from `p` to the closest triangle of the given parts (world space), brute force with a box reject. */
function distanceToParts(p: Vertex, parts: readonly AssetPart[]): number {
  let best = Infinity;
  const dot = (a: Vertex, b: Vertex): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a: Vertex, b: Vertex): Vertex => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const toTriangle = (a: Vertex, b: Vertex, c: Vertex): number => {
    // Ericson, Real-Time Collision Detection 5.1.5: closest point on a triangle.
    const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
    const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
    const at = (q: Vertex): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d1 <= 0 && d2 <= 0) return at(a);
    const bp = sub(p, b);
    const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
    if (d3 >= 0 && d4 <= d3) return at(b);
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) return at([a[0] + (ab[0] * d1) / (d1 - d3), a[1] + (ab[1] * d1) / (d1 - d3), a[2] + (ab[2] * d1) / (d1 - d3)]);
    const cp = sub(p, c);
    const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
    if (d6 >= 0 && d5 <= d6) return at(c);
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) return at([a[0] + (ac[0] * d2) / (d2 - d6), a[1] + (ac[1] * d2) / (d2 - d6), a[2] + (ac[2] * d2) / (d2 - d6)]);
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
      return at([b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t, b[2] + (c[2] - b[2]) * t]);
    }
    const denominator = 1 / (va + vb + vc);
    const [v, w] = [vb * denominator, vc * denominator];
    return at([a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
  };
  for (const part of parts) {
    const [ox, oy, oz] = part.transform.position;
    const { positions, indices } = part.mesh;
    for (let t = 0; t < indices.length; t += 3) {
      const corner = (k: number): Vertex => [(positions[(indices[t + k] ?? 0) * 3] ?? 0) + ox, (positions[(indices[t + k] ?? 0) * 3 + 1] ?? 0) + oy, (positions[(indices[t + k] ?? 0) * 3 + 2] ?? 0) + oz];
      const [a, b, c] = [corner(0), corner(1), corner(2)];
      if ([0, 1, 2].some((axis) => Math.min(a[axis] ?? 0, b[axis] ?? 0, c[axis] ?? 0) - best > (p[axis] ?? 0) || Math.max(a[axis] ?? 0, b[axis] ?? 0, c[axis] ?? 0) + best < (p[axis] ?? 0))) continue;
      best = Math.min(best, toTriangle(a, b, c));
    }
  }
  return best;
}

describe('mirrors — the foot rests on the door skin or the windshield corner (all 19 presets, ADR-19 extremes, both sides)', () => {
  /** ADR-19 extremes of the head: the foot must not care. */
  const POSES: readonly ParameterRecord[] = [
    {},
    { 'car.mirrorYawDegrees': 20, 'car.mirrorShiftForwardMm': 60, 'car.mirrorShiftUpMm': 40 },
    { 'car.mirrorYawDegrees': -20, 'car.mirrorShiftForwardMm': -40, 'car.mirrorShiftUpMm': -10 },
  ];
  /** The foot is the extruded quad that leads the stalk: 4 cap vertices then 16 wall vertices. */
  const FOOT_VERTICES = 20;

  it('the vertices of the foot that touch the body are within 1,5 mm of it, the glass is never invaded, and nothing floats ahead of the windshield', () => {
    let checked = 0;
    for (const preset of PRESETS) {
      for (const lod of [0, 2] as const) {
        const rest = presetRecipe(preset, lod);
        if (rest.parameters['car.mirrors'] !== true) continue;
        const assets = POSES.map((pose) => generateValid({ ...rest, parameters: { ...rest.parameters, ...pose } }));
        const layout = layoutOf(assets[0] as AssetResult);
        for (const side of [1, -1] as const) {
          const door = frontDoor(layout, side);
          const feet = assets.map((asset) => vertices(partOf(asset, `${door.id}.mirror-stalk`)).slice(0, FOOT_VERTICES));
          const label = `${preset.id} L${lod} ${door.id}`;
          // The pose never moves the foot.
          feet.forEach((foot, index) => foot.forEach((p, k) => assert.deepEqual(p, (feet[0] as Vertex[])[k], `${label}: pose #${index} moved the foot`)));
          const foot = feet[0] as Vertex[];
          const asset = assets[0] as AssetResult;
          const bodyNames = new Set(['body.lower', 'body.greenhouse', 'body.greenhouse-trim', `${door.id}.skin`, `${door.id}.skin-1`, `${door.id}.pillar-trim`, 'glazing.fixed.glass', 'glazing.fixed.frame', `glazing.${door.id}.glass`, `glazing.${door.id}.frame`]);
          const body = asset.parts.filter((part) => bodyNames.has(part.partId));
          const glass = asset.parts.filter((part) => part.partId === 'glazing.fixed.glass' || part.partId === `glazing.${door.id}.glass`);
          // Contact vertices: the foot's own vertices that are not on its outer cap (the first four).
          const cap = foot.slice(0, 4);
          const contact = [...new Map(foot.slice(4).filter((p) => !cap.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) < 1e-9)).map((p) => [p.map((v) => v.toFixed(6)).join(','), p] as const)).values()];
          assert.ok(contact.length >= 4, `${label}: ${contact.length} contact vertices`);
          // The cabin side behind a vertex: does the body (not the glass) cover (z, y) there?
          const frame = createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]);
          const sideShells = body.filter((part) => !part.partId.startsWith('glazing.')).map((part) => ({ mesh: part.mesh, position: part.transform.position }));
          const us = foot.map((p) => -side * p[2]);
          const ys = foot.map((p) => p[1]);
          const cabin = createHeightField(sideShells, frame, { uMin: Math.min(...us) - 0.05, uMax: Math.max(...us) + 0.05, vMin: Math.min(...ys) - 0.05, vMax: Math.max(...ys) + 0.05, wMin: 0.3, wMax: 1.3 });
          for (const p of contact) {
            const distance = distanceToParts(p, body);
            const height = p[1] - layout.yBelt;
            const standsOnCabin = cabin(-side * p[2], p[1]) !== null;
            if (height <= 0.003 || standsOnCabin) assert.ok(distance <= 0.0015, `${label}: a contact vertex ${(height * 1000).toFixed(0)} mm over the belt floats ${(distance * 1000).toFixed(1)} mm off the body`);
            // Open cars (no glass or pillar there): the foot is a low pad standing on the door's top.
            else assert.ok(height <= 0.02, `${label}: ${(height * 1000).toFixed(0)} mm of foot over the belt with no cabin side behind it`);
          }
          // The glass: nothing of the foot is behind the glass plane.
          const glassField = glass.length > 0
            ? createHeightField(glass.map((part) => ({ mesh: part.mesh, position: part.transform.position })), frame, { uMin: Math.min(...us) - 0.05, uMax: Math.max(...us) + 0.05, vMin: Math.min(...ys) - 0.05, vMax: Math.max(...ys) + 0.05, wMin: 0.3, wMax: 1.3 })
            : null;
          for (const p of foot) {
            const w = glassField?.(-side * p[2], p[1]) ?? null;
            if (w !== null) assert.ok(side * p[0] >= w - 0.0015, `${label}: the foot is ${((w - side * p[0]) * 1000).toFixed(1)} mm inside the glass`);
          }
          assert.ok(Math.min(...foot.map((p) => p[1])) >= layout.yBelt - 1e-6, `${label}: the foot rests on the belt, never below it`);
          checked += 1;
        }
      }
    }
    assert.ok(checked >= 60, `${checked} feet checked`);
  });
});
