// The play city (ADR-18, ADR-26): downtown Belo Horizonte around Praça Sete on its terrain. The terrain itself is
// the asphalt; every block is a raised sidewalk cap inside its curb, every median a raised grass cap, and the
// buildings stand on top. Ground and wall PBR maps are generated on the CPU in track-textures.ts (ADR-02).
// Since ADR-27 the Dirigir mode drives the Pirulito circuit instead (circuit-scene.ts); this builder is retained
// for the rollback path recorded there and is expected to be removed once the circuit is approved on real GPU.
import * as THREE from 'three';
import { bakeTrackTexture, type TrackTextureKind } from '../../core/materials/track-textures';
import { BUMP_LENGTH, groundHeight } from '../../model/play/drive-physics';
import { TRACK_BUMPS, TRACK_CURBS, TRACK_LANE_MARKINGS, TRACK_MEDIANS, TRACK_START, TRACK_STREET_BARRIERS, TRACK_TERRAIN, type TrackPoint } from '../../model/play/track';
import { TRACK_BUILDINGS } from '../../model/play/track-buildings';
import { buildStreetBuildingsGeometry } from './street-buildings';
import { populateStreetScenery } from './street-scenery';

/** Asphalt, sidewalk and grass texture tile length (meters). */
const GROUND_TILE_METERS = 3.5;
/** The street mesh samples the ground this often, so it follows the bilinear physics ground closely. */
const STREET_GRID_METERS = 2;
/**
 * The street mesh is linear per triangle and the physics ground bilinear per terrain cell: sinking it a little keeps
 * the wheels from dipping into it between samples.
 */
const STREET_SINK_METERS = 0.02;
/** Curb face: sidewalks and medians stand this much above the street. */
const CURB_HEIGHT_METERS = 0.15;
/** Grass sits a hair above a sidewalk it might overlap, so the two never fight for the same pixels. */
const MEDIAN_EXTRA_RAISE_METERS = 0.005;
/** Cap triangles are split until no edge is longer than this, so the cap follows the terrain. */
const CAP_MAX_EDGE_METERS = 4;
const TEXTURE_SIZE = 256;
/** Segments of a speed bump profile. */
const BUMP_SEGMENTS = 14;
/** Painted lane dashes: width and how far above the street mesh they float. */
const LANE_MARKING_WIDTH_METERS = 0.15;
const LANE_MARKING_RAISE_METERS = 0.015;
/** Street barriers (ADR-26 addendum): sawhorse boards and cones closing every street that leaves the square. */
const BARRIER_BOARD_LENGTH_METERS = 3.6;
const BARRIER_BOARD_CENTER_METERS = 0.95;
const BARRIER_BOARD_SPACING_METERS = 4;
const BARRIER_LEG_TILT_RADIANS = 0.32;
const BARRIER_CONE_SPACING_METERS = 2;
const BARRIER_CONE_HEIGHT_METERS = 0.52;
/** City sun: direction toward the sun, shadow camera follows the car snapped to this grid (see followSun). */
const SUN_DIRECTION_TO_SUN = new THREE.Vector3(0.45, 0.8, 0.3).normalize();
const SUN_SNAP_METERS = 4;
const SUN_DISTANCE_METERS = 220;
const SUN_SHADOW_HALF_SIDE_METERS = 110;
const SUN_SHADOW_MAP_SIZE = 2048;
/** Sky dome radius; the driving camera far plane is 1600 m. */
const SKY_RADIUS_METERS = 1100;
const SKY_HORIZON_COLOR = 0xc9d9e6;
const SKY_ZENITH_COLOR = 0x6ea3d8;
/** Backdrop ring outside the square so the edge of the city reads as more city, not the end of the world. */
const BACKDROP_RING_MIN_OFFSET_METERS = 395;
const BACKDROP_RING_MAX_OFFSET_METERS = 465;
const BACKDROP_SPACING_METERS = 30;
const BACKDROP_MIN_HEIGHT_METERS = 18;
const BACKDROP_MAX_HEIGHT_METERS = 65;
/** Flat ground far below the terrain, only ever seen past the terrain edge behind the backdrop ring. */
const OUTER_GROUND_RADIUS_METERS = 1500;
const OUTER_GROUND_Y_METERS = -18.5;
const BACKDROP_TINTS: readonly number[] = [0x8a857c, 0x7a7d80, 0x8f8678, 0x6e7884, 0x9a9082, 0x84766a];

