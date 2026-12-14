// Side-profile control points of the roof (ADR-13), as data: where the roof peaks along the car and how far it falls
// from the peak to the rear header. Pure: no geometry, only numbers the layout and the sections read.
import type { CarBodyStyle, CarEra } from './archetypes';
import { ERA_REAR_DROP_SCALE } from './tables/roof';
import type { RearShape } from './tables/types';

export type { RearShape };

export interface RoofProfilePoint {
  /** Roof apex, % of overall length measured from the nose (dossier Apêndice C.2 band midpoint). */
  readonly apexFraction: number;
  /** Fall from the apex to the rear header, as a fraction of the cabin height (belt → roof). */
  readonly rearDropRatio: number;
}

// shortcut: values are design bands (⚠️ in the dossier, no blueprint measured); calibrate against 1 blueprint per
// body style (Apêndice C.6 protocol) before treating them as fact.
export const ROOF_PROFILE: Readonly<Record<CarBodyStyle, Readonly<Record<RearShape, RoofProfilePoint>>>> = {
  hatch: {
    upright: { apexFraction: 0.46, rearDropRatio: 0.035 },
    sloped: { apexFraction: 0.46, rearDropRatio: 0.085 },
    kammback: { apexFraction: 0.46, rearDropRatio: 0.06 },
    fastback: { apexFraction: 0.44, rearDropRatio: 0.12 },
  },
  wagon: {
    upright: { apexFraction: 0.5, rearDropRatio: 0.03 },
    sloped: { apexFraction: 0.5, rearDropRatio: 0.03 },
    kammback: { apexFraction: 0.5, rearDropRatio: 0.03 },
    fastback: { apexFraction: 0.5, rearDropRatio: 0.03 },
  },
  suv: {
    upright: { apexFraction: 0.5, rearDropRatio: 0.03 },
    sloped: { apexFraction: 0.5, rearDropRatio: 0.06 },
    kammback: { apexFraction: 0.5, rearDropRatio: 0.05 },
    fastback: { apexFraction: 0.47, rearDropRatio: 0.1 },
  },
  sedan: {
    upright: { apexFraction: 0.48, rearDropRatio: 0.035 },
    sloped: { apexFraction: 0.47, rearDropRatio: 0.06 },
    kammback: { apexFraction: 0.48, rearDropRatio: 0.045 },
    fastback: { apexFraction: 0.45, rearDropRatio: 0.1 },
  },
  pickup: {
    upright: { apexFraction: 0.51, rearDropRatio: 0.025 },
    sloped: { apexFraction: 0.51, rearDropRatio: 0.025 },
    kammback: { apexFraction: 0.51, rearDropRatio: 0.025 },
    fastback: { apexFraction: 0.51, rearDropRatio: 0.025 },
  },
};

/**
 * Roof points that replace ROOF_PROFILE in one era. The 60s domed fastback (the Beetle) peaks at 55 % of the length and
 * keeps 6 % of the cabin height to the rear header, measured on the 1967–70 blueprint (docs/research/referencias/fusca.md).
 */
export const ERA_ROOF_PROFILE_OVERRIDES: Readonly<Partial<Record<CarEra, Partial<Record<CarBodyStyle, Partial<Record<RearShape, RoofProfilePoint>>>>>>> = {
  sixties: { sedan: { fastback: { apexFraction: 0.55, rearDropRatio: 0.05 } } },
};

export function roofProfilePoint(bodyStyle: CarBodyStyle, rearShape: RearShape, era: CarEra): RoofProfilePoint {
  return ERA_ROOF_PROFILE_OVERRIDES[era]?.[bodyStyle]?.[rearShape] ?? ROOF_PROFILE[bodyStyle][rearShape];
}

export interface RoofSpan {
  readonly zNose: number;
  readonly zTail: number;
  readonly zRoofFront: number;
  readonly zRoofRear: number;
}

/**
 * Apex z: the dossier band when the roof reaches it; otherwise just behind the windshield header, never inside the
 * header/rear fillets (each at most 22 % of the span or 0,121 m, sections.ts `roofFilletRadii`).
 */
export function roofApexZ(span: RoofSpan, point: RoofProfilePoint): number {
  const roof = Math.max(1e-4, span.zRoofFront - span.zRoofRear);
  const target = span.zNose - point.apexFraction * (span.zNose - span.zTail);
  const highest = span.zRoofFront - Math.max(0.12 * roof, Math.min(0.25 * roof, 0.15));
  const lowest = span.zRoofRear + 0.35 * roof;
  return Math.min(highest, Math.max(lowest, target));
}

export function roofRearDropRatio(point: RoofProfilePoint, era: CarEra, boxyUpright: boolean): number {
  return point.rearDropRatio * ERA_REAR_DROP_SCALE[era] * (boxyUpright ? 0.5 : 1);
}
