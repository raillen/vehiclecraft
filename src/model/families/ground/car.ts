// Family `ground.car` — layer 3 (docs/vehicles/families/ground.car.md).
// Composes base + wheel-set + lights + glazing + powertrain explicitly and owns the `car.*` keys.
import { RECIPE_SCHEMA_VERSION } from '../../../app-version';
import { composeVehicleSchema, type ComposedSchema } from '../../assets/composition';
import type { AssetLod, AssetRecipe, Diagnostic, ParameterRecord, ParameterValue } from '../../assets/contract';
import {
  readNumber,
  readString,
  type ParameterDefinition,
} from '../../assets/parameter-schema';
import { DEFAULT_SEED } from '../../assets/seed';
import { BASE_MODULE } from '../../modules/base';
import { GLAZING_MODULE } from '../../modules/glazing';
import { LIGHTS_MODULE } from '../../modules/lights';
import { describePowertrainFeatures, POWERTRAIN_MODULE } from '../../modules/powertrain';
import { computeWheelDimensions, WHEEL_SET_MODULE, type WheelDimensions } from '../../modules/wheel-set';

export const CAR_FAMILY_ID = 'ground.car';
/** Bump whenever this family or any composed module changes generated output (FOUNDATION §Versões). */
export const CAR_GENERATOR_VERSION = 1;

