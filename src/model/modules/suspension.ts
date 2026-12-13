// Capability module `suspension` (docs/vehicles/modules/suspension.md).
// Declares only the suspension types per axle, travel class, ride frequency and damping ratio:
// the module has no geometry, material, part or socket. Pure physical numbers are derived in `src/model/physics/` (ADR-01, ADR-21).
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord } from '../assets/contract';
import { readNumber, readString, type ParameterDefinition, type PartChoice } from '../assets/parameter-schema';

export const SUSPENSION_MODULE_ID = 'suspension';
export const SUSPENSION_MODULE_VERSION = 1;

export const SUSPENSION_TYPES = ['macpherson', 'double-wishbone', 'multi-link', 'solid-axle', 'torsion-beam'] as const;
export type SuspensionType = (typeof SUSPENSION_TYPES)[number];

export const SUSPENSION_TRAVEL_CLASSES = ['sport', 'hatch-sedan', 'suv', 'pickup'] as const;
export type SuspensionTravelClass = (typeof SUSPENSION_TRAVEL_CLASSES)[number];

export const DEFAULT_FRONT_SUSPENSION_TYPE: SuspensionType = 'macpherson';
// design-range: torsion-beam default on rear axle awaits external source per class.
export const DEFAULT_REAR_SUSPENSION_TYPE: SuspensionType = 'torsion-beam';
export const DEFAULT_SUSPENSION_TRAVEL_CLASS: SuspensionTravelClass = 'hatch-sedan';

/** Wide module limits (from track cars to heavy off-road trucks); street defaults are `design-range` (gap 6). */
export const RIDE_FREQUENCY_MIN_HERTZ = 1.0;
export const RIDE_FREQUENCY_MAX_HERTZ = 2.5;
export const RIDE_FREQUENCY_STEP_HERTZ = 0.05;
/** Street ride frequency default (design-range, dossier gap 6). */
export const DEFAULT_RIDE_FREQUENCY_HERTZ = 1.5;

export const DAMPING_RATIO_MIN = 0.2;
export const DAMPING_RATIO_MAX = 0.7;
export const DAMPING_RATIO_STEP = 0.01;
/** Street damping ratio default (design-range, dossier gap 6). */
export const DEFAULT_DAMPING_RATIO = 0.31;

interface SuspensionTypeDescriptor {
  readonly value: SuspensionType;
  readonly label: string;
  readonly description: string;
  readonly icon: PartChoice['icon'];
  readonly frontWeight: number;
  readonly rearWeight: number;
}

// design-range: draw weights await external source.
const SUSPENSION_TYPE_DESCRIPTORS: readonly SuspensionTypeDescriptor[] = [
  {
    value: 'macpherson',
    label: 'MacPherson',
    description: 'Coluna telescópica com mola e braço inferior: compacta e leve, padrão da dianteira.',
    icon: 'suspension-macpherson',
    frontWeight: 4,
    rearWeight: 0.5,
  },
  {
    value: 'double-wishbone',
    label: 'Duplo A',
    description: 'Dois braços triangulares sobrepostos: controla melhor o camber em curva.',
    icon: 'suspension-double-wishbone',
    frontWeight: 1,
    rearWeight: 0.5,
  },
  {
    value: 'multi-link',
    label: 'Multi-link',
    description: 'Múltiplos braços independentes: equilíbrio entre conforto e precisão na pista.',
    icon: 'suspension-multi-link',
    frontWeight: 0.5,
    rearWeight: 2,
  },
  {
    value: 'solid-axle',
    label: 'Eixo rígido',
    description: 'Viga única ligando as duas rodas: robusta e de longo curso para carga e terra.',
    icon: 'suspension-solid-axle',
    frontWeight: 0.2,
    rearWeight: 1,
  },
  {
    value: 'torsion-beam',
    label: 'Eixo de torção',
    description: 'Braços arrastados ligados por travessa torcional: simples e compacta na traseira.',
    icon: 'suspension-torsion-beam',
    frontWeight: 0,
    rearWeight: 3,
  },
];

function buildSuspensionTypeChoices(axle: 'front' | 'rear'): readonly PartChoice[] {
  return SUSPENSION_TYPE_DESCRIPTORS.map((descriptor) => ({
    value: descriptor.value,
    label: descriptor.label,
    description: descriptor.description,
    icon: descriptor.icon,
    weight: axle === 'front' ? descriptor.frontWeight : descriptor.rearWeight,
  }));
}

export function readSuspensionFrontType(parameters: ParameterRecord): SuspensionType {
  const raw = readString(parameters, 'suspension.frontType');
  return SUSPENSION_TYPES.find((type) => type === raw) ?? DEFAULT_FRONT_SUSPENSION_TYPE;
}

