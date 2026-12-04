// Capability module `seating` (docs/vehicles/modules/seating.md): seats on floor sockets offered by a family.
// Consumers: ground.car now; motorcycle (saddle), bus, boats and carts later.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { VectorTuple } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';

export const SEATING_MODULE_ID = 'seating';
export const SEATING_MODULE_VERSION = 1;

/** Free floor rectangle for one seat (single) or a bench; the seat faces `forward` and never leaves it. */
export interface SeatSocket {
  readonly id: string;
  readonly row: 'front' | 'rear';
  /** Center of the floor rectangle. */
  readonly origin: VectorTuple;
  readonly forward: VectorTuple;
  readonly width: number;
  readonly depth: number;
  /** Height available above the floor (to the roof liner). */
  readonly maxHeight: number;
}

const SEATING_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'seating.frontStyle',
    type: 'part',
    owner: SEATING_MODULE_ID,
    label: 'Bancos dianteiros',
    description: 'Formato dos bancos da primeira fila.',
    defaultValue: 'bucket',
    choices: [
      { value: 'bucket', label: 'Concha', description: 'Banco individual com apoio de cabeça central.', icon: 'seat-bucket', weight: 3 },
      { value: 'sport', label: 'Esportivo', description: 'Abas laterais altas e apoio de cabeça integrado.', icon: 'seat-sport' },
      { value: 'bench', label: 'Inteiriço (6 lugares)', description: 'Banco corrido dianteiro de 3 lugares (3+3 = 6 lugares em sedã, perua, SUV e picape).', icon: 'seat-bench', weight: 0.4 },
    ],
    previewTags: ['seat'],
    previewView: 'three-quarter',
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'seating:style',
  },
  {
    key: 'seating.upholstery',
    type: 'part',
    owner: SEATING_MODULE_ID,
    label: 'Revestimento',
    description: 'Material dos bancos.',
    defaultValue: 'fabric',
    choices: [
      { value: 'fabric', label: 'Tecido', description: 'Tecido trançado fosco.', icon: 'upholstery-fabric', weight: 3 },
      { value: 'leather', label: 'Couro', description: 'Couro com grão e leve brilho.', icon: 'upholstery-leather' },
      { value: 'vinyl', label: 'Vinil', description: 'Courvin liso e brilhante.', icon: 'upholstery-vinyl', weight: 0.6 },
    ],
    previewTags: ['seat'],
    previewView: 'three-quarter',
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'seating:material',
  },
  {
    key: 'seating.color',
    type: 'color',
    owner: SEATING_MODULE_ID,
    label: 'Cor dos bancos',
    description: 'Cor do revestimento.',
    defaultValue: '#33363c',
    palette: ['#33363c', '#4a2e22', '#c9b79a', '#7a1f1f', '#1d2a44', '#d8d2c6'],
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'seating:material',
  },
];

export const SEATING_MODULE: CapabilityModuleSchema = {
  id: SEATING_MODULE_ID,
  version: SEATING_MODULE_VERSION,
  namespace: 'seating',
  label: 'Bancos',
  schema: SEATING_SCHEMA,
};
