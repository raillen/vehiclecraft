// Dev-only verification page (not part of the app bundle): renders one preset in a fixed view so the
// geometry can be compared against blueprints. Driven by scripts/capture.mjs and scripts/gauntlet-capture.mjs
// through Chrome + SwiftShader.
// Query: ?preset=car.base&view=side&lod=0&style=realistic-pbr&open=0&w=1200&h=700 (open=1 opens every panel to 85 %;
// open=<pivot id> opens just that pivot fully, e.g. open=headlamps; the interior view opens door.front.left by itself)
// Views: side, front, back, top (orthographic, blueprint-like), three-quarter, rear-three-quarter, interior, cabin, bay, cargo.
// env=studio (default) or env=zebra (striped sky, painted parts as mirrors, to read surface continuity).
// token=<n> is echoed in window.__CAPTURE__.token so the driver never reads the state of the previous page.
// tools=1 renders nothing and only publishes window.__CAPTURE_TOOLS__ (contact sheets, image comparison).
import * as THREE from 'three';
import manifoldWasmUrl from 'manifold-3d/manifold.wasm?url';
import { createStudioAgent } from '../../src/agent/commands';
import { loadSolidKernel } from '../../src/generators/shared/solid';
import type { AssetResult, NamedPivot } from '../../src/model/assets/contract';
import { findPreset } from '../../src/model/presets';
import { buildPartsGroup } from '../../src/rendering/adapters/mesh-adapter';
import { createMaterialFactory } from '../../src/rendering/materials/material-factory';
import { bakeAutomotiveStudioEnvironment } from '../../src/rendering/viewport/viewport';
import { createCaptureTools, type CaptureTools } from './capture-tools';
import { applyZebraMirror, createZebraEnvironment } from './zebra';

interface CaptureState {
  readonly ready: boolean;
  readonly error: string | null;
  readonly info: Record<string, unknown>;
  readonly token: string | null;
}

declare global {
  interface Window {
    __CAPTURE__?: CaptureState;
    __CAPTURE_TOOLS__?: CaptureTools;
  }
}

const ENVIRONMENTS = ['studio', 'zebra'] as const;

const params = new URLSearchParams(window.location.search);
const presetId = params.get('preset') ?? 'car.base';
const view = params.get('view') ?? 'three-quarter';
const lod = Number(params.get('lod') ?? '0');
const style = params.get('style');
const openParam = params.get('open') ?? '0';
/** The interior view looks in through the driver's door, so it opens that door when nothing else was asked. */
const DRIVER_DOOR_ID = 'door.front.left';
/** null opens every panel to 85 %; a list opens exactly those pivots fully; an empty list opens nothing. */
const openOnly: readonly string[] | null = openParam === '1' ? null : openParam !== '0' ? [openParam] : view === 'interior' ? [DRIVER_DOOR_ID] : [];
const width = Number(params.get('w') ?? '1200');
const height = Number(params.get('h') ?? '700');
const patch = params.get('patch');
const environmentParam = params.get('env') ?? 'studio';
const token = params.get('token');
const toolsOnly = params.get('tools') === '1';
/** Comma-separated part ids (or id prefixes ending in *) to hide, for isolating a defect. */
const hidden = (params.get('hide') ?? '').split(',').filter(Boolean);
/** Free camera (eye=x,y,z&at=x,y,z) for the perspective views, to aim at one seam. */
const vector = (key: string): THREE.Vector3 | null => {
  const values = (params.get(key) ?? '').split(',').map(Number);
  return values.length === 3 && values.every(Number.isFinite) ? new THREE.Vector3().fromArray(values) : null;
};
const eyeOverride = vector('eye');
const atOverride = vector('at');

function fail(message: string): void {
  window.__CAPTURE__ = { ready: true, error: message, info: {}, token };
}

/**
 * Builds the preset recipe by hand instead of dispatching preset.apply: that command refuses presets still
 * calibrating (car.fusca, car.gol-bolinha...), and the gauntlet has to see them. Same recipe as recipeFromPreset.
 */
