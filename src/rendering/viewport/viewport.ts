// Interactive WebGL viewport. Pure consumer of AssetResult; never generates geometry itself.
// Automotive studio cyclorama + high-contrast lightbox PMREM environment (inspired by gokayfem/glsl-studies),
// smooth damped camera focusing on edited regions, contact shadow, and 3-point rig.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AssetMetadata, AssetResult, NamedPivot, VectorTuple } from '../../model/assets/contract';
import { deriveEngineSoundProfile } from '../../model/powertrain/engine-sound-profile';
import { bodyAttitudeSpecOf, LEVEL_BODY_ATTITUDE, stepBodyAttitude, wheelTravelSharesOf, type BodyAttitude, type BodyAttitudeSpec } from '../../model/play/body-attitude';
import { chaseView, startChase, updateChase, type ChaseCar, type ChaseState } from '../../model/play/chase-camera';
import type { DriveTelemetry } from '../../model/play/drive-dynamics';
import { GRAVITY_METERS_PER_SECOND_SQUARED } from '../../model/physics/suspension';
import {
  AT_REST_DRIVE_TELEMETRY,
  driveBodyOf,
  FORWARD_VECTORS,
  forwardSpeed,
  groundHeightAtAxles,
  NO_DRIVE_INPUT,
  PHYSICS_STEP,
  stepDrive,
  type DriveBody,
  type DriveInput,
  type DriveState,
} from '../../model/play/drive-physics';
import { surfaceAt } from '../../model/play/track';
import {
  CIRCUIT_SAMPLE_COUNT,
  CIRCUIT_START,
  CIRCUIT_WALLS,
  circuitSampleDelta,
  nearestCircuitSampleIndex,
} from '../../model/play/circuit';
import { clipTime, isLightOn, REST_POSE, sampleTrack, type VehiclePose } from '../../model/pose';
import {
  CAMERA_PRESETS,
  DEFAULT_VIEWPORT_SETTINGS,
  VIEWPORT_BACKGROUNDS,
  type CameraPresetId,
  type CameraProjectionMode,
  type NavigationToolMode,
  type ViewportSettings,
} from '../../model/settings';
import { buildPartsGroup, disposeGroupGeometry, type PartsGroup } from '../adapters/mesh-adapter';
import { createEngineSoundPlayer } from '../audio/engine-sound-player';
import { createMaterialFactory } from '../materials/material-factory';
import { buildDynoScene, type DynoScene } from '../play/dyno-scene';
import { buildCircuitScene } from '../play/circuit-scene';
import type { TrackScene } from '../play/track-scene';

export interface CameraFocusTarget {
  readonly center: VectorTuple;
  readonly radius: number;
  readonly direction: VectorTuple;
  readonly distanceMultiplier?: number;
}

export type CompassCardinal = 'N' | 'E' | 'S' | 'W';

export interface ScreenProjection {
  /** Pixel position relative to the canvas container's top-left corner. */
  readonly x: number;
  readonly y: number;
  /** In front of the camera, on screen, with the normal facing the camera. */
  readonly isVisible: boolean;
}

export type ProjectAnchor = (anchor: VectorTuple, normal: VectorTuple) => ScreenProjection;

export interface ViewportFrameSize {
  readonly width: number;
  readonly height: number;
}

/** Called after a render in which the camera (or its speed) changed, with a projector for world anchors. */
export type ViewportFrameCallback = (projectAnchor: ProjectAnchor, viewportSize: ViewportFrameSize, isCameraMovingFast: boolean) => void;

/** What the driving HUD shows, read from the real drive state; a field is null when the car has no dynamics to report it. */
export interface DriveHudState {
  readonly speedKilometersPerHour: number;
  readonly reversing: boolean;
  readonly revolutionsPerMinute: number | null;
  readonly redlineRevolutionsPerMinute: number | null;
  /** 0-based, as in the drive state; the HUD shows it plus one. */
  readonly gearIndex: number | null;
  readonly gearCount: number | null;
  /** 0 = no grip used, 1 = at the friction limit; may exceed 1 while sliding (the drive model caps it at 4). */
  readonly gripUtilization: number | null;
  readonly slipping: boolean;
  /** Circuit position (metres) and heading (radians, as in the drive state), for the minimap. */
  readonly xMeters: number;
  readonly zMeters: number;
  readonly headingRadians: number;
  /** Accelerations of the last step in g: lateral positive to the left, longitudinal positive forward. Null in the arcade model. */
  readonly lateralAccelerationG: number | null;
  readonly longitudinalAccelerationG: number | null;
  /** Angle between where the car points and where it travels, in degrees (0 below walking pace). */
  readonly sideslipDegrees: number;
  /** Per-wheel grip, torque split and assists; null in the arcade model. */
  readonly telemetry: DriveTelemetry | null;
  /** The body lean the car is drawn with (ADR-29); null when the car does not lean. */
  readonly suspension: DriveHudSuspension | null;
  /** Current lap of the Pirulito circuit (1-based); 1 before the first crossing completes a lap. */
  readonly lapNumber: number;
  /** Duration of the lap just finished, in seconds; null until the first crossing. */
  readonly lastLapSeconds: number | null;
  /** Best completed lap of this run, in seconds; null until one lap is finished. */
  readonly bestLapSeconds: number | null;
}

/** Roll and pitch in degrees (roll positive raises the left side, pitch positive lowers the nose) and the travel used per wheel (DE, DD, TE, TD). */
export interface DriveHudSuspension {
  readonly rollDegrees: number;
  readonly pitchDegrees: number;
  readonly wheelTravelShares: readonly [number, number, number, number];
}

/** One frame of a dynamometer run: the driven wheels turn by `wheelAngleRadians` and the rollers run at `rollerSpeedKilometersPerHour`. */
export interface DynoPlaybackFrame {
  readonly wheelAngleRadians: number;
  readonly rollerSpeedKilometersPerHour: number;
  /** The engine speed of the run at this frame; the engine sound follows it with the pedal to the floor. */
  readonly revolutionsPerMinute: number;
  /** 1-based; a change of it is a gear change and cuts the ignition for a moment in the sound. */
  readonly gearNumber: number;
}

