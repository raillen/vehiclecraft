// Every registered command has at least one success and one error case (AGENTS.md §API para LLMs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent, type ExportPayload, type PartPreview } from '../src/agent/commands';

type Case = { readonly input?: unknown; readonly prepare?: (agent: ReturnType<typeof createStudioAgent>) => void };

const SUCCESS: Readonly<Record<string, Case>> = {
  'catalog.list': {},
  'family.describe': { input: { familyId: 'ground.car' } },
  'recipe.create': { input: { familyId: 'ground.car', seed: 'x', lod: 1 } },
  'recipe.validate': { prepare: () => undefined, input: 'CURRENT_RECIPE' },
  'recipe.patch': { input: { parameters: { 'car.lengthMeters': 3.9 } } },
  'part.listChoices': { input: { key: 'wheels.rimStyle' } },
  'part.select': { input: { key: 'wheels.rimStyle', value: 'five-spoke' } },
  'part.previewKey': { input: { key: 'lights.headlampShape', value: 'round' } },
  'part.preview': { input: { key: 'lights.headlampShape', value: 'round' } },
  'recipe.randomize': { input: { seed: 'cmd', owner: 'lights' } },
  'recipe.import': { input: 'EXPORTED_JSON' },
  'preset.list': { input: { familyId: 'ground.car' } },
  'preset.apply': { input: { presetId: 'car.eletrico-urbano' } },
  'preset.preview': { input: { presetId: 'car.hot-hatch' } },
  'asset.inspect': {},
  'asset.getParts': { input: { tag: 'wheel' } },
  'asset.getPivots': { input: { role: 'wheel-steer' } },
  'asset.getSockets': { input: { kind: 'lamp' } },
  'asset.getInspectionAreas': {},
  'session.inspect': { input: { areaId: 'hood' } },
  'asset.export': { input: { format: 'glb' } },
  'session.getState': {},
  'pose.get': {},
  'pose.set': { input: { pose: { pivots: { 'door.front.left': 60, 'wheel.front.left.steer': -20 }, lights: { 'high-beam': true }, wheelsSpinning: true } } },
  'pose.reset': {},
  'physics.describe': {},
  'physics.dyno': { input: { mode: 'zero-to-hundred' } },
  'session.setViewport': { input: { viewport: { showGrid: false, background: 'studio-dark', autoRotate: true } } },
  'drive.pause': { prepare: (agent) => void agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } }), input: { paused: true } },
  'drive.exit': { prepare: (agent) => void agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } }) },
  'session.resetParameters': { prepare: (agent) => void agent.registry.dispatch('part.select', { key: 'wheels.rimStyle', value: 'mesh' }) },
  'session.undo': { prepare: (agent) => void agent.registry.dispatch('recipe.patch', { seed: 'undo-me' }) },
  'session.redo': {
    prepare: (agent) => {
      agent.registry.dispatch('recipe.patch', { seed: 'redo-me' });
      agent.registry.dispatch('session.undo');
    },
  },
};

const FAILURE: Readonly<Record<string, unknown>> = {
  'family.describe': { familyId: 'air.plane' },
  'recipe.create': { familyId: 'ground.car', lod: 7 },
  'recipe.validate': { recipe: { generatorId: 'ground.car', parameters: { 'car.lengthMeters': 99 } } },
  'recipe.patch': { parameters: { 'car.lengthMeters': 99 } },
  'part.listChoices': { key: 'car.lengthMeters' },
  'part.select': { key: 'wheels.rimStyle', value: 'square' },
  'part.previewKey': { key: 'wheels.rimStyle', value: 'square' },
  'part.preview': { key: 'base.palette', value: 'racing' },
  'recipe.randomize': { owner: 'rotor-set' },
  'recipe.import': { json: '{ not json' },
  'preset.list': { familyId: 'space.starship' },
  'preset.apply': { presetId: 'car.nope' },
  'preset.preview': { presetId: 'car.nope' },
  'physics.describe': { presetId: 'car.nope' },
  'physics.dyno': { mode: 'x' },
  'session.setViewport': { viewport: { showGrid: 'sim' } },
  // Outside the drive game there is nothing to pause.
  'drive.pause': { paused: true },
  'drive.exit': undefined,
  'pose.set': { pose: { pivots: { 'door.front.left': 120 }, lights: { hazard: true } } },
  'asset.getParts': { tag: 42 },
  'asset.getPivots': { role: 7 },
  'asset.getSockets': { kind: false },
  'asset.getInspectionAreas': 42,
  'session.inspect': { areaId: 'area-que-nao-existe' },
  'asset.export': { format: 'fbx' },
  'session.undo': undefined,
  'session.redo': undefined,
};

