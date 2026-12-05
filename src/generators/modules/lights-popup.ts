// Retractable (pop-up) headlamp of capability module `lights` (docs/vehicles/modules/lights.md, ADR-12).
// Closed, a body-colored lid lies flush in a pocket the family cut into the top of the nose and the lamp pod hangs
// under it, lens facing forward-down. A rear hinge about the vehicle's x axis lifts the front until the lens stands
// vertical above the body. Everything is read from the mount's height field, so the lid follows any nose curvature.
import { buildInnerShell, createMeshBuilder, finalizeMesh, mergeMeshes, pushVertex, recomputeSmoothNormals, type MutableMeshBuilder } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import type { RetractMount } from '../../model/modules/lights';
import {
  buildExtrudedOutlineMesh,
  counterClockwise,
  createSurfaceFrame,
  densifyOutline,
  ellipseOutline,
  offsetOutline,
  roundedRectOutline,
  scaleOutline,
  toWorld,
  type OutlinePoint,
  type SurfaceFrame,
} from '../shared/panel';
import { buildConformalPatch } from '../shared/surface-probe';

/** Gap between the lid and the pocket edge, meters. */
const LID_GAP = 0.004;
/** Lid thickness: its skirt and underside sit this far under the top, meters. */
const LID_SKIRT = 0.016;
/** The pod walls stand this far inside the lid, meters. */
const POD_INSET = 0.012;
/** Bezel → lens depth in front of the pod face, meters (the pocket keeps room for it in front of the pod). */
const LAMP_STACK = 0.034;
/** Floor of the pocket under the lowest point of the closed pod, meters. */
const POCKET_CLEARANCE = 0.014;
/** Open angle range searched for the lens to clear the body, degrees. */
const MIN_OPEN_DEGREES = 36;
const MAX_OPEN_DEGREES = 80;
/** The lens bottom stands at least this far above the body when open, meters. */
const OPEN_CLEARANCE = 0.012;

export interface PopupPodOptions {
  readonly step: number;
  readonly lidRings: readonly number[];
  readonly segments: number;
  /** +1 when the vehicle's outer edge is +x of the pod (left side), -1 otherwise. */
  readonly outerSign: number;
  /** Chrome projector shrouds (skipped at the coarsest LOD, like fixed headlamps). */
  readonly shrouds: boolean;
}

export interface PopupPod {
  /** Lid and the pod box under it, both body-colored. */
  readonly lid: MeshData;
  /** Dark bezel block around the lamp. */
  readonly bezel: MeshData;
  readonly reflector: MeshData;
  readonly lens: MeshData;
  readonly lowBeam: MeshData;
  readonly highBeam: MeshData;
  /** Fixed tub under the opening (does not move). */
  readonly pocket: MeshData;
  /** A point on the hinge line (x = 0); the hinge axis is the vehicle's x axis. */
  readonly hinge: VectorTuple;
  /** Rotation that stands the lens vertical, degrees. */
  readonly openDegrees: number;
}

export function retractFrame(mount: RetractMount): SurfaceFrame {
  return createSurfaceFrame(mount.position, mount.normal, mount.forward);
}

/** Pocket opening in the mount frame (the family cuts exactly this). */
export function popupPocketOutline(mount: RetractMount): OutlinePoint[] {
  return counterClockwise(mount.outline.map(([u, v]): OutlinePoint => [u, v]));
}

/** [lowest u, highest u] where the convex outline crosses the line v. */
function spanAt(outline: readonly OutlinePoint[], v: number): readonly [number, number] {
  const us: number[] = [];
  outline.forEach(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    if ((v0 - v) * (v1 - v) > 0 || v0 === v1) return;
    us.push(u0 + ((u1 - u0) * (v - v0)) / (v1 - v0));
  });
  return us.length > 0 ? [Math.min(...us), Math.max(...us)] : [0, 0];
}

