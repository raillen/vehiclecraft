// Shared build context and output contract for capability modules and families.
// A module receives only: its own parameters (read by namespaced key), the universal base, typed sockets
// and this context. It never sees the family id (docs/vehicles/FOUNDATION.md §Módulos).
import { deriveSubSeedInt } from '../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  getPaintFinish,
  getStyleDescriptor,
  type PaintFinishId,
  type WrapPatternId,
  type ArtisticStyleDescriptor,
  type AssetLod,
  type AssetRecipe,
  type LightChannel,
  type MaterialPresetId,
  type NamedPivot,
  type ParameterRecord,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import { resolvePalette, type VehiclePalette } from '../../model/modules/base';
import type { AddPartInput } from './assembly';

export interface BuildContext {
  readonly seed: string;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleDescriptor;
  readonly parameters: ParameterRecord;
  readonly palette: VehiclePalette;
  readonly paintFinish: PaintFinishId;
  readonly wrapPattern: WrapPatternId;
  readonly wear: number;
  readonly dirt: number;
  readonly rust: number;
}

export function createBuildContext(recipe: AssetRecipe): BuildContext {
  const parameters = recipe.parameters;
  return {
    seed: recipe.seed,
    lod: recipe.lod,
    style: getStyleDescriptor(recipe.style),
    parameters,
    palette: resolvePalette(parameters),
    paintFinish: readString(parameters, 'base.paintFinish') as PaintFinishId,
    wrapPattern: readString(parameters, 'base.wrapPattern') as WrapPatternId,
    wear: readNumber(parameters, 'base.wear'),
    dirt: readNumber(parameters, 'base.dirt'),
    rust: readNumber(parameters, 'base.rust'),
  };
}

/** Segment count after LOD and style scaling (never below `minimum`). */
export function resolveSegments(context: BuildContext, lod0Segments: number, minimum = 3): number {
  const lodFactor = context.lod === 0 ? 1 : context.lod === 1 ? 0.5 : 0.25;
  return Math.max(minimum, Math.round(lod0Segments * lodFactor * context.style.segmentMultiplier));
}

/**
 * Sub-seed of a component: depends on (seed, owner id, owner version, component) only, so changing any
 * parameter of another module can never change it (FOUNDATION §Sub-seeds).
 */
export function deriveComponentSeed(context: BuildContext, ownerId: string, ownerVersion: number, component: string): number {
  return deriveSubSeedInt(context.seed, ownerId, ownerVersion, component);
}

export interface MaterialRequest {
  readonly preset: MaterialPresetId;
  readonly textureSeed: number;
  readonly color?: string;
  readonly variant?: string;
  readonly textureScaleMeters?: number;
  readonly opacity?: number;
  readonly emissiveColor?: string;
  readonly emissiveIntensity?: number;
  /** Multiplier applied to the base wear/dirt/rust for this part (e.g. 0 for emitters). */
  readonly agingScale?: number;
}

export function createMaterial(context: BuildContext, request: MaterialRequest): PartMaterialSpec {
  const preset = getMaterialPresetDescriptor(request.preset);
  const aging = request.agingScale ?? 1;
  const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
  return {
    preset: preset.id,
    baseColor: request.color ?? preset.defaultColor,
    roughness: clamp01(preset.roughness + context.style.roughnessBias),
    metalness: preset.metalness,
    clearcoat: preset.clearcoat,
    texture: preset.texture,
    textureVariant: request.variant ?? '',
    textureScaleMeters: request.textureScaleMeters ?? 1,
    wear: clamp01(context.wear * aging),
    dirt: clamp01(context.dirt * aging),
    rust: clamp01(context.rust * aging),
    textureSeed: request.textureSeed,
    opacity: request.opacity ?? 1,
    emissiveColor: request.emissiveColor ?? '#000000',
    emissiveIntensity: request.emissiveIntensity ?? 0,
    paint: null,
  };
}

export interface PaintRequest {
  readonly color: string;
  readonly textureSeed: number;
  readonly textureScaleMeters?: number;
  /** Small parts (mirrors, door handles) skip the wrap graphic so stripes do not land on them. */
  readonly applyWrap?: boolean;
  /** Body zone of the part; defaults to `detail`. */
  readonly zone?: 'lower' | 'upper' | 'detail';
}

/** Paint honoring the universal finish (base.paintFinish) and wrap graphic (base.wrapPattern). */
export function createPaintMaterial(context: BuildContext, request: PaintRequest): PartMaterialSpec {
  const finish = getPaintFinish(context.paintFinish);
  const base = createMaterial(context, {
    preset: finish.metalness > 0.3 ? 'paint-metallic' : 'paint-solid',
    textureSeed: request.textureSeed,
    color: request.color,
    variant: finish.id,
    textureScaleMeters: request.textureScaleMeters ?? 2,
  });
  return {
    ...base,
    roughness: Math.min(1, Math.max(0, finish.roughness + context.style.roughnessBias)),
    metalness: finish.metalness,
    clearcoat: finish.clearcoat,
    paint: {
      finish: finish.id,
      wrap: request.applyWrap === false ? 'none' : context.wrapPattern,
      secondaryColor: context.palette.secondary,
      clearcoatRoughness: finish.clearcoatRoughness,
      iridescence: finish.iridescence,
      flake: finish.flake,
      zone: request.zone ?? 'detail',
    },
  };
}

export interface ModuleBuildOutput {
  readonly parts: readonly AddPartInput[];
  readonly pivots: readonly NamedPivot[];
  readonly lightChannels: readonly LightChannel[];
  /** Socket ids the module placed geometry on; the family turns its offers into SocketRecords. */
  readonly occupiedSocketIds: readonly string[];
  readonly groundContacts: readonly VectorTuple[];
}
