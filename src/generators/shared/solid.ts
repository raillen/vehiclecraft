// Closed solids with Manifold (ADR-35): the WASM kernel, a scope that frees what it builds, and conversion to MeshData.
// The generator stays synchronous: a boundary (studio boot, test preload, CLI) awaits loadSolidKernel() once;
// parts read the loaded instance with requireSolidKernel() and throw a didactic error if nobody loaded it.
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import type { MeshData } from '../../model/assets/contract';
import { toWorld, type OutlinePoint, type SurfaceFrame } from './panel';

export type SolidKernel = ManifoldToplevel;

let loadingKernel: Promise<SolidKernel> | null = null;
let loadedKernel: SolidKernel | null = null;

/**
 * Loads the Manifold WASM once per process. In the browser pass the URL Vite gives for `manifold-3d/manifold.wasm?url`;
 * Node finds the file next to the package.
 */
export function loadSolidKernel(wasmUrl?: string): Promise<SolidKernel> {
  loadingKernel ??= (async () => {
    const { default: createManifoldModule } = await import('manifold-3d');
    const kernel = await (wasmUrl === undefined ? createManifoldModule() : createManifoldModule({ locateFile: () => wasmUrl }));
    kernel.setup();
    loadedKernel = kernel;
    return kernel;
  })();
  return loadingKernel;
}

export function requireSolidKernel(): SolidKernel {
  if (loadedKernel === null) {
    throw new Error(
      'O núcleo de sólidos (Manifold) não foi carregado. Chame "await loadSolidKernel()" na borda (boot do estúdio, '
        + 'pré-carga dos testes ou script) antes de gerar um veículo (ADR-35).',
    );
  }
  return loadedKernel;
}

type SolidHandle = Manifold | CrossSection;

/**
 * Runs `build` and frees every handle it passed to `own`, even on error: WASM memory is not garbage-collected.
 * Return plain data (MeshData), never a handle, since all of them are deleted when the scope ends.
 */
export function withSolidScope<T>(build: (own: <H extends SolidHandle>(handle: H) => H) => T): T {
  const owned: SolidHandle[] = [];
  try {
    return build((handle) => {
      owned.push(handle);
      return handle;
    });
  } finally {
    for (const handle of owned) handle.delete();
  }
}

/** Manifold fills polygons with the Positive rule: contours must run counter-clockwise. */
export function counterClockwise(outline: readonly OutlinePoint[]): [number, number][] {
  let doubleArea = 0;
  for (let index = 0; index < outline.length; index += 1) {
    const [u0, v0] = outline[index] ?? [0, 0];
    const [u1, v1] = outline[(index + 1) % outline.length] ?? [0, 0];
    doubleArea += u0 * v1 - u1 * v0;
  }
  const points = outline.map(([u, v]): [number, number] => [u, v]);
  return doubleArea >= 0 ? points : points.reverse();
}

/** Same threshold as the GEOM_DEGENERATE_TRIANGLES check (twice the area, m²). */
const ZERO_AREA_TWICE = 1e-10;

/** Manifold may keep collinear slivers on flat faces; they render as nothing, so they are dropped. */
function withoutZeroAreaTriangles(positions: Float32Array, triangleVertices: Uint32Array): Uint32Array {
  const kept: number[] = [];
  const corner = (index: number, axis: number): number => positions[index * 3 + axis] ?? 0;
  for (let offset = 0; offset < triangleVertices.length; offset += 3) {
    const a = triangleVertices[offset] ?? 0;
    const b = triangleVertices[offset + 1] ?? 0;
    const c = triangleVertices[offset + 2] ?? 0;
    const ab = [0, 1, 2].map((axis) => corner(b, axis) - corner(a, axis));
    const ac = [0, 1, 2].map((axis) => corner(c, axis) - corner(a, axis));
    const [abx = 0, aby = 0, abz = 0] = ab;
    const [acx = 0, acy = 0, acz = 0] = ac;
    const areaTwice = Math.hypot(aby * acz - abz * acy, abz * acx - abx * acz, abx * acy - aby * acx);
    if (areaTwice > ZERO_AREA_TWICE) kept.push(a, b, c);
  }
  return Uint32Array.from(kept);
}

/** Faces meeting at more than this stay creased; shallower breaks (rounded corners, cylinder walls) are smoothed. */
export const DEFAULT_SHARP_EDGE_DEGREES = 40;

/**
 * Converts a solid built in a frame's local axes (x = u, y = v, z = w) to world MeshData.
 * Normals come from Manifold (split at sharp edges); UVs are the planar u/v projection over the solid's extent,
 * like buildExtrudedOutlineMesh, so the same material presets tile the same way.
 */
