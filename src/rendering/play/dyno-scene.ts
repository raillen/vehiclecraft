// Dynamometer bay as simple primitives (same style as track-scene.ts): workshop floor slab,
// a dark pit inlay under each axle, one roller under every wheel (teal ring and stripes on the
// driven rollers so the spin reads at a glance), wheel stops and tie-down straps.
// Built in asset space: the caller adds `group` beside the vehicle root, which stays free to
// vibrate on its own. Which rollers are driven comes from the wheel-spin pivot origins
// (front = the end towards the forward axis) combined with `drivenAxles`.
import * as THREE from 'three';
import type { BoundingBox3D, NamedPivot } from '../../model/assets/contract';
import type { DrivenAxles } from '../../model/modules/powertrain';

const ROLLER_RADIUS_METERS = 0.11;
const ROLLER_WIDTH_METERS = 0.42;
const ROLLER_SEGMENTS = 28;
const FLOOR_THICKNESS_METERS = 0.08;
const FLOOR_MARGIN_METERS = 1.4;
const MINIMUM_BAY_WIDTH_METERS = 3.6;
const PIT_MARGIN_METERS = 0.18;
const STOP_HEIGHT_METERS = 0.18;
const STOP_OFFSET_METERS = 0.55;
const STRAP_WIDTH_METERS = 0.07;
const STRAP_THICKNESS_METERS = 0.012;
const FLOOR_COLOR = 0xa7b0ba;
const PIT_COLOR = 0x2b2f36;
const ROLLER_COLOR = 0x707882;
const DRIVEN_ROLLER_COLOR = 0x4b5563;
const TEAL_ACCENT_COLOR = 0x0e7c6b;
const STRAP_COLOR = 0x22262b;
const STOP_COLOR = 0x3a4048;
/** Fallback values when the asset carries no wheel-spin pivots. */
const FALLBACK_AXLE_INSET_FRACTION = 0.22;
const FALLBACK_TRACK_FRACTION = 0.32;
const FALLBACK_WHEEL_RADIUS_METERS = 0.32;
/** Highest-point offset of the subtle roller vibration, in meters (1,5 mm). */
const VIBRATION_AMPLITUDE_METERS = 0.0015;
/** Speed at which the vibration reaches full amplitude, in meters per second. */
const VIBRATION_FULL_SPEED_METERS_PER_SECOND = 15;

export interface DynoSceneInput {
  readonly bounds: BoundingBox3D;
  readonly pivots: readonly NamedPivot[];
  readonly drivenAxles: DrivenAxles;
  /** Forward direction of the asset; defaults to '+z' (glTF convention, ADR-05). */
  readonly forwardAxis?: '+z' | '-z' | '+x' | '-x';
  /**
   * Accepted for parity with buildTrackScene's signature. The bay uses flat materials, so it
   * currently has no effect (shortcut: aplicar quando a baia ganhar textura própria).
   */
  readonly maxAnisotropy?: number;
}

export interface DynoDriveState {
  readonly wheelAngleRadians: number;
  readonly speedMetersPerSecond: number;
  readonly reducedMotion?: boolean;
}

export interface DynoScene {
  readonly group: THREE.Group;
  /** Spins only the driven rollers; reducedMotion freezes roller rotation and vibration. */
  setDriveState(state: DynoDriveState): void;
  dispose(): void;
}

interface WheelSpot {
  /** Ground-plane coordinates in asset space. */
  readonly lateralMeters: number;
  readonly longitudinalMeters: number;
  readonly radiusMeters: number;
  readonly isFront: boolean;
  readonly isDriven: boolean;
}

