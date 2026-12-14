// Acceptance criteria of docs/vehicles/families/ground.car.md.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CAR_TRIANGLE_BUDGET } from '../src/generators/ground/car/generate';
import { CAR_MAX_STEER_DEGREES, computeCarLayout, SHUT_LINE_GAP_METERS } from '../src/model/families/ground/car';
import { car, errorsOf, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const close = (a: number, b: number, tolerance: number): boolean => Math.abs(a - b) <= tolerance;

describe('ground.car presets and LODs', () => {
  it('ships at least 5 presets, all valid, error-free and within the LOD budgets', () => {
    assert.ok(PRESETS.length >= 5);
    for (const preset of PRESETS) {
      let previous = Infinity;
      for (const lod of [0, 1, 2] as const) {
        const result = generateValid(presetRecipe(preset, lod));
        assert.deepEqual(errorsOf(result), [], `${preset.id} LOD${lod}`);
        assert.ok(result.metrics.triangleCount <= CAR_TRIANGLE_BUDGET[lod], `${preset.id} LOD${lod}: ${result.metrics.triangleCount}`);
        assert.ok(result.metrics.triangleCount < previous, `${preset.id}: LOD${lod} must be lighter than LOD${lod - 1}`);
        previous = result.metrics.triangleCount;
      }
    }
  });

  it('uses every shared module: wheel-set, lights, glazing and powertrain all own parts', () => {
    const result = generateValid(car.createDefaultRecipe());
    for (const owner of ['wheel-set', 'lights', 'glazing', 'powertrain', 'seating', 'ground.car']) {
      assert.ok(result.parts.some((part) => part.ownerModule === owner), owner);
    }
    assert.deepEqual(result.metadata.modules.map((module) => module.id), ['base', 'wheel-set', 'lights', 'glazing', 'powertrain', 'chassis', 'suspension', 'seating', 'ground.car']);
  });
});

describe('ground.car geometry contracts', () => {
  it('matches the requested dimensions: body length/height/width and wheel contact on the ground', () => {
    const parameters = { 'car.lengthMeters': 3.9, 'car.heightMeters': 1.5, 'car.widthMeters': 1.7, 'car.mirrors': false };
    const result = generateValid(recipeWith(parameters));
    const body = result.parts.filter((part) => part.ownerModule === 'ground.car' && part.tags.includes('body') && !part.tags.includes('trim'));
    const minZ = Math.min(...body.map((part) => part.bounds.min[2]));
    const maxZ = Math.max(...body.map((part) => part.bounds.max[2]));
    const maxY = Math.max(...body.map((part) => part.bounds.max[1]));
    const maxX = Math.max(...body.map((part) => part.bounds.max[0]));
    assert.ok(close(maxZ - minZ, 3.9, 0.01), `body length ${maxZ - minZ}`);
    assert.ok(close(maxY, 1.5, 0.01), `roof ${maxY}`);
    assert.ok(close(maxX * 2, 1.7, 0.01), `width ${maxX * 2}`);
    const tires = result.parts.filter((part) => part.tags.includes('tire'));
    assert.equal(tires.length, 4);
    for (const tire of tires) assert.ok(close(tire.bounds.min[1], 0, 0.002), `${tire.partId} floats at ${tire.bounds.min[1]}`);
    assert.equal(result.metadata.groundContacts.length, 4);
  });

  it('declares spin pivots for 4 wheels and steer pivots only on the front axle, at the part node origins', () => {
    const result = generateValid(car.createDefaultRecipe());
    const pivots = result.metadata.pivots;
    assert.equal(pivots.filter((pivot) => pivot.role === 'wheel-spin').length, 4);
    const steer = pivots.filter((pivot) => pivot.role === 'wheel-steer');
    assert.equal(steer.length, 2);
    assert.ok(steer.every((pivot) => pivot.id.startsWith('wheel.front.') && pivot.limits[1] === CAR_MAX_STEER_DEGREES));
    // The RX-7 adds the pop-up pivot, whose beam emitters keep their own center (contract: NamedPivot).
    const popup = generateValid(recipeWith({ 'car.noseShape': 'wedge', 'lights.headlampShape': 'popup' }));
    for (const asset of [result, popup]) {
      const emitters = new Set(asset.metadata.lightChannels.flatMap((channel) => channel.partIds));
      for (const pivot of asset.metadata.pivots) {
        for (const partId of pivot.partIds) {
          const part = asset.parts.find((candidate) => candidate.partId === partId);
          assert.ok(part, `${pivot.id} references missing part ${partId}`);
          if (!emitters.has(partId)) assert.deepEqual(part.transform.position, pivot.origin, `${partId} origin must equal pivot ${pivot.id}`);
        }
      }
    }
    assert.ok(popup.metadata.pivots.some((pivot) => pivot.id === 'headlamps'));
  });

  it('records socket occupancy: fog only when enabled, exhaust vs charge port by powertrain', () => {
    const combustion = generateValid(recipeWith({ 'lights.fogLamps': false }));
    const occupied = (id: string): boolean | undefined => combustion.metadata.sockets.find((socket) => socket.id === id)?.occupied;
    assert.equal(occupied('lamp.fog.left'), false);
    assert.equal(occupied('lamp.head.left'), true);
    assert.equal(occupied('exhaust.right'), true);
    assert.equal(occupied('charge-port'), false);
    const electric = generateValid(recipeWith({ 'powertrain.type': 'electric', 'lights.fogLamps': true }));
    assert.ok(electric.metadata.sockets.filter((socket) => socket.kind === 'exhaust').every((socket) => !socket.occupied));
    assert.equal(electric.metadata.sockets.find((socket) => socket.id === 'charge-port')?.occupied, true);
    assert.equal(electric.metadata.sockets.find((socket) => socket.id === 'lamp.fog.right')?.occupied, true);
    assert.equal(electric.parts.some((part) => part.tags.includes('exhaust')), false);
  });

  it('5 doors produce one more window per side than 3 doors', () => {
    const windows = (doors: string): number =>
      generateValid(recipeWith({ 'car.doorCount': doors })).metadata.sockets.filter((socket) => socket.kind === 'aperture').length;
    assert.equal(windows('3'), 6);
    assert.equal(windows('5'), 8);
  });

  it('applies the universal pivot, forward axis and scale conventions', () => {
    const reference = generateValid(car.createDefaultRecipe());
    const rearAxle = generateValid(recipeWith({ 'base.pivotMode': 'rear-axle' }));
    const layout = computeCarLayout(reference.recipe.parameters);
    const shift = rearAxle.metadata.bounds.max[2] - reference.metadata.bounds.max[2];
    assert.ok(close(shift, -layout.zRearAxle, 1e-4));
    const sideways = generateValid(recipeWith({ 'base.forwardAxis': '+x' }));
    assert.ok(close(sideways.metadata.dimensions[0], reference.metadata.dimensions[2], 1e-4));
    assert.equal(sideways.metadata.axes.forward, '+x');
    const frontSpin = sideways.metadata.pivots.find((pivot) => pivot.id === 'wheel.front.left.spin');
    assert.ok(frontSpin && close(frontSpin.axis[2], -1, 1e-6), 'spin axis rotates with the vehicle');
    const toy = generateValid(recipeWith({ 'base.scaleMultiplier': 0.5 }));
    assert.ok(close(toy.metadata.dimensions[1], reference.metadata.dimensions[1] * 0.5, 1e-4));
  });

  it('transforms exterior, moldings, grilles, bumpers and cockpit geometry across all 4 car.era values', () => {
    const eras = ['eighties', 'nineties', 'two-thousands', 'modern'] as const;
    const hashes = new Set<string>();
    for (const era of eras) {
      const result = generateValid(recipeWith({ 'car.era': era }, { lod: 0 }));
      assert.deepEqual(errorsOf(result), [], `era ${era}`);
      assert.ok(result.metrics.triangleCount <= CAR_TRIANGLE_BUDGET[0], `era ${era}: ${result.metrics.triangleCount}`);
      hashes.add(hashParts(result.parts));
    }
    assert.equal(hashes.size, eras.length, 'each design era must produce distinct 3D geometry');
  });

  it('keeps tight panel shut-lines backed by recessed aperture seals', () => {
    assert.ok(SHUT_LINE_GAP_METERS <= 0.003, `shut-line gap ${SHUT_LINE_GAP_METERS}m too wide`);
    const result = generateValid(car.createDefaultRecipe(0));
    assert.ok(result.parts.some((part) => part.partId === 'interior.aperture-seals'), 'missing recessed aperture seals');
    assert.ok(result.parts.some((part) => part.partId === 'interior.accents'), 'missing interior metallic accents');
  });

  it('stays error-free across 30 property-based random recipes', () => {
    for (let k = 0; k < 30; k += 1) {
      const outcome = car.randomize(car.createDefaultRecipe(), { seed: `prop-${k}` });
      if (!outcome.ok) continue;
      for (const lod of [0, 2] as const) {
        const result = generateValid({ ...car.createDefaultRecipe(lod, `prop-${k}`), parameters: outcome.parameters });
        assert.deepEqual(errorsOf(result), [], `prop-${k} LOD${lod}`);
      }
    }
  });
});

describe('ground.car body styles, panels and lights (ADR-09, ADR-11)', () => {
  const REAR_ROLE: Readonly<Record<string, string>> = { hatch: 'hatch-hinge', wagon: 'hatch-hinge', suv: 'hatch-hinge', sedan: 'trunk-hinge', pickup: 'tailgate-hinge' };

  for (const style of Object.keys(REAR_ROLE)) {
    for (const requested of ['2', '4']) {
      it(`${style} with ${requested} requested doors: hinged doors with their glass, hood, rear opening, clips and lights`, () => {
        // A double cab needs pickup proportions; the default hatch length leaves no bed (CAR_BED_TOO_SHORT).
        const base = style === 'pickup' ? (PRESETS.find((preset) => preset.id === 'car.picape-cabine-dupla')?.parameters ?? {}) : {};
        const parameters = car.normalizeParameters({ ...car.createDefaultRecipe(1).parameters, ...base, 'car.bodyStyle': style, 'car.doorCount': requested });
        const result = generateValid(recipeWith(parameters, { lod: 1 }));
        assert.deepEqual(result.diagnostics.filter((d) => d.severity === 'error'), []);
        const doors = result.metadata.pivots.filter((pivot) => pivot.role === 'door-hinge');
        assert.equal(doors.length, requested === '2' ? 2 : 4, `doorCount ${String(parameters['car.doorCount'])}`);
        const partIds = new Set(result.parts.map((part) => part.partId));
        for (const pivot of result.metadata.pivots) for (const id of pivot.partIds) assert.ok(partIds.has(id), `${pivot.id} → ${id}`);
        for (const door of doors) {
          assert.ok(door.partIds.some((id) => result.parts.find((part) => part.partId === id)?.tags.includes('glazing')), `${door.id} carries its window`);
        }
        assert.ok(result.metadata.pivots.some((pivot) => pivot.role === 'hood-hinge'));
        assert.ok(result.metadata.pivots.some((pivot) => pivot.role === REAR_ROLE[style]), `${style} rear opening`);
        const clips = new Set(result.metadata.animations.map((clip) => clip.name));
        for (const name of ['doors_open', 'hood_open', 'rear_open', 'wheels_spin', 'steer_sweep', 'hazard', 'lights_brake']) assert.ok(clips.has(name), name);
        const channels = new Set<string>(result.metadata.lightChannels.map((channel) => channel.id));
        for (const id of ['low-beam', 'high-beam', 'tail', 'brake', 'reverse', 'indicator-left', 'indicator-right']) assert.ok(channels.has(id), id);
      });
    }
  }
});

describe('ground.car v0.3.0 customization, roof types, 6-seat bench and special models', () => {
  it('includes car.base as the first preset and categorizes all presets for filtering', () => {
    assert.equal(PRESETS[0]?.id, 'car.base');
    for (const preset of PRESETS) {
      assert.ok(preset.category, `${preset.id} must have a category`);
    }
  });

  it('builds Convertible, Formula 1, 1900 Pioneer and RX-7 Pop-Up Tuner presets with their dedicated 3D details', () => {
    const roadster = generateValid(presetRecipe(PRESETS.find((p) => p.id === 'car.conversivel-roadster')!, 1));
    assert.ok(roadster.parts.some((p) => p.partId === 'body.special-bright'), 'roadster roll hoops');
    assert.equal(roadster.parts.some((p) => p.partId === 'glazing.window.rear'), false, 'open convertible omits rear window');

    const formula = generateValid(presetRecipe(PRESETS.find((p) => p.id === 'car.formula-1')!, 1));
    assert.ok(formula.parts.some((p) => p.partId === 'body.special-paint'), 'F1 front wing and airbox');
    assert.equal(formula.metadata.sockets.filter((s) => s.kind === 'seat').length, 1, 'F1 monoposto has 1 central driver seat socket');

    const pioneer = generateValid(presetRecipe(PRESETS.find((p) => p.id === 'car.pioneiro-1900')!, 1));
    assert.ok(pioneer.parts.some((p) => p.partId === 'body.special-bright'), '1900 pioneer brass radiator cap and running board trim');

    const rx7 = generateValid(presetRecipe(PRESETS.find((p) => p.id === 'car.tuner-rx7')!, 1));
    assert.ok(rx7.parts.some((p) => p.partId === 'hood.custom-primary'), 'RX-7 custom vented hood attached to hood pivot');
    assert.ok(rx7.parts.some((p) => p.partId === 'body.side-skirts'), 'RX-7 tuner side skirts');
    const hoodPivot = rx7.metadata.pivots.find((p) => p.id === 'hood');
    assert.ok(hoodPivot?.partIds.includes('hood.custom-primary'), 'hood details move with hood hinge');
  });

  it('enforces 6-seat (3+3) front bench constraints and merges the front row into a single bench on eligible models', () => {
    // On wagon/sedan/suv/pickup, frontStyle = bench merges the front row into 1 continuous 3-place bench (3 front headrests + 3 rear headrests = 6 headrests)
    // vs bucket (1 headrest per front seat + 3 rear headrests = 5 headrests). Each headrest at LOD1 has 2 chrome rods of 14 triangles (28 tris per headrest).
    const wagonBench = generateValid(recipeWith({ 'car.bodyStyle': 'wagon', 'car.doorCount': '5', 'seating.frontStyle': 'bench' }, { lod: 1 }));
    const wagonBucket = generateValid(recipeWith({ 'car.bodyStyle': 'wagon', 'car.doorCount': '5', 'seating.frontStyle': 'bucket' }, { lod: 1 }));
    const benchHardware = wagonBench.parts.find((p) => p.partId === 'seating.hardware')!;
    const bucketHardware = wagonBucket.parts.find((p) => p.partId === 'seating.hardware')!;
    assert.ok(benchHardware.mesh.indices.length > bucketHardware.mesh.indices.length, '6-seat (3+3) bench has 6 headrests (12 rods) vs 5 headrests (10 rods) for bucket');

    // On hatch, normalizeCarParameters coerces bench -> bucket
    const normalizedHatch = car.normalizeParameters({ ...car.createDefaultRecipe(1).parameters, 'car.bodyStyle': 'hatch', 'seating.frontStyle': 'bench' });
    assert.equal(normalizedHatch['seating.frontStyle'], 'bucket');
  });
});

