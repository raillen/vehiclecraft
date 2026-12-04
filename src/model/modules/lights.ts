// Capability module `lights` (docs/vehicles/modules/lights.md).
// Builds lamp bezels, lenses and emitters on lamp sockets offered by a family.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { VectorTuple } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';

export const LIGHTS_MODULE_ID = 'lights';
export const LIGHTS_MODULE_VERSION = 2;

export type LampRole = 'headlamp' | 'taillamp' | 'fog';

export interface LampSocket {
  readonly id: string;
  readonly role: LampRole;
  readonly side: 'left' | 'right' | 'center';
  /** Center of the lamp on the mounting surface. */
  readonly position: VectorTuple;
  /** Outward unit normal of the mounting surface. */
  readonly normal: VectorTuple;
  /** Unit vector pointing up along the mounting surface. */
  readonly up: VectorTuple;
  readonly maxWidth: number;
  readonly maxHeight: number;
}

const LIGHTS_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'lights.headlampShape',
    type: 'part',
    owner: LIGHTS_MODULE_ID,
    label: 'Farol',
    description: 'Formato dos faróis dianteiros.',
    defaultValue: 'rectangular',
    choices: [
      { value: 'round', label: 'Redondo', description: 'Farol circular clássico.', icon: 'lamp-round' },
      { value: 'rectangular', label: 'Retangular', description: 'Bloco retangular de cantos suaves.', icon: 'lamp-rect' },
      { value: 'swept', label: 'Alongado', description: 'Trapézio inclinado para trás.', icon: 'lamp-swept' },
      { value: 'slim-led', label: 'LED fino', description: 'Faixa estreita com DRL integrada.', icon: 'lamp-slim' },
      { value: 'twin-round', label: 'Duplo redondo', description: 'Dois faróis circulares por lado.', icon: 'lamp-twin' },
      { value: 'popup', label: 'Escamoteável (RX-7)', description: 'Farol retrátil que abre para cima sobre o bico em cunha.', icon: 'lamp-popup', weight: 0.7 },
    ],
    previewTags: ['headlamp'],
    previewView: 'front',
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:head',
  },
  {
    key: 'lights.taillampShape',
    type: 'part',
    owner: LIGHTS_MODULE_ID,
    label: 'Lanterna',
    description: 'Formato das lanternas traseiras.',
    defaultValue: 'vertical-strip',
    choices: [
      { value: 'vertical-strip', label: 'Vertical', description: 'Faixa vertical no canto.', icon: 'tail-vertical' },
      { value: 'horizontal-bar', label: 'Horizontal', description: 'Bloco horizontal largo.', icon: 'tail-bar' },
      { value: 'round', label: 'Redonda', description: 'Lanterna circular.', icon: 'tail-round' },
      { value: 'wraparound', label: 'Envolvente', description: 'Bloco largo que domina o canto traseiro.', icon: 'tail-wrap' },
    ],
    previewTags: ['taillamp'],
    previewView: 'rear',
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:tail',
  },
  {
    key: 'lights.drlStyle',
    type: 'part',
    owner: LIGHTS_MODULE_ID,
    label: 'Luz diurna (DRL)',
    description: 'Assinatura de luz diurna dentro do farol.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Sem DRL', description: 'Só farol baixo e alto.', icon: 'drl-none' },
      { value: 'strip', label: 'Faixa', description: 'Filete de LED no topo do farol.', icon: 'drl-strip' },
      { value: 'ring', label: 'Anel', description: 'Anel de LED em volta do projetor.', icon: 'drl-ring' },
    ],
    previewTags: ['headlamp'],
    previewView: 'front',
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:drl',
  },
  {
    key: 'lights.bezelFinish',
    type: 'enum',
    owner: LIGHTS_MODULE_ID,
    label: 'Moldura dos faróis',
    description: 'Material da moldura em volta de faróis e lanternas.',
    defaultValue: 'black',
    choices: [
      { value: 'black', label: 'Preta', weight: 2 },
      { value: 'chrome', label: 'Cromada' },
    ],
    group: 'lights',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:bezel',
  },
  {
    key: 'lights.fogLamps',
    type: 'bool',
    owner: LIGHTS_MODULE_ID,
    label: 'Faróis de neblina',
    description: 'Instala faróis de neblina nos soquetes `fog` quando a família os oferece.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:fog',
  },
  {
    key: 'lights.emissiveIntensity',
    type: 'float',
    owner: LIGHTS_MODULE_ID,
    label: 'Brilho das luzes',
    description: 'Intensidade emissiva quando uma luz está acesa. Quais luzes acendem é pose (painel de animação), não receita.',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0.35,
    group: 'lights',
    affects: 'material',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:emissive',
  },
];

export const LIGHTS_MODULE: CapabilityModuleSchema = {
  id: LIGHTS_MODULE_ID,
  version: LIGHTS_MODULE_VERSION,
  namespace: 'lights',
  label: 'Iluminação',
  schema: LIGHTS_SCHEMA,
};
