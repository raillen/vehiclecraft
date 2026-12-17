// Capability module `wheel-set` (docs/vehicles/modules/wheel-set.md).
// Consumers: ground.car now; ground.motorcycle, ground.bicycle, ground.truck, ground.bus and
// ground.animal-cart later. Knows axles, never the family that offers them.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord } from '../assets/contract';
import { readNumber, readString, type ParameterDefinition } from '../assets/parameter-schema';

export const WHEEL_SET_MODULE_ID = 'wheel-set';
export const WHEEL_SET_MODULE_VERSION = 8;

/** Socket offered by a family: one axle with a wheel on each side (or one centered wheel). */
export interface AxleSocket {
  readonly id: string;
  /** Axle position along the vehicle forward axis, meters. */
  readonly positionZ: number;
  /** Distance from the centerline to the tire mid-plane; 0 = single centered wheel. */
  readonly halfTrack: number;
  readonly steerable: boolean;
  /** Maximum inner wheel steering angle in degrees (the pivot stop; outer angle follows Ackermann in physics). */
  readonly maxSteerDegrees: number;
  /** `rear` mounts the staggered (wider) tire; default `front`. */
  readonly tireSet?: TireSet;
}

export type TireSet = 'front' | 'rear';

export const TREAD_PATTERNS = ['street', 'semi-slick', 'all-terrain', 'slick'] as const;
export type TreadPattern = (typeof TREAD_PATTERNS)[number];
export const DEFAULT_TREAD_PATTERN: TreadPattern = 'street';

export function readTreadPattern(parameters: ParameterRecord): TreadPattern {
  const raw = readString(parameters, 'wheels.treadPattern');
  return TREAD_PATTERNS.find((pattern) => pattern === raw) ?? DEFAULT_TREAD_PATTERN;
}

/** Offset (ET) at which the rim sits exactly where the family's hub plane puts it, mm. */
export const REFERENCE_OFFSET_ET_MM = 35;

export interface WheelDimensions {
  readonly rimRadius: number;
  readonly tireRadius: number;
  readonly tireWidth: number;
  readonly sidewallHeight: number;
}

const INCH_TO_METERS = 0.0254;

/**
 * ISO metric tire code (e.g. 175/65 R14): overall diameter = 2 × width × aspect/100 + rim × 25.4 mm.
 * Source: ETRTO/ISO 4000-1 sizing as summarized in docs/vehicles/modules/wheel-set.md.
 */
export function computeWheelDimensions(parameters: ParameterRecord, tireSet: TireSet = 'front'): WheelDimensions {
  const rimInches = readNumber(parameters, 'wheels.rimDiameterInches');
  const widthMm = readNumber(parameters, 'wheels.tireWidthMm');
  const aspect = readNumber(parameters, 'wheels.tireAspectPercent');
  // The staggered rear tire keeps the front sidewall height (a lower aspect), so both axles share one diameter.
  const sidewallHeight = (widthMm * aspect) / 100 / 1000;
  const rimRadius = (rimInches * INCH_TO_METERS) / 2;
  const stagger = tireSet === 'rear' ? readNumber(parameters, 'wheels.staggerMm') : 0;
  return {
    rimRadius,
    tireRadius: rimRadius + sidewallHeight,
    tireWidth: (widthMm + stagger) / 1000,
    sidewallHeight,
  };
}

/** How far (m) the wheel center plane sits outboard of the hub plane: lower ET pushes the wheel out. */
export function wheelOutboardShift(parameters: ParameterRecord): number {
  return (REFERENCE_OFFSET_ET_MM - readNumber(parameters, 'wheels.offsetEtMm')) / 1000;
}

const isSpokedRim = (parameters: ParameterRecord): boolean =>
  parameters['wheels.rimStyle'] === 'multi-spoke' ||
  parameters['wheels.rimStyle'] === 'mesh' ||
  parameters['wheels.rimStyle'] === 'wire-classic';

