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

/** Side doors the body really has: the tailgate of hatch-type bodies counts as a door (3/5) but is not one. */
export function sideDoorsOf(parameters: ParameterRecord): 2 | 4 {
  const doors = parameters['car.doorCount'];
  return doors === '4' || doors === '5' ? 4 : 2;
}

/** Noses of the cars that really are open cockpits: the single-seater and the 1900 horseless carriage. */
const COCKPIT_NOSES: readonly string[] = ['aero-formula', 'vintage-brass'];

/**
 * Whether a roof type exists on these parameters (docs/vehicles/families/ground.car.md §4.6). Open tops need two side
 * doors: behind the seats lies the stowed top (or the roll hoop), so a rear row of seats and rear doors would sit under
 * the cover. Wagons and pickups keep their fixed roof; the open cockpit belongs to the F1 and 1900 noses only.
 */
export function roofAvailable(roof: string, parameters: ParameterRecord): boolean {
  if (roof === 'hardtop') return true;
  if (!bodyIs('sedan', 'hatch', 'suv')(parameters) || sideDoorsOf(parameters) !== 2) return false;
  if (roof === 'open-cockpit') return bodyIs('sedan', 'hatch')(parameters) && COCKPIT_NOSES.includes(String(parameters['car.noseShape']));
  return true;
}

/**
 * Whether a rear-lid opening exists on these parameters (docs/vehicles/families/ground.car.md §4.10). The roof-hinged
 * liftgate fits every tailgate body; a split or side-hinged door needs the tall, boxy tail of a wagon or SUV, and the
 * side door also an upright rear (a sloped one would swing its top corner through the roof), the split lid a closed roof
 * (its upper half is the rear glass).
 */
export function hatchStyleAvailable(style: string, parameters: ParameterRecord): boolean {
  if (style === 'liftgate') return true;
  if (!bodyIs('wagon', 'suv')(parameters)) return false;
  if (style === 'split') return parameters['car.roofType'] !== 'convertible-open';
  return style === 'side-swing' && parameters['car.rearShape'] === 'upright';
}

