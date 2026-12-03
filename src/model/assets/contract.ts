// Core data contracts of VehicleCraft. Adapted from PropCraft (src/model/assets/contract.ts).
// Every coordinate is in meters, right-handed, +Y up, +Z vehicle forward, +X vehicle left
// (glTF convention: the asset front faces +Z). See docs/decisoes/adr-05-coordenadas-pivos.md.

export type VectorTuple = readonly [number, number, number];

export type AssetLod = 0 | 1 | 2;

export type ArtisticStyleId =
  | 'realistic-pbr'
  | 'stylized-hq'
  | 'retro-ps1'
  | 'cartoon-cozy'
  | 'retro-futurist';

export interface ArtisticStyleDescriptor {
  readonly id: ArtisticStyleId;
  readonly label: string;
  readonly description: string;
  readonly isImplemented: boolean;
  /** Multiplies every curve segment count (min 1 segment after scaling). */
  readonly segmentMultiplier: number;
  /** Added to every material roughness before clamping to [0, 1]. */
  readonly roughnessBias: number;
  readonly saturationMultiplier: number;
  /** Edge length in pixels of every baked texture. */
  readonly textureResolution: number;
  /** Quantize baked textures to RGB555 with ordered dithering. */
  readonly quantizeRgb555: boolean;
}

export const ARTISTIC_STYLES: readonly ArtisticStyleDescriptor[] = [
  {
    id: 'realistic-pbr',
    label: 'PBR realista',
    description: 'Proporções reais, segmentação plena e texturas PBR de 256 px.',
    isImplemented: true,
    segmentMultiplier: 1,
    roughnessBias: 0,
    saturationMultiplier: 1,
    textureResolution: 256,
    quantizeRgb555: false,
  },
  {
    id: 'stylized-hq',
    label: 'Estilizado HQ',
    description: 'Cores mais saturadas, superfícies mais foscas e texturas de 128 px.',
    isImplemented: true,
    segmentMultiplier: 0.85,
    roughnessBias: 0.08,
    saturationMultiplier: 1.2,
    textureResolution: 128,
    quantizeRgb555: false,
  },
  {
    id: 'retro-ps1',
    label: 'Retrô PS1',
    description:
      'Silhueta facetada, texturas de 64 px em RGB555 com dithering e filtro nearest. Snapping de vértices e UV afim no viewport ainda não implementados.',
    isImplemented: true,
    segmentMultiplier: 0.34,
    roughnessBias: 0.2,
    saturationMultiplier: 0.9,
    textureResolution: 64,
    quantizeRgb555: true,
  },
  {
    id: 'cartoon-cozy',
    label: 'Cartoon Cozy (planejado)',
    description: 'Planejado: cantos muito arredondados e proporções exageradas.',
    isImplemented: false,
    segmentMultiplier: 1.15,
    roughnessBias: 0.14,
    saturationMultiplier: 1.24,
    textureResolution: 128,
    quantizeRgb555: false,
  },
  {
    id: 'retro-futurist',
    label: 'Retrofuturista (planejado)',
    description: 'Planejado: Space-Age/Atompunk como no PropCraft; é estilo, não família.',
    isImplemented: false,
    segmentMultiplier: 1.25,
    roughnessBias: -0.1,
    saturationMultiplier: 1.18,
    textureResolution: 256,
    quantizeRgb555: false,
  },
] as const;

export function getStyleDescriptor(styleId: ArtisticStyleId): ArtisticStyleDescriptor {
  const found = ARTISTIC_STYLES.find((entry) => entry.id === styleId);
  if (!found) {
    throw new Error(`Unknown artistic style: ${styleId}`);
  }
  return found;
}

/** Procedural texture algorithms ported to TypeScript in src/core/materials (ADR-02). */
export type TextureRecipeId =
  | 'paint'
  | 'rubber-tread'
  | 'turned-metal'
  | 'plastic-grain'
  | 'glass'
  | 'lamp-lens'
  | 'honeycomb-grille'
  | 'flat';

export type MaterialPresetId =
  | 'paint-solid'
  | 'paint-metallic'
  | 'plastic-trim'
  | 'rubber-tire'
  | 'chrome'
  | 'aluminum-machined'
  | 'steel-painted'
  | 'metal-dark'
  | 'glass-tinted'
  | 'lamp-lens'
  | 'lamp-emitter'
  | 'interior-dark'
  | 'grille-mesh';

