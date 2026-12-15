// The Pirulito circuit scene (ADR-27): a closed lap around the Praça Sete obelisk on the BHMap terrain.
// The asphalt, kerbs and guardrail are ribbons draped on the model centreline samples (circuit.ts) at the
// physics ground height, so what is drawn is exactly what is driven. The infield holds the Pirulito on its
// plaza; outside the guardrail a grandstand, floodlights, low-poly trees and the downtown facade kits as a
// distant backdrop ring close the horizon. Sun and sky come from track-scene's addSunAndSky, shared with
// the street city.
import * as THREE from 'three';
import { createMulberry32 } from '../../core/random/prng';
import { groundHeight } from '../../model/play/drive-physics';
import {
  CIRCUIT_CENTERLINE,
  CIRCUIT_GUARDRAIL_LINE,
  CIRCUIT_INNER_EDGE,
  CIRCUIT_INNER_KERB_EDGE,
  CIRCUIT_KERB_WIDTH_METERS,
  CIRCUIT_OUTER_EDGE,
  CIRCUIT_OUTER_KERB_EDGE,
  CIRCUIT_OUTWARD_NORMALS,
  CIRCUIT_PIRULITO_POSITION,
  CIRCUIT_START,
  CIRCUIT_TANGENTS,
  CIRCUIT_WIDTH_METERS,
  nearestCircuitSampleIndex,
} from '../../model/play/circuit';
import { FACADE_KITS } from '../../model/play/facade-kits';
import { addSunAndSky, type TrackScene } from './track-scene';
import type { TrackPoint } from '../../model/play/track-layout';

const SCENE_SEED = 20261215;
/** Ground detail plane half-side and grid step: the plane follows the terrain at this resolution. */
const GROUND_PLANE_HALF_SIDE_METERS = 280;
const GROUND_PLANE_SEGMENTS = 110;
const ASPHALT_RAISE_METERS = 0.07;
const KERB_RAISE_METERS = 0.045;
const START_LINE_RAISE_METERS = 0.12;
/** Texture repeats along the lap: one asphalt canvas per 14 m (dash included), one kerb stripe pair per 3 m. */
const ASPHALT_REPEAT_METERS = 14;
const KERB_REPEAT_METERS = 3;
const GRASS_TILE_METERS = 9;
/** Guardrail between these heights above the ground at its line. */
const GUARDRAIL_BOTTOM_METERS = 0.35;
const GUARDRAIL_TOP_METERS = 0.95;
/** Trees keep off the track by this distance to the centreline (asphalt half plus run-off). */
const TREE_TRACK_CLEARANCE_METERS = 11;
const TREE_MAXIMUM_COUNT = 80;
/** Backdrop buildings stand on a ring at this radius band from the Pirulito. */
const BACKDROP_MIN_RADIUS_METERS = 180;
const BACKDROP_MAX_RADIUS_METERS = 245;
const BACKDROP_BUILDING_COUNT = 26;
/** Plaza paving around the Pirulito. */
const PLAZA_RADIUS_METERS = 17;

function createCanvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D, random: () => number) => void, maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const random = createMulberry32(seed);
  draw(context, () => random.nextFloat());
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(512, 256, (context, random) => {
    context.fillStyle = '#33363a';
    context.fillRect(0, 0, 512, 256);
    for (let speck = 0; speck < 5200; speck += 1) {
      const shade = 38 + Math.floor(random() * 42);
      context.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
      context.fillRect(random() * 512, random() * 256, 1 + random() * 2.4, 1 + random() * 1.6);
    }
    context.fillStyle = '#e8e4d8';
    context.fillRect(0, 10, 512, 6);
    context.fillRect(0, 240, 512, 6);
    context.fillRect(0, 124, 190, 8);
  }, maxAnisotropy, 712367);
}

function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (context, random) => {
    context.fillStyle = '#5d7a38';
    context.fillRect(0, 0, 256, 256);
    for (let speck = 0; speck < 4200; speck += 1) {
      const green = 88 + Math.floor(random() * 62);
      context.fillStyle = random() > 0.08 ? `rgb(${green - 34},${green},${green - 52})` : 'rgb(122,104,66)';
      context.fillRect(random() * 256, random() * 256, 1 + random() * 3, 2 + random() * 4);
    }
  }, maxAnisotropy, 918273);
}

function createKerbStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(128, 32, (context) => {
    context.fillStyle = '#c93a2e';
    context.fillRect(0, 0, 64, 32);
    context.fillStyle = '#ece5d4';
    context.fillRect(64, 0, 64, 32);
  }, maxAnisotropy, 111);
}

function createCheckerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  // Canvas x runs along the 4 m depth of the start line (2 squares), canvas y across the 13 m width (8 squares).
  return createCanvasTexture(64, 256, (context) => {
    for (let column = 0; column < 2; column += 1) {
      for (let row = 0; row < 8; row += 1) {
        context.fillStyle = (column + row) % 2 === 0 ? '#17181a' : '#f0ece0';
        context.fillRect(column * 32, row * 32, 32, 32);
      }
    }
  }, maxAnisotropy, 222);
}

/** Cumulative centreline distance at each sample, for texture u coordinates. */
const sampleDistancesMeters: readonly number[] = (() => {
  const distances = [0];
  for (let index = 1; index <= CIRCUIT_CENTERLINE.length; index += 1) {
    const point = CIRCUIT_CENTERLINE[index % CIRCUIT_CENTERLINE.length] as TrackPoint;
    const previous = CIRCUIT_CENTERLINE[index - 1] as TrackPoint;
    distances.push((distances[index - 1] ?? 0) + Math.hypot(point[0] - previous[0], point[1] - previous[1]));
  }
  return distances;
})();

