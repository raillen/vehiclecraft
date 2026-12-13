// Drag estimate of `ground.car` (dossier Appendix D.2; docs/vehicles/families/ground.car.md "Aerodinâmica").
// The pure arithmetic lives in src/model/physics/aero.ts; here the recipe picks a base by body style and the active corrections.
// Provenance: bases measured on a real car or in the DrivAerNet++ CFD are `dossie`; our own bases and every correction are `design-range`.
import type { Diagnostic, ParameterRecord } from '../../../assets/contract';
import { readBoolean, readNumber, readString } from '../../../assets/parameter-schema';
import { readPowertrainType, type PowertrainType } from '../../../modules/powertrain';
import {
  deriveAngleDeltaDragCoefficient,
  DRAG_COEFFICIENT_UNCERTAINTY,
  estimateDragCoefficient,
  type DragBase,
  type DragContribution,
  type DragEstimate,
} from '../../../physics/aero';
import type { CarBodyStyle, CarEra } from './archetypes';

/** Above this the estimate is probably a bad combination of options, not a real car (D.2). */
export const CAR_DRAG_COEFFICIENT_HIGH = 0.45;

type CarDragBaseId = 'fastback' | 'notchback' | 'estateback' | 'wagon' | 'suv' | 'suv-boxy' | 'pickup';

interface CarDragBase extends DragBase {
  readonly id: CarDragBaseId;
  /** DrivAerNet++ bases are a smooth reference: the underbody, wheel, mirror and grille corrections only make sense on them. */
  readonly isSmoothReference: boolean;
}

/**
 * Bases of the dossier (D.2): the DrivAerNet++ baselines (CFD, checked against the TUM wind tunnel within 5 %) and the Hilux VIII are `dossie`;
 * wagon, SUV and boxy SUV are ranges of design (`design-range`; boxy is a range, not a point: Classe G 0.54, Defender 0.59).
 */
export const CAR_DRAG_BASES: Readonly<Record<CarDragBaseId, CarDragBase>> = {
  fastback: { id: 'fastback', label: 'Sedã fastback liso (DrivAerNet++)', dragCoefficient: 0.236, provenance: 'dossie', isSmoothReference: true },
  notchback: { id: 'notchback', label: 'Sedã três volumes liso (DrivAerNet++)', dragCoefficient: 0.234, provenance: 'dossie', isSmoothReference: true },
  estateback: { id: 'estateback', label: 'Hatch liso (DrivAerNet++ estateback)', dragCoefficient: 0.28, provenance: 'dossie', isSmoothReference: true },
  wagon: { id: 'wagon', label: 'Perua', dragCoefficient: 0.29, provenance: 'design-range', isSmoothReference: false },
  suv: { id: 'suv', label: 'SUV', dragCoefficient: 0.32, provenance: 'design-range', isSmoothReference: false },
  'suv-boxy': { id: 'suv-boxy', label: 'SUV quadrado', dragCoefficient: 0.52, provenance: 'design-range', isSmoothReference: false },
  pickup: { id: 'pickup', label: 'Picape (Hilux VIII)', dragCoefficient: 0.394, provenance: 'dossie', isSmoothReference: false },
};

/** Which base each body style uses. A new body style without an entry fails to compile; `tests/aero.test.ts` checks it against the schema. */
export const CAR_DRAG_BASE_ID_BY_BODY_STYLE: Readonly<Record<CarBodyStyle, (parameters: ParameterRecord) => CarDragBaseId>> = {
  hatch: () => 'estateback',
  sedan: (parameters) => (readString(parameters, 'car.rearShape') === 'upright' ? 'notchback' : 'fastback'),
  wagon: () => 'wagon',
  suv: (parameters) => (readString(parameters, 'car.noseShape') === 'boxy' && readString(parameters, 'car.rearShape') === 'upright' ? 'suv-boxy' : 'suv'),
  pickup: () => 'pickup',
};

/** Share of the detailed underbody a combustion car has, by era (`u` of C1). */
const COMBUSTION_UNDERBODY_FACTOR_BY_ERA: Readonly<Record<CarEra, number>> = {
  // shortcut: o dossiê não tem fator para os anos 60; usa o dos anos 80 (carro de assoalho aberto) até haver fonte.
  sixties: 0.9,
  eighties: 0.9,
  nineties: 0.8,
  'two-thousands': 0.6,
  modern: 0.35,
};

const UNDERBODY_FACTOR_BY_NON_COMBUSTION_TYPE: Readonly<Record<Exclude<PowertrainType, 'combustion'>, number>> = {
  hybrid: 0.3,
  electric: 0,
};

