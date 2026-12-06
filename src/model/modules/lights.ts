// Capability module `lights` (docs/vehicles/modules/lights.md).
// Builds lamp bezels, lenses and emitters on lamp sockets offered by a family.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { VectorTuple } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';

export const LIGHTS_MODULE_ID = 'lights';
export const LIGHTS_MODULE_VERSION = 7;

/**
 * `light-bar` is the front LED strip between the headlamps (`lights.lightBarFront`): its socket sits on the vehicle's
 * symmetry plane (`side: 'center'`) and `maxWidth` is the room between the lamps' outer edges; the module trims it to
 * the gap between the headlamps it actually builds.
 * `tail-bar` is its rear counterpart (`lights.taillampShape = 'full-bar'`): the strip that joins the two taillamps. It
 * crosses the tailgate or trunk lid, so its socket names the lid's `attachGroup` and the lamp rides that pivot.
 */
export type LampRole = 'headlamp' | 'taillamp' | 'fog' | 'light-bar' | 'tail-bar';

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
  /**
   * The family opens the body along `lampOpenings` (generators/modules/lights.ts): the housing sinks into the
   * body and the lens front lies on this socket plane, like a real lamp fitted in its cutout.
   */
  readonly flush?: boolean;
  /**
   * Height of the mounting surface along `normal` at (u, v) of the socket frame (u = right, v = up), relative to
   * `position`; null where the surface is absent. Lets flush lamps follow the body's curvature.
   */
  readonly surface?: (u: number, v: number) => number | null;
  /** Pocket where a pop-up headlamp stows closed; offered by families whose nose can hold one. */
  readonly retract?: RetractMount;
  /**
   * A lamp on a movable panel (the rear bar on the liftgate or trunk lid) names the panel's group and its node origin
   * (the hinge); the module builds the lamp parts in that node's frame, like a glazing aperture on a door.
   */
  readonly attachGroup?: string;
  readonly attachOrigin?: VectorTuple;
}

/**
 * What the rear of a body must offer for a taillamp shape. The module owns the shape, the family reads this table to
 * offer the right place: `tall` shapes (a lamp that climbs the rear pillar) get the whole height between the bumper and
 * the lower-body top; `connected` shapes (the full-width bar) also get a `tail-bar` socket across the lid.
 */
export interface TailLampProfile {
  readonly tall: boolean;
  readonly connected: boolean;
}

const COMPACT_TAIL: TailLampProfile = { tall: false, connected: false };

export const TAIL_LAMP_PROFILES: Readonly<Record<string, TailLampProfile>> = {
  pillar: { tall: true, connected: false },
  'full-bar': { tall: false, connected: true },
};

export function tailLampProfile(shape: string): TailLampProfile {
  return TAIL_LAMP_PROFILES[shape] ?? COMPACT_TAIL;
}

/**
 * Pocket on the body's top surface for a retractable (pop-up) headlamp. Its frame has u = right, v = forward along
 * the surface and w = the outward normal, with no sideways tilt, so the pod hinges about the vehicle's x axis.
 */
