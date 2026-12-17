// Capability module `powertrain` (docs/vehicles/modules/powertrain.md).
// Electric is a powertrain variant, not a family (docs/decisoes/adr-03-eletrico-variante.md).
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord, VectorTuple } from '../assets/contract';
import { readString, type ParameterDefinition, type PartChoice } from '../assets/parameter-schema';
import { DEFAULT_ENGINE_LAYOUT, ENGINE_LAYOUT_IDS, ENGINE_LAYOUTS, isEngineLayoutId, type EngineLayoutId } from '../powertrain/engine-layouts';

export const POWERTRAIN_MODULE_ID = 'powertrain';
export const POWERTRAIN_MODULE_VERSION = 7;

export const POWERTRAIN_TYPES = ['combustion', 'hybrid', 'electric'] as const;
export type PowertrainType = (typeof POWERTRAIN_TYPES)[number];

export const ENGINE_POSITIONS = ['front', 'front-mid', 'mid', 'rear'] as const;
export type EnginePosition = (typeof ENGINE_POSITIONS)[number];

export const DRIVEN_AXLES = ['front', 'rear', 'all'] as const;
export type DrivenAxles = (typeof DRIVEN_AXLES)[number];

export const OUTPUT_CLASSES = ['economy', 'standard', 'performance', 'high-performance', 'work'] as const;
export type OutputClass = (typeof OUTPUT_CLASSES)[number];
export const DEFAULT_OUTPUT_CLASS: OutputClass = 'standard';

export const GEARING_PROFILES = ['short', 'medium', 'long'] as const;
export type GearingProfile = (typeof GEARING_PROFILES)[number];
export const DEFAULT_GEARING_PROFILE: GearingProfile = 'medium';

export function readPowertrainType(parameters: ParameterRecord): PowertrainType {
  const raw = readString(parameters, 'powertrain.type');
  return POWERTRAIN_TYPES.find((type) => type === raw) ?? 'combustion';
}

export function readEnginePosition(parameters: ParameterRecord): EnginePosition {
  const raw = readString(parameters, 'powertrain.enginePosition');
  return ENGINE_POSITIONS.find((position) => position === raw) ?? 'front';
}

export function readDrivenAxles(parameters: ParameterRecord): DrivenAxles {
  const raw = readString(parameters, 'powertrain.drivenAxles');
  return DRIVEN_AXLES.find((axles) => axles === raw) ?? 'front';
}

export function readOutputClass(parameters: ParameterRecord): OutputClass {
  const raw = readString(parameters, 'powertrain.outputClass');
  return OUTPUT_CLASSES.find((outputClass) => outputClass === raw) ?? DEFAULT_OUTPUT_CLASS;
}

export function readEngineLayout(parameters: ParameterRecord): EngineLayoutId {
  const raw = readString(parameters, 'powertrain.engineLayout');
  return isEngineLayoutId(raw) ? raw : DEFAULT_ENGINE_LAYOUT;
}

export function readGearingProfile(parameters: ParameterRecord): GearingProfile {
  const raw = readString(parameters, 'powertrain.gearingProfile');
  return GEARING_PROFILES.find((profile) => profile === raw) ?? DEFAULT_GEARING_PROFILE;
}

// Front-wheel drive needs the motor up front (or no motor position at all, on an electric); the reverse rule
// keeps the draw and the cards from offering a layout that cannot exist. An electric ignores the engine position.
const isElectric = (parameters: ParameterRecord): boolean => parameters['powertrain.type'] === 'electric';
const canDriveFrontAxle = (parameters: ParameterRecord): boolean => isElectric(parameters) || parameters['powertrain.enginePosition'] === 'front';
const canMoveEngineBack = (parameters: ParameterRecord): boolean => isElectric(parameters) || parameters['powertrain.drivenAxles'] !== 'front';

const FRONT_DRIVE_HINT = 'Tração dianteira exige o motor na frente. Escolha a posição do motor Dianteiro primeiro (ou a motorização Elétrica).';
const ENGINE_BACK_HINT = 'Motor atrás do eixo dianteiro pede tração traseira ou integral. Escolha a tração Traseira ou Integral primeiro.';

