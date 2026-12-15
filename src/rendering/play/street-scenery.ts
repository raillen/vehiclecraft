// Street furniture of the BH slice (ADR-26 addendum): PropCraft street lights on the PBH POSTE points, PBR
// FloraGen trees (ipê-amarelo and jacarandá, multi-LOD bundles) on the medians and block sidewalks, and procedural
// traffic signals on the PBH SINALIZACAO_SEMAFORICA points. Placements are deterministic, loading is lazy, and
// the scenery can be disposed while a model is still arriving.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createMulberry32 } from '../../core/random/prng';
import { groundHeight } from '../../model/play/drive-physics';
import {
  surfaceAt,
  TRACK_CURBS,
  TRACK_MEDIANS,
  TRACK_STREET_LIGHT_POINTS,
  TRACK_TRAFFIC_LIGHT_POINTS,
  type TrackPoint,
} from '../../model/play/track';
import { TRACK_BUILDINGS } from '../../model/play/track-buildings';

const SCENERY_SEED = 20261214;
/** How far the visible sidewalk and median caps stand above the street (the scene's CURB_HEIGHT_METERS). */
const SIDEWALK_RAISE_METERS = 0.15;
const MEDIAN_RAISE_METERS = 0.155;
/** Street trees stand this far apart along a median and along a block's sidewalk edge. */
const MEDIAN_TREE_SPACING_METERS = 18;
const SIDEWALK_TREE_SPACING_METERS = 16;
/** A sidewalk tree stands this far inside the curb, toward the block's centroid. */
const SIDEWALK_TREE_INSET_METERS = 3;
/**
 * A tree never stands this close to a building wall: the widest canopy reaches about 5 m from the trunk, so
 * 4 m let crowns grow through facades.
 */
const TREE_BUILDING_CLEARANCE_METERS = 6;
const TREE_POLE_CLEARANCE_METERS = 3;
/** Trees stay this far inside the square's edge (the barriers stand 50 m inside it). */
const TREE_MARGIN_FROM_EDGE_METERS = 15;
const SQUARE_HALF_SIDE_METERS = 350;
/** FloraGen multi-LOD bundles: the exported trees are 5.52 m tall; street trees stand about 7.5 m. */
const TREE_BASE_SCALE = 1.36;
const TREE_NOMINAL_HEIGHT_METERS = 7.5;
/**
 * LOD screen-height thresholds from the FloraGen manifests (LOD0 below 0.45 of the screen height, LOD1 below
 * 0.18), turned into distances at a reference 55-degree vertical field of view.
 */
const TREE_LOD_SCREEN_HEIGHT_FRACTIONS: readonly [number, number] = [0.45, 0.18];
const TREE_LOD_REFERENCE_VERTICAL_FOV_DEGREES = 55;
const treeLodDistanceFor = (screenHeightFraction: number): number =>
  TREE_NOMINAL_HEIGHT_METERS /
  (2 * Math.tan((TREE_LOD_REFERENCE_VERTICAL_FOV_DEGREES * Math.PI) / 360) * screenHeightFraction);
/** Traffic signal geometry, in local metres: the arm reaches over the street along +X. */
const SIGNAL_POLE_HEIGHT_METERS = 4.2;
const SIGNAL_ARM_LENGTH_METERS = 2.6;
const SIGNAL_ARM_HEIGHT_METERS = 4.15;
const SIGNAL_HEAD_CENTER_METERS = 2.5;
const SIGNAL_HEAD_HEIGHT_METERS = 3.65;

export interface StreetSceneryHandle {
  dispose(): void;
}

interface SceneryPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
  readonly scale: number;
}

interface LoadedMeshTemplate {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material | THREE.Material[];
  readonly localMatrix: THREE.Matrix4;
}

/** Height of the visible ground surface at (x, z): the physics ground plus the cap raise of its surface. */
function surfaceRaiseAt(x: number, z: number): number {
  const kind = surfaceAt(x, z).kind;
  return kind === 'sidewalk' ? SIDEWALK_RAISE_METERS : kind === 'grass' ? MEDIAN_RAISE_METERS : 0;
}

const groundPlacement = (x: number, z: number, rotationY: number, scale: number): SceneryPlacement => ({
  x,
  y: groundHeight(x, z) + surfaceRaiseAt(x, z),
  z,
  rotationY,
  scale,
});

const centroidOf = (ring: readonly TrackPoint[]): TrackPoint => {
  const [sumX, sumZ] = ring.reduce(
    (totals, [x, z]) => [totals[0] + x, totals[1] + z],
    [0, 0] as [number, number],
  );
  return [sumX / ring.length, sumZ / ring.length];
};