export interface MaterialPresetDescriptor {
  readonly id: MaterialPresetId;
  readonly label: string;
  readonly texture: TextureRecipeId;
  readonly defaultColor: string;
  readonly roughness: number;
  readonly metalness: number;
  /** Physical clearcoat layer in the viewport (paint only). */
  readonly clearcoat: number;
}

export const MATERIAL_PRESETS: readonly MaterialPresetDescriptor[] = [
  { id: 'paint-solid', label: 'Pintura sólida', texture: 'paint', defaultColor: '#c8302a', roughness: 0.32, metalness: 0, clearcoat: 1 },
  { id: 'paint-metallic', label: 'Pintura metálica', texture: 'paint', defaultColor: '#5d6b78', roughness: 0.28, metalness: 0.55, clearcoat: 1 },
  { id: 'plastic-trim', label: 'Plástico texturizado', texture: 'plastic-grain', defaultColor: '#1d1f22', roughness: 0.72, metalness: 0, clearcoat: 0 },
  { id: 'rubber-tire', label: 'Borracha de pneu', texture: 'rubber-tread', defaultColor: '#1b1b1c', roughness: 0.9, metalness: 0, clearcoat: 0 },
  { id: 'chrome', label: 'Cromado', texture: 'turned-metal', defaultColor: '#d9dee4', roughness: 0.1, metalness: 1, clearcoat: 0 },
  { id: 'aluminum-machined', label: 'Alumínio usinado', texture: 'turned-metal', defaultColor: '#b9c0c7', roughness: 0.3, metalness: 0.9, clearcoat: 0 },
  { id: 'steel-painted', label: 'Aço pintado', texture: 'paint', defaultColor: '#2b2d30', roughness: 0.5, metalness: 0.3, clearcoat: 0 },
  { id: 'metal-dark', label: 'Metal escurecido', texture: 'turned-metal', defaultColor: '#3a3c40', roughness: 0.45, metalness: 0.85, clearcoat: 0 },
  { id: 'glass-tinted', label: 'Vidro', texture: 'glass', defaultColor: '#22303a', roughness: 0.05, metalness: 0, clearcoat: 0 },
  { id: 'lamp-lens', label: 'Lente de lanterna', texture: 'lamp-lens', defaultColor: '#e9eef2', roughness: 0.08, metalness: 0, clearcoat: 0 },
  { id: 'lamp-emitter', label: 'Emissor de luz', texture: 'flat', defaultColor: '#fff6e0', roughness: 0.4, metalness: 0, clearcoat: 0 },
  { id: 'interior-dark', label: 'Interior escuro', texture: 'flat', defaultColor: '#0d0f12', roughness: 0.95, metalness: 0, clearcoat: 0 },
  { id: 'grille-mesh', label: 'Tela de grade', texture: 'honeycomb-grille', defaultColor: '#16181b', roughness: 0.6, metalness: 0.2, clearcoat: 0 },
] as const;

export function getMaterialPresetDescriptor(materialId: MaterialPresetId): MaterialPresetDescriptor {
  const found = MATERIAL_PRESETS.find((entry) => entry.id === materialId);
  if (!found) {
    throw new Error(`Unknown material preset: ${materialId}`);
  }
  return found;
}

export interface PartMaterialSpec {
  readonly preset: MaterialPresetId;
  readonly baseColor: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly clearcoat: number;
  readonly texture: TextureRecipeId;
  /** Texture variant (e.g. tread pattern) understood by the texture recipe. */
  readonly textureVariant: string;
  /** World meters covered by one texture tile along U. */
  readonly textureScaleMeters: number;
  readonly wear: number;
  readonly dirt: number;
  readonly rust: number;
  /** 32-bit seed derived from the owner module sub-seed; drives texture noise only. */
  readonly textureSeed: number;
  readonly opacity: number;
  readonly emissiveColor: string;
  readonly emissiveIntensity: number;
}

export interface MeshData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
}

export interface BoundingBox3D {
  readonly min: VectorTuple;
  readonly max: VectorTuple;
}

export interface LocalTransform {
  readonly position: VectorTuple;
  readonly rotation: VectorTuple;
  readonly scale: VectorTuple;
}

/** Owner of a part, pivot or socket: `base`, a capability module id or a family id. */
export type ProvenanceId = string;

