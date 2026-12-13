// Deterministic trackside scenery populated from the sibling procedural generators (FloraGen, PropCraft, PolyCraft).
// All models live in public/trackside/*.glb with baked PBR textures (albedo, normal, ORM) and are loaded lazily
// on entering Play mode; repeated flora and props render via THREE.InstancedMesh to keep draw calls low.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createMulberry32 } from '../../core/random/prng';
import {
  surfaceAt,
  TRACK_GRAVEL_INNER,
  TRACK_GRAVEL_OUTER,
  TRACK_INFIELD,
  TRACK_OUTER,
  TRACK_START,
  type TrackPoint,
} from '../../model/play/track';

export interface SceneryPlacement {
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  readonly scale: number;
}

interface OccupiedCircle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface TrackSceneryHandle {
  /** World footprints reserved by buildings/grandstands so vegetation never spawns inside them. */
  readonly occupiedFootprints: readonly OccupiedCircle[];
  dispose(): void;
}

interface LoadedMeshTemplate {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material | THREE.Material[];
  readonly localMatrix: THREE.Matrix4;
}

const SCENERY_SEED = 20261213;
const GROUND_MARGIN_METERS = 185;
const TRACK_RING_SAMPLES = [...TRACK_OUTER, ...TRACK_INFIELD, ...TRACK_GRAVEL_OUTER, ...TRACK_GRAVEL_INNER];

function minimumDistanceToRing(x: number, z: number, ring: readonly TrackPoint[]): number {
  let bestSquared = Infinity;
  for (let i = 0; i < ring.length; i += 1) {
    const [px, pz] = ring[i] as TrackPoint;
    const dx = x - px;
    const dz = z - pz;
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared < bestSquared) bestSquared = distanceSquared;
  }
  return Math.sqrt(bestSquared);
}

function disposeMaterialResource(material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    const maps = [
      material.map,
      material.normalMap,
      material.roughnessMap,
      material.metalnessMap,
      material.aoMap,
      material.bumpMap,
      material.displacementMap,
      material.emissiveMap,
      material.alphaMap,
    ];
    for (const texture of new Set(maps)) texture?.dispose();
  }
  material.dispose();
}

function normalizeLoadedMaterial(material: THREE.Material, maxAnisotropy: number): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  for (const texture of [material.map, material.normalMap, material.roughnessMap, material.aoMap, material.metalnessMap]) {
    if (!texture) continue;
    texture.anisotropy = maxAnisotropy;
    texture.needsUpdate = true;
  }
}