function buildAsset(): AssetResult | null {
  const preset = findPreset(presetId);
  if (!preset) {
    fail(`Preset desconhecido: ${presetId}. Use um id de src/model/presets.ts.`);
    return null;
  }
  const agent = createStudioAgent();
  const created = agent.registry.dispatch('recipe.create', { familyId: preset.familyId, seed: preset.seed, lod });
  if (!created.ok) {
    fail(`recipe.create: ${JSON.stringify(created.diagnostics)}`);
    return null;
  }
  const base = agent.getSnapshot().recipe;
  const overrides = patch ? (JSON.parse(patch) as Record<string, unknown>) : {};
  const next = { ...base, lod, style: style ?? preset.style, presetId: preset.id, parameters: { ...base.parameters, ...preset.parameters, ...overrides } };
  const imported = agent.registry.dispatch('recipe.import', { json: JSON.stringify(next) });
  if (!imported.ok) {
    fail(`recipe.import: ${JSON.stringify(imported.diagnostics)}`);
    return null;
  }
  return agent.getSnapshot().asset;
}

function openPanels(pivots: readonly NamedPivot[], nodes: ReadonlyMap<string, THREE.Object3D>): void {
  for (const pivot of pivots) {
    if (pivot.role === 'wheel-spin' || pivot.role === 'wheel-steer') continue;
    const node = nodes.get(pivot.id);
    if (!node || (openOnly !== null && !openOnly.includes(pivot.id))) continue;
    const value = pivot.limits[1] * (openOnly === null ? 0.85 : 1);
    const axis = new THREE.Vector3(...pivot.axis).normalize();
    if (pivot.kind === 'rotation') node.quaternion.setFromAxisAngle(axis, THREE.MathUtils.degToRad(value));
    else node.position.addScaledVector(axis, value);
  }
}

function placeCamera(box: THREE.Box3, asset: AssetResult): THREE.Camera {
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const aspect = width / height;
  const ortho = (horizontal: number, vertical: number): THREE.OrthographicCamera => {
    const margin = 1.08;
    let halfW = (horizontal * margin) / 2;
    let halfH = (vertical * margin) / 2;
    if (halfW / halfH > aspect) halfH = halfW / aspect;
    else halfW = halfH * aspect;
    return new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.01, 100);
  };
  if (view === 'side') {
    const camera = ortho(size.z, size.y);
    camera.position.set(center.x + 20, center.y, center.z);
    camera.lookAt(center.x, center.y, center.z);
    return camera;
  }
  if (view === 'front' || view === 'back') {
    const camera = ortho(size.x, size.y);
    camera.position.set(center.x, center.y, center.z + (view === 'front' ? 20 : -20));
    camera.lookAt(center);
    return camera;
  }
  if (view === 'top') {
    const camera = ortho(size.x, size.z);
    camera.position.set(center.x, center.y + 20, center.z);
    camera.up.set(1, 0, 0);
    camera.lookAt(center);
    return camera;
  }
  const camera = new THREE.PerspectiveCamera(view === 'cabin' ? 70 : 32, aspect, 0.02, 100);
  if (eyeOverride && atOverride) {
    camera.position.copy(eyeOverride);
    camera.lookAt(atOverride);
    return camera;
  }
  if (view === 'interior' || view === 'cabin') {
    // Driver eye point from the seating sockets when present; otherwise a rough estimate.
    const seat = asset.metadata.sockets.find((socket) => socket.id === 'seat.front.left') ?? asset.metadata.sockets.find((socket) => socket.consumer === 'seating');
    // Eye point: ~0,9 m above the seat base and slightly behind its center (SAE eyellipse sits ~0,65 m over the H-point).
    const eye = seat ? new THREE.Vector3(seat.position[0], seat.position[1] + 0.9, seat.position[2] - 0.12) : new THREE.Vector3(0.36, 1.12, -0.2);
    if (view === 'cabin') {
      camera.position.copy(eye);
      camera.lookAt(eye.x * 0.4, eye.y - 0.32, eye.z + 2);
    } else {
      // Looking in through the open driver door.
      camera.position.set(center.x + size.x * 1.25, eye.y + 0.12, eye.z + 0.15);
      camera.lookAt(0, eye.y - 0.32, eye.z + 0.45);
    }
    return camera;
  }
  if (view === 'bay' || view === 'cargo') {
    // Close, high look into the engine bay or the cargo opening, for hunting see-through gaps.
    const front = view === 'bay';
    const target = new THREE.Vector3(0, box.min.y + size.y * 0.45, front ? box.max.z - size.z * 0.2 : box.min.z + size.z * 0.16);
    camera.position.set(size.x * 1.05, box.min.y + size.y * 2.1, target.z + (front ? 1.7 : -1.7));
    camera.lookAt(target);
    return camera;
  }
  const direction = view === 'rear-three-quarter' ? new THREE.Vector3(0.62, 0.3, -0.72) : new THREE.Vector3(0.62, 0.3, 0.72);
  const radius = size.length() / 2;
  const distance = (radius / Math.sin(THREE.MathUtils.degToRad(16))) * 0.66;
  camera.position.copy(center).addScaledVector(direction.normalize(), distance);
  camera.lookAt(center);
  return camera;
}

