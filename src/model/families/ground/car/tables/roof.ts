// Era-dependent roof numbers of the car (Fase 1.3 of IMPLEMENTATION_PLAN, CC-07), keyed by CarEra so the compiler
// demands a row per era. Origin: literals that sat inline in layout.ts / profile.ts / sections.ts before Fase 1.3,
// calibrated by eye against references (no blueprint measurement); moving them changed no number.
import type { CarEra } from '../archetypes';

/** Plan-view radius (meters) of the roof corners seen from above: boxy 80s roofs are nearly rectangular. */
export const ERA_ROOF_CORNER: Readonly<Record<CarEra, number>> = {
  sixties: 0.1,
  eighties: 0.054,
  nineties: 0.094,
  'two-thousands': 0.084,
  modern: 0.078,
};

/** Eighties roofs are flat slabs; the rest keep the full fall. Multiplier (unitless) of the roof's rear drop ratio. */
export const ERA_REAR_DROP_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.2,
  eighties: 0.6,
  nineties: 1,
  'two-thousands': 1,
  modern: 1,
};

/** Era multiplier (unitless) of how much the roof corners drop below the roof line (sections.ts `roofCornerHeights`). */
export const ERA_ROOF_CORNER_DROP_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.2,
  eighties: 0.42,
  nineties: 1.0,
  'two-thousands': 1.05,
  modern: 1.2,
};

/** Era multiplier (unitless) of the header/rear fillet radius of the roof (sections.ts `roofFilletRadii`). */
export const ERA_ROOF_FILLET_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.25,
  eighties: 0.45,
  nineties: 1.0,
  'two-thousands': 1.0,
  modern: 1.05,
};
