// ADR-35 spike: an inline-four engine block built with Manifold booleans, reported as hashes and sizes so the
// same build can be compared across runs and JavaScript engines. Pure: the caller hands in the initialized
// toplevel, because Manifold's WASM only loads asynchronously and the generator contract is synchronous.
import type { Manifold, ManifoldToplevel } from 'manifold-3d';

const BLOCK_SIZE_METERS: readonly [number, number, number] = [0.26, 0.32, 0.46];
const HEAD_SIZE_METERS: readonly [number, number, number] = [0.24, 0.12, 0.44];
const CYLINDER_COUNT = 4;
const BORE_RADIUS_METERS = 0.041;
const BORE_DEPTH_METERS = 0.2;
const BORE_PITCH_METERS = 0.095;
const SPARK_PLUG_RADIUS_METERS = 0.007;
const PULLEY_RADIUS_METERS = 0.075;
const PULLEY_WIDTH_METERS = 0.03;
const CIRCLE_SEGMENTS = 48;
const QUANTIZE_PER_METER = 10_000;
/** Box corners (90°) stay sharp; the shallower breaks around bores and pulley round off. */
const SHARP_EDGE_DEGREES = 75;
const SMOOTH_DIVISIONS = 2;

export interface EngineBlockReport {
  readonly triangles: number;
  readonly vertices: number;
  readonly genus: number;
  readonly volumeCubicMeters: number;
  /** FNV-1a over the exact Float32 bits of every position plus the indices. */
  readonly exactHash: string;
  /** FNV-1a over positions quantized to 0.1 mm plus the indices, like tests/golden.test.ts. */
  readonly quantizedHash: string;
  /** Same exact hash after `smoothBlock`, to see whether Manifold's own smoothing is repeatable too. */
  readonly smoothedExactHash: string;
  readonly smoothedTriangles: number;
}

function fnvDigest(values: Iterable<number>): string {
  let hash = 0x811c9dc5;
  for (const value of values) {
    for (let shift = 0; shift < 32; shift += 8) hash = Math.imul(hash ^ ((value >>> shift) & 0xff), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function boreCenterZ(cylinderIndex: number): number {
  return (cylinderIndex - (CYLINDER_COUNT - 1) / 2) * BORE_PITCH_METERS;
}

/** Vertical cylinder (Manifold builds along +Z) turned to +Y and dropped so its top sits at `topY`. */
function verticalCylinder(toplevel: ManifoldToplevel, radius: number, height: number, topY: number, z: number): Manifold {
  return toplevel.Manifold.cylinder(height, radius, radius, CIRCLE_SEGMENTS).rotate([-90, 0, 0]).translate([0, topY - height, z]);
}

function buildEngineBlock(toplevel: ManifoldToplevel): Manifold {
  const { Manifold: Solid } = toplevel;
  const [blockWidth, blockHeight, blockLength] = BLOCK_SIZE_METERS;
  const [headWidth, headHeight, headLength] = HEAD_SIZE_METERS;
  const block = Solid.cube([blockWidth, blockHeight, blockLength], true).translate([0, blockHeight / 2, 0]);
  const head = Solid.cube([headWidth, headHeight, headLength], true).translate([0, blockHeight + headHeight / 2, 0]);
  const bores = Array.from({ length: CYLINDER_COUNT }, (_, index) =>
    verticalCylinder(toplevel, BORE_RADIUS_METERS, BORE_DEPTH_METERS, blockHeight + 0.001, boreCenterZ(index)),
  );
  const sparkPlugs = Array.from({ length: CYLINDER_COUNT }, (_, index) =>
    verticalCylinder(toplevel, SPARK_PLUG_RADIUS_METERS, headHeight, blockHeight + headHeight + 0.001, boreCenterZ(index)),
  );
  const pulley = Solid.cylinder(PULLEY_WIDTH_METERS, PULLEY_RADIUS_METERS, PULLEY_RADIUS_METERS, CIRCLE_SEGMENTS).translate([
    0,
    blockHeight * 0.3,
    blockLength / 2,
  ]);
  const shell = Solid.union([block.subtract(Solid.union(bores)), head.subtract(Solid.union(sparkPlugs)), pulley]);
  for (const temporary of [block, head, pulley, ...bores, ...sparkPlugs]) temporary.delete();
  return shell;
}

function exactHash(solid: Manifold): string {
  const mesh = solid.getMesh();
  const positionBits = new Uint32Array(mesh.vertProperties.buffer, mesh.vertProperties.byteOffset, mesh.vertProperties.length);
  return fnvDigest([...positionBits, ...mesh.triVerts]);
}

/**
 * Rounds the block the way a cast engine looks. Manifold 4 has no smoothOut: calculateNormals(minSharpAngle) keeps
 * edges above that angle sharp, smoothByNormals() turns the normals into tangents, and refine(n) splits every edge
 * into n pieces along them. Every step returns a new Manifold; intermediates must be deleted. Returns a new
 * Manifold the caller deletes.
 */
function smoothBlock(shell: Manifold): Manifold {
  const withNormals = shell.calculateNormals(SHARP_EDGE_DEGREES);
  const tangents = withNormals.smoothByNormals();
  withNormals.delete();
  const refined = tangents.refine(SMOOTH_DIVISIONS);
  tangents.delete();
  return refined;
}

export function reportEngineBlock(toplevel: ManifoldToplevel): EngineBlockReport {
  const shell = buildEngineBlock(toplevel);
  const smoothed = smoothBlock(shell);
  try {
    const mesh = shell.getMesh();
    const quantized = Array.from(mesh.vertProperties, (value) => Math.round(value * QUANTIZE_PER_METER) | 0);
    return {
      triangles: shell.numTri(),
      vertices: shell.numVert(),
      genus: shell.genus(),
      volumeCubicMeters: shell.volume(),
      exactHash: exactHash(shell),
      quantizedHash: fnvDigest([...quantized, ...mesh.triVerts]),
      smoothedExactHash: exactHash(smoothed),
      smoothedTriangles: smoothed.numTri(),
    };
  } finally {
    smoothed.delete();
    shell.delete();
  }
}
