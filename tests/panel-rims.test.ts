// Panel rims (body/build.ts): every open edge of a panel's skin is folded inward to its inner shell, so an opened hood or
// lid shows thickness instead of a see-through gap. Unit cases on a unit quad pin which edges get a rim and which way it faces.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPanelRims, createMeshBuilder, finalizeMesh, pushTriangle, pushVertex } from '../src/core/geometry/mesh-math';
import type { MeshData } from '../src/model/assets/contract';

const CORNERS = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] as const;

/** Unit quad in the XZ plane, normal +Y, as CCW triangles; `split` puts each triangle in its own mesh (a seam between parts). */
function quad(split: boolean): MeshData[] {
  const triangles = [[0, 3, 2], [0, 2, 1]] as const;
  const meshes = (split ? triangles.map((t) => [t]) : [triangles]).map((group) => {
    const builder = createMeshBuilder();
    for (const corners of group) {
      const [a, b, c] = corners.map((i) => { const [x, y, z] = CORNERS[i]!; return pushVertex(builder, x, y, z, 0, 1, 0, x, z); });
      pushTriangle(builder, a!, b!, c!);
    }
    return finalizeMesh(builder);
  });
  return meshes;
}

function triangles(mesh: MeshData): { centroid: number[]; normal: number[] }[] {
  const out: { centroid: number[]; normal: number[] }[] = [];
  const p = (v: number, k: number): number => mesh.positions[v * 3 + k] ?? 0;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
    const e1 = [0, 1, 2].map((k) => p(b, k) - p(a, k));
    const e2 = [0, 1, 2].map((k) => p(c, k) - p(a, k));
    out.push({
      centroid: [0, 1, 2].map((k) => (p(a, k) + p(b, k) + p(c, k)) / 3),
      normal: [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!],
    });
  }
  return out;
}

describe('buildPanelRims', () => {
  it('folds each open edge down to the inner shell, facing out of the panel', () => {
    const rims = buildPanelRims(quad(false), 0.05).flatMap(triangles);
    assert.equal(rims.length, 8, 'four open edges, two triangles each; the shared diagonal gets none');
    for (const { centroid, normal } of rims) {
      assert.ok(centroid[1]! <= 0 && centroid[1]! >= -0.05, `rim stays within the panel thickness (y ${centroid[1]})`);
      const outward = (centroid[0]! - 0.5) * normal[0]! + (centroid[2]! - 0.5) * normal[2]!;
      assert.ok(outward > 0, `rim triangle at ${centroid.map((v) => v.toFixed(2))} faces out of the panel`);
    }
  });

  it('treats an edge shared by two meshes of the same panel as closed', () => {
    const rims = buildPanelRims(quad(true), 0.05).map((mesh) => triangles(mesh).length);
    assert.deepEqual(rims, [4, 4]);
  });
});