const CAR_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'car.lengthMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Comprimento', unit: 'm',
    description: 'Comprimento total, para-choque a para-choque.',
    min: 3.3, max: 4.5, step: 0.01, defaultValue: 3.7,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions',
  },
  {
    key: 'car.widthMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Largura', unit: 'm',
    description: 'Largura da carroceria sem retrovisores.',
    min: 1.5, max: 1.85, step: 0.01, defaultValue: 1.62,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions',
  },
  {
    key: 'car.heightMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Altura', unit: 'm',
    description: 'Altura total do chão ao teto, sem racks.',
    min: 1.35, max: 1.7, step: 0.01, defaultValue: 1.45,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions',
  },
  {
    key: 'car.wheelbaseMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Entre-eixos', unit: 'm',
    description: 'Distância entre o centro das rodas dianteiras e traseiras.',
    min: 2.2, max: 2.75, step: 0.01, defaultValue: 2.4,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions',
  },
  {
    key: 'car.frontOverhangRatio', type: 'float', owner: CAR_FAMILY_ID, label: 'Balanço dianteiro', unit: 'fração',
    description: 'Parte do balanço total (comprimento − entre-eixos) que fica à frente do eixo dianteiro.',
    min: 0.45, max: 0.65, step: 0.01, defaultValue: 0.56,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:proportions',
  },
  {
    key: 'car.groundClearanceMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Vão livre', unit: 'm',
    description: 'Altura do assoalho em relação ao chão.',
    min: 0.1, max: 0.25, step: 0.005, defaultValue: 0.15,
    group: 'dimensions', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:stance',
  },
  {
    key: 'car.beltLineRatio', type: 'float', owner: CAR_FAMILY_ID, label: 'Linha de cintura', unit: 'fração',
    description: 'Altura da base dos vidros em fração da altura total.',
    min: 0.52, max: 0.7, step: 0.01, defaultValue: 0.62,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.windshieldRakeDegrees', type: 'float', owner: CAR_FAMILY_ID, label: 'Inclinação do para-brisa', unit: '°',
    description: 'Ângulo do para-brisa medido a partir da vertical.',
    min: 40, max: 68, step: 1, defaultValue: 56,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.tumblehomeRatio', type: 'float', owner: CAR_FAMILY_ID, label: 'Afinamento da cabine', unit: 'fração',
    description: 'Quanto o teto é mais estreito que a base dos vidros.',
    min: 0, max: 0.25, step: 0.01, defaultValue: 0.12,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:greenhouse',
  },
  {
    key: 'car.noseShape', type: 'part', owner: CAR_FAMILY_ID, label: 'Frente',
    description: 'Formato do capô e dos cantos dianteiros.',
    defaultValue: 'rounded',
    choices: [
      { value: 'rounded', label: 'Arredondada', description: 'Capô curvo e cantos largos.', icon: 'body-rounded' },
      { value: 'wedge', label: 'Cunha', description: 'Capô baixo e inclinado.', icon: 'body-wedge' },
      { value: 'boxy', label: 'Quadrada', description: 'Capô alto e plano, cantos vivos.', icon: 'body-boxy' },
    ],
    previewTags: ['body'], previewView: 'three-quarter',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:nose',
  },
  {
    key: 'car.rearShape', type: 'part', owner: CAR_FAMILY_ID, label: 'Traseira',
    description: 'Perfil da tampa traseira.',
    defaultValue: 'upright',
    choices: [
      { value: 'upright', label: 'Vertical', description: 'Tampa quase vertical, máximo porta-malas.', icon: 'rear-upright' },
      { value: 'sloped', label: 'Inclinada', description: 'Vidro traseiro deitado, perfil fastback.', icon: 'rear-sloped' },
      { value: 'kammback', label: 'Kammback', description: 'Inclinada em cima e cortada reta embaixo.', icon: 'rear-kamm' },
    ],
    previewTags: ['body'], previewView: 'side',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:rear',
  },
  {
    key: 'car.doorCount', type: 'part', owner: CAR_FAMILY_ID, label: 'Portas',
    description: 'Três portas (2 laterais + tampa) ou cinco portas (4 laterais + tampa).',
    defaultValue: '5',
    choices: [
      { value: '3', label: '3 portas', description: 'Portas longas e vidro de custódia.', icon: 'doors-3' },
      { value: '5', label: '5 portas', description: 'Coluna B e portas traseiras.', icon: 'doors-5' },
    ],
    previewTags: ['body', 'glazing'], previewView: 'side',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:doors',
  },
  {
    key: 'car.grilleStyle', type: 'part', owner: CAR_FAMILY_ID, label: 'Grade',
    description: 'Grade dianteira entre os faróis.',
    defaultValue: 'slot',
    choices: [
      { value: 'slot', label: 'Frisos', description: 'Frisos horizontais.', icon: 'grille-slot' },
      { value: 'mesh', label: 'Colmeia', description: 'Tela hexagonal escura.', icon: 'grille-mesh' },
      { value: 'closed', label: 'Fechada', description: 'Painel liso, típico de elétricos.', icon: 'grille-closed' },
      { value: 'bar', label: 'Barra', description: 'Uma barra cromada atravessando a frente.', icon: 'grille-bar' },
    ],
    previewTags: ['grille'], previewView: 'front',
    group: 'body', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:grille',
  },
  {
    key: 'car.bumperStyle', type: 'part', owner: CAR_FAMILY_ID, label: 'Para-choques',
    description: 'Material dos para-choques.',
    defaultValue: 'black-plastic',
    choices: [
      { value: 'body-color', label: 'Cor do carro', description: 'Pintados na cor principal.', icon: 'bumper-body' },
      { value: 'black-plastic', label: 'Plástico preto', description: 'Plástico texturizado sem pintura.', icon: 'bumper-black' },
      { value: 'chrome', label: 'Cromado', description: 'Lâmina cromada clássica.', icon: 'bumper-chrome', weight: 0.5 },
    ],
    previewTags: ['bumper'], previewView: 'front',
    group: 'body', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:bumper',
  },
  {
    key: 'car.spoiler', type: 'part', owner: CAR_FAMILY_ID, label: 'Aerofólio',
    description: 'Aerofólio traseiro.',
    defaultValue: 'none',
    choices: [
      { value: 'none', label: 'Nenhum', description: 'Teto limpo.', icon: 'spoiler-none', weight: 3 },
      { value: 'roof-lip', label: 'Defletor de teto', description: 'Aba curta na borda do teto.', icon: 'spoiler-lip' },
      { value: 'wing', label: 'Asa', description: 'Asa sobre suportes.', icon: 'spoiler-wing', weight: 0.5 },
    ],
    previewTags: ['spoiler', 'body'], previewView: 'rear',
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:spoiler',
  },
  {
    key: 'car.archFlareMeters', type: 'float', owner: CAR_FAMILY_ID, label: 'Alargador de para-lama', unit: 'm',
    description: 'Quanto a carroceria cresce para fora sobre cada roda.',
    min: 0, max: 0.05, step: 0.005, defaultValue: 0,
    group: 'body', affects: 'geometry', randomPolicy: 'triangular', subSeedComponent: 'ground.car:stance',
  },
  {
    key: 'car.twoToneRoof', type: 'bool', owner: CAR_FAMILY_ID, label: 'Teto em dois tons',
    description: 'Pinta o teto com a cor secundária da paleta.',
    defaultValue: false, trueWeight: 0.3,
    group: 'details', affects: 'both', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof',
  },
  {
    key: 'car.roofRails', type: 'bool', owner: CAR_FAMILY_ID, label: 'Rack de teto',
    description: 'Barras longitudinais sobre o teto.',
    defaultValue: false, trueWeight: 0.25,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:roof',
  },
  {
    key: 'car.mirrors', type: 'bool', owner: CAR_FAMILY_ID, label: 'Retrovisores',
    description: 'Retrovisores externos nas portas dianteiras.',
    defaultValue: true, trueWeight: 0.95,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:mirrors',
  },
  {
    key: 'car.licensePlates', type: 'bool', owner: CAR_FAMILY_ID, label: 'Placas',
    description: 'Placas dianteira e traseira no formato Mercosul (400 × 130 mm).',
    defaultValue: true, trueWeight: 0.8,
    group: 'details', affects: 'geometry', randomPolicy: 'weighted', subSeedComponent: 'ground.car:plates',
  },
];

