// Capability module `seating` (docs/vehicles/modules/seating.md): seats on floor sockets offered by a family.
// Consumers: ground.car now; motorcycle (saddle), bus, boats and carts later.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { VectorTuple } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';

export const SEATING_MODULE_ID = 'seating';
export const SEATING_MODULE_VERSION = 2;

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

/** H-point (hip) sits this far below the top of the seat cushion; the cushion is at most 0,3 m tall (generators/modules/seating.ts). */
export const HPOINT_BELOW_CUSHION_TOP = 0.05;
export const CUSHION_MAX_HEIGHT = 0.3;
/**
 * Hip-to-roof distance an average adult needs, headliner included (m), for the headroom check.
 * shortcut: single 50th-percentile figure, no SAE J1100 H61 effective headroom; refine when the cabin has real seat travel.
 */
export const SEATED_HEAD_CLEARANCE = 0.89;

/** Floor height (m) that puts the H-point at `hPointMeters` above the ground, given the cushion height. */
export function seatFloorForHPoint(hPointMeters: number, cushionTop: number = CUSHION_MAX_HEIGHT): number {
  return hPointMeters - cushionTop + HPOINT_BELOW_CUSHION_TOP;
}

/**
 * Same as `seatFloorForHPoint`, but under a roof: the seat's cushion shrinks to 31 % of the free height (seating.ts), so
 * the floor and the cushion are solved together (two fixed-point passes settle within a millimeter).
 */
export function seatFloorUnderRoof(hPointMeters: number, roofY: number): number {
  let floor = seatFloorForHPoint(hPointMeters);
  for (let pass = 0; pass < 3; pass += 1) floor = seatFloorForHPoint(hPointMeters, Math.min(CUSHION_MAX_HEIGHT, (roofY - floor - 0.07) * 0.31));
  return floor;
}

const SEATING_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'seating.hPointHeightMm',
    type: 'int',
    owner: SEATING_MODULE_ID,
    label: 'Altura do ponto H',
    unit: 'mm',
    description: 'Altura do quadril do motorista em relação ao chão. 0 = a da carroceria. Esportivos 380–450 mm, sedã/hatch 500–580, SUV 650–780, picape 850–1050.',
    min: 0,
    max: 1100,
    step: 10,
    defaultValue: 0,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'seating:fit',
  },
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