export interface ViewportController {
  setAsset(asset: AssetResult, reframe: boolean): void;
  /** Registers the per-frame projection callback (null clears it); fires only when the camera moved. */
  onFrame(callback: ViewportFrameCallback | null): void;
  /** Subtle accent tint on the given parts; an empty list restores every material. */
  setHighlightedParts(partIds: readonly string[]): void;
  /** Moves panels and wheels toward the pose and switches light emitters (ADR-09). */
  setPose(pose: VehiclePose): void;
  applySettings(settings: ViewportSettings): void;
  setVisible(visible: boolean): void;
  zoomIn(): void;
  zoomOut(): void;
  reframe(): void;
  setCameraPreset(preset: CameraPresetId): void;
  focusCardinal(cardinal: CompassCardinal): void;
  /** Notifies camera azimuth in radians whenever the camera moves. */
  onAzimuthChange(listener: (radians: number) => void): () => void;
  /** Renders and captures a PNG blob in the same turn without global preserveDrawingBuffer. */
  captureSnapshot(): Promise<Blob | null>;
  /** Smoothly glides and zooms the camera toward the edited vehicle region. */
  focusRegion(target: CameraFocusTarget): void;
  /** Keys held while driving on the circuit. */
  setDriveInput(input: DriveInput): void;
  /** Spins the driven wheels and rollers of the dynamometer room; null puts everything back at rest. No effect outside the room. */
  setDynoPlayback(frame: DynoPlaybackFrame | null): void;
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
/** Camera speed above which overlay points hide while the user orbits fast, in meters per second. */
const FAST_CAMERA_METERS_PER_SECOND = 3.5;
/** Inspection highlight: the studio accent (#14b8a6 in the dark theme) mixed into each part's emissive. */
const HIGHLIGHT_EMISSIVE_COLOR = 0x14b8a6;
const HIGHLIGHT_EMISSIVE_MIX = 0.32;
const HIGHLIGHT_MINIMUM_EMISSIVE_INTENSITY = 0.2;
const WHEEL_DEGREES_PER_SECOND = 720;
const BLINK_PERIOD_MS = 800;
const CAMERA_DAMP_LAMBDA = 7.4;
/** Chase view in the vehicle's own frame: [left, up, forward]. */
const CHASE_VIEW: VectorTuple = [0.38, 0.5, -0.78];
/** The camera turns this much later than the car, so the flank shows and the curve reads. */
const CHASE_LAG_SECONDS = 0.6;

const KILOMETERS_PER_HOUR_PER_METER_PER_SECOND = 3.6;
const REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND = -0.1;
/** Below walking pace the direction of travel is noise, so the HUD reads no sideslip. */
const SIDESLIP_MINIMUM_SPEED_METERS_PER_SECOND = 1;
/** Dynamometer room camera: direction from the car and how far back, so the rollers under the driven wheels read. */
const DYNO_CAMERA_DIRECTION: VectorTuple = [0.95, 0.24, 0.46];
const DYNO_CAMERA_DISTANCE_MULTIPLIER = 1.3;
/** The car sits above the middle of the screen: the results chart takes the bottom, so the camera looks this share of the radius lower. */
const DYNO_CAMERA_LOOK_DROP_RADIUS_FRACTION = 0.34;

/** Everything the HUD needs from one drive step; cars without dynamics (arcade model) report only the speed. */
function driveHudStateOf(state: DriveState, body: DriveBody, physics: AssetMetadata['physics'], attitude: BodyAttitude, attitudeSpec: BodyAttitudeSpec | null): DriveHudState {
  const signedSpeed = forwardSpeed(state);
  const speedKilometersPerHour = Math.abs(signedSpeed) * KILOMETERS_PER_HOUR_PER_METER_PER_SECOND;
  const reversing = signedSpeed < REVERSE_SPEED_THRESHOLD_METERS_PER_SECOND;
  // Left of the car is (cos h, −sin h), the convention of the steering.
  const sideSpeed = state.vx * Math.cos(state.heading) - state.vz * Math.sin(state.heading);
  const position = {
    xMeters: state.x,
    zMeters: state.z,
    headingRadians: state.heading,
    sideslipDegrees: Math.hypot(state.vx, state.vz) < SIDESLIP_MINIMUM_SPEED_METERS_PER_SECOND ? 0 : THREE.MathUtils.radToDeg(Math.atan2(Math.abs(sideSpeed), Math.abs(signedSpeed))),
  };
  if (!body.dynamics || !physics) {
    return { speedKilometersPerHour, reversing, revolutionsPerMinute: null, redlineRevolutionsPerMinute: null, gearIndex: null, gearCount: null, gripUtilization: null, slipping: false, lapNumber: 1, lastLapSeconds: null, bestLapSeconds: null, ...position, lateralAccelerationG: null, longitudinalAccelerationG: null, telemetry: null, suspension: null };
  }
  return {
    ...position,
    lateralAccelerationG: state.previousLateralAccelerationMetersPerSecondSquared / GRAVITY_METERS_PER_SECOND_SQUARED,
    longitudinalAccelerationG: state.previousLongitudinalAccelerationMetersPerSecondSquared / GRAVITY_METERS_PER_SECOND_SQUARED,
    telemetry: state.telemetry,
    speedKilometersPerHour,
    reversing,
    revolutionsPerMinute: state.engineRevolutionsPerMinute,
    redlineRevolutionsPerMinute: physics.engine.redlineRevolutionsPerMinute,
    gearIndex: state.gearIndex,
    gearCount: physics.gearing.gearRatios.length,
    gripUtilization: state.gripUtilization,
    slipping: state.slipping,
    suspension: attitudeSpec
      ? { rollDegrees: THREE.MathUtils.radToDeg(attitude.rollRadians), pitchDegrees: THREE.MathUtils.radToDeg(attitude.pitchRadians), wheelTravelShares: wheelTravelSharesOf(attitude, attitudeSpec) }
      : null,
    lapNumber: 1,
    lastLapSeconds: null,
    bestLapSeconds: null,
  };
}

/** The `wheel-spin` pivots of the axle(s) the engine drives: the ones that turn on the rollers. Front is the end towards the forward axis. */
function drivenWheelPivotIdentifiers(metadata: AssetMetadata): ReadonlySet<string> {
  const wheels = metadata.pivots.filter((pivot) => pivot.role === 'wheel-spin');
  const drivenAxles = metadata.physics?.drivenAxles ?? 'rear';
  if (drivenAxles === 'all') return new Set(wheels.map((pivot) => pivot.id));
  const [forwardX, forwardZ] = FORWARD_VECTORS[metadata.axes.forward];
  const longitudinalOf = (pivot: NamedPivot): number => pivot.origin[0] * forwardX + pivot.origin[2] * forwardZ;
  const positions = wheels.map(longitudinalOf);
  const middle = (Math.min(...positions) + Math.max(...positions)) / 2;
  const wantsFront = drivenAxles === 'front';
  return new Set(wheels.filter((pivot) => longitudinalOf(pivot) > middle === wantsFront).map((pivot) => pivot.id));
}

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

export function createViewport(container: HTMLElement, onClipEnd: () => void = () => undefined, onDriveHud: (state: DriveHudState) => void = () => undefined): ViewportController {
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
  /** Size in meters of one grid cell (16 m over 64 divisions). */
  const GRID_CELL = 16 / 64;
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
  const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 200);
  let activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera = camera;
  const controls = new OrbitControls<THREE.PerspectiveCamera | THREE.OrthographicCamera>(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.55;
  controls.maxDistance = 30;
  controls.minZoom = 0.08;
  controls.maxZoom = 8;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 0.7, 0);

  const CARDINAL_DIRECTIONS: Readonly<Record<CompassCardinal, readonly [number, number, number]>> = {
    N: [0, 0.12, 1],
    E: [1, 0.1, 0],
    S: [0, 0.15, -1],
    W: [-1, 0.1, 0],
  };

  const azimuthListeners = new Set<(radians: number) => void>();
  let lastAzimuth = Number.NaN;
  const currentAzimuth = (): number =>
    Math.atan2(activeCamera.position.x - controls.target.x, activeCamera.position.z - controls.target.z);
  const emitAzimuth = (): void => {
    const next = currentAzimuth();
    if (!Number.isFinite(next)) return;
    if (!Number.isNaN(lastAzimuth) && Math.abs(next - lastAzimuth) < 1e-4) return;
    lastAzimuth = next;
    for (const listener of azimuthListeners) listener(next);
  };

  const applyNavigationTool = (tool: NavigationToolMode): void => {
    if (tool === 'pan') {
      controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
      controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
      renderer.domElement.setAttribute(
        'aria-label',
        'Visualização 3D do veículo. Arraste para mover, role para aproximar, botão direito para orbitar.',
      );
    } else {
      controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      renderer.domElement.setAttribute(
        'aria-label',
        'Visualização 3D do veículo. Arraste para orbitar, role para aproximar, botão direito para mover.',
      );
    }
  };

