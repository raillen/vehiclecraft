// Converts PartMaterialSpec into Three.js materials. Textures come from the same headless CPU bake used by
// the GLB exporter, so the viewport and the exported file show identical pixels (ADR-02).
import * as THREE from 'three';
import { bakeMaterialMaps, createTextureBakeInput, textureCacheKey, type MaterialMaps, type TextureImage } from '../../core/materials/texture-recipes';
import type { ArtisticStyleId, PartMaterialSpec } from '../../model/assets/contract';

export interface MaterialFactory {
  get(material: PartMaterialSpec, style: ArtisticStyleId): THREE.Material;
  dispose(): void;
}

export interface MaterialFactoryOptions {
  /** Caps procedural texture resolution (e.g. 32px for tiny offscreen part/preset thumbnails). */
  readonly maxResolution?: number;
}

interface TextureSet {
  readonly map: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture;
  readonly metalRoughMap: THREE.DataTexture;
}

function toTexture(image: TextureImage, color: boolean, nearest: boolean): THREE.DataTexture {
  const texture = new THREE.DataTexture(image.data, image.width, image.height, THREE.RGBAFormat);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  texture.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = !nearest;
  texture.needsUpdate = true;
  return texture;
}

/** Same CPU bake and same factor rules as the GLB writer, so the viewport and the file match (ADR-02). */
export function createMaterialFactory(options?: MaterialFactoryOptions): MaterialFactory {
  const textures = new Map<string, TextureSet>();
  const materials = new Map<string, THREE.MeshPhysicalMaterial>();
  const maxResolution = options?.maxResolution;

  const texturesFor = (material: PartMaterialSpec, style: ArtisticStyleId, nearest: boolean): TextureSet => {
    const input = createTextureBakeInput(material, style, maxResolution);
    const key = textureCacheKey(input);
    const cached = textures.get(key);
    if (cached) return cached;
    const maps: MaterialMaps = bakeMaterialMaps(input);
    const set = {
      map: toTexture(maps.baseColor, true, nearest),
      normalMap: toTexture(maps.normal, false, nearest),
      metalRoughMap: toTexture(maps.metallicRoughness, false, nearest),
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
      const transparent = material.opacity < 0.999;
      const detailed = material.texture !== 'flat';
      const set = texturesFor(material, style, nearest);
      const iridescence = material.paint?.iridescence ?? 0;
      const created = new THREE.MeshPhysicalMaterial({
        map: set.map,
        ...(detailed ? { normalMap: set.normalMap, roughnessMap: set.metalRoughMap, metalnessMap: set.metalRoughMap } : {}),
        roughness: isGlass ? Math.max(0.03, material.roughness) : detailed ? 1 : material.roughness,
        metalness: isGlass ? 0.05 : detailed ? 1 : material.metalness,
        clearcoat: isGlass ? 1 : material.clearcoat,
        clearcoatRoughness: isGlass ? 0.03 : (material.paint?.clearcoatRoughness ?? 0.05),
        ior: isGlass ? 1.52 : 1.5,
        reflectivity: isGlass ? 0.92 : 0.55,
        envMapIntensity: isGlass ? 1.85 : material.clearcoat > 0.4 ? 1.25 : 1.0,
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
      materials.set(key, created);
      return created;
    },
    dispose() {
      for (const material of materials.values()) material.dispose();
      for (const set of textures.values()) for (const texture of Object.values(set)) texture.dispose();
      materials.clear();
      textures.clear();
    },
  };
}
