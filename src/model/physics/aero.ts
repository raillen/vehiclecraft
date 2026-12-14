// Drag-coefficient estimator v1 (dossier Appendix D.2; docs/PHYSICS_PLAN.md, Fase 4a). Pure and family-free:
// `Cd = base + sum of contributions`, rounded to two decimals with a fixed uncertainty. The family picks the base and
// the contributions from its parameters (src/model/families/ground/car/aero.ts); this file only adds, rounds and measures the area.
// The estimate is design feedback (compare recipes, flag absurd values), not a measurement: Cd is shown with 2 decimals plus uncertainty, never 3.
import type { ProvenanceLabel } from './mass';

/** Frontal area is about 85 % of width x height (dossier D.2, checked on one car: the VW Golf, 2.21 m² published). shortcut: project the mesh instead when more cars are checked. */
export const FRONTAL_AREA_FACTOR = 0.85;

/** Mean absolute error of the v1 estimator against nine real anchors (dossier D.2). */
export const DRAG_COEFFICIENT_UNCERTAINTY = 0.02;

const DRAG_COEFFICIENT_DECIMAL_SCALE = 100;

interface DragSource {
  readonly id: string;
  readonly label: string;
  readonly provenance: ProvenanceLabel;
}

export interface DragBase extends DragSource {
  readonly dragCoefficient: number;
}

export interface DragContribution extends DragSource {
  readonly deltaDragCoefficient: number;
}

/** Underbody angle (diffuser, rear ramp) to drag change: IATS 2013, 2D CFD, angle measured from the horizontal. */
const ANGLE_DELTA_CURVE_POINTS: readonly (readonly [angleDegrees: number, deltaDragCoefficient: number])[] = [
  [0, 0],
  [3, -0.001],
  [6, -0.002],
  [9, 0.013],
  [12, 0.016],
  [15, 0.016],
];

/** Below 0° the curve has no data: a placeholder of +0.001 per degree (`design-range`). Above 15° it stays at the last value. */
const NEGATIVE_ANGLE_DELTA_PER_DEGREE = 0.001;

/** Above 15° the curve stays at its last value (the diffuser stalls). */
const MAXIMUM_ANGLE_DELTA_DRAG_COEFFICIENT = 0.016;

/** Piecewise-linear drag change for a diffuser or rear-ramp angle. */
export function deriveAngleDeltaDragCoefficient(angleDegrees: number): number {
  if (angleDegrees < 0) return NEGATIVE_ANGLE_DELTA_PER_DEGREE * -angleDegrees;
  for (let index = 1; index < ANGLE_DELTA_CURVE_POINTS.length; index += 1) {
    const lower = ANGLE_DELTA_CURVE_POINTS[index - 1];
    const upper = ANGLE_DELTA_CURVE_POINTS[index];
    if (!lower || !upper || angleDegrees > upper[0]) continue;
    return lower[1] + ((upper[1] - lower[1]) * (angleDegrees - lower[0])) / (upper[0] - lower[0]);
  }
  return MAXIMUM_ANGLE_DELTA_DRAG_COEFFICIENT;
}

export function deriveFrontalAreaSquareMeters(widthMeters: number, heightMeters: number): number {
  return FRONTAL_AREA_FACTOR * widthMeters * heightMeters;
}

export interface DragEstimateInput {
  readonly base: DragBase;
  readonly contributions: readonly DragContribution[];
  readonly widthMeters: number;
  readonly heightMeters: number;
}

export interface DragEstimate {
  /** Two decimals. */
  readonly dragCoefficient: number;
  readonly uncertainty: number;
  readonly frontalAreaSquareMeters: number;
  /** Cd x A, computed from the rounded Cd so what is shown multiplies to what is used. */
  readonly dragAreaSquareMeters: number;
  readonly basis: DragBase;
  readonly contributions: readonly DragContribution[];
}

export function estimateDragCoefficient(input: DragEstimateInput): DragEstimate {
  const unroundedDragCoefficient = input.contributions.reduce((sum, contribution) => sum + contribution.deltaDragCoefficient, input.base.dragCoefficient);
  const dragCoefficient = Math.round(unroundedDragCoefficient * DRAG_COEFFICIENT_DECIMAL_SCALE) / DRAG_COEFFICIENT_DECIMAL_SCALE;
  const frontalAreaSquareMeters = deriveFrontalAreaSquareMeters(input.widthMeters, input.heightMeters);
  return {
    dragCoefficient,
    uncertainty: DRAG_COEFFICIENT_UNCERTAINTY,
    frontalAreaSquareMeters,
    dragAreaSquareMeters: dragCoefficient * frontalAreaSquareMeters,
    basis: input.base,
    contributions: input.contributions,
  };
}