export interface TrackScene {
  readonly group: THREE.Group;
  /**
   * Moves the city sun so its shadow camera covers the ground around (carX, carZ), snapped to a coarse grid:
   * the shadow texels stay put in the world between snaps instead of swimming with the car.
   */
  followSun(carX: number, carZ: number): boolean;
  dispose(): void;
}

interface TexturedMaterialOptions {
  readonly normalScale: number;
  readonly aoMapIntensity: number;
  readonly tint?: number;
  readonly side?: THREE.Side;
  readonly vertexColors?: boolean;
}

type Triangle = readonly [TrackPoint, TrackPoint, TrackPoint];

function createDataTexture(data: Uint8Array<ArrayBuffer>, size: number, colorSpace: THREE.ColorSpace, maxAnisotropy: number): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** The street: a fine grid over the whole terrain, on the physics ground, UVs in world meters. */
function buildStreetGeometry(): THREE.BufferGeometry {
  const { originX, originZ, stepX, stepZ, columns, rows } = TRACK_TERRAIN;
  const [width, depth] = [stepX * (columns - 1), stepZ * (rows - 1)];
  const geometry = new THREE.PlaneGeometry(width, depth, Math.round(width / STREET_GRID_METERS), Math.round(depth / STREET_GRID_METERS))
    .rotateX(-Math.PI / 2)
    .translate(originX + width / 2, 0, originZ + depth / 2);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < position.count; index += 1) {
    const [x, z] = [position.getX(index), position.getZ(index)];
    position.setY(index, groundHeight(x, z) - STREET_SINK_METERS);
    uv.setXY(index, x / GROUND_TILE_METERS, z / GROUND_TILE_METERS);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Splits a triangle at the middle of its longest edge until every edge is short enough to follow the terrain. */
function splitTriangle(triangle: Triangle, maxEdge: number, output: Triangle[]): void {
  const [a, b, c] = triangle;
  const lengths = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1])];
  const longest = lengths.indexOf(Math.max(...lengths));
  if ((lengths[longest] ?? 0) <= maxEdge) {
    output.push(triangle);
    return;
  }
  // Rotate so the longest edge is p→q, then cut it at its middle.
  const [p, q, r] = longest === 0 ? [a, b, c] : longest === 1 ? [b, c, a] : [c, a, b];
  const middle: TrackPoint = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  splitTriangle([p, middle, r], maxEdge, output);
  splitTriangle([middle, q, r], maxEdge, output);
}

function triangleOf(ring: readonly TrackPoint[], indices: readonly number[]): Triangle {
  return [ring[indices[0] ?? 0] as TrackPoint, ring[indices[1] ?? 0] as TrackPoint, ring[indices[2] ?? 0] as TrackPoint];
}

/**
 * Flat caps over closed rings (sidewalk blocks, medians), draped on the ground `raise` above it.
 * shortcut: splitting each triangle on its own leaves T-junctions where neighbours split differently; the gaps are
 * millimetres on this smooth terrain. Weld shared edges if cracks ever show.
 */
