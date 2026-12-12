// Converts PartMaterialSpec into Three.js materials. Textures come from the same headless CPU bake used by
// the GLB exporter, so the viewport and the exported file show identical pixels (ADR-02).
// Adds true two-layer automotive clearcoat (`clearcoatNormalMap` orange-peel independent of metallic flake
// basecoat normals) and physical UV tiling (`texture.repeat`) per material recipe.
import * as THREE from 'three';
import { valueNoise } from '../../core/materials/noise';
import { bakeMaterialMaps, createTextureBakeInput, textureCacheKey, type MaterialMaps, type TextureImage } from '../../core/materials/texture-recipes';
import { textureIor, type ArtisticStyleId, type PartMaterialSpec } from '../../model/assets/contract';
import { enablePs1Viewport } from './ps1-viewport';

export interface MaterialFactory {
  get(material: PartMaterialSpec, style: ArtisticStyleId): THREE.Material;
  dispose(): void;
}

export interface MaterialFactoryOptions {
  /** Caps procedural texture resolution (e.g. 32px for tiny offscreen part/preset thumbnails). */
  readonly maxResolution?: number;
  /** Maximum hardware anisotropic filtering samples for sharp grazing-angle detail. */
  readonly maxAnisotropy?: number;
}

interface TextureSet {
  readonly map: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture;
  readonly metalRoughMap: THREE.DataTexture;
}

/**
 * Generates a periodic, ultra-smooth dual-octave automotive clearcoat orange-peel normal map
 * (`metals/lib/06_powder_coat_orange_peel_texture.glsl`). Applied exclusively to the top clearcoat
 * resin layer so glossy reflections undulate subtly while metallic flakes sparkle underneath.
 */
