// Seam normal welding (ADR-08 emenda). A loft computes vertex normals from its own faces only, so two panels that meet
// along a shut line (door and fender, hood and cowl, lid and roof) shade the same surface point with two different
// one-sided normals and show a step along the seam. This pass averages the normals of vertices that are almost at the
// same place and almost facing the same way, across parts and across the loft's duplicated wall vertices, so the
// shading runs through the seam like it would on one sheet of metal. Positions, UVs and indices never change.
import type { MeshData } from '../../model/assets/contract';
import type { AddPartInput } from './assembly';

export interface SeamWeldOptions {
  /** Which parts take part (the rest keep their normals and never influence the others). */
  readonly includes: (partId: string) => boolean;
  /** Vertices of different parts closer than this are welded: wider than the widest shut line. */
  readonly maxDistanceMeters: number;
  /** Neighbors facing more apart than this are a real edge (belt, wheel-well wall) and stay sharp. */
  readonly maxAngleRadians: number;
}

/** Same-part vertices closer than this are the loft's wall duplicates (one surface point, two normals): meters. */
const COINCIDENT_METERS = 1e-4;
/**
 * Averaging rounds. One round leaves up to 5° between a pair when one side sees two neighbors and the other only
 * one (a loft sliver beside a shut line); the second makes the pair agree. More only widens the blur.
 */
const WELD_PASSES = 2;
/** Hash grid origin shift and span per axis: cells beyond ±4096 only collide, which the distance check absorbs. */
const GRID_OFFSET = 4096;
const GRID_SPAN = 16384;

interface WeldCloud {
  readonly count: number;
  readonly partOf: Int32Array;
  readonly position: Float64Array;
  readonly normal: Float64Array;
  readonly firstVertex: readonly number[];
}

function collectCloud(parts: readonly AddPartInput[], included: readonly number[]): WeldCloud {
  const firstVertex: number[] = [];
  let count = 0;
  for (const partIndex of included) {
    firstVertex.push(count);
    count += (parts[partIndex] as AddPartInput).mesh.positions.length / 3;
  }
  const partOf = new Int32Array(count);
  const position = new Float64Array(count * 3);
  const normal = new Float64Array(count * 3);
  included.forEach((partIndex, slot) => {
    const part = parts[partIndex] as AddPartInput;
    const [ox, oy, oz] = part.position ?? ([0, 0, 0] as const);
    const base = firstVertex[slot] as number;
    for (let v = 0; v < part.mesh.positions.length / 3; v += 1) {
      const at = (base + v) * 3;
      partOf[base + v] = slot;
      position[at] = (part.mesh.positions[v * 3] ?? 0) + ox;
      position[at + 1] = (part.mesh.positions[v * 3 + 1] ?? 0) + oy;
      position[at + 2] = (part.mesh.positions[v * 3 + 2] ?? 0) + oz;
      normal[at] = part.mesh.normals[v * 3] ?? 0;
      normal[at + 1] = part.mesh.normals[v * 3 + 1] ?? 0;
      normal[at + 2] = part.mesh.normals[v * 3 + 2] ?? 0;
    }
  });
  return { count, partOf, position, normal, firstVertex };
}

function cellKey(ix: number, iy: number, iz: number): number {
  return ((ix + GRID_OFFSET) * GRID_SPAN + (iy + GRID_OFFSET)) * GRID_SPAN + (iz + GRID_OFFSET);
}

/**
 * Welded normal of every vertex of `cloud`: its own surface point (itself and the same-part duplicates at the same
 * spot) and, per other part, the mean normal of its vertices inside `maxDistance` each count once, so a part with
 * two vertices inside the radius does not outweigh the others. Averages read `normal` only, never the new values.
 */
