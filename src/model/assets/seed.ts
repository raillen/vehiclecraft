import type { Diagnostic } from './contract';

export const MIN_SEED_LENGTH = 1;
export const MAX_SEED_LENGTH = 128;
export const DEFAULT_SEED = 'vehiclecraft-alpha-01';

export const REGRESSION_SEEDS: readonly string[] = [
  'alpha',
  'beta',
  'gamma',
  'delta',
  'epsilon',
] as const;

export function validateSeed(seed: unknown, path = 'seed'): Diagnostic | null {
  if (typeof seed !== 'string') {
    return {
      code: 'SEED_INVALID_TYPE',
      severity: 'error',
      path,
      message: 'A semente (seed) precisa ser um texto não vazio.',
      hint: 'Digite qualquer palavra ou código curto (ex.: "hatch-azul-01").',
    };
  }
  const trimmed = seed.trim();
  if (trimmed.length < MIN_SEED_LENGTH || trimmed.length > MAX_SEED_LENGTH) {
    return {
      code: 'SEED_INVALID_LENGTH',
      severity: 'error',
      path,
      message: `A semente precisa ter entre ${MIN_SEED_LENGTH} e ${MAX_SEED_LENGTH} caracteres.`,
      hint: 'Informe um texto curto sem deixar o campo vazio.',
    };
  }
  if (trimmed !== seed) {
    return {
      code: 'SEED_WHITESPACE_PADDING',
      severity: 'error',
      path,
      message: 'A semente não pode começar nem terminar com espaços em branco.',
      hint: 'Remova os espaços extras no início ou no final do texto da semente.',
    };
  }
  return null;
}

export function normalizeSeed(seed: string): string {
  const trimmed = seed.trim();
  if (trimmed.length === 0) {
    return DEFAULT_SEED;
  }
  return trimmed.slice(0, MAX_SEED_LENGTH);
}
