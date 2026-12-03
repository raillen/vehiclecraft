// Layer 1 — universal base shared by every vehicle (docs/vehicles/FOUNDATION.md §Base universal).
// Recipe-level fields complete this layer: seed, style and lod live on AssetRecipe itself.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { ParameterRecord } from '../assets/contract';
import { readString, type ParameterDefinition } from '../assets/parameter-schema';

export const BASE_MODULE_ID = 'base';
export const BASE_MODULE_VERSION = 1;

export interface VehiclePalette {
  readonly primary: string;
  readonly secondary: string;
  readonly trim: string;
}

export const NAMED_PALETTES: Readonly<Record<string, VehiclePalette>> = {
  'factory-classic': { primary: '#b3261e', secondary: '#f2f2ee', trim: '#1d1f22' },
  'urban-pastel': { primary: '#8fc6c2', secondary: '#f4efe6', trim: '#3b3f44' },
  utility: { primary: '#e8e6df', secondary: '#2f3a2f', trim: '#1b1c1e' },
  racing: { primary: '#f2c200', secondary: '#111214', trim: '#111214' },
  midnight: { primary: '#1f2a44', secondary: '#c9ced6', trim: '#0f1012' },
};

const isCustomPalette = (parameters: ParameterRecord): boolean => parameters['base.palette'] === 'custom';

const PAINT_SWATCHES = ['#b3261e', '#f2f2ee', '#1f2a44', '#8fc6c2', '#f2c200', '#2f3a2f', '#5d6b78', '#111214'];

const BASE_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'base.scaleMultiplier',
    type: 'float',
    owner: BASE_MODULE_ID,
    label: 'Multiplicador de escala',
    description: '1 = escala real em metros. Use outros valores só para brinquedos, miniaturas ou gigantes.',
    unit: '×',
    min: 0.25,
    max: 4,
    step: 0.05,
    defaultValue: 1,
    group: 'universal',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'base:scale',
  },
  {
    key: 'base.palette',
    type: 'enum',
    owner: BASE_MODULE_ID,
    label: 'Paleta',
    description: 'Cores principal, secundária e de acabamento. "Personalizada" libera os três seletores de cor.',
    defaultValue: 'factory-classic',
    choices: [
      { value: 'factory-classic', label: 'Fábrica clássica' },
      { value: 'urban-pastel', label: 'Pastel urbano' },
      { value: 'utility', label: 'Utilitária' },
      { value: 'racing', label: 'Corrida' },
      { value: 'midnight', label: 'Meia-noite' },
      { value: 'custom', label: 'Personalizada', weight: 0 },
    ],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'base:palette',
  },
  {
    key: 'base.primaryColor',
    type: 'color',
    owner: BASE_MODULE_ID,
    label: 'Cor principal',
    description: 'Cor da carroceria quando a paleta é personalizada.',
    defaultValue: '#b3261e',
    palette: PAINT_SWATCHES,
    visibleWhen: isCustomPalette,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'base:palette',
  },
  {
    key: 'base.secondaryColor',
    type: 'color',
    owner: BASE_MODULE_ID,
    label: 'Cor secundária',
    description: 'Teto em dois tons, faixas e detalhes quando a paleta é personalizada.',
    defaultValue: '#f2f2ee',
    palette: PAINT_SWATCHES,
    visibleWhen: isCustomPalette,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'base:palette',
  },
  {
    key: 'base.trimColor',
    type: 'color',
    owner: BASE_MODULE_ID,
    label: 'Cor de acabamento',
    description: 'Plásticos, borrachas e frisos quando a paleta é personalizada.',
    defaultValue: '#1d1f22',
    palette: ['#1d1f22', '#3b3f44', '#0f1012', '#5b5f66'],
    visibleWhen: isCustomPalette,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'base:palette',
  },
  {
    key: 'base.paintFinish',
    type: 'enum',
    owner: BASE_MODULE_ID,
    label: 'Acabamento da pintura',
    description: 'Material global da pintura: brilhante, metálica (flocos de alumínio) ou fosca.',
    defaultValue: 'gloss',
    choices: [
      { value: 'gloss', label: 'Brilhante', weight: 3 },
      { value: 'metallic', label: 'Metálica', weight: 2 },
      { value: 'matte', label: 'Fosca', weight: 1 },
    ],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'base:finish',
  },
  {
    key: 'base.wear',
    type: 'float',
    owner: BASE_MODULE_ID,
    label: 'Desgaste',
    description: 'Riscos direcionais e pintura gasta nas bordas (0 = novo, 1 = muito usado).',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0.1,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'base:wear',
  },
  {
    key: 'base.dirt',
    type: 'float',
    owner: BASE_MODULE_ID,
    label: 'Sujeira',
    description: 'Poeira e lama concentradas na parte baixa das peças.',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0.15,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'base:wear',
  },
  {
    key: 'base.rust',
    type: 'float',
    owner: BASE_MODULE_ID,
    label: 'Ferrugem',
    description: 'Frentes de oxidação que avançam a partir das bordas baixas das peças metálicas.',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'base:wear',
  },
  {
    key: 'base.pivotMode',
    type: 'enum',
    owner: BASE_MODULE_ID,
    label: 'Pivô do veículo',
    description: 'Onde fica a origem do asset exportado. Não altera a geometria relativa.',
    defaultValue: 'ground-center',
    choices: [
      { value: 'ground-center', label: 'Chão, centro do entre-eixos' },
      { value: 'rear-axle', label: 'Chão, eixo traseiro' },
      { value: 'bounds-center', label: 'Centro dos bounds' },
    ],
    group: 'export',
    affects: 'metadata',
    randomPolicy: 'fixed',
    subSeedComponent: 'base:pivot',
  },
  {
    key: 'base.forwardAxis',
    type: 'enum',
    owner: BASE_MODULE_ID,
    label: 'Eixo frontal',
    description: 'Para onde a frente aponta no arquivo exportado. +Z é o padrão do glTF.',
    defaultValue: '+z',
    choices: [
      { value: '+z', label: '+Z (glTF)' },
      { value: '-z', label: '−Z' },
      { value: '+x', label: '+X' },
      { value: '-x', label: '−X' },
    ],
    group: 'export',
    affects: 'metadata',
    randomPolicy: 'fixed',
    subSeedComponent: 'base:pivot',
  },
];

export const BASE_MODULE: CapabilityModuleSchema = {
  id: BASE_MODULE_ID,
  version: BASE_MODULE_VERSION,
  namespace: 'base',
  label: 'Base universal',
  schema: BASE_SCHEMA,
};

export function resolvePalette(parameters: ParameterRecord): VehiclePalette {
  const paletteId = readString(parameters, 'base.palette');
  const named = NAMED_PALETTES[paletteId];
  if (named) return named;
  return {
    primary: readString(parameters, 'base.primaryColor'),
    secondary: readString(parameters, 'base.secondaryColor'),
    trim: readString(parameters, 'base.trimColor'),
  };
}