/** Points every `spacing` metres along the ring's perimeter, starting at its first corner. */
function pointsAlongRing(ring: readonly TrackPoint[], spacingMeters: number): TrackPoint[] {
  const points: TrackPoint[] = [];
  let carriedMeters = 0;
  ring.forEach(([ax, az], index) => {
    const [bx, bz] = ring[(index + 1) % ring.length] as TrackPoint;
    const length = Math.hypot(bx - ax, bz - az);
    let along = spacingMeters - carriedMeters;
    while (along < length) {
      points.push([ax + ((bx - ax) * along) / length, az + ((bz - az) * along) / length]);
      along += spacingMeters;
    }
    carriedMeters = (carriedMeters + length) % spacingMeters;
  });
  return points;
}

/** The point moved from `point` toward `toward` by `meters` (never past the target). */
function insetToward(point: TrackPoint, toward: TrackPoint, meters: number): TrackPoint {
  const distance = Math.hypot(toward[0] - point[0], toward[1] - point[1]);
  const step = Math.min(meters, distance * 0.5);
  return distance === 0 ? point : [point[0] + ((toward[0] - point[0]) / distance) * step, point[1] + ((toward[1] - point[1]) / distance) * step];
}

/** Closest distance from (x, z) to any segment of the ring. */
function distanceToRing(x: number, z: number, ring: readonly TrackPoint[]): number {
  return Math.min(
    ...ring.map(([ax, az], index) => {
      const [bx, bz] = ring[(index + 1) % ring.length] as TrackPoint;
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t);
    }),
  );
}

const buildingRings: readonly (readonly TrackPoint[])[] = TRACK_BUILDINGS.map(({ footprint }) =>
  Array.from({ length: footprint.length / 2 }, (_, index): TrackPoint => [footprint[index * 2] ?? 0, footprint[index * 2 + 1] ?? 0]),
);

/** Even-odd point-in-polygon test, so a tree never lands inside a footprint however deep inside it is. */
function isInsideRing(x: number, z: number, ring: readonly TrackPoint[]): boolean {
  let inside = false;
  ring.forEach(([xi, zi], index) => {
    const [xj, zj] = ring[(index + ring.length - 1) % ring.length] as TrackPoint;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  });
  return inside;
}

/** Street trees: along every median, and inside every block's curb where no building or pole is in the way. */
function treePlacements(random: () => number): SceneryPlacement[] {
  const placements: SceneryPlacement[] = [];
  const addTree = ([x, z]: TrackPoint): void => {
    placements.push(groundPlacement(x, z, random() * Math.PI * 2, 0.8 + random() * 0.25));
  };
  for (const median of TRACK_MEDIANS) {
    const centroid = centroidOf(median);
    for (const point of pointsAlongRing(median, MEDIAN_TREE_SPACING_METERS)) {
      const candidate = insetToward(point, centroid, 1.5);
      // A narrow median inset can leave the grass; a tree on asphalt stands on the wrong surface height too.
      if (surfaceAt(candidate[0], candidate[1]).kind !== 'grass') continue;
      if (buildingRings.some((ring) => isInsideRing(candidate[0], candidate[1], ring))) continue;
      addTree(candidate);
    }
  }
  for (const curb of TRACK_CURBS) {
    const centroid = centroidOf(curb);
    for (const point of pointsAlongRing(curb, SIDEWALK_TREE_SPACING_METERS)) {
      const candidate = insetToward(point, centroid, SIDEWALK_TREE_INSET_METERS);
      const [x, z] = candidate;
      if (Math.abs(x) > SQUARE_HALF_SIDE_METERS - TREE_MARGIN_FROM_EDGE_METERS) continue;
      if (Math.abs(z) > SQUARE_HALF_SIDE_METERS - TREE_MARGIN_FROM_EDGE_METERS) continue;
      if (surfaceAt(x, z).kind !== 'sidewalk') continue;
      if (buildingRings.some((ring) => isInsideRing(x, z, ring))) continue;
      if (buildingRings.some((ring) => distanceToRing(x, z, ring) < TREE_BUILDING_CLEARANCE_METERS)) continue;
      if (TRACK_STREET_LIGHT_POINTS.some(([poleX, poleZ]) => Math.hypot(x - poleX, z - poleZ) < TREE_POLE_CLEARANCE_METERS)) continue;
      addTree(candidate);
    }
  }
  return placements;
}

function disposeLoadedMaterial(material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    const maps = [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.aoMap, material.bumpMap];
    for (const texture of new Set(maps)) texture?.dispose();
  }
  material.dispose();
}

function normalizeLoadedMaterial(material: THREE.Material, maxAnisotropy: number): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  for (const texture of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap]) {
    if (texture) texture.anisotropy = maxAnisotropy;
  }
}

