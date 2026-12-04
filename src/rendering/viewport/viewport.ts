// Interactive WebGL viewport. Pure consumer of AssetResult; never generates geometry itself.
// Environment mirrors PropCraft's studio viewport: cyclorama background + fog, grid, contact shadow, 3-point rig.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AssetResult, NamedPivot } from '../../model/assets/contract';
import { isLightOn, REST_POSE, type VehiclePose } from '../../model/pose';
import { CAMERA_PRESETS, DEFAULT_VIEWPORT_SETTINGS, VIEWPORT_BACKGROUNDS, type CameraPresetId, type ViewportSettings } from '../../model/settings';
import { buildPartsGroup, disposeGroupGeometry, type PartsGroup } from '../adapters/mesh-adapter';
import { createMaterialFactory } from '../materials/material-factory';

export interface ViewportController {
  setAsset(asset: AssetResult, reframe: boolean): void;
  /** Moves panels and wheels toward the pose and switches light emitters (ADR-09). */
  setPose(pose: VehiclePose): void;
  applySettings(settings: ViewportSettings): void;
  setVisible(visible: boolean): void;
  zoomIn(): void;
  zoomOut(): void;
  reframe(): void;
  setCameraPreset(preset: CameraPresetId): void;
  dispose(): void;
}

function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugExt) return false;
    const gpu = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildOverlays(asset: AssetResult, settings: ViewportSettings): THREE.Group {
  const group = new THREE.Group();
  if (settings.showBounds) {
    const { min, max } = asset.metadata.bounds;
    const box = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
    group.add(new THREE.Box3Helper(box, 0x0f6858));
  }
  if (settings.showPivots) {
    const colors: Readonly<Record<string, number>> = { 'wheel-spin': 0xf97316, 'wheel-steer': 0x06b6d4 };
    for (const pivot of asset.metadata.pivots) {
      const origin = new THREE.Vector3(...pivot.origin);
      const axis = new THREE.Vector3(...pivot.axis).normalize();
      const geometry = new THREE.BufferGeometry().setFromPoints([origin.clone().addScaledVector(axis, -0.32), origin.clone().addScaledVector(axis, 0.32)]);
      const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: colors[pivot.role] ?? 0x64748b, depthTest: false }));
      line.renderOrder = 10;
      group.add(line);
    }
  }
  if (settings.showSockets) {
    for (const socket of asset.metadata.sockets) {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 10, 8),
        new THREE.MeshBasicMaterial({ color: socket.occupied ? 0x0f6858 : 0x94a3b8, depthTest: false }),
      );
      marker.position.set(...socket.position);
      marker.renderOrder = 10;
      group.add(marker);
    }
  }
  return group;
}

/** Seconds a panel takes to travel its whole range; wheels spin at roughly 25 km/h on a 0.6 m tire. */
const PANEL_TRAVEL_SECONDS = 0.9;
const WHEEL_DEGREES_PER_SECOND = 720;
const BLINK_PERIOD_MS = 800;

function applyPivot(node: THREE.Object3D, pivot: NamedPivot, value: number, rest: THREE.Vector3): void {
  const axis = new THREE.Vector3(...pivot.axis).normalize();
  if (pivot.kind === 'rotation') node.quaternion.setFromAxisAngle(axis, THREE.MathUtils.degToRad(value));
  else node.position.copy(rest).addScaledVector(axis, value);
}

function disposeOverlays(group: THREE.Group): void {
  group.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    }
  });
}

