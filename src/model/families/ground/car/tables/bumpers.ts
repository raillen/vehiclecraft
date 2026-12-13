// Era- and shape-dependent bumper dimensions of the car (Fase 1.3 of IMPLEMENTATION_PLAN, CC-07), keyed by closed unions
// so the compiler demands a row per era or nose shape. Origin: literals that sat inline in sections.ts and
// details/bumpers.ts, rear.ts before Fase 1.3, calibrated by eye against references (no blueprint measurement);
// moving them changed no number.
import type { CarEra } from '../archetypes';
import type { NoseShape } from './types';

/** How far (meters) the bumper face stands proud of the body's nose/tail plane on the usual cars. */
export const BUMPER_PROUD = 0.018;

/** Front bumper height (meters) per era, before the nose-shape and roof-height scales: bumpers grew taller. */
export const ERA_BUMPER_HEIGHT_FRONT: Readonly<Record<CarEra, number>> = {
  sixties: 0.11,
  eighties: 0.17,
  nineties: 0.22,
  'two-thousands': 0.27,
  modern: 0.3,
};

/** Rear bumper height (meters) per era, before the nose-shape and roof-height scales. */
export const ERA_BUMPER_HEIGHT_REAR: Readonly<Record<CarEra, number>> = {
  sixties: 0.11,
  eighties: 0.17,
  nineties: 0.21,
  'two-thousands': 0.25,
  modern: 0.27,
};

/** Multiplier (unitless) of the bumper height by nose shape: vintage and aero noses carry slimmer bumpers. */
export const NOSE_BUMPER_HEIGHT_SCALE: Readonly<Record<NoseShape, number>> = {
  rounded: 1,
  domed: 0.8,
  wedge: 1,
  boxy: 0.9,
  'aero-formula': 0.7,
  'vintage-brass': 0.8,
};

/** Front bumper face offset (meters) ahead of the nose plane: 80s impact bumpers stand prouder. */
export const ERA_BUMPER_FRONT_OFFSET: Readonly<Record<CarEra, number>> = {
  sixties: 0.03,
  eighties: 0.023,
  nineties: BUMPER_PROUD,
  'two-thousands': BUMPER_PROUD,
  modern: BUMPER_PROUD,
};

/** Rear bumper face offset (meters) behind the tail plane. */
export const ERA_BUMPER_REAR_OFFSET: Readonly<Record<CarEra, number>> = {
  sixties: 0.028,
  eighties: 0.021,
  nineties: BUMPER_PROUD - 0.002,
  'two-thousands': BUMPER_PROUD - 0.002,
  modern: BUMPER_PROUD - 0.002,
};

/** Front plate face offset (meters) ahead of the nose plane, before the 1 mm seat. */
export const ERA_PLATE_FRONT_OFFSET: Readonly<Record<CarEra, number>> = {
  sixties: 0.032,
  eighties: 0.025,
  nineties: BUMPER_PROUD,
  'two-thousands': BUMPER_PROUD,
  modern: BUMPER_PROUD,
};

/** Half width of the lower air dam as a fraction (unitless) of the fascia half width: modern fascias open wider. */
export const ERA_DAM_WIDTH_FACTOR: Readonly<Record<CarEra, number>> = {
  sixties: 1.32,
  eighties: 1.32,
  nineties: 1.32,
  'two-thousands': 1.32,
  modern: 1.48,
};

/** Louver slats in the lower air dam (count, at full LOD): short 80s bumpers have room for two. */
export const ERA_DAM_SLAT_COUNT: Readonly<Record<CarEra, number>> = {
  sixties: 2,
  eighties: 2,
  nineties: 3,
  'two-thousands': 3,
  modern: 3,
};

/** Rear diffuser valance height (meters, before the bumper-height scale) of the usual cars. */
export const ERA_DIFFUSER_HEIGHT: Readonly<Record<CarEra, number>> = {
  sixties: 0.062,
  eighties: 0.062,
  nineties: 0.062,
  'two-thousands': 0.062,
  modern: 0.074,
};

/** Rear diffuser valance height (meters, before the bumper-height scale) of the tuner-splitter bumper style. */
export const TUNER_DIFFUSER_HEIGHT = 0.084;
