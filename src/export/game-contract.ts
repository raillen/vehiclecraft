// Contrato entre o estúdio web e o jogo C++ nativo (`game/`): só dados serializáveis, sem DOM nem Three.js.
// O jogo valida nome, versão e faixas na borda; aqui só montamos o objeto puro a partir do ativo e do circuito.
import type {
  AssetResult,
  AxisConvention,
  BoundingBox3D,
  LightChannel,
  ModuleVersionRecord,
  NamedPivot,
  ParameterRecord,
  VectorTuple,
  VehiclePhysicsSummary,
} from '../model/assets/contract';
import {
  CIRCUIT_CENTERLINE,
  CIRCUIT_GUARDRAIL_LINE,
  CIRCUIT_GUARDRAIL_OFFSET_METERS,
  CIRCUIT_HALF_WIDTH_METERS,
  CIRCUIT_INNER_EDGE,
  CIRCUIT_INNER_KERB_EDGE,
  CIRCUIT_KERB_WIDTH_METERS,
  CIRCUIT_LENGTH_METERS,
  CIRCUIT_OUTER_EDGE,
  CIRCUIT_OUTER_KERB_EDGE,
  CIRCUIT_OUTWARD_NORMALS,
  CIRCUIT_PIRULITO_POSITION,
  CIRCUIT_SAMPLE_COUNT,
  CIRCUIT_START,
  CIRCUIT_TANGENTS,
  CIRCUIT_WALLS,
  CIRCUIT_WIDTH_METERS,
} from '../model/play/circuit';
import { TRACK_BUMPS, TRACK_TERRAIN } from '../model/play/track-layout';
import type { TerrainGrid } from '../model/play/terrain';

/** Carros exportados para o jogo: trações e carrocerias diferentes (integral/sedã, dianteira/hatch, traseira/cupê). */
export const GAME_CAR_PRESET_IDS: readonly string[] = ['car.evo-sedan', 'car.popular-classico', 'car.opala'];

export const VEHICLE_CONTRACT_NAME = 'vehiclecraft.vehicle';
export const CIRCUIT_CONTRACT_NAME = 'vehiclecraft.circuit';
export const GAME_CONTRACT_VERSION = 1;

export interface VehicleGameContract {
  readonly contract: typeof VEHICLE_CONTRACT_NAME;
  readonly version: typeof GAME_CONTRACT_VERSION;
  readonly id: string;
  readonly displayName: string;
  readonly glbFileName: string;
  readonly recipe: AssetResult['recipe'];
  readonly physics: VehiclePhysicsSummary | null;
  readonly bounds: BoundingBox3D;
  readonly dimensions: VectorTuple;
  readonly pivotMode: string;
  readonly axes: AxisConvention;
  readonly pivots: readonly NamedPivot[];
  readonly lightChannels: readonly LightChannel[];
  readonly groundContacts: readonly VectorTuple[];
  readonly modules: readonly ModuleVersionRecord[];
  /** Parâmetros da receita, para conferência no jogo (superfície de leitura, não entrada de física). */
  readonly parameters: ParameterRecord;
}

/** Contrato de um carro do estúdio para o jogo. Pura: não escreve arquivo nem toca o disco. */
export function buildVehicleGameContract(asset: AssetResult, displayName: string): VehicleGameContract {
  const id = asset.recipe.presetId ?? asset.recipe.generatorId;
  return {
    contract: VEHICLE_CONTRACT_NAME,
    version: GAME_CONTRACT_VERSION,
    id,
    displayName,
    glbFileName: `${id}.glb`,
    recipe: asset.recipe,
    physics: asset.metadata.physics ?? null,
    bounds: asset.metadata.bounds,
    dimensions: asset.metadata.dimensions,
    pivotMode: asset.metadata.pivotMode,
    axes: asset.metadata.axes,
    pivots: asset.metadata.pivots,
    lightChannels: asset.metadata.lightChannels,
    groundContacts: asset.metadata.groundContacts,
    modules: asset.metadata.modules,
    parameters: asset.recipe.parameters,
  };
}

/**
 * Fatores de superfície por distância ao eixo do circuito (mesmos valores de `track.ts`: asfalto neutro,
 * calçada/concreto com rolamento 1,3 e grama com μ 0,42 e rolamento 6 — fora dos muros o carro quase nunca chega lá).
 */
export const CIRCUIT_SURFACE_FACTORS = {
  asphalt: { frictionFactor: 1, rollingResistanceFactor: 1 },
  sidewalk: { frictionFactor: 1, rollingResistanceFactor: 1.3 },
  grass: { frictionFactor: 0.42, rollingResistanceFactor: 6 },
} as const;

export type CircuitSurfaceKind = keyof typeof CIRCUIT_SURFACE_FACTORS;

export interface CircuitSurfaceBand {
  readonly kind: CircuitSurfaceKind;
  readonly frictionFactor: number;
  readonly rollingResistanceFactor: number;
}