  const applyProjection = (projection: CameraProjectionMode, forcePerspective = false): void => {
    const desired = forcePerspective || projection === 'perspective' ? camera : orthoCamera;
    if (desired === activeCamera) return;
    cameraGoal = null;
    if (desired === orthoCamera) {
      const distance = Math.max(controls.minDistance, camera.position.distanceTo(controls.target));
      const halfHeight = Math.max(0.05, distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      orthoCamera.position.copy(camera.position);
      orthoCamera.quaternion.copy(camera.quaternion);
      orthoCamera.zoom = THREE.MathUtils.clamp(1 / halfHeight, controls.minZoom, controls.maxZoom);
      orthoCamera.updateProjectionMatrix();
    } else {
      const halfHeight = 1 / Math.max(controls.minZoom, orthoCamera.zoom);
      const distance = THREE.MathUtils.clamp(
        halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
        controls.minDistance,
        controls.maxDistance,
      );
      const dir = orthoCamera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 1e-6) dir.set(0.62, 0.32, 0.72);
      else dir.normalize();
      camera.position.copy(controls.target).addScaledVector(dir, distance);
      camera.updateProjectionMatrix();
    }
    activeCamera = desired;
    controls.object = activeCamera;
    controls.update();
    forceFrameNotification = true;
    emitAzimuth();
  };

