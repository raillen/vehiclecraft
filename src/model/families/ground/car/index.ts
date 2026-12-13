// Family `ground.car` (docs/vehicles/families/ground.car.md): explicit composition of base + wheel-set + lights
// + glazing + powertrain + chassis + suspension + seating with the `car.*` layer, plus validation and coupling normalization.
import { RECIPE_SCHEMA_VERSION } from '../../../../app-version';
import { composeVehicleSchema, type ComposedSchema } from '../../../assets/composition';
import type { AssetLod, AssetRecipe, Diagnostic, ParameterRecord, ParameterValue } from '../../../assets/contract';
import { readNumber, readString } from '../../../assets/parameter-schema';
import { DEFAULT_SEED } from '../../../assets/seed';
import { BASE_MODULE } from '../../../modules/base';
import { GLAZING_MODULE } from '../../../modules/glazing';
import { LIGHTS_MODULE } from '../../../modules/lights';
import { CHASSIS_MODULE } from '../../../modules/chassis';
import { describePowertrainFeatures, POWERTRAIN_MODULE } from '../../../modules/powertrain';
import { DEFAULT_ENGINE_LAYOUT } from '../../../powertrain/engine-layouts';
import { SEATED_HEAD_CLEARANCE, SEATING_MODULE } from '../../../modules/seating';
import { SUSPENSION_MODULE, SUSPENSION_TYPES } from '../../../modules/suspension';
import { WHEEL_SET_MODULE } from '../../../modules/wheel-set';
import { carDragWarnings } from './aero';
import { archetypeRange, archetypeWeights, type CarBodyStyle } from './archetypes';
import { CAR_FALLBACK_DRAG_AREA_SQUARE_METERS } from './drivetrain';
import { computeCarLayout, computeHoodHeightAt, lightBarAvailable, MIN_NOSE_TIP_HALF_WIDTH, STEERING_WHEEL_ABOVE_BELT, type CarLayout } from './layout';
import { massOutOfClassWarning, suspensionArchClashWarning } from './physics';
import { PROPORTION_BANDS, classifyProportionSegment } from './proportions';
import { CAR_FAMILY_ID, CAR_SCHEMA, hasRearHatch, hatchStyleAvailable, roofAvailable } from './schema';

export { CAR_FAMILY_ID } from './schema';
export * from './layout';
export { PROPORTION_BANDS, classifyProportionSegment, type ProportionSegment } from './proportions';
export type { CarBodyStyle, CarEra } from './archetypes';

/** Bump whenever this family or any composed module changes generated output (FOUNDATION §12). */
export const CAR_GENERATOR_VERSION = 21;

const CAR_FRONT_SUSPENSION_TYPES = SUSPENSION_TYPES.filter((type) => type !== 'torsion-beam');

function travelClassWeights(parameters: ParameterRecord): Readonly<Record<string, number>> {
  const bodyStyle = parameters['car.bodyStyle'];
  if (bodyStyle === 'suv') return { sport: 0, 'hatch-sedan': 0, suv: 1, pickup: 0 };
  if (bodyStyle === 'pickup') return { sport: 0, 'hatch-sedan': 0, suv: 0, pickup: 1 };
  return { sport: 1, 'hatch-sedan': 3, suv: 0, pickup: 0 };
}

/** The drawn engine class follows the body: a pickup tends to `work`, a city car to `economy`/`standard` (random draw only; the user may pick any). */
function outputClassWeights(parameters: ParameterRecord): Readonly<Record<string, number>> {
  const bodyStyle = parameters['car.bodyStyle'];
  if (bodyStyle === 'pickup') return { economy: 0, standard: 2, performance: 0.5, 'high-performance': 0.2, work: 4 };
  if (bodyStyle === 'suv') return { economy: 0.5, standard: 3, performance: 1, 'high-performance': 0.3, work: 1.5 };
  return { economy: 3, standard: 4, performance: 1, 'high-performance': 0.2, work: 0.2 };
}

/**
 * Taillamp styles that need a rear column wide enough for several cells or a lid for the bar. A pickup's lamp sits on the
 * bed wall (5–8 cm), where only a tall narrow unit fits.
 */
