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

/**
 * Cross-section of the dome cabin (ERA_DOMED_FASTBACK_SEDAN, the Beetle), fitted to the front view of the 1967 blueprint
 * (docs/research/referencias/fusca.md §5): nearly plain sides and a roof that is half an ellipse across the car, so the
 * cant-rail corner is 0,12 m tall and 0,48 m wide (meters; within 42 mm of the blueprint, glass top at 1,36 m as on the
 * real car), and a 15 mm shoulder so the glass stands on the body side, not on a shelf.
 */
export const DOMED_CABIN_SECTION = { cornerHeight: 0.12, cornerWidth: 0.48, shoulderRadius: 0.015 } as const;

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