function weldPass(cloud: WeldCloud, normal: Float64Array, partCount: number, options: SeamWeldOptions): Float64Array {
  const { count, partOf, position } = cloud;
  const cell = options.maxDistanceMeters;
  const grid = new Map<number, number[]>();
  for (let i = 0; i < count; i += 1) {
    const key = cellKey(Math.floor((position[i * 3] as number) / cell), Math.floor((position[i * 3 + 1] as number) / cell), Math.floor((position[i * 3 + 2] as number) / cell));
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }
  const minCos = Math.cos(options.maxAngleRadians);
  const maxDistanceSquared = options.maxDistanceMeters ** 2;
  const welded = new Float64Array(count * 3);
  // Summed normals of the compatible vertices of each other part inside the radius.
  const groupSum = new Float64Array(partCount * 3);
  const touched: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const [px, py, pz] = [position[i * 3] as number, position[i * 3 + 1] as number, position[i * 3 + 2] as number];
    const [nx, ny, nz] = [normal[i * 3] as number, normal[i * 3 + 1] as number, normal[i * 3 + 2] as number];
    welded[i * 3] = nx;
    welded[i * 3 + 1] = ny;
    welded[i * 3 + 2] = nz;
    if (Math.hypot(nx, ny, nz) < 0.5) continue; // orphan vertex of a degenerate wall quad: no normal to weld
    // Own surface point: this vertex plus its coincident duplicates inside the same part.
    let selfX = nx;
    let selfY = ny;
    let selfZ = nz;
    const [cx, cy, cz] = [Math.floor(px / cell), Math.floor(py / cell), Math.floor(pz / cell)];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          for (const j of grid.get(cellKey(cx + dx, cy + dy, cz + dz)) ?? []) {
            if (j === i) continue;
            const [qx, qy, qz] = [normal[j * 3] as number, normal[j * 3 + 1] as number, normal[j * 3 + 2] as number];
            const distanceSquared = (position[j * 3] as number - px) ** 2 + (position[j * 3 + 1] as number - py) ** 2 + (position[j * 3 + 2] as number - pz) ** 2;
            if (distanceSquared > maxDistanceSquared || Math.hypot(qx, qy, qz) < 0.5 || nx * qx + ny * qy + nz * qz < minCos) continue;
            const owner = partOf[j] as number;
            if (owner === partOf[i]) {
              if (distanceSquared <= COINCIDENT_METERS ** 2) {
                selfX += qx;
                selfY += qy;
                selfZ += qz;
              }
              continue;
            }
            if (groupSum[owner * 3] === 0 && groupSum[owner * 3 + 1] === 0 && groupSum[owner * 3 + 2] === 0) touched.push(owner);
            groupSum[owner * 3] = (groupSum[owner * 3] as number) + qx;
            groupSum[owner * 3 + 1] = (groupSum[owner * 3 + 1] as number) + qy;
            groupSum[owner * 3 + 2] = (groupSum[owner * 3 + 2] as number) + qz;
          }
        }
      }
    }
    const selfLength = Math.hypot(selfX, selfY, selfZ) || 1;
    let [sumX, sumY, sumZ] = [selfX / selfLength, selfY / selfLength, selfZ / selfLength];
    for (const owner of touched) {
      const length = Math.hypot(groupSum[owner * 3] as number, groupSum[owner * 3 + 1] as number, groupSum[owner * 3 + 2] as number) || 1;
      sumX += (groupSum[owner * 3] as number) / length;
      sumY += (groupSum[owner * 3 + 1] as number) / length;
      sumZ += (groupSum[owner * 3 + 2] as number) / length;
      groupSum.fill(0, owner * 3, owner * 3 + 3);
    }
    touched.length = 0;
    const length = Math.hypot(sumX, sumY, sumZ);
    if (length > 1e-9) {
      welded[i * 3] = sumX / length;
      welded[i * 3 + 1] = sumY / length;
      welded[i * 3 + 2] = sumZ / length;
    }
  }
  return welded;
}

/** Same parts, same positions, UVs and indices; the included ones get seam-welded normals. Deterministic: vertex order only. */
export function weldSeamNormals(parts: readonly AddPartInput[], options: SeamWeldOptions): AddPartInput[] {
  const included = parts.flatMap((part, index) => (options.includes(part.partId) ? [index] : []));
  if (included.length < 2) return [...parts];
  const cloud = collectCloud(parts, included);
  let welded = cloud.normal;
  for (let pass = 0; pass < WELD_PASSES; pass += 1) welded = weldPass(cloud, welded, included.length, options);
  const replaced = new Map<number, MeshData>();
  included.forEach((partIndex, slot) => {
    const part = parts[partIndex] as AddPartInput;
    const normals = new Float32Array(part.mesh.normals.length);
    const base = (cloud.firstVertex[slot] as number) * 3;
    for (let k = 0; k < normals.length; k += 1) normals[k] = welded[base + k] as number;
    replaced.set(partIndex, { ...part.mesh, normals });
  });
  return parts.map((part, index) => {
    const mesh = replaced.get(index);
    return mesh ? { ...part, mesh } : part;
  });
}
