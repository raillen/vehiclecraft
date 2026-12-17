// lights v5 (plan 3.2): the front light bar (`lights.lightBarFront`). One LED strip across the fascia from one headlamp
// to the other, sunk into the nose like the lamps (ADR-12), the grille giving way below it, emitting on the `drl`
// channel, and unavailable where it makes no sense (pop-up headlamps, formula and brass noses).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { noseZAtHalfWidth } from '../src/generators/ground/car/sections';
import { buildLightBar, planLightBar } from '../src/generators/modules/lights-bar';
import { createSurfaceFrame } from '../src/generators/shared/panel';
import type { AssetPart, AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { CAR_FAMILY_ID, computeCarLayout } from '../src/model/families/ground/car';
import type { LampSocket } from '../src/model/modules/lights';
import { car, errorsOf, FLARE_EXTREMES, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

const BODIES: Readonly<Record<string, ParameterRecord>> = {
  'hatch 5p': { 'car.bodyStyle': 'hatch', 'car.doorCount': '5' },
  'sedan 4p': { 'car.bodyStyle': 'sedan', 'car.doorCount': '4' },
  'wagon 5p': { 'car.bodyStyle': 'wagon', 'car.doorCount': '5' },
  'suv 5p': { 'car.bodyStyle': 'suv', 'car.doorCount': '5' },
  'pickup 2p': { 'car.bodyStyle': 'pickup', 'car.doorCount': '2' },
};
// Corpos sintéticos (estilo trocado sobre as medidas padrão) não são carros reais: os avisos de proporção e de massa
// por classe não se aplicam aqui.
const isClassRangeWarning = (code: string): boolean => code.startsWith('CAR_PROPORTION_') || code === 'CAR_MASS_OUT_OF_CLASS';
const LODS = [0, 1, 2] as const;
const BAR_ON: ParameterRecord = { 'lights.lightBarFront': true };
const BAR_PARTS = ['lights.light-bar.bezel', 'lights.light-bar.lens'];

const part = (asset: AssetResult, partId: string): AssetPart | undefined => asset.parts.find((candidate) => candidate.partId === partId);
const triangles = (asset: AssetResult): number => asset.parts.reduce((sum, candidate) => sum + candidate.mesh.indices.length / 3, 0);

/** Vehicle-space vertices of a part. */
function vertices(target: AssetPart): [number, number, number][] {
  const [px, py, pz] = target.transform.position;
  const out: [number, number, number][] = [];
  for (let i = 0; i < target.mesh.positions.length; i += 3) out.push([(target.mesh.positions[i] ?? 0) + px, (target.mesh.positions[i + 1] ?? 0) + py, (target.mesh.positions[i + 2] ?? 0) + pz]);
  return out;
}

function boxOf(target: AssetPart | undefined, keep: (x: number, y: number, z: number) => boolean = () => true): Box {
  const box: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const [x, y, z] of target ? vertices(target) : []) {
    if (!keep(x, y, z)) continue;
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
    box.z0 = Math.min(box.z0, z); box.z1 = Math.max(box.z1, z);
  }
  return box;
}

const generate = (body: ParameterRecord, extra: ParameterRecord, lod: 0 | 1 | 2 = 0): AssetResult => generateValid(recipeWith({ ...body, ...extra }, { lod }));
const withBar = (extra: ParameterRecord = {}, body: ParameterRecord = BODIES['hatch 5p'] ?? {}, lod: 0 | 1 | 2 = 0): AssetResult => generate(body, { ...BAR_ON, ...extra }, lod);

describe('light bar — only when asked', () => {
  it('is off by default: no bar parts, no bar socket, and switching it off changes nothing', () => {
    const definition = car.schema.find((candidate) => candidate.key === 'lights.lightBarFront');
    assert.ok(definition && definition.type === 'bool' && definition.defaultValue === false && definition.group === 'lights');
    assert.ok(definition.description.length > 20, 'a didactic pt-BR description');
    const plain = generateValid(recipeWith({}));
    const explicit = generateValid(recipeWith({ 'lights.lightBarFront': false }));
    for (const id of BAR_PARTS) assert.equal(part(plain, id), undefined, id);
    assert.ok(!plain.metadata.sockets.some((socket) => socket.id === 'lamp.bar.front'));
    assert.equal(hashParts(plain.parts), hashParts(explicit.parts));
  });

  it('turning it on adds the bar and moves only the nose (grille and cut shells): wheels, glass, interior stay put', () => {
    const off = generateValid(recipeWith({}));
    const on = withBar();
    for (const id of BAR_PARTS) assert.ok(part(on, id) && (part(on, id)?.mesh.indices.length ?? 0) > 0, id);
    const socket = on.metadata.sockets.find((candidate) => candidate.id === 'lamp.bar.front');
    assert.ok(socket && socket.kind === 'lamp' && socket.occupied && socket.provider === CAR_FAMILY_ID && socket.consumer === 'lights');
    assert.ok(Math.abs(socket.position[0]) < 1e-9 && socket.normal[2] > 0.99, 'on the symmetry plane, facing forward');
    const unchanged = (candidate: AssetPart): boolean => candidate.ownerModule === 'wheel-set' || candidate.ownerModule === 'glazing' || candidate.ownerModule === 'seating' || candidate.ownerModule === 'powertrain';
    assert.equal(hashParts(off.parts.filter(unchanged)), hashParts(on.parts.filter(unchanged)));
    assert.notEqual(hashParts(off.parts.filter((p) => p.partId.startsWith('grille.'))), hashParts(on.parts.filter((p) => p.partId.startsWith('grille.'))), 'the grille gave way');
    assert.equal(hashParts(off.parts.filter((p) => p.partId === 'lights.headlamp.lens')), hashParts(on.parts.filter((p) => p.partId === 'lights.headlamp.lens')), 'the headlamps themselves do not move');
  });
});

describe('light bar — from one headlamp to the other', () => {
  it('ends just short of the inner edge of each headlamp, whatever their shape and width', () => {
    for (const shape of ['round', 'rectangular', 'swept', 'slim-led', 'twin-round']) {
      for (const frac of [0.5, 0.75, 1]) {
        const asset = withBar({ 'lights.headlampShape': shape, 'lights.headlampWidthFrac': frac });
        const lens = vertices(part(asset, 'lights.light-bar.lens') ?? assert.fail('no bar lens'));
        const left = boxOf(part(asset, 'lights.headlamp.lens'), (x) => x > 0);
        const barRight = Math.max(...lens.map(([x]) => x));
        const barLeft = Math.min(...lens.map(([x]) => x));
        const label = `${shape} ${frac}`;
        assert.ok(Math.abs(barRight + barLeft) < 0.004, `${label}: bar not centered (${barLeft.toFixed(3)}, ${barRight.toFixed(3)})`);
        const gap = left.x0 - barRight;
        assert.ok(gap > 0.012 && gap < 0.04, `${label}: ${(gap * 1000).toFixed(0)} mm between the bar and the headlamp`);
      }
    }
  });

  it('is longer when the headlamps are narrower (they give the room the bar takes)', () => {
    const length = (frac: number): number => {
      const box = boxOf(part(withBar({ 'lights.headlampWidthFrac': frac }), 'lights.light-bar.lens'));
      return box.x1 - box.x0;
    };
    assert.ok(length(0.5) > length(1) + 0.15, `${length(0.5).toFixed(3)} vs ${length(1).toFixed(3)}`);
  });

  it('is a thin strip, not a slab: 8–18 mm tall', () => {
    const box = boxOf(part(withBar(), 'lights.light-bar.lens'));
    assert.ok(box.y1 - box.y0 >= 0.008 && box.y1 - box.y0 <= 0.018 + 5e-4, `${((box.y1 - box.y0) * 1000).toFixed(1)} mm`);
  });

  it('planning trims the strip to the gap between the lamps and refuses one too short to read as a bar', () => {
    const socket: LampSocket = { id: 'lamp.bar.front', role: 'light-bar', side: 'center', position: [0, 0.6, 2], normal: [0, 0, 1], up: [0, 1, 0], maxWidth: 1.4, maxHeight: 0.028, flush: true };
    const plan = planLightBar(socket, [0.32, 0.4]);
    assert.ok(plan && Math.abs(plan.halfLength - 0.3) < 1e-9, 'the nearer lamp decides: 0.32 − 2 cm');
    assert.ok(plan.height <= 0.018 && plan.height >= 0.008);
    assert.equal(planLightBar(socket, [0.05]), null);
    assert.equal(planLightBar({ ...socket, maxHeight: 0.012 }, [0.4]), null, 'a socket shorter than the bezel and a thin lens');
    assert.ok((planLightBar(socket, [])?.halfLength ?? 0) <= 0.7, 'with no lamps the socket width is the limit');
  });
});

describe('light bar — sunk into the nose (ADR-12)', () => {
  it('stays inside the nose: never proud of it, never sunk deeper than a few millimeters under the skin, with either fender offset extreme', () => {
    for (const [name, body] of Object.entries(BODIES)) {
      for (const flare of [{}, ...FLARE_EXTREMES]) {
        for (const lod of LODS) {
          const asset = withBar(flare, body, lod);
          const layout = computeCarLayout(asset.recipe.parameters);
          const label = `${name} ${JSON.stringify(flare)} lod${lod}`;
          for (const [x, , z] of vertices(part(asset, 'lights.light-bar.lens') ?? assert.fail('no lens'))) {
            const skin = noseZAtHalfWidth(layout, Math.abs(x));
            assert.ok(z <= skin + 0.003, `${label}: lens ${((z - skin) * 1000).toFixed(1)} mm proud of the nose at x ${x.toFixed(3)}`);
            assert.ok(z >= skin - 0.012, `${label}: lens ${((skin - z) * 1000).toFixed(1)} mm behind the nose at x ${x.toFixed(3)}`);
          }
        }
      }
    }
  });

  it('follows the plan curvature of the nose: the more the front bows, the deeper the ends sit', () => {
    const flat = withBar({ 'lights.headlampWidthFrac': 0.5 });
    const bowed = withBar({ 'car.frontBumperCurvature': 1, 'lights.headlampWidthFrac': 0.5 });
    const depthRange = (asset: AssetResult): number => {
      const zs = vertices(part(asset, 'lights.light-bar.lens') ?? assert.fail('no lens')).map(([, , z]) => z);
      return Math.max(...zs) - Math.min(...zs);
    };
    assert.ok(depthRange(flat) < 0.012, `flat nose: ${(depthRange(flat) * 1000).toFixed(1)} mm`);
    assert.ok(depthRange(bowed) > 0.035, `bowed nose: ${(depthRange(bowed) * 1000).toFixed(1)} mm`);
    const layout = computeCarLayout(bowed.recipe.parameters);
    for (const [x, , z] of vertices(part(bowed, 'lights.light-bar.lens') ?? assert.fail('no lens'))) {
      assert.ok(Math.abs(z - (noseZAtHalfWidth(layout, Math.abs(x)) - 0.002)) < 0.004, `lens off the plan outline at x ${x.toFixed(3)}: ${z.toFixed(3)}`);
    }
  });

  it('samples the body column by column: every lens and emitter vertex sits at the surface height minus its sink, in plan and in profile', () => {
    // A doubly curved synthetic nose: bows back with x² in plan and rolls back with v in profile.
    const surface = (u: number, v: number): number => -0.5 * u * u - 0.3 * v;
    const socket: LampSocket = { id: 'lamp.bar.front', role: 'light-bar', side: 'center', position: [0, 0, 0], normal: [0, 0, 1], up: [0, 1, 0], maxWidth: 1.2, maxHeight: 0.028, flush: true };
    const plan = planLightBar(socket, [0.5]) ?? assert.fail('no plan');
    const frame = createSurfaceFrame([0, 0, 0], [0, 0, 1], [0, 1, 0]);
    const meshes = buildLightBar(plan, frame, surface, 0.05, 3);
    const check = (mesh: typeof meshes.lens, sink: number, label: string): void => {
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const [x, y, z] = [mesh.positions[i] ?? 0, mesh.positions[i + 1] ?? 0, mesh.positions[i + 2] ?? 0];
        assert.ok(Math.abs(z - (surface(x, y) - sink)) < 1e-6, `${label} vertex ${i / 3} is ${((z - surface(x, y) + sink) * 1000).toFixed(2)} mm off the surface`);
      }
    };
    check(meshes.lens, 0.002, 'lens');
    check(meshes.emitter, 0.007, 'emitter');
    const lensZ = Array.from({ length: meshes.lens.positions.length / 3 }, (_, k) => meshes.lens.positions[k * 3 + 2] ?? 0);
    assert.ok(Math.max(...lensZ) - Math.min(...lensZ) > 0.05, 'the lens really bends with the nose');
    const housingZ = Array.from({ length: meshes.housing.positions.length / 3 }, (_, k) => meshes.housing.positions[k * 3 + 2] ?? 0);
    assert.ok(Math.min(...housingZ) < Math.min(...lensZ) - 0.025, 'the housing reaches behind the lens');
  });

  it('opens the body: no skin, hood seal or bay wall is left across the lens, and the engine bay is closed off by the housing', () => {
    const off = generateValid(recipeWith({}));
    const on = withBar();
    const lens = boxOf(part(on, 'lights.light-bar.lens'));
    const across = (asset: AssetResult, partId: string): number => {
      const target = part(asset, partId);
      if (!target) return 0;
      const v = vertices(target);
      let count = 0;
      for (let t = 0; t < target.mesh.indices.length; t += 3) {
        const [a, b, c] = [v[target.mesh.indices[t] ?? 0], v[target.mesh.indices[t + 1] ?? 0], v[target.mesh.indices[t + 2] ?? 0]];
        if (!a || !b || !c) continue;
        const x = (a[0] + b[0] + c[0]) / 3;
        const y = (a[1] + b[1] + c[1]) / 3;
        const z = (a[2] + b[2] + c[2]) / 3;
        if (Math.abs(x) < lens.x1 - 0.02 && y > lens.y0 + 0.002 && y < lens.y1 - 0.002 && z > lens.z0 - 0.12) count += 1;
      }
      return count;
    };
    for (const id of ['body.front-face', 'body.lower', 'interior.bays']) {
      assert.equal(across(on, id), 0, `${id} still crosses the bar`);
    }
    assert.ok(across(off, 'body.front-face') + across(off, 'body.lower') > 0, 'without the bar the skin is there (the check is meaningful)');
    const housing = boxOf(part(on, 'lights.light-bar.bezel'));
    assert.ok(housing.z1 - housing.z0 > 0.025, 'a housing deep enough to hide the emitter and close the opening');
  });

  it('emitter sits behind the lens and nothing from the engine bay stands between them', () => {
    for (const lod of LODS) {
      const asset = withBar({}, BODIES['hatch 5p'], lod);
      const lensVs = vertices(part(asset, 'lights.light-bar.lens') ?? assert.fail('no lens'));
      const emitterBox = boxOf(part(asset, 'lights.emitter.drl'));
      const lensBox = boxOf(part(asset, 'lights.light-bar.lens'));
      assert.ok(emitterBox.z1 < lensBox.z1 - 0.003, `lod${lod}: emitter ${((lensBox.z1 - emitterBox.z1) * 1000).toFixed(1)} mm behind the lens`);
      const bays = part(asset, 'interior.bays') ?? assert.fail('no bays');
      const bayVs = vertices(bays);
      const frontDepth = Math.max(...lensVs.map(([, , z]) => z));
      const backDepth = boxOf(part(asset, 'lights.light-bar.bezel')).z0;
      for (let t = 0; t < bays.mesh.indices.length; t += 3) {
        const corners = [bayVs[bays.mesh.indices[t] ?? 0], bayVs[bays.mesh.indices[t + 1] ?? 0], bayVs[bays.mesh.indices[t + 2] ?? 0]];
        if (corners.some((corner) => !corner)) continue;
        const [x, y, z] = [0, 1, 2].map((axis) => corners.reduce((sum, corner) => sum + (corner?.[axis] ?? 0), 0) / 3) as [number, number, number];
        const inside = Math.abs(x) < lensBox.x1 && y > lensBox.y0 && y < lensBox.y1 && z < frontDepth - 0.002 && z > backDepth + 0.002;
        assert.ok(!inside, `lod${lod}: engine-bay face inside the bar at x ${x.toFixed(2)} y ${y.toFixed(2)} z ${z.toFixed(2)}`);
      }
    }
  });
});

