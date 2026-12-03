// Converts PartMaterialSpec into Three.js materials. Textures come from the same headless CPU bake used by
// the GLB exporter, so the viewport and the exported file show identical pixels (ADR-02).
import * as THREE from 'three';
import { bakeTexture, createTextureBakeInput, textureCacheKey } from '../../core/materials/texture-recipes';
import type { ArtisticStyleId, PartMaterialSpec } from '../../model/assets/contract';

export interface MaterialFactory {
  get(material: PartMaterialSpec, style: ArtisticStyleId): THREE.Material;
  dispose(): void;
}

export function createMaterialFactory(): MaterialFactory {
  const textures = new Map<string, THREE.DataTexture>();
  const materials = new Map<string, THREE.MeshPhysicalMaterial>();

  const textureFor = (material: PartMaterialSpec, style: ArtisticStyleId, nearest: boolean): THREE.DataTexture => {
    const input = createTextureBakeInput(material, style);
    const key = textureCacheKey(input);
    const cached = textures.get(key);
    if (cached) return cached;
    const image = bakeTexture(input);
    const texture = new THREE.DataTexture(image.data, image.width, image.height, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
    texture.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = !nearest;
    texture.needsUpdate = true;
    textures.set(key, texture);
    return texture;
  };

  return {
    get(material, style) {
      const key = JSON.stringify([material, style]);
      const cached = materials.get(key);
      if (cached) return cached;
      const nearest = style === 'retro-ps1';
      const transparent = material.opacity < 0.999;
      const created = new THREE.MeshPhysicalMaterial({
        map: textureFor(material, style, nearest),
        roughness: material.roughness,
        metalness: material.metalness,
        clearcoat: material.clearcoat,
        clearcoatRoughness: 0.08,
        transparent,
        opacity: material.opacity,
        depthWrite: !transparent,
        emissive: new THREE.Color(material.emissiveColor),
        emissiveIntensity: material.emissiveIntensity * 2,
        flatShading: nearest,
      });
      materials.set(key, created);
      return created;
    },
    dispose() {
      for (const material of materials.values()) material.dispose();
      for (const texture of textures.values()) texture.dispose();
      materials.clear();
      textures.clear();
    },
  };
}
