// Offscreen part-card thumbnails (docs/decisoes/adr-07-miniaturas-cards.md, .agents/skills/part-card-thumbnails).
// The generator stays headless: parts come from the `part.preview` command; this module only renders them.
// Cache key = hash(generator version, style, card value, owner-layer + base parameters) from `part.previewKey`.
import * as THREE from 'three';
import type { ArtisticStyleId, AssetPart } from '../../model/assets/contract';
import { buildPartsGroup, disposeGroupGeometry } from '../adapters/mesh-adapter';
import { createMaterialFactory } from '../materials/material-factory';

export interface ThumbnailRequest {
  readonly cacheKey: string;
  /** Output size in px; defaults to 112×84 (part cards). Presets use 304×228. */
  readonly width?: number;
  readonly height?: number;
  readonly view: string;
  readonly style: ArtisticStyleId;
  readonly parts: readonly AssetPart[];
}

export interface ThumbnailRenderer {
  getCached(cacheKey: string): string | undefined;
  render(request: ThumbnailRequest): string;
  dispose(): void;
}

const VIEW_DIRECTIONS: Readonly<Record<string, THREE.Vector3>> = {
  front: new THREE.Vector3(0.25, 0.15, 1),
  rear: new THREE.Vector3(-0.25, 0.2, -1),
  side: new THREE.Vector3(1, 0.12, 0),
  'three-quarter': new THREE.Vector3(0.75, 0.35, 0.8),
  wheel: new THREE.Vector3(1, 0.1, 0.15),
};

/**
 * Stores a rendered thumbnail. `cache` is a Map, so iteration order = insertion order.
 * Called once per newly rendered card; cache hits never reach this function.
 */
function rememberThumbnail(cache: Map<string, string>, cacheKey: string, dataUrl: string): void {
  // TODO(human): bound the cache (eviction policy). Until then it grows without limit.
  cache.set(cacheKey, dataUrl);
}

/** Wheels repeat four times; the card shows only the front-left one. */
function selectViewParts(parts: readonly AssetPart[], view: string): readonly AssetPart[] {
  if (view !== 'wheel') return parts;
  const single = parts.filter((part) => part.partId.startsWith('wheel.front.left'));
  return single.length > 0 ? single : parts;
}

export function createThumbnailRenderer(width = 112, height = 84): ThumbnailRenderer {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404858, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(3, 5, 4);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, width / height, 0.01, 100);
  const materials = createMaterialFactory();
  const cache = new Map<string, string>();

  return {
    getCached: (cacheKey) => cache.get(cacheKey),
    render(request) {
      const cached = cache.get(request.cacheKey);
      if (cached) return cached;
      const outWidth = request.width ?? width;
      const outHeight = request.height ?? height;
      renderer.setSize(outWidth, outHeight, false);
      camera.aspect = outWidth / outHeight;
      camera.updateProjectionMatrix();
      const group = buildPartsGroup(selectViewParts(request.parts, request.view), request.style, materials).root;
      scene.add(group);
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      const radius = Math.max(0.05, box.getSize(new THREE.Vector3()).length() / 2);
      const direction = (VIEW_DIRECTIONS[request.view] ?? VIEW_DIRECTIONS['three-quarter'] ?? new THREE.Vector3(1, 1, 1)).clone().normalize();
      camera.position.copy(center).addScaledVector(direction, (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.95);
      camera.lookAt(center);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      const url = canvas.toDataURL('image/png');
      scene.remove(group);
      disposeGroupGeometry(group);
      rememberThumbnail(cache, request.cacheKey, url);
      return url;
    },
    dispose() {
      materials.dispose();
      renderer.dispose();
      cache.clear();
    },
  };
}