export function readSuspensionRearType(parameters: ParameterRecord): SuspensionType {
  const raw = readString(parameters, 'suspension.rearType');
  return SUSPENSION_TYPES.find((type) => type === raw) ?? DEFAULT_REAR_SUSPENSION_TYPE;
}

export function readSuspensionTravelClass(parameters: ParameterRecord): SuspensionTravelClass {
  const raw = readString(parameters, 'suspension.travelClass');
  return SUSPENSION_TRAVEL_CLASSES.find((travelClass) => travelClass === raw) ?? DEFAULT_SUSPENSION_TRAVEL_CLASS;
}

export function readRideFrequencyHertz(parameters: ParameterRecord): number {
  return readNumber(parameters, 'suspension.rideFrequencyHertz');
}

export function readDampingRatio(parameters: ParameterRecord): number {
  return readNumber(parameters, 'suspension.dampingRatio');
}

const SUSPENSION_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'suspension.frontType',
    type: 'part',
    owner: SUSPENSION_MODULE_ID,
    label: 'Suspensão dianteira',
    description: 'Arquitetura da suspensão do eixo dianteiro.',
    defaultValue: DEFAULT_FRONT_SUSPENSION_TYPE,
    choices: buildSuspensionTypeChoices('front'),
    // No part of the generated car shows the suspension linkage, so the card uses its SVG icon only.
    previewTags: [],
    previewView: 'side',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'suspension:front-type',
  },
  {
    key: 'suspension.rearType',
    type: 'part',
    owner: SUSPENSION_MODULE_ID,
    label: 'Suspensão traseira',
    description: 'Arquitetura da suspensão do eixo traseiro.',
    defaultValue: DEFAULT_REAR_SUSPENSION_TYPE,
    choices: buildSuspensionTypeChoices('rear'),
    previewTags: [],
    previewView: 'side',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'suspension:rear-type',
  },
  {
    key: 'suspension.travelClass',
    type: 'part',
    owner: SUSPENSION_MODULE_ID,
    label: 'Curso da suspensão',
    description: 'Faixa de curso útil da roda e ângulos iniciais de alinhamento da classe.',
    defaultValue: DEFAULT_SUSPENSION_TRAVEL_CLASS,
    choices: [
      { value: 'sport', label: 'Esportivo', description: 'Curso curto e firme (51–102 mm), maior caster e camber negativo.', icon: 'travel-sport', weight: 1 },
      { value: 'hatch-sedan', label: 'Hatch/sedã', description: 'Curso equilibrado de rua (76–127 mm).', icon: 'travel-hatch-sedan', weight: 3 },
      { value: 'suv', label: 'SUV', description: 'Curso longo (150–180 mm) para pisos irregulares.', icon: 'travel-suv', weight: 1 },
      { value: 'pickup', label: 'Picape', description: 'Curso estendido (200–250 mm) para carga e fora-de-estrada.', icon: 'travel-pickup', weight: 1 },
    ],
    previewTags: [],
    previewView: 'side',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'suspension:travel-class',
  },
  {
    key: 'suspension.rideFrequencyHertz',
    type: 'float',
    owner: SUSPENSION_MODULE_ID,
    label: 'Frequência de rodagem',
    description: 'Frequência natural da massa suspensa sobre a mola: menor é mais macia (1,0–1,4 Hz), maior é mais firme (1,6–2,5 Hz); rua fica em 1,35–1,6 Hz.',
    unit: 'Hz',
    min: RIDE_FREQUENCY_MIN_HERTZ,
    max: RIDE_FREQUENCY_MAX_HERTZ,
    step: RIDE_FREQUENCY_STEP_HERTZ,
    defaultValue: DEFAULT_RIDE_FREQUENCY_HERTZ,
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'triangular',
    subSeedComponent: 'suspension:ride-frequency',
  },
  {
    key: 'suspension.dampingRatio',
    type: 'float',
    owner: SUSPENSION_MODULE_ID,
    label: 'Razão de amortecimento',
    description: 'Fração do amortecimento crítico (ζ): ~0,20–0,30 prioriza conforto, 0,30–0,32 é rua típica e 0,50–0,70 segura mais a carroceria em pista.',
    min: DAMPING_RATIO_MIN,
    max: DAMPING_RATIO_MAX,
    step: DAMPING_RATIO_STEP,
    defaultValue: DEFAULT_DAMPING_RATIO,
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'triangular',
    subSeedComponent: 'suspension:damping-ratio',
  },
];

export const SUSPENSION_MODULE: CapabilityModuleSchema = {
  id: SUSPENSION_MODULE_ID,
  version: SUSPENSION_MODULE_VERSION,
  namespace: 'suspension',
  label: 'Suspensão',
  schema: SUSPENSION_SCHEMA,
};
