// Front light bar of module `lights` (docs/vehicles/modules/lights.md): a thin LED strip that runs across the fascia
// from one headlamp to the other, sunk into the nose like the lamps (ADR-12). The strip is as long as the lamps allow,
// so it is planned from the socket the family offers and from where the lamps end; the lens and its emitter are
// stadium-shaped sheets laid on the body column by column (a long bar bends along the nose in plan and in profile).
import { createMeshBuilder, finalizeMesh, pushVertex, recomputeSmoothNormals } from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';
import type { LampSocket } from '../../model/modules/lights';
import { counterClockwise, densifyOutline, roundedRectOutline, toWorld, type OutlinePoint, type SurfaceFrame } from '../shared/panel';
import { bridgeSurfaceGaps, buildConformalHousing, type HeightField } from '../shared/surface-probe';

/** The body opening is this much larger than the lens on every side; the housing closes the rest as a thin bezel. */
const BAR_MARGIN = 0.004;
/** Lens height limits (meters): real front bars are 12–20 mm thin. */
const BAR_MAX_HEIGHT = 0.018;
const BAR_MIN_HEIGHT = 0.008;
/** Clear skin kept between the end of the bar and the lamp outline, so the two openings never merge. */
const BAR_LAMP_GAP = 0.02;
/** Shorter than this the bar reads as a dot, not as a signature. */
const BAR_MIN_HALF_LENGTH = 0.06;
/** How deep the housing reaches behind the lens (the emitter sits 5 mm behind it), meters. */
const BAR_HOUSING_DEPTH = 0.03;
/** How far under the body surface the lens and the emitter lie, meters. */
const LENS_SINK = 0.002;
const EMITTER_SINK = 0.007;

export interface LightBarPlan {
  /** Lens half length along the socket's u axis (the vehicle's x), end caps included. */
  readonly halfLength: number;
  /** Lens height, meters. */
  readonly height: number;
}

/**
 * Size of the bar for a `light-bar` socket: as long as the lamps allow (`lampInnerEdges` = distance from the vehicle's
 * centerline to the innermost point of each headlamp), as tall as the socket lets a thin strip be. Null when the
 * room is too small for a bar that reads as one.
 */
export function planLightBar(socket: LampSocket, lampInnerEdges: readonly number[]): LightBarPlan | null {
  const height = Math.min(BAR_MAX_HEIGHT, socket.maxHeight - 2 * BAR_MARGIN);
  const halfLength = Math.min(socket.maxWidth / 2 - BAR_MARGIN, ...lampInnerEdges.map((edge) => edge - BAR_LAMP_GAP));
  return height >= BAR_MIN_HEIGHT && halfLength >= BAR_MIN_HALF_LENGTH ? { halfLength, height } : null;
}

/** Stadium (fully rounded bar) `grow` meters larger than the lens on every side. */
function stadium(plan: LightBarPlan, grow: number, cornerSegments: number): OutlinePoint[] {
  const height = plan.height + 2 * grow;
  return roundedRectOutline(2 * (plan.halfLength + grow), height, height / 2, cornerSegments);
}

/** Outline of the body opening for the bar, in the socket frame (u = right, v = up). */
export function lightBarOpening(plan: LightBarPlan, cornerSegments: number): OutlinePoint[] {
  return stadium(plan, BAR_MARGIN, cornerSegments);
}

interface Strip {
  readonly mesh: MeshData;
  readonly minW: number;
}

/**
 * A stadium-shaped sheet `sink` under the body: three rows across, one column every `step` along u, and a round cap at
 * each end. Every vertex reads the height field itself, so the sheet follows the plan and the profile of the nose.
 */
function buildStrip(halfLength: number, height: number, frame: SurfaceFrame, heightAt: (u: number, v: number) => number, step: number, sink: number, capSegments: number): Strip {
  const radius = height / 2;
  const straight = Math.max(0, halfLength - radius);
  const columns = Math.max(1, Math.ceil((2 * straight) / step));
  const builder = createMeshBuilder();
  let minW = Infinity;
  const vertex = (u: number, v: number): number => {
    const w = heightAt(u, v) - sink;
    minW = Math.min(minW, w);
    return pushVertex(builder, ...toWorld(frame, u, v, w), 0, 0, 1, (u + halfLength) / (2 * halfLength), (v + radius) / height);
  };
  const grid = Array.from({ length: columns + 1 }, (_, i) => {
    const u = -straight + (2 * straight * i) / columns;
    return [-radius, 0, radius].map((v) => vertex(u, v));
  });
  for (let i = 0; i < columns; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const a = grid[i]?.[j] ?? 0;
      const b = grid[i + 1]?.[j] ?? 0;
      const c = grid[i + 1]?.[j + 1] ?? 0;
      const d = grid[i]?.[j + 1] ?? 0;
      builder.indices.push(a, b, c, a, c, d);
    }
  }
  // Round caps: a fan around the end column's middle vertex; the arc runs counter-clockwise (right end up, left end down).
  const cap = (end: 1 | -1): void => {
    const column = grid[end === 1 ? columns : 0] ?? [];
    const arc = Array.from({ length: capSegments - 1 }, (_, k) => {
      const angle = (end === 1 ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * (k + 1)) / capSegments;
      return vertex(end * straight + radius * Math.cos(angle), radius * Math.sin(angle));
    });
    const ring = end === 1 ? [column[0] ?? 0, ...arc, column[2] ?? 0] : [column[2] ?? 0, ...arc, column[0] ?? 0];
    for (let k = 0; k + 1 < ring.length; k += 1) builder.indices.push(column[1] ?? 0, ring[k] ?? 0, ring[k + 1] ?? 0);
  };
  cap(1);
  cap(-1);
  recomputeSmoothNormals(builder);
  return { mesh: finalizeMesh(builder), minW };
}

export interface LightBarMeshes {
  readonly lens: MeshData;
  readonly housing: MeshData;
  /** Thin emissive sheet 5 mm behind the lens (channel `drl`). */
  readonly emitter: MeshData;
}

/** Lens, housing and emitter of the bar on a body described by `surface` (the socket's probe). */
export function buildLightBar(plan: LightBarPlan, frame: SurfaceFrame, surface: HeightField, step: number, cornerSegments: number): LightBarMeshes {
  // Walls start 2 mm outside the opening, hidden under the cut skin edge.
  const ring = counterClockwise(densifyOutline(stadium(plan, BAR_MARGIN + 0.002, cornerSegments), step));
  const heightAt = bridgeSurfaceGaps(surface, ring);
  const lens = buildStrip(plan.halfLength, plan.height, frame, heightAt, step, LENS_SINK, cornerSegments);
  const emitter = buildStrip(plan.halfLength - 0.004, plan.height * 0.6, frame, heightAt, step, EMITTER_SINK, cornerSegments);
  return { lens: lens.mesh, emitter: emitter.mesh, housing: buildConformalHousing(ring, frame, heightAt, lens.minW - BAR_HOUSING_DEPTH) };
}