describe('light bar — the grille gives way', () => {
  const GRILLE_PARTS = ['grille.frame', 'grille.insert', 'grille.bars', 'grille.emblem'];
  const STYLES = ['slot', 'mesh', 'closed', 'bar', 'twin-kidney', 'vintage-vertical'];

  /** Anything of the fascia that could stand in the bar's front view, boxed on the lens band. */
  function intruders(asset: AssetResult): string[] {
    const lens = boxOf(part(asset, 'lights.light-bar.lens'));
    const found: string[] = [];
    const lampLens = boxOf(part(asset, 'lights.headlamp.lens'), (x) => x > 0);
    if (lampLens.x0 <= lens.x1 + 0.002 && lampLens.y1 >= lens.y0 && lampLens.y0 <= lens.y1) found.push(`headlamp lens from x ${lampLens.x0.toFixed(3)} (bar ends at ${lens.x1.toFixed(3)})`);
    const ids = [...GRILLE_PARTS, 'body.plate-front', 'body.plate-front-band', 'body.bumper-intakes', 'body.bumper-accents'];
    for (const id of ids) {
      const target = part(asset, id);
      if (!target) continue;
      const hit = vertices(target).find(([x, y]) => x > lens.x0 - 0.002 && x < lens.x1 + 0.002 && y > lens.y0 - 0.002 && y < lens.y1 + 0.002);
      if (hit) found.push(`${id} at x ${hit[0].toFixed(3)} y ${hit[1].toFixed(3)}`);
    }
    return found;
  }

  it('no grille style, era or nose leaves the grille, its bars, its emblem, the plate or the air dam in the bar’s front view', () => {
    for (const style of STYLES) {
      for (const era of ['eighties', 'nineties', 'two-thousands', 'modern']) {
        for (const nose of ['rounded', 'wedge', 'boxy']) {
          const asset = withBar({ 'car.grilleStyle': style, 'car.era': era, 'car.noseShape': nose });
          assert.ok(part(asset, 'lights.light-bar.lens'), `${style}/${era}/${nose}: the bar fits every modern fascia`);
          assert.deepEqual(intruders(asset), [], `${style}/${era}/${nose}`);
          assert.deepEqual(errorsOf(asset), []);
        }
      }
    }
  });

  it('every body style keeps the bar clear of its fascia', () => {
    for (const [name, body] of Object.entries(BODIES)) assert.deepEqual(intruders(withBar({}, body)), [], name);
  });

  it('the grille comes down and shrinks, and stays above the plate; plate and air dam do not move', () => {
    const off = generateValid(recipeWith({}));
    const on = withBar();
    const top = (asset: AssetResult, id: string): number => boxOf(part(asset, id)).y1;
    const bottom = (asset: AssetResult, id: string): number => boxOf(part(asset, id)).y0;
    assert.ok(top(on, 'grille.frame') < top(off, 'grille.frame') - 0.02, 'the grille top drops');
    assert.ok(top(on, 'grille.frame') <= boxOf(part(on, 'lights.light-bar.lens')).y0 - 0.008, 'clear of the lens by a hand’s width of skin');
    assert.ok(bottom(on, 'grille.frame') >= top(on, 'body.plate-front') - 0.002, 'still above the plate');
    for (const id of ['body.plate-front', 'body.plate-front-band', 'body.bumper-intakes']) {
      assert.equal(hashParts(off.parts.filter((p) => p.partId === id)), hashParts(on.parts.filter((p) => p.partId === id)), `${id} keeps its place`);
    }
  });

  it('the bar sits level with the top edge of the headlamps (the hood line), under the hood', () => {
    const asset = withBar();
    const lens = boxOf(part(asset, 'lights.light-bar.lens'));
    const lamp = boxOf(part(asset, 'lights.headlamp.lens'), (x) => x > 0);
    assert.ok(Math.abs(lens.y1 - lamp.y1) < 0.012, `bar top ${lens.y1.toFixed(3)} vs lamp top ${lamp.y1.toFixed(3)}`);
    const layout = computeCarLayout(asset.recipe.parameters);
    assert.ok(lens.y1 < layout.yHoodFront, 'under the hood line');
  });
});

