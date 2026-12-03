import * as THREE from 'three';
import type { AssetPart, ArtisticStyleId, NamedPivot } from '../../model/assets/contract';
import type { MaterialFactory } from '../materials/material-factory';

export function createGeometryFromPart(part: AssetPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(part.mesh.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(part.mesh.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(part.mesh.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(part.mesh.indices, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

export interface PartsGroup {
  readonly root: THREE.Group;
  /** Pivot id → node sitting on the pivot origin; rotating or moving it animates its parts (ADR-09). */
  readonly pivots: ReadonlyMap<string, THREE.Object3D>;
  readonly parts: ReadonlyMap<string, THREE.Mesh>;
}

const depthOf = (pivot: NamedPivot, byId: ReadonlyMap<string, NamedPivot>): number =>
  pivot.parentPivotId ? 1 + depthOf(byId.get(pivot.parentPivotId) ?? { ...pivot, parentPivotId: null }, byId) : 0;

/** One THREE.Mesh per part, nested under its deepest pivot node: the same hierarchy as the GLB. */
export function buildPartsGroup(
  parts: readonly AssetPart[],
  style: ArtisticStyleId,
  materials: MaterialFactory,
  pivots: readonly NamedPivot[] = [],
): PartsGroup {
  const root = new THREE.Group();
  const byId = new Map(pivots.map((pivot) => [pivot.id, pivot]));
  const pivotNodes = new Map<string, THREE.Object3D>();
  for (const pivot of [...pivots].sort((a, b) => depthOf(a, byId) - depthOf(b, byId))) {
    const parent = pivot.parentPivotId ? byId.get(pivot.parentPivotId) : undefined;
    const node = new THREE.Group();
    node.name = pivot.id;
    const base = parent?.origin ?? [0, 0, 0];
    node.position.set(pivot.origin[0] - base[0], pivot.origin[1] - base[1], pivot.origin[2] - base[2]);
    ((parent ? pivotNodes.get(parent.id) : undefined) ?? root).add(node);
    pivotNodes.set(pivot.id, node);
  }
  const partMeshes = new Map<string, THREE.Mesh>();
  for (const part of parts) {
    const owner = pivots.filter((pivot) => pivot.partIds.includes(part.partId)).sort((a, b) => depthOf(b, byId) - depthOf(a, byId))[0];
    const base = owner?.origin ?? [0, 0, 0];
    const mesh = new THREE.Mesh(createGeometryFromPart(part), materials.get(part.material, style));
    mesh.name = part.partId;
    const p = part.transform.position;
    mesh.position.set(p[0] - base[0], p[1] - base[1], p[2] - base[2]);
    mesh.renderOrder = part.material.opacity < 0.999 ? 2 : 0;
    ((owner ? pivotNodes.get(owner.id) : undefined) ?? root).add(mesh);
    partMeshes.set(part.partId, mesh);
  }
  return { root, pivots: pivotNodes, parts: partMeshes };
}

/** Disposes geometries only; materials and textures belong to the shared MaterialFactory cache. */
export function disposeGroupGeometry(group: THREE.Object3D): void {
  group.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) object.geometry.dispose();
  });
}