  const maxAnisotropy = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const materials = createMaterialFactory({ maxAnisotropy });
  let current: PartsGroup | null = null;
  let pose: VehiclePose = REST_POSE;
  /** Seconds of the current clip already played (null when none plays) and when that was last counted. */
  let clipSeconds: number | null = null;
  let clipTick = 0;
  /** Camera following a clip that moves the vehicle: where the car was last frame and the view to give back. */
  let follow: { center: THREE.Vector3; heading: number; from: { position: THREE.Vector3; target: THREE.Vector3; zoom?: number }; userMoved: boolean } | null = null;
  /** Driving on the circuit; null in the studio. */
  let play: {
    scene: TrackScene;
    state: DriveState;
    attitude: BodyAttitude;
    chase: ChaseState;
    tick: number;
    pending: number;
    wheelAngle: number;
    from: { position: THREE.Vector3; target: THREE.Vector3 };
    /** Lap tracking on the Pirulito circuit: accumulated centreline samples since the last start-line crossing. */
    lapNumber: number;
    previousSampleIndex: number;
    accumulatedSamples: number;
    lapStartedAtMs: number;
    lastLapSeconds: number | null;
    bestLapSeconds: number | null;
  } | null = null;
  /** In the dynamometer room; null in the studio and on the circuit. `drivenWheels` are the wheel-spin pivots the playback turns. */
  let dyno: { scene: DynoScene; drivenWheels: ReadonlySet<string>; from: { position: THREE.Vector3; target: THREE.Vector3 } } | null = null;
  let dynoFrame: DynoPlaybackFrame | null = null;
  /** The engine sound of the circuit and of the dynamometer room; silent anywhere else. */
  const engineSound = createEngineSoundPlayer();
  const previousSoundCameraPosition = new THREE.Vector3();
  let hasPreviousSoundCameraPosition = false;
  /** World position of the car's exhaust tip (its `exhaust` socket), or null when the asset has none mounted. */
  const exhaustSocketWorldPosition = (): THREE.Vector3 | null => {
    const socket = lastAsset?.metadata.sockets.find((candidate) => candidate.kind === 'exhaust');
    if (!socket || !current) return null;
    current.root.updateWorldMatrix(true, false);
    return current.root.localToWorld(new THREE.Vector3(socket.position[0], socket.position[1], socket.position[2]));
  };
  /**
   * Places the exhaust against the camera and returns the Doppler pitch factor for this frame's rpm reading:
   * the source approaching the listener raises the pitch, receding lowers it (ADR-23 spatialisation).
   */
  const applyEngineSoundSpatial = (sourceVelocityX: number, sourceVelocityZ: number, deltaSeconds: number): number => {
    const cameraVelocity = hasPreviousSoundCameraPosition && deltaSeconds > 0
      ? camera.position.clone().sub(previousSoundCameraPosition).divideScalar(deltaSeconds)
      : new THREE.Vector3();
    previousSoundCameraPosition.copy(camera.position);
    hasPreviousSoundCameraPosition = true;
    const socketPosition = exhaustSocketWorldPosition();
    const cameraRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    engineSound.setSpatial(
      socketPosition ? { x: socketPosition.x, y: socketPosition.y, z: socketPosition.z } : null,
      { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      { x: cameraRight.x, y: cameraRight.y, z: cameraRight.z },
    );
    if (!socketPosition) return 1;
    const toListener = camera.position.clone().sub(socketPosition);
    const distance = toListener.length();
    if (distance < 0.01) return 1;
    toListener.divideScalar(distance);
    const closingSpeed = (sourceVelocityX - cameraVelocity.x) * toListener.x + (sourceVelocityZ - cameraVelocity.z) * toListener.z;
    return Math.min(1.13, Math.max(0.88, (343 + closingSpeed) / 343));
  };
  /** Mouse look while driving: drag to look around, it recentres by itself. */
  const look = { yaw: 0, pitch: 0, dragging: false };
  let driveInput: DriveInput = NO_DRIVE_INPUT;
  const shadowHome = new THREE.Vector3();
  const keyHome = keyLight.position.clone();
  scene.add(keyLight.target);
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
  let cameraGoal: { position: THREE.Vector3; target: THREE.Vector3; zoom?: number } | null = null;
  let frameCallback: ViewportFrameCallback | null = null;
  let forceFrameNotification = true;
  let lastNotifiedCameraSignature = '';
  let previousCameraPosition: THREE.Vector3 | null = null;
  let previousCameraSampleMs = 0;
  let cameraIsMovingFast = false;
  /** Cloned highlight materials need the originals back and a dispose; shared factory materials stay untouched. */
  let highlightedParts: { readonly mesh: THREE.Mesh; readonly originalMaterial: THREE.MeshPhysicalMaterial; readonly highlightedMaterial: THREE.MeshPhysicalMaterial }[] = [];
  controls.addEventListener('start', () => {
    cameraGoal = null;
    if (follow) follow.userMoved = true;
  });

  const animateCamera = (seconds: number): boolean => {
    if (!cameraGoal) return false;
    if (reducedMotion.matches) {
      activeCamera.position.copy(cameraGoal.position);
      controls.target.copy(cameraGoal.target);
      if (activeCamera === orthoCamera && cameraGoal.zoom !== undefined) {
        orthoCamera.zoom = cameraGoal.zoom;
        orthoCamera.updateProjectionMatrix();
      }
      cameraGoal = null;
      return false;
    }
    const dt = isSoftwareGl ? Math.max(seconds, 0.16) : seconds;
    activeCamera.position.set(
      THREE.MathUtils.damp(activeCamera.position.x, cameraGoal.position.x, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(activeCamera.position.y, cameraGoal.position.y, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(activeCamera.position.z, cameraGoal.position.z, CAMERA_DAMP_LAMBDA, dt),
    );
    controls.target.set(
      THREE.MathUtils.damp(controls.target.x, cameraGoal.target.x, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(controls.target.y, cameraGoal.target.y, CAMERA_DAMP_LAMBDA, dt),
      THREE.MathUtils.damp(controls.target.z, cameraGoal.target.z, CAMERA_DAMP_LAMBDA, dt),
    );
    if (activeCamera === orthoCamera && cameraGoal.zoom !== undefined) {
      orthoCamera.zoom = THREE.MathUtils.damp(orthoCamera.zoom, cameraGoal.zoom, CAMERA_DAMP_LAMBDA, dt);
      orthoCamera.updateProjectionMatrix();
    }
    const posError = activeCamera.position.distanceTo(cameraGoal.position);
    const targetError = controls.target.distanceTo(cameraGoal.target);
    const zoomError = activeCamera === orthoCamera && cameraGoal.zoom !== undefined ? Math.abs(orthoCamera.zoom - cameraGoal.zoom) : 0;
    if (posError < 0.008 && targetError < 0.006 && zoomError < 0.004) {
      activeCamera.position.copy(cameraGoal.position);
      controls.target.copy(cameraGoal.target);
      if (activeCamera === orthoCamera && cameraGoal.zoom !== undefined) {
        orthoCamera.zoom = cameraGoal.zoom;
        orthoCamera.updateProjectionMatrix();
      }
      cameraGoal = null;
      return false;
    }
    return true;
  };

  const clearHighlightedParts = (): void => {
    for (const highlighted of highlightedParts) {
      highlighted.originalMaterial.wireframe = highlighted.highlightedMaterial.wireframe;
      highlighted.mesh.material = highlighted.originalMaterial;
      highlighted.highlightedMaterial.dispose();
    }
    highlightedParts = [];
  };

  const setHighlightedParts = (partIds: readonly string[]): void => {
    const hadHighlighted = highlightedParts.length > 0;
    clearHighlightedParts();
    if (!current || partIds.length === 0) {
      if (hadHighlighted) requestRender();
      return;
    }
    for (const partId of new Set(partIds)) {
      const mesh = current.parts.get(partId);
      if (!mesh) continue;
      const originalMaterial = mesh.material as THREE.MeshPhysicalMaterial;
      const highlightedMaterial = originalMaterial.clone();
      highlightedMaterial.onBeforeCompile = originalMaterial.onBeforeCompile;
      highlightedMaterial.customProgramCacheKey = originalMaterial.customProgramCacheKey;
      highlightedMaterial.emissive = originalMaterial.emissive.clone().lerp(new THREE.Color(HIGHLIGHT_EMISSIVE_COLOR), HIGHLIGHT_EMISSIVE_MIX);
      highlightedMaterial.emissiveIntensity = Math.max(originalMaterial.emissiveIntensity, HIGHLIGHT_MINIMUM_EMISSIVE_INTENSITY);
      mesh.material = highlightedMaterial;
      highlightedParts.push({ mesh, originalMaterial, highlightedMaterial });
    }
    requestRender();
  };

  const scratchAnchor = new THREE.Vector3();
  const scratchNormal = new THREE.Vector3();
  const scratchCameraDirection = new THREE.Vector3();
  const scratchToAnchor = new THREE.Vector3();
  const scratchProjected = new THREE.Vector3();
  const projectAnchor: ProjectAnchor = (anchor, normal) => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    scratchAnchor.set(anchor[0], anchor[1], anchor[2]);
    scratchNormal.set(normal[0], normal[1], normal[2]);
    // Clips and play mode move the whole car root; anchors live in asset space.
    if (current) {
      scratchAnchor.applyMatrix4(current.root.matrixWorld);
      scratchNormal.transformDirection(current.root.matrixWorld);
    }
    scratchToAnchor.copy(scratchAnchor).sub(activeCamera.position);
    activeCamera.getWorldDirection(scratchCameraDirection);
    scratchProjected.copy(scratchAnchor).project(activeCamera);
    const isBehindCamera =
      activeCamera === orthoCamera ? (scratchProjected.z < -1 || scratchProjected.z > 1) : scratchToAnchor.dot(scratchCameraDirection) <= 0;
    const isFacingAway =
      (activeCamera === orthoCamera ? scratchNormal.dot(scratchCameraDirection) : scratchNormal.dot(scratchToAnchor.normalize())) >= 0;
    const isOnScreen = scratchProjected.x >= -1 && scratchProjected.x <= 1 && scratchProjected.y >= -1 && scratchProjected.y <= 1;
    return {
      x: (scratchProjected.x * 0.5 + 0.5) * width,
      y: (-scratchProjected.y * 0.5 + 0.5) * height,
      isVisible: !isBehindCamera && !isFacingAway && isOnScreen,
    };
  };

  const cameraSignature = (): string =>
    [
      activeCamera === orthoCamera ? `ortho:${orthoCamera.zoom.toFixed(4)}` : `persp:${camera.fov.toFixed(3)}:${camera.aspect.toFixed(5)}`,
      activeCamera.position.x.toFixed(5), activeCamera.position.y.toFixed(5), activeCamera.position.z.toFixed(5),
      activeCamera.quaternion.x.toFixed(5), activeCamera.quaternion.y.toFixed(5), activeCamera.quaternion.z.toFixed(5), activeCamera.quaternion.w.toFixed(5),
      container.clientWidth, container.clientHeight,
      cameraIsMovingFast ? 'fast' : 'steady', current?.root.matrixWorld.elements.map((value) => value.toFixed(4)).join(',') ?? '',
    ].join('|');

  const notifyFrameCallback = (): void => {
    if (!frameCallback) return;
    const signature = cameraSignature();
    if (!forceFrameNotification && signature === lastNotifiedCameraSignature) return;
    forceFrameNotification = false;
    lastNotifiedCameraSignature = signature;
    frameCallback(projectAnchor, { width: Math.max(1, container.clientWidth), height: Math.max(1, container.clientHeight) }, cameraIsMovingFast);
  };

  const activeClip = () => lastAsset?.metadata.animations.find((candidate) => candidate.name === pose.clip);

  /** Advances pivots toward the pose and blinks indicators; returns true while anything still moves. */
  const animatePose = (seconds: number, now: number): boolean => {
    if (!current || !lastAsset) return false;
    let active = false;
    const poseDt = isSoftwareGl ? Math.max(seconds, 0.22) : seconds;
    const driven = new Set(clipSeconds === null ? [] : activeClip()?.tracks.flatMap((track) => (track.target.kind === 'pivot' ? [track.target.id] : [])));
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node || driven.has(pivot.id) || (play && (pivot.role === 'wheel-spin' || pivot.role === 'wheel-steer'))) continue;
      if (dynoFrame && dyno?.drivenWheels.has(pivot.id)) continue;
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

  /** Moves the camera by what the car moved, never overwriting it: the user can orbit and zoom while it follows. */
  const carryCamera = (center: THREE.Vector3, heading: number): void => {
    if (!follow) return;
    const turn = settings.cameraFollowsHeading ? Math.atan2(Math.sin(heading - follow.heading), Math.cos(heading - follow.heading)) : 0;
    const delta = center.clone().sub(follow.center);
    for (const view of [{ position: activeCamera.position, target: controls.target }, ...(cameraGoal ? [cameraGoal] : [])]) {
      const offset = view.position.clone().sub(view.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn);
      view.target.add(delta);
      view.position.copy(view.target).add(offset);
    }
    follow.center = center;
    follow.heading = heading;
  };

  const startFollow = (): void => {
    const { center, radius } = boundsCenterAndRadius();
    cameraGoal = null;
    follow = {
      center,
      heading: 0,
      from: {
        position: activeCamera.position.clone(),
        target: controls.target.clone(),
        ...(activeCamera === orthoCamera ? { zoom: orthoCamera.zoom } : {}),
      },
      userMoved: false,
    };
    if (!settings.cameraFollowsHeading || !lastAsset) return;
    const [x, z] = FORWARD_VECTORS[lastAsset.metadata.axes.forward];
    const [left, up, ahead] = CHASE_VIEW;
    moveCameraToGoal(computeCameraGoal(center, radius, [left * z + ahead * x, up, ahead * z - left * x], 1.3), false);
  };

  /** Brings the camera home with the car; a user who did not touch it gets the previous view back. */
  const stopFollow = (): void => {
    if (!follow) return;
    carryCamera(boundsCenterAndRadius().center, 0);
    const { from, userMoved } = follow;
    follow = null;
    if (!userMoved) moveCameraToGoal(from, false);
  };

  /** Applies the playing clip over the pose: pivots, lights and, for a moving clip, car, shadows and camera. */
  const animateClip = (now: number): boolean => {
    if (!current || !lastAsset) return false;
    const clip = activeClip();
    current.root.position.set(0, 0, 0);
    let yaw = 0;
    let done = false;
    const loop = clip !== undefined && pose.loops[clip.name] === true;
    if (clip && clipSeconds !== null) {
      // Wall-clock time, so the clip lasts the same on software GL. Reduced motion jumps straight to the end.
      if (!pose.paused) clipSeconds += (now - clipTick) / 1000;
      clipTick = now;
      const position = reducedMotion.matches ? clipTime(clip, Number.MAX_SAFE_INTEGER, false) : clipTime(clip, clipSeconds, loop);
      const { time } = position;
      done = position.done;
      for (const track of clip.tracks) {
        const { target } = track;
        if (target.kind === 'root') {
          if (target.path === 'yaw') yaw = THREE.MathUtils.degToRad(sampleTrack(track, time));
          else current.root.position.set(sampleTrack(track, time, 0), sampleTrack(track, time, 1), sampleTrack(track, time, 2));
        } else if (target.kind === 'pivot') {
          const pivot = lastAsset.metadata.pivots.find((candidate) => candidate.id === target.id);
          const node = current.pivots.get(target.id);
          if (!pivot || !node) continue;
          const value = sampleTrack(track, time);
          // Kept as the pivot's value, so stopping eases back to the pose instead of snapping.
          pivotValues.set(pivot.id, value);
          applyPivot(node, pivot, value, restPositions.get(pivot.id) ?? node.position);
        } else {
          const on = sampleTrack(track, time) > 0.5;
          for (const partId of lastAsset.metadata.lightChannels.find((channel) => channel.id === target.id)?.partIds ?? []) {
            const mesh = current.parts.get(partId);
            if (mesh) mesh.visible = on;
          }
        }
      }
    }
    current.root.rotation.y = yaw;
    // The studio floor travels with the car so a long route never leaves it; the grid moves in whole cells to not slide.
    const { x: carX, z: carZ } = current.root.position;
    floor.position.set(carX, floor.position.y, carZ);
    grid.position.set(Math.round(carX / GRID_CELL) * GRID_CELL, grid.position.y, Math.round(carZ / GRID_CELL) * GRID_CELL);
    contactShadow.position.copy(shadowHome).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(current.root.position);
    contactShadow.rotation.z = yaw;
    keyLight.position.copy(keyHome).add(current.root.position);
    keyLight.target.position.copy(current.root.position);
    if (!clip || clipSeconds === null) return false;
    if (follow) {
      const { center } = boundsCenterAndRadius();
      const turn = clip.tracks.find((track) => track.target.kind === 'root' && track.target.path === 'yaw');
      const late = turn && !done ? THREE.MathUtils.degToRad(sampleTrack(turn, clipTime(clip, Math.max(0, clipSeconds - CHASE_LAG_SECONDS), loop).time)) : yaw;
      carryCamera(center.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(current.root.position), late);
    }
    if (!done) {
      const duration = Math.max(0, ...clip.tracks.map((track) => track.times[track.times.length - 1] ?? 0));
      // A paused or held clip needs no more frames; the camera asks for its own when the user drags.
      return !pose.paused && (loop || clip.loop || clipSeconds < duration);
    }
    clipSeconds = null;
    stopFollow();
    onClipEnd();
    // One more frame to park the car (nothing else would schedule it).
    return true;
  };

  // The body is rebuilt only when the asset changes: the dynamics validate the whole physics summary, too much for every frame.
  const driveBodies = new WeakMap<AssetMetadata, DriveBody>();
  const driveBodyFor = (metadata: AssetMetadata): DriveBody => {
    const known = driveBodies.get(metadata);
    if (known) return known;
    const created = driveBodyOf(metadata);
    driveBodies.set(metadata, created);
    return created;
  };
  const attitudeSpecs = new WeakMap<AssetMetadata, BodyAttitudeSpec | null>();
  const attitudeSpecFor = (metadata: AssetMetadata, body: DriveBody): BodyAttitudeSpec | null => {
    if (attitudeSpecs.has(metadata)) return attitudeSpecs.get(metadata) ?? null;
    const created = metadata.physics && body.dynamics ? bodyAttitudeSpecOf(metadata.physics, body.dynamics) : null;
    attitudeSpecs.set(metadata, created);
    return created;
  };

  /**
   * Where the body rolls and pitches about, in the asset's frame: on the ground under the center of mass. The physics summary is at scale 1,
   * the asset is not, so the center of mass scales by the wheelbase the asset actually has.
   */
  const springPivotOf = (metadata: AssetMetadata, body: DriveBody): THREE.Vector3 => {
    const physics = metadata.physics;
    if (!physics) return new THREE.Vector3();
    const scale = body.wheelbase / physics.wheelbaseMeters;
    return new THREE.Vector3(physics.centerOfMassMeters[0] * scale, metadata.bounds.min[1], physics.centerOfMassMeters[2] * scale);
  };

  /** Roll about the car's forward axis (left side up when positive), then pitch about its left axis (nose down when positive). */
  const bodyTiltOf = (attitude: BodyAttitude, fx: number, fz: number): THREE.Quaternion =>
    new THREE.Quaternion()
      .setFromAxisAngle(new THREE.Vector3(fx, 0, fz), attitude.rollRadians)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(fz, 0, -fx), attitude.pitchRadians));

  /** Runs the physics in fixed steps up to `now` and puts car, wheels, shadows and camera where they belong. */
  const animatePlay = (now: number): boolean => {
    if (!play || !current || !lastAsset) return false;
    // The pause menu freezes the car where it is; the frame already on screen stays.
    if (settings.drivePaused) {
      play.tick = now;
      engineSound.silence();
      return false;
    }
    const body = driveBodyFor(lastAsset.metadata);
    const attitudeSpec = attitudeSpecFor(lastAsset.metadata, body);
    // Up to a quarter second per frame, so slow machines still drive in real time.
    const elapsed = Math.min(0.25, (now - play.tick) / 1000);
    play.pending += elapsed;
    play.tick = now;
    for (; play.pending >= PHYSICS_STEP; play.pending -= PHYSICS_STEP) {
      play.state = stepDrive({ state: play.state, input: driveInput, body, walls: CIRCUIT_WALLS, drivingStyle: settings.drivingStyle });
      play.wheelAngle += forwardSpeed(play.state) * PHYSICS_STEP;
      if (attitudeSpec) {
        const { previousLateralAccelerationMetersPerSecondSquared: lateral, previousLongitudinalAccelerationMetersPerSecondSquared: longitudinal } = play.state;
        play.attitude = stepBodyAttitude(play.attitude, attitudeSpec, lateral, longitudinal, PHYSICS_STEP);
      }
    }
    // Cars on the arcade model have no engine speed to follow, so they stay silent.
    if (body.dynamics) {
      const dopplerFactor = applyEngineSoundSpatial(play.state.vx, play.state.vz, elapsed);
      engineSound.update(
        {
          revolutionsPerMinute: play.state.engineRevolutionsPerMinute * dopplerFactor,
          isThrottlePressed: driveInput.throttle,
          gearIndex: play.state.gearIndex,
          isEnabled: settings.engineSoundEnabled,
          volume: settings.engineSoundVolume,
        },
        elapsed,
      );
    }
    const aheadSpeedMetersPerSecond = forwardSpeed(play.state);
    const sideSpeedMetersPerSecond = play.state.vx * Math.cos(play.state.heading) - play.state.vz * Math.sin(play.state.heading);
    const slipAngleRadians = Math.atan2(Math.abs(sideSpeedMetersPerSecond), Math.max(1, Math.abs(aheadSpeedMetersPerSecond)));
    engineSound.updateTireBrake({
      speedMetersPerSecond: Math.abs(aheadSpeedMetersPerSecond),
      slipSeverity: Math.min(
        1,
        Math.max(0, (play.state.gripUtilization - 1) / 0.8, (slipAngleRadians - 0.06) / 0.3) + (driveInput.handbrake ? 0.45 : 0),
      ),
      brakePressure: Math.max(driveInput.brake && aheadSpeedMetersPerSecond > 0.3 ? 1 : 0, driveInput.handbrake ? 0.7 : 0),
      surface: surfaceAt(play.state.x, play.state.z).kind === 'grass' ? 'grass' : surfaceAt(play.state.x, play.state.z).kind === 'sidewalk' ? 'curb' : 'asphalt',
      volume: settings.engineSoundEnabled ? settings.engineSoundVolume : 0,
    });
    const { x, z, heading, steer } = play.state;
    const ground = groundHeightAtAxles(x, z, heading, body.wheelbase);
    const [fx, fz] = FORWARD_VECTORS[lastAsset.metadata.axes.forward];
    const yaw = heading - Math.atan2(fx, fz);
    const { min, max } = lastAsset.metadata.bounds;
    // Yaw, then pitch about the car's own left axis: nose up on the way onto a bump.
    current.root.quaternion
      .setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(fz, 0, -fx), -Math.atan(ground.slope)));
    // The physics tracks the middle of the car; the asset origin may be elsewhere (pivot modes).
    const middle = new THREE.Vector3((min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2).applyQuaternion(current.root.quaternion);
    current.root.position.set(x - middle.x, ground.heightMeters - middle.y, z - middle.z);
    // The body leans on its springs about a point on the ground; the wheels take the opposite turn, so they stay on the road (ADR-29).
    const springPivot = springPivotOf(lastAsset.metadata, body);
    const tilt = bodyTiltOf(play.attitude, fx, fz);
    const level = current.root.quaternion.clone();
    current.root.quaternion.multiply(tilt);
    current.root.position.add(springPivot.clone().applyQuaternion(level)).sub(springPivot.clone().applyQuaternion(current.root.quaternion));
    const untilt = tilt.clone().invert();
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node || (pivot.role !== 'wheel-spin' && pivot.role !== 'wheel-steer')) continue;
      const degrees = pivot.role === 'wheel-spin'
        ? THREE.MathUtils.radToDeg(play.wheelAngle / Math.max(0.05, pivot.origin[1] - min[1])) % 360
        : THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(steer), pivot.limits[0], pivot.limits[1]);
      pivotValues.set(pivot.id, degrees);
      applyPivot(node, pivot, degrees, restPositions.get(pivot.id) ?? node.position);
      const rest = restPositions.get(pivot.id);
      if (pivot.parentPivotId === null && rest) {
        node.position.copy(rest).sub(springPivot).applyQuaternion(untilt).add(springPivot);
        node.quaternion.premultiply(untilt);
      }
    }
    contactShadow.position.set(x, ground.heightMeters + 0.0015, z);
    contactShadow.rotation.z = yaw;
    keyLight.position.copy(keyHome).add(current.root.position);
    keyLight.target.position.copy(current.root.position);
    if (play.scene.followSun(x, z)) renderer.shadowMap.needsUpdate = true;
    // Lap timing: accumulate centreline samples driven; a full loop of samples closes the lap at the
    // start/finish line (sample 0). Reversing shrinks the accumulator but never below zero, so backing
    // over the line cannot farm laps.
    const currentSampleIndex = nearestCircuitSampleIndex(x, z);
    play.accumulatedSamples = Math.max(0, play.accumulatedSamples + circuitSampleDelta(play.previousSampleIndex, currentSampleIndex, CIRCUIT_SAMPLE_COUNT));
    play.previousSampleIndex = currentSampleIndex;
    if (play.accumulatedSamples >= CIRCUIT_SAMPLE_COUNT) {
      const completedLapSeconds = (now - play.lapStartedAtMs) / 1000;
      play.lastLapSeconds = completedLapSeconds;
      play.bestLapSeconds = play.bestLapSeconds === null ? completedLapSeconds : Math.min(play.bestLapSeconds, completedLapSeconds);
      play.lapNumber += 1;
      play.accumulatedSamples -= CIRCUIT_SAMPLE_COUNT;
      play.lapStartedAtMs = now;
    }

    const car: ChaseCar = { x, y: ground.heightMeters, z, heading, vx: play.state.vx, vz: play.state.vz };
    play.chase = updateChase(play.chase, car, look, Math.max(elapsed, 1e-3), settings.cameraFollowsHeading);
    if (!look.dragging) {
      look.yaw = play.chase.look.yaw;
      look.pitch = play.chase.look.pitch;
    }
    const view = chaseView(play.chase, car);
    camera.position.set(...view.position);
    controls.target.set(...view.target);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    onDriveHud({
      ...driveHudStateOf(play.state, body, lastAsset.metadata.physics, play.attitude, attitudeSpec),
      lapNumber: play.lapNumber,
      lastLapSeconds: play.lastLapSeconds,
      bestLapSeconds: play.bestLapSeconds,
    });
    return true;
  };

  const resetDynoDrivenWheels = (wheelIds: ReadonlySet<string>): void => {
    if (!current || !lastAsset) return;
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node || !wheelIds.has(pivot.id)) continue;
      pivotValues.delete(pivot.id);
      applyPivot(node, pivot, 0, restPositions.get(pivot.id) ?? node.position);
    }
  };

  /** Turns the rollers and the driven wheels to the frame the room sent; nothing here moves on its own. */
  const animateDyno = (seconds: number): void => {
    if (!dyno || !current || !lastAsset) return;
    if (dynoFrame) {
      // A pull and a run are made with the pedal to the floor.
      const dopplerFactor = applyEngineSoundSpatial(0, 0, seconds);
      engineSound.update(
        { revolutionsPerMinute: dynoFrame.revolutionsPerMinute * dopplerFactor, isThrottlePressed: true, gearIndex: dynoFrame.gearNumber, isEnabled: settings.engineSoundEnabled, volume: settings.engineSoundVolume },
        seconds,
      );
      engineSound.updateTireBrake({
        speedMetersPerSecond: dynoFrame.rollerSpeedKilometersPerHour / KILOMETERS_PER_HOUR_PER_METER_PER_SECOND,
        slipSeverity: 0,
        brakePressure: 0,
        surface: 'asphalt',
        volume: settings.engineSoundEnabled ? settings.engineSoundVolume : 0,
      });
    } else {
      engineSound.silence();
    }
    dyno.scene.setDriveState({
      wheelAngleRadians: dynoFrame?.wheelAngleRadians ?? 0,
      speedMetersPerSecond: (dynoFrame?.rollerSpeedKilometersPerHour ?? 0) / KILOMETERS_PER_HOUR_PER_METER_PER_SECOND,
      reducedMotion: reducedMotion.matches,
    });
    if (!dynoFrame) {
      resetDynoDrivenWheels(dyno.drivenWheels);
      return;
    }
    const degrees = THREE.MathUtils.radToDeg(dynoFrame.wheelAngleRadians) % 360;
    for (const pivot of lastAsset.metadata.pivots) {
      const node = current.pivots.get(pivot.id);
      if (!node || !dyno.drivenWheels.has(pivot.id)) continue;
      pivotValues.set(pivot.id, degrees);
      applyPivot(node, pivot, degrees, restPositions.get(pivot.id) ?? node.position);
    }
  };

  // Free look: horizontal drag orbits, vertical drag tilts.
  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (!play) return;
    look.dragging = true;
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!play || !look.dragging) return;
    look.yaw -= event.movementX * 0.006;
    look.pitch = THREE.MathUtils.clamp(look.pitch + event.movementY * 0.004, -0.3, 0.8);
  });
  for (const end of ['pointerup', 'pointercancel'] as const) {
    renderer.domElement.addEventListener(end, () => {
      look.dragging = false;
    });
  }

  const setPlaying = (on: boolean): void => {
    if (on === (play !== null)) return;
    cameraGoal = null;
    if (on) {
      stopFollow();
      applyProjection('perspective', true);
      const track = buildCircuitScene(maxAnisotropy);
      scene.add(track.group);
      const state: DriveState = { ...CIRCUIT_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };
      play = {
        scene: track,
        state,
        attitude: LEVEL_BODY_ATTITUDE,
        chase: startChase({ ...state, y: 0 }),
        tick: performance.now(),
        pending: 0,
        wheelAngle: 0,
        from: { position: camera.position.clone(), target: controls.target.clone() },
        lapNumber: 1,
        previousSampleIndex: 0,
        accumulatedSamples: 0,
        lapStartedAtMs: performance.now(),
        lastLapSeconds: null,
        bestLapSeconds: null,
      };
      Object.assign(look, { yaw: 0, pitch: 0, dragging: false });
      // The studio key light follows the car with a few-metre shadow camera; in the city its crawling shadow
      // map was the facade flicker, and the track scene's own sun (followSun) does the city's shadows. Dimmed
      // while driving so sun + studio lights + environment do not blow out the facades (applyBackground on
      // exit restores the preset intensity).
      keyLight.castShadow = false;
      keyLight.intensity = 0.55;
      // The sun only moves in snapped 4 m cells (followSun), so its shadow map only needs re-rendering when the cell changes.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      scene.background = new THREE.Color(0xc9d9e6);
    } else if (play) {
      engineSound.silence();
      scene.remove(play.scene.group);
      play.scene.dispose();
      camera.position.copy(play.from.position);
      controls.target.copy(play.from.target);
      camera.fov = 38;
      play = null;
      driveInput = NO_DRIVE_INPUT;
      if (current) {
        current.root.position.set(0, 0, 0);
        current.root.quaternion.identity();
        // The wheels sat against the body's lean; back to where the studio built them.
        for (const [id, node] of current.pivots) node.position.copy(restPositions.get(id) ?? node.position);
      }
      contactShadow.position.copy(shadowHome);
      contactShadow.rotation.z = 0;
      renderer.shadowMap.autoUpdate = true;
      keyLight.castShadow = !isSoftwareGl;
      keyLight.position.copy(keyHome);
      keyLight.target.position.set(0, 0, 0);
      // Repaints the studio background and grid the circuit replaced.
      appliedBackground = '';
      applyBackground();
    }
    // The chase camera owns the view while driving.
    controls.enabled = !on;
    floor.visible = !on;
    grid.visible = !on && settings.showGrid;
    camera.far = on ? 1600 : 200;
    camera.updateProjectionMatrix();
    const sky = (scene.background as THREE.Color).getHex();
    // Driving fog ends inside the backdrop ring, so the square's edge and the outer ground disc never show.
    scene.fog = new THREE.Fog(sky, on ? 170 : 14, on ? 820 : 38);
    controls.update();
    if (!on) applyProjection(settings.cameraProjection, false);
    emitAzimuth();
  };

  const buildDynoRoom = (asset: AssetResult): DynoScene =>
    buildDynoScene({
      bounds: asset.metadata.bounds,
      pivots: asset.metadata.pivots,
      drivenAxles: asset.metadata.physics?.drivenAxles ?? 'rear',
      forwardAxis: asset.metadata.axes.forward,
      maxAnisotropy,
    });

  const frameDynoRoom = (): void => {
    const { center, radius } = boundsCenterAndRadius();
    const goal = computeCameraGoal(center, radius, DYNO_CAMERA_DIRECTION, DYNO_CAMERA_DISTANCE_MULTIPLIER);
    const drop = new THREE.Vector3(0, radius * DYNO_CAMERA_LOOK_DROP_RADIUS_FRACTION, 0);
    goal.position.sub(drop);
    goal.target.sub(drop);
    moveCameraToGoal(goal, true);
  };

  /** Swaps the studio for the dynamometer room, as `setPlaying` does for the circuit; the camera and projection come back on exit. */
  const setDynoRoom = (on: boolean): void => {
    if (on === (dyno !== null) || (on && !lastAsset)) return;
    cameraGoal = null;
    if (on && lastAsset) {
      stopFollow();
      applyProjection('perspective', true);
      const room = buildDynoRoom(lastAsset);
      scene.add(room.group);
      dyno = { scene: room, drivenWheels: drivenWheelPivotIdentifiers(lastAsset.metadata), from: { position: camera.position.clone(), target: controls.target.clone() } };
      frameDynoRoom();
    } else if (dyno) {
      engineSound.silence();
      resetDynoDrivenWheels(dyno.drivenWheels);
      scene.remove(dyno.scene.group);
      dyno.scene.dispose();
      camera.position.copy(dyno.from.position);
      controls.target.copy(dyno.from.target);
      dyno = null;
      dynoFrame = null;
      controls.update();
      if (!play) applyProjection(settings.cameraProjection, false);
    }
    emitAzimuth();
    requestRender();
  };

  /** A regenerated car keeps the room open: the rollers follow its new wheels and the playback restarts from rest. */
  const rebuildDynoRoom = (asset: AssetResult): void => {
    if (!dyno) return;
    resetDynoDrivenWheels(dyno.drivenWheels);
    scene.remove(dyno.scene.group);
    dyno.scene.dispose();
    const room = buildDynoRoom(asset);
    scene.add(room.group);
    dyno = { ...dyno, scene: room, drivenWheels: drivenWheelPivotIdentifiers(asset.metadata) };
    dynoFrame = null;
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
    if (previousCameraPosition && now > previousCameraSampleMs) {
      const cameraSpeed = activeCamera.position.distanceTo(previousCameraPosition) / ((now - previousCameraSampleMs) / 1000);
      cameraIsMovingFast = cameraSpeed > FAST_CAMERA_METERS_PER_SECOND;
    } else if (previousCameraPosition && activeCamera.position.distanceToSquared(previousCameraPosition) === 0) {
      cameraIsMovingFast = false;
    }
    previousCameraPosition = activeCamera.position.clone();
    previousCameraSampleMs = now;
    const gliding = animateCamera(seconds);
    const posing = animatePose(seconds, now);
    // After the pose, so the playing clip wins over it.
    const playing = animateClip(now);
    // After the clip step, which parks the car at the studio origin.
    const driving = animatePlay(now);
    animateDyno(seconds);
    // Orbit controls would fight the chase camera.
    const moving = play ? false : controls.update();
    renderer.render(scene, activeCamera);
    emitAzimuth();
    notifyFrameCallback();
    inRender = false;
    if (gliding || moving || posing || playing || driving || settings.autoRotate || cameraIsMovingFast) {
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
  controls.addEventListener('change', () => {
    emitAzimuth();
    requestRender();
  });

  const resize = (): void => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    orthoCamera.left = -aspect;
    orthoCamera.right = aspect;
    orthoCamera.top = 1;
    orthoCamera.bottom = -1;
    orthoCamera.updateProjectionMatrix();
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
  ): { position: THREE.Vector3; target: THREE.Vector3; zoom: number } => {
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
    const halfHeight = Math.max(0.05, distance * Math.tan(halfVerticalFov));
    const zoom = THREE.MathUtils.clamp(1 / halfHeight, controls.minZoom, controls.maxZoom);
    return { position, target: center.clone(), zoom };
  };

  const moveCameraToGoal = (goal: { position: THREE.Vector3; target: THREE.Vector3; zoom?: number }, instant: boolean): void => {
    if (instant || reducedMotion.matches) {
      cameraGoal = null;
      activeCamera.position.copy(goal.position);
      controls.target.copy(goal.target);
      if (activeCamera === orthoCamera && goal.zoom !== undefined) {
        orthoCamera.zoom = goal.zoom;
        orthoCamera.updateProjectionMatrix();
      }
      controls.update();
      emitAzimuth();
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
    if (activeCamera === orthoCamera) {
      orthoCamera.zoom = THREE.MathUtils.clamp(orthoCamera.zoom / factor, controls.minZoom, controls.maxZoom);
      orthoCamera.updateProjectionMatrix();
      controls.update();
      requestRender();
      return;
    }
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
  applyNavigationTool(settings.navigationTool);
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
      clearHighlightedParts();
      if (current) {
        scene.remove(current.root);
        disposeGroupGeometry(current.root);
      }
      const isInitialAsset = lastAsset === null;
      current = next;
      scene.add(next.root);
      lastAsset = asset;
      engineSound.setProfile(deriveEngineSoundProfile(asset.recipe.parameters, asset.metadata.physics));
      rebuildDynoRoom(asset);
      // A regenerated car keeps the pose it had: pivots that survive start where they were, new ones at target.
      restPositions.clear();
      for (const [id, node] of next.pivots) restPositions.set(id, node.position.clone());
      for (const id of [...pivotValues.keys()]) if (!next.pivots.has(id)) pivotValues.delete(id);
      for (const pivot of asset.metadata.pivots) if (!pivotValues.has(pivot.id)) pivotValues.set(pivot.id, pose.pivots[pivot.id] ?? 0);
      animatePose(0, performance.now());
      const { min, max } = asset.metadata.bounds;
      contactShadow.scale.set((max[0] - min[0]) * 1.48, (max[2] - min[2]) * 1.32, 1);
      shadowHome.set((min[0] + max[0]) / 2, 0.0015, (min[2] + max[2]) / 2);
      contactShadow.position.copy(shadowHome);
      applyWireframe();
      rebuildOverlays();
      if (shouldReframe && !play && !dyno) placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72], isInitialAsset);
      forceFrameNotification = true;
      requestRender();
    },
    onFrame(callback) {
      frameCallback = callback;
      forceFrameNotification = true;
      if (callback) requestRender();
    },
    setHighlightedParts(partIds) {
      setHighlightedParts(partIds);
    },
    setPose(next) {
      if (next === pose) return;
      const changed = next.clip !== pose.clip;
      if (changed) stopFollow();
      // Time spent paused does not count.
      if (!next.paused && pose.paused) clipTick = performance.now();
      pose = next;
      if (changed) {
        clipSeconds = next.clip === null ? null : 0;
        clipTick = performance.now();
        if (activeClip()?.tracks.some((track) => track.target.kind === 'root')) startFollow();
      }
      requestRender();
    },
    applySettings(next) {
      const overlaysChanged = next.showBounds !== settings.showBounds || next.showPivots !== settings.showPivots || next.showSockets !== settings.showSockets;
      // Time spent in the pause menu does not reach the physics.
      if (play && settings.drivePaused && !next.drivePaused) play.tick = performance.now();
      settings = next;
      controls.autoRotate = next.autoRotate;
      controls.autoRotateSpeed = 1.4;
      grid.visible = next.showGrid && !next.playMode && !next.dynoMode;
      applyBackground();
      applyNavigationTool(next.navigationTool);
      // After the background, whose fog the circuit stretches.
      // Exit the old exclusive mode before entering the new one so camera save/restore never crosses.
      if (!next.dynoMode) setDynoRoom(false);
      setPlaying(next.playMode);
      if (next.dynoMode) setDynoRoom(true);
      grid.visible = next.showGrid && !next.playMode && !next.dynoMode;
      if (!next.playMode && !next.dynoMode) applyProjection(next.cameraProjection, false);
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
    // Studio framing looks at the origin, where the car is not while driving.
    reframe: () => {
      if (dyno) frameDynoRoom();
      else if (!play) placeCamera(CAMERA_PRESETS[0]?.direction ?? [0.62, 0.32, 0.72], false);
    },
    setDriveInput(next) {
      driveInput = next;
      requestRender();
    },
    setDynoPlayback(frame) {
      if (!dyno) return;
      dynoFrame = frame;
      requestRender();
    },
    setCameraPreset(preset) {
      if (play) return;
      const entry = CAMERA_PRESETS.find((candidate) => candidate.id === preset);
      if (entry) placeCamera(entry.direction, false);
    },
    focusCardinal(cardinal) {
      if (play) return;
      placeCamera(CARDINAL_DIRECTIONS[cardinal], false);
    },
    onAzimuthChange(listener) {
      azimuthListeners.add(listener);
      listener(currentAzimuth());
      return () => {
        azimuthListeners.delete(listener);
      };
    },
    captureSnapshot() {
      if (disposed) return Promise.resolve(null);
      return new Promise((resolve) => {
        renderer.render(scene, activeCamera);
        renderer.domElement.toBlob((blob) => resolve(blob), 'image/png');
      });
    },
    focusRegion(target) {
      if (play) return;
      const goal = computeCameraGoal(
        new THREE.Vector3(target.center[0], target.center[1], target.center[2]),
        Math.max(0.25, target.radius),
        target.direction,
        target.distanceMultiplier ?? 1.15,
      );
      moveCameraToGoal(goal, false);
    },
    dispose() {
      clearHighlightedParts();
      frameCallback = null;
      disposed = true;
      azimuthListeners.clear();
      cancelAnimationFrame(frameRequest);
      window.clearTimeout(softPaceTimer);
      observer.disconnect();
      controls.dispose();
      if (current) disposeGroupGeometry(current.root);
      engineSound.dispose();
      play?.scene.dispose();
      dyno?.scene.dispose();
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
