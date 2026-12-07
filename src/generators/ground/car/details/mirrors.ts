// Aerodynamic side mirrors with turn repeaters and a foot seated on the door skin.
import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushVertex,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../../model/families/ground/car';
import {
  buildExtrudedOutlineMesh,
  counterClockwise,
  createSurfaceFrame,
  roundedRectOutline,
  type OutlinePoint,
} from '../../../shared/panel';
import { createHeightField, type ShellMesh } from '../../../shared/surface-probe';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { greenhouseSideX } from '../sections';

export interface MirrorPose {
  /** Swing of the head about the vertical axis of its hinge, radians; positive = the tip folds toward the rear. */
  readonly yaw: number;
  /** Head shift along the car, meters; positive = forward. */
  readonly forward: number;
  /** Head shift up, meters (the schema's range keeps a lowered head clear of the door; tests pin it). */
  readonly up: number;
}

export const NEUTRAL_MIRROR_POSE: MirrorPose = { yaw: 0, forward: 0, up: 0 };

function swingAboutY(mesh: MeshData, angle: number, pivotX: number, pivotZ: number): MeshData {
  return translateMesh(rotateMeshEulerXYZ(translateMesh(mesh, -pivotX, 0, -pivotZ), 0, angle, 0), pivotX, 0, pivotZ);
}

/** How far the mirror's foot stands off the glass plane, meters: a hair of overlap with the sill trim, a hair of gap over the skin. */
const MIRROR_FOOT_STANDOFF = 0.001;
/** How far the foot's bottom edge stands over the belt (the door's top lip): it rests on it. */
const MIRROR_FOOT_LIFT = 0.0005;
/** Thickness of the foot along the glass plane's normal, meters (the arm's root is buried in it). */
const MIRROR_FOOT_DEPTH = 0.024;
/** Height of the pad an open car's mirror stands on, meters (the arm's root starts 13 mm over the belt). */
const MIRROR_FOOT_PAD_HEIGHT = 0.02;

/**
 * The mirror's foot (sail): a plate lying on the glass plane (tilted with the tumblehome, `greenhouseSideX`), standing
 * on the belt at the front of the front door. Where the windshield rakes back the cabin side ends: a foot that kept its
 * full outline would hang in the air ahead of the glass, so its front edge follows the pillar (`cabin` are the door,
 * pillar and greenhouse shells the body built, probed for where the side exists) and its top drops until it fits.
 */
