// Interactive WebGL viewport. Pure consumer of AssetResult; never generates geometry itself.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AssetResult } from '../../model/assets/contract';
import { buildPartsGroup, disposeGroupGeometry } from '../adapters/mesh-adapter';
import { createMaterialFactory } from '../materials/material-factory';

export interface ViewportController {
  setAsset(asset: AssetResult, reframe: boolean): void;
  reframe(): void;
  setPivotsVisible(visible: boolean): void;
  dispose(): void;
}

function buildPivotOverlay(asset: AssetResult): THREE.Group {
  const group = new THREE.Group();
  const colors: Readonly<Record<string, number>> = { 'wheel-spin': 0xf97316, 'wheel-steer': 0x22d3ee };
  for (const pivot of asset.metadata.pivots) {
    const origin = new THREE.Vector3(...pivot.origin);
    const axis = new THREE.Vector3(...pivot.axis).normalize();
    const geometry = new THREE.BufferGeometry().setFromPoints([origin.clone().addScaledVector(axis, -0.35), origin.clone().addScaledVector(axis, 0.35)]);
    const line = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colors[pivot.role] ?? 0xffffff, depthTest: false }));
    line.renderOrder = 10;
    group.add(line);
  }
  return group;
}

export function createViewport(container: HTMLElement): ViewportController {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', 'Visualização 3D do veículo. Arraste para orbitar, role para aproximar.');
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.className = 'block h-full w-full outline-none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1f29);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x30343c, 0.6));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.6);
  sun.position.set(4, 6, 3);
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.001;
  scene.add(ground);
  const grid = new THREE.GridHelper(12, 24, 0x3b4556, 0x2a313d);
  grid.position.y = 0.0005;
  scene.add(grid);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
  camera.position.set(5, 2.6, 5.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.7, 0);

  const materials = createMaterialFactory();
  let current: THREE.Group | null = null;
  let pivots: THREE.Group | null = null;
  let pivotsVisible = false;
  let lastAsset: AssetResult | null = null;
  let frameRequest = 0;

  const render = (): void => {
    frameRequest = 0;
    const moving = controls.update();
    renderer.render(scene, camera);
    if (moving) requestRender();
  };
  const requestRender = (): void => {
    if (frameRequest === 0) frameRequest = requestAnimationFrame(render);
  };
  controls.addEventListener('change', requestRender);

  const resize = (): void => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    requestRender();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  const reframe = (): void => {
    if (!lastAsset) return;
    const { min, max } = lastAsset.metadata.bounds;
    const center = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const radius = Math.max(0.5, new THREE.Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2]).length() / 2);
    const distance = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
    camera.position.copy(center).add(new THREE.Vector3(0.62, 0.32, 0.72).normalize().multiplyScalar(distance));
    controls.target.copy(center);
    requestRender();
  };

  const rebuildPivots = (): void => {
    if (pivots) {
      scene.remove(pivots);
      disposeGroupGeometry(pivots);
      pivots = null;
    }
    if (pivotsVisible && lastAsset) {
      pivots = buildPivotOverlay(lastAsset);
      scene.add(pivots);
    }
  };

  resize();
  return {
    setAsset(asset, shouldReframe) {
      const next = buildPartsGroup(asset.parts, asset.recipe.style, materials);
      if (current) {
        scene.remove(current);
        disposeGroupGeometry(current);
      }
      current = next;
      scene.add(next);
      lastAsset = asset;
      rebuildPivots();
      if (shouldReframe) reframe();
      requestRender();
    },
    reframe,
    setPivotsVisible(visible) {
      pivotsVisible = visible;
      rebuildPivots();
      requestRender();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      if (current) disposeGroupGeometry(current);
      materials.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
