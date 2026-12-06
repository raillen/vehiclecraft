// Fresh, unpredictable seeds for the UI's "randomize" buttons. `recipe.randomize` stays deterministic for a given
// `seed` (agents and tests rely on it); only this UI layer draws entropy, so a page reload never replays the same
// sequence of draws. The entropy source is injected, so the logic is testable without a DOM.
// Scope: ONLY the randomize buttons draw entropy. A new session and `preset.apply` keep their own seed
// (DEFAULT_SEED / `preset.seed`), so opening a preset or the default car stays reproducible (tests/random-seed.test.ts).
import type { CommandRegistry, CommandResult } from '../core/agent-api';

/** Fills the buffer with random bytes; `crypto.getRandomValues` in the browser, a stub in tests. */
export type RandomFill = (bytes: Uint8Array<ArrayBuffer>) => void;

const SEED_PREFIX = 'seed-';
const SEED_BYTES = 4;

const browserFill: RandomFill = (bytes) => {
  crypto.getRandomValues(bytes);
};

/** `seed-1a2b3c4d`: same readable shape as the derived seeds, 8 hex digits, always valid for `validateSeed`. */
export function createRandomSeed(fill: RandomFill = browserFill): string {
  const bytes = new Uint8Array(SEED_BYTES);
  fill(bytes);
  return SEED_PREFIX + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Every UI randomize button goes through here, so none falls back to the per-session derived counter. */
export function dispatchRandomize(
  registry: CommandRegistry,
  scope: { readonly group?: string; readonly owner?: string } = {},
  fill: RandomFill = browserFill,
): CommandResult {
  return registry.dispatch('recipe.randomize', { ...scope, seed: createRandomSeed(fill) });
}
