// Pure derivation of tire friction, rolling resistance and radius (docs/PHYSICS_PLAN.md, Fase 3;
// docs/vehicles/modules/wheel-set.md, "Extensão (ADR-21)"). Knows no family: the tread pattern and the radius enter as inputs.
// Capability modules never import this file (ADR-01).
import type { TreadPattern } from '../modules/wheel-set';
import type { ProvenanceLabel } from './mass';

export interface TireTreadSpec {
  readonly frictionCoefficient: number;
  readonly rollingResistanceCoefficient: number;
}

// design-range, dossier gap 3 (open, does not block): only `street` has an outside band (mu 1.0–1.15, Crr 0.012–0.015);
// the other rows are our own proposal. shortcut: Crr igual em todas as linhas, trocar quando houver fonte por banda.
const ROLLING_RESISTANCE_COEFFICIENT = 0.013;

/** One row per `wheels.treadPattern` value: a new pattern is a new row, with no change in the logic. */
export const TIRE_TREAD_SPECS: Readonly<Record<TreadPattern, TireTreadSpec>> = {
  'all-terrain': { frictionCoefficient: 0.9, rollingResistanceCoefficient: ROLLING_RESISTANCE_COEFFICIENT },
  street: { frictionCoefficient: 1.05, rollingResistanceCoefficient: ROLLING_RESISTANCE_COEFFICIENT },
  'semi-slick': { frictionCoefficient: 1.2, rollingResistanceCoefficient: ROLLING_RESISTANCE_COEFFICIENT },
  slick: { frictionCoefficient: 1.4, rollingResistanceCoefficient: ROLLING_RESISTANCE_COEFFICIENT },
};

export interface DeriveTireInput {
  readonly treadPattern: TreadPattern;
  /** Same number the wheel mesh is built from (`computeWheelDimensions(...).tireRadius`), never measured from the mesh. */
  readonly tireRadiusMeters: number;
}

export interface DerivedTire {
  readonly frictionCoefficient: number;
  readonly rollingResistanceCoefficient: number;
  readonly radiusMeters: number;
  readonly provenance: Readonly<Record<string, ProvenanceLabel>>;
}

export function deriveTire(input: DeriveTireInput): DerivedTire {
  if (!Number.isFinite(input.tireRadiusMeters) || input.tireRadiusMeters <= 0) {
    throw new RangeError('Tire radius must be positive.');
  }
  const spec = TIRE_TREAD_SPECS[input.treadPattern];
  return {
    frictionCoefficient: spec.frictionCoefficient,
    rollingResistanceCoefficient: spec.rollingResistanceCoefficient,
    radiusMeters: input.tireRadiusMeters,
    provenance: { frictionCoefficient: 'design-range', rollingResistanceCoefficient: 'design-range', radiusMeters: 'derived' },
  };
}
