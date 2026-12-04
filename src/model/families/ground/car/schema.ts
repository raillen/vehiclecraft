// Own parameters of ground.car (`car.*`), layer 3 of ADR-01. Ranges cover hatch to pickup
// (references: docs/vehicles/families/ground.car.md §2); archetypes keep random draws coherent (ADR-10).
import type { ParameterRecord } from '../../../assets/contract';
import type { ParameterDefinition, PartChoice } from '../../../assets/parameter-schema';
import { archetypeRange, archetypeWeights } from './archetypes';

export const CAR_FAMILY_ID = 'ground.car';

type CarBody = 'hatch' | 'sedan' | 'wagon' | 'suv' | 'pickup';
const bodyIs = (...styles: CarBody[]) => (p: ParameterRecord): boolean => styles.includes(p['car.bodyStyle'] as CarBody);

/** Rear opening implied by the body style: tailgate-type bodies count it as a door (3/5), the others do not (2/4). */
export function hasRearHatch(parameters: ParameterRecord): boolean {
  const style = parameters['car.bodyStyle'];
  return style === 'hatch' || style === 'wagon' || style === 'suv';
}

const HATCH_DOORS = 'Hatch, perua e SUV contam a tampa traseira: escolha 3 ou 5 portas.';
const SEDAN_DOORS = 'Sedã e picape não têm tampa traseira contada como porta: escolha 2 ou 4 portas.';

const doorChoices: readonly PartChoice[] = [
  { value: '2', label: '2 portas', description: 'Duas portas laterais (sedã cupê, picape cabine simples).', icon: 'doors-2', availableWhen: (p) => !hasRearHatch(p), unavailableHint: SEDAN_DOORS },
  { value: '3', label: '3 portas', description: 'Duas portas laterais + tampa traseira.', icon: 'doors-3', availableWhen: hasRearHatch, unavailableHint: HATCH_DOORS },
  { value: '4', label: '4 portas', description: 'Quatro portas laterais (sedã, picape cabine dupla).', icon: 'doors-4', availableWhen: (p) => !hasRearHatch(p), unavailableHint: SEDAN_DOORS },
  { value: '5', label: '5 portas', description: 'Quatro portas laterais + tampa traseira.', icon: 'doors-5', availableWhen: hasRearHatch, unavailableHint: HATCH_DOORS },
];

const owner = CAR_FAMILY_ID;