function createClearcoatOrangePeelMap(anisotropy: number): THREE.DataTexture {
  const size = 128;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size;
      const coarse = valueNoise(u * 12, v * 12, 911, 12, 12) - 0.5;
      const fine = valueNoise(u * 28, v * 28, 1733, 28, 28) - 0.5;
      heights[y * size + x] = coarse * 0.72 + fine * 0.28;
    }
  }
  const data = new Uint8ClampedArray(size * size * 4);
  const strength = 2.4;
  for (let y = 0; y < size; y += 1) {
    const yUp = ((y + 1) % size) * size;
    const yDn = ((y - 1 + size) % size) * size;
    const yRow = y * size;
    for (let x = 0; x < size; x += 1) {
      const xRt = (x + 1) % size;
      const xLt = (x - 1 + size) % size;
      const dx = ((heights[yRow + xRt] ?? 0) - (heights[yRow + xLt] ?? 0)) * strength;
      const dy = ((heights[yUp + x] ?? 0) - (heights[yDn + x] ?? 0)) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const idx = (yRow + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.max(1, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

/** Physical UV tiling per recipe so micro-details (fabric weave, leather grain, metallic flakes) read at real millimeter scale. */
function repeatFor(material: PartMaterialSpec): readonly [number, number] {
  switch (material.texture) {
    case 'fabric':
      return [4, 4];
    case 'leather':
      return [3, 3];
    case 'plastic-grain':
      return [3, 3];
    case 'turned-metal':
      return [2, 2];
    case 'honeycomb-grille':
      return [2, 2];
    case 'paint': {
      const hasAging = material.wear > 0 || material.dirt > 0 || material.rust > 0;
      const hasWrap = material.paint !== null && material.paint.wrap !== 'none';
      if (!hasAging && !hasWrap) return [4, 4];
      return [1, 1];
    }
    default:
      return [1, 1];
  }
}

function toTexture(
  image: TextureImage,
  color: boolean,
  nearest: boolean,
  anisotropy: number,
  repeat: readonly [number, number],
): THREE.DataTexture {
  const texture = new THREE.DataTexture(image.data, image.width, image.height, THREE.RGBAFormat);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  texture.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = !nearest;
  texture.anisotropy = nearest ? 1 : Math.max(1, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

function envIntensityFor(material: PartMaterialSpec): number {
  if (material.texture === 'glass') return 2.25;
  if (material.texture === 'lamp-lens') return material.textureVariant === 'taillamp' ? 1.75 : 2.1;
  if (material.texture === 'turned-metal') return 1.55;
  if (material.texture === 'paint') {
    if (material.paint?.finish === 'chrome') return 1.8;
    return material.clearcoat > 0.4 ? 1.48 : 0.92;
  }
  if (material.metalness > 0.7) return 1.5;
  if (material.texture === 'leather') return 0.92;
  if (material.texture === 'fabric') return 0.56;
  if (material.texture === 'rubber-tread') return 0.62;
  if (material.texture === 'plastic-grain') return 0.74;
  return 0.78;
}

function normalScaleFor(material: PartMaterialSpec): number {
  switch (material.texture) {
    case 'paint': {
      if (material.paint?.wrap === 'carbon') return 0.82;
      if (material.wear > 0 || material.rust > 0) return 0.62;
      const flake = material.paint?.flake ?? (material.textureVariant === 'metallic' ? 1 : 0);
      return flake > 0 ? 0.065 : 0.02;
    }
    case 'fabric':
      return 0.38;
    case 'leather':
      return 0.48;
    case 'plastic-grain':
      return 0.45;
    case 'turned-metal':
      return 0.42;
    case 'lamp-lens':
      return material.textureVariant === 'taillamp' ? 0.88 : 0.32;
    case 'honeycomb-grille':
      return 1.05;
    case 'rubber-tread':
      return 1.0;
    case 'glass':
      return 0.1;
    default:
      return 0;
  }
}

/** Same CPU bake and same factor rules as the GLB writer, so the viewport and the file match (ADR-02). */
export function createMaterialFactory(options?: MaterialFactoryOptions): MaterialFactory {
  const textures = new Map<string, TextureSet>();
  const materials = new Map<string, THREE.MeshPhysicalMaterial>();
  const maxResolution = options?.maxResolution;
  const maxAnisotropy = options?.maxAnisotropy ?? 8;
  const clearcoatOrangePeel = createClearcoatOrangePeelMap(maxAnisotropy);

  const texturesFor = (
    material: PartMaterialSpec,
    style: ArtisticStyleId,
    nearest: boolean,
    repeat: readonly [number, number],
  ): TextureSet => {
    const input = createTextureBakeInput(material, style, maxResolution);
    const key = `${textureCacheKey(input)}|${repeat[0]}x${repeat[1]}`;
    const cached = textures.get(key);
    if (cached) return cached;
    const maps: MaterialMaps = bakeMaterialMaps(input);
    const set = {
      map: toTexture(maps.baseColor, true, nearest, maxAnisotropy, repeat),
      normalMap: toTexture(maps.normal, false, nearest, maxAnisotropy, repeat),
      metalRoughMap: toTexture(maps.metallicRoughness, false, nearest, maxAnisotropy, repeat),
    };
    textures.set(key, set);
    return set;
  };

  return {
    get(material, style) {
      const key = JSON.stringify([material, style]);
      const cached = materials.get(key);
      if (cached) return cached;
      const nearest = style === 'retro-ps1';
      const isGlass = material.texture === 'glass';
      const isFabric = material.texture === 'fabric';
      const isLeather = material.texture === 'leather';
      const isTurnedMetal = material.texture === 'turned-metal';
      const isLens = material.texture === 'lamp-lens';
      const isPaint = material.texture === 'paint';
      const transparent = material.opacity < 0.999;
      const detailed = material.texture !== 'flat';
      // The console had no normal or roughness maps (dossier B.4): PS1 keeps the color map and the scalar factors.
      const pbrMaps = detailed && !isGlass && !nearest;
      const repeat = repeatFor(material);
      const set = texturesFor(material, style, nearest, repeat);
      const iridescence = material.paint?.iridescence ?? 0;

      const normalScaleValue = normalScaleFor(material);

      const clearcoat = isGlass || isLens
        ? 1
        : isLeather && material.textureVariant !== 'vinyl'
          ? 0.16
          : isLeather
            ? 0.24
            : material.clearcoat;
      const clearcoatRoughness = isGlass
        ? 0.012
        : isLens
          ? 0.02
          : isLeather
            ? 0.36
            : (material.paint?.clearcoatRoughness ?? 0.05);

      // Subtle two-layer clearcoat orange peel on glossy/metallic/pearl car paint (skip for retro-ps1 or matte)
      const useClearcoatPeel =
        !nearest && isPaint && clearcoat > 0.5 && material.paint?.wrap !== 'carbon' && (maxResolution === undefined || maxResolution >= 64);

      const created = new THREE.MeshPhysicalMaterial({
        map: set.map,
        ...(isGlass ? { color: new THREE.Color(0x9cb0bd) } : {}),
        ...(pbrMaps
          ? {
              normalMap: set.normalMap,
              normalScale: new THREE.Vector2(normalScaleValue, normalScaleValue),
              roughnessMap: set.metalRoughMap,
              metalnessMap: set.metalRoughMap,
            }
          : {}),
        roughness: isGlass ? 0.018 : pbrMaps ? 1 : material.roughness,
        metalness: isGlass ? 0.06 : pbrMaps ? 1 : material.metalness,
        clearcoat,
        clearcoatRoughness,
        ...(useClearcoatPeel
          ? {
              clearcoatNormalMap: clearcoatOrangePeel,
              clearcoatNormalScale: new THREE.Vector2(0.012, 0.012),
            }
          : {}),
        ior: textureIor(material.texture),
        reflectivity: isGlass ? 1.0 : isLens ? 0.96 : 0.75,
        specularIntensity: isGlass || isPaint || isLens ? 1.0 : 0.65,
        envMapIntensity: envIntensityFor(material),
        ...(isFabric
          ? {
              sheen: 0.42,
              sheenRoughness: 0.78,
              sheenColor: new THREE.Color(material.baseColor).lerp(new THREE.Color(0xffffff), 0.24),
            }
          : {}),
        ...(isTurnedMetal ? { anisotropy: 0.62, anisotropyRotation: Math.PI * 0.5 } : {}),
        iridescence,
        iridescenceIOR: 1.6,
        iridescenceThicknessMinimum: 250,
        iridescenceThicknessMaximum: 650,
        transparent,
        opacity: material.opacity,
        depthWrite: !transparent,
        side: isGlass ? THREE.DoubleSide : THREE.FrontSide,
        emissive: new THREE.Color(material.emissiveColor),
        emissiveIntensity: material.emissiveIntensity * 2.2,
        flatShading: nearest,
      });
      if (nearest) enablePs1Viewport(created);
      materials.set(key, created);
      return created;
    },
    dispose() {
      for (const material of materials.values()) material.dispose();
      for (const set of textures.values()) for (const texture of Object.values(set)) texture.dispose();
      clearcoatOrangePeel.dispose();
      materials.clear();
      textures.clear();
    },
  };
}