/** Random draw of the engine layout: its weight, and the engine classes it fits (a V12 never lands on an economy car). */
const ENGINE_LAYOUT_RANDOM_DRAW: Readonly<Record<EngineLayoutId, { readonly weight: number; readonly outputClasses: readonly OutputClass[] }>> = {
  i3: { weight: 1.5, outputClasses: ['economy', 'standard'] },
  i4: { weight: 6, outputClasses: OUTPUT_CLASSES },
  i6: { weight: 1.5, outputClasses: ['standard', 'performance', 'high-performance', 'work'] },
  'boxer-4': { weight: 0.6, outputClasses: ['economy', 'standard', 'performance'] },
  'boxer-6': { weight: 0.3, outputClasses: ['performance', 'high-performance'] },
  v6: { weight: 1.5, outputClasses: ['standard', 'performance', 'high-performance', 'work'] },
  'v8-cross-plane': { weight: 1, outputClasses: ['standard', 'performance', 'high-performance', 'work'] },
  'v8-flat-plane': { weight: 0.25, outputClasses: ['high-performance'] },
  v10: { weight: 0.2, outputClasses: ['high-performance'] },
  v12: { weight: 0.2, outputClasses: ['high-performance'] },
  'rotary-2': { weight: 0.15, outputClasses: ['performance'] },
};

const ENGINE_LAYOUT_CHOICES: readonly PartChoice[] = ENGINE_LAYOUT_IDS.map((id) => ({
  value: id,
  label: ENGINE_LAYOUTS[id].label,
  description: ENGINE_LAYOUTS[id].description,
  icon: `engine-layout-${id}`,
  weight: ENGINE_LAYOUT_RANDOM_DRAW[id].weight,
}));

function engineLayoutRandomWeights(parameters: ParameterRecord): Readonly<Record<string, number>> {
  const outputClass = readOutputClass(parameters);
  return Object.fromEntries(ENGINE_LAYOUT_IDS.map((id) => [id, ENGINE_LAYOUT_RANDOM_DRAW[id].outputClasses.includes(outputClass) ? ENGINE_LAYOUT_RANDOM_DRAW[id].weight : 0]));
}

