// The play circuit as simple primitives (ADR-18): grass, asphalt, barrier blocks, speed bumps and a chequered line,
// with ground textures ported from GLSL Studies (core/materials/track-textures.ts).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bakeTrackTexture, type TrackTextureKind } from '../../core/materials/track-textures';
import barrelModel from './trackside/barrel.json';
import cypressTreeModel from './trackside/tree-cypress.json';
import jatobaTreeModel from './trackside/tree-jatoba.json';
import oakTreeModel from './trackside/tree-oak.json';
import pineTreeModel from './trackside/tree-pine.json';
import streetLightModel from './trackside/street-light.json';
import { createMulberry32 } from '../../core/random/prng';
import { BARRIER_THICKNESS, BUMP_LENGTH, groundHeight } from '../../model/play/drive-physics';
import { surfaceAt, TRACK_BUMPS, TRACK_GRAVEL_INNER, TRACK_GRAVEL_OUTER, TRACK_INFIELD, TRACK_OUTER, TRACK_START, TRACK_WALLS, type TrackPoint } from '../../model/play/track';

const BARRIER_HEIGHT = 0.7;
/** Barrier blocks alternate red and white about every this many meters. */
const BLOCK_LENGTH = 2.5;
const CHECKER = 1.3;
// 256 px keeps the bake of the four maps near 0,2 s when entering the circuit (512 px took ~0,8 s).
const TEXTURE_SIZE = 256;
/** Segments of a speed bump profile. */
const BUMP_SEGMENTS = 14;

export interface TrackScene {
  readonly group: THREE.Group;
  dispose(): void;
}