function buildMirrorFoot(layout: CarLayout, tumblehome: number, door: DoorSpan, cabin: readonly ShellMesh[]): MeshData {
  const side = door.side;
  const plane = (yy: number): number => greenhouseSideX(layout, tumblehome, yy);
  const field = cabin.length === 0
    ? null
    : createHeightField(cabin, createSurfaceFrame([0, 0, 0], [side, 0, 0], [0, 1, 0]), {
        uMin: -side * door.zFront - 0.3, uMax: -side * door.zFront + 0.3, vMin: layout.yBelt - 0.02, vMax: layout.yBelt + 0.12, wMin: 0.3, wMax: 1.3,
      });
  const covered = (z: number, yy: number): boolean => field === null || field(-side * z, yy) !== null;
  const yBottom = layout.yBelt + MIRROR_FOOT_LIFT;
  const zRear = door.zFront - 0.095;
  /** Frontmost z up to which the cabin side is unbroken from the rear edge at height yy, 16 mm short of its end (the pillar rounds off there). */
  const frontLimit = (yy: number, nominal: number): number => {
    let zz = zRear;
    while (zz + 0.002 <= nominal && covered(zz + 0.002, yy)) zz += 0.002;
    return zz - 0.016;
  };
  const zA = Math.max(zRear + 0.03, frontLimit(yBottom + 0.002, door.zFront + 0.005));
  let top = 0;
  let zD = zRear + 0.035;
  for (const candidate of [0.054, 0.042, 0.03, 0.02]) {
    const limit = frontLimit(yBottom + candidate - 0.002, door.zFront - 0.011);
    if (covered(zRear, yBottom + candidate - 0.002) && limit - zRear >= 0.035) {
      top = candidate;
      zD = limit;
      break;
    }
  }
  if (top === 0) {
    // An open car (pioneer, open cockpit): no glass or pillar stands there, so the foot is a pad on the door's top lip.
    const [xIn, xOut] = [plane(yBottom) + MIRROR_FOOT_STANDOFF, plane(yBottom) + MIRROR_FOOT_DEPTH];
    // Frame facing up: u runs against world x, v along z.
    const pad = createSurfaceFrame([0, yBottom, 0], [0, 1, 0], [0, 0, 1]);
    const outline = counterClockwise([[xIn, zA], [xIn, zRear], [xOut, zRear], [xOut, zA]].map(([xx, zz]): OutlinePoint => [-side * (xx as number), zz as number]));
    return buildExtrudedOutlineMesh({ outline, frame: pad, depth: MIRROR_FOOT_PAD_HEIGHT });
  }
  const zC = Math.min(zD - 0.03, door.zFront - 0.081);
  // Front-bottom, rear-bottom, rear-top, front-top. Each inner corner lands on what is really there (trim stands proud of the
  // glass plane, pillars round off, the coarse LODs facet it); the outer face is the glass plane pushed out by the depth.
  const corners: readonly (readonly [number, number])[] = [[zA, yBottom], [zRear, yBottom], [zC, yBottom + top], [zD, yBottom + top]];
  const inner = corners.map(([zz, yy]): VectorTuple => {
    // The bottom corners stand on the belt's lip: read the cabin side just above it.
    const found = field?.(-side * zz, yy + (yy === yBottom ? 0.006 : 0)) ?? null;
    return [side * (found !== null && Math.abs(found - plane(yy)) < 0.01 ? found + MIRROR_FOOT_STANDOFF / 3 : plane(yy) + MIRROR_FOOT_STANDOFF), yy, zz];
  });
  const outer = corners.map(([zz, yy]): VectorTuple => [side * (plane(yy) + MIRROR_FOOT_DEPTH), yy, zz]);
  const center = inner.reduce<VectorTuple>((sum, point) => [sum[0] + point[0] / 4, sum[1] + point[1] / 4, sum[2] + point[2] / 4], [0, 0, 0]);
  const builder = createMeshBuilder();
  /** A flat-shaded quad whose normal faces away from the foot's middle (the foot is convex): vertices first, then two triangles. */
  const face = (ring: readonly VectorTuple[]): void => {
    const [p0, p1, p2, p3] = ring as readonly [VectorTuple, VectorTuple, VectorTuple, VectorTuple];
    const [d1, d2] = [[p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]], [p3[0] - p1[0], p3[1] - p1[1], p3[2] - p1[2]]] as const;
    const n: VectorTuple = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
    const outward = n[0] * (p0[0] - center[0]) + n[1] * (p0[1] - center[1]) + n[2] * (p0[2] - center[2]) >= 0 ? 1 : -1;
    const ids = ring.map((point, k) => pushVertex(builder, point[0], point[1], point[2], n[0] * outward, n[1] * outward, n[2] * outward, k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0));
    const [i0, i1, i2, i3] = ids as [number, number, number, number];
    if (outward > 0) pushQuad(builder, i0, i1, i2, i3);
    else pushQuad(builder, i0, i3, i2, i1);
  };
  // The outer face first, then one wall per edge; the inner face stays against the cabin, unseen.
  face(outer);
  for (let k = 0; k < 4; k += 1) face([inner[k], inner[(k + 1) % 4], outer[(k + 1) % 4], outer[k]] as VectorTuple[]);
  return finalizeMesh(builder);
}

/**
 * Sculpted wing mirror with tapered housing, subtle LED turn-signal repeater strip, and swept stalk (DrivAerNet++ group C,
 * ADR-17). The base plate stays on the glass where it was drawn; the head and its arm are what the pose moves: the whole
 * head shifts, then swings as one piece about a vertical hinge inside the base (the way a folding mirror does).
 */
