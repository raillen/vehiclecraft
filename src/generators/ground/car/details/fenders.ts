// Pontoon fenders of ground.car (ADR-20): a separate fender swept over each wheel outside the narrowed body, a running
// board between them and the lamp poses that sit on top of them (Beetle).
import { mergeMeshes } from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import { buildBoxMesh } from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';

/** Radial gap between the tire arch and the underside of the fender. */
const FENDER_ARCH_GAP = 0.015;
/** Radial thickness of the fender at its crown. */
const FENDER_CROWN = 0.075;
/** Radial thickness kept at the outer lip, so the edge reads as a rolled lip instead of a blade. */
const FENDER_LIP = 0.016;
/** How far the fender root sinks into the body side, hiding the seam. */
const FENDER_ROOT_OVERLAP = 0.02;
/** Share of the fender width that stays at full crown before rolling down to the lip. */
const FENDER_FLAT_SHARE = 0.3;
/** Extra reach of the fender beyond the wheel toward its end of the car (the Beetle's teardrop). */
const FRONT_FENDER_REACH = 0.17;
const REAR_FENDER_REACH = 0.12;
/** Angle (rad, from +z, counterclockwise toward +y) where the fender stops at its end of the car. */
const FENDER_END_ANGLE = -0.2;
/** Running board height above the body floor and its thickness. */
const RUNNING_BOARD_LIFT = 0.05;
const RUNNING_BOARD_THICKNESS = 0.028;
/** Share of the arch, from each end, over which the fender thins (the Beetle's teardrop dies into bumper and board). */
const FENDER_TAPER_SHARE = 0.3;
/** Radial thickness kept at the very ends, as a share of the full section (a cap, but a thin one). */
const FENDER_END_THICKNESS_SHARE = 0.25;
const PROFILE_STEPS = 7;
const PATH_STEPS = 24;
/** Where on the fender arch the lamps sit: front upper quarter for the headlamp, rear upper for the taillamp. */
const HEADLAMP_ANGLE = 1.1;
const TAILLAMP_ANGLE = 1.1;

type FenderEnd = 'front' | 'rear';

interface FenderArc {
  readonly axleZ: number;
  readonly hubY: number;
  readonly radius: number;
  /** Half axis along z on the car's end side of the wheel (the teardrop); the other side keeps `radius`. */
  readonly endReach: number;
  /** +1 for the front fender (its end is toward +z), −1 for the rear. */
  readonly direction: 1 | -1;
  readonly startAngle: number;
  readonly endAngle: number;
}

function runningBoardY(layout: CarLayout): number {
  return layout.yFloor + RUNNING_BOARD_LIFT;
}

function fenderArc(layout: CarLayout, end: FenderEnd): FenderArc {
  const hubY = layout.wheel.tireRadius;
  const radius = layout.archRadius + FENDER_ARCH_GAP;
  const direction = end === 'front' ? 1 : -1;
  const axleZ = end === 'front' ? layout.zFrontAxle : layout.zRearAxle;
  const room = end === 'front' ? layout.zNose - axleZ : axleZ - layout.zTail;
  const endReach = Math.max(radius, Math.min(radius + (end === 'front' ? FRONT_FENDER_REACH : REAR_FENDER_REACH), room - 0.06));
  // The side toward the doors dives down to the running board.
  const boardSine = Math.max(-1, Math.min(0, (runningBoardY(layout) - hubY) / radius));
  return { axleZ, hubY, radius, endReach, direction, startAngle: FENDER_END_ANGLE, endAngle: Math.PI - Math.asin(boardSine) };
}

/** Point and outward unit normal of the fender arch at an angle; z mirrors for the rear fender. */
function arcPose(arc: FenderArc, angle: number): { readonly z: number; readonly y: number; readonly normalZ: number; readonly normalY: number } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const reachZ = cos >= 0 ? arc.endReach : arc.radius;
  const nz = cos / reachZ;
  const ny = sin / arc.radius;
  const length = Math.hypot(nz, ny) || 1;
  return { z: arc.axleZ + arc.direction * reachZ * cos, y: arc.hubY + arc.radius * sin, normalZ: (arc.direction * nz) / length, normalY: ny / length };
}

function fenderWidth(layout: CarLayout): number {
  return layout.fenderHalfWidth - layout.halfWidth + FENDER_ROOT_OVERLAP;
}