function render(): void {
  if (!(ENVIRONMENTS as readonly string[]).includes(environmentParam)) {
    fail(`env desconhecido: ${environmentParam}. Use ${ENVIRONMENTS.join(' ou ')}.`);
    return;
  }
  const isZebra = environmentParam === 'zebra';
  const asset = buildAsset();
  if (!asset) return;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  // The zebra keeps its stripes pure white and black: no tone curve and no direct light, only the reflected sky.
  renderer.toneMapping = isZebra ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9eef3');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = isZebra ? createZebraEnvironment(pmrem) : bakeAutomotiveStudioEnvironment(pmrem);
  if (!isZebra) {
    const key = new THREE.DirectionalLight(0xfff8f0, 1.18);
    key.position.set(4.4, 6.6, 4.6);
    const rim = new THREE.DirectionalLight(0xcbe2ff, 0.58);
    rim.position.set(-4, 3.2, -4.4);
    scene.add(key, rim, new THREE.HemisphereLight(0xf2f6ff, 0x3b4454, 0.3));
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.002;
  if (view !== 'top') scene.add(floor);

  const materials = createMaterialFactory();
  const group = buildPartsGroup(asset.parts, asset.recipe.style, materials, asset.metadata.pivots);
  const mirroredParts = isZebra ? applyZebraMirror(asset.parts, group.parts) : 0;
  for (const [partId, mesh] of group.parts) {
    if (hidden.some((rule) => (rule.endsWith('*') ? partId.startsWith(rule.slice(0, -1)) : partId === rule))) mesh.visible = false;
  }
  openPanels(asset.metadata.pivots, group.pivots);
  scene.add(group.root);
  const box = new THREE.Box3().setFromObject(group.root);
  const camera = placeCamera(box, asset);
  renderer.render(scene, camera);
  const counts = asset.parts.reduce((sum, part) => sum + part.mesh.indices.length / 3, 0);
  window.__CAPTURE__ = {
    ready: true,
    error: null,
    token,
    info: {
      preset: presetId,
      view,
      lod,
      style: asset.recipe.style,
      environment: environmentParam,
      mirroredParts,
      triangles: counts,
      parts: asset.parts.length,
      dimensions: asset.metadata.dimensions,
      diagnostics: asset.diagnostics.map((d) => `${d.severity}:${d.code}`),
    },
  };
}

async function main(): Promise<void> {
  window.__CAPTURE_TOOLS__ = createCaptureTools();
  if (toolsOnly) {
    window.__CAPTURE__ = { ready: true, error: null, info: {}, token };
    return;
  }
  await loadSolidKernel(manifoldWasmUrl);
  render();
}

main().catch((error: unknown) => fail(error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)));
