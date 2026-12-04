// Offscreen part-card thumbnails (docs/decisoes/adr-07-miniaturas-cards.md, .agents/skills/part-card-thumbnails).
// The generator stays headless: parts come from the `part.preview` command; this module only renders them.
// Cache key = hash(generator version, style, card value, owner-layer + base parameters) from `part.previewKey`.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
  'three-quarter': new THREE.Vector3(0.75, 0.32, 0.82),
  wheel: new THREE.Vector3(1, 0.1, 0.18),
};

const MAX_CACHE_ENTRIES = 128;

/** Stores a rendered thumbnail with bounded LRU eviction. */
function rememberThumbnail(cache: Map<string, string>, cacheKey: string, dataUrl: string): void {
  if (cache.has(cacheKey)) cache.delete(cacheKey);
  cache.set(cacheKey, dataUrl);
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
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
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.add(new THREE.HemisphereLight(0xf8fbff, 0x627085, 1.55));
  const key = new THREE.DirectionalLight(0xfff9f0, 2.0);
  key.position.set(3.5, 5.2, 4.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4e6ff, 0.9);
  rim.position.set(-3.2, 2.8, -3.5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.01, 100);
  // Thumbnails are small cards (112px–304px): cap procedural bake resolution to 32px for instant rendering.
  const materials = createMaterialFactory({ maxResolution: 32 });
  const cache = new Map<string, string>();

  return {
    getCached(cacheKey) {
      const value = cache.get(cacheKey);
      if (value !== undefined) {
        cache.delete(cacheKey);
        cache.set(cacheKey, value);
      }
      return value;
    },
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
      camera.position.copy(center).addScaledVector(direction, (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.96);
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
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      cache.clear();
    },
  };
}