const WHEEL_SET_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'wheels.rimStyle',
    type: 'part',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Aro',
    description: 'Desenho do aro e da face da roda.',
    defaultValue: 'steel-hubcap',
    choices: [
      { value: 'steel-plain', label: 'Aço simples', description: 'Disco estampado com porcas aparentes.', icon: 'rim-steel' },
      { value: 'steel-hubcap', label: 'Calota', description: 'Aro de aço coberto por calota plástica.', icon: 'rim-hubcap' },
      { value: 'five-spoke', label: '5 raios', description: 'Liga leve com cinco raios largos.', icon: 'rim-five' },
      { value: 'split-spoke', label: 'Raios duplos', description: 'Cinco pares de raios finos esportivos.', icon: 'rim-split' },
      { value: 'deep-dish', label: 'Borda profunda', description: 'Lábio largo polido e centro recuado estilo tuner (NFS / Juiced).', icon: 'rim-deep' },
      { value: 'eight-spoke', label: '8 raios', description: 'Oito raios largos e retos de liga leve clássica (estilo Minilite).', icon: 'rim-eight', weight: 0.6 },
      { value: 'multi-spoke', label: 'Multirraios', description: 'Raios finos em número ajustável.', icon: 'rim-multi' },
      { value: 'mesh', label: 'Colmeia', description: 'Raios cruzados formando malha.', icon: 'rim-mesh', weight: 0.6 },
      { value: 'aero-turbofan', label: 'Turbofan Aero', description: 'Disco aerodinâmico aletado de competição.', icon: 'rim-turbofan', weight: 0.4 },
      { value: 'wire-classic', label: 'Raios clássicos', description: 'Múltiplos raios finos cruzados para clássicos e pioneiros.', icon: 'rim-wire', weight: 0.3 },
    ],
    previewTags: ['wheel'],
    previewView: 'wheel',
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:rim',
  },
  {
    key: 'wheels.spokeCount',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Número de raios',
    description: 'Quantidade de raios para aros multirraios, colmeia ou clássicos.',
    min: 6,
    max: 12,
    step: 1,
    defaultValue: 8,
    visibleWhen: isSpokedRim,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'uniform',
    subSeedComponent: 'wheel-set:rim',
  },
  {
    key: 'wheels.rimDiameterInches',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Diâmetro do aro',
    description: 'Diâmetro nominal do aro, como no código do pneu (R14 = 14").',
    unit: 'in',
    min: 10,
    max: 24,
    step: 1,
    defaultValue: 14,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'wheel-set:size',
  },
  {
    key: 'wheels.tireWidthMm',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Largura do pneu',
    description: 'Largura nominal da seção do pneu (175/65 R14 = 175 mm).',
    unit: 'mm',
    min: 25,
    max: 395,
    step: 5,
    defaultValue: 175,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'wheel-set:size',
  },
  {
    key: 'wheels.tireAspectPercent',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Perfil do pneu',
    description: 'Altura do flanco em % da largura (175/65 R14 = 65%).',
    unit: '%',
    min: 25,
    max: 100,
    step: 5,
    defaultValue: 65,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'wheel-set:size',
  },
  {
    key: 'wheels.offsetEtMm',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Offset da roda (ET)',
    description: 'Distância entre o centro do aro e a face de montagem. ET menor empurra a roda para fora (35 = posição de fábrica).',
    unit: 'mm',
    min: -20,
    max: 45,
    step: 1,
    defaultValue: REFERENCE_OFFSET_ET_MM,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'wheel-set:fitment',
  },
  {
    key: 'wheels.staggerMm',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Pneu traseiro mais largo',
    description: 'Quanto o pneu traseiro é mais largo que o dianteiro (stagger), mantendo o mesmo diâmetro. 0 = iguais.',
    unit: 'mm',
    min: 0,
    max: 60,
    step: 5,
    defaultValue: 0,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'wheel-set:fitment',
  },
  {
    key: 'wheels.treadPattern',
    type: 'part',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Banda de rodagem',
    description: 'Desenho da banda de rodagem gravado na textura do pneu.',
    defaultValue: 'street',
    choices: [
      { value: 'street', label: 'Rua', description: 'Sulcos circunferenciais e lamelas.', icon: 'tread-street' },
      { value: 'semi-slick', label: 'Semi-slick', description: 'Sulcos diagonais em V de alta aderência (tuning/trackday).', icon: 'tread-semislick' },
      { value: 'all-terrain', label: 'Uso misto', description: 'Blocos largos para terra.', icon: 'tread-terrain' },
      { value: 'slick', label: 'Slick', description: 'Banda lisa de pista e Fórmula 1.', icon: 'tread-slick', weight: 0.3 },
    ],
    previewTags: ['tire'],
    previewView: 'wheel',
    group: 'wheels',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:tread',
  },
  {
    key: 'wheels.rimFinish',
    type: 'enum',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Acabamento do aro',
    description: 'Material do aro: pintado, cromado ou alumínio usinado.',
    defaultValue: 'painted',
    choices: [
      { value: 'painted', label: 'Pintado', weight: 2 },
      { value: 'chrome', label: 'Cromado' },
      { value: 'machined', label: 'Usinado' },
    ],
    group: 'wheels',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:finish',
  },
  {
    key: 'wheels.rimColor',
    type: 'color',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Cor do aro',
    description: 'Cor usada quando o acabamento é pintado.',
    defaultValue: '#9aa1a8',
    palette: ['#9aa1a8', '#2b2d30', '#f2f2ee', '#c9a54a', '#111214'],
    visibleWhen: (parameters) => parameters['wheels.rimFinish'] === 'painted',
    group: 'wheels',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:finish',
  },
  {
    key: 'wheels.boltCount',
    type: 'int',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Parafusos',
    description: 'Número de porcas no cubo (visível em LOD0).',
    min: 3,
    max: 8,
    step: 1,
    defaultValue: 4,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'uniform',
    subSeedComponent: 'wheel-set:hub',
  },
  {
    key: 'wheels.rimDepth',
    type: 'float',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Profundidade do aro',
    description: 'Quanto raios e cubo ficam recuados em relação ao lábio (0 = face plana, 1 = muito côncavo).',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0.35,
    group: 'wheels',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'wheel-set:rim',
  },
  {
    key: 'wheels.caliperColor',
    type: 'color',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Cor das pinças de freio',
    description: 'Pinça visível atrás dos raios (cinza = sem pintura).',
    defaultValue: '#8d9297',
    palette: ['#8d9297', '#c8102e', '#f2c200', '#1f5fbf', '#111214'],
    group: 'wheels',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:brake',
  },
  {
    key: 'wheels.whitewall',
    type: 'bool',
    owner: WHEEL_SET_MODULE_ID,
    label: 'Faixa branca',
    description: 'Faixa branca clássica no flanco do pneu.',
    defaultValue: false,
    trueWeight: 0.08,
    group: 'wheels',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'wheel-set:tread',
  },
];

export const WHEEL_SET_MODULE: CapabilityModuleSchema = {
  id: WHEEL_SET_MODULE_ID,
  version: WHEEL_SET_MODULE_VERSION,
  namespace: 'wheels',
  label: 'Conjunto de rodas',
  schema: WHEEL_SET_SCHEMA,
};