describe('light bar — light', () => {
  it('emits on the daytime channel, as a node centered on itself that scales to 0 to switch off, in step with the clips', () => {
    const asset = withBar({ 'lights.drlStyle': 'none' });
    const channel = asset.metadata.lightChannels.find((candidate) => candidate.id === 'drl');
    assert.ok(channel && channel.defaultOn && channel.partIds.length === 1 && channel.partIds[0] === 'lights.emitter.drl', 'the bar is the daytime light');
    const emitter = part(asset, 'lights.emitter.drl') ?? assert.fail('no emitter');
    const box = boxOf(emitter);
    const center = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, (box.z0 + box.z1) / 2];
    emitter.transform.position.forEach((value, axis) => assert.ok(Math.abs(value - (center[axis] ?? 0)) < 0.02, `node origin axis ${axis}: ${value.toFixed(3)} vs ${(center[axis] ?? 0).toFixed(3)}`));
    assert.ok(asset.metadata.pivots.every((pivot) => !pivot.partIds.includes('lights.emitter.drl')), 'no pivot: it is fixed to the body');
    // Daytime lights go off when the beams come on, like the lamps' own DRL: the clip carries a track for the bar's channel.
    const lowBeam = asset.metadata.animations.find((clip) => clip.name === 'lights_low');
    const track = lowBeam?.tracks.find((candidate) => candidate.target.kind === 'light' && candidate.target.id === 'drl');
    assert.ok(track && track.values[0] === 0);
    assert.equal(generateValid(recipeWith({ 'lights.drlStyle': 'none' })).metadata.lightChannels.some((candidate) => candidate.id === 'drl'), false, 'no daytime light without a DRL or a bar');
  });

  it('joins the lamps’ own DRL signature on the same channel instead of making a second one', () => {
    const plain = generateValid(recipeWith({ 'lights.drlStyle': 'strip' }));
    const both = withBar({ 'lights.drlStyle': 'strip' });
    assert.equal(both.metadata.lightChannels.filter((candidate) => candidate.id === 'drl').length, 1);
    const drlTriangles = (asset: AssetResult): number => (part(asset, 'lights.emitter.drl')?.mesh.indices.length ?? 0) / 3;
    assert.ok(drlTriangles(both) > drlTriangles(plain), 'the bar adds to the daytime emitter');
  });
});