export function buildTrackScene(maxAnisotropy = 1): TrackScene {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const material = (color: number, roughness = 0.95): THREE.MeshStandardMaterial => {
    const created = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    disposables.push(created);
    return created;
  };
  /** A material with baked color and normal maps, repeating every 1 / `repeat` UV units. */
  const textured = (kind: TrackTextureKind, repeat: number, roughness: number, relief: number): THREE.MeshStandardMaterial => {
    const baked = bakeTrackTexture(kind, TEXTURE_SIZE, 41);
    const map = (data: Uint8Array<ArrayBuffer>, colorSpace: THREE.ColorSpace): THREE.DataTexture => {
      const texture = new THREE.DataTexture(data, baked.size, baked.size, THREE.RGBAFormat);
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat, repeat);
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = maxAnisotropy;
      texture.needsUpdate = true;
      disposables.push(texture);
      return texture;
    };
    const created = material(0xffffff, roughness);
    created.map = map(baked.color, THREE.SRGBColorSpace);
    created.normalMap = map(baked.normal, THREE.NoColorSpace);
    created.normalScale.set(relief, relief);
    return created;
  };
  const add = <T extends THREE.Mesh>(mesh: T, y: number): T => {
    disposables.push(mesh.geometry);
    mesh.position.y += y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const flat = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => geometry.rotateX(-Math.PI / 2);

  // Plane UVs run 0..1 over 420 m: one grass tile every 4 m.
  add(new THREE.Mesh(flat(new THREE.PlaneGeometry(420, 420)), textured('grass', 105, 1, 0.9)), -0.03);

  // Shapes live in XY; rotating them onto the ground maps y to −z.
  const ring = (points: readonly TrackPoint[]): THREE.Vector2[] => points.map(([x, z]) => new THREE.Vector2(x, -z));
  const asphalt = new THREE.Shape(ring(TRACK_OUTER));
  asphalt.holes = [new THREE.Path(ring(TRACK_INFIELD))];
  // Shape UVs are meters: one asphalt tile every 3,5 m.
  add(new THREE.Mesh(flat(new THREE.ShapeGeometry(asphalt)), textured('asphalt', 1 / 3.5, 0.86, 0.7)), -0.006);

  // Gravel bands: triangle strips between the asphalt edge ring and its gravel ring (same indexing),
  // tucked under the asphalt so a locally narrower gravel ring never shows through.
  const gravelMaterial = textured('concrete', 1, 0.95, 0.5);
  gravelMaterial.color.set(0xb3a078);
  gravelMaterial.side = THREE.DoubleSide;
  const gravelBand = (inner: readonly TrackPoint[], outer: readonly TrackPoint[]): THREE.BufferGeometry => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let arclength = 0;
    for (let i = 0; i <= inner.length; i += 1) {
      const index = i % inner.length;
      const [ix, iz] = inner[index] as TrackPoint;
      const [ox, oz] = outer[index] as TrackPoint;
      if (i > 0) {
        const [px, pz] = inner[(i - 1) % inner.length] as TrackPoint;
        arclength += Math.hypot(ix - px, iz - pz);
      }
      positions.push(ix, 0, iz, ox, 0, oz);
      uvs.push(arclength / 3.5, 0, arclength / 3.5, 1);
      if (i > 0) {
        const a = (i - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };
  add(new THREE.Mesh(gravelBand(TRACK_OUTER, TRACK_GRAVEL_OUTER), gravelMaterial), -0.012);
  add(new THREE.Mesh(gravelBand(TRACK_GRAVEL_INNER, TRACK_INFIELD), gravelMaterial), -0.012);

  // Speed bumps: the same profile the physics reads, extruded across the track (UVs in meters).
  const bumpMaterial = textured('bump', 1 / 1.6, 0.6, 0.5);
  for (const bump of TRACK_BUMPS) {
    const geometry = new THREE.PlaneGeometry(bump.span, BUMP_LENGTH, Math.ceil(bump.span), BUMP_SEGMENTS).rotateX(-Math.PI / 2);
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let index = 0; index < position.count; index += 1) {
      const across = position.getX(index);
      const along = position.getZ(index);
      position.setY(index, groundHeight(bump.x + along * Math.sin(bump.heading), bump.z + along * Math.cos(bump.heading), [{ ...bump, span: bump.span + 1 }]));
      uv.setXY(index, across, along);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, bumpMaterial);
    mesh.position.set(bump.x, 0, bump.z);
    mesh.rotation.y = bump.heading;
    add(mesh, -0.004);
  }

  const blocks = TRACK_WALLS.flatMap((wall) => wall.flatMap(([ax, az], index) => {
    const [bx, bz] = wall[(index + 1) % wall.length] as TrackPoint;
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.round(length / BLOCK_LENGTH));
    return Array.from({ length: count }, (_, step) => {
      const t = (step + 0.5) / count;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, angle: Math.atan2(bx - ax, bz - az), length: length / count };
    });
  }));
  const box = new THREE.BoxGeometry(1, 1, 1);
  const barriers = new THREE.InstancedMesh(box, textured('concrete', 1, 0.9, 0.6), blocks.length);
  disposables.push(box, barriers);
  const placement = new THREE.Object3D();
  blocks.forEach((block, index) => {
    placement.position.set(block.x, BARRIER_HEIGHT / 2, block.z);
    placement.rotation.y = block.angle;
    // Slightly longer than the step so that corners have no gaps.
    placement.scale.set(BARRIER_THICKNESS, BARRIER_HEIGHT, block.length + 0.1);
    placement.updateMatrix();
    barriers.setMatrixAt(index, placement.matrix);
    barriers.setColorAt(index, new THREE.Color(index % 2 === 0 ? 0xd23b32 : 0xf1f1ee));
  });
  barriers.castShadow = true;
  group.add(barriers);

  // Chequered line across the start/finish straight, aligned with the start heading.
  const [black, white] = [material(0x15161a), material(0xf4f4f2)];
  const startDirectionX = Math.sin(TRACK_START.heading);
  const startDirectionZ = Math.cos(TRACK_START.heading);
  for (let across = -7; across < 7; across += 1) {
    for (let along = 0; along < 2; along += 1) {
      const square = new THREE.Mesh(flat(new THREE.PlaneGeometry(CHECKER, CHECKER)), (across + along) % 2 === 0 ? black : white);
      const acrossMeters = (across + 0.5) * CHECKER;
      const alongMeters = (along - 0.5) * CHECKER;
      square.position.set(
        TRACK_START.x + startDirectionZ * acrossMeters + startDirectionX * alongMeters,
        0,
        TRACK_START.z - startDirectionX * acrossMeters + startDirectionZ * alongMeters,
      );
      square.rotation.y = TRACK_START.heading;
      add(square, -0.002);
    }
  }

  // Trackside scenery from the sibling generators (same maintainer, generated off-repo 13/12/2026 —
  // see THIRD_PARTY_NOTICES.md): FloraGen trees (cypress/pine/oak/jatoba) and PropCraft street light and
  // barrel as merged vertex-colored JSON in ./trackside/, PolyCraft paddock/tower as GLB in
  // public/trackside/ (loaded below). Placements are seeded and rejected off grass: reproducible.
  // The grandstand remains local primitives (no source model exists in the three projects).
  const sceneryRandom = createMulberry32(20261213);
  const infieldDirectionX = Math.cos(TRACK_START.heading);
  const infieldDirectionZ = -Math.sin(TRACK_START.heading);
  /** World point from the start line: `alongMeters` with the driving direction, `infieldMeters` toward the infield (negative is outside). */
  const fromStart = (alongMeters: number, infieldMeters: number): { x: number; z: number } => ({
    x: TRACK_START.x + startDirectionX * alongMeters + infieldDirectionX * infieldMeters,
    z: TRACK_START.z + startDirectionZ * alongMeters + infieldDirectionZ * infieldMeters,
  });
  const sceneryPlacement = new THREE.Object3D();
  const placeInstance = (mesh: THREE.InstancedMesh, index: number, x: number, z: number, scale: number, rotationY: number): void => {
    sceneryPlacement.position.set(x, 0, z);
    sceneryPlacement.rotation.set(0, rotationY, 0);
    sceneryPlacement.scale.setScalar(scale);
    sceneryPlacement.updateMatrix();
    mesh.setMatrixAt(index, sceneryPlacement.matrix);
  };

  interface TracksideModelData {
    readonly positions: readonly number[];
    readonly normals: readonly number[];
    readonly colors: readonly number[];
    readonly indices: readonly number[];
  }
  const tracksideGeometry = (data: TracksideModelData): THREE.BufferGeometry => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...data.positions], 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute([...data.normals], 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute([...data.colors], 3));
    geometry.setIndex([...data.indices]);
    return geometry;
  };
  const tracksideMaterial = material(0xffffff, 0.9);
  tracksideMaterial.vertexColors = true;
  // FloraGen foliage is single-sided cards: both faces must render.
  tracksideMaterial.side = THREE.DoubleSide;

  const TREE_SPECIES = [
    { data: cypressTreeModel, minimumScale: 1.0, maximumScale: 1.35 },
    { data: pineTreeModel, minimumScale: 0.9, maximumScale: 1.3 },
    { data: oakTreeModel, minimumScale: 1.3, maximumScale: 1.9 },
    { data: jatobaTreeModel, minimumScale: 0.8, maximumScale: 1.1 },
  ] as const;
  const treesBySpecies: { x: number; z: number; scale: number; rotationY: number }[][] = TREE_SPECIES.map(() => []);
  for (let attempts = 0; attempts < 1600 && treesBySpecies.reduce((total, list) => total + list.length, 0) < 110; attempts += 1) {
    const x = sceneryRandom.nextRange(-150, 150);
    const z = sceneryRandom.nextRange(-150, 150);
    if (surfaceAt(x, z).kind !== 'grass') continue;
    const speciesIndex = Math.floor(sceneryRandom.nextFloat() * TREE_SPECIES.length);
    const species = TREE_SPECIES[speciesIndex]!;
    treesBySpecies[speciesIndex]!.push({
      x,
      z,
      scale: sceneryRandom.nextRange(species.minimumScale, species.maximumScale),
      rotationY: sceneryRandom.nextRange(0, Math.PI * 2),
    });
  }
  TREE_SPECIES.forEach((species, speciesIndex) => {
    const placements = treesBySpecies[speciesIndex]!;
    const geometry = tracksideGeometry(species.data);
    const instanced = new THREE.InstancedMesh(geometry, tracksideMaterial, placements.length);
    disposables.push(geometry, instanced);
    placements.forEach((tree, index) => placeInstance(instanced, index, tree.x, tree.z, tree.scale, tree.rotationY));
    instanced.castShadow = true;
    instanced.receiveShadow = true;
    group.add(instanced);
  });

  // PropCraft street lights outside the start straight (the model arm points local +x, so the start
  // heading turns it toward the infield/track), scaled up to floodlight height.
  const polePositions = [-70, -50, -30, -10, 10, 30, 50].map((along) => fromStart(along, -13.5));
  polePositions.push(fromStart(-16, -20), fromStart(22, -20));
  const streetLightGeometry = tracksideGeometry(streetLightModel);
  const streetLights = new THREE.InstancedMesh(streetLightGeometry, tracksideMaterial, polePositions.length);
  disposables.push(streetLightGeometry, streetLights);
  polePositions.forEach((position, index) => placeInstance(streetLights, index, position.x, position.z, 1.4, TRACK_START.heading));
  streetLights.castShadow = true;
  group.add(streetLights);

  // PropCraft barrels clustered by the paddock and the grandstand.
  const barrelClusters = [fromStart(6, -19), fromStart(-14, -18), fromStart(-4, 27)];
  const barrelGeometry = tracksideGeometry(barrelModel);
  const barrels = new THREE.InstancedMesh(barrelGeometry, tracksideMaterial, barrelClusters.length * 6);
  disposables.push(barrelGeometry, barrels);
  let barrelIndex = 0;
  for (const cluster of barrelClusters) {
    for (let count = 0; count < 6; count += 1) {
      const x = cluster.x + sceneryRandom.nextRange(-2.2, 2.2);
      const z = cluster.z + sceneryRandom.nextRange(-2.2, 2.2);
      placeInstance(barrels, barrelIndex, x, z, 1, sceneryRandom.nextRange(0, Math.PI * 2));
      barrelIndex += 1;
    }
  }
  barrels.castShadow = true;
  barrels.receiveShadow = true;
  group.add(barrels);

  const sceneryBox = (parent: THREE.Object3D, width: number, height: number, depth: number, sceneryMaterial: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), sceneryMaterial);
    disposables.push(mesh.geometry);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const concreteSceneryMaterial = textured('concrete', 1, 0.95, 0.4);
  concreteSceneryMaterial.color.set(0xbdb8ac);
  const darkSceneryMaterial = material(0x3c4148, 0.8);
  const roofSceneryMaterial = material(0x8c2f26, 0.7);

  // Grandstand on the infield side of the start straight, steps rising away from the track.
  const grandstand = new THREE.Group();
  const grandstandPosition = fromStart(-8, 24);
  grandstand.position.set(grandstandPosition.x, 0, grandstandPosition.z);
  grandstand.rotation.y = TRACK_START.heading + Math.PI / 2;
  sceneryBox(grandstand, 20, 1, 7, concreteSceneryMaterial, 0, 0.5, 0);
  for (let step = 0; step < 5; step += 1) sceneryBox(grandstand, 20, 0.55, 1.3, concreteSceneryMaterial, 0, 1.28 + step * 0.55, -1.8 + step * 1.3);
  const grandstandRoof = sceneryBox(grandstand, 21, 0.25, 8.5, roofSceneryMaterial, 0, 6.4, 0.8);
  grandstandRoof.rotation.x = -0.1;
  for (const postX of [-9, -3, 3, 9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.4, 6), darkSceneryMaterial);
    disposables.push(post.geometry);
    post.position.set(postX, 3.2, 3.2);
    post.castShadow = true;
    grandstand.add(post);
  }
  group.add(grandstand);

  // PolyCraft buildings as GLB (warehouse = paddock, skyscraper = control tower), loaded async into the
  // group; a build disposed before the load lands simply never gets them.
  const loadedBuildings: THREE.Object3D[] = [];
  let sceneryDisposed = false;
  const loadBuilding = (fileName: string, position: { x: number; z: number }, rotationY: number, scale: number): void => {
    new GLTFLoader().load(`${import.meta.env.BASE_URL}trackside/${fileName}.glb`, (gltf) => {
      if (sceneryDisposed) return;
      const model = gltf.scene;
      model.position.set(position.x, 0, position.z);
      model.rotation.y = rotationY;
      model.scale.setScalar(scale);
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      loadedBuildings.push(model);
      group.add(model);
    });
  };
  loadBuilding('paddock', fromStart(10, -27), TRACK_START.heading + Math.PI / 2, 1.6);
  loadBuilding('tower', fromStart(-18, -27), TRACK_START.heading + Math.PI / 2, 1.1);

  return {
    group,
    dispose: () => {
      sceneryDisposed = true;
      disposables.forEach((item) => item.dispose());
      for (const root of loadedBuildings) {
        root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const buildingMaterials = Array.isArray(object.material) ? object.material : [object.material];
            buildingMaterials.forEach((buildingMaterial) => {
              buildingMaterial.map?.dispose();
              buildingMaterial.dispose();
            });
          }
        });
      }
    },
  };
}