/** Commands without input cannot fail by input; their error path is the registry's unknown-command guard. */
const NO_INPUT = new Set(['catalog.list', 'asset.inspect', 'session.getState', 'session.resetParameters', 'pose.get', 'pose.reset']);

describe('command registry', () => {
  const names = createStudioAgent().registry.list().map((command) => command.name);

  it('covers every registered command in the success and failure tables', () => {
    for (const name of names) {
      assert.ok(name in SUCCESS, `missing success case for ${name}`);
      assert.ok(name in FAILURE || NO_INPUT.has(name), `missing failure case for ${name}`);
    }
  });

  for (const name of names) {
    it(`${name}: succeeds with valid input`, () => {
      const agent = createStudioAgent();
      const spec = SUCCESS[name] ?? {};
      spec.prepare?.(agent);
      let input = spec.input;
      if (input === 'CURRENT_RECIPE') input = { recipe: agent.getSnapshot().recipe };
      if (input === 'EXPORTED_JSON') input = { json: agent.registry.dispatch<ExportPayload>('asset.export', { format: 'json' }).data?.text };
      const result = agent.registry.dispatch(name, input);
      assert.equal(result.ok, true, `${name}: ${JSON.stringify(result.diagnostics)}`);
      assert.notEqual(result.data, null);
    });

    it(`${name}: fails with a didactic diagnostic and keeps the last valid asset`, () => {
      const agent = createStudioAgent();
      const before = agent.getSnapshot();
      const result = NO_INPUT.has(name) ? agent.registry.dispatch(`${name}.missing`) : agent.registry.dispatch(name, FAILURE[name]);
      assert.equal(result.ok, false);
      assert.ok(result.diagnostics.length > 0 && result.diagnostics.every((d) => d.message.length > 0));
      assert.equal(agent.getSnapshot().revision, before.revision);
      assert.equal(agent.getSnapshot().asset, before.asset);
    });
  }

  it('pose.set never touches the recipe or history, and drops pivots the next asset no longer has', () => {
    const agent = createStudioAgent();
    // These are about the commands, so they start from the neutral base car, not the studio's initial car.
    agent.registry.dispatch('preset.apply', { presetId: 'car.base' });
    const before = agent.getSnapshot();
    assert.ok(agent.registry.dispatch('pose.set', { pose: { pivots: { 'door.rear.left': 50, hatch: 80 }, lights: { 'indicator-left': true } } }).ok);
    const posed = agent.getSnapshot();
    assert.equal(posed.recipe, before.recipe);
    assert.equal(posed.canUndo, before.canUndo);
    assert.deepEqual(posed.pose.pivots, { 'door.rear.left': 50, hatch: 80 });
    assert.ok(agent.registry.dispatch('part.select', { key: 'car.doorCount', value: '3' }).ok);
    assert.deepEqual(agent.getSnapshot().pose.pivots, { hatch: 80 }, 'a 3-door hatch has no rear door pivot');
    assert.equal(agent.getSnapshot().pose.lights['indicator-left'], true);
  });

  it('applies family couplings on every edit: a sedan cannot keep an odd door count (ADR-11)', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.bodyStyle': 'sedan' } }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.doorCount'], '4');
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.bodyStyle': 'hatch', 'car.doorCount': '2' } }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['car.doorCount'], '3');
  });

  it('session.setViewport never touches the recipe or the undo history, and rejects unknown settings', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    assert.deepEqual(
      [before.viewport.cameraProjection, before.viewport.navigationTool, before.viewport.showChrome, before.viewport.theme, before.viewport.showPreviewPane],
      ['perspective', 'orbit', true, 'light', true],
    );
    assert.ok(
      agent.registry.dispatch('session.setViewport', {
        viewport: {
          showWireframe: true,
          background: 'warm-atelier',
          cameraProjection: 'orthographic',
          navigationTool: 'pan',
          showChrome: false,
          theme: 'dark',
        },
      }).ok,
    );
    const after = agent.getSnapshot();
    assert.equal(after.viewport.showWireframe, true);
    assert.equal(after.viewport.background, 'warm-atelier');
    assert.equal(after.viewport.cameraProjection, 'orthographic');
    assert.equal(after.viewport.navigationTool, 'pan');
    assert.equal(after.viewport.showChrome, false);
    assert.equal(after.viewport.theme, 'dark');
    assert.equal(after.recipe, before.recipe);
    assert.equal(after.canUndo, false);
    for (const bad of [
      { viewport: { nope: true } },
      { viewport: { background: 'neon' } },
      { viewport: { cameraProjection: 'isometric' } },
      { viewport: { navigationTool: 'zoom' } },
      { viewport: { showChrome: 'nao' } },
      { viewport: { theme: 'sepia' } },
      { viewport: 'x' },
    ]) {
      const rejected = agent.registry.dispatch('session.setViewport', bad);
      assert.equal(rejected.ok, false);
      assert.ok(rejected.diagnostics.every((d) => d.message.length > 0));
    }
    assert.deepEqual(agent.getSnapshot().viewport, after.viewport);
  });

  it('session.setViewport turns the engine sound on and off and sets its volume, and rejects values it cannot play', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    assert.equal(before.viewport.engineSoundEnabled, true);
    assert.ok(before.viewport.engineSoundVolume > 0 && before.viewport.engineSoundVolume <= 1);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { engineSoundEnabled: false, engineSoundVolume: 0.25 } }).ok);
    const after = agent.getSnapshot();
    assert.equal(after.viewport.engineSoundEnabled, false);
    assert.equal(after.viewport.engineSoundVolume, 0.25);
    assert.equal(after.recipe, before.recipe);
    assert.equal(after.canUndo, false);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { engineSoundVolume: 0 } }).ok);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { engineSoundVolume: 1 } }).ok);
    for (const bad of [
      { viewport: { engineSoundEnabled: 'sim' } },
      { viewport: { engineSoundVolume: '0.5' } },
      { viewport: { engineSoundVolume: -0.1 } },
      { viewport: { engineSoundVolume: 1.5 } },
      { viewport: { engineSoundVolume: Number.NaN } },
    ]) {
      const rejected = agent.registry.dispatch('session.setViewport', bad);
      assert.equal(rejected.ok, false);
      assert.ok(rejected.diagnostics.every((diagnostic) => diagnostic.message.length > 0));
    }
    assert.equal(agent.getSnapshot().viewport.engineSoundVolume, 1);
  });

  it('part.select picks the engine layout, undoably, and rejects a layout that does not exist', () => {
    const agent = createStudioAgent();
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.engineLayout'], 'i4');
    assert.ok(agent.registry.dispatch('part.select', { key: 'powertrain.engineLayout', value: 'v8-flat-plane' }).ok);
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.engineLayout'], 'v8-flat-plane');
    assert.equal(agent.getSnapshot().canUndo, true);
    const rejected = agent.registry.dispatch('part.select', { key: 'powertrain.engineLayout', value: 'w16' });
    assert.equal(rejected.ok, false);
    assert.ok(rejected.diagnostics.every((diagnostic) => diagnostic.message.length > 0));
    assert.equal(agent.getSnapshot().recipe.parameters['powertrain.engineLayout'], 'v8-flat-plane');
  });

  it('session.resetParameters restores unlocked parameters, keeps locked ones, seed and LOD', () => {
    const agent = createStudioAgent();
    agent.registry.dispatch('recipe.patch', { seed: 'keep-me', lod: 2, parameters: { 'car.lengthMeters': 4.2, 'wheels.rimStyle': 'mesh' }, lockedParameters: ['car.lengthMeters'] });
    assert.ok(agent.registry.dispatch('session.resetParameters').ok);
    const recipe = agent.getSnapshot().recipe;
    assert.equal(recipe.parameters['car.lengthMeters'], 4.2);
    assert.equal(recipe.parameters['wheels.rimStyle'], 'split-spoke', 'the initial car (Evolution) rims, not the schema default');
    assert.equal(recipe.seed, 'keep-me');
    assert.equal(recipe.lod, 2);
  });

  it('session.resetParameters goes back to the initial car from any other car', () => {
    const agent = createStudioAgent();
    agent.registry.dispatch('preset.apply', { presetId: 'car.picape-trabalho' });
    assert.equal(agent.getSnapshot().recipe.parameters['car.bodyStyle'], 'pickup');
    assert.ok(agent.registry.dispatch('session.resetParameters').ok);
    const { recipe } = agent.getSnapshot();
    assert.equal(recipe.presetId, 'car.evo-sedan');
    assert.deepEqual([recipe.parameters['car.bodyStyle'], recipe.parameters['car.spoiler'], recipe.parameters['base.dirt']], ['sedan', 'gt-wing', 0]);
  });

  it('preset.apply refuses a preset in calibration and leaves the recipe as it was; preset.list still shows it, marked', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot().recipe;
    const result = agent.registry.dispatch('preset.apply', { presetId: 'car.fusca' });
    assert.equal(result.ok, false);
    assert.equal(result.diagnostics[0]?.path, 'presetId');
    assert.deepEqual(agent.getSnapshot().recipe, before);
    const listed = agent.registry.dispatch<{ presets: readonly { id: string; calibrating?: boolean }[] }>('preset.list').data?.presets ?? [];
    assert.deepEqual(
      listed.filter((preset) => preset.calibrating).map((preset) => preset.id).sort(),
      ['car.fusca', 'car.gol-bolinha', 'car.ka-classico', 'car.mini-classico', 'car.peugeot-205', 'car.peugeot-206'],
    );
  });

  it('part.select is the same as recipe.patch on that key and is undoable', () => {
    const agent = createStudioAgent();
    // These are about the commands, so they start from the neutral base car, not the studio's initial car.
    agent.registry.dispatch('preset.apply', { presetId: 'car.base' });
    agent.registry.dispatch('part.select', { key: 'lights.headlampShape', value: 'twin-round' });
    assert.equal(agent.getSnapshot().recipe.parameters['lights.headlampShape'], 'twin-round');
    agent.registry.dispatch('session.undo');
    assert.equal(agent.getSnapshot().recipe.parameters['lights.headlampShape'], 'rectangular');
  });

  it('recipe.randomize with an explicit seed is deterministic: same seed, same draw, in any session', () => {
    const draw = (seed: string): { seed: string; parameters: unknown } => {
      const agent = createStudioAgent();
      assert.ok(agent.registry.dispatch('recipe.randomize', { seed }).ok);
      const { recipe } = agent.getSnapshot();
      return { seed: recipe.seed, parameters: recipe.parameters };
    };
    const first = draw('explicit-seed');
    assert.equal(first.seed, 'explicit-seed');
    assert.deepEqual(draw('explicit-seed'), first);
    assert.notDeepEqual(draw('another-seed').parameters, first.parameters);
  });

  it('recipe.randomize without a seed derives the next one per session: reproducible after a reload, different on each call', () => {
    const run = (): string[] => {
      const agent = createStudioAgent();
      return [1, 2].map(() => {
        assert.ok(agent.registry.dispatch('recipe.randomize', {}).ok);
        return agent.getSnapshot().recipe.seed;
      });
    };
    const [first, second] = run();
    assert.notEqual(first, second);
    assert.deepEqual(run(), [first, second], 'documented: the derived sequence restarts with the session, which is why the UI sends its own seed');
  });

  it('recipe.randomize rejects an invalid explicit seed and keeps the last valid asset', () => {
    for (const seed of ['', ' padded', 'x'.repeat(129)]) {
      const agent = createStudioAgent();
      const before = agent.getSnapshot();
      const result = agent.registry.dispatch('recipe.randomize', { seed });
      assert.equal(result.ok, false, JSON.stringify(seed));
      assert.ok(result.diagnostics.every((d) => d.message.length > 0));
      assert.equal(agent.getSnapshot().asset, before.asset);
      assert.equal(agent.getSnapshot().recipe.seed, before.recipe.seed);
    }
  });

  it('part.preview returns only the parts tagged for the card and a key equal to part.previewKey', () => {
    const agent = createStudioAgent();
    const preview = agent.registry.dispatch<PartPreview>('part.preview', { key: 'wheels.rimStyle', value: 'mesh' });
    const key = agent.registry.dispatch<{ cacheKey: string }>('part.previewKey', { key: 'wheels.rimStyle', value: 'mesh' });
    assert.ok(preview.data && preview.data.parts.length === 16 && preview.data.parts.every((part) => part.tags.includes('wheel')));
    assert.equal(preview.data.cacheKey, key.data?.cacheKey);
    const otherLamp = agent.registry.dispatch<{ cacheKey: string }>('part.previewKey', { key: 'wheels.rimStyle', value: 'mesh' });
    agent.registry.dispatch('part.select', { key: 'lights.headlampShape', value: 'round' });
    const afterLights = agent.registry.dispatch<{ cacheKey: string }>('part.previewKey', { key: 'wheels.rimStyle', value: 'mesh' });
    assert.equal(afterLights.data?.cacheKey, otherLamp.data?.cacheKey, 'a lights change must not invalidate wheel thumbnails');
  });
});