/** Traffic signals as instanced primitives: a pole, an arm over the street, a head and its three lamps. */
function buildTrafficSignals(group: THREE.Group, disposables: { dispose(): void }[]): void {
  const placements = TRACK_TRAFFIC_LIGHT_POINTS.map(([x, z]) => groundPlacement(x, z, Math.atan2(z, -x), 1));
  if (placements.length === 0) return;
  const dummy = new THREE.Object3D();
  const addInstanced = (geometry: THREE.BufferGeometry, material: THREE.Material, castShadow: boolean): void => {
    const instanced = new THREE.InstancedMesh(geometry, material, placements.length);
    placements.forEach((placement, index) => {
      dummy.position.set(placement.x, placement.y, placement.z);
      dummy.rotation.set(0, placement.rotationY, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    instanced.castShadow = castShadow;
    instanced.receiveShadow = true;
    disposables.push(geometry, material, instanced);
    group.add(instanced);
  };
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x4a4d4f, metalness: 0.6, roughness: 0.55 });
  addInstanced(new THREE.CylinderGeometry(0.09, 0.11, SIGNAL_POLE_HEIGHT_METERS, 8).translate(0, SIGNAL_POLE_HEIGHT_METERS / 2, 0), poleMaterial, true);
  addInstanced(
    new THREE.BoxGeometry(SIGNAL_ARM_LENGTH_METERS, 0.12, 0.12).translate(SIGNAL_ARM_LENGTH_METERS / 2, SIGNAL_ARM_HEIGHT_METERS, 0),
    poleMaterial,
    true,
  );
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0x1c1e20, metalness: 0.3, roughness: 0.7 });
  addInstanced(new THREE.BoxGeometry(0.3, 0.95, 0.42).translate(SIGNAL_HEAD_CENTER_METERS, SIGNAL_HEAD_HEIGHT_METERS, 0), headMaterial, true);
  const lampColors: readonly { readonly name: string; readonly offsetMeters: number; readonly emissive: number }[] = [
    { name: 'red', offsetMeters: 0.3, emissive: 0xff2d20 },
    { name: 'yellow', offsetMeters: 0, emissive: 0xffb020 },
    { name: 'green', offsetMeters: -0.3, emissive: 0x2fe06a },
  ];
  for (const lamp of lampColors) {
    const lampMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: lamp.emissive,
      emissiveIntensity: 1.4,
      name: `signal-${lamp.name}`,
    });
    addInstanced(
      new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10).rotateZ(Math.PI / 2).translate(2.32, SIGNAL_HEAD_HEIGHT_METERS + lamp.offsetMeters, 0),
      lampMaterial,
      false,
    );
  }
}