export const CAR_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'car.bodyStyle', type: 'part', owner, label: 'Carroceria',
    description: 'Arquitetura da carroceria: define volumes, abertura traseira e proporções típicas.',
    defaultValue: 'hatch',
    choices: [
      { value: 'hatch', label: 'Hatch', description: 'Dois volumes, traseira curta e tampa no teto.', icon: 'style-hatch', weight: 3 },
      { value: 'sedan', label: 'Sedã', description: 'Três volumes, porta-malas separado.', icon: 'style-sedan', weight: 2.5 },
      { value: 'wagon', label: 'Perua', description: 'Teto longo até a traseira, tampa quase vertical.', icon: 'style-wagon', weight: 1 },
      { value: 'suv', label: 'SUV', description: 'Alto, vão livre grande, proteções plásticas.', icon: 'style-suv', weight: 2 },
      { value: 'pickup', label: 'Picape', description: 'Cabine e caçamba aberta com tampa basculante.', icon: 'style-pickup', weight: 1.2 },
    ],
    previewTags: ['body'], previewView: 'side',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:style', randomOrder: -30,
  },
  {
    key: 'car.era', type: 'part', owner, label: 'Época de design',
    description: 'Vocabulário de estilo da época: muda vincos, cantos, frisos, para-choques, antena e estilo do painel interno.',
    defaultValue: 'nineties',
    choices: [
      { value: 'eighties', label: 'Anos 80', description: 'Linhas retas, frisos cromados, para-choques com batentes e painel analógico.', icon: 'era-80s' },
      { value: 'nineties', label: 'Anos 90', description: 'Cantos arredondados, frisos laterais discretos e painel envolvente.', icon: 'era-90s' },
      { value: 'two-thousands', label: 'Anos 2000', description: 'Cintura ascendente, colunas escurecidas, grade destacada e painel esportivo.', icon: 'era-00s' },
      { value: 'modern', label: 'Atual', description: 'Vincos afiados, entradas aerodinâmicas, antena barbatana e cockpit digital.', icon: 'era-modern' },
    ],
    previewTags: ['body'], previewView: 'three-quarter',
    group: 'body', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:era', randomOrder: -29,
    randomWeightsWhen: archetypeWeights.era,
  },
  {
    key: 'car.doorCount', type: 'part', owner, label: 'Portas',
    description: 'Total de portas. Hatch, perua e SUV contam a tampa traseira (3 ou 5); sedã e picape não (2 ou 4).',
    defaultValue: '5', choices: doorChoices,
    previewTags: ['body', 'door'], previewView: 'side',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:doors', randomOrder: -28,
    randomWeightsWhen: archetypeWeights.doorCount,
  },
  {
    key: 'car.lengthMeters', type: 'float', owner, label: 'Comprimento', unit: 'm',
    description: 'Comprimento total, para-choque a para-choque.',
    min: 3.3, max: 5.2, step: 0.01, defaultValue: 3.85,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -20,
    randomRangeWhen: archetypeRange.length,
  },
  {
    key: 'car.widthMeters', type: 'float', owner, label: 'Largura', unit: 'm',
    description: 'Largura da carroceria sem retrovisores.',
    min: 1.5, max: 1.92, step: 0.01, defaultValue: 1.66,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -19,
    randomRangeWhen: archetypeRange.width,
  },
  {
    key: 'car.heightMeters', type: 'float', owner, label: 'Altura', unit: 'm',
    description: 'Altura total do chão ao teto, sem racks.',
    min: 1.32, max: 1.85, step: 0.01, defaultValue: 1.46,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -19,
    randomRangeWhen: archetypeRange.height,
  },
  {
    key: 'car.wheelbaseMeters', type: 'float', owner, label: 'Entre-eixos', unit: 'm',
    description: 'Distância entre os centros das rodas dianteiras e traseiras.',
    min: 2.2, max: 3.2, step: 0.01, defaultValue: 2.48,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -18,
    randomRangeWhen: archetypeRange.wheelbase,
  },
  {
    key: 'car.frontOverhangRatio', type: 'float', owner, label: 'Balanço dianteiro', unit: 'fração',
    description: 'Parte do balanço total (comprimento − entre-eixos) que fica à frente do eixo dianteiro.',
    min: 0.4, max: 0.65, step: 0.01, defaultValue: 0.56,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -18,
    randomRangeWhen: archetypeRange.frontOverhang,
  },
  {
    key: 'car.groundClearanceMeters', type: 'float', owner, label: 'Vão livre', unit: 'm',
    description: 'Altura do assoalho em relação ao chão.',
    min: 0.1, max: 0.27, step: 0.005, defaultValue: 0.15,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:stance', randomOrder: -18,
    randomRangeWhen: archetypeRange.clearance,
  },
  {
    key: 'car.dashToAxleMeters', type: 'float', owner, label: 'Painel ao eixo (dash-to-axle)', unit: 'm',
    description: 'Distância da base do para-brisa até o eixo dianteiro. Valores altos dão capô longo e ar esportivo; tração dianteira costuma ter valores baixos.',
    min: 0, max: 0.5, step: 0.01, defaultValue: 0.1,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.beltLineRatio', type: 'float', owner, label: 'Linha de cintura', unit: 'fração',
    description: 'Altura da base dos vidros em fração da altura total.',
    min: 0.52, max: 0.72, step: 0.01, defaultValue: 0.61,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
    randomRangeWhen: archetypeRange.belt,
  },
  {
    key: 'car.windshieldRakeDegrees', type: 'float', owner, label: 'Inclinação do para-brisa', unit: '°',
    description: 'Ângulo do para-brisa medido a partir da vertical.',
    min: 40, max: 68, step: 1, defaultValue: 56,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
    randomRangeWhen: archetypeRange.rake,
  },
  {
    key: 'car.tumblehomeRatio', type: 'float', owner, label: 'Afinamento da cabine', unit: 'fração',
    description: 'Quanto o teto é mais estreito que a base dos vidros.',
    min: 0, max: 0.25, step: 0.01, defaultValue: 0.11,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
    randomRangeWhen: archetypeRange.tumblehome,
  },
  {
    key: 'car.rearShape', type: 'part', owner, label: 'Traseira',
    description: 'Inclinação da traseira. No sedã define o vidro traseiro (três volumes ou fastback).',
    defaultValue: 'upright',
    choices: [
      { value: 'upright', label: 'Vertical', description: 'Tampa em pé (no sedã: três volumes clássico).', icon: 'rear-upright' },
      { value: 'sloped', label: 'Inclinada', description: 'Vidro deitado, perfil fastback.', icon: 'rear-sloped' },
      { value: 'kammback', label: 'Kammback', description: 'Inclinada em cima e cortada reta embaixo.', icon: 'rear-kamm', availableWhen: bodyIs('hatch', 'suv'), unavailableHint: 'Kammback existe só para hatch e SUV.' },
    ],
    previewTags: ['body'], previewView: 'side',
    visibleWhen: (p) => p['car.bodyStyle'] !== 'pickup',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:rear', randomWeightsWhen: archetypeWeights.rearShape,
  },
  {
    key: 'car.deckLengthMeters', type: 'float', owner, label: 'Tampa do porta-malas', unit: 'm',
    description: 'Comprimento horizontal da tampa do porta-malas do sedã.',
    min: 0.3, max: 0.95, step: 0.01, defaultValue: 0.6,
    visibleWhen: bodyIs('sedan'),
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:rear',
  },
  {
    key: 'car.noseShape', type: 'part', owner, label: 'Frente',
    description: 'Formato do capô, do arredondado da ponta e dos cantos dianteiros.',
    defaultValue: 'rounded',
    choices: [
      { value: 'rounded', label: 'Arredondada', description: 'Capô curvo e cantos largos.', icon: 'body-rounded' },
      { value: 'wedge', label: 'Cunha', description: 'Capô baixo e inclinado.', icon: 'body-wedge' },
      { value: 'boxy', label: 'Quadrada', description: 'Capô alto e plano, cantos vivos.', icon: 'body-boxy' },
    ],
    previewTags: ['body'], previewView: 'three-quarter',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:nose', randomWeightsWhen: archetypeWeights.nose,
  },
  {
    key: 'car.characterLine', type: 'part', owner, label: 'Linha de caráter',
    description: 'Vinco lateral abaixo da cintura.',
    defaultValue: 'smooth',
    choices: [
      { value: 'smooth', label: 'Lisa', description: 'Lateral sem vinco.', icon: 'line-smooth' },
      { value: 'crease', label: 'Vincada', description: 'Vinco marcado ao longo das portas.', icon: 'line-crease' },
    ],
    previewTags: ['body', 'door'], previewView: 'side',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:surface', randomWeightsWhen: archetypeWeights.characterLine,
  },
  {
    key: 'car.grilleStyle', type: 'part', owner, label: 'Grade',
    description: 'Grade dianteira entre os faróis.',
    defaultValue: 'slot',
    choices: [
      { value: 'slot', label: 'Frisos', description: 'Frisos horizontais.', icon: 'grille-slot' },
      { value: 'mesh', label: 'Colmeia', description: 'Tela hexagonal escura.', icon: 'grille-mesh' },
      { value: 'closed', label: 'Fechada', description: 'Painel liso, típico de elétricos.', icon: 'grille-closed' },
      { value: 'bar', label: 'Barra', description: 'Uma barra cromada atravessando a frente.', icon: 'grille-bar' },
    ],
    previewTags: ['grille'], previewView: 'front',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:grille', randomWeightsWhen: archetypeWeights.grille,
  },
  {
    key: 'car.bumperStyle', type: 'part', owner, label: 'Para-choques',
    description: 'Material dos para-choques envolventes.',
    defaultValue: 'body-color',
    choices: [
      { value: 'body-color', label: 'Cor do carro', description: 'Pintados na cor principal.', icon: 'bumper-body' },
      { value: 'black-plastic', label: 'Plástico preto', description: 'Plástico texturizado sem pintura.', icon: 'bumper-black' },
      { value: 'chrome', label: 'Cromado', description: 'Lâmina cromada clássica.', icon: 'bumper-chrome' },
    ],
    previewTags: ['bumper'], previewView: 'front',
    group: 'body', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:bumper', randomWeightsWhen: archetypeWeights.bumper,
  },
  {
    key: 'car.cladding', type: 'part', owner, label: 'Proteções laterais',
    description: 'Molduras plásticas nas caixas de roda e soleiras.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Nenhuma', description: 'Lateral lisa.', icon: 'cladding-none' },
      { value: 'rocker', label: 'Soleiras', description: 'Proteção preta na soleira.', icon: 'cladding-rocker' },
      { value: 'full', label: 'Completa', description: 'Soleiras e molduras nos arcos.', icon: 'cladding-full' },
    ],
    previewTags: ['cladding', 'body'], previewView: 'side',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:cladding', randomWeightsWhen: archetypeWeights.cladding,
  },
  {
    key: 'car.spoiler', type: 'part', owner, label: 'Aerofólio',
    description: 'Aerofólio traseiro.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Nenhum', description: 'Teto limpo.', icon: 'spoiler-none', weight: 4 },
      { value: 'roof-lip', label: 'Defletor', description: 'Aba curta na borda do teto ou da tampa.', icon: 'spoiler-lip' },
      { value: 'wing', label: 'Asa', description: 'Asa sobre suportes.', icon: 'spoiler-wing', weight: 0.4 },
    ],
    previewTags: ['spoiler', 'body'], previewView: 'rear',
    visibleWhen: (p) => p['car.bodyStyle'] !== 'pickup',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:spoiler',
  },
  {
    key: 'car.sunroof', type: 'part', owner, label: 'Teto solar',
    description: 'Teto solar deslizante (animável) ou panorâmico fixo.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Sem teto solar', description: 'Teto inteiro.', icon: 'sunroof-none' },
      { value: 'sliding', label: 'Deslizante', description: 'Painel de vidro que corre para trás.', icon: 'sunroof-sliding' },
      { value: 'panoramic', label: 'Panorâmico', description: 'Vidro fixo cobrindo quase todo o teto.', icon: 'sunroof-panoramic' },
    ],
    previewTags: ['sunroof', 'body'], previewView: 'three-quarter',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof', randomWeightsWhen: archetypeWeights.sunroof,
  },
  {
    key: 'car.archFlareMeters', type: 'float', owner, label: 'Alargador de para-lama', unit: 'm',
    description: 'Quanto a carroceria cresce para fora sobre cada roda.',
    min: 0, max: 0.05, step: 0.005, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:stance',
  },
  {
    key: 'car.twoToneRoof', type: 'bool', owner, label: 'Teto em dois tons',
    description: 'Pinta o teto com a cor secundária da paleta.',
    defaultValue: false, trueWeight: 0.25,
    group: 'details', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof',
  },
  {
    key: 'car.roofRails', type: 'bool', owner, label: 'Rack de teto',
    description: 'Barras longitudinais sobre o teto.',
    defaultValue: false, trueWeight: 0.25,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof',
  },
  {
    key: 'car.mirrors', type: 'bool', owner, label: 'Retrovisores',
    description: 'Retrovisores externos nas portas dianteiras.',
    defaultValue: true, trueWeight: 0.97,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:mirrors',
  },
  {
    key: 'car.mirrorStyle', type: 'part', owner, label: 'Retrovisor',
    description: 'Desenho da carcaça do retrovisor.',
    defaultValue: 'aero',
    choices: [
      { value: 'classic', label: 'Clássico', description: 'Carcaça retangular em haste.', icon: 'mirror-classic' },
      { value: 'aero', label: 'Aerodinâmico', description: 'Carcaça em gota presa na porta.', icon: 'mirror-aero' },
    ],
    previewTags: ['mirror'], previewView: 'front',
    visibleWhen: (p) => p['car.mirrors'] === true,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:mirrors', randomWeightsWhen: archetypeWeights.mirrorStyle,
  },
  {
    key: 'car.handleStyle', type: 'part', owner, label: 'Maçanetas',
    description: 'Maçanetas externas das portas.',
    defaultValue: 'pull',
    choices: [
      { value: 'pull', label: 'Alça', description: 'Alça saliente sobre a porta.', icon: 'handle-pull' },
      { value: 'flush', label: 'Embutida', description: 'Maçaneta rente à porta.', icon: 'handle-flush' },
    ],
    previewTags: ['door'], previewView: 'side',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:handles', randomWeightsWhen: archetypeWeights.handleStyle,
  },
  {
    key: 'car.licensePlates', type: 'bool', owner, label: 'Placas',
    description: 'Placas dianteira e traseira no formato Mercosul (400 × 130 mm).',
    defaultValue: true, trueWeight: 0.8,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:plates',
  },
];