const COMPOSED: ComposedSchema = composeVehicleSchema(
  BASE_MODULE,
  [
    {
      module: WHEEL_SET_MODULE,
      overrides: {
        'wheels.rimDiameterInches': { min: 12, max: 20, defaultValue: 14 },
        'wheels.tireWidthMm': { min: 135, max: 265, defaultValue: 175 },
        'wheels.tireAspectPercent': { min: 30, max: 80, defaultValue: 65 },
        'wheels.boltCount': { min: 3, max: 6, defaultValue: 4 },
      },
    },
    { module: LIGHTS_MODULE },
    { module: GLAZING_MODULE },
    { module: POWERTRAIN_MODULE },
  ],
  { id: CAR_FAMILY_ID, namespace: 'car', schema: CAR_SCHEMA },
);

export const CAR_PARAMETER_SCHEMA = COMPOSED.schema;
export const CAR_MODULES = COMPOSED.modules;

export const CAR_DEFAULT_PARAMETERS: ParameterRecord = Object.fromEntries(
  CAR_PARAMETER_SCHEMA.map((definition): [string, ParameterValue] => [definition.key, definition.defaultValue]),
);

export function createDefaultCarRecipe(lod: AssetLod = 0, seed: string = DEFAULT_SEED): AssetRecipe {
  return {
    schemaVersion: RECIPE_SCHEMA_VERSION,
    generatorId: CAR_FAMILY_ID,
    generatorVersion: CAR_GENERATOR_VERSION,
    seed,
    style: 'realistic-pbr',
    lod,
    lockedParameters: [],
    parameters: CAR_DEFAULT_PARAMETERS,
  };
}

export type NoseShape = 'rounded' | 'wedge' | 'boxy';
export type RearShape = 'upright' | 'sloped' | 'kammback';

/** Pure dimensional layout shared by validation and geometry (all values in meters, unscaled). */
export interface CarLayout {
  readonly wheel: WheelDimensions;
  readonly halfWidth: number;
  readonly halfTrack: number;
  readonly archRadius: number;
  readonly zNose: number;
  readonly zTail: number;
  readonly zFrontAxle: number;
  readonly zRearAxle: number;
  readonly zCowl: number;
  readonly zRoofFront: number;
  readonly zRoofRear: number;
  readonly zCabinRearBase: number;
  readonly yFloor: number;
  readonly yBelt: number;
  readonly yRoof: number;
  readonly yHoodFront: number;
  readonly yBumperTop: number;
  readonly noseCornerRadius: number;
  readonly tailCornerRadius: number;
  readonly greenhouseInset: number;
  readonly roofCornerRadius: number;
  readonly windshieldRakeRadians: number;
  readonly rearAngleRadians: number;
  /** Fraction of the rear opening height that is a vertical cut (kammback only). */
  readonly rearVerticalFraction: number;
  readonly noseShape: NoseShape;
  readonly rearShape: RearShape;
}

