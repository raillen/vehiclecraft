// Pure derivation of tire friction, rolling resistance and radius (docs/PHYSICS_PLAN.md, Fase 3 and 4a;
// docs/vehicles/modules/wheel-set.md, "Extensão (ADR-21)"). Knows no family: the tread pattern and the radius enter as inputs.
// Capability modules never import this file (ADR-01).
import type { TreadPattern } from '../modules/wheel-set';
import type { ProvenanceLabel } from './mass';

export interface TireTreadSpec {
  readonly frictionCoefficient: number;
  readonly rollingResistanceCoefficient: number;
  readonly provenance: { readonly frictionCoefficient: ProvenanceLabel; readonly rollingResistanceCoefficient: ProvenanceLabel };
}

/**
 * One row per `wheels.treadPattern` value: a new pattern is a new row, with no change in the logic.
 * Fase 4a, dossier gaps 3 (primary sources, 13/12/2026; docs/research/fisica-veicular.md "Fontes"):
 * - `street` mu 0.90: Han et al. 2022, Actuators 11(2) 59, dry asphalt peak [0.80; 0.92]; Crr 0.0085: Regulation (EU) 2020/740, C1 classes A–D 0.0065–0.0105.
 * - `slick` mu 1.50: Pacejka, Tyre and Vehicle Dynamics, 2006, "racing tyres may reach 1.5 to 2" (lower edge).
 * - the other values have only secondary sources (UHP effective 0.99–1.08, AT close to street on asphalt) and stay `design-range`;
 *   they keep the order all-terrain < street < semi-slick < slick.
 */
export const TIRE_TREAD_SPECS: Readonly<Record<TreadPattern, TireTreadSpec>> = {
  'all-terrain': { frictionCoefficient: 0.85, rollingResistanceCoefficient: 0.0095, provenance: { frictionCoefficient: 'design-range', rollingResistanceCoefficient: 'design-range' } },
  street: { frictionCoefficient: 0.9, rollingResistanceCoefficient: 0.0085, provenance: { frictionCoefficient: 'dossie', rollingResistanceCoefficient: 'dossie' } },
  'semi-slick': { frictionCoefficient: 1.05, rollingResistanceCoefficient: 0.009, provenance: { frictionCoefficient: 'design-range', rollingResistanceCoefficient: 'design-range' } },
  slick: { frictionCoefficient: 1.5, rollingResistanceCoefficient: 0.008, provenance: { frictionCoefficient: 'dossie', rollingResistanceCoefficient: 'design-range' } },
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
    provenance: { ...spec.provenance, radiusMeters: 'derived' },
  };
}