/** Cross-section: u along the arch normal, v outward from the body side; flat crown, then a quarter roll to the lip. */
function fenderProfile(width: number): readonly (readonly [number, number])[] {
  const flat = width * FENDER_FLAT_SHARE;
  const outer: (readonly [number, number])[] = [];
  for (let step = 0; step <= PROFILE_STEPS; step += 1) {
    const v = width - ((width - flat) * step) / PROFILE_STEPS;
    const t = (v - flat) / (width - flat);
    outer.push([FENDER_LIP + (FENDER_CROWN - FENDER_LIP) * Math.sqrt(Math.max(0, 1 - t * t)), v]);
  }
  return [[0, 0], [0, width], ...outer, [FENDER_CROWN, 0]];
}

/** Radial scale (unitless) of the section at a point of the arch (0 at the car's end, 1 at the running board): full in the middle, smoothstep down to the ends. */
function fenderTaperAt(pathShare: number): number {
  const fromEnd = Math.min(1, Math.min(pathShare, 1 - pathShare) / FENDER_TAPER_SHARE);
  const smooth = fromEnd * fromEnd * (3 - 2 * fromEnd);
  return FENDER_END_THICKNESS_SHARE + (1 - FENDER_END_THICKNESS_SHARE) * smooth;
}

function buildFender(layout: CarLayout, end: FenderEnd, side: 1 | -1): MeshData {
  const arc = fenderArc(layout, end);
  const rootX = side * (layout.halfWidth - FENDER_ROOT_OVERLAP);
  const frames: SweepFrame[] = [];
  for (let step = 0; step <= PATH_STEPS; step += 1) {
    const angle = arc.startAngle + ((arc.endAngle - arc.startAngle) * step) / PATH_STEPS;
    const pose = arcPose(arc, angle);
    // The sweep places u along `outward` without normalizing it, so a shorter vector thins the section radially.
    const taper = fenderTaperAt(step / PATH_STEPS);
    frames.push({ point: [rootX, pose.y, pose.z], outward: [0, pose.normalY * taper, pose.normalZ * taper], up: [side, 0, 0] });
  }
  return buildPathSweepMesh({ frames, profile: fenderProfile(fenderWidth(layout)), capEnds: true });
}

/** Fenders (paint), running boards (trim) and their edge strips (bright); null on an integrated body. */
export function buildPontoonFenders(layout: CarLayout): { readonly paint: MeshData; readonly trim: MeshData; readonly bright: MeshData } | null {
  if (layout.fenderStyle !== 'pontoon') return null;
  const fenders: MeshData[] = [];
  const boards: MeshData[] = [];
  const strips: MeshData[] = [];
  const boardFrom = arcPose(fenderArc(layout, 'rear'), fenderArc(layout, 'rear').endAngle).z;
  const boardTo = arcPose(fenderArc(layout, 'front'), fenderArc(layout, 'front').endAngle).z;
  const boardLength = Math.max(0.05, boardTo - boardFrom);
  const boardWidth = fenderWidth(layout) - 0.012;
  const boardY = runningBoardY(layout);
  for (const side of [1, -1] as const) {
    fenders.push(buildFender(layout, 'front', side), buildFender(layout, 'rear', side));
    const centerX = side * (layout.halfWidth - FENDER_ROOT_OVERLAP + boardWidth / 2);
    boards.push(buildBoxMesh([centerX, boardY, (boardFrom + boardTo) / 2], [boardWidth, RUNNING_BOARD_THICKNESS, boardLength]));
    strips.push(buildBoxMesh([side * (layout.halfWidth - FENDER_ROOT_OVERLAP + boardWidth), boardY, (boardFrom + boardTo) / 2], [0.01, RUNNING_BOARD_THICKNESS + 0.006, boardLength]));
  }
  return { paint: mergeMeshes(fenders), trim: mergeMeshes(boards), bright: mergeMeshes(strips) };
}

/**
 * Lamp pose on top of a pontoon fender: on the crown line, part way up the arch, facing along the car with a slight
 * lift (the Beetle's headlamps sit in the fender's nose, its taillamps on the rear fender's back).
 */
export function pontoonLampPose(layout: CarLayout, end: FenderEnd, side: 1 | -1): { readonly position: VectorTuple; readonly normal: VectorTuple } {
  const arc = fenderArc(layout, end);
  const pose = arcPose(arc, end === 'front' ? HEADLAMP_ANGLE : TAILLAMP_ANGLE);
  const crownX = layout.halfWidth - FENDER_ROOT_OVERLAP + fenderWidth(layout) * 0.45;
  return {
    position: [side * crownX, pose.y + pose.normalY * FENDER_CROWN, pose.z + pose.normalZ * FENDER_CROWN],
    normal: [0, 0.12, arc.direction],
  };
}