/** DrivAerNet++ detailed minus smooth underbody, measured in the tunnel and in the CFD. `dossie`; the factor `u` is `design-range`. */
const DETAILED_UNDERBODY_DELTA = 0.032;

function deriveUnderbodyDelta(parameters: ParameterRecord): number {
  const powertrainType = readPowertrainType(parameters);
  const factor =
    powertrainType === 'combustion'
      ? COMBUSTION_UNDERBODY_FACTOR_BY_ERA[readString(parameters, 'car.era') as CarEra]
      : UNDERBODY_FACTOR_BY_NON_COMBUSTION_TYPE[powertrainType];
  return DETAILED_UNDERBODY_DELTA * factor;
}

interface CarDragRule {
  readonly id: string;
  readonly label: string;
  /** Only on the DrivAerNet++ smooth bases (D.2 reference rule); anchor bases already carry these effects. */
  readonly onlyOnSmoothReference: boolean;
  readonly excludedBases?: readonly CarDragBaseId[];
  readonly delta: (parameters: ParameterRecord) => number;
}

const byChoice =
  (key: string, deltaByChoice: Readonly<Record<string, number>>) =>
  (parameters: ParameterRecord): number =>
    deltaByChoice[readString(parameters, key)] ?? 0;

/**
 * Corrections of D.2, all `design-range`. Where the family offers a choice the dossier does not name, the local decision is recorded
 * in docs/vehicles/families/ground.car.md: `ducktail` counts as `roof-lip`, `sixties` as `eighties`, `steel-plain` and `steel-hubcap` as smooth open wheels,
 * `aero-turbofan` as closed wheels, `convertible-open` and `targa` as an open roof, `convertible-soft` as none.
 */
const CAR_DRAG_RULES: readonly CarDragRule[] = [
  { id: 'underbody', label: 'Assoalho detalhado', onlyOnSmoothReference: true, delta: deriveUnderbodyDelta },
  {
    id: 'wheels',
    label: 'Rodas lisas ou fechadas',
    onlyOnSmoothReference: true,
    delta: byChoice('wheels.rimStyle', { 'steel-plain': -0.005, 'steel-hubcap': -0.005, 'aero-turbofan': -0.01 }),
  },
  { id: 'diffuser', label: 'Difusor', onlyOnSmoothReference: false, delta: (parameters) => deriveAngleDeltaDragCoefficient(readNumber(parameters, 'car.diffuserAngleDegrees')) },
  { id: 'rear-ramp', label: 'Rampa do para-choque traseiro', onlyOnSmoothReference: false, delta: (parameters) => deriveAngleDeltaDragCoefficient(readNumber(parameters, 'car.rampAngleDegrees')) },
  { id: 'no-mirrors', label: 'Sem retrovisores', onlyOnSmoothReference: true, delta: (parameters) => (readBoolean(parameters, 'car.mirrors') ? 0 : -0.008) },
  { id: 'closed-grille', label: 'Grade fechada', onlyOnSmoothReference: true, delta: byChoice('car.grilleStyle', { closed: -0.005 }) },
  { id: 'open-roof', label: 'Teto aberto', onlyOnSmoothReference: false, delta: byChoice('car.roofType', { 'convertible-open': 0.04, targa: 0.04 }) },
  { id: 'sunroof', label: 'Teto solar', onlyOnSmoothReference: false, delta: byChoice('car.sunroof', { sliding: 0.002, panoramic: 0.003 }) },
  { id: 'roof-rails', label: 'Rack de teto', onlyOnSmoothReference: false, delta: (parameters) => (readBoolean(parameters, 'car.roofRails') ? 0.005 : 0) },
  {
    id: 'spoiler',
    label: 'Aerofólio',
    onlyOnSmoothReference: false,
    delta: byChoice('car.spoiler', { 'roof-lip': 0.002, ducktail: 0.002, wing: 0.008, 'gt-wing': 0.015, 'formula-wing': 0.02 }),
  },
  { id: 'era', label: 'Época de design', onlyOnSmoothReference: false, delta: byChoice('car.era', { sixties: 0.03, eighties: 0.03, nineties: 0.015, 'two-thousands': 0.005 }) },
  // The boxy SUV base (0.52) is a box, and the Hilux the pickup base was measured on has a square nose: counting the nose again would charge both twice.
  // Local decision, the dossier lists C13 as applicable to anchor bases: drop `'pickup'` from the list to follow D.2 to the letter (cabine dupla 0.40 -> 0.42).
  { id: 'boxy-nose', label: 'Frente quadrada', onlyOnSmoothReference: false, excludedBases: ['suv-boxy', 'pickup'], delta: byChoice('car.noseShape', { boxy: 0.015 }) },
  { id: 'cladding', label: 'Proteções completas', onlyOnSmoothReference: false, delta: byChoice('car.cladding', { full: 0.01 }) },
];