const NOSE_CORNER_RADIUS: Readonly<Record<NoseShape, number>> = { rounded: 0.32, wedge: 0.22, boxy: 0.1 };
const HOOD_DROP: Readonly<Record<NoseShape, number>> = { rounded: 0.13, wedge: 0.21, boxy: 0.05 };
const REAR_ANGLE_DEGREES: Readonly<Record<RearShape, number>> = { upright: 12, sloped: 50, kammback: 38 };

export const ARCH_CLEARANCE_METERS = 0.035;

export function computeCarLayout(parameters: ParameterRecord): CarLayout {
  const wheel = computeWheelDimensions(parameters);
  const length = readNumber(parameters, 'car.lengthMeters');
  const width = readNumber(parameters, 'car.widthMeters');
  const height = readNumber(parameters, 'car.heightMeters');
  const wheelbase = readNumber(parameters, 'car.wheelbaseMeters');
  const frontRatio = readNumber(parameters, 'car.frontOverhangRatio');
  const noseShape = readString(parameters, 'car.noseShape') as NoseShape;
  const rearShape = readString(parameters, 'car.rearShape') as RearShape;
  const rake = (readNumber(parameters, 'car.windshieldRakeDegrees') * Math.PI) / 180;
  const rearAngle = (REAR_ANGLE_DEGREES[rearShape] * Math.PI) / 180;

  const overhang = length - wheelbase;
  const zFrontAxle = wheelbase / 2;
  const zRearAxle = -wheelbase / 2;
  const zNose = zFrontAxle + overhang * frontRatio;
  const zTail = zRearAxle - overhang * (1 - frontRatio);
  const yBelt = height * readNumber(parameters, 'car.beltLineRatio');
  const cabinHeight = height - yBelt;
  const zCowl = zFrontAxle - 0.1;
  const zRoofFront = zCowl - cabinHeight * Math.tan(rake);
  const zCabinRearBase = zTail + 0.06;
  const rearVerticalFraction = rearShape === 'kammback' ? 0.3 : 0;
  const zRoofRear = zCabinRearBase + cabinHeight * (1 - rearVerticalFraction) * Math.tan(rearAngle);
  const yFloor = readNumber(parameters, 'car.groundClearanceMeters');

  return {
    wheel,
    halfWidth: width / 2,
    halfTrack: width / 2 - wheel.tireWidth / 2 - 0.02,
    archRadius: wheel.tireRadius + ARCH_CLEARANCE_METERS,
    zNose,
    zTail,
    zFrontAxle,
    zRearAxle,
    zCowl,
    zRoofFront,
    zRoofRear,
    zCabinRearBase,
    yFloor,
    yBelt,
    yRoof: height,
    yHoodFront: yBelt - HOOD_DROP[noseShape],
    yBumperTop: yFloor + 0.3,
    noseCornerRadius: NOSE_CORNER_RADIUS[noseShape],
    tailCornerRadius: 0.16,
    greenhouseInset: 0.06,
    roofCornerRadius: 0.08,
    windshieldRakeRadians: rake,
    rearAngleRadians: rearAngle,
    rearVerticalFraction,
    noseShape,
    rearShape,
  };
}

/** Top of the hood/deck centerline at a given z (lower body). */
export function computeHoodHeightAt(layout: CarLayout, z: number): number {
  if (z <= layout.zCowl) return layout.yBelt;
  const t = Math.min(1, (z - layout.zCowl) / Math.max(1e-6, layout.zNose - layout.zCowl));
  const eased = layout.noseShape === 'wedge' ? t : layout.noseShape === 'boxy' ? t * t * t : t * t;
  return layout.yBelt - (layout.yBelt - layout.yHoodFront) * eased;
}

function error(code: string, path: string, message: string, hint: string, relatedPaths: readonly string[]): Diagnostic {
  return { code, severity: 'error', path, message, hint, relatedPaths };
}