export function populateStreetScenery(group: THREE.Group, maxAnisotropy: number): StreetSceneryHandle {
  const random = createMulberry32(SCENERY_SEED);
  const nextRandom = (): number => random.nextFloat();
  const disposables: { dispose(): void }[] = [];
  let disposed = false;
  const loadedTemplates: LoadedMeshTemplate[] = [];
  const createdInstancedMeshes: THREE.InstancedMesh[] = [];
  const createdTreeLods: THREE.LOD[] = [];
  const loader = new GLTFLoader();
  const baseUrl = `${import.meta.env.BASE_URL}trackside/`;

  buildTrafficSignals(group, disposables);

  const extractLoadedTemplates = (sceneRoot: THREE.Object3D): LoadedMeshTemplate[] => {
    const templates: LoadedMeshTemplate[] = [];
    sceneRoot.updateMatrixWorld(true);
    sceneRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => normalizeLoadedMaterial(material, maxAnisotropy));
      templates.push({ geometry: object.geometry, material: object.material, localMatrix: object.matrixWorld.clone() });
    });
    return templates;
  };

  const loadInstancedPlacements = (fileName: string, placements: readonly SceneryPlacement[]): void => {
    if (placements.length === 0) return;
    loader.load(`${baseUrl}${fileName}.glb`, (gltf) => {
      const templates = extractLoadedTemplates(gltf.scene);
      if (disposed) {
        for (const template of templates) {
          template.geometry.dispose();
          (Array.isArray(template.material) ? template.material : [template.material]).forEach(disposeLoadedMaterial);
        }
        return;
      }
      const dummy = new THREE.Object3D();
      const instanceMatrix = new THREE.Matrix4();
      for (const template of templates) {
        loadedTemplates.push(template);
        const instanced = new THREE.InstancedMesh(template.geometry, template.material, placements.length);
        placements.forEach((placement, index) => {
          dummy.position.set(placement.x, placement.y, placement.z);
          dummy.rotation.set(0, placement.rotationY, 0);
          dummy.scale.setScalar(placement.scale);
          dummy.updateMatrix();
          instanceMatrix.multiplyMatrices(dummy.matrix, template.localMatrix);
          instanced.setMatrixAt(index, instanceMatrix);
        });
        instanced.instanceMatrix.needsUpdate = true;
        instanced.castShadow = true;
        instanced.receiveShadow = true;
        createdInstancedMeshes.push(instanced);
        group.add(instanced);
      }
    });
  };

  // 1. Street lights on every PBH pole point, arm turned back toward the middle of the square.
  loadInstancedPlacements(
    'prop-street-light',
    TRACK_STREET_LIGHT_POINTS.map(([x, z]) => groundPlacement(x, z, Math.atan2(-x, -z), 1)),
  );

  // 2. Street trees: FloraGen PBR multi-LOD bundles (faceted style, not the cartoon-cozy GLBs), one THREE.LOD
  // per placement with the three levels sharing geometries and materials, switching at the manifest thresholds.
  interface TreeSpeciesDefinition {
    readonly lodDirectory: string;
    readonly lodFileNames: readonly [string, string, string];
  }
  const TREE_SPECIES_DEFINITIONS: readonly TreeSpeciesDefinition[] = [
    {
      lodDirectory: 'ipe',
      lodFileNames: ['flora-tree-ipe-amarelo-lod0.glb', 'flora-tree-ipe-amarelo-lod1.glb', 'flora-tree-ipe-amarelo-lod2.glb'],
    },
    {
      lodDirectory: 'jacaranda',
      lodFileNames: ['flora-tree-jacaranda-lod0.glb', 'flora-tree-jacaranda-lod1.glb', 'flora-tree-jacaranda-lod2.glb'],
    },
  ];
  const loadTreeSpecies = (definition: TreeSpeciesDefinition, placements: readonly SceneryPlacement[]): void => {
    const templatesByLevel: (readonly LoadedMeshTemplate[] | undefined)[] = [undefined, undefined, undefined];
    definition.lodFileNames.forEach((fileName, level) => {
      loader.load(
        `${baseUrl}${definition.lodDirectory}/${fileName}`,
        (gltf) => {
          const templates = extractLoadedTemplates(gltf.scene);
          if (disposed) {
            for (const template of templates) {
              template.geometry.dispose();
              (Array.isArray(template.material) ? template.material : [template.material]).forEach(disposeLoadedMaterial);
            }
            return;
          }
          templatesByLevel[level] = templates;
          loadedTemplates.push(...templates);
          if (!templatesByLevel.every((levelTemplates) => levelTemplates !== undefined)) return;
          const lodDistances: readonly [number, number, number] = [
            0,
            treeLodDistanceFor(TREE_LOD_SCREEN_HEIGHT_FRACTIONS[0]),
            treeLodDistanceFor(TREE_LOD_SCREEN_HEIGHT_FRACTIONS[1]),
          ];
          for (const placement of placements) {
            const treeLod = new THREE.LOD();
            treeLod.position.set(placement.x, placement.y, placement.z);
            treeLod.rotation.y = placement.rotationY;
            treeLod.scale.setScalar(placement.scale * TREE_BASE_SCALE);
            templatesByLevel.forEach((levelTemplates, levelIndex) => {
              const levelGroup = new THREE.Group();
              for (const template of levelTemplates as readonly LoadedMeshTemplate[]) {
                const mesh = new THREE.Mesh(template.geometry, template.material);
                mesh.matrixAutoUpdate = false;
                mesh.matrix.copy(template.localMatrix);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                levelGroup.add(mesh);
              }
              treeLod.addLevel(levelGroup, lodDistances[levelIndex] ?? 0);
            });
            createdTreeLods.push(treeLod);
            group.add(treeLod);
          }
        },
        undefined,
        (error) => console.error(`street-scenery: failed to load ${fileName}`, error),
      );
    });
  };
  const trees = treePlacements(nextRandom);
  TREE_SPECIES_DEFINITIONS.forEach((definition, speciesIndex) => {
    loadTreeSpecies(
      definition,
      trees.filter((_, index) => index % TREE_SPECIES_DEFINITIONS.length === speciesIndex),
    );
  });

  return {
    dispose: () => {
      disposed = true;
      disposables.forEach((item) => item.dispose());
      createdInstancedMeshes.forEach((mesh) => {
        group.remove(mesh);
        mesh.dispose();
      });
      createdTreeLods.forEach((treeLod) => group.remove(treeLod));
      const disposedGeometries = new Set<THREE.BufferGeometry>();
      const disposedMaterials = new Set<THREE.Material>();
      for (const template of loadedTemplates) {
        if (!disposedGeometries.has(template.geometry)) {
          disposedGeometries.add(template.geometry);
          template.geometry.dispose();
        }
        for (const material of Array.isArray(template.material) ? template.material : [template.material]) {
          if (!disposedMaterials.has(material)) {
            disposedMaterials.add(material);
            disposeLoadedMaterial(material);
          }
        }
      }
    },
  };
}