const isRuleActiveOnBase = (rule: CarDragRule, base: CarDragBase): boolean =>
  (!rule.onlyOnSmoothReference || base.isSmoothReference) && !rule.excludedBases?.includes(base.id);

/** Noses the estimator refuses (D.2): single-seater and pioneer radiator. The open cockpit is refused through the roof type. */
const OUT_OF_SCOPE_NOSES: readonly string[] = ['aero-formula', 'vintage-brass'];

/** Whether the car is outside what the estimator covers: single-seater, open cockpit and pioneer replica. */
export function isCarDragOutOfScope(parameters: ParameterRecord): boolean {
  return readString(parameters, 'car.roofType') === 'open-cockpit' || OUT_OF_SCOPE_NOSES.includes(readString(parameters, 'car.noseShape'));
}

export function selectCarDragBase(parameters: ParameterRecord): CarDragBase {
  return CAR_DRAG_BASES[CAR_DRAG_BASE_ID_BY_BODY_STYLE[readString(parameters, 'car.bodyStyle') as CarBodyStyle](parameters)];
}

function collectCarDragContributions(parameters: ParameterRecord, base: CarDragBase): readonly DragContribution[] {
  return CAR_DRAG_RULES.filter((rule) => isRuleActiveOnBase(rule, base))
    .map((rule): DragContribution => ({ id: rule.id, label: rule.label, deltaDragCoefficient: rule.delta(parameters), provenance: 'design-range' }))
    .filter((contribution) => contribution.deltaDragCoefficient !== 0);
}

/** Null when the car is out of scope (F1, open cockpit, pioneer replica): the caller falls back to its fixed drag area. */
export function deriveCarDragEstimate(parameters: ParameterRecord): DragEstimate | null {
  if (isCarDragOutOfScope(parameters)) return null;
  const base = selectCarDragBase(parameters);
  return estimateDragCoefficient({
    base,
    contributions: collectCarDragContributions(parameters, base),
    widthMeters: readNumber(parameters, 'car.widthMeters'),
    heightMeters: readNumber(parameters, 'car.heightMeters'),
  });
}

const formatTwoDecimals = (dragCoefficient: number): string => dragCoefficient.toFixed(2).replace('.', ',');

/** Warnings of the estimator: out of scope, or a Cd above 0.45. Returns none for a car inside the envelope. */
export function carDragWarnings(parameters: ParameterRecord, fallbackDragAreaSquareMeters: number): Diagnostic[] {
  if (isCarDragOutOfScope(parameters)) {
    return [
      {
        code: 'CAR_CD_OUT_OF_SCOPE',
        severity: 'warning',
        path: 'parameters.car.roofType',
        message: 'O estimador de Cd não cobre monoposto, cockpit aberto nem réplica pioneira.',
        hint: `Para este carro a física usa o arrasto fixo de ${formatTwoDecimals(fallbackDragAreaSquareMeters)} m² (faixa provisória). Escolha teto fechado ou conversível e uma frente comum para ter um Cd estimado.`,
        relatedPaths: ['car.roofType', 'car.noseShape'],
      },
    ];
  }
  const estimate = deriveCarDragEstimate(parameters);
  if (!estimate || estimate.dragCoefficient <= CAR_DRAG_COEFFICIENT_HIGH) return [];
  return [
    {
      code: 'CAR_CD_HIGH',
      severity: 'warning',
      path: 'parameters.car.bodyStyle',
      message: `Cd estimado de ${formatTwoDecimals(estimate.dragCoefficient)} ± ${formatTwoDecimals(DRAG_COEFFICIENT_UNCERTAINTY)} passa de ${formatTwoDecimals(CAR_DRAG_COEFFICIENT_HIGH)}; só um carro quadrado e alto chega a isso.`,
      hint: 'Troque a frente quadrada, tire aerofólio e rack ou escolha outra carroceria. É só uma estimativa de projeto, por isso é um aviso.',
      relatedPaths: ['car.bodyStyle', 'car.noseShape', 'car.rearShape', 'car.era', 'car.spoiler', 'car.roofRails', 'car.cladding'],
    },
  ];
}
