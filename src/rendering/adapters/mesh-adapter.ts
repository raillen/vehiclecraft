import * as THREE from 'three';
import type { AssetPart, ArtisticStyleId } from '../../model/assets/contract';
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

/** One THREE.Mesh per part, positioned at the part node origin (same hierarchy as the GLB). */
export function buildPartsGroup(parts: readonly AssetPart[], style: ArtisticStyleId, materials: MaterialFactory): THREE.Group {
  const group = new THREE.Group();
  for (const part of parts) {
    const mesh = new THREE.Mesh(createGeometryFromPart(part), materials.get(part.material, style));
    mesh.name = part.partId;
    mesh.position.set(...part.transform.position);
    mesh.renderOrder = part.material.opacity < 0.999 ? 2 : 0;
    group.add(mesh);
  }
  return group;
}

/** Disposes geometries only; materials and textures belong to the shared MaterialFactory cache. */
export function disposeGroupGeometry(group: THREE.Object3D): void {
  group.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) object.geometry.dispose();
  });
}