const sub = (a: VectorTuple, b: VectorTuple): VectorTuple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (p: VectorTuple, d: VectorTuple, k: number): VectorTuple => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const dot = (a: VectorTuple, b: VectorTuple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crossOf = (a: VectorTuple, b: VectorTuple): VectorTuple => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Flat planar quad whose winding faces away from `inside` (the solid's centroid). */
function pushQuadOutward(builder: MutableMeshBuilder, quad: readonly VectorTuple[], inside: VectorTuple): void {
  const [a, b, c, d] = quad as [VectorTuple, VectorTuple, VectorTuple, VectorTuple];
  const raw = crossOf(sub(c, a), sub(d, b));
  const center: VectorTuple = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
  const flip = dot(raw, sub(center, inside)) < 0;
  const ordered = flip ? [a, d, c, b] : [a, b, c, d];
  const normal: VectorTuple = flip ? [-raw[0], -raw[1], -raw[2]] : raw;
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
  const ids = ordered.map((p, i) => pushVertex(builder, p[0], p[1], p[2], normal[0], normal[1], normal[2], uv[i]?.[0] ?? 0, uv[i]?.[1] ?? 0));
  builder.indices.push(ids[0] ?? 0, ids[1] ?? 0, ids[2] ?? 0, ids[0] ?? 0, ids[2] ?? 0, ids[3] ?? 0);
}

/** Walls along -normal from `top(u, v)` down to `bottom(u, v)` around a CCW ring; `outward` picks the visible side. */
function buildRingWall(ring: readonly OutlinePoint[], frame: SurfaceFrame, top: (u: number, v: number) => number, bottom: (u: number, v: number) => number, outward: boolean): MeshData {
  const builder = createMeshBuilder();
  const upper = ring.map(([u, v]) => pushVertex(builder, ...toWorld(frame, u, v, top(u, v)), 0, 0, 1, 0, 1));
  const lower = ring.map(([u, v]) => pushVertex(builder, ...toWorld(frame, u, v, bottom(u, v)), 0, 0, 1, 0, 0));
  for (let k = 0; k < ring.length; k += 1) {
    const k1 = (k + 1) % ring.length;
    const [a, b, c, d] = [upper[k] ?? 0, upper[k1] ?? 0, lower[k1] ?? 0, lower[k] ?? 0];
    // A CCW ring walked top → bottom faces inward; reverse it for an outside skirt.
    if (outward) builder.indices.push(a, c, b, a, d, c);
    else builder.indices.push(a, b, c, a, c, d);
  }
  recomputeSmoothNormals(builder);
  return finalizeMesh(builder);
}

export function buildPopupPod(mount: RetractMount, options: PopupPodOptions): PopupPod {
  const frame = retractFrame(mount);
  const surface = mount.surface ?? ((): number => 0);
  const pocket = popupPocketOutline(mount);

  // ---- Lid: the body's own surface inside the opening, with a skirt and an underside (seen when open) ----
  const lidOutline = counterClockwise(scaleOutline(pocket, 1, -LID_GAP));
  const lidTop = buildConformalPatch(lidOutline, frame, surface, { step: options.step, scales: options.lidRings, sink: 0.0015, relaxPasses: 0, normals: 'surface', uv: 'world' });
  const at = lidTop.heightAt;
  const lidRing = counterClockwise(densifyOutline(lidOutline, options.step));
  const lidSheet = mergeMeshes([
    lidTop.mesh,
    buildInnerShell(lidTop.mesh, LID_SKIRT),
    buildRingWall(lidRing, frame, (u, v) => at(u, v) - 0.0015, (u, v) => at(u, v) - 0.0015 - LID_SKIRT, true),
  ]);

  // ---- Hinge: on the lid's rear edge, at its highest point, so no lid point swings back into the body ----
  const vs = lidOutline.map(([, v]) => v);
  const vRear = Math.min(...vs);
  const vFront = Math.max(...vs);
  const [rearLo, rearHi] = spanAt(lidOutline, vRear + 1e-4);
  const rearEdge = Array.from({ length: 7 }, (_, i) => rearLo + ((rearHi - rearLo) * i) / 6).map((u) => toWorld(frame, u, vRear, at(u, vRear)));
  const hingeY = Math.max(...rearEdge.map((p) => p[1])) + 0.001;
  const hingeZ = Math.min(...rearEdge.map((p) => p[2]));
  const lift = (p: VectorTuple, degrees: number): VectorTuple => {
    const a = (degrees * Math.PI) / 180;
    const dy = p[1] - hingeY;
    const dz = p[2] - hingeZ;
    return [p[0], hingeY + dz * Math.sin(a) + dy * Math.cos(a), hingeZ + dz * Math.cos(a) - dy * Math.sin(a)];
  };

  // ---- Pod box under the lid: top just under the lid, lens face hanging from its front edge ----
  const vTopRear = vRear + 0.008;
  const vTopFront = vFront - LAMP_STACK - 0.012;
  const rearSpan = spanAt(lidOutline, vTopRear);
  const frontSpan = spanAt(lidOutline, vTopFront);
  const uA = Math.max(rearSpan[0], frontSpan[0]) + POD_INSET;
  const uB = Math.min(rearSpan[1], frontSpan[1]) - POD_INSET;
  const uc = (uA + uB) / 2;
  const podTop = (u: number, v: number): VectorTuple => toWorld(frame, u, v, at(u, v) - 0.0015 - LID_SKIRT - 0.002);

  // World surface height along the pod's center line, to check the open lens clears the body.
  const profile = Array.from({ length: 41 }, (_, i) => vRear - 0.08 + ((vFront - vRear + 0.24) * i) / 40)
    .map((v) => (surface(uc, v) === null ? null : toWorld(frame, uc, v, surface(uc, v) ?? 0)))
    .filter((p): p is VectorTuple => p !== null);
  const surfaceYAt = (z: number): number => {
    const first = profile[0];
    if (!first) return -Infinity;
    for (let i = 0; i + 1 < profile.length; i += 1) {
      const [a, b] = [profile[i] as VectorTuple, profile[i + 1] as VectorTuple];
      if ((a[2] - z) * (b[2] - z) <= 0 && a[2] !== b[2]) return a[1] + ((b[1] - a[1]) * (z - a[2])) / (b[2] - a[2]);
    }
    const last = profile[profile.length - 1] ?? first;
    return Math.abs(z - first[2]) < Math.abs(z - last[2]) ? first[1] : last[1];
  };
  const faceTop = podTop(uc, vTopFront);
  const rearTop = podTop(uc, vTopRear);
  let lensHeight = Math.min(0.125, Math.max(0.07, (vTopFront - vTopRear) * 0.62));
  const clearance = (degrees: number, height: number): number => {
    const top = lift(faceTop, degrees);
    return top[1] - height - surfaceYAt(top[2]);
  };
  let openDegrees = MAX_OPEN_DEGREES;
  for (let degrees = MIN_OPEN_DEGREES; degrees <= MAX_OPEN_DEGREES; degrees += 1) {
    if (clearance(degrees, lensHeight) >= OPEN_CLEARANCE) {
      openDegrees = degrees;
      break;
    }
  }
  const theta = (openDegrees * Math.PI) / 180;
  // Shorter face where the body leaves no room: it must clear the body open and stay ahead of the rear wall closed.
  lensHeight = Math.max(0.05, Math.min(lensHeight, lensHeight + clearance(openDegrees, lensHeight) - OPEN_CLEARANCE, (faceTop[2] - rearTop[2] - 0.02) / Math.sin(theta)));
  // Closed, the lens faces forward-down; the open rotation turns it to face straight ahead.
  const faceDown: VectorTuple = [0, -Math.cos(theta), -Math.sin(theta)];
  const lensNormal: VectorTuple = [0, -Math.sin(theta), Math.cos(theta)];

  // Side profile per pod end: rear-top, front-top, lens bottom, rear-bottom.
  const podEnd = (u: number): readonly VectorTuple[] => {
    const p1 = podTop(u, vTopRear);
    const p2 = podTop(u, vTopFront);
    const p3 = along(p2, faceDown, lensHeight);
    return [p1, p2, p3, [p1[0], p3[1], p1[2]]];
  };
  const endA = podEnd(uA);
  const endB = podEnd(uB);
  const all = [...endA, ...endB];
  const centroid: VectorTuple = [0, 1, 2].map((axis) => all.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / all.length) as unknown as VectorTuple;
  const podBuilder = createMeshBuilder();
  for (let k = 0; k < 4; k += 1) {
    const k1 = (k + 1) % 4;
    pushQuadOutward(podBuilder, [endA[k] as VectorTuple, endA[k1] as VectorTuple, endB[k1] as VectorTuple, endB[k] as VectorTuple], centroid);
  }
  pushQuadOutward(podBuilder, endA, centroid);
  pushQuadOutward(podBuilder, endB, centroid);

  // ---- Lamp on the pod face: bezel block, reflector, twin projectors (low outer, high inner), clear lens ----
  const faceCenter: VectorTuple = [0, 1, 2].map((axis) => ((endA[1]?.[axis] ?? 0) + (endB[1]?.[axis] ?? 0) + (endA[2]?.[axis] ?? 0) + (endB[2]?.[axis] ?? 0)) / 4) as unknown as VectorTuple;
  const lampFrame = createSurfaceFrame(faceCenter, lensNormal, [0, Math.cos(theta), Math.sin(theta)]);
  const faceWidth = Math.abs((endB[1]?.[0] ?? 0) - (endA[1]?.[0] ?? 0));
  const lampW = Math.max(0.06, faceWidth - 0.026);
  const lampH = Math.max(0.04, lensHeight - 0.024);
  const corner = Math.max(1, Math.round(options.segments / 8));
  const lampOutline = roundedRectOutline(lampW, lampH, Math.min(0.014, lampH * 0.2), corner);
  const projector = Math.min(lampH * 0.62, lampW * 0.36);
  const lowU = options.outerSign * lampW * 0.22;
  const highU = -options.outerSign * lampW * 0.22;
  const ringSteps = Math.max(8, Math.round(options.segments * 0.6));
  const disc = (diameter: number, u: number, steps: number): OutlinePoint[] => offsetOutline(ellipseOutline(diameter, diameter, steps), u, 0);
  const extrude = (outline: readonly OutlinePoint[], depth: number, backOffset: number): MeshData => buildExtrudedOutlineMesh({ outline: [...outline], frame: lampFrame, depth, backOffset });
  const lid = mergeMeshes([lidSheet, finalizeMesh(podBuilder)]);
  const bezel = extrude(scaleOutline(lampOutline, 1, 0.008), 0.016, 0);
  const reflector = mergeMeshes([
    extrude(scaleOutline(lampOutline, 0.93), 0.004, 0.013),
    ...(options.shrouds ? [extrude(disc(projector * 1.18, lowU, ringSteps), 0.011, 0.012), extrude(disc(projector * 1.18, highU, ringSteps), 0.011, 0.012)] : []),
  ]);
  const lowBeam = extrude(disc(projector, lowU, options.segments), 0.004, 0.019);
  const highBeam = extrude(disc(projector * 0.86, highU, options.segments), 0.004, 0.019);
  const lens = extrude(scaleOutline(lampOutline, 0.99), 0.009, 0.025);

  // ---- Pocket tub: walls from the cut edge down past the closed pod, and a floor ----
  const frameDepth = (p: VectorTuple): number => dot(sub(p, frame.origin), frame.normal);
  const lowest = Math.min(...all.map(frameDepth), ...[endA[2], endB[2]].map((p) => frameDepth(along(p as VectorTuple, lensNormal, LAMP_STACK))));
  const floorW = lowest - POCKET_CLEARANCE;
  const tubRing = counterClockwise(densifyOutline(scaleOutline(pocket, 1, 0.002), options.step));
  const floor = createMeshBuilder();
  const floorIds = tubRing.map(([u, v]) => pushVertex(floor, ...toWorld(frame, u, v, floorW), frame.normal[0], frame.normal[1], frame.normal[2], 0, 0));
  const tubBox = { u: tubRing.reduce((sum, [u]) => sum + u, 0) / tubRing.length, v: tubRing.reduce((sum, [, v]) => sum + v, 0) / tubRing.length };
  const floorCenter = pushVertex(floor, ...toWorld(frame, tubBox.u, tubBox.v, floorW), frame.normal[0], frame.normal[1], frame.normal[2], 0.5, 0.5);
  for (let k = 0; k < floorIds.length; k += 1) floor.indices.push(floorCenter, floorIds[k] ?? 0, floorIds[(k + 1) % floorIds.length] ?? 0);
  const pocketMesh = mergeMeshes([buildRingWall(tubRing, frame, (u, v) => at(u, v) - 0.003, () => floorW, false), finalizeMesh(floor)]);

  return { lid, bezel, reflector, lens, lowBeam, highBeam, pocket: pocketMesh, hinge: [0, hingeY, hingeZ], openDegrees };
}