/** Splits an asset-space position into (longitudinal, lateral) meters along the forward axis. */
function axisDecompositionOf(forwardAxis: '+z' | '-z' | '+x' | '-x'): {
  readonly forwardIndex: 0 | 2;
  readonly forwardSign: 1 | -1;
  readonly lateralIndex: 0 | 2;
} {
  switch (forwardAxis) {
    case '-z':
      return { forwardIndex: 2, forwardSign: -1, lateralIndex: 0 };
    case '+x':
      return { forwardIndex: 0, forwardSign: 1, lateralIndex: 2 };
    case '-x':
      return { forwardIndex: 0, forwardSign: -1, lateralIndex: 2 };
    case '+z':
      return { forwardIndex: 2, forwardSign: 1, lateralIndex: 0 };
  }
}

function wheelSpotsOf(input: DynoSceneInput, decomposition: ReturnType<typeof axisDecompositionOf>): readonly WheelSpot[] {
  const { bounds, pivots, drivenAxles } = input;
  const groundMeters = bounds.min[1] ?? 0;
  const longitudinalOf = (origin: NamedPivot['origin']): number =>
    decomposition.forwardSign * (origin[decomposition.forwardIndex] ?? 0);
  const wheelSpinPivots = pivots.filter((pivot) => pivot.role === 'wheel-spin');
  const isDrivenAxle = (isFront: boolean): boolean =>
    drivenAxles === 'all' || (isFront && drivenAxles === 'front') || (!isFront && drivenAxles === 'rear');

  if (wheelSpinPivots.length === 0) {
    const boundLongitudinalValues = [
      decomposition.forwardSign * (bounds.min[decomposition.forwardIndex] ?? 0),
      decomposition.forwardSign * (bounds.max[decomposition.forwardIndex] ?? 0),
    ];
    const forwardMinimum = Math.min(...boundLongitudinalValues);
    const forwardMaximum = Math.max(...boundLongitudinalValues);
    const forwardSpan = Math.max(forwardMaximum - forwardMinimum, 1);
    const lateralCenter = ((bounds.min[decomposition.lateralIndex] ?? 0) + (bounds.max[decomposition.lateralIndex] ?? 0)) / 2;
    const lateralSpan = Math.max((bounds.max[decomposition.lateralIndex] ?? 0) - (bounds.min[decomposition.lateralIndex] ?? 0), 1);
    const axleLongitudinalOf = (isFront: boolean): number =>
      isFront
        ? forwardMinimum + forwardSpan * (1 - FALLBACK_AXLE_INSET_FRACTION)
        : forwardMinimum + forwardSpan * FALLBACK_AXLE_INSET_FRACTION;
    return [true, false].flatMap((isFront) =>
      [-1, 1].map((sideSign) => ({
        lateralMeters: lateralCenter + sideSign * lateralSpan * FALLBACK_TRACK_FRACTION,
        longitudinalMeters: axleLongitudinalOf(isFront),
        radiusMeters: FALLBACK_WHEEL_RADIUS_METERS,
        isFront,
        isDriven: isDrivenAxle(isFront),
      })),
    );
  }

  const longitudinalValues = wheelSpinPivots.map((pivot) => longitudinalOf(pivot.origin));
  const frontThreshold = (Math.max(...longitudinalValues) + Math.min(...longitudinalValues)) / 2;
  return wheelSpinPivots.map((pivot) => {
    const isFront = longitudinalOf(pivot.origin) >= frontThreshold;
    const radiusMeters = Math.max((pivot.origin[1] ?? groundMeters) - groundMeters, 0.05);
    return {
      lateralMeters: pivot.origin[decomposition.lateralIndex] ?? 0,
      longitudinalMeters: longitudinalOf(pivot.origin),
      radiusMeters,
      isFront,
      isDriven: isDrivenAxle(isFront),
    };
  });
}