export function validateCarSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const layout = computeCarLayout(parameters);
  const wheelSize = ['wheels.rimDiameterInches', 'wheels.tireAspectPercent', 'wheels.tireWidthMm'];
  const archTop = layout.wheel.tireRadius * 2 + ARCH_CLEARANCE_METERS;
  const hoodAtAxle = computeHoodHeightAt(layout, layout.zFrontAxle);

  // 0.12 m keeps room for the sill corner and shoulder radii of the body section above the arch.
  if (archTop > Math.min(layout.yBelt, hoodAtAxle) - 0.12) {
    diagnostics.push(error(
      'CAR_WHEEL_TOO_TALL',
      'parameters.wheels.rimDiameterInches',
      `A roda tem ${(layout.wheel.tireRadius * 2).toFixed(2)} m de diâmetro e não cabe sob o capô e a linha de cintura (topo da caixa de roda em ${archTop.toFixed(2)} m).`,
      'Diminua o aro ou o perfil do pneu, ou aumente a altura do carro ou a linha de cintura.',
      [...wheelSize, 'car.heightMeters', 'car.beltLineRatio', 'car.noseShape'],
    ));
  }

  const frontOverhang = layout.zNose - layout.zFrontAxle;
  const rearOverhang = layout.zRearAxle - layout.zTail;
  if (frontOverhang < layout.archRadius + 0.15 || rearOverhang < layout.archRadius + 0.12) {
    diagnostics.push(error(
      'CAR_OVERHANG_TOO_SHORT',
      'parameters.car.wheelbaseMeters',
      `O balanço dianteiro (${frontOverhang.toFixed(2)} m) ou traseiro (${rearOverhang.toFixed(2)} m) é curto demais para envolver rodas de ${layout.archRadius.toFixed(2)} m de raio de caixa.`,
      'Reduza o entre-eixos, aumente o comprimento ou ajuste o balanço dianteiro.',
      ['car.lengthMeters', 'car.wheelbaseMeters', 'car.frontOverhangRatio', ...wheelSize],
    ));
  }

  const innerWell = layout.halfTrack - layout.wheel.tireWidth / 2 - 0.04;
  if (innerWell < 0.45) {
    diagnostics.push(error(
      'CAR_TIRES_TOO_WIDE',
      'parameters.wheels.tireWidthMm',
      `Os pneus de ${Math.round(layout.wheel.tireWidth * 1000)} mm deixam só ${(innerWell * 2).toFixed(2)} m de assoalho entre as caixas de roda (mínimo 0,90 m).`,
      'Use pneus mais estreitos ou aumente a largura do carro.',
      ['wheels.tireWidthMm', 'car.widthMeters'],
    ));
  }

  const roofLength = layout.zRoofFront - layout.zRoofRear;
  if (roofLength < 0.6) {
    diagnostics.push(error(
      'CAR_CABIN_TOO_SHORT',
      'parameters.car.windshieldRakeDegrees',
      `Com essa inclinação de para-brisa e essa traseira, o teto fica com só ${roofLength.toFixed(2)} m (mínimo 0,60 m).`,
      'Deixe o para-brisa mais em pé, escolha uma traseira mais vertical ou aumente o comprimento.',
      ['car.windshieldRakeDegrees', 'car.rearShape', 'car.lengthMeters', 'car.beltLineRatio', 'car.heightMeters'],
    ));
  }

  if (layout.yFloor >= layout.wheel.tireRadius * 1.6) {
    diagnostics.push(error(
      'CAR_FLOOR_ABOVE_WHEELS',
      'parameters.car.groundClearanceMeters',
      `O assoalho (${layout.yFloor.toFixed(2)} m) fica alto demais para rodas de ${layout.wheel.tireRadius.toFixed(2)} m de raio.`,
      'Reduza o vão livre ou use rodas maiores.',
      ['car.groundClearanceMeters', ...wheelSize],
    ));
  }

  const features = describePowertrainFeatures(parameters);
  const grille = readString(parameters, 'car.grilleStyle');
  if (!features.needsCoolingIntake && (grille === 'slot' || grille === 'mesh')) {
    diagnostics.push({
      code: 'CAR_ELECTRIC_OPEN_GRILLE',
      severity: 'info',
      path: 'parameters.car.grilleStyle',
      message: 'Carros elétricos quase não precisam de entrada de ar frontal; a grade aberta é só estética.',
      hint: 'Se quiser um visual típico de elétrico, escolha a grade "Fechada".',
      relatedPaths: ['powertrain.type'],
    });
  }

  return diagnostics;
}