function buildCapGeometry(rings: readonly (readonly TrackPoint[])[], raise: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const ring of rings) {
    const contour = ring.map(([x, z]) => new THREE.Vector2(x, z));
    for (const indices of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const pieces: Triangle[] = [];
      splitTriangle(triangleOf(ring, indices), CAP_MAX_EDGE_METERS, pieces);
      for (const [a, b, c] of pieces) {
        // The cap faces up when (b - a) × (c - a) has a positive Y, i.e. a negative X/Z cross product.
        const facesUp = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
        for (const [x, z] of facesUp ? [a, b, c] : [a, c, b]) {
          positions.push(x, groundHeight(x, z) + raise, z);
          uvs.push(x / GROUND_TILE_METERS, z / GROUND_TILE_METERS);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** The vertical curb faces along every ring, from below the street up to the cap; UVs run along the curb. */
function buildCurbFaceGeometry(rings: readonly (readonly TrackPoint[])[], raise: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const faceHeight = raise + STREET_SINK_METERS;
  for (const ring of rings) {
    let along = 0;
    ring.forEach(([ax, az], index) => {
      const [bx, bz] = ring[(index + 1) % ring.length] as TrackPoint;
      const length = Math.hypot(bx - ax, bz - az);
      const [bottomA, bottomB] = [groundHeight(ax, az) - STREET_SINK_METERS, groundHeight(bx, bz) - STREET_SINK_METERS];
      const [u0, u1, v] = [along / GROUND_TILE_METERS, (along + length) / GROUND_TILE_METERS, faceHeight / GROUND_TILE_METERS];
      // Same winding as the building walls: faces point out of a counter-clockwise ring.
      positions.push(bx, bottomB, bz, ax, bottomA, az, ax, bottomA + faceHeight, az);
      positions.push(bx, bottomB, bz, ax, bottomA + faceHeight, az, bx, bottomB + faceHeight, bz);
      uvs.push(u1, 0, u0, 0, u0, v, u1, 0, u0, v, u1, v);
      along += length;
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Painted centreline dashes [x, z, endX, endZ], each a ground-hugging quad with UVs in world metres. */
function buildLaneMarkingGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const [ax, az, bx, bz] of TRACK_LANE_MARKINGS) {
    const length = Math.hypot(bx - ax, bz - az);
    if (length === 0) continue;
    const [normalX, normalZ] = [(-(bz - az) / length) * (LANE_MARKING_WIDTH_METERS / 2), ((bx - ax) / length) * (LANE_MARKING_WIDTH_METERS / 2)];
    const baseIndex = positions.length / 3;
    for (const [x, z] of [
      [ax - normalX, az - normalZ],
      [ax + normalX, az + normalZ],
      [bx + normalX, bz + normalZ],
      [bx - normalX, bz - normalZ],
    ] as const) {
      positions.push(x, groundHeight(x, z) + LANE_MARKING_RAISE_METERS, z);
      uvs.push(x / GROUND_TILE_METERS, z / GROUND_TILE_METERS);
    }
    indices.push(baseIndex, baseIndex + 1, baseIndex + 2, baseIndex, baseIndex + 2, baseIndex + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Diagonal orange/white stripes for the barrier boards, painted on a small canvas. */
function createBarrierStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  context.fillStyle = '#e86a17';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#f2efe6';
  for (let x = -canvas.height; x < canvas.width; x += 64) {
    context.beginPath();
    context.moveTo(x, canvas.height);
    context.lineTo(x + 32, canvas.height);
    context.lineTo(x + 32 + canvas.height, 0);
    context.lineTo(x + canvas.height, 0);
    context.closePath();
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/** Plaster, brick and glass seen from far away: matte, with no metal. */
const FACADE_ROUGHNESS = 0.9;

/**
 * The outdoor sun and sky shared by the street city and the Pirulito circuit: a directional light whose
 * shadow camera follows a point on a snapped grid (so the texels stay put in the world between snaps), plus a
 * gradient sky dome with a sun glow. Returns the follow callback for the light.
 */
export function addSunAndSky(group: THREE.Group, disposables: { dispose(): void }[], initialX: number, initialZ: number): (carX: number, carZ: number) => boolean {
  const sun = new THREE.DirectionalLight(0xfff1d8, 1.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SUN_SHADOW_MAP_SIZE, SUN_SHADOW_MAP_SIZE);
  sun.shadow.camera.left = -SUN_SHADOW_HALF_SIDE_METERS;
  sun.shadow.camera.right = SUN_SHADOW_HALF_SIDE_METERS;
  sun.shadow.camera.top = SUN_SHADOW_HALF_SIDE_METERS;
  sun.shadow.camera.bottom = -SUN_SHADOW_HALF_SIDE_METERS;
  sun.shadow.camera.near = 30;
  sun.shadow.camera.far = 500;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.25;
  group.add(sun, sun.target);
  let lastSnappedTargetX: number | undefined;
  let lastSnappedTargetZ: number | undefined;
  const followSun = (carX: number, carZ: number): boolean => {
    const targetX = Math.round(carX / SUN_SNAP_METERS) * SUN_SNAP_METERS;
    const targetZ = Math.round(carZ / SUN_SNAP_METERS) * SUN_SNAP_METERS;
    if (targetX === lastSnappedTargetX && targetZ === lastSnappedTargetZ) return false;
    lastSnappedTargetX = targetX;
    lastSnappedTargetZ = targetZ;
    sun.position.set(
      targetX + SUN_DIRECTION_TO_SUN.x * SUN_DISTANCE_METERS,
      SUN_DIRECTION_TO_SUN.y * SUN_DISTANCE_METERS,
      targetZ + SUN_DIRECTION_TO_SUN.z * SUN_DISTANCE_METERS,
    );
    sun.target.position.set(targetX, 0, targetZ);
    sun.target.updateMatrixWorld();
    return true;
  };
  followSun(initialX, initialZ);

  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      horizonColor: { value: new THREE.Color(SKY_HORIZON_COLOR) },
      zenithColor: { value: new THREE.Color(SKY_ZENITH_COLOR) },
      sunDirection: { value: SUN_DIRECTION_TO_SUN },
      sunColor: { value: new THREE.Color(0xfff1d8) },
    },
    vertexShader: 'varying vec3 direction; void main() { direction = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 horizonColor;',
      'uniform vec3 zenithColor;',
      'uniform vec3 sunDirection;',
      'uniform vec3 sunColor;',
      'varying vec3 direction;',
      'void main() {',
      '  float heightMix = pow(max(direction.y, 0.0), 0.55);',
      '  vec3 color = mix(horizonColor, zenithColor, heightMix);',
      '  float sunAmount = max(dot(direction, sunDirection), 0.0);',
      '  color += sunColor * (pow(sunAmount, 220.0) * 1.4 + pow(sunAmount, 6.0) * 0.12);',
      '  gl_FragColor = vec4(color, 1.0);',
      '}',
    ].join('\n'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS_METERS, 32, 15), skyMaterial);
  skyDome.renderOrder = -10;
  skyDome.frustumCulled = false;
  disposables.push(skyDome.geometry, skyMaterial);
  group.add(skyDome);
  return followSun;
}

export function buildTrackScene(maxAnisotropy = 1): TrackScene {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];

  const createTrackPbrMaterial = (kind: TrackTextureKind, options: TexturedMaterialOptions): THREE.MeshStandardMaterial => {
    const baked = bakeTrackTexture(kind, TEXTURE_SIZE, 41);
    const map = createDataTexture(baked.color, baked.size, THREE.SRGBColorSpace, maxAnisotropy);
    const normalMap = createDataTexture(baked.normal, baked.size, THREE.NoColorSpace, maxAnisotropy);
    const ormMap = createDataTexture(baked.occlusionRoughnessMetalness, baked.size, THREE.NoColorSpace, maxAnisotropy);
    const material = new THREE.MeshStandardMaterial({
      color: options.tint ?? 0xffffff,
      map,
      normalMap,
      normalScale: new THREE.Vector2(options.normalScale, options.normalScale),
      aoMap: ormMap,
      aoMapIntensity: options.aoMapIntensity,
      roughnessMap: ormMap,
      metalnessMap: ormMap,
      roughness: 1,
      metalness: 1,
      side: options.side ?? THREE.FrontSide,
      vertexColors: options.vertexColors ?? false,
    });
    disposables.push(map, normalMap, ormMap, material);
    return material;
  };

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    disposables.push(geometry);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // 1. The street: the terrain itself, all asphalt.
  add(buildStreetGeometry(), createTrackPbrMaterial('asphalt', { normalScale: 0.9, aoMapIntensity: 0.82 }));

  // 2. Raised sidewalks: one cap per block inside its curb, with the curb face around it.
  const sidewalkMaterial = createTrackPbrMaterial('concrete', { normalScale: 0.9, aoMapIntensity: 0.85, tint: 0xd8d3c8, side: THREE.DoubleSide });
  add(buildCapGeometry(TRACK_CURBS, CURB_HEIGHT_METERS), sidewalkMaterial);
  add(buildCurbFaceGeometry(TRACK_CURBS, CURB_HEIGHT_METERS), sidewalkMaterial);

  // 3. Raised grass medians, with a concrete curb face.
  const medianRaise = CURB_HEIGHT_METERS + MEDIAN_EXTRA_RAISE_METERS;
  add(buildCapGeometry(TRACK_MEDIANS, medianRaise), createTrackPbrMaterial('grass', { normalScale: 0.8, aoMapIntensity: 0.8 }));
  add(buildCurbFaceGeometry(TRACK_MEDIANS, medianRaise), sidewalkMaterial);

  // 4. Speed bumps extruded from the exact physics height profile (none in this slice; kept as data).
  const bumpMaterial = createTrackPbrMaterial('bump', { normalScale: 0.75, aoMapIntensity: 0.75 });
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
    const mesh = add(geometry, bumpMaterial);
    mesh.position.set(bump.x, 0.003, bump.z);
    mesh.rotation.y = bump.heading;
  }

  // 5. The buildings, from the BHMap footprints and surveyed heights.
  const { roofs, facades, trims } = buildStreetBuildingsGeometry(TRACK_BUILDINGS);
  add(roofs, createTrackPbrMaterial('concrete', { normalScale: 0.7, aoMapIntensity: 0.6, vertexColors: true })).castShadow = true;
  const trimMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  disposables.push(trimMaterial);
  add(trims, trimMaterial).castShadow = true;
  const facadeLoader = new THREE.TextureLoader();
  for (const [kit, geometry] of facades) {
    const texture = facadeLoader.load(`${import.meta.env.BASE_URL}facades/web/${kit.file}`);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = maxAnisotropy;
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: FACADE_ROUGHNESS, metalness: 0, vertexColors: true });
    disposables.push(texture, material);
    add(geometry, material).castShadow = true;
  }

  // 6. Painted lane dashes from the OpenStreetMap centrelines, clipped to the asphalt by the generator.
  const laneMarkingMaterial = new THREE.MeshStandardMaterial({
    color: 0xe9e5d8,
    roughness: 0.9,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(laneMarkingMaterial);
  add(buildLaneMarkingGeometry(), laneMarkingMaterial);

  // 7. Street barriers: striped sawhorse boards and cones across every street that leaves the square, standing
  // half a block inside the edge (TRACK_STREET_BARRIERS carries the matching collision walls).
  interface BarrierPlacement {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly rotationY: number;
    readonly tiltX: number;
  }
  const boardPlacements: BarrierPlacement[] = [];
  const legPlacements: BarrierPlacement[] = [];
  const conePlacements: BarrierPlacement[] = [];
  for (const segment of TRACK_STREET_BARRIERS) {
    const [from, to] = [segment[0] as TrackPoint, segment[segment.length - 1] as TrackPoint];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [directionX, directionZ] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const rotationY = Math.atan2(-directionZ, directionX);
    const placeAt = (alongMeters: number): BarrierPlacement => {
      const x = from[0] + directionX * alongMeters;
      const z = from[1] + directionZ * alongMeters;
      return { x, y: groundHeight(x, z), z, rotationY, tiltX: 0 };
    };
    for (let along = BARRIER_BOARD_LENGTH_METERS / 2; along <= length; along += BARRIER_BOARD_SPACING_METERS) {
      const board = placeAt(along);
      boardPlacements.push(board);
      for (const legAlongOffset of [-1.5, 1.5]) {
        const legBase = placeAt(along + legAlongOffset);
        legPlacements.push({ ...legBase, tiltX: BARRIER_LEG_TILT_RADIANS });
        legPlacements.push({ ...legBase, tiltX: -BARRIER_LEG_TILT_RADIANS });
      }
    }
    for (let along = BARRIER_CONE_SPACING_METERS; along < length; along += BARRIER_CONE_SPACING_METERS) {
      conePlacements.push(placeAt(along));
    }
  }
  const barrierDummy = new THREE.Object3D();
  barrierDummy.rotation.order = 'YXZ';
  const addBarrierInstanced = (geometry: THREE.BufferGeometry, material: THREE.Material, placements: readonly BarrierPlacement[]): void => {
    if (placements.length === 0) return;
    const instanced = new THREE.InstancedMesh(geometry, material, placements.length);
    placements.forEach((placement, index) => {
      barrierDummy.position.set(placement.x, placement.y, placement.z);
      barrierDummy.rotation.set(placement.tiltX, placement.rotationY, 0);
      barrierDummy.scale.setScalar(1);
      barrierDummy.updateMatrix();
      instanced.setMatrixAt(index, barrierDummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    instanced.castShadow = true;
    instanced.receiveShadow = true;
    disposables.push(geometry, material, instanced);
    group.add(instanced);
  };
  const stripeTexture = createBarrierStripeTexture(maxAnisotropy);
  disposables.push(stripeTexture);
  addBarrierInstanced(
    new THREE.BoxGeometry(BARRIER_BOARD_LENGTH_METERS, 0.32, 0.06).translate(0, BARRIER_BOARD_CENTER_METERS, 0),
    new THREE.MeshStandardMaterial({ map: stripeTexture, roughness: 0.85 }),
    boardPlacements,
  );
  addBarrierInstanced(
    new THREE.BoxGeometry(0.07, 1.05, 0.07).translate(0, 0.52, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a8d90, metalness: 0.6, roughness: 0.5 }),
    legPlacements,
  );
  const coneMaterial = new THREE.MeshStandardMaterial({ color: 0xe85d10, roughness: 0.7 });
  addBarrierInstanced(new THREE.ConeGeometry(0.17, BARRIER_CONE_HEIGHT_METERS, 12).translate(0, 0.32, 0), coneMaterial, conePlacements);
  addBarrierInstanced(
    new THREE.CylinderGeometry(0.1, 0.125, 0.14, 12).translate(0, 0.35, 0),
    new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 }),
    conePlacements,
  );
  addBarrierInstanced(new THREE.BoxGeometry(0.38, 0.06, 0.38).translate(0, 0.03, 0), coneMaterial, conePlacements);

  // 7b. City sun and sky dome, then the backdrop ring. The studio key light of the viewport only covers a
  // few metres around the car (its shadow map crawled over the facades); the city gets its own sun whose
  // shadow camera follows the car on a snapped grid.
  const followSun = addSunAndSky(group, disposables, TRACK_START.x, TRACK_START.z);

  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(OUTER_GROUND_RADIUS_METERS, 64).rotateX(-Math.PI / 2).translate(0, OUTER_GROUND_Y_METERS, 0),
    new THREE.MeshStandardMaterial({ color: 0x6f6a5e, roughness: 1, metalness: 0 }),
  );
  outerGround.receiveShadow = true;
  disposables.push(outerGround.geometry, outerGround.material as THREE.Material);
  group.add(outerGround);

  // Deterministic pseudo-random placements for the backdrop ring (render-side only; never feeds physics).
  let backdropSeed = 20261214;
  const nextBackdropRandom = (): number => {
    backdropSeed = (backdropSeed * 1103515245 + 12345) & 0x7fffffff;
    return backdropSeed / 0x7fffffff;
  };
  const backdropPlacements: { readonly x: number; readonly z: number; readonly rotationY: number; readonly widthMeters: number; readonly heightMeters: number; readonly depthMeters: number; readonly tint: number }[] = [];
  for (const side of [0, 1, 2, 3] as const) {
    for (let along = -465; along <= 465; along += BACKDROP_SPACING_METERS) {
      const offset = BACKDROP_RING_MIN_OFFSET_METERS + nextBackdropRandom() * (BACKDROP_RING_MAX_OFFSET_METERS - BACKDROP_RING_MIN_OFFSET_METERS);
      const jitter = (nextBackdropRandom() - 0.5) * 8;
      const alongWithJitter = along + jitter;
      const heightMeters = BACKDROP_MIN_HEIGHT_METERS + nextBackdropRandom() * (BACKDROP_MAX_HEIGHT_METERS - BACKDROP_MIN_HEIGHT_METERS);
      const widthMeters = 24 + nextBackdropRandom() * 26;
      const [x, z, rotationY] = side === 0
        ? [-offset, alongWithJitter, Math.PI / 2]
        : side === 1
          ? [offset, alongWithJitter, -Math.PI / 2]
          : side === 2
            ? [alongWithJitter, -offset, 0]
            : [alongWithJitter, offset, Math.PI];
      backdropPlacements.push({ x, z, rotationY, widthMeters, heightMeters, depthMeters: 18 + nextBackdropRandom() * 14, tint: BACKDROP_TINTS[Math.floor(nextBackdropRandom() * BACKDROP_TINTS.length)] ?? 0x9a958c });
    }
  }
  const backdropGeometry = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const backdropMaterial = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const backdropMesh = new THREE.InstancedMesh(backdropGeometry, backdropMaterial, backdropPlacements.length);
  const backdropDummy = new THREE.Object3D();
  backdropPlacements.forEach((placement, index) => {
    backdropDummy.position.set(placement.x, groundHeight(placement.x, placement.z) - 2, placement.z);
    backdropDummy.rotation.set(0, placement.rotationY, 0);
    backdropDummy.scale.set(placement.widthMeters, placement.heightMeters, placement.depthMeters);
    backdropDummy.updateMatrix();
    backdropMesh.setMatrixAt(index, backdropDummy.matrix);
    backdropMesh.setColorAt(index, new THREE.Color(placement.tint));
  });
  backdropMesh.instanceMatrix.needsUpdate = true;
  if (backdropMesh.instanceColor) backdropMesh.instanceColor.needsUpdate = true;
  disposables.push(backdropGeometry, backdropMaterial, backdropMesh);
  group.add(backdropMesh);

  // 8. Street lights, trees and traffic signals on the PBH points (lazy GLBs plus procedural signals).
  disposables.push(populateStreetScenery(group, maxAnisotropy));

  return {
    group,
    followSun,
    dispose: () => disposables.forEach((item) => item.dispose()),
  };
}