export function solidToFrameMesh(solid: Manifold, frame: SurfaceFrame, sharpEdgeDegrees = DEFAULT_SHARP_EDGE_DEGREES): MeshData {
  const withNormals = solid.calculateNormals(sharpEdgeDegrees);
  try {
    const mesh = withNormals.getMesh();
    const stride = mesh.numProp;
    const vertexCount = mesh.vertProperties.length / stride;
    const bounds = withNormals.boundingBox();
    const spanU = bounds.max[0] - bounds.min[0] || 1;
    const spanV = bounds.max[1] - bounds.min[1] || 1;
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      const base = vertex * stride;
      const u = mesh.vertProperties[base] ?? 0;
      const v = mesh.vertProperties[base + 1] ?? 0;
      const w = mesh.vertProperties[base + 2] ?? 0;
      const world = toWorld(frame, u, v, w);
      positions.set(world, vertex * 3);
      const nu = mesh.vertProperties[base + 3] ?? 0;
      const nv = mesh.vertProperties[base + 4] ?? 0;
      const nw = mesh.vertProperties[base + 5] ?? 0;
      for (let axis = 0; axis < 3; axis += 1) {
        normals[vertex * 3 + axis] = (frame.right[axis] ?? 0) * nu + (frame.up[axis] ?? 0) * nv + (frame.normal[axis] ?? 0) * nw;
      }
      uvs[vertex * 2] = (u - bounds.min[0]) / spanU;
      uvs[vertex * 2 + 1] = (v - bounds.min[1]) / spanV;
    }
    return { positions, normals, uvs, indices: withoutZeroAreaTriangles(positions, mesh.triVerts) };
  } finally {
    withNormals.delete();
  }
}

/** A prism carved out of a solid: the outline in a frame, from w = `floor` outward to w = `floor + height`. */
export interface SolidPrismCut {
  readonly outline: readonly OutlinePoint[];
  readonly frame: SurfaceFrame;
  readonly floor: number;
  readonly height: number;
}

/** Vertex layout carried through the booleans: position, the 3 normal channels calculateNormals fills, then UV. */
const CARRIED_PROPERTIES = 8;
const NORMAL_CHANNEL = 3;
const UV_CHANNEL = 6;

function columnMajorFrameMatrix(frame: SurfaceFrame): [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number] {
  const { right, up, normal, origin } = frame;
  return [...right, 0, ...up, 0, ...normal, 0, ...origin, 1];
}

/**
 * Carves real recesses out of a closed world-space mesh (a swept bumper), instead of dark plates that fake them.
 * Coincident vertices are welded first; the mesh keeps its own UVs, the carved walls get planar world (x, y) UVs.
 * Throws if the mesh is not a closed solid.
 */
export function carveMesh(mesh: MeshData, cuts: readonly SolidPrismCut[], sharpEdgeDegrees = DEFAULT_SHARP_EDGE_DEGREES): MeshData {
  const kernel = requireSolidKernel();
  const vertexCount = mesh.positions.length / 3;
  const properties = new Float32Array(vertexCount * CARRIED_PROPERTIES);
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    properties.set(mesh.positions.subarray(vertex * 3, vertex * 3 + 3), vertex * CARRIED_PROPERTIES);
    properties.set(mesh.uvs.subarray(vertex * 2, vertex * 2 + 2), vertex * CARRIED_PROPERTIES + UV_CHANNEL);
  }
  return withSolidScope((own) => {
    const imported = new kernel.Mesh({ numProp: CARRIED_PROPERTIES, vertProperties: properties, triVerts: Uint32Array.from(mesh.indices) });
    let solid = own(new kernel.Manifold(imported.merge()));
    for (const cut of cuts) {
      const section = own(new kernel.CrossSection([counterClockwise(cut.outline)]));
      const prism = own(own(own(kernel.Manifold.extrude(section, cut.height)).translate([0, 0, cut.floor])).transform(columnMajorFrameMatrix(cut.frame)));
      // setProperties counts only the channels after the position.
      const withUv = own(prism.setProperties(CARRIED_PROPERTIES - 3, (channels, position) => {
        channels[UV_CHANNEL - 3] = position[0];
        channels[UV_CHANNEL - 2] = position[1];
      }));
      solid = own(solid.subtract(withUv));
    }
    const result = own(solid.calculateNormals(sharpEdgeDegrees)).getMesh();
    const resultCount = result.vertProperties.length / result.numProp;
    const positions = new Float32Array(resultCount * 3);
    const normals = new Float32Array(resultCount * 3);
    const uvs = new Float32Array(resultCount * 2);
    for (let vertex = 0; vertex < resultCount; vertex += 1) {
      const base = vertex * result.numProp;
      positions.set(result.vertProperties.subarray(base, base + 3), vertex * 3);
      normals.set(result.vertProperties.subarray(base + NORMAL_CHANNEL, base + NORMAL_CHANNEL + 3), vertex * 3);
      uvs.set(result.vertProperties.subarray(base + UV_CHANNEL, base + UV_CHANNEL + 2), vertex * 2);
    }
    return { positions, normals, uvs, indices: withoutZeroAreaTriangles(positions, result.triVerts) };
  });
}