export function buildMirror(
  layout: CarLayout,
  tumblehome: number,
  door: DoorSpan,
  style: string,
  lod: 0 | 1 | 2 = 0,
  pose: MirrorPose = NEUTRAL_MIRROR_POSE,
  cabin: readonly ShellMesh[] = [],
): { housing: MeshData; glass: MeshData; stalk: MeshData; repeater: MeshData | null } {
  const side = door.side;
  const baseX = greenhouseSideX(layout, tumblehome, layout.yBelt);
  const y = layout.yBelt + 0.068;
  const z = door.zFront - 0.075;
  const classic = style === 'classic';
  const width = classic ? 0.135 : 0.168;
  const height = classic ? 0.088 : 0.094;
  const depth = classic ? 0.056 : 0.088;
  const reach = classic ? 0.092 : 0.052;
  const centerX = side * (baseX + reach + width * 0.45);
  const cornerSegs = lod === 2 ? 0 : 2;
  // The arm's middle frame moves by the share of the head shift that matches its place along the arm.
  const armShare = (reach * 0.72 - 0.016) / (reach + width * 0.45 - 0.016);

  const hy = y + pose.up;
  const hz = z + pose.forward;
  const capOutline: OutlinePoint[] = classic || lod === 2
    ? roundedRectOutline(depth, height, 0.014, cornerSegs)
    : [
        [-depth * 0.46, -height * 0.3],
        [depth * 0.44, -height * 0.38],
        [depth * 0.5, height * 0.4],
        [depth * 0.08, height * 0.52],
        [-depth * 0.44, height * 0.32],
        [-depth * 0.58, 0.02],
      ];
  const capFrame = createSurfaceFrame([centerX - width / 2, hy + (classic ? 0 : 0.008), hz], [1, 0, 0], [0, 1, 0]);
  const capMain = buildExtrudedOutlineMesh({ outline: capOutline, frame: capFrame, depth: width, includeBack: true });
  const housing =
    lod === 2
      ? capMain
      : (() => {
          const tipX = centerX + side * (width * 0.5);
          const tipFrame = createSurfaceFrame([tipX - (side === 1 ? 0 : 0.02), hy + (classic ? 0 : 0.005), hz - 0.008], [1, 0, 0], [0, 1, 0]);
          const tipOutline = capOutline.map(([u, v]): OutlinePoint => [u * 0.68, v * 0.72]);
          const tip = buildExtrudedOutlineMesh({ outline: tipOutline, frame: tipFrame, depth: 0.02, includeBack: true });
          return mergeMeshes([capMain, tip]);
        })();

  // Inset reflective mirror glass facing rearward inside housing rim
  const glassFrame = createSurfaceFrame([centerX, hy + 0.004, hz - depth * 0.46], [0, 0, -1], [0, 1, 0]);
  const glass = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.86, height * 0.76, 0.014, cornerSegs), frame: glassFrame, depth: 0.003 });

  // Sculpted sail-mount base triangle + tapered diagonal swept arm + dark lower skirt
  const sail = buildMirrorFoot(layout, tumblehome, door, cabin);
  const armFrames: SweepFrame[] = [
    { point: [side * (baseX + 0.016), y - 0.044, z + 0.024], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [side * (baseX + reach * 0.72), y - height * 0.34 + pose.up * armShare, z + 0.008 + pose.forward * armShare], outward: [0, 0, 1], up: [0, 1, 0] },
    { point: [centerX, hy - height * 0.36, hz], outward: [0, 0, 1], up: [0, 1, 0] },
  ];
  const arm = buildPathSweepMesh({ frames: armFrames, profile: roundedRectOutline(0.042, 0.022, 0.008, lod === 2 ? 0 : 1), capEnds: true });
  const skirt =
    lod === 2
      ? null
      : buildExtrudedOutlineMesh({
          outline: roundedRectOutline(depth * 0.78, 0.02, 0.007, 1),
          frame: createSurfaceFrame([centerX - width * 0.44, hy - height * 0.35, hz - 0.002], [1, 0, 0], [0, 1, 0]),
          depth: width * 0.88,
          includeBack: true,
        });

  // Integrated forward-facing LED turn-signal repeater strip on modern / 2000s aero mirrors
  let repeater: MeshData | null = null;
  if (!classic && (layout.era === 'modern' || layout.era === 'two-thousands')) {
    const repFrame = createSurfaceFrame([centerX + side * 0.012, hy - 0.002, hz + depth * 0.49], [0, 0, 1], [0, 1, 0]);
    repeater = buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.62, 0.011, 0.004, 1), frame: repFrame, depth: 0.005 });
  }
  const hinge = { x: side * (baseX + 0.016), z: z + 0.024 };
  const swing = (mesh: MeshData): MeshData => (pose.yaw === 0 ? mesh : swingAboutY(mesh, side * pose.yaw, hinge.x, hinge.z));
  const stalk = mergeMeshes([sail, swing(arm), ...(skirt ? [swing(skirt)] : [])]);
  return {
    housing: swing(housing),
    glass: swing(glass),
    stalk,
    repeater: repeater ? swing(repeater) : null,
  };
}
