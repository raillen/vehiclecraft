import {
  type BoundingBox3D,
  type MeshData,
  type VectorTuple,
} from '../../model/assets/contract';

export interface MutableMeshBuilder {
  readonly positions: number[];
  readonly normals: number[];
  readonly uvs: number[];
  readonly indices: number[];
}

export function createMeshBuilder(): MutableMeshBuilder {
  return {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
}

export function pushVertex(
  builder: MutableMeshBuilder,
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  u: number,
  v: number,
): number {
  const vertexIndex = builder.positions.length / 3;
  const len = Math.hypot(nx, ny, nz);
  // Any non-zero normal is made unit (glTF requires it); a tiny face cross product is still a valid direction.
  const invLen = len > 0 ? 1 / len : 1;
  builder.positions.push(px, py, pz);
  builder.normals.push(nx * invLen, ny * invLen, nz * invLen);
  builder.uvs.push(u, v);
  return vertexIndex;
}

export function pushTriangle(
  builder: MutableMeshBuilder,
  a: number,
  b: number,
  c: number,
): void {
  const ax = builder.positions[a * 3] ?? 0;
  const ay = builder.positions[a * 3 + 1] ?? 0;
  const az = builder.positions[a * 3 + 2] ?? 0;
  const bx = builder.positions[b * 3] ?? 0;
  const by = builder.positions[b * 3 + 1] ?? 0;
  const bz = builder.positions[b * 3 + 2] ?? 0;
  const cx = builder.positions[c * 3] ?? 0;
  const cy = builder.positions[c * 3 + 1] ?? 0;
  const cz = builder.positions[c * 3 + 2] ?? 0;

  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;

  const crossX = aby * acz - abz * acy;
  const crossY = abz * acx - abx * acz;
  const crossZ = abx * acy - aby * acx;
  const areaTwice = Math.hypot(crossX, crossY, crossZ);

  if (areaTwice <= 1e-10) {
    // Reject degenerate zero-area triangles at build time.
    return;
  }

  builder.indices.push(a, b, c);
}

export function pushQuad(
  builder: MutableMeshBuilder,
  a: number,
  b: number,
  c: number,
  d: number,
): void {
  pushTriangle(builder, a, b, c);
  pushTriangle(builder, a, c, d);
}

export function finalizeMesh(builder: MutableMeshBuilder): MeshData {
  return {
    positions: new Float32Array(builder.positions),
    normals: new Float32Array(builder.normals),
    uvs: new Float32Array(builder.uvs),
    indices: new Uint32Array(builder.indices),
  };
}

export function mergeMeshes(meshes: readonly MeshData[]): MeshData {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const mesh of meshes) {
    totalVerts += mesh.positions.length / 3;
    totalIndices += mesh.indices.length;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vertOffset = 0;
  let indexOffset = 0;

  for (const mesh of meshes) {
    positions.set(mesh.positions, vertOffset * 3);
    normals.set(mesh.normals, vertOffset * 3);
    uvs.set(mesh.uvs, vertOffset * 2);
    for (let i = 0; i < mesh.indices.length; i += 1) {
      indices[indexOffset + i] = (mesh.indices[i] ?? 0) + vertOffset;
    }
    vertOffset += mesh.positions.length / 3;
    indexOffset += mesh.indices.length;
  }

  return { positions, normals, uvs, indices };
}

export function translateMesh(mesh: MeshData, dx: number, dy: number, dz: number): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions[i] = (mesh.positions[i] ?? 0) + dx;
    positions[i + 1] = (mesh.positions[i + 1] ?? 0) + dy;
    positions[i + 2] = (mesh.positions[i + 2] ?? 0) + dz;
  }
  return {
    positions,
    normals: new Float32Array(mesh.normals),
    uvs: new Float32Array(mesh.uvs),
    indices: new Uint32Array(mesh.indices),
  };
}