export interface AssetPart {
  readonly partId: string;
  readonly parentId: string | null;
  readonly label: string;
  readonly ownerModule: ProvenanceId;
  /** Semantic tags used by thumbnails, inspection and LOD filters (e.g. `wheel`, `headlamp`). */
  readonly tags: readonly string[];
  readonly materialSlot: string;
  readonly material: PartMaterialSpec;
  /** Node transform; the mesh is expressed in this local frame. */
  readonly transform: LocalTransform;
  readonly bounds: BoundingBox3D;
  readonly mesh: MeshData;
}

export type PivotKind = 'rotation' | 'translation';

export type PivotRole =
  | 'wheel-spin'
  | 'wheel-steer'
  | 'door-hinge'
  | 'hatch-hinge'
  | 'propeller-spin'
  | 'rotor-spin'
  | 'rudder'
  | 'aileron'
  | 'landing-gear'
  | 'handlebar-steer';

/**
 * A named pivot for a movable part. No animation is generated; the contract guarantees that
 * every part listed in `partIds` has its node origin exactly at `origin`, so a consumer can
 * rotate or translate the node around/along `axis` without re-centering.
 */
export interface NamedPivot {
  readonly id: string;
  readonly kind: PivotKind;
  readonly role: PivotRole;
  readonly ownerModule: ProvenanceId;
  readonly origin: VectorTuple;
  readonly axis: VectorTuple;
  /** Inclusive motion range: degrees for rotation, meters for translation. */
  readonly limits: readonly [number, number];
  readonly partIds: readonly string[];
}

export type SocketKind = 'axle' | 'lamp' | 'aperture' | 'exhaust' | 'charge-port';

/** Inspectable record of a socket a family offered to a module (see FOUNDATION §Sockets). */
export interface SocketRecord {
  readonly id: string;
  readonly kind: SocketKind;
  readonly provider: ProvenanceId;
  readonly consumer: ProvenanceId;
  readonly position: VectorTuple;
  readonly normal: VectorTuple;
  /** Whether the consumer module placed geometry on it for the current recipe. */
  readonly occupied: boolean;
}

export interface ModuleVersionRecord {
  readonly id: string;
  readonly version: number;
}

export interface AxisConvention {
  readonly up: '+y';
  readonly forward: '+z' | '-z' | '+x' | '-x';
  readonly handedness: 'right';
  readonly unit: 'meter';
}

export interface AssetMetadata {
  readonly dimensions: VectorTuple;
  readonly bounds: BoundingBox3D;
  readonly pivotMode: string;
  readonly axes: AxisConvention;
  readonly pivots: readonly NamedPivot[];
  readonly sockets: readonly SocketRecord[];
  readonly groundContacts: readonly VectorTuple[];
  readonly collisionBounds: readonly BoundingBox3D[];
  readonly materialSlots: readonly string[];
  readonly modules: readonly ModuleVersionRecord[];
  readonly lod: AssetLod;
  readonly triangleBudget: number;
  readonly styleTags: readonly string[];
}

export interface AssetMetrics {
  readonly triangleCount: number;
  readonly vertexCount: number;
  readonly partCount: number;
  readonly materialCount: number;
  readonly estimatedDrawCalls: number;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly path: string;
  readonly message: string;
  readonly hint?: string;
  readonly relatedPaths?: readonly string[];
}

export type ParameterValue = number | string | boolean;

export type ParameterRecord = Readonly<Record<string, ParameterValue>>;

export interface AssetRecipe {
  readonly schemaVersion: number;
  readonly generatorId: string;
  readonly generatorVersion: number;
  readonly seed: string;
  readonly style: ArtisticStyleId;
  readonly lod: AssetLod;
  readonly presetId?: string;
  readonly lockedParameters: readonly string[];
  /** Flat record of namespaced keys: `base.*`, `<module namespace>.*`, `<family namespace>.*`. */
  readonly parameters: ParameterRecord;
}

export interface AssetResult {
  readonly recipe: AssetRecipe;
  readonly parts: readonly AssetPart[];
  readonly metadata: AssetMetadata;
  readonly diagnostics: readonly Diagnostic[];
  readonly metrics: AssetMetrics;
}

export const GEOMETRY_EPSILON = 1e-5;
export const MAX_RANDOMIZE_ATTEMPTS = 16;