export interface ExhaustSocket {
  readonly id: string;
  readonly slot: ExhaustSlot;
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

export type ExhaustSlot = 'left' | 'center' | 'right';

/** Which exhaust sockets each tip layout fills; families read it to open bumper cutouts only where a tip exits. */
export const EXHAUST_LAYOUT_SLOTS: Readonly<Record<string, readonly ExhaustSlot[]>> = {
  single: ['right'],
  'dual-side': ['left', 'right'],
  'center-twin': ['center'],
  'quad-sport': ['left', 'right'],
  'jdm-angled': ['right'],
};

export interface PowertrainFeatures {
  readonly hasExhaust: boolean;
  /** Sockets the tips occupy: empty for electric. */
  readonly exhaustSlots: readonly ExhaustSlot[];
  readonly hasChargePort: boolean;
  /** Combustion engines need a radiator opening; families use this for semantic hints. */
  readonly needsCoolingIntake: boolean;
}

export function describePowertrainFeatures(parameters: ParameterRecord): PowertrainFeatures {
  const type = readString(parameters, 'powertrain.type');
  return {
    hasExhaust: type !== 'electric',
    exhaustSlots: type === 'electric' ? [] : EXHAUST_LAYOUT_SLOTS[readString(parameters, 'powertrain.exhaustLayout')] ?? [],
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
    key: 'powertrain.enginePosition',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Posição do motor',
    description: 'Onde o motor fica no carro. Define a distribuição de peso entre os eixos; não muda a forma externa.',
    defaultValue: 'front',
    choices: [
      { value: 'front', label: 'Dianteiro', description: 'Motor sobre ou à frente do eixo dianteiro: o arranjo da maioria dos carros.', icon: 'engine-front', weight: 4 },
      { value: 'front-mid', label: 'Recuado', description: 'Motor atrás do eixo dianteiro, ainda sob o capô: equilibra o peso nos esportivos.', icon: 'engine-front-mid', weight: 1, availableWhen: canMoveEngineBack, unavailableHint: ENGINE_BACK_HINT },
      { value: 'mid', label: 'Central', description: 'Motor entre os eixos, atrás dos bancos: o arranjo dos superesportivos.', icon: 'engine-mid', weight: 1, availableWhen: canMoveEngineBack, unavailableHint: ENGINE_BACK_HINT },
      { value: 'rear', label: 'Traseiro', description: 'Motor atrás do eixo traseiro: peso concentrado na traseira.', icon: 'engine-rear', weight: 0.5, availableWhen: canMoveEngineBack, unavailableHint: ENGINE_BACK_HINT },
    ],
    // No part of the generated car shows the engine position, so the card uses its SVG icon only.
    previewTags: [],
    previewView: 'side',
    // An electric motor sits on the axle it drives, so the position carries no choice there.
    visibleWhen: (parameters) => parameters['powertrain.type'] !== 'electric',
    group: 'chassis',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:engine-position',
    // Drawn last: its availability depends on the driven axles, which depend on the type.
    randomOrder: 1,
  },
  {
    key: 'powertrain.drivenAxles',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Tração',
    description: 'Qual eixo recebe a força do motor. Define a distribuição de peso e, depois, a aderência na saída.',
    defaultValue: 'front',
    choices: [
      { value: 'front', label: 'Dianteira', description: 'O eixo dianteiro puxa o carro.', icon: 'drive-front', weight: 3, availableWhen: canDriveFrontAxle, unavailableHint: FRONT_DRIVE_HINT },
      { value: 'rear', label: 'Traseira', description: 'O eixo traseiro empurra o carro.', icon: 'drive-rear', weight: 2 },
      { value: 'all', label: 'Integral', description: 'Os dois eixos recebem força.', icon: 'drive-all', weight: 1 },
    ],
    previewTags: [],
    previewView: 'side',
    group: 'chassis',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:driven-axles',
  },
  {
    key: 'powertrain.outputClass',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Classe do motor',
    description: 'Potência e torque do motor. Define a aceleração e a velocidade final; num elétrico vira potência e torque constantes. Não muda a forma externa.',
    defaultValue: DEFAULT_OUTPUT_CLASS,
    choices: [
      { value: 'economy', label: 'Econômico', description: 'Pouca potência e torque: acelera devagar e gasta pouco.', icon: 'output-economy', weight: 3 },
      { value: 'standard', label: 'Intermediário', description: 'Potência de carro de passeio: o padrão de hatches e sedãs.', icon: 'output-standard', weight: 4 },
      { value: 'performance', label: 'Esportivo', description: 'Muita potência e giro alto: acelera forte e chega mais longe.', icon: 'output-performance', weight: 1.5 },
      { value: 'high-performance', label: 'Superesportivo', description: 'Potência de superesportivo: a maior aceleração e velocidade final.', icon: 'output-high-performance', weight: 0.5 },
      { value: 'work', label: 'Trabalho', description: 'Torque alto em baixa rotação e pouca potência: força para carga, não para velocidade.', icon: 'output-work', weight: 1 },
    ],
    // No part of the generated car shows the engine class, so the card uses its SVG icon only.
    previewTags: [],
    previewView: 'side',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:output-class',
  },
  {
    key: 'powertrain.engineLayout',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Arranjo do motor',
    description: 'Quantos cilindros o motor tem e como se dispõem. Define o ronco: a ordem e o intervalo das explosões. Não muda a forma externa.',
    defaultValue: DEFAULT_ENGINE_LAYOUT,
    choices: ENGINE_LAYOUT_CHOICES,
    // No part of the generated car shows the engine layout (yet: the future engine model will), so the card uses its SVG icon only.
    previewTags: [],
    previewView: 'side',
    // An electric has no cylinders; its hum depends on the revolutions only.
    visibleWhen: (parameters) => parameters['powertrain.type'] !== 'electric',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    randomWeightsWhen: engineLayoutRandomWeights,
    subSeedComponent: 'powertrain:engine-layout',
    // Drawn after the engine class, which decides which layouts are plausible.
    randomOrder: 2,
  },
  {
    key: 'powertrain.gearingProfile',
    type: 'part',
    owner: POWERTRAIN_MODULE_ID,
    label: 'Marchas',
    description: 'Escala das relações do câmbio. Curta acelera mais forte e gira mais alto na estrada; longa poupa giro e favorece a velocidade final.',
    defaultValue: DEFAULT_GEARING_PROFILE,
    choices: [
      { value: 'short', label: 'Curta', description: 'Relação final alta: arranca forte, mas o motor gira mais alto em velocidade de estrada.', icon: 'gearing-short', weight: 1 },
      { value: 'medium', label: 'Média', description: 'Equilíbrio entre arrancada e giro de estrada: o padrão.', icon: 'gearing-medium', weight: 3 },
      { value: 'long', label: 'Longa', description: 'Relação final baixa: gira menos na estrada, com arrancada mais mansa.', icon: 'gearing-long', weight: 1 },
    ],
    previewTags: [],
    previewView: 'side',
    // An electric has a single ratio, so the profile carries no choice there.
    visibleWhen: (parameters) => parameters['powertrain.type'] !== 'electric',
    group: 'powertrain',
    affects: 'metadata',
    randomPolicy: 'weighted',
    subSeedComponent: 'powertrain:gearing-profile',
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