describe('light bar — availability', () => {
  const describeBar = (parameters: ParameterRecord): { available?: boolean; unavailableHint?: string } => {
    const agent = createStudioAgent();
    const recipe = recipeWith(parameters);
    const imported = agent.registry.dispatch('recipe.import', { json: JSON.stringify(recipe) });
    assert.ok(imported.ok, JSON.stringify(imported.diagnostics));
    const result = agent.registry.dispatch<{ parameters: { key: string; available?: boolean; unavailableHint?: string }[] }>('family.describe', { familyId: CAR_FAMILY_ID });
    return result.data?.parameters.find((candidate) => candidate.key === 'lights.lightBarFront') ?? assert.fail('no bar parameter');
  };

  const BLOCKED: readonly [string, ParameterRecord][] = [
    ['pop-up headlamps', { 'car.noseShape': 'wedge', 'lights.headlampShape': 'popup' }],
    ['formula nose', { 'car.noseShape': 'aero-formula' }],
    ['brass nose', { 'car.noseShape': 'vintage-brass' }],
  ];

  it('is unavailable with pop-up headlamps and with formula and brass noses, saying why in Portuguese', () => {
    for (const [label, parameters] of BLOCKED) {
      const info = describeBar(parameters);
      assert.equal(info.available, false, label);
      assert.match(info.unavailableHint ?? '', /barra de luz/i, label);
      assert.match(info.unavailableHint ?? '', /(escamote|Fórmula|Clássica)/, label);
      const rejected = car.validateRecipe(recipeWith({ ...parameters, ...BAR_ON }));
      const diagnostic = rejected.diagnostics.find((candidate) => candidate.code === 'PARAM_TOGGLE_UNAVAILABLE');
      assert.ok(!rejected.isValid && diagnostic, `${label}: a recipe asking for it is rejected`);
      assert.equal(diagnostic.path, 'parameters.lights.lightBarFront');
      assert.equal(diagnostic.hint, info.unavailableHint);
    }
    assert.equal(describeBar({ 'car.noseShape': 'rounded' }).available, true);
    assert.equal(describeBar({ 'car.noseShape': 'boxy', 'lights.headlampShape': 'rectangular' }).available, true);
  });

  it('turning the bar on where it cannot exist is dropped by the couplings, as the pop-up shape is', () => {
    for (const [label, parameters] of BLOCKED) {
      const coupled = car.normalizeParameters({ ...recipeWith(parameters).parameters, ...BAR_ON });
      assert.equal(coupled['lights.lightBarFront'], false, label);
    }
    // Leaving the pop-up behind (the nose cannot hold it) keeps a bar that is still allowed.
    const kept = car.normalizeParameters({ ...recipeWith({ 'car.noseShape': 'boxy', 'lights.headlampShape': 'popup' }).parameters, ...BAR_ON });
    assert.equal(kept['lights.headlampShape'], 'rectangular');
    assert.equal(kept['lights.lightBarFront'], true);
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.noseShape': 'wedge', 'lights.headlampShape': 'popup' } }).ok);
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'lights.lightBarFront': true } }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['lights.lightBarFront'], false, 'the command cannot switch it on over a pop-up');
    assert.ok(!agent.getSnapshot().asset.parts.some((candidate) => candidate.partId.startsWith('lights.light-bar')));
  });

  it('even a recipe that skips validation builds no bar and no socket where it is unavailable (no crash, no stray geometry)', () => {
    for (const [label, parameters] of BLOCKED) {
      const raw = recipeWith({ ...parameters, ...BAR_ON });
      const asset = car.generate(raw);
      assert.ok(!asset.parts.some((candidate) => candidate.partId.startsWith('lights.light-bar')), label);
      assert.ok(!asset.metadata.sockets.some((socket) => socket.id === 'lamp.bar.front'), label);
      assert.equal(errorsOf(asset).filter((code) => code.startsWith('GEOM')).length, 0, label);
    }
  });

  it('the randomizer never draws the bar on, and keeps one that is on only where it is allowed', () => {
    const agent = createStudioAgent();
    for (let k = 0; k < 6; k += 1) {
      agent.registry.dispatch('recipe.randomize', { seed: `bar-${k}` });
      const parameters = agent.getSnapshot().recipe.parameters;
      assert.equal(parameters['lights.lightBarFront'], false, `seed bar-${k}`);
    }
    agent.registry.dispatch('recipe.patch', { parameters: { 'car.noseShape': 'rounded', 'lights.headlampShape': 'rectangular', 'lights.lightBarFront': true } });
    for (let k = 0; k < 6; k += 1) {
      agent.registry.dispatch('recipe.randomize', { seed: `keep-${k}` });
      const parameters = agent.getSnapshot().recipe.parameters;
      if (parameters['lights.lightBarFront'] === true) assert.ok(parameters['lights.headlampShape'] !== 'popup' && ['rounded', 'wedge', 'boxy'].includes(String(parameters['car.noseShape'])), `seed keep-${k}`);
    }
  });
});