export function rotateMeshEulerXYZ(
  mesh: MeshData,
  rx: number,
  ry: number,
  rz: number,
): MeshData {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const rotateVec = (x: number, y: number, z: number): readonly [number, number, number] => {
    // Rotate X
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x1 = x;
    // Rotate Y
    const x2 = x1 * cy + z1 * sy;
    const z2 = -x1 * sy + z1 * cy;
    const y2 = y1;
    // Rotate Z
    const x3 = x2 * cz - y2 * sz;
    const y3 = x2 * sz + y2 * cz;
    return [x3, y3, z2];
  };

  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);

  for (let i = 0; i < mesh.positions.length; i += 3) {
    const [px, py, pz] = rotateVec(
      mesh.positions[i] ?? 0,
      mesh.positions[i + 1] ?? 0,
      mesh.positions[i + 2] ?? 0,
    );
    positions[i] = px;
    positions[i + 1] = py;
    positions[i + 2] = pz;

    const [nx, ny, nz] = rotateVec(
      mesh.normals[i] ?? 0,
      mesh.normals[i + 1] ?? 1,
      mesh.normals[i + 2] ?? 0,
    );
    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals[i] = nx / nLen;
    normals[i + 1] = ny / nLen;
    normals[i + 2] = nz / nLen;
  }

  return {
    positions,
    normals,
    uvs: new Float32Array(mesh.uvs),
    indices: new Uint32Array(mesh.indices),
  };
}