export interface CircuitGameContract {
  readonly contract: typeof CIRCUIT_CONTRACT_NAME;
  readonly version: typeof GAME_CONTRACT_VERSION;
  readonly name: string;
  readonly widthMeters: number;
  readonly halfWidthMeters: number;
  readonly kerbWidthMeters: number;
  readonly guardrailOffsetMeters: number;
  readonly sampleCount: number;
  readonly lengthMeters: number;
  readonly centerline: readonly (readonly [number, number])[];
  readonly tangents: readonly (readonly [number, number])[];
  readonly outwardNormals: readonly (readonly [number, number])[];
  readonly innerEdge: readonly (readonly [number, number])[];
  readonly outerEdge: readonly (readonly [number, number])[];
  readonly innerKerbEdge: readonly (readonly [number, number])[];
  readonly outerKerbEdge: readonly (readonly [number, number])[];
  readonly guardrailLine: readonly (readonly [number, number])[];
  readonly walls: readonly (readonly (readonly [number, number])[])[];
  readonly start: { readonly x: number; readonly z: number; readonly heading: number };
  readonly pirulitoPosition: readonly [number, number];
  readonly terrain: TerrainGrid;
  readonly bumps: readonly { readonly x: number; readonly z: number; readonly heading: number; readonly span: number }[];
  /** Faixas de superfície a partir do eixo: asfalto até `asphaltHalfWidthMeters`, faixa da zebra até `kerbOuterMeters`, depois grama. */
  readonly surfaceBands: {
    readonly asphaltHalfWidthMeters: number;
    readonly kerbOuterMeters: number;
    readonly surfaces: Readonly<Record<CircuitSurfaceKind, CircuitSurfaceBand>>;
  };
}

const asPointArrays = (points: readonly (readonly [number, number])[]): readonly [number, number][] =>
  points.map((point) => [point[0], point[1]] as [number, number]);

/** Contrato do Circuito do Pirulito para o jogo: geometria de `circuit.ts`, terreno e lombadas que a direção usa. */
export function buildCircuitGameContract(): CircuitGameContract {
  const surfaces: Readonly<Record<CircuitSurfaceKind, CircuitSurfaceBand>> = {
    asphalt: { kind: 'asphalt', ...CIRCUIT_SURFACE_FACTORS.asphalt },
    sidewalk: { kind: 'sidewalk', ...CIRCUIT_SURFACE_FACTORS.sidewalk },
    grass: { kind: 'grass', ...CIRCUIT_SURFACE_FACTORS.grass },
  };
  return {
    contract: CIRCUIT_CONTRACT_NAME,
    version: GAME_CONTRACT_VERSION,
    name: 'Circuito do Pirulito',
    widthMeters: CIRCUIT_WIDTH_METERS,
    halfWidthMeters: CIRCUIT_HALF_WIDTH_METERS,
    kerbWidthMeters: CIRCUIT_KERB_WIDTH_METERS,
    guardrailOffsetMeters: CIRCUIT_GUARDRAIL_OFFSET_METERS,
    sampleCount: CIRCUIT_SAMPLE_COUNT,
    lengthMeters: CIRCUIT_LENGTH_METERS,
    centerline: asPointArrays(CIRCUIT_CENTERLINE),
    tangents: asPointArrays(CIRCUIT_TANGENTS),
    outwardNormals: asPointArrays(CIRCUIT_OUTWARD_NORMALS),
    innerEdge: asPointArrays(CIRCUIT_INNER_EDGE),
    outerEdge: asPointArrays(CIRCUIT_OUTER_EDGE),
    innerKerbEdge: asPointArrays(CIRCUIT_INNER_KERB_EDGE),
    outerKerbEdge: asPointArrays(CIRCUIT_OUTER_KERB_EDGE),
    guardrailLine: asPointArrays(CIRCUIT_GUARDRAIL_LINE),
    walls: CIRCUIT_WALLS.map((ring) => asPointArrays(ring)),
    start: { ...CIRCUIT_START },
    pirulitoPosition: [CIRCUIT_PIRULITO_POSITION[0], CIRCUIT_PIRULITO_POSITION[1]],
    terrain: {
      originX: TRACK_TERRAIN.originX,
      originZ: TRACK_TERRAIN.originZ,
      stepX: TRACK_TERRAIN.stepX,
      stepZ: TRACK_TERRAIN.stepZ,
      columns: TRACK_TERRAIN.columns,
      rows: TRACK_TERRAIN.rows,
      heights: [...TRACK_TERRAIN.heights],
    },
    bumps: TRACK_BUMPS.map((bump) => ({ x: bump.x, z: bump.z, heading: bump.heading, span: bump.span })),
    surfaceBands: {
      asphaltHalfWidthMeters: CIRCUIT_HALF_WIDTH_METERS,
      kerbOuterMeters: CIRCUIT_HALF_WIDTH_METERS + CIRCUIT_KERB_WIDTH_METERS,
      surfaces,
    },
  };
}
