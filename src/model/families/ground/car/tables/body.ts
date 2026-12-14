// Era- and style-dependent body numbers of the car (Fase 1.3 of IMPLEMENTATION_PLAN, CC-07): every table is keyed by
// a closed union, so adding an era or a nose shape fails to compile until its row exists.
// Origin of all values: the literals that sat inline in layout.ts / build.ts before Fase 1.3, calibrated by eye against
// references while the car was built (no blueprint measurement); moving them changed no number.
import type { CarBodyStyle, CarEra } from '../archetypes';
import type { NoseShape, RearShape } from './types';

/**
 * Plan-view corner radius of the nose (meters, before the era scale). Modern cars round the front corners by
 * 0,30–0,45 m in plan (headlamps wrap into the fender); boxy and vintage noses stay nearly square.
 */
export const NOSE_CORNER_RADIUS: Readonly<Record<NoseShape, number>> = {
  rounded: 0.36,
  domed: 0.42,
  wedge: 0.3,
  boxy: 0.11,
  'aero-formula': 0.19,
  'vintage-brass': 0.04,
};

/**
 * Plan-view nose corner width as a fraction of the half width (unitless). Real fronts are bowed in plan: from above,
 * the fascia is a curve with only a short flat center (≈ grille width), not a flat wall with rounded corners.
 */
export const NOSE_CORNER_WIDTH_FRACTION: Readonly<Record<NoseShape, number>> = {
  rounded: 0.5,
  domed: 0.55,
  wedge: 0.46,
  boxy: 0.13,
  'aero-formula': 0.28,
  'vintage-brass': 0.05,
};

/**
 * Hood leading-edge drop below the beltline as a fraction of the total height (unitless). The hood of a two-box car is
 * almost flat: the nose top sits at ~58–64 % of the height on hatches and sedans (dossier Apêndice B.1/C.2),
 * i.e. 0,05–0,10 × H under a 0,62–0,66 × H beltline. A larger drop turns any body into a one-box van.
 */
export const HOOD_DROP_FRACTION: Readonly<Record<NoseShape, number>> = {
  rounded: 0.07,
  domed: 0.13,
  // Sports wedges still keep the nose top at ≥ 52 % of the height (coupé band of the dossier).
  wedge: 0.085,
  boxy: 0.035,
  'aero-formula': 0.15,
  'vintage-brass': 0.014,
};

/**
 * Side-view nose roll: horizontal reach (meters, before the era scale) of the curve that turns the hood into the
 * fascia. Together with NOSE_ROLL_DROP it forms a quarter ellipse, so the fascia leans back like a real front end
 * instead of a vertical wall under a sharp hood edge.
 */
export const NOSE_ROLL: Readonly<Record<NoseShape, number>> = {
  rounded: 0.2,
  domed: 0.3,
  wedge: 0.24,
  boxy: 0.05,
  'aero-formula': 0.11,
  'vintage-brass': 0.03,
};

/** Vertical drop (meters) of the nose roll, before the era scale and the fascia-height cap. */
export const NOSE_ROLL_DROP: Readonly<Record<NoseShape, number>> = {
  rounded: 0.15,
  domed: 0.2,
  wedge: 0.12,
  boxy: 0.045,
  'aero-formula': 0.08,
  'vintage-brass': 0.03,
};

/** Reach (meters, before the era scale) of the roll under the chin of the fascia. */
export const CHIN_ROLL: Readonly<Record<NoseShape, number>> = {
  rounded: 0.105,
  domed: 0.11,
  wedge: 0.085,
  boxy: 0.04,
  'aero-formula': 0.06,
  'vintage-brass': 0.03,
};

/**
 * Standard plan-view taper of the nose: fraction of the half width lost at the tip (unitless), quadratic from the
 * cowl. Wedges narrow the most, boxy and vintage fronts barely; the F1 nose is a long needle.
 */
export const NOSE_TAPER: Readonly<Record<NoseShape, number>> = {
  rounded: 0.034,
  domed: 0.05,
  wedge: 0.052,
  boxy: 0.012,
  'aero-formula': 0.24,
  'vintage-brass': 0.012,
};

/**
 * Shoulder radius (meters) of the body section where the side turns into the hood/deck. Era sets the surfacing:
 * crisp 80s edges, soft 90s, taut 2000s/modern shoulders. The greenhouse sits inboard of it (see greenhouseInset).
 */
export const ERA_SHOULDER_RADIUS: Readonly<Record<CarEra, number>> = {
  sixties: 0.075,
  eighties: 0.03,
  nineties: 0.052,
  'two-thousands': 0.058,
  modern: 0.064,
};

/** Era multiplier (unitless) of the plan-view nose corner radius and width: 80s noses are nearly square. */
export const ERA_CORNER_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.05,
  eighties: 0.45,
  nineties: 0.8,
  'two-thousands': 0.95,
  modern: 1.0,
};

