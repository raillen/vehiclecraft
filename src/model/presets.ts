// Official presets. Each preset stores only the keys it changes; everything else uses schema defaults.
// Proportions come from the references in docs/vehicles/families/ground.car.md §2.
import type { ArtisticStyleId, ParameterRecord } from './assets/contract';
import { CAR_FAMILY_ID } from './families/ground/car';

export type PresetCategoryId = 'base' | 'urbano' | 'esportivo' | 'classico' | 'utilitario' | 'especial';

export interface VehiclePreset {
  readonly id: string;
  readonly familyId: string;
  readonly label: string;
  readonly description: string;
  readonly seed: string;
  readonly style: ArtisticStyleId;
  readonly category?: PresetCategoryId;
  readonly parameters: ParameterRecord;
}

const car = (
  id: string,
  label: string,
  description: string,
  style: ArtisticStyleId,
  parameters: ParameterRecord,
  category: PresetCategoryId = 'urbano',
): VehiclePreset => ({
  id: `car.${id}`,
  familyId: CAR_FAMILY_ID,
  label,
  description,
  seed: id,
  style,
  category,
  parameters,
});

export const VEHICLE_PRESETS: readonly VehiclePreset[] = [
  car('base', 'Carro base', 'Modelo neutro de referência com todas as opções no padrão para iniciar sua customização.', 'realistic-pbr', {}, 'base'),
  // Initial car of the studio (INITIAL_PRESET_ID). Proportions of the Mitsubishi Lancer Evolution X (4.51 × 1.81 × 1.48 m,
  // wheelbase 2.65 m); clean paint: no wear, dirt or rust.
  car('evo-sedan', 'Sedã esportivo (Lancer Evolution)', 'Sedã 4 portas esportivo de tração integral: capô ventilado, saias, asa alta, aro 18 de raios duplos e pinças vermelhas, pintura limpa.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'modern', 'car.doorCount': '4',
    'car.lengthMeters': 4.51, 'car.widthMeters': 1.81, 'car.heightMeters': 1.48, 'car.wheelbaseMeters': 2.65,
    'car.frontOverhangRatio': 0.5, 'car.groundClearanceMeters': 0.13, 'car.deckLengthMeters': 0.7, 'car.dashToAxleMeters': 0.42,
    'car.noseShape': 'wedge', 'car.rearShape': 'upright', 'car.windshieldRakeDegrees': 60, 'car.beltLineRatio': 0.64, 'car.characterLine': 'sculpted',
    'car.hoodStyle': 'vented-tuner', 'car.sideSkirtStyle': 'sport-blade', 'car.bumperStyle': 'tuner-splitter', 'car.spoiler': 'gt-wing',
    'car.grilleStyle': 'mesh', 'car.archFlareMeters': 0.02, 'car.mirrorStyle': 'aero', 'car.handleStyle': 'pull', 'car.moldingStyle': 'none',
    'wheels.rimStyle': 'split-spoke', 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2e33', 'wheels.caliperColor': '#d62828',
    'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 245, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5, 'wheels.offsetEtMm': 32,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound', 'lights.fogLamps': true,
    'powertrain.exhaustLayout': 'center-twin', 'powertrain.exhaustTipDiameterMm': 90,
    'seating.frontStyle': 'sport', 'seating.upholstery': 'fabric', 'seating.color': '#23262b',
    'base.palette': 'custom', 'base.primaryColor': '#c8102e', 'base.secondaryColor': '#15171a', 'base.trimColor': '#15171a',
    'base.paintFinish': 'metallic', 'base.wear': 0, 'base.dirt': 0, 'base.rust': 0,
  }, 'esportivo'),
  car('popular-classico', 'Popular clássico', 'Hatch quadrado dos anos 80, 3 portas, calotas e aro 13 (proporções do Fiat Uno).', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'eighties', 'car.doorCount': '3',
    'car.lengthMeters': 3.65, 'car.widthMeters': 1.55, 'car.heightMeters': 1.42, 'car.wheelbaseMeters': 2.36,
    'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.windshieldRakeDegrees': 52, 'car.tumblehomeRatio': 0.06, 'car.beltLineRatio': 0.6,
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'black-plastic', 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'base.palette': 'factory-classic', 'base.paintFinish': 'gloss', 'base.wear': 0.2,
  }, 'classico'),
  car('compacto-moderno', 'Compacto moderno', 'Hatch 5 portas atual: traseira inclinada, LED e liga de 5 raios (proporções do Golf).', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'modern', 'car.doorCount': '5',
    'car.lengthMeters': 4.26, 'car.widthMeters': 1.79, 'car.heightMeters': 1.47, 'car.wheelbaseMeters': 2.63,
    'car.noseShape': 'rounded', 'car.rearShape': 'sloped', 'car.windshieldRakeDegrees': 61, 'car.characterLine': 'crease',
    'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.beltLineRatio': 0.65, 'car.handleStyle': 'pull',
    'wheels.rimStyle': 'five-spoke', 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 45,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound', 'lights.drlStyle': 'strip',
    'base.palette': 'midnight', 'base.paintFinish': 'metallic', 'base.wear': 0, 'base.dirt': 0.05,
  }, 'urbano'),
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
  }, 'esportivo'),
  car('tuner-rx7', 'Tuner Pop-Up (RX-7)', 'Cupê JDM dos anos 90 com faróis escamoteáveis, capô ventilado, saias, asa GT e escape canhão.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'nineties', 'car.doorCount': '3',
    'car.lengthMeters': 4.28, 'car.widthMeters': 1.76, 'car.heightMeters': 1.38, 'car.wheelbaseMeters': 2.46,
    'car.groundClearanceMeters': 0.11, 'car.beltLineRatio': 0.65, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.windshieldRakeDegrees': 64,
    'car.characterLine': 'channel', 'car.hoodStyle': 'vented-tuner', 'car.sideSkirtStyle': 'tuner-vented',
    'car.bumperStyle': 'tuner-splitter', 'car.spoiler': 'gt-wing', 'car.archFlareMeters': 0.035, 'car.grilleStyle': 'mesh',
    'wheels.rimStyle': 'deep-dish', 'wheels.spokeCount': 6, 'wheels.rimFinish': 'machined', 'wheels.caliperColor': '#e0a100',
    'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 40, 'wheels.treadPattern': 'semi-slick', 'wheels.rimDepth': 0.85,
    'lights.headlampShape': 'popup', 'lights.taillampShape': 'horizontal-bar', 'lights.fogLamps': true,
    'powertrain.exhaustLayout': 'jdm-angled', 'powertrain.exhaustTipDiameterMm': 90, 'seating.frontStyle': 'sport',
    'base.palette': 'racing', 'base.primaryColor': '#d62828', 'base.secondaryColor': '#111214', 'base.paintFinish': 'gloss',
  }, 'esportivo'),
  car('conversivel-roadster', 'Roadster conversível', 'Conversível 2 portas de capota aberta, santantônio duplo cromado, escape quádruplo e rodas raios duplos.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'modern', 'car.doorCount': '2', 'car.roofType': 'convertible-open',
    'car.lengthMeters': 4.32, 'car.widthMeters': 1.82, 'car.heightMeters': 1.38, 'car.wheelbaseMeters': 2.52,
    'car.groundClearanceMeters': 0.12, 'car.beltLineRatio': 0.65, 'car.frontOverhangRatio': 0.46, 'car.deckLengthMeters': 0.64,
    'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.windshieldRakeDegrees': 63,
    'car.characterLine': 'sculpted', 'car.hoodStyle': 'power-dome', 'car.sideSkirtStyle': 'sport-blade',
    'car.grilleStyle': 'twin-kidney', 'car.bumperStyle': 'body-color', 'car.spoiler': 'ducktail', 'car.handleStyle': 'flush',
    'wheels.rimStyle': 'split-spoke', 'wheels.spokeCount': 7, 'wheels.rimFinish': 'machined', 'wheels.caliperColor': '#c8102e',
    'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'strip',
    'powertrain.exhaustLayout': 'quad-sport', 'seating.frontStyle': 'sport', 'seating.upholstery': 'leather', 'seating.color': '#8f3424',
    'base.palette': 'custom', 'base.primaryColor': '#1c3f6e', 'base.secondaryColor': '#d8d2c6', 'base.paintFinish': 'metallic',
  }, 'esportivo'),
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
  }, 'urbano'),
  car('aventureiro', 'Aventureiro rural', 'Hatch elevado com pneus de uso misto, rack, molduras plásticas e muita sujeira.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'nineties', 'car.doorCount': '5',
    'car.lengthMeters': 3.9, 'car.widthMeters': 1.72, 'car.heightMeters': 1.6, 'car.wheelbaseMeters': 2.5,
    'car.groundClearanceMeters': 0.21, 'car.noseShape': 'boxy', 'car.rearShape': 'upright', 'car.archFlareMeters': 0.03, 'car.cladding': 'full',
    'car.roofRails': true, 'car.bumperStyle': 'black-plastic', 'car.grilleStyle': 'bar',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#2b2d30',
    'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 70, 'wheels.treadPattern': 'all-terrain',
    'lights.headlampShape': 'twin-round', 'lights.fogLamps': true,
    'base.palette': 'utility', 'base.dirt': 0.7, 'base.wear': 0.35,
  }, 'utilitario'),
  car('sedan-familiar', 'Sedã familiar', 'Três volumes, 4 portas, porta-malas longo e acabamento sóbrio.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'two-thousands', 'car.doorCount': '4',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.74, 'car.heightMeters': 1.47, 'car.wheelbaseMeters': 2.62,
    'car.frontOverhangRatio': 0.48, 'car.deckLengthMeters': 0.66, 'car.noseShape': 'rounded', 'car.rearShape': 'upright',
    'car.grilleStyle': 'bar', 'car.bumperStyle': 'body-color', 'car.windshieldRakeDegrees': 58,
    'wheels.rimStyle': 'multi-spoke', 'wheels.spokeCount': 6, 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 16, 'wheels.tireWidthMm': 205, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'wraparound',
    'seating.upholstery': 'leather', 'seating.color': '#c9b79a',
    'base.palette': 'custom', 'base.primaryColor': '#5d6b78', 'base.secondaryColor': '#f2f2ee', 'base.paintFinish': 'metallic', 'base.wear': 0.05,
  }, 'urbano'),
  car('cupe-classico', 'Cupê clássico', 'Sedã de 2 portas dos anos 80 com cromados, faixa branca nos pneus e banco dianteiro inteiriço (6 lugares).', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'eighties', 'car.doorCount': '2',
    'car.lengthMeters': 4.5, 'car.widthMeters': 1.72, 'car.heightMeters': 1.38, 'car.wheelbaseMeters': 2.6,
    'car.frontOverhangRatio': 0.47, 'car.deckLengthMeters': 0.62, 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'car.windshieldRakeDegrees': 54, 'car.grilleStyle': 'bar', 'car.bumperStyle': 'chrome', 'car.mirrorStyle': 'classic', 'car.dashToAxleMeters': 0.2,
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimFinish': 'chrome', 'wheels.whitewall': true, 'wheels.rimDiameterInches': 14, 'wheels.tireWidthMm': 185, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'twin-round', 'lights.bezelFinish': 'chrome', 'lights.taillampShape': 'horizontal-bar',
    'glazing.frameStyle': 'chrome-trim', 'seating.frontStyle': 'bench', 'seating.upholstery': 'vinyl', 'seating.color': '#7a1f1f',
    'base.palette': 'custom', 'base.primaryColor': '#1f2a44', 'base.secondaryColor': '#f2f2ee', 'base.wrapPattern': 'two-tone',
  }, 'classico'),
  car('perua', 'Perua (6 lugares)', 'Teto longo até a traseira, banco dianteiro inteiriço de 3 lugares (3+3 = 6 lugares), rack e amplo porta-malas.', 'realistic-pbr', {
    'car.bodyStyle': 'wagon', 'car.era': 'nineties', 'car.doorCount': '5',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.72, 'car.heightMeters': 1.5, 'car.wheelbaseMeters': 2.6,
    'car.frontOverhangRatio': 0.48, 'car.noseShape': 'rounded', 'car.rearShape': 'upright', 'car.roofRails': true,
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'body-color', 'car.moldingStyle': 'chrome-spear',
    'wheels.rimStyle': 'steel-hubcap', 'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 185, 'wheels.tireAspectPercent': 65,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'seating.frontStyle': 'bench',
    'base.palette': 'custom', 'base.primaryColor': '#2f4a3a', 'base.secondaryColor': '#d8d2c6', 'base.paintFinish': 'metallic', 'base.wear': 0.15,
  }, 'urbano'),
  car('suv-urbano', 'SUV urbano', 'Crossover alto, molduras pretas, teto solar deslizante e rodas aro 18.', 'realistic-pbr', {
    'car.bodyStyle': 'suv', 'car.era': 'modern', 'car.doorCount': '5',
    'car.lengthMeters': 4.4, 'car.widthMeters': 1.82, 'car.heightMeters': 1.66, 'car.wheelbaseMeters': 2.65,
    'car.groundClearanceMeters': 0.2, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.cladding': 'full', 'car.roofRails': true,
    'car.sunroof': 'sliding', 'car.characterLine': 'crease', 'car.grilleStyle': 'mesh', 'car.bumperStyle': 'body-color', 'car.twoToneRoof': true,
    'wheels.rimStyle': 'five-spoke', 'wheels.rimFinish': 'machined', 'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 235, 'wheels.tireAspectPercent': 55, 'wheels.boltCount': 5,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'strip',
    'base.palette': 'custom', 'base.primaryColor': '#c8c9c4', 'base.secondaryColor': '#111214', 'base.paintFinish': 'pearl',
  }, 'utilitario'),
  car('picape-cabine-dupla', 'Picape cabine dupla', 'Picape média de 4 portas, caçamba com tampa basculante e pneus de uso misto.', 'realistic-pbr', {
    'car.bodyStyle': 'pickup', 'car.era': 'modern', 'car.doorCount': '4',
    'car.lengthMeters': 5.1, 'car.widthMeters': 1.85, 'car.heightMeters': 1.78, 'car.wheelbaseMeters': 3.05,
    'car.groundClearanceMeters': 0.23, 'car.frontOverhangRatio': 0.45, 'car.noseShape': 'boxy', 'car.cladding': 'full', 'car.dashToAxleMeters': 0.38,
    'car.grilleStyle': 'bar', 'car.bumperStyle': 'black-plastic',
    'wheels.rimStyle': 'five-spoke', 'wheels.rimDiameterInches': 17, 'wheels.tireWidthMm': 265, 'wheels.tireAspectPercent': 65, 'wheels.treadPattern': 'all-terrain', 'wheels.boltCount': 6,
    'lights.headlampShape': 'swept', 'lights.taillampShape': 'vertical-strip', 'lights.fogLamps': true,
    'base.palette': 'custom', 'base.primaryColor': '#7a1f1f', 'base.secondaryColor': '#111214', 'base.paintFinish': 'metallic', 'base.dirt': 0.35,
  }, 'utilitario'),
  car('picape-trabalho', 'Picape de trabalho', 'Picape compacta de cabine simples, rodas de aço e caçamba longa (proporções da Strada).', 'realistic-pbr', {
    'car.bodyStyle': 'pickup', 'car.era': 'nineties', 'car.doorCount': '2',
    'car.lengthMeters': 4.45, 'car.widthMeters': 1.7, 'car.heightMeters': 1.6, 'car.wheelbaseMeters': 2.7,
    'car.groundClearanceMeters': 0.2, 'car.frontOverhangRatio': 0.47, 'car.noseShape': 'boxy',
    'car.grilleStyle': 'slot', 'car.bumperStyle': 'black-plastic', 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 15, 'wheels.tireWidthMm': 195, 'wheels.tireAspectPercent': 65,
    'lights.headlampShape': 'rectangular', 'lights.taillampShape': 'vertical-strip',
    'base.palette': 'utility', 'base.wear': 0.45, 'base.dirt': 0.45,
  }, 'utilitario'),
  car('envelopado', 'Esportivo envelopado', 'Hatch de 3 portas envelopado em fibra de carbono, rodas colmeia e pinças amarelas.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'modern', 'car.doorCount': '3',
    'car.lengthMeters': 4.05, 'car.widthMeters': 1.8, 'car.heightMeters': 1.43, 'car.wheelbaseMeters': 2.56,
    'car.groundClearanceMeters': 0.11, 'car.noseShape': 'wedge', 'car.rearShape': 'sloped', 'car.spoiler': 'roof-lip', 'car.archFlareMeters': 0.025,
    'car.grilleStyle': 'mesh', 'car.bumperStyle': 'black-plastic', 'car.handleStyle': 'flush', 'car.hoodStyle': 'carbon-tuner', 'car.sideSkirtStyle': 'sport-blade',
    'wheels.rimStyle': 'mesh', 'wheels.spokeCount': 10, 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#111214', 'wheels.caliperColor': '#f2c200',
    'wheels.rimDiameterInches': 18, 'wheels.tireWidthMm': 235, 'wheels.tireAspectPercent': 40, 'wheels.boltCount': 5, 'wheels.rimDepth': 0.8,
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'horizontal-bar', 'lights.drlStyle': 'ring',
    'powertrain.exhaustLayout': 'dual-side', 'powertrain.exhaustTipDiameterMm': 90, 'seating.frontStyle': 'sport',
    'base.palette': 'racing', 'base.wrapPattern': 'carbon', 'base.paintFinish': 'satin',
  }, 'esportivo'),
  car('formula-1', 'Fórmula 1 (Monoposto)', 'Monoposto de pista com bico cônico, asa dianteira multi-elemento, cockpit aberto, airbox superior, braços de suspensão e asa F1.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'modern', 'car.doorCount': '2', 'car.roofType': 'open-cockpit',
    'car.lengthMeters': 4.65, 'car.widthMeters': 1.88, 'car.heightMeters': 1.36, 'car.wheelbaseMeters': 2.95,
    'car.groundClearanceMeters': 0.10, 'car.beltLineRatio': 0.68, 'car.frontOverhangRatio': 0.52, 'car.deckLengthMeters': 0.58,
    'car.noseShape': 'aero-formula', 'car.rearShape': 'sloped', 'car.characterLine': 'channel',
    'car.sideSkirtStyle': 'wide-aero', 'car.spoiler': 'formula-wing', 'car.bumperStyle': 'tuner-splitter', 'car.grilleStyle': 'mesh', 'car.licensePlates': false,
    'wheels.rimStyle': 'aero-turbofan', 'wheels.rimFinish': 'painted', 'wheels.rimColor': '#16181d', 'wheels.caliperColor': '#e10600',
    'wheels.rimDiameterInches': 16, 'wheels.tireWidthMm': 235, 'wheels.tireAspectPercent': 40, 'wheels.treadPattern': 'slick',
    'lights.headlampShape': 'slim-led', 'lights.taillampShape': 'vertical-strip',
    'powertrain.exhaustLayout': 'center-twin', 'seating.frontStyle': 'sport',
    'base.palette': 'racing', 'base.primaryColor': '#c8102e', 'base.secondaryColor': '#111214', 'base.wrapPattern': 'racing-stripes', 'base.paintFinish': 'gloss',
  }, 'especial'),
  car('pioneiro-1900', 'Pioneiro clássico (1900)', 'Réplica dos primeiros automóveis: cabine aberta tipo carruagem, radiador vertical em latão, estribos laterais e rodas raiadas.', 'realistic-pbr', {
    'car.bodyStyle': 'sedan', 'car.era': 'eighties', 'car.doorCount': '2', 'car.roofType': 'open-cockpit',
    'car.lengthMeters': 3.65, 'car.widthMeters': 1.56, 'car.heightMeters': 1.52, 'car.wheelbaseMeters': 2.36,
    'car.groundClearanceMeters': 0.22, 'car.beltLineRatio': 0.66, 'car.frontOverhangRatio': 0.45, 'car.deckLengthMeters': 0.52,
    'car.noseShape': 'vintage-brass', 'car.rearShape': 'upright', 'car.windshieldRakeDegrees': 45,
    'car.grilleStyle': 'vintage-vertical', 'car.bumperStyle': 'vintage-bar', 'car.moldingStyle': 'chrome-spear',
    'car.mirrorStyle': 'classic', 'car.licensePlates': false,
    'wheels.rimStyle': 'wire-classic', 'wheels.rimFinish': 'chrome', 'wheels.whitewall': true,
    'wheels.rimDiameterInches': 16, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'round', 'lights.bezelFinish': 'chrome', 'lights.taillampShape': 'round',
    'seating.frontStyle': 'bench', 'seating.upholstery': 'leather', 'seating.color': '#4a2512',
    'base.palette': 'custom', 'base.primaryColor': '#183626', 'base.secondaryColor': '#c89d3e', 'base.paintFinish': 'gloss', 'base.wear': 0.15,
  }, 'classico'),
  car('retro-ps1', 'Hatch retrô PS1', 'Popular facetado em estilo PlayStation 1, texturas de 64 px em RGB555.', 'retro-ps1', {
    'car.bodyStyle': 'hatch', 'car.era': 'nineties', 'car.doorCount': '3', 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 155, 'wheels.tireAspectPercent': 70,
    'lights.headlampShape': 'round', 'lights.taillampShape': 'round',
    'base.palette': 'urban-pastel', 'base.wear': 0.3, 'base.dirt': 0.3,
  }, 'especial'),
  car('abandonado', 'Popular abandonado', 'Hatch antigo com ferrugem avançada, pintura fosca gasta, cromados e luzes apagadas.', 'realistic-pbr', {
    'car.bodyStyle': 'hatch', 'car.era': 'eighties', 'car.doorCount': '3', 'car.noseShape': 'boxy', 'car.rearShape': 'upright',
    'car.bumperStyle': 'chrome', 'car.grilleStyle': 'bar', 'car.licensePlates': false, 'car.mirrorStyle': 'classic',
    'wheels.rimStyle': 'steel-plain', 'wheels.rimDiameterInches': 13, 'wheels.tireWidthMm': 145, 'wheels.tireAspectPercent': 80,
    'lights.headlampShape': 'round', 'lights.bezelFinish': 'chrome', 'lights.emissiveIntensity': 0,
    'glazing.frameStyle': 'chrome-trim', 'base.palette': 'factory-classic', 'base.paintFinish': 'matte',
    'base.wear': 0.85, 'base.dirt': 0.8, 'base.rust': 0.75,
  }, 'classico'),
];

export function listPresetsForFamily(familyId: string): readonly VehiclePreset[] {
  return VEHICLE_PRESETS.filter((preset) => preset.familyId === familyId);
}

/** The car the studio opens with. Its family must be the one the agent starts in. */
export const INITIAL_PRESET_ID = 'car.evo-sedan';

export function findPreset(presetId: string): VehiclePreset | undefined {
  return VEHICLE_PRESETS.find((preset) => preset.id === presetId);
}