export function computeMeshBounds(mesh: MeshData): BoundingBox3D {
  if (mesh.positions.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = mesh.positions[i] ?? 0;
    const y = mesh.positions[i + 1] ?? 0;
    const z = mesh.positions[i + 2] ?? 0;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

export function combineBounds(boxes: readonly BoundingBox3D[]): BoundingBox3D {
  if (boxes.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const box of boxes) {
    if (box.min[0] < minX) minX = box.min[0];
    if (box.min[1] < minY) minY = box.min[1];
    if (box.min[2] < minZ) minZ = box.min[2];
    if (box.max[0] > maxX) maxX = box.max[0];
    if (box.max[1] > maxY) maxY = box.max[1];
    if (box.max[2] > maxZ) maxZ = box.max[2];
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

export function boundsDimensions(box: BoundingBox3D): VectorTuple {
  return [
    Math.max(0, box.max[0] - box.min[0]),
    Math.max(0, box.max[1] - box.min[1]),
    Math.max(0, box.max[2] - box.min[2]),
  ];
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function roundToPrecision(value: number, step: number): number {
  if (step <= 0) return value;
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  const factor = Math.pow(10, Math.min(decimals, 6));
  return Math.round(Math.round(value / step) * step * factor) / factor;
}

/** Twice-area (m²) below which a face has no direction worth averaging; `pushTriangle` already refuses anything under 1e-10. */
const MIN_NORMAL_FACE_TWICE_AREA = 1e-12;

/**
 * Replaces vertex normals with angle-weighted averages of adjacent face normals (Thürmer–Wüthrich): each face
 * counts by the interior angle it has at the vertex, not by its area. Area weighting lets a long face drown out a
 * sliver beside it (stations 2 mm apart in a loft), so the normal turns one-sided and shows as a stripe; the angle
 * is the same no matter how thin the face is. Engines push placeholder normals and call this once, so normals
 * always agree with winding.
 */
export function recomputeSmoothNormals(builder: MutableMeshBuilder): void {
  const accumulated = new Float64Array(builder.positions.length);
  const p = builder.positions;
  const corner = (index: number): VectorTuple => [p[index] ?? 0, p[index + 1] ?? 0, p[index + 2] ?? 0];
  for (let i = 0; i < builder.indices.length; i += 3) {
    const ids = [(builder.indices[i] ?? 0) * 3, (builder.indices[i + 1] ?? 0) * 3, (builder.indices[i + 2] ?? 0) * 3] as const;
    const points = [corner(ids[0]), corner(ids[1]), corner(ids[2])] as const;
    const [pa, pb, pc] = points;
    const abx = pb[0] - pa[0];
    const aby = pb[1] - pa[1];
    const abz = pb[2] - pa[2];
    const acx = pc[0] - pa[0];
    const acy = pc[1] - pa[1];
    const acz = pc[2] - pa[2];
    const fx = aby * acz - abz * acy;
    const fy = abz * acx - abx * acz;
    const fz = abx * acy - aby * acx;
    const faceLength = Math.hypot(fx, fy, fz);
    if (faceLength < MIN_NORMAL_FACE_TWICE_AREA) continue;
    for (let k = 0; k < 3; k += 1) {
      const origin = points[k] as VectorTuple;
      const next = points[(k + 1) % 3] as VectorTuple;
      const previous = points[(k + 2) % 3] as VectorTuple;
      const ux = next[0] - origin[0];
      const uy = next[1] - origin[1];
      const uz = next[2] - origin[2];
      const wx = previous[0] - origin[0];
      const wy = previous[1] - origin[1];
      const wz = previous[2] - origin[2];
      // atan2(|u×w|, u·w) stays accurate for the very thin angles that acos would round away.
      const cross = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
      const weight = Math.atan2(cross, ux * wx + uy * wy + uz * wz) / faceLength;
      const vertex = ids[k] as number;
      accumulated[vertex] = (accumulated[vertex] ?? 0) + fx * weight;
      accumulated[vertex + 1] = (accumulated[vertex + 1] ?? 0) + fy * weight;
      accumulated[vertex + 2] = (accumulated[vertex + 2] ?? 0) + fz * weight;
    }
  }
  for (let v = 0; v < accumulated.length; v += 3) {
    const nx = accumulated[v] ?? 0;
    const ny = accumulated[v + 1] ?? 0;
    const nz = accumulated[v + 2] ?? 0;
    const length = Math.hypot(nx, ny, nz);
    if (length > 1e-12) {
      builder.normals[v] = nx / length;
      builder.normals[v + 1] = ny / length;
      builder.normals[v + 2] = nz / length;
    } else if (Math.hypot(builder.normals[v] ?? 0, builder.normals[v + 1] ?? 0, builder.normals[v + 2] ?? 0) === 0) {
      // A vertex no kept triangle uses (its degenerate quad was dropped): it never shades, but glTF still wants a unit normal.
      builder.normals[v + 1] = 1;
    }
  }
}

/** Rotates around +Y and scales uniformly; used for the final pivot/axis convention. */
export function rotateYAndScaleMesh(mesh: MeshData, angleRadians: number, scale: number): MeshData {
  const cos = Math.cos(angleRadians);
  const sin = Math.sin(angleRadians);
  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = mesh.positions[i] ?? 0;
    const z = mesh.positions[i + 2] ?? 0;
    positions[i] = (x * cos + z * sin) * scale;
    positions[i + 1] = (mesh.positions[i + 1] ?? 0) * scale;
    positions[i + 2] = (-x * sin + z * cos) * scale;
    const nx = mesh.normals[i] ?? 0;
    const nz = mesh.normals[i + 2] ?? 0;
    normals[i] = nx * cos + nz * sin;
    normals[i + 1] = mesh.normals[i + 1] ?? 0;
    normals[i + 2] = -nx * sin + nz * cos;
  }
  return { positions, normals, uvs: new Float32Array(mesh.uvs), indices: new Uint32Array(mesh.indices) };
}

/** Mirrors across the YZ plane (x → −x), keeping faces outward by reversing the winding. */
export function mirrorMeshX(mesh: MeshData): MeshData {
  const positions = new Float32Array(mesh.positions);
  const normals = new Float32Array(mesh.normals);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = -(positions[i] ?? 0);
    normals[i] = -(normals[i] ?? 0);
  }
  const indices = new Uint32Array(mesh.indices.length);
  for (let i = 0; i < mesh.indices.length; i += 3) {
    indices[i] = mesh.indices[i] ?? 0;
    indices[i + 1] = mesh.indices[i + 2] ?? 0;
    indices[i + 2] = mesh.indices[i + 1] ?? 0;
  }
  return { positions, normals, uvs: new Float32Array(mesh.uvs), indices };
}

/**
 * Copy pushed along its own normals by `distance` with reversed winding: the inner face of a panel.
 * Triangles that fold over after the offset (tight curvature, collapsed edges) are dropped: shells are cosmetic.
 */
export function buildInnerShell(mesh: MeshData, distance: number): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);
  for (let i = 0; i < positions.length; i += 1) {
    positions[i] = (mesh.positions[i] ?? 0) - (mesh.normals[i] ?? 0) * distance;
    normals[i] = -(mesh.normals[i] ?? 0);
  }
  const kept: number[] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const a = mesh.indices[i] ?? 0;
    const b = mesh.indices[i + 2] ?? 0;
    const c = mesh.indices[i + 1] ?? 0;
    const p = (v: number, axis: number): number => positions[v * 3 + axis] ?? 0;
    const abx = p(b, 0) - p(a, 0);
    const aby = p(b, 1) - p(a, 1);
    const abz = p(b, 2) - p(a, 2);
    const acx = p(c, 0) - p(a, 0);
    const acy = p(c, 1) - p(a, 1);
    const acz = p(c, 2) - p(a, 2);
    const fx = aby * acz - abz * acy;
    const fy = abz * acx - abx * acz;
    const fz = abx * acy - aby * acx;
    let dot = 0;
    for (const v of [a, b, c]) dot += fx * (normals[v * 3] ?? 0) + fy * (normals[v * 3 + 1] ?? 0) + fz * (normals[v * 3 + 2] ?? 0);
    if (dot > 1e-10) kept.push(a, b, c);
  }
  return { positions, normals, uvs: new Float32Array(mesh.uvs), indices: Uint32Array.from(kept) };
}