/** Era multiplier (unitless) of the side-view roll of the nose and tail (reach, drop and chin). */
export const ERA_ROLL_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.1,
  eighties: 0.62,
  nineties: 1.0,
  'two-thousands': 0.95,
  modern: 0.92,
};

/**
 * Era floor and extra (meters) of the character crease: the crease is raised to `floor`, then `extra` is added, and
 * the sum is capped by MAX_CREASE_METERS. `null` keeps the crease the parameter asked for (90s surfaces stay as drawn).
 */
export const ERA_CREASE: Readonly<Record<CarEra, { readonly floor: number; readonly extra: number } | null>> = {
  sixties: null,
  eighties: { floor: 0.005, extra: 0 },
  nineties: null,
  'two-thousands': { floor: 0.004, extra: 0 },
  modern: { floor: 0.008, extra: 0.004 },
};

/**
 * Beltline rise (meters) added to the layout's `beltRiseDelta`, by era: shoulders rose through the decades. Boxy
 * classics and pickups use BELT_RISE_BOXY instead (the eighties row equals it, since every 80s car is a boxy classic).
 */
export const ERA_BELT_RISE: Readonly<Record<CarEra, number>> = {
  sixties: 0,
  eighties: 0.005,
  nineties: 0.024,
  'two-thousands': 0.04,
  modern: 0.054,
};

/** Beltline rise (meters) of boxy classics (boxy nose with upright rear, or any 80s car) and of pickups. */
export const BELT_RISE_BOXY = 0.005;

/**
 * Rear glass angle from vertical (degrees) and kammback vertical fraction (unitless) per body style × rear shape.
 * Sedan C pillars run 35–50° from the horizontal (40–55° from vertical); the old 56/66° described an extreme
 * fastback and stole ~0,2 m of roof (dossier Apêndice C.2).
 */
export const REAR_ANGLES: Readonly<Record<CarBodyStyle, Readonly<Record<RearShape, readonly [number, number]>>>> = {
  hatch: { upright: [14, 0], sloped: [46, 0], kammback: [36, 0.28], fastback: [66, 0] },
  wagon: { upright: [9, 0], sloped: [24, 0], kammback: [9, 0], fastback: [24, 0] },
  suv: { upright: [11, 0], sloped: [32, 0], kammback: [26, 0.24], fastback: [52, 0] },
  sedan: { upright: [48, 0], sloped: [58, 0], kammback: [48, 0], fastback: [64, 0] },
  pickup: { upright: [5, 0], sloped: [5, 0], kammback: [5, 0], fastback: [5, 0] },
};

/**
 * Rear-glass angles (degrees from vertical, vertical fraction) that replace REAR_ANGLES in one era (ADR-20): a 60s
 * notchback stands its back light almost upright (the Mini's ~20°), where later sedans lean it 40–55°.
 */
export const ERA_REAR_ANGLE_OVERRIDES: Readonly<
  Partial<Record<CarEra, Partial<Record<CarBodyStyle, Partial<Record<RearShape, readonly [number, number]>>>>>>
> = {
  // The Beetle's dome (13/12/2026): the roof ends over the rear window, ~22 % of the length ahead of the belt.
  sixties: { sedan: { upright: [22, 0], fastback: [59, 0] } },
};

/**
 * Eras whose fastback sedan is one dome from the roof to the tail (ADR-20, the Beetle): the rear ramp is a parabola
 * tangent to the roof instead of a flat back light, and the window sits on its flat top. Measured against the 1967–70
 * blueprint (docs/research/referencias/fusca.md): a parabola fits the rear within 24 mm.
 */
export const ERA_DOMED_FASTBACK_SEDAN: Readonly<Record<CarEra, boolean>> = {
  sixties: true,
  eighties: false,
  nineties: false,
  'two-thousands': false,
  modern: false,
};

/**
 * How far a fastback sedan's lid falls by the tail, as a fraction of the belt height above the floor (ADR-20): the lid
 * continues the rear glass and bends down, so the roof, the glass and the lid read as one dome (the Beetle's engine lid).
 */
export const FASTBACK_SEDAN_LID_DROP_RATIO = 0.5;

/**
 * Share (unitless) of the cabin's rear ramp, along the car, that a fastback sedan glazes from the roof down (ADR-20): the
 * Beetle's rear window is a small pane under the roof (64–74 % of the length), the dome below it is painted metal.
 */
export const FASTBACK_SEDAN_GLASS_SHARE = 0.5;

/** Era multiplier (unitless) of the sill radius: 80s sills are crisp. */
export const ERA_SILL_RADIUS_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.1,
  eighties: 0.72,
  nineties: 1,
  'two-thousands': 1,
  modern: 1,
};

/** Era multiplier (unitless) of the inward tuck of the lower side: boxy 80s sides stay vertical, modern ones tuck more. */
export const ERA_TUCK_SCALE: Readonly<Record<CarEra, number>> = {
  sixties: 1.1,
  eighties: 0.55,
  nineties: 1.0,
  'two-thousands': 1.0,
  modern: 1.1,
};