/** Flat ribbon between two edge lines, draped on the ground; v runs 0→1 across, u repeats every `repeatMeters`. */
function buildRibbonGeometry(firstEdge: readonly TrackPoint[], secondEdge: readonly TrackPoint[], raiseMeters: number, repeatMeters: number): THREE.BufferGeometry {
  const sampleCount = firstEdge.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index < sampleCount; index += 1) {
    const first = firstEdge[index] as TrackPoint;
    const second = secondEdge[index] as TrackPoint;
    positions.push(first[0], groundHeight(first[0], first[1]) + raiseMeters, first[1]);
    positions.push(second[0], groundHeight(second[0], second[1]) + raiseMeters, second[1]);
    const u = (sampleDistancesMeters[index] ?? 0) / repeatMeters;
    uvs.push(u, 0, u, 1);
  }
  for (let index = 0; index < sampleCount; index += 1) {
    const next = (index + 1) % sampleCount;
    const base = index * 2;
    const nextBase = next * 2;
    // Wound so the normal faces up for this loop's driving direction (inner edge first, centreline order).
    indices.push(base, nextBase, base + 1, base + 1, nextBase, nextBase + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Vertical ribbon along a line (the guardrail band), draped on the ground. */
function buildVerticalRibbonGeometry(line: readonly TrackPoint[], bottomMeters: number, topMeters: number): THREE.BufferGeometry {
  const sampleCount = line.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index < sampleCount; index += 1) {
    const point = line[index] as TrackPoint;
    const ground = groundHeight(point[0], point[1]);
    positions.push(point[0], ground + bottomMeters, point[1]);
    positions.push(point[0], ground + topMeters, point[1]);
    uvs.push((sampleDistancesMeters[index] ?? 0) / 2, 0, (sampleDistancesMeters[index] ?? 0) / 2, 1);
  }
  for (let index = 0; index < sampleCount; index += 1) {
    const next = (index + 1) % sampleCount;
    const base = index * 2;
    const nextBase = next * 2;
    indices.push(base, base + 1, nextBase, base + 1, nextBase + 1, nextBase);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Lifts a flat ring/circle geometry onto the terrain plus a raise, vertex by vertex. */
function drapeOnGround(geometry: THREE.BufferGeometry, raiseMeters: number): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index += 1) {
    position.setY(index, groundHeight(position.getX(index), position.getZ(index)) + raiseMeters);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const distanceToCenterline = (x: number, z: number): number =>
  Math.min(...CIRCUIT_CENTERLINE.map(([centerX, centerZ]) => Math.hypot(centerX - x, centerZ - z)));

export function buildCircuitScene(maxAnisotropy = 1): TrackScene {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const random = createMulberry32(SCENE_SEED);
  const nextRandom = (): number => random.nextFloat();

  const addMesh = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], parent: THREE.Object3D = group): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    disposables.push(geometry);
    parent.add(mesh);
    return mesh;
  };
  const addStandardMaterial = (options: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const material = new THREE.MeshStandardMaterial(options);
    disposables.push(material);
    return material;
  };

  // 1. Ground: grass plane on the terrain, and a far disc below it past the plane edge (same shortcut as the city).
  const grassTexture = createGrassTexture(maxAnisotropy);
  disposables.push(grassTexture);
  const groundGeometry = new THREE.PlaneGeometry(GROUND_PLANE_HALF_SIDE_METERS * 2, GROUND_PLANE_HALF_SIDE_METERS * 2, GROUND_PLANE_SEGMENTS, GROUND_PLANE_SEGMENTS).rotateX(-Math.PI / 2);
  {
    const position = groundGeometry.getAttribute('position');
    const uv = groundGeometry.getAttribute('uv');
    for (let index = 0; index < position.count; index += 1) {
      const x = position.getX(index);
      const z = position.getZ(index);
      position.setY(index, groundHeight(x, z));
      uv.setXY(index, x / GRASS_TILE_METERS, z / GRASS_TILE_METERS);
    }
    groundGeometry.computeVertexNormals();
  }
  const ground = addMesh(groundGeometry, addStandardMaterial({ map: grassTexture, roughness: 1, metalness: 0 }));
  ground.receiveShadow = true;
  const outerGround = addMesh(
    new THREE.CircleGeometry(1500, 48).rotateX(-Math.PI / 2).translate(0, -18.5, 0),
    addStandardMaterial({ color: 0x66624f, roughness: 1, metalness: 0 }),
  );
  outerGround.receiveShadow = true;

  // 2. Asphalt lap, kerbs, start line.
  const asphaltTexture = createAsphaltTexture(maxAnisotropy);
  disposables.push(asphaltTexture);
  const asphalt = addMesh(
    buildRibbonGeometry(CIRCUIT_INNER_EDGE, CIRCUIT_OUTER_EDGE, ASPHALT_RAISE_METERS, ASPHALT_REPEAT_METERS),
    addStandardMaterial({ map: asphaltTexture, roughness: 0.94, metalness: 0 }),
  );
  asphalt.receiveShadow = true;
  const kerbTexture = createKerbStripeTexture(maxAnisotropy);
  disposables.push(kerbTexture);
  const kerbMaterial = addStandardMaterial({ map: kerbTexture, roughness: 0.85, metalness: 0 });
  for (const [firstEdge, secondEdge] of [
    [CIRCUIT_INNER_EDGE, CIRCUIT_INNER_KERB_EDGE],
    [CIRCUIT_OUTER_EDGE, CIRCUIT_OUTER_KERB_EDGE],
  ] as const) {
    const kerb = addMesh(buildRibbonGeometry(firstEdge, secondEdge, KERB_RAISE_METERS, KERB_REPEAT_METERS), kerbMaterial);
    kerb.receiveShadow = true;
  }
  const checkerTexture = createCheckerTexture(maxAnisotropy);
  disposables.push(checkerTexture);
  const startTangent = CIRCUIT_TANGENTS[0] as readonly [number, number];
  const startLine = addMesh(
    new THREE.PlaneGeometry(4, CIRCUIT_WIDTH_METERS).rotateX(-Math.PI / 2),
    addStandardMaterial({ map: checkerTexture, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  startLine.position.set(CIRCUIT_START.x, groundHeight(CIRCUIT_START.x, CIRCUIT_START.z) + START_LINE_RAISE_METERS, CIRCUIT_START.z);
  startLine.rotation.y = Math.atan2(-startTangent[1], startTangent[0]);
  startLine.receiveShadow = true;

  // 3. Guardrail on the outer line: a metal band with posts; tire stacks painted at the inside apexes.
  const guardrailMaterial = addStandardMaterial({ color: 0x9aa4ab, metalness: 0.65, roughness: 0.42, side: THREE.DoubleSide });
  const guardrail = addMesh(buildVerticalRibbonGeometry(CIRCUIT_GUARDRAIL_LINE, GUARDRAIL_BOTTOM_METERS, GUARDRAIL_TOP_METERS), guardrailMaterial);
  guardrail.castShadow = true;
  guardrail.receiveShadow = true;
  const postGeometry = new THREE.BoxGeometry(0.12, 1, 0.12);
  const postCount = Math.floor(CIRCUIT_GUARDRAIL_LINE.length / 4);
  const posts = new THREE.InstancedMesh(postGeometry, guardrailMaterial, postCount);
  disposables.push(postGeometry, posts);
  {
    const dummy = new THREE.Object3D();
    for (let post = 0; post < postCount; post += 1) {
      const sample = CIRCUIT_GUARDRAIL_LINE[post * 4] as TrackPoint;
      dummy.position.set(sample[0], groundHeight(sample[0], sample[1]) + 0.5, sample[1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      posts.setMatrixAt(post, dummy.matrix);
    }
    posts.instanceMatrix.needsUpdate = true;
  }
  posts.castShadow = true;
  group.add(posts);

  const apexSampleIndices: number[] = [];
  {
    const turnAt = (index: number): number => {
      const before = CIRCUIT_TANGENTS[(index + CIRCUIT_TANGENTS.length - 6) % CIRCUIT_TANGENTS.length] as readonly [number, number];
      const after = CIRCUIT_TANGENTS[(index + 6) % CIRCUIT_TANGENTS.length] as readonly [number, number];
      return Math.abs(Math.atan2(before[0] * after[1] - before[1] * after[0], before[0] * after[0] + before[1] * after[1]));
    };
    const ranked = CIRCUIT_CENTERLINE.map((_, index) => ({ index, turn: turnAt(index) })).sort((a, b) => b.turn - a.turn);
    for (const candidate of ranked) {
      if (apexSampleIndices.length >= 10) break;
      const farFromChosen = apexSampleIndices.every((chosen) => {
        const apart = Math.abs(chosen - candidate.index);
        return Math.min(apart, CIRCUIT_CENTERLINE.length - apart) > 45;
      });
      if (candidate.turn > 0.18 && farFromChosen) apexSampleIndices.push(candidate.index);
    }
  }
  const tireGeometry = new THREE.TorusGeometry(0.34, 0.15, 8, 18).rotateX(Math.PI / 2);
  const tireMaterial = addStandardMaterial({ roughness: 0.9, metalness: 0 });
  const tires = new THREE.InstancedMesh(tireGeometry, tireMaterial, apexSampleIndices.length * 3);
  disposables.push(tireGeometry, tires);
  {
    const dummy = new THREE.Object3D();
    const tireColors = [new THREE.Color(0x222326), new THREE.Color(0xc93a2e), new THREE.Color(0xece5d4)];
    apexSampleIndices.forEach((sampleIndex, stack) => {
      const innerEdge = CIRCUIT_INNER_EDGE[sampleIndex] as TrackPoint;
      const outward = CIRCUIT_OUTWARD_NORMALS[sampleIndex] as readonly [number, number];
      const x = innerEdge[0] - outward[0] * 1;
      const z = innerEdge[1] - outward[1] * 1;
      for (let level = 0; level < 3; level += 1) {
        const instance = stack * 3 + level;
        dummy.position.set(x, groundHeight(x, z) + 0.16 + level * 0.29, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        tires.setMatrixAt(instance, dummy.matrix);
        tires.setColorAt(instance, tireColors[(stack + level) % tireColors.length] as THREE.Color);
      }
    });
    tires.instanceMatrix.needsUpdate = true;
    if (tires.instanceColor) tires.instanceColor.needsUpdate = true;
  }
  tires.castShadow = true;
  group.add(tires);

  // 4. The Pirulito on its plaza in the infield.
  const plazaGroundY = groundHeight(CIRCUIT_PIRULITO_POSITION[0], CIRCUIT_PIRULITO_POSITION[1]);
  const plaza = addMesh(
    drapeOnGround(new THREE.CircleGeometry(PLAZA_RADIUS_METERS, 48).rotateX(-Math.PI / 2), 0.05),
    addStandardMaterial({ color: 0xbfb8a8, roughness: 0.95, metalness: 0 }),
  );
  plaza.receiveShadow = true;
  const plazaRing = addMesh(
    drapeOnGround(new THREE.RingGeometry(12, 12.9, 48).rotateX(-Math.PI / 2), 0.07),
    addStandardMaterial({ color: 0x8f8776, roughness: 0.95, metalness: 0 }),
  );
  plazaRing.receiveShadow = true;
  {
    const stoneMaterial = addStandardMaterial({ color: 0xd9d3c3, roughness: 0.85, metalness: 0 });
    const darkStoneMaterial = addStandardMaterial({ color: 0xa79e8c, roughness: 0.9, metalness: 0 });
    const bronzeMaterial = addStandardMaterial({ color: 0x7d5a33, metalness: 0.65, roughness: 0.42 });
    const pirulito = new THREE.Group();
    pirulito.position.set(CIRCUIT_PIRULITO_POSITION[0], plazaGroundY + 0.05, CIRCUIT_PIRULITO_POSITION[1]);
    group.add(pirulito);
    const stepSpecs: readonly { readonly sizeMeters: number; readonly heightMeters: number; readonly bottomMeters: number; readonly material: THREE.Material }[] = [
      { sizeMeters: 10, heightMeters: 0.5, bottomMeters: 0, material: darkStoneMaterial },
      { sizeMeters: 7.5, heightMeters: 0.5, bottomMeters: 0.5, material: darkStoneMaterial },
      { sizeMeters: 5.2, heightMeters: 0.6, bottomMeters: 1, material: stoneMaterial },
      { sizeMeters: 3.6, heightMeters: 1.2, bottomMeters: 1.6, material: stoneMaterial },
    ];
    for (const step of stepSpecs) {
      const mesh = addMesh(new THREE.BoxGeometry(step.sizeMeters, step.heightMeters, step.sizeMeters), step.material, pirulito);
      mesh.position.y = step.bottomMeters + step.heightMeters / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    // Flat normals: a 4-sided shaft with smooth vertex normals reads as a round cone, not an obelisk.
    const shaft = addMesh(new THREE.CylinderGeometry(0.95, 2.3, 19, 4).rotateY(Math.PI / 4).toNonIndexed(), stoneMaterial, pirulito);
    shaft.geometry.computeVertexNormals();
    shaft.position.y = 2.8 + 19 / 2;
    shaft.castShadow = true;
    const pyramidion = addMesh(new THREE.ConeGeometry(1.02, 2.4, 4).rotateY(Math.PI / 4).toNonIndexed(), bronzeMaterial, pirulito);
    pyramidion.geometry.computeVertexNormals();
    pyramidion.position.y = 2.8 + 19 + 1.2;
    pyramidion.castShadow = true;
  }

  // 5. Grandstand on the main straight, outside the guardrail.
  {
    const sampleIndex = nearestCircuitSampleIndex(95, 135);
    const outward = CIRCUIT_OUTWARD_NORMALS[sampleIndex] as readonly [number, number];
    const outerEdge = CIRCUIT_OUTER_EDGE[sampleIndex] as TrackPoint;
    const standX = outerEdge[0] + outward[0] * 20;
    const standZ = outerEdge[1] + outward[1] * 20;
    const stand = new THREE.Group();
    stand.position.set(standX, groundHeight(standX, standZ), standZ);
    stand.rotation.y = Math.atan2(outward[0], outward[1]);
    group.add(stand);
    const concreteMaterial = addStandardMaterial({ color: 0xb0aa9c, roughness: 0.9, metalness: 0 });
    const seatMaterial = addStandardMaterial({ color: 0x33526e, roughness: 0.7, metalness: 0.1 });
    const roofMaterial = addStandardMaterial({ color: 0x8f979e, metalness: 0.35, roughness: 0.5 });
    const standLengthMeters = 46;
    const platform = addMesh(new THREE.BoxGeometry(standLengthMeters, 1, 11), concreteMaterial, stand);
    platform.position.set(0, 0.5, 0);
    platform.castShadow = true;
    platform.receiveShadow = true;
    const stepCount = 6;
    for (let row = 0; row < stepCount; row += 1) {
      const step = addMesh(new THREE.BoxGeometry(standLengthMeters, 0.55, 1.7), concreteMaterial, stand);
      step.position.set(0, 1 + row * 0.55 + 0.27, -3.4 + row * 1.55);
      step.castShadow = true;
      step.receiveShadow = true;
      const seats = addMesh(new THREE.BoxGeometry(standLengthMeters, 0.14, 0.55), seatMaterial, stand);
      seats.position.set(0, 1 + row * 0.55 + 0.62, -3.9 + row * 1.55);
      seats.castShadow = true;
    }
    const backWall = addMesh(new THREE.BoxGeometry(standLengthMeters, 4.5, 0.4), concreteMaterial, stand);
    backWall.position.set(0, 1 + stepCount * 0.55 + 2.25, 5.2);
    backWall.castShadow = true;
    for (let column = 0; column < 6; column += 1) {
      const pillar = addMesh(new THREE.CylinderGeometry(0.18, 0.18, 8, 8), roofMaterial, stand);
      pillar.position.set(-20 + column * 8, 5, -4.6);
      pillar.castShadow = true;
    }
    const roof = addMesh(new THREE.BoxGeometry(standLengthMeters + 2, 0.22, 11), roofMaterial, stand);
    roof.position.set(0, 9.2, 0.4);
    roof.rotation.x = 0.1;
    roof.castShadow = true;
  }

  // 6. Floodlights at the four fast corners, heads turned to the track.
  {
    const poleMaterial = addStandardMaterial({ color: 0x565b5f, metalness: 0.6, roughness: 0.5 });
    const lampMaterial = addStandardMaterial({ color: 0xf4f1e4, emissive: 0xfff3d0, emissiveIntensity: 0.25, roughness: 0.4 });
    for (const reference of [[204, 164], [-35, -80], [-95, 15], [10, 80]] as const) {
      const sampleIndex = nearestCircuitSampleIndex(reference[0], reference[1]);
      const outward = CIRCUIT_OUTWARD_NORMALS[sampleIndex] as readonly [number, number];
      const outerEdge = CIRCUIT_OUTER_EDGE[sampleIndex] as TrackPoint;
      const lightX = outerEdge[0] + outward[0] * (CIRCUIT_KERB_WIDTH_METERS + 6);
      const lightZ = outerEdge[1] + outward[1] * (CIRCUIT_KERB_WIDTH_METERS + 6);
      const floodlight = new THREE.Group();
      floodlight.position.set(lightX, groundHeight(lightX, lightZ), lightZ);
      const center = CIRCUIT_CENTERLINE[sampleIndex] as TrackPoint;
      floodlight.rotation.y = Math.atan2(center[0] - lightX, center[1] - lightZ);
      group.add(floodlight);
      const pole = addMesh(new THREE.CylinderGeometry(0.16, 0.24, 16, 8).translate(0, 8, 0), poleMaterial, floodlight);
      pole.castShadow = true;
      const head = addMesh(new THREE.BoxGeometry(2.6, 0.9, 0.25), poleMaterial, floodlight);
      head.position.set(0, 16, 0.15);
      head.rotation.x = -0.45;
      head.castShadow = true;
      for (let lamp = 0; lamp < 3; lamp += 1) {
        const lampMesh = addMesh(new THREE.BoxGeometry(0.6, 0.55, 0.08), lampMaterial, floodlight);
        lampMesh.position.set(-0.8 + lamp * 0.8, 16.2, 0.32);
        lampMesh.rotation.x = -0.45;
      }
    }
  }

  // 7. Downtown backdrop: boxes wearing the facade kits on a far ring, so the horizon is the city, not void.
  {
    const loader = new THREE.TextureLoader();
    const roofMaterial = addStandardMaterial({ color: 0x8d8a82, roughness: 0.95, metalness: 0 });
    const facadeMaterials: THREE.MeshStandardMaterial[] = FACADE_KITS.map((kit) => {
      const texture = loader.load(`${import.meta.env.BASE_URL}facades/web/${kit.file}`);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = maxAnisotropy;
      disposables.push(texture);
      return addStandardMaterial({ map: texture, roughness: 0.92, metalness: 0 });
    });
    for (let building = 0; building < BACKDROP_BUILDING_COUNT; building += 1) {
      const angle = (building / BACKDROP_BUILDING_COUNT) * Math.PI * 2 + (nextRandom() - 0.5) * 0.14;
      const radius = BACKDROP_MIN_RADIUS_METERS + nextRandom() * (BACKDROP_MAX_RADIUS_METERS - BACKDROP_MIN_RADIUS_METERS);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (distanceToCenterline(x, z) < 34) continue;
      const widthMeters = 26 + nextRandom() * 24;
      const heightMeters = 18 + nextRandom() * 38;
      const depthMeters = 20 + nextRandom() * 12;
      const sideMaterial = facadeMaterials[building % facadeMaterials.length] as THREE.MeshStandardMaterial;
      const mesh = addMesh(new THREE.BoxGeometry(widthMeters, heightMeters, depthMeters), [sideMaterial, sideMaterial, roofMaterial, roofMaterial, sideMaterial, sideMaterial]);
      mesh.position.set(x, groundHeight(x, z) + heightMeters / 2 - 1.5, z);
      mesh.rotation.y = Math.atan2(-x, -z) + (nextRandom() - 0.5) * 0.12;
    }
  }

  // 8. Low-poly street trees, instanced, off the track and out of the plaza.
  {
    const treePositions: { readonly x: number; readonly z: number; readonly scale: number; readonly rotationY: number }[] = [];
    for (let attempt = 0; attempt < 420 && treePositions.length < TREE_MAXIMUM_COUNT; attempt += 1) {
      const angle = nextRandom() * Math.PI * 2;
      const radius = 24 + Math.sqrt(nextRandom()) * 215;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (distanceToCenterline(x, z) < TREE_TRACK_CLEARANCE_METERS) continue;
      treePositions.push({ x, z, scale: 0.9 + nextRandom() * 1.1, rotationY: nextRandom() * Math.PI * 2 });
    }
    const trunkGeometry = new THREE.CylinderGeometry(0.14, 0.24, 2, 6).translate(0, 1, 0);
    const trunkMaterial = addStandardMaterial({ color: 0x6b4a2f, roughness: 0.95, metalness: 0 });
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, treePositions.length);
    disposables.push(trunkGeometry, trunks);
    const canopyGeometry = new THREE.IcosahedronGeometry(1.9, 1).translate(0, 3.3, 0);
    const canopyMaterial = addStandardMaterial({ roughness: 0.95, metalness: 0, flatShading: true });
    // Two blobs per tree (main crown plus an offset secondary), so crowns do not read as single lollipops.
    const canopies = new THREE.InstancedMesh(canopyGeometry, canopyMaterial, treePositions.length * 2);
    disposables.push(canopyGeometry, canopies);
    const dummy = new THREE.Object3D();
    const canopyTints = [0x5b8238, 0x6c9440, 0x4c7030, 0x7fa04a].map((tint) => new THREE.Color(tint));
    treePositions.forEach((tree, index) => {
      const groundY = groundHeight(tree.x, tree.z);
      dummy.rotation.set(0, tree.rotationY, 0);
      dummy.position.set(tree.x, groundY, tree.z);
      dummy.scale.set(1, tree.scale, 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(index, dummy.matrix);
      dummy.scale.set(tree.scale, tree.scale * 1.18, tree.scale);
      dummy.position.set(tree.x, groundY, tree.z);
      dummy.updateMatrix();
      canopies.setMatrixAt(index * 2, dummy.matrix);
      canopies.setColorAt(index * 2, canopyTints[index % canopyTints.length] as THREE.Color);
      const secondaryScale = tree.scale * 0.62;
      const offsetLocalX = 1.15;
      const offsetLocalZ = 0.35;
      const offsetWorldX = Math.cos(tree.rotationY) * offsetLocalX + Math.sin(tree.rotationY) * offsetLocalZ;
      const offsetWorldZ = -Math.sin(tree.rotationY) * offsetLocalX + Math.cos(tree.rotationY) * offsetLocalZ;
      dummy.position.set(tree.x + offsetWorldX * tree.scale, groundY, tree.z + offsetWorldZ * tree.scale);
      dummy.scale.set(secondaryScale, secondaryScale * 1.1, secondaryScale);
      dummy.updateMatrix();
      canopies.setMatrixAt(index * 2 + 1, dummy.matrix);
      canopies.setColorAt(index * 2 + 1, canopyTints[(index + 2) % canopyTints.length] as THREE.Color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.castShadow = true;
    canopies.castShadow = true;
    group.add(trunks, canopies);
  }

  const followSun = addSunAndSky(group, disposables, CIRCUIT_START.x, CIRCUIT_START.z);

  return {
    group,
    followSun,
    dispose: () => disposables.forEach((item) => item.dispose()),
  };
}
