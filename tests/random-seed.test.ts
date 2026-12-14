// The UI draws its own entropy for "randomize" (never the per-session derived counter), so reloading the page
// does not replay the same draws. The command itself stays deterministic for an explicit seed (tests/commands.test.ts).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { createMulberry32, generateNextDeterministicSeed } from '../src/core/random/prng';
import { DEFAULT_SEED, MAX_SEED_LENGTH, validateSeed } from '../src/model/assets/seed';
import { CAR_FAMILY_ID } from '../src/model/families/ground/car';
import { findPreset, INITIAL_PRESET_ID, listPresetsForFamily } from '../src/model/presets';
import { createRandomSeed, dispatchRandomize, type RandomFill } from '../src/ui/random-seed';

const fixedFill = (...bytes: number[]): RandomFill => (buffer) => buffer.set(bytes.slice(0, buffer.length));

/** Deterministic entropy stub, so the "distinct in N draws" check can never flake. */
const stubEntropy = (initial: number): RandomFill => {
  const rng = createMulberry32(initial);
  return (buffer) => {
    for (let i = 0; i < buffer.length; i += 1) buffer[i] = Math.floor(rng.nextFloat() * 256);
  };
};

describe('createRandomSeed', () => {
  it('is readable (seed- plus 8 hex digits) and always valid for validateSeed', () => {
    assert.equal(createRandomSeed(fixedFill(0x1a, 0x2b, 0x3c, 0x4d)), 'seed-1a2b3c4d');
    assert.equal(createRandomSeed(fixedFill(0, 0, 0, 0)), 'seed-00000000');
    for (const seed of [createRandomSeed(fixedFill(255, 255, 255, 255)), ...Array.from({ length: 50 }, () => createRandomSeed())]) {
      assert.match(seed, /^seed-[0-9a-f]{8}$/);
      assert.equal(validateSeed(seed), null);
      assert.ok(seed.length <= MAX_SEED_LENGTH);
    }
  });

  it('is distinct across many draws', () => {
    const fill = stubEntropy(7);
    const seeds = new Set(Array.from({ length: 1000 }, () => createRandomSeed(fill)));
    assert.equal(seeds.size, 1000);
  });

  it('uses crypto.getRandomValues by default: independent draws differ', () => {
    const seeds = new Set(Array.from({ length: 32 }, () => createRandomSeed()));
    assert.equal(seeds.size, 32);
  });
});

describe('dispatchRandomize', () => {
  const draw = (fill: RandomFill, calls = 1): { seeds: string[]; parameters: unknown } => {
    const agent = createStudioAgent();
    const seeds: string[] = [];
    for (let i = 0; i < calls; i += 1) {
      assert.ok(dispatchRandomize(agent.registry, {}, fill).ok);
      seeds.push(agent.getSnapshot().recipe.seed);
    }
    return { seeds, parameters: agent.getSnapshot().recipe.parameters };
  };

  it('two fresh sessions (a page reload) draw different seeds and different cars', () => {
    const first = draw(stubEntropy(1));
    const reloaded = draw(stubEntropy(2));
    assert.notEqual(first.seeds[0], reloaded.seeds[0]);
    assert.notDeepEqual(first.parameters, reloaded.parameters);
  });

  it('never falls back to the per-session derived counter', () => {
    const { seeds } = draw(stubEntropy(3), 3);
    const derived = [1, 2, 3].map((counter) => generateNextDeterministicSeed(DEFAULT_SEED, counter));
    for (const seed of seeds) assert.ok(!derived.includes(seed), `${seed} came from the derived counter`);
    assert.equal(new Set(seeds).size, 3, 'consecutive clicks draw different seeds');
  });

  it('stays reproducible for the same entropy, because the command itself is deterministic', () => {
    assert.deepEqual(draw(fixedFill(9, 8, 7, 6)), draw(fixedFill(9, 8, 7, 6)));
  });

  it('only the randomize buttons draw entropy: a new session and every preset keep their own seed', () => {
    const agent = createStudioAgent();
    const initialSeed = findPreset(INITIAL_PRESET_ID)?.seed;
    assert.ok(initialSeed);
    assert.equal(agent.getSnapshot().recipe.seed, initialSeed, 'the initial car keeps its own seed at boot');
    assert.ok(dispatchRandomize(agent.registry, {}, stubEntropy(5)).ok);
    assert.notEqual(agent.getSnapshot().recipe.seed, initialSeed);
    const presets = listPresetsForFamily(CAR_FAMILY_ID);
    assert.ok(presets.length > 0);
    for (const preset of presets.filter((candidate) => !candidate.calibrating)) {
      assert.ok(agent.registry.dispatch('preset.apply', { presetId: preset.id }).ok, preset.id);
      const { recipe } = agent.getSnapshot();
      assert.equal(recipe.seed, preset.seed, `${preset.id} keeps its own seed after a randomize`);
      assert.equal(recipe.presetId, preset.id);
    }
  });

  it('forwards the group/owner scope to the command, which still validates it', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    assert.ok(dispatchRandomize(agent.registry, { owner: 'lights' }, stubEntropy(4)).ok);
    assert.notEqual(agent.getSnapshot().recipe.seed, before.recipe.seed);
    const failed = createStudioAgent();
    const untouched = failed.getSnapshot();
    assert.equal(dispatchRandomize(failed.registry, { owner: 'rotor-set' }, stubEntropy(4)).ok, false);
    assert.equal(failed.getSnapshot().asset, untouched.asset);
  });
});
