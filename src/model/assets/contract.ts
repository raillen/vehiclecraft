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
  | 'fabric'
  | 'leather'
  | 'flat';

/** Index of refraction per recipe, shared by the viewport and the GLB (KHR_materials_ior). 1.5 is glTF's default. */
export function textureIor(texture: TextureRecipeId): number {
  return texture === 'glass' ? 1.52 : texture === 'lamp-lens' ? 1.56 : 1.5;
}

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
  | 'interior-plastic'
  | 'seat-fabric'
  | 'seat-leather'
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

/**
 * PBR convention (ADR-16): metallic is binary per pixel (dielectric 0, bare metal 1); only paint
 * keeps an average flake coverage, which the paint bake re-varies per pixel. Paint follows the
 * layered model (UE Clear Coat / Principled Coat): a near-mirror varnish over the base. Roughness
 * bands and finish ranges come from the dossier's PBR section; tests/pbr-convention.test.ts guards them.
 */
export const MATERIAL_PRESETS: readonly MaterialPresetDescriptor[] = [
  { id: 'paint-solid', label: 'Pintura sólida', texture: 'paint', defaultColor: '#c8302a', roughness: 0.06, metalness: 0, clearcoat: 1 },
  { id: 'paint-metallic', label: 'Pintura metálica', texture: 'paint', defaultColor: '#5d6b78', roughness: 0.12, metalness: 0.62, clearcoat: 1 },
  { id: 'plastic-trim', label: 'Plástico texturizado', texture: 'plastic-grain', defaultColor: '#1d1f22', roughness: 0.72, metalness: 0, clearcoat: 0 },
  { id: 'rubber-tire', label: 'Borracha de pneu', texture: 'rubber-tread', defaultColor: '#2e2e30', roughness: 0.9, metalness: 0, clearcoat: 0 },
  { id: 'chrome', label: 'Cromado', texture: 'turned-metal', defaultColor: '#d9dee4', roughness: 0.04, metalness: 1, clearcoat: 0 },
  { id: 'aluminum-machined', label: 'Alumínio usinado', texture: 'turned-metal', defaultColor: '#b9c0c7', roughness: 0.3, metalness: 1, clearcoat: 0 },
  { id: 'steel-painted', label: 'Aço pintado', texture: 'paint', defaultColor: '#2b2d30', roughness: 0.5, metalness: 0, clearcoat: 0 },
  // Blackened (oxide/soot) coating: its albedo sits below any real metal's F0, so it is a dielectric.
  { id: 'metal-dark', label: 'Metal escurecido', texture: 'turned-metal', defaultColor: '#3a3c40', roughness: 0.45, metalness: 0, clearcoat: 0 },
  { id: 'glass-tinted', label: 'Vidro', texture: 'glass', defaultColor: '#22303a', roughness: 0.05, metalness: 0, clearcoat: 0 },
  { id: 'lamp-lens', label: 'Lente de lanterna', texture: 'lamp-lens', defaultColor: '#e9eef2', roughness: 0.05, metalness: 0, clearcoat: 0 },
  { id: 'lamp-emitter', label: 'Emissor de luz', texture: 'flat', defaultColor: '#fff6e0', roughness: 0.4, metalness: 0, clearcoat: 0 },
  { id: 'interior-dark', label: 'Interior escuro', texture: 'flat', defaultColor: '#0d0f12', roughness: 0.9, metalness: 0, clearcoat: 0 },
  { id: 'grille-mesh', label: 'Tela de grade', texture: 'honeycomb-grille', defaultColor: '#16181b', roughness: 0.6, metalness: 0, clearcoat: 0 },
  { id: 'interior-plastic', label: 'Plástico interno', texture: 'plastic-grain', defaultColor: '#2a2c30', roughness: 0.8, metalness: 0, clearcoat: 0 },
  { id: 'seat-fabric', label: 'Tecido de banco', texture: 'fabric', defaultColor: '#3a3d44', roughness: 0.9, metalness: 0, clearcoat: 0 },
  { id: 'seat-leather', label: 'Couro de banco', texture: 'leather', defaultColor: '#4a2e22', roughness: 0.64, metalness: 0, clearcoat: 0 },
] as const;

/**
 * Paint finishes (base.paintFinish). Values follow common OEM paint and vinyl-wrap families
 * (docs/research/vehicle-references.md): gloss, metallic, pearl, satin, matte, chrome, color shift.
 * `roughness` is the base under the varnish, `clearcoatRoughness` the varnish itself (ADR-16).
 */
export type PaintFinishId = 'gloss' | 'metallic' | 'pearl' | 'satin' | 'matte' | 'chrome' | 'chameleon';

