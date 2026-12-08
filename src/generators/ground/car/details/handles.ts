// Contoured door handles seated on the door skin, with their recessed pockets.
import {
  createMeshBuilder,
  finalizeMesh,
  recomputeSmoothNormals,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../../model/families/ground/car';
import { buildExtrudedOutlineMesh, createSurfaceFrame, densifyOutline, roundedRectOutline } from '../../../shared/panel';
import { createHeightField, type ShellMesh } from '../../../shared/surface-probe';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { halfWidthAt, shoulderStartAt, skinHalfWidthAt } from '../sections';

/**
 * Door handle placement (DrivAerNet++ group F, ADR-19). The rest pose is the original one: centered 0,16 m from the
 * door's rear edge and 0,095 m under the belt, inside a 0,16 × 0,046 m recess. The three poses of `HandlePose` are
 * measured from it, so zero reproduces the original geometry.
 */
const HANDLE_FROM_REAR = 0.16;
const HANDLE_BELOW_BELT = 0.095;
const HANDLE_HALF_LENGTH = 0.08;
const HANDLE_HALF_HEIGHT = 0.023;
/** Thinnest the handle may get above its recess floor, meters. */
const HANDLE_MIN_PROJECTION = 0.0015;
/** How far the pull grip's arch stands above its posts at rest (the posts sit at +0,002 from the frame). */
const GRIP_ARCH_RISE = 0.019;

export interface HandlePose {
  /** Added to how far the handle projects from the door, meters (never below `HANDLE_MIN_PROJECTION`). */
  readonly thickness: number;
  /** Along the door, meters; positive = toward the front of the car. */
  readonly forward: number;
  /** Up the door, meters. Capped where the shoulder starts (`handleUpLimit`). */
  readonly up: number;
}

export const NEUTRAL_HANDLE_POSE: HandlePose = { thickness: 0, forward: 0, up: 0 };

/** Farthest the schema lets a handle slide along its door (`car.handleShiftForwardMm`), meters. */
const HANDLE_MAX_SLIDE = 0.05;

/**
 * Highest `up` that keeps the recess's top edge on the flat of the door, below where the shoulder arc starts, measured
 * over everywhere that door's handle can stand (its rest spot, its footprint and the whole slide). Without a door it is
 * the lowest limit of all of them, so every handle rises by the same amount and the row stays level.
 */
export function handleUpLimit(layout: CarLayout, door?: DoorSpan): number {
  const limitOf = (own: DoorSpan): number => {
    const reach = HANDLE_HALF_LENGTH + HANDLE_MAX_SLIDE;
    const center = own.zRear + HANDLE_FROM_REAR;
    let shoulder = Infinity;
    for (const dz of [-reach, -reach / 2, 0, reach / 2, reach]) shoulder = Math.min(shoulder, shoulderStartAt(layout, center + dz));
    // Never negative: the rest pose is always allowed.
    return Math.max(0, shoulder - HANDLE_HALF_HEIGHT - (layout.yBelt - HANDLE_BELOW_BELT));
  };
  if (door) return limitOf(door);
  return layout.doors.length > 0 ? Math.min(...layout.doors.map(limitOf)) : 0;
}

/** Half width (m) of the door's outer skin at (z, y). */
type SkinReader = (z: number, y: number) => number;

/**
 * Reads the door's real skin: the mesh the body built (the loft only follows the analytic section at its stations, and
 * between them, along a door where the fender offset fades, it runs a few millimeters off it). Where the mesh does not
 * cover a point, or the body did not hand it over, it falls back to the section (`skinHalfWidthAt`).
 */
function doorSkinReader(layout: CarLayout, door: DoorSpan, skin: ShellMesh | undefined, z: number, y: number): SkinReader {
  const section: SkinReader = (zz, yy) => skinHalfWidthAt(layout, zz, yy);
  if (!skin) return section;
  const reach = HANDLE_HALF_LENGTH + 0.06;
  const frame = createSurfaceFrame([0, 0, 0], [door.side, 0, 0], [0, 1, 0]);
  const field = createHeightField([skin], frame, {
    uMin: -door.side * z - reach, uMax: -door.side * z + reach, vMin: y - HANDLE_HALF_HEIGHT - 0.04, vMax: y + HANDLE_HALF_HEIGHT + 0.04, wMin: 0.3, wMax: 1.3,
  });
  return (zz, yy) => field(-door.side * zz, yy) ?? section(zz, yy);
}

/** Least and most the middle of the recess's back may sink behind the skin, meters. */
const HANDLE_MIN_SINK = 0.0005;
const HANDLE_MAX_SINK = 0.0005;

/**
 * Best-fit plane of the skin under a handle footprint centered at (z, y), left-side convention: the roll and yaw
 * (radians) that lay a flat plate on it, and how deep (m) the middle of the plate sinks. The skin is not flat under the
 * recess (the door's crease runs through its middle and the fender offset bends it along the car), so a plate touching
 * at the middle would float at its edges: the sink splits the difference between the highest and the lowest sample.
 */
function skinPlane(half: SkinReader, z: number, y: number): { readonly roll: number; readonly yaw: number; readonly sink: number } {
  const middle = half(z, y);
  const samples: { dz: number; dy: number; rise: number }[] = [];
  for (const dz of [-HANDLE_HALF_LENGTH, -HANDLE_HALF_LENGTH / 2, 0, HANDLE_HALF_LENGTH / 2, HANDLE_HALF_LENGTH]) {
    for (const dy of [-HANDLE_HALF_HEIGHT, 0, HANDLE_HALF_HEIGHT]) samples.push({ dz, dy, rise: half(z + dz, y + dy) - middle });
  }
  // Least-squares slopes of the skin under the footprint (the grid is symmetric, so each axis fits on its own).
  const slopeForward = samples.reduce((sum, s) => sum + s.dz * s.rise, 0) / samples.reduce((sum, s) => sum + s.dz * s.dz, 0);
  const slopeUp = samples.reduce((sum, s) => sum + s.dy * s.rise, 0) / samples.reduce((sum, s) => sum + s.dy * s.dy, 0);
  let floatMost = 0;
  let sinkMost = 0;
  for (const s of samples) {
    const apart = slopeForward * s.dz + slopeUp * s.dy - s.rise;
    floatMost = Math.max(floatMost, apart);
    sinkMost = Math.min(sinkMost, apart);
  }
  const sink = Math.min(HANDLE_MAX_SINK, Math.max(HANDLE_MIN_SINK, (floatMost + sinkMost) / 2));
  return { roll: Math.atan(-slopeUp), yaw: Math.atan(slopeForward), sink };
}

/**
 * Seats finished handle meshes on the door skin at (z1, y1) as one rigid piece: the middle of the recess's back lands
 * a little behind the real skin there (`skinHalfWidthAt` reads the barrel, the crease and the fender offset) and the
 * piece turns to the skin's best-fit plane (`skinPlane`), so no edge lifts off the door. The rest pose goes through here
 * too: the old fixed stand-off left the handle floating wherever the skin curves away (2000s and modern shoulders).
 */
function seatOnSkin(half: SkinReader, side: 1 | -1, meshes: readonly MeshData[], rest: VectorTuple, z1: number, y1: number): { readonly meshes: MeshData[]; readonly sink: number; readonly normal: VectorTuple } {
  const [x0, y0, z0] = rest;
  const { roll, yaw, sink } = skinPlane(half, z1, y1);
  const x1 = side * (half(z1, y1) - sink);
  const seat = (mesh: MeshData): MeshData => translateMesh(rotateMeshEulerXYZ(translateMesh(mesh, -x0, -y0, -z0), 0, side * yaw, side * roll), x1, y1, z1);
  // The plate's outward normal after the same turn: how far a point stood off the plate's back moves sideways along the door.
  const probe = seat({ positions: new Float32Array([x0, y0, z0, x0 + side, y0, z0]), normals: new Float32Array(6), uvs: new Float32Array(4), indices: new Uint32Array(0) });
  const at = (k: number): number => probe.positions[k] ?? 0;
  const normal: VectorTuple = [at(3) - at(0), at(4) - at(1), at(5) - at(2)];
  return { meshes: meshes.map(seat), sink, normal };
}

/** Longest edge (m) of the recess outline: a chord between two of its vertices must stay on the skin, which bends under it. */
const RECESS_EDGE_STEP = 0.04;

/** The recess plate's face: how many outline vertices lead its mesh, and the (z, y) of the vertex its fan starts from. */
interface RecessFace {
  readonly ring: number;
  readonly middle: readonly [z: number, y: number];
}

/**
 * Bends a seated piece onto the door (ADR-19): the flat fit leaves the recess plate's edges floating or buried wherever the
 * skin bends under it (the crease runs through its middle, the fender offset along it), and the grip floats by the same
 * amount over the plate. Every vertex keeps its place on the door (z, y) and its height over the plate's back (read from the
 * unseated `rest` mesh: 0 at the back ring, the plate depth at the front ring), but x is now the skin's own at that place,
 * `sink` behind it, so the back ring of the plate hugs the skin all around. With `face`, the plate's cap is refanned from a
 * vertex in its middle that sits on the skin too (the crease ridge runs through the middle: a chord between the edges would
 * pass under it) and its normals follow the bent plate; the grip keeps its own normals (it bends by 2° at most).
 */
function bendOntoSkin(half: SkinReader, side: 1 | -1, seated: MeshData, rest: MeshData, restX: number, sink: number, normal: VectorTuple, face?: RecessFace): MeshData {
  const builder = createMeshBuilder();
  const lift = (i: number): number => side * ((rest.positions[i] ?? 0) - restX);
  for (let i = 0; i < seated.positions.length; i += 3) {
    const y = seated.positions[i + 1] ?? 0;
    const z = seated.positions[i + 2] ?? 0;
    // The skin is read where the vertex stands over the plate's back, and the vertex rides its own lift out along the plate's (leaning) normal.
    builder.positions.push(side * (half(z - lift(i) * normal[2], y - lift(i) * normal[1]) - sink) + lift(i) * normal[0], y, z);
  }
  builder.normals.push(...seated.normals);
  builder.uvs.push(...seated.uvs);
  if (!face) {
    builder.indices.push(...seated.indices);
    return finalizeMesh(builder);
  }
  const { ring, middle: [cz, cy] } = face;
  const centerIndex = builder.positions.length / 3;
  builder.positions.push(side * (half(cz, cy) - sink) + lift(0) * normal[0], cy + lift(0) * normal[1], cz + lift(0) * normal[2]);
  builder.normals.push(normal[0], normal[1], normal[2]);
  builder.uvs.push(0.5, 0.5);
  for (let k = 0; k < ring; k += 1) builder.indices.push(centerIndex, k, (k + 1) % ring);
  // The walls keep their triangles; the cap (all three corners among the first `ring` vertices) is the fan above.
  for (let t = 0; t < seated.indices.length; t += 3) {
    const corners = [seated.indices[t] ?? 0, seated.indices[t + 1] ?? 0, seated.indices[t + 2] ?? 0] as const;
    if (corners.some((corner) => corner >= ring)) builder.indices.push(...corners);
  }
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}

/** Sculpted ergonomic pull-grip or flush door handle with contoured recessed pocket. */
export function buildDoorHandle(
  layout: CarLayout,
  door: DoorSpan,
  style: string,
  lod: 0 | 1 | 2 = 0,
  pose: HandlePose = NEUTRAL_HANDLE_POSE,
  skin?: ShellMesh,
): { handle: MeshData; recess: MeshData; upApplied: number } {
  const z = door.zRear + HANDLE_FROM_REAR;
  const y = layout.yBelt - HANDLE_BELOW_BELT;
  const surfaceX = halfWidthAt(layout, z, layout.archFlare) - 0.006;
  const x = door.side * (surfaceX + 0.002);
  const frame = createSurfaceFrame([x, y, z], [door.side, 0, 0], [0, 1, 0]);
  const recessOutline = densifyOutline(roundedRectOutline(0.16, 0.046, 0.021, lod === 2 ? 0 : 2), RECESS_EDGE_STEP);
  const recess = buildExtrudedOutlineMesh({ outline: recessOutline, frame, depth: 0.0025 });
  const projection = (rest: number): number => Math.max(HANDLE_MIN_PROJECTION, rest + pose.thickness);
  let handle: MeshData;
  if (style === 'flush' || lod === 2) {
    handle = buildExtrudedOutlineMesh({
      outline: roundedRectOutline(0.138, 0.022, 0.01, lod === 2 ? 0 : 2),
      frame,
      depth: projection(style === 'flush' ? 0.0045 : 0.018),
      backOffset: 0.002,
    });
  } else {
    // Curved arched ergonomic pull handle swept smoothly from front pivot boss to rear key-lock cap; the arch rise scales.
    const grow = projection(GRIP_ARCH_RISE) / GRIP_ARCH_RISE;
    const out = (offset: number): number => door.side * (surfaceX + (grow === 1 ? offset : 0.002 + (offset - 0.002) * grow));
    const gripFrames: SweepFrame[] = [
      { point: [out(0.002), y, z - 0.068], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.017), y, z - 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.021), y, z], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.017), y, z + 0.048], outward: [door.side, 0, 0], up: [0, 1, 0] },
      { point: [out(0.002), y, z + 0.066], outward: [door.side, 0, 0], up: [0, 1, 0] },
    ];
    handle = buildPathSweepMesh({
      frames: gripFrames,
      profile: [[-0.005, -0.011], [0.006, -0.009], [0.008, 0], [0.006, 0.009], [-0.005, 0.011]],
      capEnds: true,
    });
  }
  const upApplied = Math.min(pose.up, handleUpLimit(layout));
  const [z1, y1] = [z + pose.forward, y + upApplied];
  const half = doorSkinReader(layout, door, skin, z1, y1);
  const seated = seatOnSkin(half, door.side, [handle, recess], [x, y, z], z1, y1);
  const [movedHandle, movedRecess] = seated.meshes as [MeshData, MeshData];
  return {
    handle: bendOntoSkin(half, door.side, movedHandle, handle, x, seated.sink, seated.normal),
    recess: bendOntoSkin(half, door.side, movedRecess, recess, x, seated.sink, seated.normal, { ring: recessOutline.length, middle: [z1, y1] }),
    upApplied,
  };
}
