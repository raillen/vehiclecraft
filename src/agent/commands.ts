// Typed headless command registry (docs/ARCHITECTURE.md §Comandos). The UI and any future MCP/HTTP bridge
// are thin clients of these commands; every command has a success and an error test (tests/commands.test.ts).
import { createCommandRegistry, type CommandRegistry, type CommandResult } from '../core/agent-api';
import { deriveInspectionAreas } from '../core/inspection-areas';
import { generateNextDeterministicSeed } from '../core/random/prng';
import { exportAssetToGlb } from '../export/glb';
import { migrateRecipe } from '../model/assets/migration';
import { parseRecipeJsonText, serializeRecipeToJson } from '../export/serialize';
import { createGeneratorRegistry, type FamilyDescriptor, type GeneratorRegistry } from '../generators/registry';
import {
  ARTISTIC_STYLES,
  type AssetLod,
  type AssetPart,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
  type PhysicsProvenanceLabel,
  type VehiclePhysicsSuspensionAxle,
  type VehiclePhysicsSummary,
} from '../model/assets/contract';
import {
  isChoiceAvailable,
  isParameterVisible,
  isToggleAvailable,
  PARAMETER_GROUPS,
  type ParameterDefinition,
  type ParameterGroupId,
  type RecommendedRange,
  type RecommendedRangeKey,
} from '../model/assets/parameter-schema';
import { isPlainObject } from '../model/assets/validation';
import { VEHICLE_CATALOG } from '../model/catalog';
import { CAR_FAMILY_ID } from '../model/families/ground/car';
import { deriveCarDrivetrain, CAR_FALLBACK_DRAG_AREA_SQUARE_METERS, type CarDrivetrainProperties } from '../model/families/ground/car/drivetrain';
import { CAR_MASS_CLASSES, deriveCarMassProperties, describeCarLayout, recommendedRangesFor } from '../model/families/ground/car/physics';
import type { ProportionSegment } from '../model/families/ground/car/proportions';
import { readGearingProfile, readEngineLayout, readOutputClass } from '../model/modules/powertrain';
import { ENGINE_LAYOUTS } from '../model/powertrain/engine-layouts';
import { deriveThermoEngineSpec, simulateThermoTorqueCurve } from '../model/powertrain/thermo-engine';
import { readNumber } from '../model/assets/parameter-schema';
import { readSuspensionFrontType, readSuspensionRearType, readSuspensionTravelClass } from '../model/modules/suspension';
import { readTreadPattern } from '../model/modules/wheel-set';
import {
  clipSamplesToMark,
  DEFAULT_SAMPLE_INTERVAL_SECONDS,
  DYNO_STEP_SECONDS,
  runDynoPull,
  simulateStraightLineRun,
  simulateStraightLineRunWithSamples,
  type DynoEnginePoint,
  type DynoPeak,
  type DynoPullResult,
  type DynoWheelPoint,
  type StraightLineRunResult,
  type StraightLineSample,
} from '../model/physics/dyno';
import type { AxleLoads, FrontWeightFraction } from '../model/physics/mass';
import { applyPosePatch, prunePose, REST_POSE, type VehiclePose } from '../model/pose';
import { findPreset, INITIAL_PRESET_ID, listPresetsForFamily, type VehiclePreset } from '../model/presets';
import { DEFAULT_VIEWPORT_SETTINGS, mergeViewportSettings, type ViewportSettings } from '../model/settings';

const MAX_HISTORY = 60;

