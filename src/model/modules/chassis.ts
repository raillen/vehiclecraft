// Capability module `chassis` (docs/vehicles/modules/chassis.md).
// Declares only the structure kind and the mass trim: the module has no geometry, material, part or socket.
// Mass, center of mass and weight distribution are derived in `src/model/physics/`, never here (ADR-01, ADR-20).
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord } from '../assets/contract';
import { readNumber, readString, type ParameterDefinition } from '../assets/parameter-schema';

export const CHASSIS_MODULE_ID = 'chassis';
export const CHASSIS_MODULE_VERSION = 1;

export const CHASSIS_STRUCTURES = ['unibody', 'body-on-frame', 'space-frame', 'carbon-monocoque', 'skateboard'] as const;
export type ChassisStructure = (typeof CHASSIS_STRUCTURES)[number];

export const DEFAULT_CHASSIS_STRUCTURE: ChassisStructure = 'unibody';

/** Mass trim limits, in percent of the derived mass. */
export const MASS_TRIM_MIN_PERCENT = -15;
export const MASS_TRIM_MAX_PERCENT = 15;

export function readChassisStructure(parameters: ParameterRecord): ChassisStructure {
  const raw = readString(parameters, 'chassis.structure');
  return CHASSIS_STRUCTURES.find((structure) => structure === raw) ?? DEFAULT_CHASSIS_STRUCTURE;
}

export function readMassTrimPercent(parameters: ParameterRecord): number {
  return readNumber(parameters, 'chassis.massTrimPercent');
}

const CHASSIS_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'chassis.structure',
    type: 'part',
    owner: CHASSIS_MODULE_ID,
    label: 'Estrutura',
    description: 'Esqueleto do carro. Define o peso da carroceria e a altura do centro de massa; não muda a forma externa.',
    defaultValue: 'unibody',
    choices: [
      { value: 'unibody', label: 'Monobloco', description: 'Carroceria e estrutura numa peça só: o padrão dos carros de passeio.', icon: 'structure-unibody', weight: 2 },
      { value: 'body-on-frame', label: 'Longarinas', description: 'Carroceria sobre chassi de longarinas: robusto e pesado, típico de picapes e utilitários.', icon: 'structure-frame', weight: 1 },
      { value: 'space-frame', label: 'Espacial', description: 'Gaiola de tubos sob a lataria: leve e rígida, de esportivos de baixo volume.', icon: 'structure-space-frame', weight: 0.1 },
      { value: 'carbon-monocoque', label: 'Carbono', description: 'Cápsula de fibra de carbono: muito leve e rígida, de superesportivos.', icon: 'structure-carbon', weight: 0.1 },
      { value: 'skateboard', label: 'Skate', description: 'Plataforma plana com a bateria no assoalho: a base dos carros elétricos.', icon: 'structure-skateboard', weight: 0.1 },
    ],
    // No part of the generated car shows the structure, so the card uses its SVG icon only.
    previewTags: [],
    previewView: 'side',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'chassis:structure',
  },
  {
    key: 'chassis.massTrimPercent',
    type: 'int',
    owner: CHASSIS_MODULE_ID,
    label: 'Ajuste de massa',
    description: 'Acerto fino da massa derivada: negativo alivia, positivo pesa. Zero deixa a massa como a estrutura e as dimensões a definem.',
    unit: '%',
    min: MASS_TRIM_MIN_PERCENT,
    max: MASS_TRIM_MAX_PERCENT,
    step: 1,
    defaultValue: 0,
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'fixed',
    subSeedComponent: 'chassis:mass-trim',
  },
];

export const CHASSIS_MODULE: CapabilityModuleSchema = {
  id: CHASSIS_MODULE_ID,
  version: CHASSIS_MODULE_VERSION,
  namespace: 'chassis',
  label: 'Chassi',
  schema: CHASSIS_SCHEMA,
};
