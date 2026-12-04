// Capability module `powertrain` (docs/vehicles/modules/powertrain.md).
// Electric is a powertrain variant, not a family (docs/decisoes/adr-03-eletrico-variante.md).
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord, VectorTuple } from '../assets/contract';
import { readString, type ParameterDefinition } from '../assets/parameter-schema';

export const POWERTRAIN_MODULE_ID = 'powertrain';
export const POWERTRAIN_MODULE_VERSION = 2;

export interface ExhaustSocket {
  readonly id: string;
  readonly slot: 'left' | 'center' | 'right';
  readonly position: VectorTuple;
  /** Unit vector of the gas outflow. */
  readonly direction: VectorTuple;
}

export interface ChargePortSocket {
  readonly id: string;
  readonly position: VectorTuple;
  readonly normal: VectorTuple;
  readonly up: VectorTuple;
}

export interface FuelPortSocket {
  readonly id: string;
  readonly position: VectorTuple;
  readonly normal: VectorTuple;
  readonly up: VectorTuple;
}

/** Free box under the hood/frunk where the motor is placed (seen when the hood opens). */
export interface EngineBaySocket {
  readonly id: string;
  /** Center of the bay floor. */
  readonly origin: VectorTuple;
  readonly width: number;
  readonly length: number;
  readonly height: number;
}

export interface PowertrainFeatures {
  readonly hasExhaust: boolean;
  readonly hasChargePort: boolean;
  /** Combustion engines need a radiator opening; families use this for semantic hints. */
  readonly needsCoolingIntake: boolean;
}

export function describePowertrainFeatures(parameters: ParameterRecord): PowertrainFeatures {
  const type = readString(parameters, 'powertrain.type');
  return {
    hasExhaust: type !== 'electric',
    hasChargePort: type !== 'combustion',
    needsCoolingIntake: type !== 'electric',
  };
}

const POWERTRAIN_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'powertrain.type',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Motorização',
    description: 'Combustão, híbrido ou elétrico. Muda escapamento, tomada de recarga e dicas de grade.',
    defaultValue: 'combustion',
    choices: [
      { value: 'combustion', label: 'Combustão', description: 'Escapamento, sem tomada de recarga.', icon: 'power-combustion', weight: 3 },
      { value: 'hybrid', label: 'Híbrido', description: 'Escapamento e tomada de recarga.', icon: 'power-hybrid' },
      { value: 'electric', label: 'Elétrico', description: 'Tomada de recarga, sem escapamento.', icon: 'power-electric', weight: 1.5 },
    ],
    previewTags: ['exhaust', 'charge-port'],
    previewView: 'rear',
    group: 'powertrain',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:type',
  },
  {
    key: 'powertrain.exhaustLayout',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Escapamento',
    description: 'Quantidade e posição das ponteiras.',
    defaultValue: 'single',
    choices: [
      { value: 'single', label: 'Simples', description: 'Uma ponteira no lado direito.', icon: 'exhaust-single', weight: 3 },
      { value: 'dual-side', label: 'Dupla lateral', description: 'Uma ponteira em cada lado.', icon: 'exhaust-dual' },
      { value: 'center-twin', label: 'Dupla central', description: 'Duas ponteiras no centro.', icon: 'exhaust-center' },
      { value: 'quad-sport', label: 'Quádrupla GT', description: 'Duas ponteiras duplas (4 saídas) estilo superesportivo.', icon: 'exhaust-quad', weight: 0.8 },
      { value: 'jdm-angled', label: 'Canhão JDM', description: 'Ponteira larga inox chanfrada estilo tuner (NFS / Juiced).', icon: 'exhaust-jdm', weight: 0.7 },
    ],
    previewTags: ['exhaust'],
    previewView: 'rear',
    visibleWhen: (parameters) => parameters['powertrain.type'] !== 'electric',
    group: 'powertrain',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:exhaust',
  },
  {
    key: 'powertrain.exhaustTipDiameterMm',
    type: 'int',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Diâmetro da ponteira',
    description: 'Diâmetro externo de cada ponteira de escapamento.',
    unit: 'mm',
    min: 35,
    max: 120,
    step: 5,
    defaultValue: 50,
    visibleWhen: (parameters) => parameters['powertrain.type'] !== 'electric',
    group: 'powertrain',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'powertrain:exhaust',
  },
];

export const POWERTRAIN_MODULE: CapabilityModuleSchema = {
  id: POWERTRAIN_MODULE_ID,
  version: POWERTRAIN_MODULE_VERSION,
  namespace: 'powertrain',
  label: 'Trem de força',
  schema: POWERTRAIN_SCHEMA,
};