export function populateTrackScenery(group: THREE.Group, maxAnisotropy: number): TrackSceneryHandle {
  const random = createMulberry32(SCENERY_SEED);
  const loader = new GLTFLoader();
  const baseUrl = `${import.meta.env.BASE_URL}trackside/`;
  let disposed = false;

  const loadedRoots: THREE.Object3D[] = [];
  const createdInstancedMeshes: THREE.InstancedMesh[] = [];
  const loadedTemplates: LoadedMeshTemplate[] = [];
  const occupied: OccupiedCircle[] = [];

  const startDirX = Math.sin(TRACK_START.heading);
  const startDirZ = Math.cos(TRACK_START.heading);
  const infieldDirX = Math.cos(TRACK_START.heading);
  const infieldDirZ = -Math.sin(TRACK_START.heading);

  const fromStart = (alongMeters: number, infieldMeters: number): { readonly x: number; readonly z: number } => ({
    x: TRACK_START.x + startDirX * alongMeters + infieldDirX * infieldMeters,
    z: TRACK_START.z + startDirZ * alongMeters + infieldDirZ * infieldMeters,
  });

  const isFree = (x: number, z: number, radius: number, ringClearance: number): boolean => {
    if (surfaceAt(x, z).kind !== 'grass') return false;
    if (minimumDistanceToRing(x, z, TRACK_RING_SAMPLES) < ringClearance) return false;
    for (const entry of occupied) {
      if (Math.hypot(x - entry.x, z - entry.z) < radius + entry.radius) return false;
    }
    return true;
  };

  const reserve = (x: number, z: number, radius: number): void => {
    occupied.push({ x, z, radius });
  };

  const loadInstanced = (fileName: string, placements: readonly SceneryPlacement[]): void => {
    if (placements.length === 0) return;
    loader.load(`${baseUrl}${fileName}.glb`, (gltf) => {
      if (disposed) {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach(disposeMaterialResource);
          }
        });
        return;
      }
      gltf.scene.updateMatrixWorld(true);
      const templates: LoadedMeshTemplate[] = [];
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const mats = Array.isArray(object.material) ? object.material : [object.material];
        mats.forEach((m) => normalizeLoadedMaterial(m, maxAnisotropy));
        templates.push({
          geometry: object.geometry,
          material: object.material,
          localMatrix: object.matrixWorld.clone(),
        });
      });

      const dummy = new THREE.Object3D();
      const instanceMatrix = new THREE.Matrix4();
      for (const template of templates) {
        loadedTemplates.push(template);
        const instanced = new THREE.InstancedMesh(template.geometry, template.material, placements.length);
        placements.forEach((item, index) => {
          dummy.position.set(item.x, 0, item.z);
          dummy.rotation.set(0, item.rotationY, 0);
          dummy.scale.setScalar(item.scale);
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

  const loadSingleBuilding = (fileName: string, placement: SceneryPlacement): void => {
    loader.load(`${baseUrl}${fileName}.glb`, (gltf) => {
      if (disposed) {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach(disposeMaterialResource);
          }
        });
        return;
      }
      const model = gltf.scene;
      model.position.set(placement.x, 0, placement.z);
      model.rotation.y = placement.rotationY;
      model.scale.setScalar(placement.scale);
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          const mats = Array.isArray(object.material) ? object.material : [object.material];
          mats.forEach((m) => normalizeLoadedMaterial(m, maxAnisotropy));
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      loadedRoots.push(model);
      group.add(model);
    });
  };

  // Reserve grandstand footprint on the infield side of the start straight.
  const grandstandSpot = fromStart(-8, 25);
  reserve(grandstandSpot.x, grandstandSpot.z, 13);

  // 1. PolyCraft buildings around the start/finish paddock & spectator plaza.
  const paddockNorth = fromStart(16, -29);
  const paddockSouth = fromStart(-14, -29);
  const towerSpot = fromStart(-40, -28);
  const hospitalitySpot = fromStart(44, -29);
  const mediaSpot = fromStart(-62, -31);
  reserve(paddockNorth.x, paddockNorth.z, 14);
  reserve(paddockSouth.x, paddockSouth.z, 14);
  reserve(towerSpot.x, towerSpot.z, 11);
  reserve(hospitalitySpot.x, hospitalitySpot.z, 11);
  reserve(mediaSpot.x, mediaSpot.z, 9);

  loadInstanced('paddock', [
    { ...paddockNorth, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.25 },
    { ...paddockSouth, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.25 },
  ]);
  loadSingleBuilding('tower', { ...towerSpot, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.05 });
  loadSingleBuilding('hospitality', { ...hospitalitySpot, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.05 });
  loadSingleBuilding('media-center', { ...mediaSpot, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.0 });

  // 2. PropCraft main straight floodlights, infield street lights, pit crates, barrels, benches & bins.
  const floodlights: SceneryPlacement[] = [-68, -50, -32, -14, 4, 22, 40, 58].map((along) => ({
    ...fromStart(along, -16),
    rotationY: TRACK_START.heading + Math.PI / 2,
    scale: 1.15,
  }));
  floodlights.forEach((p) => reserve(p.x, p.z, 1.5));
  loadInstanced('prop-floodlight', floodlights);

  const streetLights: SceneryPlacement[] = [];
  for (const along of [-26, -8, 10]) {
    const spot = fromStart(along, 18.5);
    streetLights.push({ ...spot, rotationY: TRACK_START.heading + Math.PI, scale: 1.35 });
    reserve(spot.x, spot.z, 1.2);
  }
  // Outer circuit corner lights and marshal posts sampled evenly along TRACK_GRAVEL_OUTER.
  const marshalStations: { readonly x: number; readonly z: number; readonly inwardAngle: number }[] = [];
  const stationStride = Math.max(18, Math.floor(TRACK_GRAVEL_OUTER.length / 16));
  for (let i = 0; i < TRACK_GRAVEL_OUTER.length; i += stationStride) {
    const [gx, gz] = TRACK_GRAVEL_OUTER[i] as TrackPoint;
    const [ox, oz] = TRACK_OUTER[i] as TrackPoint;
    const dx = gx - ox;
    const dz = gz - oz;
    const len = Math.hypot(dx, dz) || 1;
    const px = gx + (dx / len) * 4.2;
    const pz = gz + (dz / len) * 4.2;
    if (!isFree(px, pz, 2.0, 2.2)) continue;
    const inwardAngle = Math.atan2(-dx, -dz);
    // Avoid duplicating lights right on the main paddock straight.
    if (Math.hypot(px - TRACK_START.x, pz - TRACK_START.z) > 48) {
      streetLights.push({ x: px, z: pz, rotationY: inwardAngle - Math.PI / 2, scale: 1.35 });
      reserve(px, pz, 1.6);
      marshalStations.push({ x: px, z: pz, inwardAngle });
    }
  }
  loadInstanced('prop-street-light', streetLights);

  // PropCraft benches and recycling bins along grandstand & hospitality plaza.
  const benches: SceneryPlacement[] = [];
  const bins: SceneryPlacement[] = [];
  for (const spot of [fromStart(-20, 19), fromStart(-8, 19), fromStart(4, 19)]) {
    benches.push({ ...spot, rotationY: TRACK_START.heading - Math.PI / 2, scale: 1.15 });
    reserve(spot.x, spot.z, 1.5);
  }
  for (const spot of [fromStart(32, -21), fromStart(44, -21), fromStart(-28, -20)]) {
    benches.push({ ...spot, rotationY: TRACK_START.heading + Math.PI / 2, scale: 1.15 });
    reserve(spot.x, spot.z, 1.5);
  }
  for (const spot of [fromStart(-23, 19), fromStart(7, 19), fromStart(35, -21), fromStart(-31, -20)]) {
    bins.push({ ...spot, rotationY: TRACK_START.heading, scale: 1.1 });
    reserve(spot.x, spot.z, 1.0);
  }
  loadInstanced('prop-bench', benches);
  loadInstanced('prop-bin', bins);

  // PropCraft crates stacked beside paddock bays.
  const woodCrates: SceneryPlacement[] = [];
  const toteCrates: SceneryPlacement[] = [];
  for (const cluster of [fromStart(3, -21), fromStart(26, -21), fromStart(-3, -21), fromStart(-22, -21)]) {
    for (let k = 0; k < 2; k += 1) {
      const wx = cluster.x + random.nextRange(-1.3, 1.3);
      const wz = cluster.z + random.nextRange(-1.3, 1.3);
      woodCrates.push({ x: wx, z: wz, rotationY: random.nextRange(0, Math.PI * 2), scale: 1.45 });
      reserve(wx, wz, 0.8);
      const tx = cluster.x + random.nextRange(-1.5, 1.5);
      const tz = cluster.z + random.nextRange(-1.5, 1.5);
      toteCrates.push({ x: tx, z: tz, rotationY: random.nextRange(0, Math.PI * 2), scale: 1.25 });
      reserve(tx, tz, 0.8);
    }
  }
  loadInstanced('prop-crate-wood', woodCrates);
  loadInstanced('prop-crate-tote', toteCrates);

  // PropCraft oil/safety barrels in paddock and around marshal corners.
  const redBarrels: SceneryPlacement[] = [];
  const blueBarrels: SceneryPlacement[] = [];
  const yellowBarrels: SceneryPlacement[] = [];
  const barrelClusters = [
    fromStart(8, -19.5),
    fromStart(-18, -19.5),
    fromStart(29, -20),
    ...marshalStations.filter((_, idx) => idx % 2 === 0).map((s) => ({ x: s.x + Math.cos(s.inwardAngle) * 2.2, z: s.z - Math.sin(s.inwardAngle) * 2.2 })),
  ];
  for (const cluster of barrelClusters) {
    if (surfaceAt(cluster.x, cluster.z).kind !== 'grass') continue;
    for (let c = 0; c < 4; c += 1) {
      const bx = cluster.x + random.nextRange(-1.2, 1.2);
      const bz = cluster.z + random.nextRange(-1.2, 1.2);
      if (surfaceAt(bx, bz).kind !== 'grass') continue;
      const item: SceneryPlacement = { x: bx, z: bz, rotationY: random.nextRange(0, Math.PI * 2), scale: 1.05 };
      const pick = (c + Math.floor(random.nextFloat() * 3)) % 3;
      if (pick === 0) redBarrels.push(item);
      else if (pick === 1) blueBarrels.push(item);
      else yellowBarrels.push(item);
      reserve(bx, bz, 0.6);
    }
  }
  loadInstanced('prop-barrel-red', redBarrels);
  loadInstanced('prop-barrel-blue', blueBarrels);
  loadInstanced('prop-barrel-yellow', yellowBarrels);

  // 3. FloraGen shrubs around paddock plaza, grandstand and circuit borders.
  const roundShrubs: SceneryPlacement[] = [];
  const hedgeShrubs: SceneryPlacement[] = [];
  for (const along of [-32, -24, 34, 38, 42, 48, 52]) {
    const spot = fromStart(along, -21.5);
    if (isFree(spot.x, spot.z, 0.9, 1.2)) {
      (along > 32 ? hedgeShrubs : roundShrubs).push({ ...spot, rotationY: TRACK_START.heading, scale: 1.1 });
      reserve(spot.x, spot.z, 1.0);
    }
  }
  // Track-border shrub clusters just outside the outer gravel shoulder around the full circuit.
  for (let i = 0; i < TRACK_GRAVEL_OUTER.length; i += 9) {
    const [gx, gz] = TRACK_GRAVEL_OUTER[i] as TrackPoint;
    const [ox, oz] = TRACK_OUTER[i] as TrackPoint;
    const dx = gx - ox;
    const dz = gz - oz;
    const len = Math.hypot(dx, dz) || 1;
    const dist = random.nextRange(2.4, 8.5);
    const sx = gx + (dx / len) * dist + random.nextRange(-2, 2);
    const sz = gz + (dz / len) * dist + random.nextRange(-2, 2);
    if (!isFree(sx, sz, 1.1, 2.0)) continue;
    (random.nextFloat() < 0.7 ? roundShrubs : hedgeShrubs).push({
      x: sx,
      z: sz,
      rotationY: random.nextRange(0, Math.PI * 2),
      scale: random.nextRange(0.95, 1.45),
    });
    reserve(sx, sz, 1.2);
  }
  for (let attempts = 0; attempts < 500 && roundShrubs.length + hedgeShrubs.length < 115; attempts += 1) {
    const x = random.nextRange(-GROUND_MARGIN_METERS, GROUND_MARGIN_METERS);
    const z = random.nextRange(-GROUND_MARGIN_METERS, GROUND_MARGIN_METERS);
    if (!isFree(x, z, 1.2, 2.4)) continue;
    const target = random.nextFloat() < 0.68 ? roundShrubs : hedgeShrubs;
    target.push({ x, z, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(0.95, 1.45) });
    reserve(x, z, 1.3);
  }
  loadInstanced('flora-shrub-round', roundShrubs);
  loadInstanced('flora-shrub-hedge', hedgeShrubs);

  // 4. FloraGen palms near paddock/grandstand + diverse Atlantic forest groves across the full circuit.
  const palms: SceneryPlacement[] = [];
  for (const spot of [fromStart(-26, 26), fromStart(10, 26), fromStart(54, -22), fromStart(-48, -22)]) {
    if (isFree(spot.x, spot.z, 2.2, 2.5)) {
      palms.push({ ...spot, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(0.95, 1.2) });
      reserve(spot.x, spot.z, 2.6);
    }
  }
  const treeDefs = [
    { file: 'flora-tree-oak', minScale: 1.15, maxScale: 1.65, radius: 4.2, target: 34 },
    { file: 'flora-tree-jatoba', minScale: 0.78, maxScale: 1.08, radius: 5.5, target: 26 },
    { file: 'flora-tree-cypress', minScale: 0.95, maxScale: 1.35, radius: 2.2, target: 36 },
    { file: 'flora-tree-pine', minScale: 0.9, maxScale: 1.3, radius: 4.2, target: 32 },
    { file: 'flora-tree-araucaria', minScale: 0.9, maxScale: 1.25, radius: 4.5, target: 26 },
    { file: 'flora-tree-palm', minScale: 0.95, maxScale: 1.28, radius: 3.0, target: 20 },
  ] as const;
  const treeBuckets: SceneryPlacement[][] = treeDefs.map((def) => (def.file === 'flora-tree-palm' ? palms : []));

  for (let attempts = 0; attempts < 2800; attempts += 1) {
    const speciesIdx = attempts % treeDefs.length;
    const def = treeDefs[speciesIdx]!;
    const bucket = treeBuckets[speciesIdx]!;
    if (bucket.length >= def.target) {
      if (treeBuckets.every((b, idx) => b.length >= treeDefs[idx]!.target)) break;
      continue;
    }
    const x = random.nextRange(-GROUND_MARGIN_METERS, GROUND_MARGIN_METERS);
    const z = random.nextRange(-GROUND_MARGIN_METERS, GROUND_MARGIN_METERS);
    if (!isFree(x, z, def.radius, def.radius + 2.0)) continue;
    bucket.push({ x, z, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(def.minScale, def.maxScale) });
    reserve(x, z, def.radius);
  }
  treeDefs.forEach((def, idx) => loadInstanced(def.file, treeBuckets[idx]!));

  // 5. FloraGen meadow grass tufts, tall pampas grass and ferns along track shoulders and infield meadows.
  const meadowGrass: SceneryPlacement[] = [];
  const pampasGrass: SceneryPlacement[] = [];
  const wildFerns: SceneryPlacement[] = [];
  const pushGrassVariant = (x: number, z: number): void => {
    const roll = random.nextFloat();
    if (roll < 0.45) {
      meadowGrass.push({ x, z, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(0.65, 0.95) });
    } else if (roll < 0.72) {
      pampasGrass.push({ x, z, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(0.65, 0.95) });
    } else {
      wildFerns.push({ x, z, rotationY: random.nextRange(0, Math.PI * 2), scale: random.nextRange(0.9, 1.35) });
    }
    reserve(x, z, 0.85);
  };
  for (let i = 0; i < TRACK_GRAVEL_OUTER.length; i += 4) {
    const [gx, gz] = TRACK_GRAVEL_OUTER[i] as TrackPoint;
    const [ox, oz] = TRACK_OUTER[i] as TrackPoint;
    const dx = gx - ox;
    const dz = gz - oz;
    const len = Math.hypot(dx, dz) || 1;
    const dist = random.nextRange(1.6, 6.5);
    const x = gx + (dx / len) * dist + random.nextRange(-1.4, 1.4);
    const z = gz + (dz / len) * dist + random.nextRange(-1.4, 1.4);
    if (isFree(x, z, 0.8, 1.2)) pushGrassVariant(x, z);
  }
  for (let i = 0; i < TRACK_GRAVEL_INNER.length; i += 6) {
    const [gx, gz] = TRACK_GRAVEL_INNER[i] as TrackPoint;
    const [ix, iz] = TRACK_INFIELD[i] as TrackPoint;
    const dx = gx - ix;
    const dz = gz - iz;
    const len = Math.hypot(dx, dz) || 1;
    const dist = random.nextRange(1.8, 7.0);
    const x = gx + (dx / len) * dist + random.nextRange(-1.4, 1.4);
    const z = gz + (dz / len) * dist + random.nextRange(-1.4, 1.4);
    if (isFree(x, z, 0.8, 1.2)) pushGrassVariant(x, z);
  }
  for (let attempts = 0; attempts < 1400 && meadowGrass.length + pampasGrass.length + wildFerns.length < 300; attempts += 1) {
    const x = random.nextRange(-175, 175);
    const z = random.nextRange(-175, 175);
    if (!isFree(x, z, 0.9, 1.4)) continue;
    pushGrassVariant(x, z);
  }
  loadInstanced('flora-grass-meadow', meadowGrass);
  loadInstanced('flora-grass-pampas', pampasGrass);
  loadInstanced('flora-wild-fern', wildFerns);

  return {
    occupiedFootprints: occupied,
    dispose: () => {
      disposed = true;
      for (const instanced of createdInstancedMeshes) instanced.dispose();
      for (const template of loadedTemplates) {
        template.geometry.dispose();
        const mats = Array.isArray(template.material) ? template.material : [template.material];
        mats.forEach(disposeMaterialResource);
      }
      for (const root of loadedRoots) {
        root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const mats = Array.isArray(object.material) ? object.material : [object.material];
            mats.forEach(disposeMaterialResource);
          }
        });
      }
    },
  };
}