/**
 * The folded edge that closes the slot between a panel's skins and their `buildInnerShell` copy: one outward-facing
 * strip per open edge, from the skin edge down to the matching inner-shell edge (same per-vertex offset). Edges are
 * counted across every skin at once, so a seam where two skins of the panel meet stays closed. One rim per skin, in
 * order, so each takes its skin's material.
 */
export function buildPanelRims(meshes: readonly MeshData[], distance: number): MeshData[] {
  const keyOf = (mesh: MeshData, v: number): string =>
    `${Math.round((mesh.positions[v * 3] ?? 0) * 1e5)},${Math.round((mesh.positions[v * 3 + 1] ?? 0) * 1e5)},${Math.round((mesh.positions[v * 3 + 2] ?? 0) * 1e5)}`;
  const edgeKey = (ka: string, kb: string): string => (ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`);
  const uses = new Map<string, number>();
  const forEachEdge = (visit: (mesh: MeshData, a: number, b: number, key: string) => void): void => {
    for (const mesh of meshes) {
      for (let i = 0; i < mesh.indices.length; i += 3) {
        for (let k = 0; k < 3; k += 1) {
          const a = mesh.indices[i + k] ?? 0;
          const b = mesh.indices[i + ((k + 1) % 3)] ?? 0;
          visit(mesh, a, b, edgeKey(keyOf(mesh, a), keyOf(mesh, b)));
        }
      }
    }
  };
  forEachEdge((_mesh, _a, _b, key) => uses.set(key, (uses.get(key) ?? 0) + 1));
  const builders = new Map(meshes.map((mesh) => [mesh, createMeshBuilder()]));
  forEachEdge((mesh, a, b, key) => {
    if (uses.get(key) !== 1) return; // shared (2) or non-manifold (>2): not an open edge
    const builder = builders.get(mesh) as MutableMeshBuilder;
    const at = (v: number, axis: number): number => mesh.positions[v * 3 + axis] ?? 0;
    const offset = (v: number, axis: number): number => at(v, axis) - (mesh.normals[v * 3 + axis] ?? 0) * distance;
    const pa: VectorTuple = [at(a, 0), at(a, 1), at(a, 2)];
    const pb: VectorTuple = [at(b, 0), at(b, 1), at(b, 2)];
    const pa2: VectorTuple = [offset(a, 0), offset(a, 1), offset(a, 2)];
    const pb2: VectorTuple = [offset(b, 0), offset(b, 1), offset(b, 2)];
    // Each triangle carries its own face normal (for a CCW skin triangle it points out of the edge): where the skin
    // normals at a and b diverge the quad twists, and one shared normal would flip the second triangle. Slivers with no
    // area (a collapsed edge, a vanishing normal) are skipped.
    const face = (p: VectorTuple, pu: number, pv: number, q: VectorTuple, qu: number, qv: number, r: VectorTuple, ru: number, rv: number): void => {
      const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
      const e2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
      const n: VectorTuple = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (Math.hypot(...n) <= 1e-8) return;
      pushTriangle(builder, pushVertex(builder, ...p, ...n, pu, pv), pushVertex(builder, ...q, ...n, qu, qv), pushVertex(builder, ...r, ...n, ru, rv));
    };
    face(pa, 0, 0, pb2, 1, 1, pb, 1, 0);
    face(pa, 0, 0, pa2, 0, 1, pb2, 1, 1);
  });
  return meshes.map((mesh) => finalizeMesh(builders.get(mesh) as MutableMeshBuilder));
}

/** Expresses a world-space mesh relative to a node origin (for parts whose node sits on a hinge). */
export function relativeToOrigin(mesh: MeshData, origin: VectorTuple): MeshData {
  return translateMesh(mesh, -origin[0], -origin[1], -origin[2]);
}

/** Center of the vertex bounding box. */
export function meshCenter(mesh: MeshData): VectorTuple {
  const bounds = computeMeshBounds(mesh);
  return [(bounds.min[0] + bounds.max[0]) / 2, (bounds.min[1] + bounds.max[1]) / 2, (bounds.min[2] + bounds.max[2]) / 2];
}