const PICKUP_BLOCKED_TAIL_SHAPES: readonly string[] = ['tricolor-block', 'l-cell', 'dual-round', 'triple-round', 'tri-bar'];
const PICKUP_TAIL_HINT = 'A lanterna da picape fica na parede da caçamba, estreita demais para este formato de várias células. Escolha Vertical alta ou Faixa de LED.';

const COMPOSED: ComposedSchema = composeVehicleSchema(
  { module: BASE_MODULE, overrides: { 'base.paintFinish': { randomWeightsWhen: archetypeWeights.finish } } },
  [
    {
      module: WHEEL_SET_MODULE,
      overrides: {
        'wheels.rimStyle': { randomWeightsWhen: archetypeWeights.rimStyle },
        'wheels.rimDiameterInches': { min: 10, max: 20, defaultValue: 14, randomRangeWhen: archetypeRange.rim, randomOrder: -10 },
        'wheels.tireWidthMm': { min: 135, max: 275, defaultValue: 175, randomRangeWhen: archetypeRange.tireWidth, randomOrder: -9 },
        'wheels.tireAspectPercent': { min: 30, max: 80, defaultValue: 65, randomRangeWhen: archetypeRange.aspect, randomOrder: -8 },
        'wheels.boltCount': { min: 3, max: 6, defaultValue: 4 },
        // The random draw stays within factory fitment (no poke); lower ET is a deliberate stance choice.
        'wheels.offsetEtMm': { randomRangeWhen: () => ({ min: 28, max: 45, mode: 35 }) },
      },
    },
    {
      module: LIGHTS_MODULE,
      overrides: {
        'lights.headlampShape': {
          randomWeightsWhen: archetypeWeights.headlamp,
          choiceOverrides: {
            popup: {
              availableWhen: (p) => p['car.noseShape'] === 'wedge' || p['car.noseShape'] === 'rounded',
              unavailableHint: 'Faróis escamoteáveis (estilo RX-7) exigem frente em Cunha ou Arredondada.',
            },
          },
        },
        'lights.taillampShape': {
          randomWeightsWhen: archetypeWeights.taillamp,
          choiceOverrides: {
            ...Object.fromEntries(
              PICKUP_BLOCKED_TAIL_SHAPES.map((shape) => [shape, { availableWhen: (p: ParameterRecord) => p['car.bodyStyle'] !== 'pickup', unavailableHint: PICKUP_TAIL_HINT }]),
            ),
            'full-bar': {
              availableWhen: (p) => p['car.bodyStyle'] !== 'pickup',
              unavailableHint: 'A barra traseira de ponta a ponta cruza a tampa traseira; a picape tem caçamba e não tem tampa nem porta-malas de carroceria. Escolha Vertical alta ou Faixa de LED.',
            },
          },
        },
        'lights.drlStyle': { randomWeightsWhen: archetypeWeights.drl },
        'lights.lightBarFront': {
          toggleAvailability: {
            availableWhen: lightBarAvailable,
            unavailableHint: 'A barra de luz dianteira não existe com faróis escamoteáveis (o bico guarda os faróis num bolsão) nem com as frentes de Fórmula, Clássica e Abaulada (sem faixa entre os faróis). Escolha outro farol ou outra frente.',
          },
        },
      },
    },
    { module: GLAZING_MODULE },
    {
      module: POWERTRAIN_MODULE,
      overrides: {
        // Every engine position is selectable (Fusca and Porsche are rear, F1 and supercars are mid), but the random draw keeps to the usual
        // front and front-mid so a generated car does not turn rear-engined by chance.
        'powertrain.enginePosition': { randomWeightsWhen: () => ({ front: 4, 'front-mid': 1, mid: 0, rear: 0 }) },
        'powertrain.outputClass': { randomWeightsWhen: outputClassWeights },
      },
    },
    {
      module: CHASSIS_MODULE,
      overrides: {
        'chassis.structure': {
          choiceOverrides: {
            skateboard: {
              availableWhen: (p) => p['powertrain.type'] === 'electric',
              unavailableHint: 'O skate é a plataforma de carro elétrico, com a bateria no assoalho. Escolha Motorização Elétrica primeiro.',
            },
          },
        },
      },
    },
    {
      module: SUSPENSION_MODULE,
      overrides: {
        'suspension.frontType': { allowedChoices: CAR_FRONT_SUSPENSION_TYPES },
        'suspension.travelClass': { randomWeightsWhen: travelClassWeights },
      },
    },
    {
      module: SEATING_MODULE,
      overrides: {
        'seating.frontStyle': {
          choiceOverrides: {
            bench: {
              availableWhen: (p) => p['car.bodyStyle'] !== 'hatch' && p['car.noseShape'] !== 'aero-formula',
              unavailableHint: 'Banco inteiriço de 6 lugares (3+3) disponível apenas em Sedã, Perua, SUV e Picape.',
            },
          },
        },
      },
    },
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

/**
 * Deterministic couplings applied before validation by editing commands (ADR-11): switching between a
 * tailgate body (3/5 doors) and a trunk body (2/4 doors) keeps the number of side doors, and enforces
 * coherent roof (open tops only with two side doors), seating (6-seat bench) and pop-up headlamp constraints.
 */
export function normalizeCarParameters(parameters: ParameterRecord): ParameterRecord {
  const next: Record<string, ParameterValue> = { ...parameters };
  const doors = next['car.doorCount'];
  if (hasRearHatch(next)) {
    if (doors === '2') next['car.doorCount'] = '3';
    if (doors === '4') next['car.doorCount'] = '5';
  } else {
    if (doors === '3') next['car.doorCount'] = '2';
    if (doors === '5') next['car.doorCount'] = '4';
  }
  const style = next['car.bodyStyle'];
  if (next['car.rearShape'] === 'kammback' && style !== 'hatch' && style !== 'suv') next['car.rearShape'] = 'upright';
  if (next['car.rearShape'] === 'fastback' && style !== 'hatch' && style !== 'sedan' && style !== 'suv') next['car.rearShape'] = 'sloped';
  if (next['car.fenderStyle'] === 'pontoon' && style !== 'hatch' && style !== 'sedan') next['car.fenderStyle'] = 'integrated';
  // Open tops need two side doors and a body that has them; the cockpit also needs its own nose (roofAvailable).
  const roof = String(next['car.roofType'] ?? 'hardtop');
  if (!roofAvailable(roof, next)) next['car.roofType'] = 'hardtop';
  // After the roof: a split lid needs the rear glass a closed roof carries.
  if (!hatchStyleAvailable(String(next['car.hatchStyle'] ?? 'liftgate'), next)) next['car.hatchStyle'] = 'liftgate';
  if (next['car.roofType'] && next['car.roofType'] !== 'hardtop') {
    next['car.sunroof'] = 'none';
    next['car.roofRails'] = false;
    next['car.twoToneRoof'] = false;
  }
  // Electric hides the engine position: pin it to the one value every drive layout accepts, so leaving electric never trips a rule the player cannot see.
  if (next['powertrain.type'] === 'electric') {
    next['powertrain.enginePosition'] = 'front';
    next['powertrain.engineLayout'] = DEFAULT_ENGINE_LAYOUT;
  }
  // The skateboard is the electric platform (battery in the floor): leaving electric falls back to the unibody, like the ADR-11 couplings.
  else if (next['chassis.structure'] === 'skateboard') next['chassis.structure'] = 'unibody';
  const nose = next['car.noseShape'];
  if (next['seating.frontStyle'] === 'bench' && (style === 'hatch' || nose === 'aero-formula')) {
    next['seating.frontStyle'] = 'bucket';
  }
  if (next['lights.headlampShape'] === 'popup' && nose !== 'wedge' && nose !== 'rounded') {
    next['lights.headlampShape'] = 'rectangular';
  }
  // A pickup bed holds only a tall narrow lamp: the multi-cell and full-width styles give way to the pillar unit.
  const tail = next['lights.taillampShape'];
  if (style === 'pickup' && typeof tail === 'string' && (tail === 'full-bar' || PICKUP_BLOCKED_TAIL_SHAPES.includes(tail))) next['lights.taillampShape'] = 'pillar';
  // The bar gives way to a pop-up headlamp or a nose without a fascia band (the switch shows why it is unavailable).
  if (next['lights.lightBarFront'] === true && !lightBarAvailable(next)) next['lights.lightBarFront'] = false;
  return next;
}

function error(code: string, path: string, message: string, hint: string, relatedPaths: readonly string[]): Diagnostic {
  return { code, severity: 'error', path, message, hint, relatedPaths };
}

const fmt = (value: number): string => value.toFixed(2).replace('.', ',');

function proportionWarnings(parameters: ParameterRecord, layout: CarLayout): Diagnostic[] {
  const segment = classifyProportionSegment(parameters);
  if (!segment) return [];
  const band = PROPORTION_BANDS[segment];
  const length = layout.zNose - layout.zTail;
  const wheelbaseRatio = (layout.zFrontAxle - layout.zRearAxle) / length;
  const heightPerTire = layout.yRoof / (layout.wheel.tireRadius * 2);
  const warnings: Diagnostic[] = [];
  const pct = (value: number): string => `${(value * 100).toFixed(0)} %`;
  if (wheelbaseRatio < band.wheelbaseRatio[0] - 0.005 || wheelbaseRatio > band.wheelbaseRatio[1] + 0.005) {
    warnings.push({
      code: 'CAR_PROPORTION_WHEELBASE', severity: 'warning', path: 'parameters.car.wheelbaseMeters',
      message: `O entre-eixos ocupa ${pct(wheelbaseRatio)} do comprimento; carros reais do segmento "${segment}" ficam entre ${pct(band.wheelbaseRatio[0])} e ${pct(band.wheelbaseRatio[1])}.`,
      hint: 'Ajuste o entre-eixos ou o comprimento para aproximar o carro das proporções reais (é só um aviso).',
      relatedPaths: ['car.wheelbaseMeters', 'car.lengthMeters', 'car.bodyStyle'],
    });
  }
  if (heightPerTire < band.heightPerTire[0] - 0.05 || heightPerTire > band.heightPerTire[1] + 0.05) {
    warnings.push({
      code: 'CAR_PROPORTION_HEIGHT_TIRE', severity: 'warning', path: 'parameters.wheels.rimDiameterInches',
      message: `A altura equivale a ${heightPerTire.toFixed(2).replace('.', ',')} diâmetros de pneu; no segmento "${segment}" o real fica entre ${band.heightPerTire[0]} e ${band.heightPerTire[1]}.`,
      hint: 'Rodas pequenas demais deixam o carro com cara de brinquedo; grandes demais, de caricatura. Ajuste aro e perfil ou a altura.',
      relatedPaths: ['wheels.rimDiameterInches', 'wheels.tireAspectPercent', 'wheels.tireWidthMm', 'car.heightMeters'],
    });
  }
  return warnings;
}

/** H-point bands by body style, millimeters (dossier Apêndice B.4). Sports cars (380–450) are not a body style: no band. */
const H_POINT_BANDS: Readonly<Partial<Record<CarBodyStyle, readonly [number, number]>>> = {
  hatch: [500, 580], sedan: [500, 580], wagon: [500, 580], suv: [650, 780], pickup: [850, 1050],
};

function seatingDiagnostics(parameters: ParameterRecord, layout: CarLayout): Diagnostic[] {
  const hPoint = layout.seatHPoint;
  if (hPoint <= 0) return [];
  const diagnostics: Diagnostic[] = [];
  const headroom = layout.yRoof - hPoint - SEATED_HEAD_CLEARANCE;
  if (headroom < 0) {
    diagnostics.push({
      code: 'CAR_HEADROOM', severity: 'warning', path: 'parameters.seating.hPointHeightMm',
      message: `Com o ponto H a ${Math.round(hPoint * 1000)} mm e o teto a ${fmt(layout.yRoof)} m, sobram só ${Math.max(0, Math.round(headroom * 1000))} mm de espaço para a cabeça de um adulto.`,
      hint: 'Abaixe o ponto H (bancos mais baixos) ou aumente a altura do carro.',
      relatedPaths: ['seating.hPointHeightMm', 'car.heightMeters'],
    });
  }
  // The wheel is fixed to the dash: a seat moved too far from it leaves the driver without reach (SAE J1100 places the
  // wheel center ~0,3–0,6 m above the H-point in cars and light trucks).
  const wheelAbove = layout.yBelt + STEERING_WHEEL_ABOVE_BELT - hPoint;
  if (wheelAbove < 0.28 || wheelAbove > 0.62) {
    diagnostics.push({
      code: 'CAR_STEERING_REACH', severity: 'warning', path: 'parameters.seating.hPointHeightMm',
      message: `O volante fica ${Math.round(wheelAbove * 1000)} mm ${wheelAbove < 0 ? 'abaixo' : 'acima'} do quadril do motorista; o confortável é entre 280 e 620 mm.`,
      hint: wheelAbove < 0.28
        ? 'O banco está alto para este painel: abaixe o ponto H ou suba a linha de cintura (o volante acompanha o painel).'
        : 'O banco está baixo para este painel: suba o ponto H ou baixe a linha de cintura.',
      relatedPaths: ['seating.hPointHeightMm', 'car.beltLineRatio', 'car.heightMeters'],
    });
  }
  const band = H_POINT_BANDS[readString(parameters, 'car.bodyStyle') as CarBodyStyle];
  if (band && (hPoint * 1000 < band[0] - 40 || hPoint * 1000 > band[1] + 40)) {
    diagnostics.push({
      code: 'CAR_HPOINT_CLASS', severity: 'info', path: 'parameters.seating.hPointHeightMm',
      message: `O ponto H a ${Math.round(hPoint * 1000)} mm foge da faixa típica da carroceria (${band[0]}–${band[1]} mm).`,
      hint: 'É só uma referência: bancos mais altos dão postura de SUV; mais baixos, de esportivo.',
      relatedPaths: ['seating.hPointHeightMm', 'car.bodyStyle'],
    });
  }
  return diagnostics;
}

export function validateCarSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const layout = computeCarLayout(parameters);
  const diagnostics: Diagnostic[] = proportionWarnings(parameters, layout);
  const wheelSize = ['wheels.rimDiameterInches', 'wheels.tireAspectPercent', 'wheels.tireWidthMm'];
  const archTop = layout.wheel.tireRadius * 2 + layout.archClearance;
  const hoodAtAxle = computeHoodHeightAt(layout, layout.zFrontAxle);

  // 0.12 m keeps room for the sill corner and shoulder radii of the body section above the arch. A pontoon fender rises
  // above the hood on its own (Beetle, ADR-20), so only the belt line caps it.
  const archCeiling = layout.fenderStyle === 'pontoon' ? layout.yBelt : Math.min(layout.yBelt, hoodAtAxle);
  if (archTop > archCeiling - 0.12) {
    diagnostics.push(error('CAR_WHEEL_TOO_TALL', 'parameters.wheels.rimDiameterInches',
      `A roda tem ${fmt(layout.wheel.tireRadius * 2)} m de diâmetro e não cabe sob o capô e a linha de cintura (topo da caixa de roda em ${fmt(archTop)} m).`,
      'Diminua o aro ou o perfil do pneu, ou aumente a altura do carro ou a linha de cintura.',
      [...wheelSize, 'car.heightMeters', 'car.beltLineRatio', 'car.noseShape']));
  }

  const frontOverhang = layout.zNose - layout.zFrontAxle;
  const rearOverhang = layout.zRearAxle - layout.zTail;
  if (frontOverhang < layout.archRadius + 0.15 || rearOverhang < layout.archRadius + 0.12) {
    diagnostics.push(error('CAR_OVERHANG_TOO_SHORT', 'parameters.car.wheelbaseMeters',
      `O balanço dianteiro (${fmt(frontOverhang)} m) ou traseiro (${fmt(rearOverhang)} m) é curto demais para envolver rodas de ${fmt(layout.archRadius)} m de raio de caixa.`,
      'Reduza o entre-eixos, aumente o comprimento ou ajuste o balanço dianteiro.',
      ['car.lengthMeters', 'car.wheelbaseMeters', 'car.frontOverhangRatio', ...wheelSize]));
  }

  const innerWell = layout.wheelInnerFaceX - 0.04;
  if (innerWell < 0.45) {
    diagnostics.push(error('CAR_TIRES_TOO_WIDE', 'parameters.wheels.tireWidthMm',
      `Os pneus de ${Math.round(layout.rearWheel.tireWidth * 1000)} mm deixam só ${fmt(innerWell * 2)} m de assoalho entre as caixas de roda (mínimo 0,90 m).`,
      'Use pneus mais estreitos, menos diferença no pneu traseiro, um offset (ET) menor ou aumente a largura do carro.',
      ['wheels.tireWidthMm', 'wheels.staggerMm', 'wheels.offsetEtMm', 'car.widthMeters']));
  }

  // The fender arch offset widens (or tucks) the body right over the wheels.
  const poke = layout.wheelOuterFaceX - (layout.fenderHalfWidth + layout.archFlare);
  if (poke > 0.003) {
    diagnostics.push({
      code: 'CAR_WHEEL_POKE', severity: 'warning', path: 'parameters.wheels.offsetEtMm',
      message: `Os pneus saem ${Math.round(poke * 1000)} mm para fora da lataria: offset (ET) baixo empurra a roda para fora.`,
      hint: 'É o visual "stance". Para a roda ficar dentro do para-lama, aumente o ET (35 é a posição de fábrica) ou reduza a diferença do pneu traseiro.',
      relatedPaths: ['wheels.offsetEtMm', 'wheels.staggerMm', 'wheels.tireWidthMm', 'car.widthMeters'],
    });
  }

  // The plan teardrop (ADR-14) starts past the arches, so it never narrows the body over a tire. It is capped where the
  // outline would turn past 45°, where the nose tip would lose the flat center for the plate and lamps, and where a cabin
  // that runs to the tail would overhang the lower body; a request past the cap still builds, with this warning.
  const askedNose = (Math.max(0, readNumber(parameters, 'car.noseTaperPct')) / 100) * layout.halfWidth;
  if (askedNose - layout.noseTaper > 0.001) {
    const steep = layout.noseTaper >= (layout.zNose - layout.zNoseTaperStart) / 2 - 1e-9;
    diagnostics.push({
      code: 'CAR_NOSE_TAPER_LIMITED', severity: 'warning', path: 'parameters.car.noseTaperPct',
      message: `O afinamento pedido do nariz (${fmt(askedNose * 100)} cm por lado) foi limitado a ${fmt(layout.noseTaper * 100)} cm: ${steep ? 'entre a caixa de roda e a ponta falta comprimento para a curva não passar de 45°' : `a ponta do nariz precisa de pelo menos ${fmt(MIN_NOSE_TIP_HALF_WIDTH * 2)} m de largura para a placa e os faróis`}.`,
      hint: steep ? 'Aumente o balanço dianteiro ou o comprimento do carro, ou peça menos afinamento.' : 'Diminua a curvatura do para-choque dianteiro, aumente a largura do carro ou peça menos afinamento.',
      relatedPaths: ['car.noseTaperPct', 'car.frontBumperCurvature', 'car.widthMeters', 'car.frontOverhangRatio', 'car.lengthMeters'],
    });
  }
  const askedTail = (Math.max(0, readNumber(parameters, 'car.tailTaperPct')) / 100) * layout.halfWidth;
  if (askedTail - layout.tailTaper > 0.001) {
    const steep = layout.tailTaper >= (layout.zTailTaperStart - layout.zTail) / 2 - 1e-9;
    diagnostics.push({
      code: 'CAR_TAIL_TAPER_LIMITED', severity: 'warning', path: 'parameters.car.tailTaperPct',
      message: `O afinamento pedido da traseira (${fmt(askedTail * 100)} cm por lado) foi limitado a ${fmt(layout.tailTaper * 100)} cm: ${steep ? 'entre a caixa de roda e a ponta falta comprimento para a curva não passar de 45°' : 'nesta carroceria a cabine vai até a traseira e o teto ficaria para fora da lataria'}.`,
      hint: steep
        ? 'Aumente o balanço traseiro ou o comprimento do carro, ou peça menos afinamento.'
        : 'Para um boat tail mais forte use um sedã ou uma picape (a cabine termina antes da traseira); em hatch, perua e SUV, linha de caráter Lisa e uma época de vinco suave dão mais folga.',
      relatedPaths: ['car.tailTaperPct', 'car.bodyStyle', 'car.era', 'car.characterLine', 'car.lengthMeters'],
    });
  }

  const roofLength = layout.zRoofFront - layout.zRoofRear;
  const minimumRoof = layout.bodyStyle === 'pickup' ? 0.45 : 0.6;
  if (roofLength < minimumRoof) {
    diagnostics.push(error('CAR_CABIN_TOO_SHORT', 'parameters.car.windshieldRakeDegrees',
      `Com essas proporções o teto fica com só ${fmt(roofLength)} m (mínimo ${fmt(minimumRoof)} m).`,
      'Deixe o para-brisa mais em pé, diminua o painel ao eixo, encurte a tampa do porta-malas ou aumente o comprimento.',
      ['car.windshieldRakeDegrees', 'car.rearShape', 'car.lengthMeters', 'car.dashToAxleMeters', 'car.deckLengthMeters', 'car.doorCount']));
  }

  if (layout.yFloor >= layout.wheel.tireRadius * 1.6) {
    diagnostics.push(error('CAR_FLOOR_ABOVE_WHEELS', 'parameters.car.groundClearanceMeters',
      `O assoalho (${fmt(layout.yFloor)} m) fica alto demais para rodas de ${fmt(layout.wheel.tireRadius)} m de raio.`,
      'Reduza o vão livre ou use rodas maiores.', ['car.groundClearanceMeters', ...wheelSize]));
  }

  if (layout.sideDoorCount === 4 && layout.zBPillar - layout.zDoorsRear < 0.55) {
    diagnostics.push(error('CAR_REAR_DOOR_TOO_SHORT', 'parameters.car.doorCount',
      `Entre a coluna B e a caixa de roda traseira sobram só ${fmt(layout.zBPillar - layout.zDoorsRear)} m para a porta traseira (mínimo 0,55 m).`,
      'Aumente o entre-eixos ou escolha uma versão com menos portas.', ['car.doorCount', 'car.wheelbaseMeters', ...wheelSize]));
  }

  if (layout.zDoorsRear < layout.zCabinRearBase + 0.05 && layout.rearOpening !== 'hatch') {
    diagnostics.push(error('CAR_DOORS_PAST_CABIN', 'parameters.car.doorCount',
      'As portas terminam atrás da cabine: não sobra coluna traseira.',
      'Encurte a tampa do porta-malas, aumente o entre-eixos ou use menos portas.', ['car.doorCount', 'car.deckLengthMeters', 'car.wheelbaseMeters']));
  }

  if (layout.bed && layout.bed.zFront - layout.zTail < 0.9) {
    diagnostics.push(error('CAR_BED_TOO_SHORT', 'parameters.car.lengthMeters',
      `A caçamba ficou com ${fmt(layout.bed.zFront - layout.zTail)} m (mínimo 0,90 m).`,
      'Aumente o comprimento ou o balanço traseiro, ou use cabine simples (2 portas).', ['car.lengthMeters', 'car.doorCount', 'car.frontOverhangRatio']));
  }

  diagnostics.push(...seatingDiagnostics(parameters, layout));

  const massWarning = massOutOfClassWarning(parameters, layout);
  if (massWarning) diagnostics.push(massWarning);

  const suspensionWarning = suspensionArchClashWarning(parameters);
  if (suspensionWarning) diagnostics.push(suspensionWarning);

  diagnostics.push(...carDragWarnings(parameters, CAR_FALLBACK_DRAG_AREA_SQUARE_METERS));

  const features = describePowertrainFeatures(parameters);
  const grille = readString(parameters, 'car.grilleStyle');
  if (!features.needsCoolingIntake && (grille === 'slot' || grille === 'mesh')) {
    diagnostics.push({
      code: 'CAR_ELECTRIC_OPEN_GRILLE', severity: 'info', path: 'parameters.car.grilleStyle',
      message: 'Carros elétricos quase não precisam de entrada de ar frontal; a grade aberta é só estética.',
      hint: 'Se quiser um visual típico de elétrico, escolha a grade "Fechada".', relatedPaths: ['powertrain.type'],
    });
  }
  return diagnostics;
}