export function buildDynoScene(input: DynoSceneInput): DynoScene {
  const { bounds } = input;
  const forwardAxis = input.forwardAxis ?? '+z';
  const decomposition = axisDecompositionOf(forwardAxis);
  const wheelSpots = wheelSpotsOf(input, decomposition);
  const isForwardAlongX = decomposition.forwardIndex === 0;
  const bayYawRadians = isForwardAlongX ? Math.PI / 2 : 0;

  const groundMeters = bounds.min[1] ?? 0;
  const forwardSpanMeters = Math.max(
    Math.abs((bounds.max[decomposition.forwardIndex] ?? 0) - (bounds.min[decomposition.forwardIndex] ?? 0)),
    1,
  );
  const lateralSpanMeters = Math.max(
    Math.abs((bounds.max[decomposition.lateralIndex] ?? 0) - (bounds.min[decomposition.lateralIndex] ?? 0)),
    1,
  );
  const bayLengthMeters = forwardSpanMeters + FLOOR_MARGIN_METERS * 2;
  const bayWidthMeters = Math.max(lateralSpanMeters + FLOOR_MARGIN_METERS * 2, MINIMUM_BAY_WIDTH_METERS);
  const forwardCenterMeters =
    decomposition.forwardSign *
    (((bounds.min[decomposition.forwardIndex] ?? 0) + (bounds.max[decomposition.forwardIndex] ?? 0)) / 2);
  const bayLateralCenterMeters =
    ((bounds.min[decomposition.lateralIndex] ?? 0) + (bounds.max[decomposition.lateralIndex] ?? 0)) / 2;

  /** Ground-plane (x, z) of a (longitudinal, lateral) pair in asset space. */
  const groundPointOf = (longitudinalMeters: number, lateralMeters: number): readonly [number, number] =>
    isForwardAlongX
      ? [decomposition.forwardSign * longitudinalMeters, lateralMeters]
      : [lateralMeters, decomposition.forwardSign * longitudinalMeters];

  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const material = (color: number, roughness = 0.8, metalness = 0): THREE.MeshStandardMaterial => {
    const created = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    disposables.push(created);
    return created;
  };
  const addBox = (
    widthMeters: number,
    heightMeters: number,
    depthMeters: number,
    boxMaterial: THREE.Material,
    position: readonly [number, number, number],
    yawRadians = 0,
  ): THREE.Mesh => {
    const geometry = new THREE.BoxGeometry(widthMeters, heightMeters, depthMeters);
    disposables.push(geometry);
    const mesh = new THREE.Mesh(geometry, boxMaterial);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.rotation.y = yawRadians;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const floorMaterial = material(FLOOR_COLOR, 0.95);
  const pitMaterial = material(PIT_COLOR, 0.9);
  const rollerMaterial = material(ROLLER_COLOR, 0.45, 0.8);
  const drivenRollerMaterial = material(DRIVEN_ROLLER_COLOR, 0.45, 0.8);
  const tealMaterial = material(TEAL_ACCENT_COLOR, 0.5, 0.2);
  const freeStripeMaterial = material(0xd6dbe1, 0.6, 0.3);
  const strapMaterial = material(STRAP_COLOR, 0.85);
  const stopMaterial = material(STOP_COLOR, 0.8, 0.3);

  // Floor slab, its top flush with the wheels' contact plane.
  const [bayCenterX, bayCenterZ] = groundPointOf(forwardCenterMeters, bayLateralCenterMeters);
  addBox(
    isForwardAlongX ? bayLengthMeters : bayWidthMeters,
    FLOOR_THICKNESS_METERS,
    isForwardAlongX ? bayWidthMeters : bayLengthMeters,
    floorMaterial,
    [bayCenterX, groundMeters - FLOOR_THICKNESS_METERS / 2, bayCenterZ],
  );

  // Teal guide strips along both sides of the bay.
  for (const sideSign of [-1, 1]) {
    const [stripX, stripZ] = groundPointOf(forwardCenterMeters, bayLateralCenterMeters + sideSign * (bayWidthMeters / 2 - 0.25));
    addBox(
      isForwardAlongX ? bayLengthMeters : 0.08,
      0.012,
      isForwardAlongX ? 0.08 : bayLengthMeters,
      tealMaterial,
      [stripX, groundMeters + 0.006, stripZ],
    );
  }

  const drivenSpinGroups: THREE.Group[] = [];

  const addStrutBetween = (
    start: readonly [number, number, number],
    end: readonly [number, number, number],
  ): void => {
    const startVector = new THREE.Vector3(start[0], start[1], start[2]);
    const endVector = new THREE.Vector3(end[0], end[1], end[2]);
    const direction = endVector.clone().sub(startVector);
    const lengthMeters = direction.length();
    if (lengthMeters <= 0) return;
    const geometry = new THREE.BoxGeometry(STRAP_WIDTH_METERS, STRAP_THICKNESS_METERS, lengthMeters);
    disposables.push(geometry);
    const strap = new THREE.Mesh(geometry, strapMaterial);
    strap.position.copy(startVector).add(endVector).multiplyScalar(0.5);
    strap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.normalize());
    strap.castShadow = true;
    group.add(strap);
  };

  for (const wheelSpot of wheelSpots) {
    const [wheelX, wheelZ] = groundPointOf(wheelSpot.longitudinalMeters, wheelSpot.lateralMeters);
    const rollerCenterYMeters = groundMeters - ROLLER_RADIUS_METERS + 0.015;

    // Dark pit inlay the roller sits in.
    addBox(
      isForwardAlongX ? ROLLER_WIDTH_METERS + PIT_MARGIN_METERS * 2 : ROLLER_RADIUS_METERS * 2 + PIT_MARGIN_METERS * 2,
      0.02,
      isForwardAlongX ? ROLLER_RADIUS_METERS * 2 + PIT_MARGIN_METERS * 2 : ROLLER_WIDTH_METERS + PIT_MARGIN_METERS * 2,
      pitMaterial,
      [wheelX, groundMeters + 0.004, wheelZ],
    );

    // Roller assembly in a yaw-aligned frame: local +X is the lateral (spin) axis.
    const rollerGroup = new THREE.Group();
    rollerGroup.position.set(wheelX, rollerCenterYMeters, wheelZ);
    rollerGroup.rotation.y = bayYawRadians;
    group.add(rollerGroup);

    const spinGroup = new THREE.Group();
    rollerGroup.add(spinGroup);

    const rollerGeometry = new THREE.CylinderGeometry(
      ROLLER_RADIUS_METERS,
      ROLLER_RADIUS_METERS,
      ROLLER_WIDTH_METERS,
      ROLLER_SEGMENTS,
    ).rotateZ(Math.PI / 2);
    disposables.push(rollerGeometry);
    const rollerMesh = new THREE.Mesh(rollerGeometry, wheelSpot.isDriven ? drivenRollerMaterial : rollerMaterial);
    rollerMesh.castShadow = true;
    rollerMesh.receiveShadow = true;
    spinGroup.add(rollerMesh);

    // Circumferential stripes so the rotation is visible; teal marks the driven rollers.
    const stripeMaterial = wheelSpot.isDriven ? tealMaterial : freeStripeMaterial;
    for (let stripeIndex = 0; stripeIndex < 4; stripeIndex += 1) {
      const stripeAngleRadians = (stripeIndex * Math.PI) / 2 + Math.PI / 4;
      const stripeGeometry = new THREE.BoxGeometry(ROLLER_WIDTH_METERS * 0.92, 0.012, 0.055);
      disposables.push(stripeGeometry);
      const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
      stripe.position.set(
        0,
        Math.sin(stripeAngleRadians) * (ROLLER_RADIUS_METERS + 0.002),
        Math.cos(stripeAngleRadians) * (ROLLER_RADIUS_METERS + 0.002),
      );
      stripe.rotation.x = -stripeAngleRadians;
      spinGroup.add(stripe);
    }

    // End rings: teal on driven rollers, dark steel on free ones.
    for (const sideSign of [-1, 1]) {
      const ringGeometry = new THREE.TorusGeometry(ROLLER_RADIUS_METERS + 0.004, 0.012, 8, ROLLER_SEGMENTS).rotateY(
        Math.PI / 2,
      );
      disposables.push(ringGeometry);
      const ring = new THREE.Mesh(ringGeometry, wheelSpot.isDriven ? tealMaterial : stopMaterial);
      ring.position.x = sideSign * (ROLLER_WIDTH_METERS / 2 - 0.035);
      spinGroup.add(ring);
    }

    // Bearing cheeks holding the roller ends.
    for (const sideSign of [-1, 1]) {
      const cheekHeightMeters = ROLLER_RADIUS_METERS + 0.12;
      const cheekGeometry = new THREE.BoxGeometry(0.08, cheekHeightMeters, ROLLER_RADIUS_METERS * 2.2);
      disposables.push(cheekGeometry);
      const cheek = new THREE.Mesh(cheekGeometry, stopMaterial);
      cheek.position.set(
        sideSign * (ROLLER_WIDTH_METERS / 2 + 0.07),
        groundMeters + cheekHeightMeters / 2 + 0.005 - rollerCenterYMeters,
        0,
      );
      cheek.castShadow = true;
      rollerGroup.add(cheek);
    }

    if (wheelSpot.isDriven) drivenSpinGroups.push(spinGroup);

    // Tie-down straps: floor anchors up to the lower wheel.
    const anchorLateralMeters = wheelSpot.lateralMeters + (wheelSpot.lateralMeters >= bayLateralCenterMeters ? 0.55 : -0.55);
    for (const longitudinalSign of [-1, 1]) {
      const [anchorX, anchorZ] = groundPointOf(
        wheelSpot.longitudinalMeters + longitudinalSign * wheelSpot.radiusMeters * 1.4,
        anchorLateralMeters,
      );
      addBox(0.16, 0.05, 0.16, stopMaterial, [anchorX, groundMeters + 0.025, anchorZ], bayYawRadians);
      addStrutBetween(
        [anchorX, groundMeters + 0.04, anchorZ],
        [wheelX, groundMeters + wheelSpot.radiusMeters * 0.55, wheelZ],
      );
    }
  }

  // Wheel stops: one ahead of the front axle, one behind the rear axle.
  const frontLongitudinalMeters = Math.max(...wheelSpots.map((wheelSpot) => wheelSpot.longitudinalMeters), forwardCenterMeters);
  const rearLongitudinalMeters = Math.min(...wheelSpots.map((wheelSpot) => wheelSpot.longitudinalMeters), forwardCenterMeters);
  for (const stopLongitudinalMeters of [frontLongitudinalMeters + STOP_OFFSET_METERS, rearLongitudinalMeters - STOP_OFFSET_METERS]) {
    const [stopX, stopZ] = groundPointOf(stopLongitudinalMeters, bayLateralCenterMeters);
    addBox(
      isForwardAlongX ? STOP_HEIGHT_METERS + 0.1 : bayWidthMeters * 0.8,
      STOP_HEIGHT_METERS,
      isForwardAlongX ? bayWidthMeters * 0.8 : STOP_HEIGHT_METERS + 0.1,
      stopMaterial,
      [stopX, groundMeters + STOP_HEIGHT_METERS / 2, stopZ],
    );
  }

  let isDisposed = false;
  return {
    group,
    setDriveState(state: DynoDriveState): void {
      const speedFactor = Math.min(
        Math.max(state.speedMetersPerSecond, 0) / VIBRATION_FULL_SPEED_METERS_PER_SECOND,
        1,
      );
      const vibrationMeters =
        state.reducedMotion === true || speedFactor <= 0
          ? 0
          : Math.sin(state.wheelAngleRadians * 6) * VIBRATION_AMPLITUDE_METERS * speedFactor;
      const rollerAngleRadians = state.reducedMotion === true ? 0 : state.wheelAngleRadians * decomposition.forwardSign;
      for (const drivenSpinGroup of drivenSpinGroups) {
        drivenSpinGroup.rotation.x = rollerAngleRadians;
        drivenSpinGroup.position.y = vibrationMeters;
      }
    },
    dispose(): void {
      if (isDisposed) return;
      isDisposed = true;
      for (const disposable of disposables) disposable.dispose();
    },
  };
}