export interface SessionSnapshot {
  readonly revision: number;
  readonly recipe: AssetRecipe;
  readonly asset: AssetResult;
  readonly diagnostics: readonly Diagnostic[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly viewport: ViewportSettings;
  /** Session pose (open panels, lights, wheel spin); never part of the recipe (ADR-09). */
  readonly pose: VehiclePose;
  /** Inspection area currently focused in the viewport, or null outside an inspection. */
  readonly inspectedAreaId: string | null;
}

export type SessionListener = (snapshot: SessionSnapshot) => void;

export interface StudioAgent {
  readonly registry: CommandRegistry;
  readonly generators: GeneratorRegistry;
  getSnapshot(): SessionSnapshot;
  subscribe(listener: SessionListener): () => void;
  /** Observes every command result, including rejections that leave the session unchanged. */
  onCommandResult(listener: (result: CommandResult) => void): () => void;
}

export interface ExportPayload {
  readonly filename: string;
  readonly mimeType: string;
  readonly bytes: Uint8Array | null;
  readonly text: string | null;
}

export interface PartPreview {
  readonly key: string;
  readonly value: string;
  readonly cacheKey: string;
  readonly view: string;
  readonly parts: readonly AssetPart[];
}

function ok<T>(command: string, data: T, diagnostics: readonly Diagnostic[] = []): CommandResult<T> {
  return { ok: true, command, data, diagnostics };
}

function fail<T>(command: string, diagnostics: readonly Diagnostic[]): CommandResult<T> {
  return { ok: false, command, data: null, diagnostics };
}

function inputError(path: string, message: string, hint: string): Diagnostic {
  return { code: 'COMMAND_INVALID_INPUT', severity: 'error', path, message, hint };
}

/** Choices as plain data: the `availableWhen` rule becomes `available` for the given parameters (ADR-11). */
function describeChoices(definition: ParameterDefinition, parameters: ParameterRecord | null): readonly Record<string, unknown>[] | undefined {
  if (definition.type !== 'enum' && definition.type !== 'part') return undefined;
  return definition.choices.map((choice) => {
    const { availableWhen: _rule, ...data } = choice;
    return { ...data, available: parameters ? isChoiceAvailable(choice, parameters) : true };
  });
}

function isRecommendedRangeKey(key: string): key is RecommendedRangeKey {
  return (
    key === 'chassis.massTrimPercent' ||
    key === 'suspension.rideFrequencyHertz' ||
    key === 'suspension.dampingRatio'
  );
}

function describeParameter(
  definition: ParameterDefinition,
  recipe: AssetRecipe | null,
  recommendedRanges?: Readonly<Record<RecommendedRangeKey, RecommendedRange>>,
): Record<string, unknown> {
  // Function-valued rules stay in the model; agents and the UI receive their evaluated results.
  const { visibleWhen: _visibleWhen, ...rest } = definition;
  const { randomRangeWhen: _range, randomWeightsWhen: _weights, availableWhen: _available, ...serializable } = rest as typeof rest & { randomRangeWhen?: unknown; randomWeightsWhen?: unknown; availableWhen?: unknown };
  const choices = describeChoices(definition, recipe?.parameters ?? null);
  const recommendedRange = recommendedRanges && isRecommendedRangeKey(definition.key) ? recommendedRanges[definition.key] : undefined;
  return {
    ...serializable,
    ...(choices ? { choices } : {}),
    ...(recommendedRange ? { recommendedRange } : {}),
    ...(definition.type === 'bool' && definition.availableWhen ? { available: recipe ? isToggleAvailable(definition, recipe.parameters) : true } : {}),
    visible: recipe ? isParameterVisible(definition, recipe.parameters) : true,
    locked: recipe ? recipe.lockedParameters.includes(definition.key) : false,
  };
}

function stableHash(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Family defaults with the preset's values on top. */
function recipeFromPreset(family: FamilyDescriptor, preset: VehiclePreset, lod: AssetLod): AssetRecipe {
  const base = family.createDefaultRecipe(lod, preset.seed);
  return { ...base, style: preset.style, presetId: preset.id, parameters: { ...base.parameters, ...preset.parameters } };
}

export type { StraightLineSample };

export type PhysicsDynoMode = 'dyno-pull' | 'zero-to-hundred' | 'quarter-mile';
const PHYSICS_DYNO_MODES: readonly PhysicsDynoMode[] = ['dyno-pull', 'zero-to-hundred', 'quarter-mile'];
const ENGINE_MODEL_IDS = ['table', 'thermo'] as const;
type EngineModelId = (typeof ENGINE_MODEL_IDS)[number];

export interface PhysicsDescribeInput {
  readonly recipe?: AssetRecipe;
  readonly presetId?: string;
  /** false skips the straight-line run (live readings of the Chassi tab). Default: true. */
  readonly includePerformance?: boolean;
}

export interface PhysicsDescription {
  readonly version: 1;
  readonly familyId: string;
  readonly presetId: string | null;
  /** The asset's `metadata.physics` verbatim, with the provenance map by path. */
  readonly physics: VehiclePhysicsSummary;
  readonly mass: {
    readonly kilograms: number;
    readonly classId: string;
    readonly classLabel: string;
    readonly classRangeKilograms: readonly [number, number];
    readonly provenance: PhysicsProvenanceLabel;
    readonly classRangeProvenance: 'design-range';
  };
  readonly weightDistribution: {
    readonly frontFraction: number;
    readonly frontPercent: number;
    readonly rearPercent: number;
    readonly frontAxleKilograms: number;
    readonly rearAxleKilograms: number;
    readonly layoutLabel: string;
    readonly provenance: PhysicsProvenanceLabel;
  };
  readonly centerOfMass: {
    readonly heightMeters: number;
    readonly provenance: PhysicsProvenanceLabel;
  };
  readonly engine: {
    readonly type: 'combustion' | 'hybrid' | 'electric';
    readonly outputClass: string;
    readonly peakPowerKilowatts: number;
    readonly peakTorqueNewtonMeters: number;
    readonly idleRevolutionsPerMinute: number;
    readonly redlineRevolutionsPerMinute: number;
    /** Keys of `physics.provenance` under `engine.`, without the prefix. */
    readonly provenance: Readonly<Record<string, PhysicsProvenanceLabel>>;
  };
  readonly gearing: {
    /** `single` for an electric, which has one fixed ratio and no profile to pick. */
    readonly profile: string;
    readonly gearRatios: readonly number[];
    readonly finalDriveRatio: number;
    readonly efficiency: number;
  };
  readonly tire: {
    readonly treadPattern: string;
    readonly frictionCoefficient: number;
    readonly rollingResistanceCoefficient: number;
    readonly frontRadiusMeters: number;
    readonly rearRadiusMeters: number;
    readonly drivenRadiusMeters: number;
  };
  readonly aero: {
    /** false when the Cd estimator refused the car: the three estimates are null and the drag area is the fixed fallback. */
    readonly estimated: boolean;
    readonly dragCoefficient: number | null;
    readonly uncertainty: number | null;
    readonly frontalAreaSquareMeters: number | null;
    readonly dragAreaSquareMeters: number;
  };
  readonly suspension: {
    readonly frontType: string;
    readonly rearType: string;
    readonly travelClass: string;
    readonly front: VehiclePhysicsSuspensionAxle;
    readonly rear: VehiclePhysicsSuspensionAxle;
  };
  /** Dyno peaks (`runDynoPull`): the only carriers of the rpm of each peak. */
  readonly dynoPeaks: {
    readonly dynoGear: number;
    readonly dynoGearRatio: number;
    readonly finalDriveRatio: number;
    readonly efficiency: number;
    readonly engineTorque: DynoPeak;
    readonly enginePower: DynoPeak;
    readonly wheelTorque: DynoPeak;
    readonly wheelPower: DynoPeak;
  };
  /** Null when `includePerformance` is false. A null field means the mark was not reached in 60 s. */
  readonly performance: (StraightLineRunResult & { readonly stepSeconds: number; readonly provenance: 'derived' }) | null;
  readonly recommendedRanges: Readonly<Record<RecommendedRangeKey, RecommendedRange>>;
  /** Non-error diagnostics of the asset plus one `PHYSICS_RUN_NOT_REACHED` per mark the run did not reach. */
  readonly warnings: readonly Diagnostic[];
}

export interface PhysicsDynoResultBase {
  readonly version: 1;
  readonly familyId: string;
  readonly mode: PhysicsDynoMode;
  /** Present only when the run used the thermodynamic cycle curve (ADR-23) instead of the table curve. */
  readonly engineModel?: 'table' | 'thermo';
  /** `physics.provenance` of the asset. */
  readonly provenance: Readonly<Record<string, PhysicsProvenanceLabel>>;
  /** Non-error diagnostics of the asset; the straight-line modes add `PHYSICS_RUN_NOT_REACHED` for each mark not reached. */
  readonly warnings: readonly Diagnostic[];
}

export type PhysicsDynoResult =
  | (PhysicsDynoResultBase & {
      readonly mode: 'dyno-pull';
      readonly dynoGear: number;
      readonly dynoGearRatio: number;
      readonly finalDriveRatio: number;
      readonly efficiency: number;
      readonly engineCurve: readonly DynoEnginePoint[];
      readonly wheelCurve: readonly DynoWheelPoint[];
      readonly peaks: {
        readonly engineTorque: DynoPeak;
        readonly enginePower: DynoPeak;
        readonly wheelTorque: DynoPeak;
        readonly wheelPower: DynoPeak;
      };
    })
  | (PhysicsDynoResultBase & {
      readonly mode: 'zero-to-hundred' | 'quarter-mile';
      readonly marks: StraightLineRunResult;
      readonly stepSeconds: number;
      readonly sampleIntervalSeconds: number;
      /** Cut at the mode's mark and ended by one exact sample of it; every sample of the 60 s when the mark was not reached. */
      readonly samples: readonly StraightLineSample[];
    });

/** What a physics command needs from an asset, already proved to have a powertrain layout. */
interface CarPhysicsContext {
  readonly asset: AssetResult;
  readonly physics: VehiclePhysicsSummary;
  readonly parameters: ParameterRecord;
  readonly drivetrain: CarDrivetrainProperties;
  readonly mass: {
    readonly classId: ProportionSegment;
    readonly kilograms: number;
    readonly frontWeight: FrontWeightFraction;
    readonly axleLoads: AxleLoads;
    readonly centerOfMassHeightMeters: number;
  };
}

/** Null when the asset has no `physics` or the layout is unavailable (the drivetrain and the distribution are then unknown). */
function buildCarPhysicsContext(asset: AssetResult): CarPhysicsContext | null {
  const physics = asset.metadata.physics;
  if (!physics) return null;
  const parameters = asset.recipe.parameters;
  const mass = deriveCarMassProperties(parameters);
  const drivetrain = deriveCarDrivetrain(parameters);
  if (!mass.frontWeight || !mass.axleLoads || !mass.centerOfMass || !drivetrain) return null;
  return {
    asset,
    physics,
    parameters,
    drivetrain,
    mass: { classId: mass.massClass, kilograms: mass.massKilograms, frontWeight: mass.frontWeight, axleLoads: mass.axleLoads, centerOfMassHeightMeters: mass.centerOfMass.y },
  };
}

// Every dotted path read by `describePhysics` is always populated on `VehiclePhysicsSummary`; the fallback keeps strict lookup safe.
const provenanceOf = (physics: VehiclePhysicsSummary, path: string): PhysicsProvenanceLabel => physics.provenance[path] ?? 'design-range';

function provenanceUnder(physics: VehiclePhysicsSummary, prefix: string): Readonly<Record<string, PhysicsProvenanceLabel>> {
  return Object.fromEntries(Object.entries(physics.provenance).filter(([path]) => path.startsWith(prefix)).map(([path, label]) => [path.slice(prefix.length), label]));
}

const RUN_RELATED_PATHS = ['powertrain.outputClass', 'powertrain.gearingProfile', 'chassis.massTrimPercent'];

/** One entry per mark a run can miss: the field, what to tell the user and how to fix it. */
const RUN_MARKS_NOT_REACHED: readonly { readonly field: keyof StraightLineRunResult; readonly message: string; readonly hint: string }[] = [
  { field: 'zeroToHundredSeconds', message: 'Este carro não chega a 100 km/h em 60 s.', hint: 'Escolha uma classe de potência maior, marchas mais curtas ou reduza o "Ajuste de massa".' },
  { field: 'quarterMileSeconds', message: 'Este carro não completa os 400 m em 60 s.', hint: 'Escolha uma classe de potência maior, marchas mais curtas ou reduza o "Ajuste de massa".' },
  { field: 'topSpeedKilometersPerHour', message: 'Este carro não tem velocidade máxima calculável: a resistência vence a tração em qualquer velocidade.', hint: 'Escolha uma classe de potência maior ou confira o arrasto e o peso do carro.' },
];

/** One warning per missed mark (or a single mark in `onlyField`); `pathPrefix` is where those marks sit in the output. */
function runNotReachedWarnings(
  run: StraightLineRunResult,
  pathPrefix: string,
  onlyField?: keyof StraightLineRunResult,
): readonly Diagnostic[] {
  return RUN_MARKS_NOT_REACHED.filter(({ field }) => (!onlyField || field === onlyField) && run[field] === null).map(({ field, message, hint }) => ({
    code: 'PHYSICS_RUN_NOT_REACHED',
    severity: 'warning',
    path: `${pathPrefix}.${field}`,
    message,
    hint,
    relatedPaths: RUN_RELATED_PATHS,
  }));
}

const assetWarnings = (asset: AssetResult): readonly Diagnostic[] => asset.diagnostics.filter((diagnostic) => diagnostic.severity !== 'error');

function describeAero(context: CarPhysicsContext): PhysicsDescription['aero'] {
  const { aero } = context.physics;
  if (!aero) return { estimated: false, dragCoefficient: null, uncertainty: null, frontalAreaSquareMeters: null, dragAreaSquareMeters: CAR_FALLBACK_DRAG_AREA_SQUARE_METERS };
  return { estimated: true, dragCoefficient: aero.dragCoefficient, uncertainty: aero.uncertainty, frontalAreaSquareMeters: aero.frontalAreaSquareMeters, dragAreaSquareMeters: aero.dragAreaSquareMeters };
}

interface DynoPeaksSummary {
  readonly engineTorque: DynoPeak;
  readonly enginePower: DynoPeak;
  readonly wheelTorque: DynoPeak;
  readonly wheelPower: DynoPeak;
}

function dynoPeaksOf(pull: DynoPullResult): DynoPeaksSummary {
  return {
    engineTorque: pull.peakEngineTorque,
    enginePower: pull.peakEnginePower,
    wheelTorque: pull.peakWheelTorque,
    wheelPower: pull.peakWheelPower,
  };
}

function describeDynoPeaks(context: CarPhysicsContext): PhysicsDescription['dynoPeaks'] {
  const pull = runDynoPull(context.drivetrain.dynoPullInput);
  return {
    dynoGear: pull.dynoGear,
    dynoGearRatio: pull.dynoGearRatio,
    finalDriveRatio: context.physics.gearing.finalDriveRatio,
    efficiency: context.physics.gearing.efficiency,
    ...dynoPeaksOf(pull),
  };
}

function describePhysics(context: CarPhysicsContext, includePerformance: boolean): PhysicsDescription {
  const { asset, physics, parameters, drivetrain, mass } = context;
  const massClass = CAR_MASS_CLASSES[mass.classId];
  const run = includePerformance ? simulateStraightLineRun(drivetrain.straightLineRunInput) : null;
  return {
    version: 1,
    familyId: asset.recipe.generatorId,
    presetId: asset.recipe.presetId ?? null,
    physics,
    mass: {
      kilograms: mass.kilograms,
      classId: mass.classId,
      classLabel: massClass.label,
      classRangeKilograms: massClass.massRangeKilograms,
      provenance: provenanceOf(physics, 'massKilograms'),
      classRangeProvenance: 'design-range',
    },
    weightDistribution: {
      frontFraction: mass.frontWeight.fraction,
      frontPercent: mass.frontWeight.fraction * 100,
      rearPercent: (1 - mass.frontWeight.fraction) * 100,
      frontAxleKilograms: mass.axleLoads.frontAxleLoadKilograms,
      rearAxleKilograms: mass.axleLoads.rearAxleLoadKilograms,
      layoutLabel: describeCarLayout(parameters),
      provenance: provenanceOf(physics, 'frontWeightFraction'),
    },
    centerOfMass: { heightMeters: mass.centerOfMassHeightMeters, provenance: provenanceOf(physics, 'centerOfMassMeters') },
    engine: {
      type: physics.engine.type,
      outputClass: drivetrain.engine.outputClass,
      peakPowerKilowatts: physics.engine.peakPowerKilowatts,
      peakTorqueNewtonMeters: physics.engine.peakTorqueNewtonMeters,
      idleRevolutionsPerMinute: physics.engine.idleRevolutionsPerMinute,
      redlineRevolutionsPerMinute: physics.engine.redlineRevolutionsPerMinute,
      provenance: provenanceUnder(physics, 'engine.'),
    },
    gearing: {
      profile: physics.engine.type === 'electric' ? 'single' : readGearingProfile(parameters),
      gearRatios: physics.gearing.gearRatios,
      finalDriveRatio: physics.gearing.finalDriveRatio,
      efficiency: physics.gearing.efficiency,
    },
    tire: {
      treadPattern: readTreadPattern(parameters),
      frictionCoefficient: physics.tire.frictionCoefficient,
      rollingResistanceCoefficient: physics.tire.rollingResistanceCoefficient,
      frontRadiusMeters: physics.tire.frontRadiusMeters,
      rearRadiusMeters: physics.tire.rearRadiusMeters,
      drivenRadiusMeters: drivetrain.dynoPullInput.tireRadiusMeters,
    },
    aero: describeAero(context),
    suspension: {
      frontType: readSuspensionFrontType(parameters),
      rearType: readSuspensionRearType(parameters),
      travelClass: readSuspensionTravelClass(parameters),
      front: physics.suspension.front,
      rear: physics.suspension.rear,
    },
    dynoPeaks: describeDynoPeaks(context),
    performance: run ? { ...run, stepSeconds: DYNO_STEP_SECONDS, provenance: 'derived' } : null,
    recommendedRanges: recommendedRangesFor(parameters),
    warnings: [...assetWarnings(asset), ...(run ? runNotReachedWarnings(run, 'performance') : [])],
  };
}

/** The same context with the table torque curve swapped for the thermodynamic cycle's (ADR-23); null when uncovered. */
function withThermoTorqueCurve(context: CarPhysicsContext): CarPhysicsContext | null {
  const { physics, parameters, drivetrain } = context;
  if (physics.engine.type === 'electric') return null;
  const tipDiameterMillimeters = readNumber(parameters, 'powertrain.exhaustTipDiameterMm');
  const spec = deriveThermoEngineSpec({
    layout: ENGINE_LAYOUTS[readEngineLayout(parameters)],
    outputClass: readOutputClass(parameters),
    peakTorqueNewtonMeters: physics.engine.peakTorqueNewtonMeters,
    exhaustTipDiameterMillimeters: Number.isFinite(tipDiameterMillimeters) ? tipDiameterMillimeters : 50,
  });
  if (!spec) return null;
  const torqueCurve = simulateThermoTorqueCurve(
    spec,
    physics.engine.torqueCurve.map((point) => point.revolutionsPerMinute),
    physics.engine.redlineRevolutionsPerMinute,
  );
  const engine = { ...drivetrain.dynoPullInput.engine, torqueCurve };
  return {
    ...context,
    drivetrain: {
      ...drivetrain,
      dynoPullInput: { ...drivetrain.dynoPullInput, engine },
      straightLineRunInput: { ...drivetrain.straightLineRunInput, engine },
    },
  };
}

function runPhysicsDyno(context: CarPhysicsContext, mode: PhysicsDynoMode, engineModel: EngineModelId = 'table'): PhysicsDynoResult {
  const { asset, physics, drivetrain } = context;
  const base = { version: 1, familyId: asset.recipe.generatorId, provenance: physics.provenance, ...(engineModel === 'thermo' ? { engineModel } : {}) } as const;
  if (mode === 'dyno-pull') {
    const pull = runDynoPull(drivetrain.dynoPullInput);
    return {
      ...base,
      mode,
      dynoGear: pull.dynoGear,
      dynoGearRatio: pull.dynoGearRatio,
      finalDriveRatio: physics.gearing.finalDriveRatio,
      efficiency: physics.gearing.efficiency,
      engineCurve: pull.engineCurve,
      wheelCurve: pull.wheelCurve,
      peaks: dynoPeaksOf(pull),
      warnings: assetWarnings(asset),
    };
  }
  const { samples, ...marks } = simulateStraightLineRunWithSamples(drivetrain.straightLineRunInput);
  const onlyField = mode === 'zero-to-hundred' ? 'zeroToHundredSeconds' : 'quarterMileSeconds';
  return {
    ...base,
    mode,
    marks,
    stepSeconds: DYNO_STEP_SECONDS,
    sampleIntervalSeconds: DEFAULT_SAMPLE_INTERVAL_SECONDS,
    samples: clipSamplesToMark({ ...marks, samples }, mode),
    warnings: [...assetWarnings(asset), ...runNotReachedWarnings(marks, 'marks', onlyField)],
  };
}

const isPhysicsDynoMode = (value: unknown): value is PhysicsDynoMode => PHYSICS_DYNO_MODES.some((mode) => mode === value);

const physicsFamilyUnsupported = (familyId: string): Diagnostic => ({
  code: 'PHYSICS_FAMILY_UNSUPPORTED',
  severity: 'error',
  path: 'familyId',
  message: `A família "${familyId}" ainda não tem física derivada.`,
  hint: `A derivação existe hoje para "${CAR_FAMILY_ID}"; use uma receita ou um preset dessa família.`,
});

const physicsLayoutUnavailable = (): Diagnostic => ({
  code: 'PHYSICS_LAYOUT_UNAVAILABLE',
  severity: 'error',
  path: 'parameters.powertrain.drivenAxles',
  message: 'Esta combinação de motor e tração não tem distribuição de peso conhecida, então a física não pode ser derivada.',
  hint: 'Troque a "Posição do motor" ou a "Tração" por uma combinação que o carro suporta.',
  relatedPaths: ['powertrain.enginePosition'],
});

export function createStudioAgent(generators: GeneratorRegistry = createGeneratorRegistry(), initialFamilyId = CAR_FAMILY_ID): StudioAgent {
  const initialFamily = generators.getFamily(initialFamilyId);
  if (!initialFamily) throw new Error(`Family "${initialFamilyId}" is not registered.`);

  const initialPreset = findPreset(INITIAL_PRESET_ID);
  let recipe = initialPreset?.familyId === initialFamilyId ? recipeFromPreset(initialFamily, initialPreset, 0) : initialFamily.createDefaultRecipe(0);
  let asset = initialFamily.generate(recipe);
  let diagnostics: readonly Diagnostic[] = asset.diagnostics;
  let revision = 1;
  let viewport: ViewportSettings = DEFAULT_VIEWPORT_SETTINGS;
  let pose: VehiclePose = REST_POSE;
  let inspectedAreaId: string | null = null;
  let seedCounter = 1;
  const undoStack: AssetRecipe[] = [];
  const redoStack: AssetRecipe[] = [];
  const listeners = new Set<SessionListener>();

  const getSnapshot = (): SessionSnapshot => ({ revision, recipe, asset, diagnostics, canUndo: undoStack.length > 0, canRedo: redoStack.length > 0, viewport, pose, inspectedAreaId });
  const emit = (): void => {
    const snapshot = getSnapshot();
    for (const listener of listeners) listener(snapshot);
  };

  const familyOf = (generatorId: unknown): FamilyDescriptor | undefined =>
    typeof generatorId === 'string' ? generators.getFamily(generatorId) : undefined;

  /** Couplings (door parity, kammback availability) are applied before validation, for every editing path. */
  const withCouplings = (family: FamilyDescriptor, candidate: Record<string, unknown>): Record<string, unknown> => {
    const rawParameters = candidate['parameters'];
    return isPlainObject(rawParameters) ? { ...candidate, parameters: family.normalizeParameters(rawParameters as ParameterRecord) } : candidate;
  };

  /** Transactional commit: validate → generate → swap. Errors never replace the last valid asset. */
  const commit = (candidate: unknown, recordUndo: boolean): readonly Diagnostic[] | null => {
    if (!isPlainObject(candidate)) return [inputError('$', 'A receita enviada não é um objeto.', 'Envie uma receita completa com família, semente e parâmetros.')];
    const family = familyOf(candidate['generatorId']);
    if (!family) {
      return [{
        code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'generatorId',
        message: `A família "${String(candidate['generatorId'])}" ainda não está implementada.`,
        hint: 'Use catalog.list para ver as famílias com implemented = true.',
      }];
    }
    const validation = family.validateRecipe(withCouplings(family, candidate));
    if (!validation.normalizedRecipe) return validation.diagnostics;
    const generated = family.generate(validation.normalizedRecipe, validation.diagnostics);
    if (generated.diagnostics.some((diagnostic) => diagnostic.severity === 'error')) return generated.diagnostics;
    pose = prunePose(pose, generated.metadata);
    // An inspected area that the new asset no longer has (e.g. switching to 2 doors) ends the inspection.
    if (inspectedAreaId !== null && !deriveInspectionAreas(generated).some((area) => area.id === inspectedAreaId)) inspectedAreaId = null;
    if (recordUndo) {
      undoStack.push(recipe);
      if (undoStack.length > MAX_HISTORY) undoStack.shift();
      redoStack.length = 0;
    }
    recipe = generated.recipe;
    asset = generated;
    diagnostics = generated.diagnostics;
    revision += 1;
    emit();
    return null;
  };

  const commitResult = (command: string, candidate: unknown): CommandResult<SessionSnapshot> => {
    const errors = commit(candidate, true);
    return errors ? fail(command, errors) : ok(command, getSnapshot(), diagnostics);
  };

  const activeFamily = (): FamilyDescriptor => {
    const family = generators.getFamily(recipe.generatorId);
    if (!family) throw new Error(`Active family "${recipe.generatorId}" vanished from the registry.`);
    return family;
  };

  const findDefinition = (key: unknown): ParameterDefinition | undefined =>
    typeof key === 'string' ? activeFamily().schema.find((definition) => definition.key === key) : undefined;

  const registry = createCommandRegistry();
  const input = (raw: unknown): Record<string, unknown> => (isPlainObject(raw) ? raw : {});

  registry.register({
    name: 'catalog.list',
    summary: 'Lista todas as famílias catalogadas, com prioridade e se já estão implementadas.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => ok('catalog.list', { families: VEHICLE_CATALOG, styles: ARTISTIC_STYLES }),
  });

  registry.register({
    name: 'family.describe',
    summary: 'Descreve o schema composto (base + módulos + família) de uma família implementada.',
    inputSchema: { description: 'Família.', fields: [{ name: 'familyId', type: 'string', required: true, description: 'Ex.: ground.car.' }] },
    execute: (raw) => {
      const family = familyOf(input(raw)['familyId']);
      if (!family) return fail('family.describe', [inputError('familyId', 'Família desconhecida ou não implementada.', 'Use catalog.list para ver os IDs.')]);
      const active = family.id === recipe.generatorId ? recipe : null;
      const recommendedRanges = active && family.id === CAR_FAMILY_ID ? recommendedRangesFor(active.parameters) : undefined;
      return ok('family.describe', {
        id: family.id,
        version: family.version,
        label: family.label,
        modules: family.modules.map(({ id, version, namespace, label }) => ({ id, version, namespace, label })),
        groups: PARAMETER_GROUPS,
        parameters: family.schema.map((definition) => describeParameter(definition, active, recommendedRanges)),
        presets: listPresetsForFamily(family.id),
      });
    },
  });

  registry.register({
    name: 'recipe.create',
    summary: 'Cria e ativa a receita padrão de uma família.',
    inputSchema: {
      description: 'Família, semente e LOD opcionais.',
      fields: [
        { name: 'familyId', type: 'string', required: true, description: 'Ex.: ground.car.' },
        { name: 'seed', type: 'string', required: false, description: 'Semente inicial.' },
        { name: 'lod', type: 'number', required: false, description: '0, 1 ou 2.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const family = familyOf(args['familyId']);
      if (!family) return fail('recipe.create', [inputError('familyId', 'Família desconhecida ou não implementada.', 'Use catalog.list para ver os IDs.')]);
      const lod = args['lod'] === undefined ? 0 : args['lod'];
      if (lod !== 0 && lod !== 1 && lod !== 2) return fail('recipe.create', [inputError('lod', 'O LOD precisa ser 0, 1 ou 2.', 'Use 0 (alto), 1 (médio) ou 2 (baixo).')]);
      const seed = typeof args['seed'] === 'string' ? args['seed'] : undefined;
      return commitResult('recipe.create', family.createDefaultRecipe(lod as AssetLod, seed));
    },
  });

  registry.register({
    name: 'recipe.validate',
    summary: 'Valida uma receita sem gerar nem ativar.',
    inputSchema: { description: 'Receita candidata.', fields: [{ name: 'recipe', type: 'object', required: true, description: 'AssetRecipe.' }] },
    execute: (raw) => {
      const candidate = input(raw)['recipe'];
      const family = isPlainObject(candidate) ? familyOf(candidate['generatorId']) : undefined;
      if (!family) return fail('recipe.validate', [inputError('recipe.generatorId', 'A receita não indica uma família implementada.', 'Preencha generatorId, ex.: "ground.car".')]);
      const validation = family.validateRecipe(candidate);
      return validation.isValid ? ok('recipe.validate', { valid: true }, validation.diagnostics) : fail('recipe.validate', validation.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.patch',
    summary: 'Altera semente, estilo, LOD, travas ou parâmetros da receita ativa (transacional, com undo).',
    inputSchema: {
      description: 'Campos parciais.',
      fields: [
        { name: 'seed', type: 'string', required: false, description: 'Nova semente.' },
        { name: 'style', type: 'string', required: false, description: 'ID de estilo implementado.' },
        { name: 'lod', type: 'number', required: false, description: '0, 1 ou 2.' },
        { name: 'lockedParameters', type: 'array', required: false, description: 'Chaves travadas para randomização.' },
        { name: 'parameters', type: 'object', required: false, description: 'Valores parciais por chave com namespace.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const patch = args['parameters'];
      if (patch !== undefined && !isPlainObject(patch)) {
        return fail('recipe.patch', [inputError('parameters', '"parameters" precisa ser um objeto chave → valor.', 'Ex.: { "car.lengthMeters": 3.9 }.')]);
      }
      return commitResult('recipe.patch', {
        ...recipe,
        ...(args['seed'] !== undefined ? { seed: args['seed'] } : {}),
        ...(args['style'] !== undefined ? { style: args['style'] } : {}),
        ...(args['lod'] !== undefined ? { lod: args['lod'] } : {}),
        ...(args['lockedParameters'] !== undefined ? { lockedParameters: args['lockedParameters'] } : {}),
        parameters: { ...recipe.parameters, ...(patch ?? {}) },
      });
    },
  });

  registry.register({
    name: 'part.listChoices',
    summary: 'Lista os cards de uma escolha de parte (valor, rótulo, descrição, ícone e se está selecionado).',
    inputSchema: { description: 'Chave do parâmetro de parte.', fields: [{ name: 'key', type: 'string', required: true, description: 'Ex.: wheels.rimStyle.' }] },
    execute: (raw) => {
      const definition = findDefinition(input(raw)['key']);
      if (!definition || definition.type !== 'part') {
        return fail('part.listChoices', [inputError('key', 'A chave informada não é uma escolha de parte desta família.', 'Use family.describe e filtre type = "part".')]);
      }
      const selected = recipe.parameters[definition.key];
      return ok('part.listChoices', {
        key: definition.key,
        label: definition.label,
        previewTags: definition.previewTags,
        previewView: definition.previewView,
        choices: (describeChoices(definition, recipe.parameters) ?? []).map((choice) => ({ ...choice, selected: choice['value'] === selected })),
      });
    },
  });

  registry.register({
    name: 'part.select',
    summary: 'Seleciona um card de parte (mesmo efeito do clique na UI).',
    inputSchema: {
      description: 'Chave e valor.',
      fields: [
        { name: 'key', type: 'string', required: true, description: 'Chave do parâmetro de parte.' },
        { name: 'value', type: 'string', required: true, description: 'Valor de um dos cards.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const definition = findDefinition(args['key']);
      if (!definition || definition.type !== 'part') {
        return fail('part.select', [inputError('key', 'A chave informada não é uma escolha de parte desta família.', 'Use family.describe e filtre type = "part".')]);
      }
      if (!definition.choices.some((choice) => choice.value === args['value'])) {
        return fail('part.select', [{
          code: 'PART_CHOICE_UNKNOWN', severity: 'error', path: `parameters.${definition.key}`,
          message: `"${String(args['value'])}" não é um card de "${definition.label}".`,
          hint: `Escolha um de: ${definition.choices.map((choice) => choice.value).join(', ')}.`,
        }]);
      }
      return commitResult('part.select', { ...recipe, parameters: { ...recipe.parameters, [definition.key]: args['value'] as ParameterValue } });
    },
  });

  /** Thumbnail cache key: generator version + style + card value + the parameters of the owner layer and base. */
  const previewCacheKey = (definition: ParameterDefinition, value: string): string => {
    const family = activeFamily();
    const ownerPrefix = `${definition.key.split('.')[0] ?? ''}.`;
    const relevant = Object.entries(recipe.parameters).filter(([key]) => key.startsWith(ownerPrefix) || key.startsWith('base.'));
    return stableHash(JSON.stringify([family.id, family.version, recipe.style, definition.key, value, relevant]));
  };

  registry.register({
    name: 'part.previewKey',
    summary: 'Chave de cache da miniatura de um card, sem gerar geometria.',
    inputSchema: {
      description: 'Chave e valor do card.',
      fields: [
        { name: 'key', type: 'string', required: true, description: 'Chave do parâmetro de parte.' },
        { name: 'value', type: 'string', required: true, description: 'Valor do card.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const definition = findDefinition(args['key']);
      if (!definition || definition.type !== 'part' || !definition.choices.some((choice) => choice.value === args['value'])) {
        return fail('part.previewKey', [inputError('key', 'Chave ou valor de card inválido.', 'Use part.listChoices para obter os valores.')]);
      }
      return ok('part.previewKey', { cacheKey: previewCacheKey(definition, args['value'] as string) });
    },
  });

  registry.register({
    name: 'part.preview',
    summary: 'Gera (sem ativar) as peças de um card para miniatura: receita atual com key = value, LOD 1.',
    inputSchema: {
      description: 'Chave e valor do card.',
      fields: [
        { name: 'key', type: 'string', required: true, description: 'Chave do parâmetro de parte.' },
        { name: 'value', type: 'string', required: true, description: 'Valor do card.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const definition = findDefinition(args['key']);
      if (!definition || definition.type !== 'part' || !definition.choices.some((choice) => choice.value === args['value'])) {
        return fail('part.preview', [inputError('key', 'Chave ou valor de card inválido.', 'Use part.listChoices para obter os valores.')]);
      }
      const cacheKey = previewCacheKey(definition, args['value'] as string);
      // Cards with no geometry of their own (structure, engine position, drive) keep their SVG icon: skip building a whole car.
      if (definition.previewTags.length === 0) return ok<PartPreview>('part.preview', { key: definition.key, value: args['value'] as string, cacheKey, view: definition.previewView, parts: [] });
      const family = activeFamily();
      const candidate = { ...recipe, lod: 1, parameters: { ...recipe.parameters, [definition.key]: args['value'] as string } };
      const validation = family.validateRecipe(candidate);
      if (!validation.normalizedRecipe) return fail('part.preview', validation.diagnostics);
      const preview = family.generate(validation.normalizedRecipe);
      const parts = preview.parts.filter((part) => part.tags.some((tag) => definition.previewTags.includes(tag)));
      return ok<PartPreview>('part.preview', { key: definition.key, value: args['value'] as string, cacheKey, view: definition.previewView, parts });
    },
  });

  registry.register({
    name: 'recipe.randomize',
    summary: 'Sorteia parâmetros respeitando travas; opcionalmente só um grupo ou só uma camada (owner).',
    inputSchema: {
      description: 'Opções de randomização.',
      fields: [
        { name: 'seed', type: 'string', required: false, description: 'Semente explícita: mesma semente, mesmo sorteio. Se omitida, deriva a próxima da sessão (reinicia a cada sessão; a interface sempre envia uma semente nova).' },
        { name: 'group', type: 'string', required: false, description: 'Grupo de parâmetros.' },
        { name: 'owner', type: 'string', required: false, description: 'Camada: base, wheel-set, lights, glazing, powertrain, chassis, suspension, seating ou a família.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const group = args['group'];
      if (group !== undefined && !PARAMETER_GROUPS.some((meta) => meta.id === group)) {
        return fail('recipe.randomize', [inputError('group', `Grupo "${String(group)}" não existe.`, 'Use um id de family.describe → groups.')]);
      }
      const owner = args['owner'];
      if (owner !== undefined && !activeFamily().schema.some((definition) => definition.owner === owner)) {
        return fail('recipe.randomize', [inputError('owner', `Camada "${String(owner)}" não existe nesta família.`, 'Use base, um módulo de family.describe → modules ou o id da família.')]);
      }
      const seed = typeof args['seed'] === 'string' ? args['seed'] : generateNextDeterministicSeed(recipe.seed, seedCounter++);
      const outcome = activeFamily().randomize(recipe, {
        seed,
        ...(group !== undefined ? { group: group as ParameterGroupId } : {}),
        ...(typeof owner === 'string' ? { owner } : {}),
      });
      if (!outcome.ok) return fail('recipe.randomize', outcome.diagnostics);
      return commitResult('recipe.randomize', { ...recipe, seed, parameters: outcome.parameters });
    },
  });

  registry.register({
    name: 'recipe.import',
    summary: 'Importa uma receita JSON (até 1 MiB) e a ativa.',
    inputSchema: { description: 'Texto JSON.', fields: [{ name: 'json', type: 'string', required: true, description: 'Receita exportada.' }] },
    execute: (raw) => {
      const text = input(raw)['json'];
      if (typeof text !== 'string') return fail('recipe.import', [inputError('json', 'Envie o conteúdo do arquivo como texto.', 'Leia o arquivo .json e passe a string em "json".')]);
      const parsed = parseRecipeJsonText(text);
      if (!parsed.ok) return fail('recipe.import', parsed.diagnostics);
      // Older recipes of the same family are upgraded (RECIPE_MIGRATED warning) instead of rejected.
      const family = familyOf(isPlainObject(parsed.value) ? parsed.value['generatorId'] : undefined);
      const reference = family?.createDefaultRecipe(0);
      const migrated = reference
        ? migrateRecipe(parsed.value, { generatorId: reference.generatorId, generatorVersion: reference.generatorVersion, defaultParameters: reference.parameters })
        : { candidate: parsed.value, diagnostics: [] };
      const result = commitResult('recipe.import', migrated.candidate);
      return result.ok ? { ...result, diagnostics: [...migrated.diagnostics, ...result.diagnostics] } : result;
    },
  });

  registry.register({
    name: 'preset.list',
    summary: 'Lista presets oficiais de uma família.',
    inputSchema: { description: 'Família opcional.', fields: [{ name: 'familyId', type: 'string', required: false, description: 'Padrão: família ativa.' }] },
    execute: (raw) => {
      const familyId = input(raw)['familyId'] ?? recipe.generatorId;
      if (typeof familyId !== 'string' || !familyOf(familyId)) {
        return fail('preset.list', [inputError('familyId', 'Família desconhecida ou não implementada.', 'Use catalog.list para ver os IDs.')]);
      }
      return ok('preset.list', { presets: listPresetsForFamily(familyId) });
    },
  });

  registry.register({
    name: 'preset.apply',
    summary: 'Aplica um preset oficial (receita padrão + valores do preset).',
    inputSchema: { description: 'Preset.', fields: [{ name: 'presetId', type: 'string', required: true, description: 'Ex.: car.hot-hatch.' }] },
    execute: (raw) => {
      const preset = typeof input(raw)['presetId'] === 'string' ? findPreset(input(raw)['presetId'] as string) : undefined;
      const family = preset ? familyOf(preset.familyId) : undefined;
      if (!preset || !family) return fail('preset.apply', [inputError('presetId', 'Preset desconhecido.', 'Use preset.list para ver os IDs.')]);
      if (preset.calibrating) {
        return fail('preset.apply', [inputError('presetId', `O modelo "${preset.label}" está em calibração e fica bloqueado por enquanto.`, 'Escolha outro preset; os bloqueados vêm com calibrating: true em preset.list.')]);
      }
      return commitResult('preset.apply', recipeFromPreset(family, preset, recipe.lod));
    },
  });

  registry.register({
    name: 'preset.preview',
    summary: 'Gera (sem ativar) as peças de um preset em LOD1 para miniatura, com chave de cache estável.',
    inputSchema: { description: 'Preset.', fields: [{ name: 'presetId', type: 'string', required: true, description: 'Ex.: car.hot-hatch.' }] },
    execute: (raw) => {
      const preset = typeof input(raw)['presetId'] === 'string' ? findPreset(input(raw)['presetId'] as string) : undefined;
      const family = preset ? familyOf(preset.familyId) : undefined;
      if (!preset || !family) return fail('preset.preview', [inputError('presetId', 'Preset desconhecido.', 'Use preset.list para ver os IDs.')]);
      const base = family.createDefaultRecipe(1, preset.seed);
      const validation = family.validateRecipe({ ...base, style: preset.style, presetId: preset.id, parameters: { ...base.parameters, ...preset.parameters } });
      if (!validation.normalizedRecipe) return fail('preset.preview', validation.diagnostics);
      const generated = family.generate(validation.normalizedRecipe);
      return ok('preset.preview', {
        presetId: preset.id,
        style: preset.style,
        cacheKey: stableHash(JSON.stringify([family.id, family.version, preset.id, preset.style])),
        parts: generated.parts,
      });
    },
  });

  registry.register({
    name: 'asset.inspect',
    summary: 'Métricas, dimensões, bounds, eixos e diagnósticos do asset ativo.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () =>
      ok('asset.inspect', {
        metrics: asset.metrics,
        dimensions: asset.metadata.dimensions,
        bounds: asset.metadata.bounds,
        axes: asset.metadata.axes,
        pivotMode: asset.metadata.pivotMode,
        modules: asset.metadata.modules,
        triangleBudget: asset.metadata.triangleBudget,
        diagnostics,
      }),
  });

  registry.register({
    name: 'asset.getParts',
    summary: 'Resumo das peças (id, dono, tags, material, bounds, triângulos), com filtro opcional por tag.',
    inputSchema: { description: 'Filtro.', fields: [{ name: 'tag', type: 'string', required: false, description: 'Ex.: wheel.' }] },
    execute: (raw) => {
      const tag = input(raw)['tag'];
      if (tag !== undefined && typeof tag !== 'string') return fail('asset.getParts', [inputError('tag', 'A tag precisa ser texto.', 'Ex.: "wheel".')]);
      const parts = asset.parts.filter((part) => tag === undefined || part.tags.includes(tag));
      return ok('asset.getParts', {
        parts: parts.map((part) => ({
          partId: part.partId, label: part.label, ownerModule: part.ownerModule, tags: part.tags, materialSlot: part.materialSlot,
          preset: part.material.preset, origin: part.transform.position, bounds: part.bounds, triangles: part.mesh.indices.length / 3,
        })),
      });
    },
  });

  registry.register({
    name: 'asset.getPivots',
    summary: 'Pivôs nomeados de partes móveis, com filtro opcional por papel (role).',
    inputSchema: { description: 'Filtro.', fields: [{ name: 'role', type: 'string', required: false, description: 'Ex.: wheel-spin.' }] },
    execute: (raw) => {
      const role = input(raw)['role'];
      if (role !== undefined && typeof role !== 'string') return fail('asset.getPivots', [inputError('role', 'O papel precisa ser texto.', 'Ex.: "wheel-steer".')]);
      return ok('asset.getPivots', { pivots: asset.metadata.pivots.filter((pivot) => role === undefined || pivot.role === role) });
    },
  });

  registry.register({
    name: 'asset.getInspectionAreas',
    summary: 'Áreas de inspeção diegéticas do veículo ativo (âncora, normal, peças, foco e pivô de abertura), derivadas do contrato.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: (raw) => {
      if (raw !== undefined && !isPlainObject(raw)) return fail('asset.getInspectionAreas', [inputError('$', 'Este comando não recebe entrada.', 'Chame sem argumentos; use session.inspect para focar uma área.')]);
      return ok('asset.getInspectionAreas', { areas: deriveInspectionAreas(asset) });
    },
  });

  registry.register({
    name: 'asset.getSockets',
    summary: 'Sockets oferecidos pela família aos módulos, com ocupação.',
    inputSchema: { description: 'Filtro.', fields: [{ name: 'kind', type: 'string', required: false, description: 'axle, lamp, aperture, exhaust ou charge-port.' }] },
    execute: (raw) => {
      const kind = input(raw)['kind'];
      if (kind !== undefined && typeof kind !== 'string') return fail('asset.getSockets', [inputError('kind', 'O tipo precisa ser texto.', 'Ex.: "lamp".')]);
      return ok('asset.getSockets', { sockets: asset.metadata.sockets.filter((socket) => kind === undefined || socket.kind === kind) });
    },
  });

  registry.register({
    name: 'asset.export',
    summary: 'Exporta o asset ativo em GLB (com texturas assadas) ou a receita em JSON.',
    inputSchema: {
      description: 'Formato e nome.',
      fields: [
        { name: 'format', type: 'string', required: true, description: 'glb ou json.' },
        { name: 'baseName', type: 'string', required: false, description: 'Nome do arquivo sem extensão.' },
      ],
    },
    execute: (raw) => {
      const args = input(raw);
      const baseName =
        typeof args['baseName'] === 'string' && /^[\w.-]{1,64}$/.test(args['baseName']) ? args['baseName'] : `${recipe.generatorId}-${recipe.seed}`.replace(/[^\w.-]/g, '_');
      if (args['format'] === 'glb') {
        return ok<ExportPayload>('asset.export', { filename: `${baseName}.glb`, mimeType: 'model/gltf-binary', bytes: exportAssetToGlb(asset), text: null });
      }
      if (args['format'] === 'json') {
        return ok<ExportPayload>('asset.export', { filename: `${baseName}.json`, mimeType: 'application/json', bytes: null, text: serializeRecipeToJson(recipe) });
      }
      return fail('asset.export', [inputError('format', `Formato "${String(args['format'])}" não suportado.`, 'Use "glb" ou "json".')]);
    },
  });

  /** An asset to describe and the family that makes it, before it is validated; `diagnostics` when the request names none. */
  interface PhysicsCandidate {
    readonly family: FamilyDescriptor;
    readonly candidate: Record<string, unknown>;
  }

  const physicsCandidateFromRecipe = (rawRecipe: Record<string, unknown>): PhysicsCandidate | readonly Diagnostic[] => {
    const family = familyOf(rawRecipe['generatorId']);
    if (!family) return [inputError('recipe.generatorId', 'A receita não indica uma família implementada.', 'Preencha generatorId, ex.: "ground.car".')];
    return { family, candidate: rawRecipe };
  };

  // The preset builds a recipe the same way `preset.apply` does, at the session's LOD, but nothing is applied.
  const physicsCandidateFromPreset = (presetId: string): PhysicsCandidate | readonly Diagnostic[] => {
    const preset = findPreset(presetId);
    if (!preset) {
      return [{ code: 'PHYSICS_PRESET_NOT_FOUND', severity: 'error', path: 'presetId', message: `O preset "${presetId}" não existe.`, hint: 'Use preset.list para ver os IDs dos presets oficiais.' }];
    }
    const family = familyOf(preset.familyId);
    if (!family) return [physicsFamilyUnsupported(preset.familyId)];
    return { family, candidate: { ...recipeFromPreset(family, preset, recipe.lod) } };
  };

  const carPhysicsOf = (target: AssetResult): CarPhysicsContext | readonly Diagnostic[] => {
    if (target.recipe.generatorId !== CAR_FAMILY_ID) return [physicsFamilyUnsupported(target.recipe.generatorId)];
    return buildCarPhysicsContext(target) ?? [physicsLayoutUnavailable()];
  };

  /** Shared by `physics.describe` and `physics.dyno`: the asset of the session, of a recipe or of a preset, or why none can be described. */
  const resolveCarPhysics = (args: Record<string, unknown>, allowPreset: boolean): CarPhysicsContext | readonly Diagnostic[] => {
    const rawRecipe = args['recipe'];
    if (!allowPreset && args['presetId'] !== undefined) {
      return [
        inputError(
          'presetId',
          'O comando "physics.dyno" não aceita "presetId".',
          'Envie "recipe" ou use "physics.describe" com "presetId" para consultar um preset sem aplicá-lo.',
        ),
      ];
    }
    const rawPresetId = allowPreset ? args['presetId'] : undefined;
    if (rawRecipe !== undefined && !isPlainObject(rawRecipe)) {
      return [inputError('recipe', '"recipe" precisa ser uma receita completa (objeto).', 'Envie uma AssetRecipe, como a "recipe" de session.getState, ou omita para usar a receita ativa.')];
    }
    if (rawPresetId !== undefined && typeof rawPresetId !== 'string') {
      return [inputError('presetId', '"presetId" precisa ser o texto de um preset.', 'Ex.: "car.hot-hatch". Use preset.list para ver os IDs.')];
    }
    if (rawRecipe !== undefined && rawPresetId !== undefined) {
      return [{ ...inputError('recipe', 'Envie "recipe" ou "presetId", não os dois.', 'Use "recipe" para uma receita sua e "presetId" para um preset oficial.'), relatedPaths: ['presetId'] }];
    }
    if (rawRecipe === undefined && rawPresetId === undefined) return carPhysicsOf(asset);
    const resolved = typeof rawPresetId === 'string' ? physicsCandidateFromPreset(rawPresetId) : physicsCandidateFromRecipe(rawRecipe as Record<string, unknown>);
    if (!('family' in resolved)) return resolved;
    const { family, candidate } = resolved;
    if (family.id !== CAR_FAMILY_ID) return [physicsFamilyUnsupported(family.id)];
    const validation = family.validateRecipe(withCouplings(family, candidate));
    if (!validation.normalizedRecipe) return validation.diagnostics;
    const generated = family.generate(validation.normalizedRecipe, validation.diagnostics);
    return generated.diagnostics.some((diagnostic) => diagnostic.severity === 'error') ? generated.diagnostics : carPhysicsOf(generated);
  };

  registry.register({
    name: 'physics.describe',
    summary: 'Descreve a física derivada de um veículo: massa, distribuição, motor, marchas, pneus, aerodinâmica, suspensão, picos do dinamômetro, desempenho em linha reta e faixas recomendadas. Usa a receita ativa, uma receita enviada ou um preset, sem aplicar nada.',
    inputSchema: {
      description: 'Receita ou preset opcionais (não os dois); sem nenhum, usa a receita ativa.',
      fields: [
        { name: 'recipe', type: 'object', required: false, description: 'AssetRecipe completa a descrever, sem ativar.' },
        { name: 'presetId', type: 'string', required: false, description: 'Preset oficial a descrever, sem aplicar. Ex.: car.hot-hatch.' },
        { name: 'includePerformance', type: 'boolean', required: false, description: 'false pula a simulação em linha reta (0–100, 400 m, velocidade máxima). Padrão: true.' },
      ],
    },
    execute: (raw) => {
      if (raw !== undefined && !isPlainObject(raw)) {
        return fail('physics.describe', [inputError('$', 'A entrada precisa ser um objeto.', 'Omita a entrada para usar a receita ativa ou envie { ... }.')]);
      }
      const args = input(raw);
      const includePerformance = args['includePerformance'];
      if (includePerformance !== undefined && typeof includePerformance !== 'boolean') {
        return fail('physics.describe', [inputError('includePerformance', '"includePerformance" precisa ser verdadeiro ou falso.', 'Use false para pular a simulação em linha reta; omita para calculá-la.')]);
      }
      const resolved = resolveCarPhysics(args, true);
      if (!('asset' in resolved)) return fail('physics.describe', resolved);
      return ok('physics.describe', describePhysics(resolved, includePerformance ?? true));
    },
  });

  registry.register({
    name: 'physics.dyno',
    summary: 'Roda o dinamômetro de um veículo: a puxada de potência e torque (dyno-pull) ou uma arrancada em linha reta com amostras no tempo (zero-to-hundred, quarter-mile). Usa a receita ativa ou a enviada, sem aplicar nada.',
    inputSchema: {
      description: 'Modo obrigatório e receita opcional; sem receita, usa a receita ativa.',
      fields: [
        { name: 'mode', type: 'string', required: true, description: 'dyno-pull, zero-to-hundred ou quarter-mile.' },
        { name: 'recipe', type: 'object', required: false, description: 'AssetRecipe completa a rodar, sem ativar.' },
        { name: 'engineModel', type: 'string', required: false, description: '"table" (padrão) usa a curva de tabela; "thermo" roda o ciclo termodinâmico (ADR-23).' },
      ],
    },
    execute: (raw) => {
      if (raw !== undefined && !isPlainObject(raw)) {
        return fail('physics.dyno', [inputError('$', 'A entrada precisa ser um objeto.', 'Envie { "mode": "dyno-pull" | "zero-to-hundred" | "quarter-mile" }.')]);
      }
      const args = input(raw);
      const mode = args['mode'];
      if (!isPhysicsDynoMode(mode)) {
        return fail('physics.dyno', [inputError('mode', `"mode" precisa ser um destes: ${PHYSICS_DYNO_MODES.join(', ')}.`, 'Use dyno-pull para a curva, zero-to-hundred ou quarter-mile para a arrancada.')]);
      }
      const engineModel = args['engineModel'];
      if (engineModel !== undefined && engineModel !== 'table' && engineModel !== 'thermo') {
        return fail('physics.dyno', [inputError('engineModel', '"engineModel" precisa ser "table" ou "thermo".', 'Omita para a curva de tabela ou envie "thermo" para o ciclo termodinâmico (ADR-23).')]);
      }
      const resolved = resolveCarPhysics(args, false);
      if (!('asset' in resolved)) return fail('physics.dyno', resolved);
      if (engineModel === 'thermo') {
        const thermoContext = withThermoTorqueCurve(resolved);
        if (!thermoContext) {
          return fail('physics.dyno', [inputError('engineModel', 'O modelo termodinâmico não cobre este motor (elétrico ou rotativo).', 'Use "engineModel": "table" para a curva de tabela.')]);
        }
        return ok('physics.dyno', runPhysicsDyno(thermoContext, mode, 'thermo'));
      }
      return ok('physics.dyno', runPhysicsDyno(resolved, mode, 'table'));
    },
  });

  registry.register({
    name: 'session.setViewport',
    summary: 'Altera configurações de exibição (grade, wireframe, giro automático, projeção, ferramenta orbit/pan, tema, ocultar UI, overlays, fundo, painel 3D, modo de condução playMode, sala do dinamômetro dynoMode, som do motor engineSoundEnabled e engineSoundVolume de 0 a 1, estilo de direção drivingStyle "arcade" ou "simcade"). playMode e dynoMode são exclusivos: ligar um desliga o outro. Não entra no histórico nem na receita.',
    inputSchema: { description: 'Objeto parcial em "viewport".', fields: [{ name: 'viewport', type: 'object', required: true, description: 'Ex.: { showGrid: false, background: "studio-dark", cameraProjection: "orthographic", navigationTool: "pan", showChrome: false, theme: "dark", dynoMode: true, engineSoundEnabled: true, engineSoundVolume: 0.5 }.' }] },
    execute: (raw) => {
      const patch = input(raw)['viewport'];
      if (!isPlainObject(patch)) {
        return fail('session.setViewport', [inputError('viewport', 'Envie "viewport" como objeto com as configurações a mudar.', 'Ex.: { "viewport": { "showGrid": false } }.')]);
      }
      const merged = mergeViewportSettings(viewport, patch);
      if (typeof merged === 'string') return fail('session.setViewport', [inputError(`viewport`, merged, 'Use session.getState para ver as configurações válidas.')]);
      viewport = merged;
      emit();
      return ok('session.setViewport', { viewport });
    },
  });

  /** Pause and exit belong to the drive game: outside it there is nothing to pause or leave. */
  const driveNotActive = <T>(command: string): CommandResult<T> => fail(command, [{
    code: 'DRIVE_NOT_ACTIVE', severity: 'error', path: 'viewport.playMode',
    message: 'O modo Dirigir não está ativo.',
    hint: 'Entre no jogo com session.setViewport { viewport: { playMode: true } } antes de pausar ou sair.',
  }]);

  registry.register({
    name: 'drive.pause',
    summary: 'Abre (paused: true) ou fecha (paused: false) o menu de pausa do jogo Dirigir; a física fica parada enquanto ele está aberto. Só vale dentro do modo Dirigir.',
    inputSchema: { description: 'Estado da pausa.', fields: [{ name: 'paused', type: 'boolean', required: true, description: 'true abre o menu de pausa; false continua dirigindo.' }] },
    execute: (raw) => {
      const paused = input(raw)['paused'];
      if (typeof paused !== 'boolean') return fail('drive.pause', [inputError('paused', '"paused" precisa ser verdadeiro (pausar) ou falso (continuar).', 'Ex.: { "paused": true }.')]);
      if (!viewport.playMode) return driveNotActive('drive.pause');
      viewport = { ...viewport, drivePaused: paused };
      emit();
      return ok('drive.pause', { drivePaused: paused });
    },
  });

  registry.register({
    name: 'drive.exit',
    summary: 'Sai do jogo Dirigir e volta ao estúdio (o menu de pausa fecha junto). Só vale dentro do modo Dirigir.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => {
      if (!viewport.playMode) return driveNotActive('drive.exit');
      viewport = { ...viewport, playMode: false, drivePaused: false };
      emit();
      return ok('drive.exit', { viewport });
    },
  });

  registry.register({
    name: 'session.inspect',
    summary: 'Foca uma área de inspeção diegética no viewport (ou sai dela com areaId null). Não entra no histórico nem na receita.',
    inputSchema: { description: 'Área a inspecionar.', fields: [{ name: 'areaId', type: 'string', required: true, description: 'ID de asset.getInspectionAreas, ou null para sair da inspeção.' }] },
    execute: (raw) => {
      const areaId = input(raw)['areaId'];
      if (areaId === null) {
        inspectedAreaId = null;
        emit();
        return ok('session.inspect', { inspectedAreaId });
      }
      if (typeof areaId !== 'string') {
        return fail('session.inspect', [inputError('areaId', '"areaId" precisa ser o ID de uma área ou null para sair.', 'Use asset.getInspectionAreas para ver os IDs disponíveis.')]);
      }
      if (!deriveInspectionAreas(asset).some((area) => area.id === areaId)) {
        return fail('session.inspect', [{
          code: 'INSPECTION_AREA_NOT_FOUND', severity: 'error', path: 'areaId',
          message: `A área de inspeção "${areaId}" não existe neste veículo.`,
          hint: 'Use asset.getInspectionAreas para ver as áreas disponíveis; envie null para sair da inspeção.',
        }]);
      }
      inspectedAreaId = areaId;
      emit();
      return ok('session.inspect', { inspectedAreaId });
    },
  });

  const poseView = (): Record<string, unknown> => ({
    pose,
    pivots: asset.metadata.pivots
      .filter((pivot) => pivot.role !== 'wheel-spin')
      .map(({ id, label, role, kind, limits }) => ({ id, label, role, kind, limits, value: pose.pivots[id] ?? 0 })),
    lights: asset.metadata.lightChannels.map(({ id, label, blinks, defaultOn }) => ({ id, label, blinks, on: pose.lights[id] ?? defaultOn })),
    animations: asset.metadata.animations.map(({ name, label, loop }) => ({ name, label, loop })),
  });

  registry.register({
    name: 'pose.get',
    summary: 'Pose atual (aberturas, esterço, luzes, giro das rodas) com os pivôs, canais de luz e clipes disponíveis.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => ok('pose.get', poseView()),
  });

  registry.register({
    name: 'pose.set',
    summary: 'Altera parte da pose: graus/metros por pivô, luzes acesas, giro das rodas e a animação em reprodução (clip, paused, loops). Não muda a receita nem o histórico.',
    inputSchema: {
      description: 'Objeto parcial em "pose".',
      fields: [{ name: 'pose', type: 'object', required: true, description: 'Ex.: { pivots: { "door.front.left": 60 }, lights: { "low-beam": true }, wheelsSpinning: true } ou { clip: "drive", paused: false, loops: { drive: true } }.' }],
    },
    execute: (raw) => {
      const result = applyPosePatch(pose, input(raw)['pose'], asset.metadata);
      if (result.errors.length > 0) return fail('pose.set', result.errors);
      pose = result.pose;
      emit();
      return ok('pose.set', poseView());
    },
  });

  registry.register({
    name: 'pose.reset',
    summary: 'Fecha tudo, centraliza a direção, volta as luzes ao padrão e para as rodas.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => {
      pose = REST_POSE;
      emit();
      return ok('pose.reset', poseView());
    },
  });

  registry.register({
    name: 'session.resetParameters',
    summary: 'Restaura os parâmetros destravados para o carro inicial (preset de abertura), mantendo semente, estilo e LOD.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => {
      const family = activeFamily();
      // Back to the car the studio opened with, not to the bare schema defaults.
      const start = findPreset(INITIAL_PRESET_ID);
      const startPreset = start?.familyId === family.id ? start : undefined;
      const defaults = { ...family.createDefaultRecipe(recipe.lod, recipe.seed).parameters, ...startPreset?.parameters };
      const parameters = Object.fromEntries(family.schema.map((definition) => [definition.key, recipe.lockedParameters.includes(definition.key) ? recipe.parameters[definition.key] : defaults[definition.key]]));
      return commitResult('session.resetParameters', { ...recipe, presetId: startPreset?.id, parameters });
    },
  });

  registry.register({
    name: 'session.getState',
    summary: 'Receita ativa, revisão e disponibilidade de undo/redo.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => ok('session.getState', { revision, recipe, viewport, inspectedAreaId, canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 }),
  });

  const travel = (command: string, from: AssetRecipe[], to: AssetRecipe[]): CommandResult<SessionSnapshot> => {
    const target = from.pop();
    if (!target) {
      return fail(command, [{
        code: 'HISTORY_EMPTY', severity: 'error', path: 'history',
        message: command === 'session.undo' ? 'Não há alteração para desfazer.' : 'Não há alteração para refazer.',
        hint: 'Faça uma alteração antes de usar o histórico.',
      }]);
    }
    to.push(recipe);
    const errors = commit(target, false);
    return errors ? fail(command, errors) : ok(command, getSnapshot());
  };

  registry.register({
    name: 'session.undo',
    summary: 'Desfaz a última alteração de receita.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => travel('session.undo', undoStack, redoStack),
  });

  registry.register({
    name: 'session.redo',
    summary: 'Refaz a última alteração desfeita.',
    inputSchema: { description: 'Sem entrada.', fields: [] },
    execute: () => travel('session.redo', redoStack, undoStack),
  });

  const commandListeners = new Set<(result: CommandResult) => void>();
  const observedRegistry: CommandRegistry = {
    register: (definition) => registry.register(definition),
    list: () => registry.list(),
    has: (name) => registry.has(name),
    dispatch<TOutput = unknown>(name: string, payload?: unknown): CommandResult<TOutput> {
      const result = registry.dispatch<TOutput>(name, payload);
      for (const listener of commandListeners) listener(result);
      return result;
    },
  };

  return {
    registry: observedRegistry,
    generators,
    getSnapshot,
    onCommandResult(listener) {
      commandListeners.add(listener);
      return () => commandListeners.delete(listener);
    },
    subscribe(listener: SessionListener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
