// Official presets. Each preset stores only the keys it changes; everything else uses schema defaults.
// Proportions come from the references in docs/vehicles/families/ground.car.md §2.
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

const car = (id: string, label: string, description: string, style: ArtisticStyleId, parameters: ParameterRecord): VehiclePreset => ({
  id: `car.${id}`, familyId: CAR_FAMILY_ID, label, description, seed: id, style, parameters,
});

export const VEHICLE_PRESETS: readonly VehiclePreset[] = [
  car('popular-classico', 'Popular clássico', 'Hatch quadrado dos anos 80, 3 portas, calotas e aro 13 (proporções do Fiat Uno).', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'eighties', 'car.doorCount': '3',
    'car.lengthMeters': 3.65, 'car.widthMeters': 1.55, 'car.heightMeters': 1.42, 'car.wheelbaseMeters': 2.36,
    'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.windshieldRakeDegrees': 52, 'car.tumblehomeRatio': 0.06, 'car.beltLineRatio': 0.6,
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'black-plastic', 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'base.palette': 'factory-classic', 'base.paintFinish': 'gloss', 'base.wear': 0.2,
  }),
  car('compacto-moderno', 'Compacto moderno', 'Hatch 5 portas atual: traseira inclinada, LED e liga de 5 raios (proporções do Golf).', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'modern', 'car.doorCount': '5',
    'car.lengthMeters': 4.26, 'car.widthMeters': 1.79, 'car.heightMeters': 1.47, 'car.wheelbaseMeters': 2.63,
    'car.noseShape': 'rounded', 'car.rearShape': 'sloped', 'car.windshieldRakeDegrees': 61, 'car.characterLine': 'crease',
    'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.beltLineRatio': 0.65, 'car.handleStyle': 'pull',
    'wheels.rimStyle': 'five-spoke', 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 45,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound', 'lights.drlStyle': 'strip',
    'base.palette': 'midnight', 'base.paintFinish': 'metallic', 'base.wear': 0, 'base.dirt': 0.05,
  }),
  car('hot-hatch', 'Hot hatch', 'Esportivo de 3 portas, frente em cunha, asa traseira, escape central duplo e perfil baixo.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'two-thousands', 'car.doorCount': '3',
    'car.lengthMeters': 4.0, 'car.widthMeters': 1.8, 'car.heightMeters': 1.42, 'car.wheelbaseMeters': 2.55,
    'car.groundClearanceMeters': 0.12, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.windshieldRakeDegrees': 62,
    'car.spoiler': 'wing', 'car.archFlareMeters': 0.03, 'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.twoToneRoof': true,
    'wheels.rimStyle': 'multi-spoke', 'wheels.spokeCount': 10, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2d30', 'wheels.caliperColor': '#c8102e',
    'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5, 'wheels.rimDepth': 0.7,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.fogLamps': true, 'lights.drlStyle': 'ring',
    'powertrain.exhaustLayout': 'center-twin', 'powertrain.exhaustTipDiameterMm': 80, 'seating.frontStyle': 'sport',
    'base.palette': 'racing', 'base.wrapPattern': 'racing-stripes', 'base.wear': 0.05,
  }),
  car('eletrico-urbano', 'Elétrico urbano', 'Hatch elétrico com grade fechada, kammback, LED fino, teto panorâmico e vidros faceados.', 'stylized-hq', {
    'car.bodyStyle': 'hatch', 'car.era': 'modern', 'car.doorCount': '5',
    'car.lengthMeters': 3.95, 'car.widthMeters': 1.76, 'car.heightMeters': 1.55, 'car.wheelbaseMeters': 2.6,
    'car.noseShape': 'rounded', 'car.rearShape': 'kammback', 'car.grilleStyle': 'closed', 'car.bumperStyle': 'body-color',
    'car.twoToneRoof': true, 'car.beltLineRatio': 0.6, 'car.sunroof': 'panoramic', 'car.handleStyle': 'flush', 'car.dashToAxleMeters': 0.05,
    'wheels.rimStyle': 'mesh', 'wheels.spokeCount': 7, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#f2f2ee',
    'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'strip', 'lights.emissiveIntensity': 0.6,
    'glazing.frameStyle': 'flush', 'glazing.opacity': 0.75, 'powertrain.type': 'electric', 'seating.color': '#d8d2c6',
    'base.palette': 'urban-pastel', 'base.paintFinish': 'pearl', 'base.dirt': 0,
  }),
  car('aventureiro', 'Aventureiro rural', 'Hatch elevado com pneus de uso misto, rack, molduras plásticas e muita sujeira.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'nineties', 'car.doorCount': '5',
    'car.lengthMeters': 3.9, 'car.widthMeters': 1.72, 'car.heightMeters': 1.6, 'car.wheelbaseMeters': 2.5,
    'car.groundClearanceMeters': 0.21, 'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.archFlareMeters': 0.03, 'car.cladding': 'full',
    'car.roofRails': true, 'car.bumperStyle': 'black-plastic', 'car.grilleStyle': 'bar',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2d30',
    'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 70, 'wheels.treadPattern': 'all-terrain',
    'lights.headlampShape': 'twin-round', 'lights.fogLamps': true,
    'base.palette': 'utility', 'base.dirt': 0.7, 'base.wear': 0.35,
  }),
  car('sedan-familiar', 'Sedã familiar', 'Três volumes, 4 portas, porta-malas longo e acabamento sóbrio.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'two-thousands', 'car.doorCount': '4',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.74, 'car.heightMeters': 1.47, 'car.wheelbaseMeters': 2.62,
    'car.frontOverhangRatio': 0.48, 'car.deckLengthMeters': 0.66, 'car.noseShape': 'rounded', 'car.rearShape': 'upright',
    'car.grilleStyle': 'bar', 'car.bumperStyle': 'body-color', 'car.windshieldRakeDegrees': 58,
    'wheels.rimStyle': 'multi-spoke', 'wheels.spokeCount': 6, 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 16, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound',
    'seating.upholstery': 'leather', 'seating.color': '#c9b79a',
    'base.palette': 'custom', 'base.primaryColor': '#5d6b78', 'base.secondaryColor': '#f2f2ee', 'base.paintFinish': 'metallic', 'base.wear': 0.05,
  }),
  car('cupe-classico', 'Cupê clássico', 'Sedã de 2 portas dos anos 80 com cromados, faixa branca nos pneus e vinil.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'eighties', 'car.doorCount': '2',
    'car.lengthMeters': 4.5, 'car.widthMeters': 1.72, 'car.heightMeters': 1.38, 'car.wheelbaseMeters': 2.6,
    'car.frontOverhangRatio': 0.47, 'car.deckLengthMeters': 0.62, 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'car.windshieldRakeDegrees': 54, 'car.grilleStyle': 'bar', 'car.bumperStyle': 'chrome', 'car.mirrorStyle': 'classic', 'car.dashToAxleMeters': 0.2,
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimFinish': 'chrome', 'wheels.whitewall': true, 'wheels.rimDiameterInches': 14, 'wheels.tireWidthMm': 185, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'twin-round', 'lights.bezelFinish': 'chrome', 'lights.taillampShape': 'horizontal-bar',
    'glazing.frameStyle': 'chrome-trim', 'seating.frontStyle': 'bench', 'seating.upholstery': 'vinyl', 'seating.color': '#7a1f1f',
    'base.palette': 'custom', 'base.primaryColor': '#1f2a44', 'base.secondaryColor': '#f2f2ee', 'base.wrapPattern': 'two-tone',
  }),
  car('perua', 'Perua', 'Teto longo até a traseira, rack, tampa quase vertical e muito espaço.', 'realistic-pbr', {
    'car.bodyStyle': 'wagon', 'car.era': 'nineties', 'car.doorCount': '5',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.72, 'car.heightMeters': 1.5, 'car.wheelbaseMeters': 2.6,
    'car.frontOverhangRatio': 0.48, 'car.noseShape': 'rounded', 'car.rearShape': 'upright', 'car.roofRails': true,
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'body-color',
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 185, 'wheels.tireAspectPercent': 65,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'base.palette': 'custom', 'base.primaryColor': '#2f4a3a', 'base.secondaryColor': '#d8d2c6', 'base.paintFinish': 'metallic', 'base.wear': 0.15,
  }),
  car('suv-urbano', 'SUV urbano', 'Crossover alto, molduras pretas, teto solar deslizante e rodas aro 18.', 'realistic-pbr', {
    'car.bodyStyle': 'suv', 'car.era': 'modern', 'car.doorCount': '5',
    'car.lengthMeters': 4.4, 'car.widthMeters': 1.82, 'car.heightMeters': 1.66, 'car.wheelbaseMeters': 2.65,
    'car.groundClearanceMeters': 0.2, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.cladding': 'full', 'car.roofRails': true,
    'car.sunroof': 'sliding', 'car.characterLine': 'crease', 'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.twoToneRoof': true,
    'wheels.rimStyle': 'five-spoke', 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 235, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'strip',
    'base.palette': 'custom', 'base.primaryColor': '#c8c9c4', 'base.secondaryColor': '#111214', 'base.paintFinish': 'pearl',
  }),
  car('picape-cabine-dupla', 'Picape cabine dupla', 'Picape média de 4 portas, caçamba com tampa basculante e pneus de uso misto.', 'realistic-pbr', {
    'car.bodyStyle': 'pickup', 'car.era': 'modern', 'car.doorCount': '4',
    'car.lengthMeters': 5.1, 'car.widthMeters': 1.85, 'car.heightMeters': 1.78, 'car.wheelbaseMeters': 3.05,
    'car.groundClearanceMeters': 0.23, 'car.frontOverhangRatio': 0.45, 'car.noseShape': 'boxy', 'car.cladding': 'full', 'car.dashToAxleMeters': 0.2,
    'car.grilleStyle': 'bar', 'car.bumperStyle': 'black-plastic',
    'wheels.rimStyle': 'five-spoke', 'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 265, 'wheels.tireAspectPercent': 65, 'wheels.treadPattern': 'all-terrain', 'wheels.boltCount': 6,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'vertical-strip', 'lights.fogLamps': true,
    'base.palette': 'custom', 'base.primaryColor': '#7a1f1f', 'base.secondaryColor': '#111214', 'base.paintFinish': 'metallic', 'base.dirt': 0.35,
  }),
  car('picape-trabalho', 'Picape de trabalho', 'Picape compacta de cabine simples, rodas de aço e caçamba longa (proporções da Strada).', 'realistic-pbr', {
    'car.bodyStyle': 'pickup', 'car.era': 'nineties', 'car.doorCount': '2',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.7, 'car.heightMeters': 1.6, 'car.wheelbaseMeters': 2.7,
    'car.groundClearanceMeters': 0.2, 'car.frontOverhangRatio': 0.47, 'car.noseShape': 'boxy',
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'black-plastic', 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 195, 'wheels.tireAspectPercent': 65,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'base.palette': 'utility', 'base.wear': 0.45, 'base.dirt': 0.45,
  }),
  car('envelopado', 'Esportivo envelopado', 'Hatch de 3 portas envelopado em fibra de carbono, rodas colmeia e pinças amarelas.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'modern', 'car.doorCount': '3',
    'car.lengthMeters': 4.05, 'car.widthMeters': 1.8, 'car.heightMeters': 1.43, 'car.wheelbaseMeters': 2.56,
    'car.groundClearanceMeters': 0.11, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.spoiler': 'roof-lip', 'car.archFlareMeters': 0.025,
    'car.grilleStyle': 'mesh', 'car.bumperStyle': 'black-plastic', 'car.handleStyle': 'flush',
    'wheels.rimStyle': 'mesh', 'wheels.spokeCount': 10, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#111214', 'wheels.caliperColor': '#f2c200',
    'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 235, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5, 'wheels.rimDepth': 0.8,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'ring',
    'powertrain.exhaustLayout': 'dual-side', 'powertrain.exhaustTipDiameterMm': 90, 'seating.frontStyle': 'sport',
    'base.palette': 'racing', 'base.wrapPattern': 'carbon', 'base.paintFinish': 'satin',
  }),
  car('retro-ps1', 'Hatch retrô PS1', 'Popular facetado em estilo PlayStation 1, texturas de 64 px em RGB555.', 'retro-ps1', {
    'car.bodyStyle': 'hatch', 'car.era': 'nineties', 'car.doorCount': '3', 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'round', 'lights.taillampShape': 'round',
    'base.palette': 'urban-pastel', 'base.wear': 0.3, 'base.dirt': 0.3,
  }),
  car('abandonado', 'Popular abandonado', 'Hatch antigo com ferrugem avançada, pintura fosca gasta, cromados e luzes apagadas.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'eighties', 'car.doorCount': '3', 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'car.bumperStyle': 'chrome', 'car.grilleStyle': 'bar', 'car.licensePlates': false, 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 145, 'wheels.tireAspectPercent': 80,
    'lights.headlampShape': 'round', 'lights.bezelFinish': 'chrome', 'lights.emissiveIntensity': 0,
    'glazing.frameStyle': 'chrome-trim', 'base.palette': 'factory-classic', 'base.paintFinish': 'matte',
    'base.wear': 0.85, 'base.dirt': 0.8, 'base.rust': 0.75,
  }),
];

export function listPresetsForFamily(familyId: string): readonly VehiclePreset[] {
  return VEHICLE_PRESETS.filter((preset) => preset.familyId === familyId);
}

export function findPreset(presetId: string): VehiclePreset | undefined {
  return VEHICLE_PRESETS.find((preset) => preset.id === presetId);
}
