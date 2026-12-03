// Official presets. Each preset stores only the keys it changes; everything else uses schema defaults.
import type { ArtisticStyleId, ParameterRecord } from './assets/contract';
import { CAR_FAMILY_ID } from './families/ground/car';

export interface VehiclePreset {
  readonly id: string;
  readonly familyId: string;
  readonly label: string;
  readonly description: string;
  readonly seed: string;
  readonly style: ArtisticStyleId;
  readonly parameters: ParameterRecord;
}

export const VEHICLE_PRESETS: readonly VehiclePreset[] = [
  {
    id: 'car.popular-classico',
    familyId: CAR_FAMILY_ID,
    label: 'Popular clássico',
    description: 'Hatch compacto quadrado dos anos 1980–90, 3 portas, calotas e aro 13.',
    seed: 'popular-classico',
    style: 'realistic-pbr',
    parameters: {
      'car.lengthMeters': 3.65, 'car.widthMeters': 1.55, 'car.heightMeters': 1.42, 'car.wheelbaseMeters': 2.36,
      'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.doorCount': '3', 'car.windshieldRakeDegrees': 52,
      'car.tumblehomeRatio': 0.06, 'car.grilleStyle': 'slot', 'car.bumperStyle': 'black-plastic',
      'wheels.rimStyle': 'steel-hubcap', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
      'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
      'base.palette': 'factory-classic', 'base.paintFinish': 'gloss', 'base.wear': 0.2,
    },
  },
  {
    id: 'car.compacto-moderno',
    familyId: CAR_FAMILY_ID,
    label: 'Compacto moderno',
    description: 'Hatch de 5 portas atual, traseira inclinada, faróis alongados e liga de 5 raios.',
    seed: 'compacto-moderno',
    style: 'realistic-pbr',
    parameters: {
      'car.lengthMeters': 4.05, 'car.widthMeters': 1.75, 'car.heightMeters': 1.48, 'car.wheelbaseMeters': 2.58,
      'car.noseShape': 'rounded', 'car.rearShape': 'sloped', 'car.doorCount': '5', 'car.windshieldRakeDegrees': 60,
      'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.beltLineRatio': 0.64,
      'wheels.rimStyle': 'five-spoke', 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 16, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 55,
      'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound',
      'base.palette': 'midnight', 'base.paintFinish': 'metallic', 'base.wear': 0, 'base.dirt': 0.05,
    },
  },
  {
    id: 'car.hot-hatch',
    familyId: CAR_FAMILY_ID,
    label: 'Hot hatch',
    description: 'Esportivo de 3 portas, frente em cunha, asa traseira, escape duplo e pneus de perfil baixo.',
    seed: 'hot-hatch',
    style: 'realistic-pbr',
    parameters: {
      'car.lengthMeters': 4.0, 'car.widthMeters': 1.8, 'car.heightMeters': 1.42, 'car.wheelbaseMeters': 2.55,
      'car.groundClearanceMeters': 0.12, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.doorCount': '3',
      'car.windshieldRakeDegrees': 62, 'car.spoiler': 'wing', 'car.archFlareMeters': 0.03, 'car.grilleStyle': 'mesh',
      'car.bumperStyle': 'body-color', 'car.twoToneRoof': true,
      'wheels.rimStyle': 'multi-spoke', 'wheels.spokeCount': 10, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2d30',
      'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5,
      'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.fogLamps': true,
      'powertrain.exhaustLayout': 'center-twin', 'powertrain.exhaustTipDiameterMm': 80,
      'base.palette': 'racing', 'base.wear': 0.05,
    },
  },
  {
    id: 'car.eletrico-urbano',
    familyId: CAR_FAMILY_ID,
    label: 'Elétrico urbano',
    description: 'Hatch elétrico com grade fechada, traseira kammback, LED fino e vidros faceados.',
    seed: 'eletrico-urbano',
    style: 'stylized-hq',
    parameters: {
      'car.lengthMeters': 3.9, 'car.widthMeters': 1.76, 'car.heightMeters': 1.55, 'car.wheelbaseMeters': 2.6,
      'car.noseShape': 'rounded', 'car.rearShape': 'kammback', 'car.doorCount': '5', 'car.grilleStyle': 'closed',
      'car.bumperStyle': 'body-color', 'car.twoToneRoof': true, 'car.beltLineRatio': 0.6,
      'wheels.rimStyle': 'mesh', 'wheels.spokeCount': 7, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#f2f2ee',
      'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 195, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
      'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.emissiveIntensity': 0.6,
      'glazing.frameStyle': 'flush', 'glazing.opacity': 0.8,
      'powertrain.type': 'electric',
      'base.palette': 'urban-pastel', 'base.dirt': 0,
    },
  },
  {
    id: 'car.aventureiro',
    familyId: CAR_FAMILY_ID,
    label: 'Aventureiro rural',
    description: 'Hatch elevado com pneus de uso misto, rack de teto, para-choques pretos e alargadores.',
    seed: 'aventureiro-rural',
    style: 'realistic-pbr',
    parameters: {
      'car.lengthMeters': 3.85, 'car.widthMeters': 1.7, 'car.heightMeters': 1.6, 'car.wheelbaseMeters': 2.45,
      'car.groundClearanceMeters': 0.21, 'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.archFlareMeters': 0.04,
      'car.roofRails': true, 'car.bumperStyle': 'black-plastic', 'car.grilleStyle': 'bar',
      'wheels.rimStyle': 'steel-plain', 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2d30',
      'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 70, 'wheels.treadPattern': 'all-terrain',
      'lights.headlampShape': 'twin-round', 'lights.fogLamps': true,
      'base.palette': 'utility', 'base.dirt': 0.7, 'base.wear': 0.35,
    },
  },
  {
    id: 'car.retro-ps1',
    familyId: CAR_FAMILY_ID,
    label: 'Hatch retrô PS1',
    description: 'Popular facetado em estilo PlayStation 1, texturas de 64 px em RGB555.',
    seed: 'retro-ps1-hatch',
    style: 'retro-ps1',
    parameters: {
      'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.doorCount': '3',
      'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
      'lights.headlampShape': 'round', 'lights.taillampShape': 'round',
      'base.palette': 'urban-pastel', 'base.wear': 0.3, 'base.dirt': 0.3,
    },
  },
  {
    id: 'car.abandonado',
    familyId: CAR_FAMILY_ID,
    label: 'Popular abandonado',
    description: 'Hatch antigo com ferrugem avançada, pintura gasta, para-choques cromados e luzes apagadas.',
    seed: 'popular-abandonado',
    style: 'realistic-pbr',
    parameters: {
      'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.doorCount': '3', 'car.bumperStyle': 'chrome', 'car.grilleStyle': 'bar',
      'car.licensePlates': false, 'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 145, 'wheels.tireAspectPercent': 80,
      'lights.headlampShape': 'round', 'lights.bezelFinish': 'chrome', 'lights.emissiveIntensity': 0,
      'glazing.frameStyle': 'chrome-trim', 'base.palette': 'factory-classic', 'base.paintFinish': 'matte',
      'base.wear': 0.85, 'base.dirt': 0.8, 'base.rust': 0.75,
    },
  },
];

export function listPresetsForFamily(familyId: string): readonly VehiclePreset[] {
  return VEHICLE_PRESETS.filter((preset) => preset.familyId === familyId);
}

export function findPreset(presetId: string): VehiclePreset | undefined {
  return VEHICLE_PRESETS.find((preset) => preset.id === presetId);
}
