// Roof types (docs/vehicles/families/ground.car.md §4.6): an open top exists only where a real car has it (two side
// doors; the cockpit only on the F1 and 1900 noses), the stowed top and the deck cover lie behind the last seat, the
// targa keeps its arch behind the seats, and no piece of any of them hangs in the air.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { buildRearDeckCover } from '../src/generators/ground/car/details';
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import { greenhouseSideX } from '../src/generators/ground/car/sections';
import type { AssetResult, ParameterRecord, VectorTuple } from '../src/model/assets/contract';
import { computeCarLayout, frontSeatBackZ, normalizeCarParameters, targaArchZ, TARGA_ARCH_HALF_WIDTH } from '../src/model/families/ground/car';
import { componentsOf, floatingDistance, placeAt, trianglesOf, TriangleIndex, type Component } from './mesh-detectors';
import { car, errorsOf, generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

type Body = 'hatch' | 'sedan' | 'wagon' | 'suv' | 'pickup';
const DOORS: Readonly<Record<Body, readonly string[]>> = { hatch: ['3', '5'], sedan: ['2', '4'], wagon: ['3', '5'], suv: ['3', '5'], pickup: ['2', '4'] };
const BODIES = Object.keys(DOORS) as Body[];
const OPEN_TOPS = ['convertible-open', 'convertible-soft', 'targa'] as const;
const NOSES = ['rounded', 'wedge', 'boxy', 'aero-formula', 'vintage-brass'] as const;

/** Independent statement of the rule (the test must not import the predicate it checks). */
function expectedAvailable(roof: string, body: Body, doors: string, nose: string): boolean {
  if (roof === 'hardtop') return true;
  const openBody = body === 'sedan' || body === 'hatch' || body === 'suv';
  const twoDoors = doors === '2' || doors === '3';
  if (roof === 'open-cockpit') return (body === 'sedan' || body === 'hatch') && twoDoors && (nose === 'aero-formula' || nose === 'vintage-brass');
  return openBody && twoDoors;
}

const roofErrors = (parameters: ParameterRecord) =>
  car.validateRecipe(recipeWith(parameters)).diagnostics.filter((diagnostic) => diagnostic.severity === 'error' && diagnostic.path === 'parameters.car.roofType');

describe('roof availability (real cars: open tops have two doors, the cockpit has its own nose)', () => {
  it('offers each roof exactly where the rule says, and refuses the rest with a didactic hint in Portuguese', () => {
    let refused = 0;
    let accepted = 0;
    for (const body of BODIES) {
      for (const doors of DOORS[body]) {
        for (const nose of NOSES) {
          for (const roof of ['hardtop', ...OPEN_TOPS, 'open-cockpit']) {
            const errors = roofErrors({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.noseShape': nose, 'car.roofType': roof });
            const label = `${body}/${doors} ${nose} ${roof}`;
            if (expectedAvailable(roof, body, doors, nose)) {
              assert.deepEqual(errors, [], label);
              accepted += 1;
            } else {
              assert.equal(errors.length, 1, label);
              assert.equal(errors[0]?.code, 'PARAM_CHOICE_UNAVAILABLE', label);
              assert.match(errors[0]?.hint ?? '', /portas|frente/, `${label}: a dica explica a regra`);
              assert.ok((errors[0]?.message ?? '').length > 0, label);
              refused += 1;
            }
          }
        }
      }
    }
    assert.ok(accepted > 60 && refused > 60, `matrix too small: ${accepted} accepted, ${refused} refused`);
  });

  it('names the door rule for open tops and the nose rule for the cockpit', () => {
    const top = roofErrors({ 'car.bodyStyle': 'hatch', 'car.doorCount': '5', 'car.roofType': 'targa' })[0];
    assert.match(top?.hint ?? '', /2 portas laterais/);
    const cockpit = roofErrors({ 'car.bodyStyle': 'sedan', 'car.doorCount': '2', 'car.noseShape': 'rounded', 'car.roofType': 'open-cockpit' })[0];
    assert.match(cockpit?.hint ?? '', /Monoposto F1/);
    assert.match(cockpit?.hint ?? '', /Radiador 1900/);
  });

  it('keeps all the official presets valid, with the roof they were drawn with', () => {
    for (const preset of PRESETS) {
      const validation = car.validateRecipe(presetRecipe(preset));
      assert.ok(validation.normalizedRecipe, `${preset.id}: ${validation.diagnostics.map((d) => d.code).join(', ')}`);
      assert.equal(normalizeCarParameters(validation.normalizedRecipe.parameters)['car.roofType'], preset.parameters['car.roofType'] ?? 'hardtop', preset.id);
    }
  });

  it('couples the roof to doors, body and nose on every edit instead of leaving an impossible car', () => {
    const roadster = { 'car.bodyStyle': 'sedan', 'car.doorCount': '2', 'car.roofType': 'convertible-open', 'car.noseShape': 'wedge' } as const;
    assert.equal(normalizeCarParameters(roadster)['car.roofType'], 'convertible-open');
    for (const [change, expected] of [
      [{ 'car.doorCount': '4' }, 'hardtop'],
      [{ 'car.bodyStyle': 'wagon', 'car.doorCount': '5' }, 'hardtop'],
      [{ 'car.bodyStyle': 'pickup' }, 'hardtop'],
      [{ 'car.bodyStyle': 'hatch', 'car.doorCount': '3' }, 'convertible-open'],
      [{ 'car.bodyStyle': 'hatch', 'car.doorCount': '5' }, 'hardtop'],
    ] as const) {
      assert.equal(normalizeCarParameters({ ...roadster, ...change })['car.roofType'], expected, JSON.stringify(change));
    }
    const cockpit = { 'car.bodyStyle': 'sedan', 'car.doorCount': '2', 'car.roofType': 'open-cockpit', 'car.noseShape': 'aero-formula' } as const;
    assert.equal(normalizeCarParameters(cockpit)['car.roofType'], 'open-cockpit');
    assert.equal(normalizeCarParameters({ ...cockpit, 'car.noseShape': 'vintage-brass' })['car.roofType'], 'open-cockpit');
    assert.equal(normalizeCarParameters({ ...cockpit, 'car.noseShape': 'rounded' })['car.roofType'], 'hardtop');
    assert.equal(normalizeCarParameters({ ...cockpit, 'car.bodyStyle': 'suv', 'car.doorCount': '3' })['car.roofType'], 'hardtop');
    // An open top never keeps the hardtop-only extras.
    assert.equal(normalizeCarParameters({ ...roadster, 'car.sunroof': 'sliding', 'car.roofRails': true })['car.sunroof'], 'none');
  });

  it('is a command: an impossible roof is coupled back to the hardtop (every edit path), an unknown card is refused, a possible one is applied', () => {
    const agent = createStudioAgent();
    // The default car is a 5-door hatch: the targa card is greyed out in the UI, and through the command it falls back to the hardtop.
    assert.ok(agent.registry.dispatch('part.select', { key: 'car.roofType', value: 'targa' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'hardtop');
    assert.ok(!agent.getSnapshot().asset.parts.some((part) => part.partId === 'body.special-bright'));
    const before = agent.getSnapshot();
    const unknown = agent.registry.dispatch('part.select', { key: 'car.roofType', value: 'space-roof' });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.diagnostics[0]?.code, 'PART_CHOICE_UNKNOWN');
    assert.match(unknown.diagnostics[0]?.hint ?? '', /targa/);
    assert.equal(agent.getSnapshot().asset, before.asset, 'the last valid asset stays');
    assert.equal(agent.registry.dispatch('recipe.patch', { parameters: { 'car.doorCount': '3' } }).ok, true);
    assert.equal(agent.registry.dispatch('part.select', { key: 'car.roofType', value: 'targa' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'targa');
    assert.ok(agent.getSnapshot().asset.parts.some((part) => part.partId === 'body.special-bright'), 'the arch is there');
    // Going back to 5 doors takes the targa away with it (coupling); the edit itself is accepted.
    assert.equal(agent.registry.dispatch('part.select', { key: 'car.doorCount', value: '5' }).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'hardtop');
    // Imported recipes with an impossible combination are coupled the same way.
    const imported = { ...before.recipe, parameters: { ...before.recipe.parameters, 'car.doorCount': '5', 'car.roofType': 'convertible-open' } };
    assert.ok(agent.registry.dispatch('recipe.import', { json: JSON.stringify(imported) }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'hardtop');
  });

  it('is a command: leaving the F1 nose takes the open cockpit away, and the random draw never breaks the rule', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.formula-1' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'open-cockpit');
    assert.ok(agent.registry.dispatch('part.select', { key: 'car.noseShape', value: 'rounded' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.roofType'], 'hardtop');
    for (let n = 0; n < 40; n += 1) {
      assert.ok(agent.registry.dispatch('recipe.randomize', { seed: `roof-${n}` }).ok);
      const p = agent.getSnapshot().recipe.parameters;
      assert.ok(expectedAvailable(String(p['car.roofType']), p['car.bodyStyle'] as Body, String(p['car.doorCount']), String(p['car.noseShape'])), `seed roof-${n}: ${JSON.stringify([p['car.bodyStyle'], p['car.doorCount'], p['car.roofType']])}`);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------

const LIMIT = 0.03;
/** Parts that stand on the body by design: the roof pieces, the covers and arches, and every seal or glass at the roofline. */
const ROOF_SET = /^(body\.special|body\.greenhouse|body\.accents|body\.spoiler|interior\.aperture-seals|interior\.headliner|glazing\.)/;

/**
 * Pieces of the roof set that do not reach the rest of the car within `LIMIT` (3 cm: more than the 2.4 cm the inner
 * shells keep from their skin, far less than the 7.5 cm of the old F1 wing or the 24 cm of the old hoops). Contact is
 * transitive, so a hoop standing on a cover that rests on the belt counts as attached.
 */
function floatingRoofPieces(asset: AssetResult): { part: string; distance: number; min: readonly number[]; max: readonly number[] }[] {
  const all: { part: string; comp: Component }[] = [];
  for (const part of asset.parts) {
    if (part.partId.startsWith('lights.emitter')) continue;
    for (const comp of componentsOf(trianglesOf(part.mesh, placeAt(part)))) all.push({ part: part.partId, comp });
  }
  const index = new TriangleIndex(all.filter((entry) => !ROOF_SET.test(entry.part)).flatMap((entry) => entry.comp.triangles));
  let rest = all.filter((entry) => ROOF_SET.test(entry.part));
  for (;;) {
    const touching = rest.filter((entry) => floatingDistance(entry.comp, index, LIMIT, LIMIT) < LIMIT);
    if (touching.length === 0) break;
    index.add(touching.flatMap((entry) => entry.comp.triangles));
    rest = rest.filter((entry) => !touching.includes(entry));
  }
  return rest.map((entry) => ({ part: entry.part, distance: floatingDistance(entry.comp, index, 1), min: entry.comp.min.map((v) => +v.toFixed(2)), max: entry.comp.max.map((v) => +v.toFixed(2)) }));
}

const BODY_DOORS: readonly (readonly [Body, string])[] = [['sedan', '2'], ['hatch', '3'], ['suv', '3']];
const COCKPITS: readonly (readonly [Body, string, string])[] = [['sedan', '2', 'aero-formula'], ['sedan', '2', 'vintage-brass'], ['hatch', '3', 'aero-formula']];

describe('no piece of an open top hangs in the air', () => {
  it('keeps every roof piece attached to the car on the presets (roadster, F1, 1900) and on every valid body, open and closed', () => {
    const scenarios: { name: string; recipe: ReturnType<typeof recipeWith> }[] = [
      ...PRESETS.filter((preset) => preset.parameters['car.roofType']).map((preset) => ({ name: preset.id, recipe: presetRecipe(preset) })),
      ...BODY_DOORS.flatMap(([body, doors]) =>
        ['hardtop', ...OPEN_TOPS].map((roof) => ({ name: `${body}/${doors} ${roof}`, recipe: recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': roof }) })),
      ),
      ...COCKPITS.map(([body, doors, nose]) => ({ name: `${body}/${doors} cockpit ${nose}`, recipe: recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.noseShape': nose, 'car.roofType': 'open-cockpit' }) })),
    ];
    for (const { name, recipe } of scenarios) {
      const floating = floatingRoofPieces(generateValid(recipe));
      assert.deepEqual(floating, [], `${name}: ${JSON.stringify(floating)}`);
    }
  });

  it('detects a hanging piece (control: the aperture seals lifted clear above the car)', () => {
    const asset = generateValid(recipeWith({ 'car.bodyStyle': 'hatch', 'car.doorCount': '3', 'car.roofType': 'convertible-open' }));
    assert.deepEqual(floatingRoofPieces(asset), []);
    const seal = asset.parts.find((part) => part.partId === 'interior.aperture-seals');
    assert.ok(seal);
    // Lift the seals 2 m: the hood rails now meet the pillar seals, so a smaller lift leaves the chain touching the car.
    const lifted = { ...seal, transform: { ...seal.transform, position: [0, 2, 0] as const } };
    const control = floatingRoofPieces({ ...asset, parts: asset.parts.map((part) => (part === seal ? lifted : part)) });
    assert.ok(control.some((piece) => piece.part === 'interior.aperture-seals' && piece.distance > 0.1), JSON.stringify(control));
  });

  it('leaves no rear-portal seal above the belt when there is no roof behind it', () => {
    for (const [body, doors] of [['hatch', '3'], ['suv', '3']] as const) {
      const asset = generateValid(recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': 'convertible-open' }));
      const layout = computeCarLayout(asset.recipe.parameters);
      const seals = asset.parts.find((part) => part.partId === 'interior.aperture-seals');
      assert.ok(seals && seals.bounds.max[1] < layout.yBelt + 0.05, `${body}: seals reach ${seals?.bounds.max[1]}`);
    }
    // With the roof closed the same seal exists, at the header.
    const closed = generateValid(recipeWith({ 'car.bodyStyle': 'hatch', 'car.doorCount': '3', 'car.roofType': 'hardtop' }));
    const layout = computeCarLayout(closed.recipe.parameters);
    assert.ok((closed.parts.find((part) => part.partId === 'interior.aperture-seals')?.bounds.max[1] ?? 0) > layout.yBelt + 0.3);
  });
});

// ---------------------------------------------------------------------------------------------------------------

const seatParts = (asset: AssetResult) => asset.parts.filter((part) => part.partId.startsWith('seating.'));
const minZ = (parts: readonly { bounds: { min: readonly number[] } }[]): number => Math.min(...parts.map((part) => part.bounds.min[2] ?? 0));

describe('the stowed top lies behind the last seat', () => {
  it('knows how far the front seats reach back, for every seat style', () => {
    for (const frontStyle of ['bucket', 'sport', 'bench']) {
      const asset = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '2', 'car.roofType': 'convertible-open', 'seating.frontStyle': frontStyle }));
      const layout = computeCarLayout(asset.recipe.parameters);
      assert.ok(minZ(seatParts(asset)) >= frontSeatBackZ(layout) - 0.005, `${frontStyle}: seats reach ${minZ(seatParts(asset)).toFixed(3)}, constant says ${frontSeatBackZ(layout).toFixed(3)}`);
      assert.ok(minZ(seatParts(asset)) <= frontSeatBackZ(layout) + 0.03, `${frontStyle}: the constant is not loose (${minZ(seatParts(asset)).toFixed(3)} vs ${frontSeatBackZ(layout).toFixed(3)})`);
    }
  });

  it('puts the cover, the humps and the hoops behind the seat backs and ahead of the trunk, with no rear seat under them', () => {
    for (const [body, doors] of BODY_DOORS) {
      for (const lod of [0, 1, 2] as const) {
        const name = `${body}/${doors} LOD${lod}`;
        const asset = generateValid(recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': 'convertible-open' }, { lod }));
        const layout = computeCarLayout(asset.recipe.parameters);
        const seatBack = minZ(seatParts(asset));
        const cover = buildRearDeckCover(layout, Number(asset.recipe.parameters['car.tumblehomeRatio']));
        assert.ok(cover, `${name}: cover exists`);
        // Geometry facts: the cover starts behind the seats and ends at the trunk line.
        assert.ok(cover.zFront < seatBack, `${name}: cover front ${cover.zFront.toFixed(3)} must stay behind the seat back ${seatBack.toFixed(3)}`);
        assert.ok(cover.zRear >= layout.zCabinRearBase, `${name}: cover must not enter the trunk (${cover.zRear.toFixed(3)} < ${layout.zCabinRearBase.toFixed(3)})`);
        // The inner shell and the folded edge (skin → inner shell) are the lid's thickness, offset inward along its normal.
        for (const lid of asset.parts.filter((part) => /^(trunk|hatch|tailgate)\./.test(part.partId) && !/\.(inner|edge(-\d+)?)$/.test(part.partId))) {
          assert.ok(lid.bounds.max[2] <= cover.zRear + 1e-6 || lid.bounds.min[2] >= cover.zFront, `${name}: ${lid.partId} overlaps the cover in z`);
        }
        // The generated parts are what the function promises.
        const trim = asset.parts.find((part) => part.partId === 'body.special-trim');
        assert.ok(trim, name);
        const slab = componentsOf(trianglesOf(trim.mesh, placeAt(trim))).find((component) => Math.abs(component.max[2] - cover.zFront) < 1e-4 && Math.abs(component.min[2] - cover.zRear) < 1e-4);
        assert.ok(slab, `${name}: the cover slab is in body.special-trim`);
        // It rests on both belt walls (no slit beside it) and sits flush with the belt line.
        const wall = greenhouseSideX(layout, Number(asset.recipe.parameters['car.tumblehomeRatio']), layout.yBelt);
        assert.ok(slab.max[0] >= wall + 0.02 && slab.min[0] <= -(wall + 0.02), `${name}: the cover must reach the belt walls (${slab.max[0].toFixed(3)} vs ${wall.toFixed(3)})`);
        assert.ok(slab.min[1] < layout.yBelt && slab.max[1] > layout.yBelt + 0.01 && slab.max[1] < layout.yBelt + 0.05, `${name}: the cover is flush with the belt (${slab.min[1].toFixed(3)}..${slab.max[1].toFixed(3)})`);
        // Humps and hoops: nothing of the special parts (except the cover's own nose) reaches ahead of the cover.
        for (const id of ['body.special-paint', 'body.special-bright']) {
          const part = asset.parts.find((candidate) => candidate.partId === id);
          assert.ok(part, `${name}: ${id}`);
          assert.ok(part.bounds.max[2] <= cover.zFront + 1e-4, `${name}: ${id} reaches z ${part.bounds.max[2].toFixed(3)} ahead of the cover front ${cover.zFront.toFixed(3)}`);
          assert.ok(part.bounds.max[2] < seatBack - 0.015, `${name}: ${id} touches the seats`);
        }
        // Only the two front seats exist: no occupant sits under the cover.
        assert.deepEqual(asset.metadata.sockets.filter((socket) => socket.kind === 'seat').map((socket) => socket.id).sort(), ['seat.front.left', 'seat.front.right'], name);
      }
    }
  });

  it('keeps the rear seat when the top is closed (the cover is what removes it)', () => {
    const soft = generateValid(recipeWith({ 'car.bodyStyle': 'hatch', 'car.doorCount': '3', 'car.roofType': 'convertible-soft' }));
    const hardtop = generateValid(recipeWith({ 'car.bodyStyle': 'hatch', 'car.doorCount': '3', 'car.roofType': 'hardtop' }));
    for (const asset of [soft, hardtop]) assert.ok(asset.metadata.sockets.some((socket) => socket.id === 'seat.rear'));
    assert.ok(!soft.parts.some((part) => part.partId === 'body.special-trim'), 'a raised soft top has no cover');
  });

  it('puts the monoposto engine cover, airbox and fin behind its single seat', () => {
    const asset = generateValid(presetRecipe(PRESETS.find((preset) => preset.id === 'car.formula-1')!));
    const layout = computeCarLayout(asset.recipe.parameters);
    const seatBack = minZ(seatParts(asset));
    assert.equal(asset.metadata.sockets.filter((socket) => socket.kind === 'seat').length, 1);
    const cover = buildRearDeckCover(layout, Number(asset.recipe.parameters['car.tumblehomeRatio']));
    assert.ok(cover && cover.zFront < seatBack && cover.zRear >= layout.zCabinRearBase);
    const roofPieces = componentsOf(
      ['body.special-paint', 'body.special-trim'].flatMap((id) => {
        const part = asset.parts.find((candidate) => candidate.partId === id);
        return part ? trianglesOf(part.mesh, placeAt(part)) : [];
      }),
    );
    // Everything of the special parts that stands on the deck (above the belt, behind the cockpit) clears the seat.
    const onDeck = roofPieces.filter((component) => component.min[1] > layout.yBelt - 0.02 && component.max[2] < layout.zBPillar);
    assert.ok(onDeck.length >= 3, 'cover, airbox, intake and fin');
    for (const component of onDeck) assert.ok(component.max[2] <= cover.zFront + 0.011, `a piece reaches z ${component.max[2].toFixed(3)} ahead of the cover front ${cover.zFront.toFixed(3)}`);
  });
});

/** Highest point of the car along z, over the centerline strip (|x| <= 0.3), above the belt: the profile of the engine cover. */
function topProfile(asset: AssetResult, from: number, to: number, yFloorOfInterest: number, step = 0.01): { z: number; y: number }[] {
  const triangles = asset.parts
    .filter((part) => !/^(wheel|tire|rim|brake|body\.spoiler)/.test(part.partId))
    .flatMap((part) => trianglesOf(part.mesh, placeAt(part)))
    .filter((triangle) => Math.max(triangle.a[1], triangle.b[1], triangle.c[1]) > yFloorOfInterest);
  const profile: { z: number; y: number }[] = [];
  for (let z = from; z >= to; z -= step) {
    let top = -Infinity;
    for (const { a, b, c } of triangles) {
      // The plane z cuts the triangle in a segment P-Q; keep the part of it inside the strip and take its highest end.
      const cuts: VectorTuple[] = [];
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        if ((p[2] - z) * (q[2] - z) > 0 || p[2] === q[2]) continue;
        const t = (z - p[2]) / (q[2] - p[2]);
        cuts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]);
      }
      const [p, q] = cuts;
      if (!p || !q) continue;
      const dx = q[0] - p[0];
      let t0 = 0;
      let t1 = 1;
      if (Math.abs(dx) < 1e-12) {
        if (Math.abs(p[0]) > 0.3) continue;
      } else {
        const ta = (-0.3 - p[0]) / dx;
        const tb = (0.3 - p[0]) / dx;
        t0 = Math.max(0, Math.min(ta, tb));
        t1 = Math.min(1, Math.max(ta, tb));
        if (t0 > t1) continue;
      }
      top = Math.max(top, p[1] + (q[1] - p[1]) * t0, p[1] + (q[1] - p[1]) * t1);
    }
    profile.push({ z, y: top });
  }
  return profile;
}

describe('the monoposto engine cover profile (the 2008-2010 shark fin)', () => {
  it('peaks at the airbox and only falls behind it, never rising more than 1 cm again until the rear wing', () => {
    const asset = generateValid(presetRecipe(PRESETS.find((preset) => preset.id === 'car.formula-1')!));
    const layout = computeCarLayout(asset.recipe.parameters);
    const cover = buildRearDeckCover(layout, Number(asset.recipe.parameters['car.tumblehomeRatio']));
    assert.ok(cover);
    const wing = asset.parts.find((part) => part.partId === 'body.spoiler');
    assert.ok(wing, 'the F1 carries its rear wing');
    const from = cover.zFront - 0.02; // inside the airbox, right behind the helmet
    const to = Math.max(wing.bounds.max[2], layout.zTail) + 0.02;
    assert.ok(from - to > 1, `the strip is long enough to mean something (${(from - to).toFixed(2)} m)`);
    const profile = topProfile(asset, from, to, layout.yBelt - 0.3);
    assert.ok(profile.every((sample) => Number.isFinite(sample.y)), 'every sample hits the car');
    const peak = Math.max(...profile.map((sample) => sample.y));
    assert.equal(profile[0]?.y, peak, 'the airbox is the highest point');
    assert.ok(peak > layout.yBelt + 0.2, 'and it stands well above the cover');
    let lowest = Infinity;
    for (const sample of profile) {
      assert.ok(sample.y <= lowest + 0.01, `the top edge rises at z ${sample.z.toFixed(2)}: ${sample.y.toFixed(3)} after a low of ${lowest.toFixed(3)}`);
      lowest = Math.min(lowest, sample.y);
    }
  });

  it('plants the dorsal fin on the cover, with no slit under it', () => {
    const asset = generateValid(presetRecipe(PRESETS.find((preset) => preset.id === 'car.formula-1')!));
    const layout = computeCarLayout(asset.recipe.parameters);
    const cover = buildRearDeckCover(layout, Number(asset.recipe.parameters['car.tumblehomeRatio']));
    assert.ok(cover);
    const paint = asset.parts.find((part) => part.partId === 'body.special-paint');
    assert.ok(paint);
    // The fin is the thin (2 cm) long (> 0.5 m) piece on the centerline.
    const fin = componentsOf(trianglesOf(paint.mesh, placeAt(paint))).find((component) => component.max[0] - component.min[0] < 0.03 && component.max[2] - component.min[2] > 0.5 && component.max[1] < layout.yRoof);
    assert.ok(fin, 'the dorsal fin exists');
    assert.ok(fin.min[1] <= cover.topY && fin.min[1] >= cover.topY - 0.02, `the fin foot ${fin.min[1].toFixed(3)} must sit in the cover top ${cover.topY.toFixed(3)}`);
    assert.ok(fin.max[2] <= cover.zFront && fin.min[2] >= cover.zRear, 'and stay over the cover');
  });
});

describe('the targa leaves its arch', () => {
  it('stands the arch behind the front seat backs, from belt to belt over the roofline, with the roof open ahead of it', () => {
    for (const [body, doors] of BODY_DOORS) {
      const name = `${body}/${doors}`;
      const asset = generateValid(recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': 'targa' }));
      const layout = computeCarLayout(asset.recipe.parameters);
      const arch = asset.parts.find((part) => part.partId === 'body.special-bright');
      assert.ok(arch, `${name}: arch exists`);
      const archZ = targaArchZ(layout);
      // The targa keeps its rear seat, so the front seat back is read on the same car with the top stowed (front seats only).
      const seatBack = minZ(seatParts(generateValid(recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': 'convertible-open' }))));
      assert.ok(arch.bounds.min[2] >= archZ - TARGA_ARCH_HALF_WIDTH - 0.01 && arch.bounds.max[2] <= archZ + TARGA_ARCH_HALF_WIDTH + 0.01, `${name}: arch z ${arch.bounds.min[2].toFixed(3)}..${arch.bounds.max[2].toFixed(3)} around ${archZ.toFixed(3)}`);
      assert.ok(arch.bounds.max[2] <= seatBack + 0.01, `${name}: arch front ${arch.bounds.max[2].toFixed(3)} must be behind the seat back ${seatBack.toFixed(3)}`);
      assert.ok(arch.bounds.min[0] < -0.6 && arch.bounds.max[0] > 0.6, `${name}: the arch spans the car`);
      assert.ok(arch.bounds.min[1] <= layout.yBelt + 0.01 && arch.bounds.max[1] >= layout.yRoof - 0.12, `${name}: the arch runs from the belt to the roofline`);
      // Roof open over the front seats: nothing of the roof loft over the car centerline between the header and the arch.
      const greenhouse = asset.parts.find((part) => part.partId === 'body.greenhouse');
      assert.ok(greenhouse);
      const roofAbove = trianglesOf(greenhouse.mesh, placeAt(greenhouse)).filter((triangle) => {
        const z = (triangle.a[2] + triangle.b[2] + triangle.c[2]) / 3;
        const y = (triangle.a[1] + triangle.b[1] + triangle.c[1]) / 3;
        const x = (triangle.a[0] + triangle.b[0] + triangle.c[0]) / 3;
        return Math.abs(x) < 0.5 && y > layout.yBelt + 0.3 && z > archZ + TARGA_ARCH_HALF_WIDTH + 0.02 && z < layout.zRoofFront - 0.08;
      });
      assert.equal(roofAbove.length, 0, `${name}: the removable panel is gone`);
      // ...and the fixed roof is there behind the arch.
      const roofBehind = trianglesOf(greenhouse.mesh, placeAt(greenhouse)).filter((triangle) => Math.abs(triangle.a[0]) < 0.5 && triangle.a[1] > layout.yBelt + 0.3 && triangle.a[2] < archZ - TARGA_ARCH_HALF_WIDTH);
      assert.ok(roofBehind.length > 0, `${name}: the rear roof stays`);
    }
  });

  it('keeps the arch out of the closed top and the hardtop', () => {
    for (const roof of ['hardtop', 'convertible-soft']) {
      const asset = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '2', 'car.roofType': roof }));
      assert.ok(!asset.parts.some((part) => part.partId === 'body.special-bright'), roof);
    }
  });
});

describe('extremes on the valid bodies stay finite, error-free and inside the triangle budget', () => {
  it('builds every valid open top at every LOD, including the shortest and longest decks', () => {
    const extremes: readonly ParameterRecord[] = [
      {},
      { 'car.lengthMeters': 3.3, 'car.wheelbaseMeters': 2.2 },
      { 'car.lengthMeters': 5.2, 'car.wheelbaseMeters': 3.2, 'car.deckLengthMeters': 0.95 },
      { 'car.deckLengthMeters': 0.3 },
    ];
    let built = 0;
    for (const roof of ['convertible-open', 'convertible-soft', 'targa']) {
      for (const [body, doors] of BODY_DOORS) {
        for (const extreme of extremes) {
          for (const lod of [0, 1, 2] as const) {
            const recipe = recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.roofType': roof, ...extreme }, { lod });
            const validation = car.validateRecipe(recipe);
            if (!validation.normalizedRecipe) continue; // the family itself refuses some extremes (CAR_CABIN_TOO_SHORT and friends)
            const asset = car.generate(validation.normalizedRecipe, validation.diagnostics);
            const name = `${body}/${doors} ${roof} ${JSON.stringify(extreme)} LOD${lod}`;
            assert.deepEqual(errorsOf(asset), [], name);
            assert.ok(asset.metrics.triangleCount <= CAR_TRIANGLE_BUDGET[lod], `${name}: ${asset.metrics.triangleCount} triangles`);
            for (const part of asset.parts) assert.ok(part.mesh.positions.every(Number.isFinite), `${name}: ${part.partId} has a non-finite vertex`);
            built += 1;
          }
        }
      }
    }
    assert.ok(built >= 60, `only ${built} of 108 extreme scenarios were valid`);
  });

  it('builds the cockpits at every LOD', () => {
    for (const [body, doors, nose] of COCKPITS) {
      for (const lod of [0, 1, 2] as const) {
        const asset = generateValid(recipeWith({ 'car.bodyStyle': body, 'car.doorCount': doors, 'car.noseShape': nose, 'car.roofType': 'open-cockpit' }, { lod }));
        const name = `${body}/${doors} ${nose} LOD${lod}`;
        assert.deepEqual(errorsOf(asset), [], name);
        assert.ok(asset.metrics.triangleCount <= CAR_TRIANGLE_BUDGET[lod], `${name}: ${asset.metrics.triangleCount} triangles`);
        for (const part of asset.parts) assert.ok(part.mesh.positions.every(Number.isFinite), `${name}: ${part.partId}`);
      }
    }
  });
});