export interface PaintFinishDescriptor {
  readonly id: PaintFinishId;
  readonly roughness: number;
  readonly metalness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  /** Thin-film interference strength (KHR_materials_iridescence). */
  readonly iridescence: number;
  /** Strength of the micro-flake sparkle in the baked maps. */
  readonly flake: number;
}

export const PAINT_FINISHES: readonly PaintFinishDescriptor[] = [
  { id: 'gloss', roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0, flake: 0 },
  { id: 'metallic', roughness: 0.12, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0, flake: 1 },
  { id: 'pearl', roughness: 0.08, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.35, flake: 0.5 },
  { id: 'satin', roughness: 0.32, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.22, iridescence: 0, flake: 0 },
  { id: 'matte', roughness: 0.74, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.35, iridescence: 0, flake: 0 },
  { id: 'chrome', roughness: 0.04, metalness: 1, clearcoat: 0, clearcoatRoughness: 0.05, iridescence: 0, flake: 0 },
  { id: 'chameleon', roughness: 0.08, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 1, flake: 0.6 },
] as const;

export function getPaintFinish(id: string): PaintFinishDescriptor {
  return PAINT_FINISHES.find((entry) => entry.id === id) ?? (PAINT_FINISHES[0] as PaintFinishDescriptor);
}

/** Vinyl wrap / livery patterns baked into paint textures (base.wrapPattern). */
export type WrapPatternId = 'none' | 'racing-stripes' | 'side-stripe' | 'two-tone' | 'fade' | 'carbon' | 'camo';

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
  /** Paint layer data; `null` for non-paint materials. */
  readonly paint: PaintLayerSpec | null;
}