export function createViewport(container: HTMLElement): ViewportController {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const isSoftwareGl = detectSoftwareGl(renderer);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (!isSoftwareGl) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Visualização 3D do veículo. Arraste para orbitar, role para aproximar, botão direito para mover.');
  renderer.domElement.className = 'block h-full w-full outline-none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.05);
  keyLight.position.set(4.2, 6.2, 4.4);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.2;
    keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -4.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.015;
  }
  const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x8e9cb2, 1.35);
  const rimLight = new THREE.DirectionalLight(0xcbe0ff, 0.92);
  rimLight.position.set(-3.8, 3.0, -4.0);
  const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.42);
  fillLight.position.set(-3.6, 1.8, 3.2);
  scene.add(keyLight, hemiLight, rimLight, fillLight);

  const floorMaterial = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.02 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 64), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.003;
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);
  let grid = new THREE.GridHelper(16, 64, 0xcfd9e5, 0xdde6f0);
  grid.position.y = -0.001;
  scene.add(grid);
  const shadowTexture = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.26 }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.0015;
  scene.add(contactShadow);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
  camera.position.set(5, 2.6, 5.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.2;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 0.7, 0);

  const materials = createMaterialFactory();
  let current: PartsGroup | null = null;
  let pose: VehiclePose = REST_POSE;
  const pivotValues = new Map<string, number>();
  const restPositions = new Map<string, THREE.Vector3>();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastFrame = performance.now();
  let overlays: THREE.Group | null = null;
  let lastAsset: AssetResult | null = null;
  let settings = DEFAULT_VIEWPORT_SETTINGS;
  let appliedBackground = '';
  let frameRequest = 0;
  let softPaceTimer = 0;
  let disposed = false;

  /** Advances pivots toward the pose and blinks indicators; returns true while anything still moves. */
  const animatePose = (seconds: number, now: number): boolean => {
    if (!current || !lastAsset) return false;
    let active = false;
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node) continue;
      const from = pivotValues.get(pivot.id) ?? 0;
      let value = from;
      if (pivot.role === 'wheel-spin') {
        if (pose.wheelsSpinning) value = (from + seconds * WHEEL_DEGREES_PER_SECOND) % 360;
        active ||= pose.wheelsSpinning;
      } else {
        const target = pose.pivots[pivot.id] ?? 0;
        const step = reducedMotion.matches ? Infinity : ((pivot.limits[1] - pivot.limits[0]) * seconds) / PANEL_TRAVEL_SECONDS;
        value = Math.abs(target - from) <= step ? target : from + Math.sign(target - from) * step;
        active ||= value !== target;
      }
      pivotValues.set(pivot.id, value);
      applyPivot(node, pivot, value, restPositions.get(pivot.id) ?? node.position);
    }
    const blinkOn = now % BLINK_PERIOD_MS < BLINK_PERIOD_MS / 2;
    for (const channel of lastAsset.metadata.lightChannels) {
      const on = isLightOn(pose, channel);
      active ||= on && channel.blinks;
      for (const partId of channel.partIds) {
        const mesh = current.parts.get(partId);
        if (mesh) mesh.visible = on && (!channel.blinks || blinkOn);
      }
    }
    return active;
  };

  const scheduleNext = (delayMs: number): void => {
    if (disposed || frameRequest !== 0 || softPaceTimer !== 0) return;
    if (delayMs > 0) {
      softPaceTimer = window.setTimeout(() => {
        softPaceTimer = 0;
        if (!disposed) frameRequest = requestAnimationFrame(render);
      }, delayMs);
    } else {
      frameRequest = requestAnimationFrame(render);
    }
  };

  const render = (): void => {
    frameRequest = 0;
    if (disposed) return;
    const now = performance.now();
    const seconds = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const posing = animatePose(seconds, now);
    const moving = controls.update();
    renderer.render(scene, camera);
    if (moving || posing || settings.autoRotate) {
      scheduleNext(isSoftwareGl ? 60 : 0);
    }
  };
  const requestRender = (): void => {
    if (frameRequest === 0 && softPaceTimer === 0 && !disposed) {
      if (lastFrame < performance.now() - 100) lastFrame = performance.now();
      frameRequest = requestAnimationFrame(render);
    }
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

  const boundsCenterAndRadius = (): { center: THREE.Vector3; radius: number } => {
    if (!lastAsset) return { center: new THREE.Vector3(0, 0.7, 0), radius: 2.5 };
    const { min, max } = lastAsset.metadata.bounds;
    return {
      center: new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2),
      radius: Math.max(0.5, new THREE.Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2]).length() / 2),
    };
  };

  const placeCamera = (direction: readonly [number, number, number]): void => {
    const { center, radius } = boundsCenterAndRadius();
    const distance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.04;
    camera.position.copy(center).add(new THREE.Vector3(...direction).normalize().multiplyScalar(distance));
    controls.target.copy(center);
    controls.update();
    requestRender();
  };

  const zoomBy = (factor: number): void => {
    const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    requestRender();
  };

  const rebuildOverlays = (): void => {
    if (overlays) {
      scene.remove(overlays);
      disposeOverlays(overlays);
      overlays = null;
    }
    if (lastAsset && (settings.showBounds || settings.showPivots || settings.showSockets)) {
      overlays = buildOverlays(lastAsset, settings);
      scene.add(overlays);
    }
  };

  const applyWireframe = (): void => {
    current?.root.traverse((object) => {
      if (object instanceof THREE.Mesh) (object.material as THREE.MeshPhysicalMaterial).wireframe = settings.showWireframe;
    });
  };

  const applyBackground = (): void => {
    if (appliedBackground === settings.background) return;
    appliedBackground = settings.background;
    const preset = VIEWPORT_BACKGROUNDS.find((candidate) => candidate.id === settings.background) ?? VIEWPORT_BACKGROUNDS[0];
    if (!preset) return;
    scene.background = new THREE.Color(preset.hexColor);
    scene.fog = new THREE.Fog(preset.hexColor, 14, 38);
    floorMaterial.color.set(preset.floorColor);
    (contactShadow.material as THREE.MeshBasicMaterial).opacity = preset.isLight ? 0.25 : 0.56;
    keyLight.intensity = preset.isLight ? 2.05 : 2.3;
    hemiLight.intensity = preset.isLight ? 1.35 : 1.1;
    hemiLight.color.set(preset.isLight ? 0xf8fbff : 0xd9e6ff);
    hemiLight.groundColor.set(preset.isLight ? 0x8e9cb2 : 0x262a34);
    scene.remove(grid);
    grid.geometry.dispose();
    (grid.material as THREE.Material).dispose();
    grid = new THREE.GridHelper(16, 64, new THREE.Color(preset.gridMajorColor), new THREE.Color(preset.gridMinorColor));
    grid.position.y = -0.001;
    grid.visible = settings.showGrid;
    scene.add(grid);
  };

  resize();
  applyBackground();
  return {
    setAsset(asset, shouldReframe) {
      const next = buildPartsGroup(asset.parts, asset.recipe.style, materials, asset.metadata.pivots);
      if (!isSoftwareGl) {
        next.root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            const mat = object.material as THREE.MeshPhysicalMaterial;
            object.castShadow = !mat.transparent;
            object.receiveShadow = true;
          }
        });
      }
      if (current) {
        scene.remove(current.root);
        disposeGroupGeometry(current.root);
      }
      current = next;
      scene.add(next.root);
      lastAsset = asset;
      // A regenerated car keeps the pose it had: pivots that survive start where they were, new ones at target.
      restPositions.clear();
      for (const [id, node] of next.pivots) restPositions.set(id, node.position.clone());
      for (const id of [...pivotValues.keys()]) if (!next.pivots.has(id)) pivotValues.delete(id);
      for (const pivot of asset.metadata.pivots) if (!pivotValues.has(pivot.id)) pivotValues.set(pivot.id, pose.pivots[pivot.id] ?? 0);
      animatePose(0, performance.now());
      const { min, max } = asset.metadata.bounds;
      contactShadow.scale.set((max[0] - min[0]) * 1.48, (max[2] - min[2]) * 1.32, 1);
      contactShadow.position.set((min[0] + max[0]) / 2, 0.0015, (min[2] + max[2]) / 2);
      applyWireframe();
      rebuildOverlays();
      if (shouldReframe) placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72]);
      requestRender();
    },
    setPose(next) {
      if (next === pose) return;
      pose = next;
      requestRender();
    },
    applySettings(next) {
      const overlaysChanged = next.showBounds !== settings.showBounds || next.showPivots !== settings.showPivots || next.showSockets !== settings.showSockets;
      settings = next;
      controls.autoRotate = next.autoRotate;
      controls.autoRotateSpeed = 1.4;
      grid.visible = next.showGrid;
      applyBackground();
      applyWireframe();
      if (overlaysChanged) rebuildOverlays();
      requestRender();
    },
    setVisible(visible) {
      container.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) resize();
    },
    zoomIn: () => zoomBy(0.8),
    zoomOut: () => zoomBy(1.25),
    reframe: () => placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72]),
    setCameraPreset(preset) {
      const entry = CAMERA_PRESETS.find((candidate) => candidate.id === preset);
      if (entry) placeCamera(entry.direction);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameRequest);
      window.clearTimeout(softPaceTimer);
      observer.disconnect();
      controls.dispose();
      if (current) disposeGroupGeometry(current.root);
      if (overlays) disposeOverlays(overlays);
      materials.dispose();
      shadowTexture.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