export interface RetractMount {
  /** Center of the pocket on the surface. */
  readonly position: VectorTuple;
  /** Outward normal at the center, tilted only fore/aft (x component 0). */
  readonly normal: VectorTuple;
  /** Vehicle forward; becomes the frame's v axis once projected on the surface. */
  readonly forward: VectorTuple;
  /** Largest opening the body allows, convex, in (u, v) of the mount frame. */
  readonly outline: readonly (readonly [number, number])[];
  /** Body height along `normal` at (u, v), like LampSocket.surface. */
  readonly surface?: (u: number, v: number) => number | null;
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
      { value: 'popup', label: 'Escamoteável (RX-7)', description: 'Farol retrátil: a tampa na cor da carroceria fecha rente ao bico e abre girando para cima.', icon: 'lamp-popup', weight: 0.7 },
    ],
    previewTags: ['headlamp'],
    previewView: 'front',
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'lights:head',
  },
  {
    key: 'lights.headlampWidthFrac',
    type: 'float',
    owner: LIGHTS_MODULE_ID,
    label: 'Largura do farol',
    description: 'Fração da largura que a fáscia oferece ao farol (1 = tudo). Faróis reais vão de finos LED a blocos largos.',
    min: 0.5,
    max: 1,
    step: 0.05,
    defaultValue: 1,
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:fitment',
  },
  {
    key: 'lights.headlampHeightMm',
    type: 'int',
    owner: LIGHTS_MODULE_ID,
    label: 'Altura do farol',
    unit: 'mm',
    description: 'Altura do farol. 0 = automática (a da fáscia); a fáscia limita ao espaço que existe entre o para-choque e o capô.',
    min: 0,
    max: 220,
    step: 5,
    defaultValue: 0,
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:fitment',
  },
  {
    key: 'lights.headlampCenterHeightMm',
    type: 'int',
    owner: LIGHTS_MODULE_ID,
    label: 'Altura do centro do farol',
    unit: 'mm',
    description: 'Altura do centro do farol em relação ao chão (norma: 500–1200 mm). 0 = automática; a fáscia limita ao espaço livre.',
    min: 0,
    max: 1200,
    step: 10,
    defaultValue: 0,
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:fitment',
  },
  {
    key: 'lights.taillampWidthFrac',
    type: 'float',
    owner: LIGHTS_MODULE_ID,
    label: 'Largura da lanterna',
    description: 'Largura da lanterna traseira fixa em relação ao padrão (1 = padrão; lanternas reais vão de 250 a 450 mm por lado). Lanternas maiores estreitam a tampa e o vidro traseiro.',
    min: 0.6,
    max: 1.5,
    step: 0.05,
    defaultValue: 1,
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:fitment',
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
      { value: 'tricolor-block', label: 'Bloco tricolor', description: 'Bloco retangular em faixas: seta âmbar, lanterna e freio vermelhos (a faixa maior) e ré branca, como nos populares dos anos 80.', icon: 'tail-block' },
      { value: 'pillar', label: 'Vertical alta', description: 'Unidade alta e estreita no pilar traseiro, com células empilhadas: lanterna e freio, seta e ré (peruas, SUVs e picapes).', icon: 'tail-pillar' },
      { value: 'l-cell', label: 'Célula em L', description: 'Duas células em L: coluna vertical no canto e pé horizontal embaixo, como nos hatches atuais de lanterna em duas peças.', icon: 'tail-l' },
      { value: 'dual-round', label: 'Dupla redonda', description: 'Duas lanternas circulares por lado, a de dentro com seta e ré (esportivos japoneses e americanos).', icon: 'tail-dual' },
      { value: 'triple-round', label: 'Tripla redonda', description: 'Três lanternas circulares por lado, a de dentro com seta e ré (clássicos americanos, RX-7).', icon: 'tail-triple' },
      { value: 'tri-bar', label: 'Três barras', description: 'Três barras verticais por lado, com seta e ré na base das barras de fora e de dentro (cupês esportivos clássicos).', icon: 'tail-tribar' },
      { value: 'slim-strip', label: 'Faixa de LED', description: 'Faixa fina e comprida de LED no canto da traseira, com seta e ré nas pontas.', icon: 'tail-slim' },
      { value: 'full-bar', label: 'Barra de ponta a ponta', description: 'Barra de LED contínua que cruza a tampa traseira e liga as duas lanternas. Só existe em carrocerias com tampa ou porta-malas.', icon: 'tail-fullbar' },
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
      { value: 'eyebrow', label: 'Sobrancelha', description: 'Filete fino de LED acima do projetor, inclinado para fora.', icon: 'drl-eyebrow' },
      { value: 'four-point', label: 'Quatro pontos', description: 'Quatro pontos de LED nos cantos do farol.', icon: 'drl-fourpoint' },
      { value: 'light-bar', label: 'Barra de luz', description: 'Barra contínua de LED de ponta a ponta do farol.', icon: 'drl-bar' },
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
    key: 'lights.lightBarFront',
    type: 'bool',
    owner: LIGHTS_MODULE_ID,
    label: 'Barra de luz dianteira',
    description: 'Filete contínuo de LED que cruza a frente de um farol ao outro, embutido logo abaixo do capô (Taycan, Ioniq, ID). Acende junto com a luz diurna e faz a grade descer.',
    defaultValue: false,
    availableWhen: (parameters) => parameters['lights.headlampShape'] !== 'popup',
    unavailableHint: 'A barra de luz dianteira não existe com faróis escamoteáveis: o bico guarda os faróis num bolsão, onde a barra passaria. Escolha outro formato de farol.',
    group: 'lights',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'lights:lightbar',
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