describe('light bar — every body, LOD, lamp shape and width', () => {
  it('builds clean, finite geometry within the triangle budget on 5 bodies × 3 LODs, and each LOD is lighter than the last', () => {
    for (const [name, body] of Object.entries(BODIES)) {
      const counts: number[] = [];
      for (const lod of LODS) {
        const asset = withBar({}, body, lod);
        assert.ok(part(asset, 'lights.light-bar.lens'), `${name} lod${lod}: bar built`);
        assert.deepEqual(asset.diagnostics.filter((d) => d.severity !== 'info' && !isClassRangeWarning(d.code)).map((d) => d.code), [], `${name} lod${lod}`);
        assert.ok(triangles(asset) <= asset.metadata.triangleBudget, `${name} lod${lod}: ${triangles(asset)} > ${asset.metadata.triangleBudget}`);
        for (const id of BAR_PARTS) assert.ok(Array.from(part(asset, id)?.mesh.positions ?? []).every(Number.isFinite), `${name} lod${lod} ${id}`);
        counts.push(triangles(asset));
      }
      assert.ok((counts[0] ?? 0) > (counts[1] ?? 0) && (counts[1] ?? 0) > (counts[2] ?? 0), `${name}: ${counts.join(' > ')}`);
    }
  });

  it('works with every headlamp shape and width at every LOD', () => {
    for (const shape of ['round', 'rectangular', 'swept', 'slim-led', 'twin-round']) {
      for (const frac of [0.5, 1]) {
        for (const lod of LODS) {
          const asset = withBar({ 'lights.headlampShape': shape, 'lights.headlampWidthFrac': frac }, BODIES['wagon 5p'], lod);
          const label = `${shape} ${frac} lod${lod}`;
          assert.ok(part(asset, 'lights.light-bar.lens'), label);
          assert.deepEqual(asset.diagnostics.filter((d) => d.severity !== 'info' && !isClassRangeWarning(d.code)).map((d) => d.code), [], label);
          assert.ok(triangles(asset) <= asset.metadata.triangleBudget, `${label}: ${triangles(asset)}`);
        }
      }
    }
  });

  it('every preset that can wear the bar stays inside its budget and error-free with it on; the others refuse it', () => {
    let worst = Infinity;
    for (const preset of PRESETS) {
      for (const lod of LODS) {
        const base = presetRecipe(preset, lod);
        const asked = { ...base, parameters: { ...base.parameters, ...BAR_ON } };
        const validation = car.validateRecipe(asked);
        if (!validation.normalizedRecipe) {
          assert.ok(validation.diagnostics.some((d) => d.code === 'PARAM_TOGGLE_UNAVAILABLE'), `${preset.id}: refused for the wrong reason`);
          assert.ok(['car.tuner-rx7', 'car.formula-1', 'car.pioneiro-1900', 'car.fusca'].includes(preset.id), `${preset.id} should accept the bar`);
          continue;
        }
        const asset = car.generate(validation.normalizedRecipe, validation.diagnostics);
        assert.ok(part(asset, 'lights.light-bar.lens'), `${preset.id} lod${lod}`);
        assert.deepEqual(errorsOf(asset), [], `${preset.id} lod${lod}`);
        assert.ok(triangles(asset) <= asset.metadata.triangleBudget, `${preset.id} lod${lod}: ${triangles(asset)} > ${asset.metadata.triangleBudget}`);
        worst = Math.min(worst, asset.metadata.triangleBudget - triangles(asset));
      }
    }
    // Guards that some preset sits near its budget; the cast wheel faces (wheel-set v8) freed a few hundred triangles.
    assert.ok(worst >= 0 && worst < 1500, `tightest preset margin ${worst}`);
  });
});