export interface PaintLayerSpec {
  readonly finish: PaintFinishId;
  readonly wrap: WrapPatternId;
  /** Second color used by stripes, two-tone, fade and camo. */
  readonly secondaryColor: string;
  readonly clearcoatRoughness: number;
  readonly iridescence: number;
  readonly flake: number;
  /** `lower` body, `upper` greenhouse or `detail` part: wrap graphics differ per zone. */
  readonly zone: 'lower' | 'upper' | 'detail';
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
  | 'hood-hinge'
  | 'headlamp-hinge'
  | 'trunk-hinge'
  | 'hatch-hinge'
  | 'tailgate-hinge'
  | 'sunroof-slide'
  | 'propeller-spin'
  | 'rotor-spin'
  | 'rudder'
  | 'aileron'
  | 'landing-gear'
  | 'handlebar-steer';

/**
 * A named pivot for a movable part (ADR-05, ADR-09). Every part listed in `partIds` has its node origin
 * exactly at `origin`, so a consumer rotates or translates the node around/along `axis` in place. Exception:
 * light-channel emitters keep their origin at their own center (scale 0 switches them off) and ride the pivot as
 * child nodes offset from it (ADR-12).
 * Positive values open/turn the part (doors swing out, lids lift, sunroofs slide back).
 * Nested pivots (steer → spin) declare `parentPivotId`; the GLB writes them as a node chain.
 */
export interface NamedPivot {
  readonly id: string;
  readonly label: string;
  readonly parentPivotId: string | null;
  readonly kind: PivotKind;
  readonly role: PivotRole;
  readonly ownerModule: ProvenanceId;
  readonly origin: VectorTuple;
  readonly axis: VectorTuple;
  /** Inclusive motion range: degrees for rotation, meters for translation. */
  readonly limits: readonly [number, number];
  readonly partIds: readonly string[];
}

export type SocketKind = 'axle' | 'lamp' | 'aperture' | 'exhaust' | 'charge-port' | 'fuel-port' | 'seat';

export type LightChannelId =
  | 'low-beam'
  | 'high-beam'
  | 'drl'
  | 'indicator-left'
  | 'indicator-right'
  | 'tail'
  | 'brake'
  | 'reverse'
  | 'fog';

/**
 * An independently switchable light function. Its emitter parts have their node origin at their own
 * center, so scaling the node to 0 switches the light off in any glTF consumer (no extension needed).
 */
export interface LightChannel {
  readonly id: LightChannelId;
  readonly label: string;
  readonly ownerModule: ProvenanceId;
  readonly partIds: readonly string[];
  readonly color: string;
  readonly defaultOn: boolean;
  readonly blinks: boolean;
}

export type AnimationTarget =
  | { readonly kind: 'pivot'; readonly id: string }
  | { readonly kind: 'light'; readonly id: LightChannelId }
  /** The whole vehicle (ADR-17): `translation` holds x, y, z meters per key; `yaw` degrees about +Y. */
  | { readonly kind: 'root'; readonly path: 'translation' | 'yaw' };

/** Keyframes: pivot values in degrees/meters, root values per its path, light values 0 (off) or 1 (on). */
export interface AnimationTrack {
  readonly target: AnimationTarget;
  readonly times: readonly number[];
  readonly values: readonly number[];
  readonly interpolation: 'LINEAR' | 'STEP';
}

export interface AnimationClip {
  readonly name: string;
  readonly label: string;
  readonly loop: boolean;
  /** A scene made to be watched (listed in the viewport menu), not the control of one element. */
  readonly featured?: boolean;
  readonly tracks: readonly AnimationTrack[];
}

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

/** Provenance of a physics number (docs/PHYSICS_PLAN.md §1.2). Same three labels as `model/physics`, repeated because the contract imports no physics. */
export type PhysicsProvenanceLabel = 'dossie' | 'design-range' | 'derived';

export interface VehiclePhysicsTorquePoint {
  readonly revolutionsPerMinute: number;
  readonly torqueNewtonMeters: number;
}

export interface VehiclePhysicsSuspensionAxle {
  readonly rideFrequencyHertz: number;
  readonly dampingRatio: number;
  readonly springRateNewtonsPerMeter: number;
  readonly dampingNewtonSecondsPerMeter: number;
  readonly totalTravelMillimeters: number;
  readonly jounceTravelMillimeters: number;
  readonly reboundTravelMillimeters: number;
  /** How far the wheel can rise on screen before the tire meets the arch: the jounce, capped by the arch gap (Fase 2, opção b). */
  readonly visualJounceMillimeters: number;
}

/**
 * Numbers a physics consumer (a simulator, a game) needs to drive the vehicle, in SI units. Pure data: the contract knows neither the physics
 * derivations nor any family. Describes the vehicle at scale 1 and without driver, whatever `base.scaleMultiplier` says
 * (shortcut: escala 1, trocar quando algum consumidor precisar da física do carro escalado).
 * Frame: the asset's own, so `centerOfMassMeters` follows `pivotMode` and `forwardAxis` like the sockets do, but not the scale.
 */
export interface VehiclePhysicsSummary {
  readonly version: 1;
  readonly massKilograms: number;
  readonly centerOfMassMeters: VectorTuple;
  readonly frontWeightFraction: number;
  readonly wheelbaseMeters: number;
  readonly frontTrackMeters: number;
  readonly rearTrackMeters: number;
  /** Rotation about the vertical axis through the center of mass, kg·m². */
  readonly yawInertiaKilogramSquareMeters: number;
  readonly drivenAxles: 'front' | 'rear' | 'all';
  readonly tire: {
    readonly frictionCoefficient: number;
    readonly rollingResistanceCoefficient: number;
    readonly frontRadiusMeters: number;
    readonly rearRadiusMeters: number;
  };
  readonly engine: {
    readonly type: 'combustion' | 'hybrid' | 'electric';
    readonly torqueCurve: readonly VehiclePhysicsTorquePoint[];
    /** Electric only: past the last curve point the motor holds this power. Null otherwise. */
    readonly constantPowerKilowatts: number | null;
    readonly idleRevolutionsPerMinute: number;
    readonly redlineRevolutionsPerMinute: number;
    readonly peakPowerKilowatts: number;
    readonly peakTorqueNewtonMeters: number;
  };
  readonly gearing: {
    readonly gearRatios: readonly number[];
    readonly finalDriveRatio: number;
    readonly efficiency: number;
  };
  /** Absent when the drag estimator refuses the vehicle (single-seater, open cockpit, pioneer replica): the drivetrain then uses a fixed drag area. */
  readonly aero?: {
    readonly dragCoefficient: number;
    readonly uncertainty: number;
    readonly frontalAreaSquareMeters: number;
    readonly dragAreaSquareMeters: number;
  };
  readonly suspension: {
    readonly front: VehiclePhysicsSuspensionAxle;
    readonly rear: VehiclePhysicsSuspensionAxle;
  };
  /** Label of each number, by dotted path (`tire.frictionCoefficient`). */
  readonly provenance: Readonly<Record<string, PhysicsProvenanceLabel>>;
}

export interface AssetMetadata {
  readonly dimensions: VectorTuple;
  readonly bounds: BoundingBox3D;
  readonly pivotMode: string;
  readonly axes: AxisConvention;
  readonly pivots: readonly NamedPivot[];
  readonly lightChannels: readonly LightChannel[];
  readonly animations: readonly AnimationClip[];
  readonly sockets: readonly SocketRecord[];
  readonly groundContacts: readonly VectorTuple[];
  readonly collisionBounds: readonly BoundingBox3D[];
  readonly materialSlots: readonly string[];
  readonly modules: readonly ModuleVersionRecord[];
  readonly lod: AssetLod;
  readonly triangleBudget: number;
  readonly styleTags: readonly string[];
  /** Present only for families that derive physics; the others leave it out. Written to the GLB as `extras.vehiclecraft.physics`. */
  readonly physics?: VehiclePhysicsSummary;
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
