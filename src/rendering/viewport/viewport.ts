// Interactive WebGL viewport. Pure consumer of AssetResult; never generates geometry itself.
// Automotive studio cyclorama + high-contrast lightbox PMREM environment (inspired by gokayfem/glsl-studies),
// smooth damped camera focusing on edited regions, contact shadow, and 3-point rig.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AssetResult, NamedPivot, VectorTuple } from '../../model/assets/contract';
import { isLightOn, REST_POSE, type VehiclePose } from '../../model/pose';
import { CAMERA_PRESETS, DEFAULT_VIEWPORT_SETTINGS, VIEWPORT_BACKGROUNDS, type CameraPresetId, type ViewportSettings } from '../../model/settings';
import { buildPartsGroup, disposeGroupGeometry, type PartsGroup } from '../adapters/mesh-adapter';
import { createMaterialFactory } from '../materials/material-factory';

export interface CameraFocusTarget {
  readonly center: VectorTuple;
  readonly radius: number;
  readonly direction: VectorTuple;
  readonly distanceMultiplier?: number;
}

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
  /** Smoothly glides and zooms the camera toward the edited vehicle region. */
  focusRegion(target: CameraFocusTarget): void;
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

/**
 * Smooth Gaussian-feathered softbox alpha/intensity texture so PMREM studio panels reflect
 * as silky liquid-metal automotive light ribbons instead of harsh white rectangles.
 */
function createSoftboxTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y += 1) {
      const ny = (y / (size - 1)) * 2 - 1;
      // Smooth super-ellipse falloff: bright even center, softly feathered edges
      const wy = Math.max(0, 1 - Math.pow(Math.abs(ny), 2.4));
      for (let x = 0; x < size; x += 1) {
        const nx = (x / (size - 1)) * 2 - 1;
        const wx = Math.max(0, 1 - Math.pow(Math.abs(nx), 2.4));
        const glow = Math.pow(wx * wy, 1.35);
        const v = Math.round(glow * 255);
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  return texture;
}

/**
 * 360-degree equirectangular automotive cyclorama gradient: dark studio ground below,
 * crisp glowing horizon reflection ribbon near the equator, deep charcoal negative-fill
 * absorber band above, and a subtle cool studio dome ceiling.
 */
function createCycloramaDomeTexture(): THREE.CanvasTexture {
  const width = 64;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    // Top of sphere (y = 0) -> zenith studio dome
    grad.addColorStop(0.0, '#1e242e');
    grad.addColorStop(0.24, '#0c0f15');
    // Upper negative-fill dark band (creates rich contrast above the horizon ribbon)
    grad.addColorStop(0.41, '#06080c');
    // Classic automotive crisp horizon reflection ribbon just above equator
    grad.addColorStop(0.475, '#465264');
    grad.addColorStop(0.505, '#7c8ca2');
    grad.addColorStop(0.535, '#1d222c');
    // Dark studio floor below equator so flanks reflect deep sculptural gradients
    grad.addColorStop(0.62, '#0b0d12');
    grad.addColorStop(1.0, '#14171e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds a realistic automotive photo-studio cyclorama + Gaussian-feathered softbox bank for PMREM baking:
 * dark negative-fill shell, 360° horizon reflection gradient, overhead longitudinal hero ribbon,
 * flank grazing strip softboxes, warm front-key & cool rear-rim softboxes.
 * Inspired by studio sky lighting in gokayfem/glsl-studies (MIT).
 */
export function bakeAutomotiveStudioEnvironment(pmrem: THREE.PMREMGenerator): THREE.Texture {
  const studio = new THREE.Scene();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const softboxTex = createSoftboxTexture();
  const domeTex = createCycloramaDomeTexture();

  const track = <G extends THREE.BufferGeometry, M extends THREE.Material>(
    geometry: G,
    material: M,
  ): THREE.Mesh<G, M> => {
    geometries.push(geometry);
    materials.push(material);
    return new THREE.Mesh(geometry, material);
  };

  // Continuous automotive cyclorama dome with equator horizon reflection band
  const dome = track(
    new THREE.SphereGeometry(24, 32, 24),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide }),
  );
  studio.add(dome);

  const addSoftbox = (
    width: number,
    height: number,
    position: readonly [number, number, number],
    lookAt: readonly [number, number, number],
    rgb: readonly [number, number, number],
  ): void => {
    const color = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
    const panel = track(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color,
        map: softboxTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    panel.position.set(position[0], position[1], position[2]);
    panel.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    studio.add(panel);
  };

  // Primary overhead longitudinal feathered softbox ribbon (silky automotive roof & hood highlight)
  addSoftbox(4.2, 14.0, [0, 7.4, 0.2], [0, 0, 0.2], [2.75, 2.7, 2.6]);
  // Broad subtle studio ceiling fill
  addSoftbox(11.0, 16.0, [0, 8.2, 0], [0, 0, 0], [0.32, 0.36, 0.44]);

  // Left & right flank grazing strip softboxes — sculpt shoulder lines, wheel arches, and glass curvature
  addSoftbox(13.0, 2.1, [8.8, 2.2, 0.2], [0, 1.0, 0.2], [1.9, 2.0, 2.2]);
  addSoftbox(13.0, 2.1, [-8.8, 2.2, 0.2], [0, 1.0, 0.2], [1.45, 1.6, 1.9]);

  // Front-right warm hero key softbox and front-left cool fill softbox
  addSoftbox(5.4, 3.6, [6.4, 4.3, 7.2], [0, 0.85, 0.4], [2.25, 2.15, 2.0]);
  addSoftbox(5.8, 3.4, [-6.8, 3.4, 6.4], [0, 0.8, 0.4], [1.15, 1.32, 1.62]);

  // Rear crisp rim softbox for greenhouse glass and taillamp contours
  addSoftbox(6.4, 2.8, [-2.2, 3.8, -8.6], [0, 0.9, -0.5], [2.05, 2.2, 2.45]);

  const rt = pmrem.fromScene(studio, 0.018);
  softboxTex.dispose();
  domeTex.dispose();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  return rt.texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
    gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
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
const CAMERA_DAMP_LAMBDA = 7.4;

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
  renderer.toneMappingExposure = 0.94;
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
  const environment = bakeAutomotiveStudioEnvironment(pmrem);
  scene.environment = environment;

  const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.18);
  keyLight.position.set(4.4, 6.6, 4.6);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.2;
    keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -4.2;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.normalBias = 0.014;
  }
  const hemiLight = new THREE.HemisphereLight(0xf2f6ff, 0x3b4454, 0.30);
  const rimLight = new THREE.DirectionalLight(0xcbe2ff, 0.58);
  rimLight.position.set(-4.0, 3.2, -4.4);
  const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.22);
  fillLight.position.set(-3.8, 1.9, 3.4);
  scene.add(keyLight, hemiLight, rimLight, fillLight);

  const floorMaterial = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.04 });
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
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.28 }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.0015;
  scene.add(contactShadow);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
  camera.position.set(5, 2.6, 5.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.55;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 0.7, 0);

  const maxAnisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const materials = createMaterialFactory({ maxAnisotropy });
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

  // Smooth damped camera transition goal — cleared on arrival or whenever the user grabs OrbitControls.
  let cameraGoal: { position: THREE.Vector3; target: THREE.Vector3 } | null = null;
  controls.addEventListener('start', () => {
    cameraGoal = null;
  });

  const animateCamera = (seconds: number): boolean => {
    if (!cameraGoal) return false;
    if (reducedMotion.matches) {
      camera.position.copy(cameraGoal.position);
      controls.target.copy(cameraGoal.target);
      cameraGoal = null;
      return false;
    }
    const dt = isSoftwareGl ? Math.max(seconds, 0.16) : seconds;
    camera.position.set(
      THREE.MathUtils.damp(camera.position.x, cameraGoal.position.x, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(camera.position.y, cameraGoal.position.y, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(camera.position.z, cameraGoal.position.z, CAMERA_DAMP_LAMBDA, dt),
    );
    controls.target.set(
      THREE.MathUtils.damp(controls.target.x, cameraGoal.target.x, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(controls.target.y, cameraGoal.target.y, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(controls.target.z, cameraGoal.target.z, CAMERA_DAMP_LAMBDA, dt),
    );
    const posError = camera.position.distanceTo(cameraGoal.position);
    const targetError = controls.target.distanceTo(cameraGoal.target);
    if (posError < 0.008 && targetError < 0.006) {
      camera.position.copy(cameraGoal.position);
      controls.target.copy(cameraGoal.target);
      cameraGoal = null;
      return false;
    }
    return true;
  };

  /** Advances pivots toward the pose and blinks indicators; returns true while anything still moves. */
  const animatePose = (seconds: number, now: number): boolean => {
    if (!current || !lastAsset) return false;
    let active = false;
    const poseDt = isSoftwareGl ? Math.max(seconds, 0.22) : seconds;
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node) continue;
      const from = pivotValues.get(pivot.id) ?? 0;
      let value = from;
      if (pivot.role === 'wheel-spin') {
        if (pose.wheelsSpinning) value = (from + poseDt * WHEEL_DEGREES_PER_SECOND) % 360;
        active ||= pose.wheelsSpinning;
      } else {
        const target = pose.pivots[pivot.id] ?? 0;
        const step = reducedMotion.matches ? Infinity : ((pivot.limits[1] - pivot.limits[0]) * poseDt) / PANEL_TRAVEL_SECONDS;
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

  let inRender = false;
  const render = (): void => {
    frameRequest = 0;
    if (disposed) return;
    inRender = true;
    const now = performance.now();
    const seconds = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const gliding = animateCamera(seconds);
    const posing = animatePose(seconds, now);
    const moving = controls.update();
    renderer.render(scene, camera);
    inRender = false;
    if (gliding || moving || posing || settings.autoRotate) {
      scheduleNext(isSoftwareGl ? 60 : 0);
    }
  };
  const requestRender = (): void => {
    if (inRender) return;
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

  const computeCameraGoal = (
    center: THREE.Vector3,
    radius: number,
    direction: readonly [number, number, number],
    distanceMultiplier: number,
  ): { position: THREE.Vector3; target: THREE.Vector3 } => {
    const halfVerticalFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfHorizontalFov = Math.atan(Math.tan(halfVerticalFov) * Math.max(0.5, camera.aspect));
    const limitingFov = Math.min(halfVerticalFov, halfHorizontalFov);
    const rawDistance = (radius / Math.sin(limitingFov)) * distanceMultiplier;
    const distance = THREE.MathUtils.clamp(rawDistance, controls.minDistance * 1.15, controls.maxDistance * 0.75);
    const dir = new THREE.Vector3(direction[0], direction[1], direction[2]);
    if (dir.lengthSq() < 1e-6) dir.set(0.62, 0.32, 0.72);
    dir.normalize();
    const position = center.clone().addScaledVector(dir, distance);
    // Keep camera smoothly above the studio floor plane.
    position.y = Math.max(0.24, position.y);
    return { position, target: center.clone() };
  };

  const moveCameraToGoal = (goal: { position: THREE.Vector3; target: THREE.Vector3 }, instant: boolean): void => {
    if (instant || reducedMotion.matches) {
      cameraGoal = null;
      camera.position.copy(goal.position);
      controls.target.copy(goal.target);
      controls.update();
    } else {
      cameraGoal = goal;
    }
    requestRender();
  };

  const placeCamera = (direction: readonly [number, number, number], instant = false): void => {
    const { center, radius } = boundsCenterAndRadius();
    moveCameraToGoal(computeCameraGoal(center, radius, direction, 1.04), instant);
  };

  const zoomBy = (factor: number): void => {
    cameraGoal = null;
    const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
    const clampedLength = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
    offset.setLength(clampedLength);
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
    (contactShadow.material as THREE.MeshBasicMaterial).opacity = preset.isLight ? 0.42 : 0.68;
    keyLight.intensity = preset.isLight ? 1.18 : 1.38;
    hemiLight.intensity = preset.isLight ? 0.30 : 0.18;
    hemiLight.color.set(preset.isLight ? 0xf2f6ff : 0xd0dfff);
    hemiLight.groundColor.set(preset.isLight ? 0x3b4454 : 0x151922);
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
      const isInitialAsset = lastAsset === null;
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
      if (shouldReframe) placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72], isInitialAsset);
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
    reframe: () => placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72], false),
    setCameraPreset(preset) {
      const entry = CAMERA_PRESETS.find((candidate) => candidate.id === preset);
      if (entry) placeCamera(entry.direction, false);
    },
    focusRegion(target) {
      const goal = computeCameraGoal(
        new THREE.Vector3(target.center[0], target.center[1], target.center[2]),
        Math.max(0.25, target.radius),
        target.direction,
        target.distanceMultiplier ?? 1.15,
      );
      moveCameraToGoal(goal, false);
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