const ROOF_TWO_DOORS_HINT = (label: string): string =>
  `${label} exige 2 portas laterais (Sedã de 2 portas, Hatch ou SUV de 3 portas): atrás dos bancos ficam o compartimento da capota ou o arco do teto, então não cabem banco traseiro nem portas traseiras. Perua e picape mantêm o teto fixo.`;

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
      { value: 'sixties', label: 'Anos 60', description: 'Ombros redondos, para-choques finos cromados, frisos e faróis redondos (Fusca, Mini, Opala).', icon: 'era-60s', weight: 0 },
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
    key: 'car.roofType', type: 'part', owner, label: 'Capota e teto',
    description: 'Configuração estrutural do teto: rígido, conversível aberto com santantônio, capota de lona, targa ou cockpit aberto.',
    defaultValue: 'hardtop',
    choices: [
      { value: 'hardtop', label: 'Teto rígido', description: 'Capota rígida fechada na cor da carroceria.', icon: 'roof-hardtop', weight: 8 },
      {
        value: 'convertible-open', label: 'Conversível aberto', description: 'Capota recolhida sob a cobertura (tonneau) atrás dos bancos, com os arcos santantônio logo atrás dos encostos.',
        icon: 'roof-convertible', weight: 0.35, availableWhen: (p) => roofAvailable('convertible-open', p), unavailableHint: ROOF_TWO_DOORS_HINT('Conversível aberto'),
      },
      {
        value: 'convertible-soft', label: 'Capota de lona', description: 'Conversível com capota de tecido escura levantada.',
        icon: 'roof-soft', weight: 0.25, availableWhen: (p) => roofAvailable('convertible-soft', p), unavailableHint: ROOF_TWO_DOORS_HINT('Capota de lona'),
      },
      {
        value: 'targa', label: 'Targa', description: 'Painel do teto removido sobre os bancos dianteiros; o arco estrutural fica atrás dos encostos e a traseira segue fechada.',
        icon: 'roof-targa', weight: 0.25, availableWhen: (p) => roofAvailable('targa', p), unavailableHint: ROOF_TWO_DOORS_HINT('Targa'),
      },
      {
        value: 'open-cockpit', label: 'Cockpit aberto', description: 'Cabine aberta de monoposto (frente Monoposto F1) ou de réplica pioneira (frente Radiador 1900).',
        icon: 'roof-cockpit', weight: 0, availableWhen: (p) => roofAvailable('open-cockpit', p),
        unavailableHint: 'Cockpit aberto só existe em monoposto (frente Monoposto F1) e em réplica pioneira (frente Radiador 1900), sempre com 2 portas laterais. Escolha uma dessas frentes e 2 portas em Sedã ou Hatch.',
      },
    ],
    previewTags: ['body', 'roof'], previewView: 'three-quarter',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof-type', randomOrder: -27,
  },
  {
    key: 'car.lengthMeters', type: 'float', owner, label: 'Comprimento', unit: 'm',
    description: 'Comprimento total, para-choque a para-choque.',
    min: 2.9, max: 5.2, step: 0.01, defaultValue: 3.85,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -20,
    randomRangeWhen: archetypeRange.length,
  },
  {
    key: 'car.widthMeters', type: 'float', owner, label: 'Largura', unit: 'm',
    description: 'Largura da carroceria sem retrovisores.',
    min: 1.38, max: 1.92, step: 0.01, defaultValue: 1.66,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -19,
    randomRangeWhen: archetypeRange.width,
  },
  {
    key: 'car.heightMeters', type: 'float', owner, label: 'Altura', unit: 'm',
    description: 'Altura total do chão ao teto, sem racks.',
    min: 1.2, max: 1.85, step: 0.01, defaultValue: 1.46,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions', randomOrder: -19,
    randomRangeWhen: archetypeRange.height,
  },
  {
    key: 'car.wheelbaseMeters', type: 'float', owner, label: 'Entre-eixos', unit: 'm',
    description: 'Distância entre os centros das rodas dianteiras e traseiras.',
    min: 2.0, max: 3.2, step: 0.01, defaultValue: 2.48,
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
    description: 'Distância da base do para-brisa até o eixo dianteiro. Hatch atual fica em torno de 0,30 m; sedã com motor longitudinal passa de 0,40 m. Valores baixos aproximam a cabine da frente (visual de monovolume).',
    min: 0, max: 0.6, step: 0.01, defaultValue: 0.32,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
    randomRangeWhen: archetypeRange.dashToAxle,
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
    description: 'Ângulo do para-brisa medido a partir da vertical (34° é o Mini clássico em pé; 68°, um esportivo deitado).',
    min: 34, max: 68, step: 1, defaultValue: 56,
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
      { value: 'fastback', label: 'Fastback longo', description: 'Vidro traseiro bem deitado do teto até a cauda (RX-7, Mustang).', icon: 'rear-fastback', weight: 0, availableWhen: bodyIs('hatch', 'sedan', 'suv'), unavailableHint: 'Fastback longo existe só para hatch, sedã e SUV.' },
    ],
    previewTags: ['body'], previewView: 'side',
    visibleWhen: (p) => p['car.bodyStyle'] !== 'pickup',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:rear', randomWeightsWhen: archetypeWeights.rearShape,
  },
  {
    key: 'car.hatchStyle', type: 'part', owner, label: 'Abertura traseira',
    description: 'Como a tampa traseira de hatch, perua e SUV abre.',
    defaultValue: 'liftgate',
    choices: [
      { value: 'liftgate', label: 'Basculante', description: 'Tampa única presa no teto, sobe inteira.', icon: 'hatch-liftgate', weight: 0.7 },
      {
        value: 'side-swing', label: 'Porta lateral', description: 'Porta presa na lateral direita, abre como porta de armário (SUV clássico).', icon: 'hatch-side', weight: 0.15,
        availableWhen: (p) => hatchStyleAvailable('side-swing', p), unavailableHint: 'Porta lateral existe só em perua e SUV com traseira vertical.',
      },
      {
        value: 'split', label: 'Bipartida', description: 'Vidro sobe preso no teto; a parte de baixo desce como uma caçamba.', icon: 'hatch-split', weight: 0.15,
        availableWhen: (p) => hatchStyleAvailable('split', p), unavailableHint: 'Tampa bipartida existe só em perua e SUV de teto fechado.',
      },
    ],
    previewTags: ['body'], previewView: 'rear',
    visibleWhen: hasRearHatch,
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:hatch-style',
  },
  {
    key: 'car.deckLengthMeters', type: 'float', owner, label: 'Tampa do porta-malas', unit: 'm',
    description: 'Comprimento horizontal da tampa do porta-malas do sedã.',
    min: 0.3, max: 0.95, step: 0.01, defaultValue: 0.6,
    visibleWhen: bodyIs('sedan'),
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:rear',
  },
  {
    key: 'car.roofArchPct', type: 'int', owner, label: 'Arco do teto', unit: '%',
    description: 'Arredonda o teto até encostar no para-brisa e no vidro traseiro numa linha só (Fusca 100, Ka 60).',
    min: 0, max: 100, step: 1, defaultValue: 0,
    visibleWhen: (p) => p['car.bodyStyle'] !== 'pickup',
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.fenderStyle', type: 'part', owner, label: 'Para-lamas',
    description: 'Para-lamas embutidos na lateral ou separados do corpo, com estribo e faróis em cima.',
    defaultValue: 'integrated',
    choices: [
      { value: 'integrated', label: 'Embutidos', description: 'Lateral contínua, como nos carros desde os anos 50.', icon: 'fender-integrated' },
      { value: 'pontoon', label: 'Separados', description: 'Para-lamas soltos do corpo, estribo entre eles e faróis em cima (Fusca).', icon: 'fender-pontoon', weight: 0, availableWhen: bodyIs('hatch', 'sedan'), unavailableHint: 'Para-lamas separados existem só em hatch e sedã.' },
    ],
    previewTags: ['body'], previewView: 'three-quarter',
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:fenders',
  },
  {
    key: 'car.noseShape', type: 'part', owner, label: 'Frente',
    description: 'Formato do capô, do arredondado da ponta e dos cantos dianteiros.',
    defaultValue: 'rounded',
    choices: [
      { value: 'rounded', label: 'Arredondada', description: 'Capô curvo e cantos largos.', icon: 'body-rounded' },
      { value: 'wedge', label: 'Cunha', description: 'Capô baixo e inclinado (aceita faróis escamoteáveis RX-7).', icon: 'body-wedge' },
      { value: 'boxy', label: 'Quadrada', description: 'Capô alto e plano, cantos vivos.', icon: 'body-boxy' },
      { value: 'domed', label: 'Abaulada', description: 'Capô em curva que desce até o para-choque (Fusca, 911 clássico).', icon: 'body-domed', weight: 0 },
      { value: 'aero-formula', label: 'Monoposto F1', description: 'Bico estreito aerodinâmico com asa dianteira multi-elemento.', icon: 'body-formula' },
      { value: 'vintage-brass', label: 'Radiador 1900', description: 'Frente vertical clássica dos primeiros automóveis com tampa de radiador.', icon: 'body-vintage' },
    ],
    previewTags: ['body'], previewView: 'three-quarter',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:nose', randomWeightsWhen: archetypeWeights.nose,
  },
  {
    key: 'car.characterLine', type: 'part', owner, label: 'Linha de caráter',
    description: 'Vinco ou escultura lateral abaixo da linha de cintura.',
    defaultValue: 'smooth',
    choices: [
      { value: 'smooth', label: 'Lisa', description: 'Lateral limpa sem vinco marcado.', icon: 'line-smooth' },
      { value: 'crease', label: 'Vincada', description: 'Vinco clássico marcado ao longo das portas.', icon: 'line-crease' },
      { value: 'sculpted', label: 'Duplo vinco', description: 'Vinco profundo esportivo com ombro pronunciado.', icon: 'line-sculpted' },
      { value: 'channel', label: 'Baixo-relevo', description: 'Canaleta lateral escavada ao longo das portas.', icon: 'line-channel' },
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
      { value: 'bar', label: 'Barra', description: 'Barra cromada atravessando a frente.', icon: 'grille-bar' },
      { value: 'twin-kidney', label: 'Dupla esportiva', description: 'Dupla tomada central dividida com aletas verticais.', icon: 'grille-kidney' },
      { value: 'vintage-vertical', label: 'Vertical clássica', description: 'Grade vertical alta com aletas cromadas de época.', icon: 'grille-vintage' },
    ],
    previewTags: ['grille'], previewView: 'front',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:grille', randomWeightsWhen: archetypeWeights.grille,
  },
  {
    key: 'car.bumperStyle', type: 'part', owner, label: 'Para-choques',
    description: 'Estilo e acabamento dos para-choques, splitters e difusor traseiro com recortes de escapamento.',
    defaultValue: 'body-color',
    choices: [
      { value: 'body-color', label: 'Cor do carro', description: 'Pintados na cor principal com difusor integrado.', icon: 'bumper-body' },
      { value: 'black-plastic', label: 'Plástico preto', description: 'Plástico texturizado sem pintura.', icon: 'bumper-black' },
      { value: 'chrome', label: 'Cromado', description: 'Lâmina cromada clássica.', icon: 'bumper-chrome' },
      { value: 'tuner-splitter', label: 'Kit Tuning + Splitter', description: 'Splitter dianteiro estendido com hastes e difusor traseiro profundo.', icon: 'bumper-tuner' },
      { value: 'vintage-bar', label: 'Barra clássica', description: 'Lâmina tubular clássica sobre suportes metálicos.', icon: 'bumper-vintage' },
    ],
    previewTags: ['bumper'], previewView: 'front',
    group: 'body', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:bumper', randomWeightsWhen: archetypeWeights.bumper,
  },
  {
    key: 'car.hoodStyle', type: 'part', owner, label: 'Capô',
    description: 'Customização do capô inspirada em Need for Speed e Juiced 2 (ressalto V8, tomadas de ar e extratores).',
    defaultValue: 'stock',
    choices: [
      { value: 'stock', label: 'Original liso', description: 'Capô original sem tomadas extras.', icon: 'hood-stock', weight: 6 },
      { value: 'power-dome', label: 'Ressalto V8', description: 'Ressalto central musculoso com fenda frontal.', icon: 'hood-dome', weight: 0.9 },
      { value: 'twin-scoop', label: 'Dupla tomada', description: 'Duas entradas frontais de indução forçada (Ram Air).', icon: 'hood-scoop', weight: 0.6 },
      { value: 'vented-tuner', label: 'Extratores Tuning', description: 'Aletas laterais escavadas para saída de ar quente.', icon: 'hood-vented', weight: 0.7 },
      { value: 'carbon-tuner', label: 'Fibra de carbono', description: 'Capô escuro leve com extratores de calor integrados.', icon: 'hood-carbon', weight: 0.3 },
    ],
    previewTags: ['hood', 'body'], previewView: 'three-quarter',
    group: 'details', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:hood',
  },
  {
    key: 'car.sideSkirtStyle', type: 'part', owner, label: 'Saias laterais',
    description: 'Saias aerodinâmicas sob as soleiras das portas.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Original', description: 'Soleira padrão da carroceria.', icon: 'skirt-none', weight: 5 },
      { value: 'sport-blade', label: 'Saia esportiva', description: 'Extensão na cor do carro com lâmina aerodinâmica inferior.', icon: 'skirt-sport', weight: 1.2 },
      { value: 'tuner-vented', label: 'Saia Tuning + Duto', description: 'Saia rebaixada com tomada lateral para freios traseiros.', icon: 'skirt-tuner', weight: 0.7 },
      { value: 'wide-aero', label: 'Assoalho Aero / F1', description: 'Fundo plano estendido com defletores laterais (bargeboards).', icon: 'skirt-aero', weight: 0.1 },
    ],
    previewTags: ['body'], previewView: 'side',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:skirts',
  },
  {
    key: 'car.moldingStyle', type: 'part', owner, label: 'Frisos laterais',
    description: 'Frisos aplicados nas portas laterais.',
    defaultValue: 'era-default',
    choices: [
      { value: 'era-default', label: 'Padrão da época', description: 'Friso lateral automático conforme a época de design.', icon: 'molding-era', weight: 5 },
      { value: 'none', label: 'Sem frisos', description: 'Portas limpas sem friso de proteção.', icon: 'molding-none', weight: 1.5 },
      { value: 'chrome-spear', label: 'Filete cromado', description: 'Friso metálico polido ao longo das portas.', icon: 'molding-chrome', weight: 0.9 },
      { value: 'black-rub', label: 'Borrachão preto', description: 'Friso largo de borracha preta contra impactos.', icon: 'molding-black', weight: 0.9 },
      { value: 'sport-blade', label: 'Lâmina esportiva', description: 'Friso baixo esculpido com filete acetinado.', icon: 'molding-sport', weight: 0.8 },
    ],
    previewTags: ['door', 'trim'], previewView: 'side',
    group: 'details', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:moldings',
  },
  {
    key: 'car.cladding', type: 'part', owner, label: 'Proteções de caixa de roda',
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
    description: 'Aerofólio traseiro (defletor, rabo de pato, asa esportiva, GT Tuning ou Fórmula 1).',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Nenhum', description: 'Teto e traseira limpos.', icon: 'spoiler-none', weight: 4 },
      { value: 'roof-lip', label: 'Defletor', description: 'Aba curta na borda do teto ou da tampa.', icon: 'spoiler-lip', weight: 1 },
      { value: 'ducktail', label: 'Rabo de pato', description: 'Spoiler integrado arrebitado na borda traseira.', icon: 'spoiler-ducktail', weight: 0.7 },
      { value: 'wing', label: 'Asa esportiva', description: 'Asa aerodinâmica sobre suportes.', icon: 'spoiler-wing', weight: 0.4 },
      { value: 'gt-wing', label: 'Asa GT Tuning', description: 'Aerofólio alto de pista com suportes duplos e endplates largos.', icon: 'spoiler-gt', weight: 0.25 },
      { value: 'formula-wing', label: 'Asa Fórmula 1', description: 'Aerofólio traseiro multi-elemento de monoposto.', icon: 'spoiler-formula', weight: 0 },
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
    visibleWhen: (p) => (p['car.roofType'] ?? 'hardtop') === 'hardtop',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof', randomWeightsWhen: archetypeWeights.sunroof,
  },
  {
    key: 'car.archFlareMeters', type: 'float', owner, label: 'Saliência do para-lama', unit: 'm',
    description: 'Deslocamento lateral do para-lama em volta de cada roda (DrivAerNet "fenders arch offset", −25…+55 mm): positivo infla o arco como um alargador; negativo recolhe. Cheio na altura do arco, some no ombro e ao longo do carro.',
    min: -0.025, max: 0.055, step: 0.005, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:stance',
    // The draw keeps the old 0–5 cm range: a tucked fender is a deliberate choice.
    randomRangeWhen: () => ({ min: 0, max: 0.05, mode: 0 }),
  },
  {
    key: 'car.twoToneRoof', type: 'bool', owner, label: 'Teto em dois tons',
    description: 'Pinta o teto com a cor secundária da paleta.',
    defaultValue: false, trueWeight: 0.25,
    visibleWhen: (p) => (p['car.roofType'] ?? 'hardtop') === 'hardtop',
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
  // ---- Mirrors and door handles (DrivAerNet++ groups C and F, ADR-19). Fixed (never randomized); 0 = the base shape. ----
  // The CFD ranges (Table 5) are tiny for the mirror shifts (−10…+20 mm X, −5…+10 mm Z): the studio widens them.
  {
    key: 'car.mirrorYawDegrees', type: 'int', owner, label: 'Giro do retrovisor', unit: '°',
    description: 'Gira a carcaça do retrovisor em torno do eixo vertical da sua base (DrivAerNet C "side mirrors rotation", −20…+20°): positivo vira a ponta para trás, como um retrovisor recolhendo; negativo, para a frente. A base continua presa à porta.',
    min: -20, max: 20, step: 1, defaultValue: 0,
    visibleWhen: (p) => p['car.mirrors'] === true,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:mirrors',
  },
  {
    key: 'car.mirrorShiftForwardMm', type: 'int', owner, label: 'Retrovisor: avanço', unit: 'mm',
    description: 'Avança (+) ou recua (−) a carcaça do retrovisor ao longo do carro (DrivAerNet C "side mirrors translate X", −10…+20 mm; aqui −40…+60 para dar mais curso). O braço acompanha e a base não sai do lugar.',
    min: -40, max: 60, step: 1, defaultValue: 0,
    visibleWhen: (p) => p['car.mirrors'] === true,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:mirrors',
  },
  {
    key: 'car.mirrorShiftUpMm', type: 'int', owner, label: 'Retrovisor: altura', unit: 'mm',
    description: 'Sobe (+) ou desce (−) a carcaça do retrovisor (DrivAerNet C "side mirrors translate Z", −5…+10 mm; aqui −10…+40). O curso para baixo deixa a carcaça sempre acima da porta.',
    min: -10, max: 40, step: 1, defaultValue: 0,
    visibleWhen: (p) => p['car.mirrors'] === true,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:mirrors',
  },
  {
    key: 'car.handleThicknessMm', type: 'int', owner, label: 'Maçaneta: espessura', unit: 'mm',
    description: 'Quanto a maçaneta se projeta da porta, somado ao desenho do estilo (DrivAerNet F "door handles thickness", −20…+30 mm). Negativo achata até uns 2 mm; positivo faz uma alça mais saliente.',
    min: -20, max: 30, step: 1, defaultValue: 0,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:handles',
  },
  {
    key: 'car.handleShiftForwardMm', type: 'int', owner, label: 'Maçaneta: posição na porta', unit: 'mm',
    description: 'Avança (+) ou recua (−) a maçaneta ao longo da porta (DrivAerNet F "door handles X position", −50…+50 mm). A concha acompanha e o conjunto segue a curva da lataria.',
    min: -50, max: 50, step: 1, defaultValue: 0,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:handles',
  },
  {
    key: 'car.handleShiftUpMm', type: 'int', owner, label: 'Maçaneta: altura', unit: 'mm',
    description: 'Sobe (+) ou desce (−) a maçaneta na porta (DrivAerNet F "door handles Z position", −30…+30 mm). Para cima ela para onde a porta começa a curvar para o ombro; o conjunto gira para acompanhar a lataria.',
    min: -30, max: 30, step: 1, defaultValue: 0,
    group: 'details', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:handles',
  },
  {
    key: 'car.licensePlates', type: 'bool', owner, label: 'Placas',
    description: 'Placas dianteira e traseira no formato Mercosul (400 × 130 mm).',
    defaultValue: true, trueWeight: 0.8,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:plates',
  },
  // ---- Body morphs (plans 2.4/2.5), defined like the DrivAerNet++ parametric DrivAer (groups B, E, G, H; ADR-14). ----
  // Each is a smooth, local deformation of the section functions, so loft, interior, cuts and detectors all follow it.
  // Fixed (never randomized); the default reproduces the previous geometry.
  {
    key: 'car.archClearanceMm', type: 'int', owner, label: 'Folga da caixa de roda', unit: 'mm',
    description: 'Distância entre o pneu e a borda da caixa de roda. Esportivos 20–30 mm, carros comuns 30–45 mm, fora-de-estrada 40–60 mm.',
    min: 15, max: 70, step: 1, defaultValue: 32,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:stance',
  },
  {
    key: 'car.beltRiseMm', type: 'int', owner, label: 'Subida da linha de cintura', unit: 'mm',
    description: 'Ajuste da subida da base dos vidros para trás, somado ao valor típico da época (0 = o da época). Positivo dá o visual de cunha moderna.',
    min: -20, max: 50, step: 1, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.pillarThicknessPct', type: 'int', owner, label: 'Espessura das colunas A, B e C', unit: '%',
    description: 'Engrossa (+) ou afina (−) as três colunas juntas, como no DrivAerNet (−15…+5 % na base de CFD; aqui até +30 % para estilos mais pesados). Afeta o tamanho dos vidros laterais.',
    min: -15, max: 30, step: 1, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.frontBumperLengthMm', type: 'int', owner, label: 'Comprimento do para-choque dianteiro', unit: 'mm',
    description: 'Avança (+) ou recua (−) o nariz sem mexer no entre-eixos (DrivAerNet H, −25…+60 mm). Afeta o comprimento total.',
    min: -25, max: 60, step: 1, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.frontBumperCurvature', type: 'float', owner, label: 'Curvatura do para-choque dianteiro',
    description: 'Quanto a frente se abaula em planta (DrivAerNet H, −0,4…+1): positivo arredonda os cantos e afina o nariz; negativo deixa a frente mais reta.',
    min: -0.4, max: 1, step: 0.05, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.rearWindowLengthMm', type: 'int', owner, label: 'Comprimento do vidro traseiro', unit: 'mm',
    description: 'Alonga (+) ou encurta (−) o vidro traseiro ao longo do carro (DrivAerNet D, −95…+150 mm); o teto acaba mais cedo ou mais tarde.',
    min: -95, max: 150, step: 5, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.trunklidAngleDegrees', type: 'int', owner, label: 'Ângulo da tampa do porta-malas', unit: '°',
    description: 'Inclinação da tampa do sedã (DrivAerNet B, −8…+20°): positivo desce para a traseira, negativo levanta a borda como um bico de pato.',
    min: -8, max: 20, step: 1, defaultValue: 0,
    visibleWhen: bodyIs('sedan'),
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.trunklidCurvature', type: 'float', owner, label: 'Curvatura da tampa do porta-malas',
    description: 'Abaulamento da tampa do sedã ao longo do carro (DrivAerNet G, −0,4…+0,8): positivo faz uma tampa arredondada; negativo, côncava.',
    min: -0.4, max: 0.8, step: 0.05, defaultValue: 0,
    visibleWhen: bodyIs('sedan'),
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.noseTaperPct', type: 'float', owner, label: 'Afinamento do nariz (planta em gota)', unit: '%',
    description: 'Quanto a frente afina em planta, em % da meia-largura, a partir de 4 cm depois da caixa de roda dianteira: o nariz fica mais estreito que o meio do carro e os ombros ficam largos sobre as rodas (DrivAer, DrivAerNet). Positivo afina além do padrão (3,4 % no arredondado, 5,2 % na cunha); negativo alivia o afinamento de série até a lateral reta. Não mexe entre os eixos.',
    min: -2, max: 10, step: 0.5, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.tailTaperPct', type: 'float', owner, label: 'Afinamento da traseira (boat tail)', unit: '%',
    description: 'Quanto a traseira afina em planta, em % da meia-largura, a partir de 4 cm depois da caixa de roda traseira (boat tail do DrivAer). Positivo afina além do padrão (1,2 %); negativo alivia o afinamento de série. Em hatch, perua e SUV a cabine vai até a traseira: o afinamento é limitado para o teto não ficar para fora da lataria (aviso CAR_TAIL_TAPER_LIMITED).',
    min: -1, max: 10, step: 0.5, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.diffuserAngleDegrees', type: 'int', owner, label: 'Ângulo do difusor', unit: '°',
    description: 'O assoalho entre as rodas traseiras sobe em ângulo até a traseira, com aletas embaixo (DrivAerNet B, até 15°). 0 = assoalho plano.',
    min: 0, max: 15, step: 1, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
  {
    key: 'car.rampAngleDegrees', type: 'int', owner, label: 'Rampa do para-choque traseiro', unit: '°',
    description: 'A parte de baixo do para-choque traseiro sobe em rampa até a ponta (DrivAerNet B, até 15°); o para-choque acompanha. 0 = base reta.',
    min: 0, max: 15, step: 1, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'fixed', subSeedComponent: 'ground.car:aero',
  },
];
