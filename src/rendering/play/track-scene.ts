// The play circuit (ADR-18): grass, asphalt, gravel shoulders, painted racing curbs, concrete barriers,
// speed bumps, start grid and textured trackside scenery (FloraGen, PropCraft, PolyCraft).
// Ground and wall PBR maps (albedo, normal, height, ORM) are generated on the CPU in track-textures.ts (ADR-02).
import * as THREE from 'three';
import { bakeTrackTexture, type TrackTextureKind } from '../../core/materials/track-textures';
import { BARRIER_THICKNESS, BUMP_LENGTH, groundHeight } from '../../model/play/drive-physics';
import {
  TRACK_BUMPS,
  TRACK_GRAVEL_INNER,
  TRACK_GRAVEL_OUTER,
  TRACK_INFIELD,
  TRACK_OUTER,
  TRACK_START,
  TRACK_WALLS,
  type TrackPoint,
} from '../../model/play/track';
import { populateTrackScenery } from './track-scenery';

const BARRIER_HEIGHT = 0.7;
/** Barrier blocks alternate red and white about every this many meters. */
const BLOCK_LENGTH = 2.5;
const CHECKER = 1.3;
const CURB_WIDTH_METERS = 1.2;
const EDGE_LINE_WIDTH_METERS = 0.22;
/** Minimum centerline corner turn angle (radians) per sample that warrants a painted apex curb. */
const CURB_TURN_THRESHOLD_RADIANS = 0.036;
const CURB_PADDING_SAMPLES = 2;
const GROUND_SIZE_METERS = 520;
const GROUND_SEGMENTS = 64;
const GRAVEL_CROSS_SEGMENTS = 4;
const TEXTURE_SIZE = 256;
/** Segments of a speed bump profile. */
const BUMP_SEGMENTS = 14;

export interface TrackScene {
  readonly group: THREE.Group;
  dispose(): void;
}

interface TexturedMaterialOptions {
  readonly normalScale: number;
  readonly aoMapIntensity: number;
  readonly displacementScale?: number;
  readonly displacementBias?: number;
  readonly tint?: number;
  readonly side?: THREE.Side;
}

function createDataTexture(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  colorSpace: THREE.ColorSpace,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Builds a subdivided ribbon strip between two closed rings (`outerRing` and `innerRing` with matched indexing). */
function buildSubdividedRingStrip(
  innerRing: readonly TrackPoint[],
  outerRing: readonly TrackPoint[],
  crossSegments: number,
  uvWidthScale = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const columns = crossSegments + 1;
  let arcLength = 0;

  for (let i = 0; i <= innerRing.length; i += 1) {
    const index = i % innerRing.length;
    const [ix, iz] = innerRing[index] as TrackPoint;
    const [ox, oz] = outerRing[index] as TrackPoint;
    if (i > 0) {
      const [px, pz] = innerRing[(i - 1) % innerRing.length] as TrackPoint;
      arcLength += Math.hypot(ix - px, iz - pz);
    }
    for (let step = 0; step <= crossSegments; step += 1) {
      const t = step / crossSegments;
      positions.push(ix + (ox - ix) * t, 0, iz + (oz - iz) * t);
      uvs.push(arcLength / 3.5, t * uvWidthScale);
    }
    if (i > 0) {
      const prevBase = (i - 1) * columns;
      const currBase = i * columns;
      for (let step = 0; step < crossSegments; step += 1) {
        const a = prevBase + step;
        const b = prevBase + step + 1;
        const c = currBase + step;
        const d = currBase + step + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Identifies ring indices belonging to corners so painted racing curbs hug curves and apexes. */
function detectCornerMask(ring: readonly TrackPoint[]): boolean[] {
  const wrap = (i: number): number => ((i % ring.length) + ring.length) % ring.length;
  const raw = ring.map((point, index) => {
    const prev = ring[wrap(index - 1)] as TrackPoint;
    const next = ring[wrap(index + 1)] as TrackPoint;
    const a1 = Math.atan2(point[1] - prev[1], point[0] - prev[0]);
    const a2 = Math.atan2(next[1] - point[1], next[0] - point[0]);
    const turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
    return turn >= CURB_TURN_THRESHOLD_RADIANS;
  });
  return raw.map((_, index) => {
    for (let offset = -CURB_PADDING_SAMPLES; offset <= CURB_PADDING_SAMPLES; offset += 1) {
      if (raw[wrap(index + offset)]) return true;
    }
    return false;
  });
}

/** Builds a flat ribbon strip displaced inward (toward asphalt) along a boundary ring for painted curbs or edge lines. */
function buildInwardEdgeRibbon(
  edgeRing: readonly TrackPoint[],
  companionRing: readonly TrackPoint[],
  widthMeters: number,
  includeSegment?: readonly boolean[],
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertexBase = 0;
  let arcLength = 0;

  for (let i = 0; i < edgeRing.length; i += 1) {
    const nextIdx = (i + 1) % edgeRing.length;
    const [ax, az] = edgeRing[i] as TrackPoint;
    const [bx, bz] = edgeRing[nextIdx] as TrackPoint;
    const segLen = Math.hypot(bx - ax, bz - az);
    const active = includeSegment ? Boolean(includeSegment[i] || includeSegment[nextIdx]) : true;
    if (active) {
      const [cax, caz] = companionRing[i] as TrackPoint;
      const [cbx, cbz] = companionRing[nextIdx] as TrackPoint;
      const lenA = Math.hypot(cax - ax, caz - az) || 1;
      const lenB = Math.hypot(cbx - bx, cbz - bz) || 1;
      const inAx = ax + ((cax - ax) / lenA) * widthMeters;
      const inAz = az + ((caz - az) / lenA) * widthMeters;
      const inBx = bx + ((cbx - bx) / lenB) * widthMeters;
      const inBz = bz + ((cbz - bz) / lenB) * widthMeters;

      const u0 = arcLength / 2.2;
      const u1 = (arcLength + segLen) / 2.2;
      positions.push(ax, 0, az, inAx, 0, inAz, bx, 0, bz, inBx, 0, inBz);
      uvs.push(u0, 1, u0, 0, u1, 1, u1, 0);
      indices.push(vertexBase, vertexBase + 1, vertexBase + 2, vertexBase + 1, vertexBase + 3, vertexBase + 2);
      vertexBase += 4;
    }
    arcLength += segLen;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildTrackScene(maxAnisotropy = 1): TrackScene {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];

  const flatMaterial = (color: number, roughness = 0.95): THREE.MeshStandardMaterial => {
    const created = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    disposables.push(created);
    return created;
  };

  const createTrackPbrMaterial = (
    kind: TrackTextureKind,
    repeatX: number,
    repeatY: number,
    options: TexturedMaterialOptions,
  ): THREE.MeshStandardMaterial => {
    const baked = bakeTrackTexture(kind, TEXTURE_SIZE, 41);
    const map = createDataTexture(baked.color, baked.size, THREE.SRGBColorSpace, repeatX, repeatY, maxAnisotropy);
    const normalMap = createDataTexture(baked.normal, baked.size, THREE.NoColorSpace, repeatX, repeatY, maxAnisotropy);
    const ormMap = createDataTexture(baked.occlusionRoughnessMetalness, baked.size, THREE.NoColorSpace, repeatX, repeatY, maxAnisotropy);
    disposables.push(map, normalMap, ormMap);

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
    });

    if (options.displacementScale && options.displacementScale > 0) {
      const heightMap = createDataTexture(baked.height, baked.size, THREE.NoColorSpace, repeatX, repeatY, maxAnisotropy);
      disposables.push(heightMap);
      material.displacementMap = heightMap;
      material.displacementScale = options.displacementScale;
      material.displacementBias = options.displacementBias ?? 0;
    }

    disposables.push(material);
    return material;
  };

  const add = <T extends THREE.Mesh>(mesh: T, y: number): T => {
    disposables.push(mesh.geometry);
    mesh.position.y += y;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const flat = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => geometry.rotateX(-Math.PI / 2);

  // 1. Grass terrain with subdivided ground plane for height displacement and AO.
  const grassRepeat = GROUND_SIZE_METERS / 4;
  add(
    new THREE.Mesh(
      flat(new THREE.PlaneGeometry(GROUND_SIZE_METERS, GROUND_SIZE_METERS, GROUND_SEGMENTS, GROUND_SEGMENTS)),
      createTrackPbrMaterial('grass', grassRepeat, grassRepeat, {
        normalScale: 1.0,
        aoMapIntensity: 0.85,
        displacementScale: 0.05,
        displacementBias: -0.03,
      }),
    ),
    -0.035,
  );

  // 2. Gravel runoff bands around both asphalt edges using dedicated gravel PBR textures and height displacement.
  const gravelMaterial = createTrackPbrMaterial('gravel', 1, 1, {
    normalScale: 1.25,
    aoMapIntensity: 0.9,
    displacementScale: 0.025,
    displacementBias: -0.015,
    side: THREE.DoubleSide,
  });
  add(new THREE.Mesh(buildSubdividedRingStrip(TRACK_OUTER, TRACK_GRAVEL_OUTER, GRAVEL_CROSS_SEGMENTS), gravelMaterial), -0.014);
  add(new THREE.Mesh(buildSubdividedRingStrip(TRACK_GRAVEL_INNER, TRACK_INFIELD, GRAVEL_CROSS_SEGMENTS), gravelMaterial), -0.014);

  // 3. Asphalt road loop (UVs in meters: one tile every 3.5 m).
  const ring2D = (points: readonly TrackPoint[]): THREE.Vector2[] => points.map(([x, z]) => new THREE.Vector2(x, -z));
  const asphalt = new THREE.Shape(ring2D(TRACK_OUTER));
  asphalt.holes = [new THREE.Path(ring2D(TRACK_INFIELD))];
  add(
    new THREE.Mesh(
      flat(new THREE.ShapeGeometry(asphalt)),
      createTrackPbrMaterial('asphalt', 1 / 3.5, 1 / 3.5, { normalScale: 0.9, aoMapIntensity: 0.82 }),
    ),
    -0.006,
  );

  // 4. Painted red/white curbs on corners + crisp off-white track edge lines along boundaries.
  const cornerMask = detectCornerMask(TRACK_OUTER).map((outerCorner, i) => outerCorner || Boolean(detectCornerMask(TRACK_INFIELD)[i]));
  const curbMaterial = createTrackPbrMaterial('curb', 1, 1, {
    normalScale: 1.05,
    aoMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
  add(new THREE.Mesh(buildInwardEdgeRibbon(TRACK_OUTER, TRACK_INFIELD, CURB_WIDTH_METERS, cornerMask), curbMaterial), -0.0044);
  add(new THREE.Mesh(buildInwardEdgeRibbon(TRACK_INFIELD, TRACK_OUTER, CURB_WIDTH_METERS, cornerMask), curbMaterial), -0.0044);

  const edgeLineMaterial = flatMaterial(0xe8e7e1, 0.72);
  add(new THREE.Mesh(buildInwardEdgeRibbon(TRACK_OUTER, TRACK_INFIELD, EDGE_LINE_WIDTH_METERS), edgeLineMaterial), -0.005);
  add(new THREE.Mesh(buildInwardEdgeRibbon(TRACK_INFIELD, TRACK_OUTER, EDGE_LINE_WIDTH_METERS), edgeLineMaterial), -0.005);

  // 5. Speed bumps extruded from the exact physics height profile.
  const bumpMaterial = createTrackPbrMaterial('bump', 1 / 1.6, 1 / 1.6, { normalScale: 0.75, aoMapIntensity: 0.75 });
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
    add(mesh, -0.003);
  }

  // 6. Concrete barrier blocks with normal, height-derived AO and roughness maps.
  const blocks = TRACK_WALLS.flatMap((wall) =>
    wall.flatMap(([ax, az], index) => {
      const [bx, bz] = wall[(index + 1) % wall.length] as TrackPoint;
      const length = Math.hypot(bx - ax, bz - az);
      const count = Math.max(1, Math.round(length / BLOCK_LENGTH));
      return Array.from({ length: count }, (_, step) => {
        const t = (step + 0.5) / count;
        return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, angle: Math.atan2(bx - ax, bz - az), length: length / count };
      });
    }),
  );
  const barrierBox = new THREE.BoxGeometry(1, 1, 1);
  const barrierMaterial = createTrackPbrMaterial('concrete', 2, 1, { normalScale: 0.85, aoMapIntensity: 0.88 });
  const barriers = new THREE.InstancedMesh(barrierBox, barrierMaterial, blocks.length);
  disposables.push(barrierBox, barriers);
  const placement = new THREE.Object3D();
  blocks.forEach((block, index) => {
    placement.position.set(block.x, BARRIER_HEIGHT / 2, block.z);
    placement.rotation.y = block.angle;
    placement.scale.set(BARRIER_THICKNESS, BARRIER_HEIGHT, block.length + 0.1);
    placement.updateMatrix();
    barriers.setMatrixAt(index, placement.matrix);
    // Alternating weathered concrete tones keep wall joints readable while letting the red/white curbs stand out.
    barriers.setColorAt(index, new THREE.Color(index % 2 === 0 ? 0xe1dfd9 : 0xc6c3bb));
  });
  barriers.castShadow = true;
  barriers.receiveShadow = true;
  group.add(barriers);

  // 7. Chequered start/finish line + painted starting grid slots.
  const [black, white] = [flatMaterial(0x15161a, 0.72), flatMaterial(0xf2f2ef, 0.68)];
  const startDirectionX = Math.sin(TRACK_START.heading);
  const startDirectionZ = Math.cos(TRACK_START.heading);
  const rightDirectionX = Math.cos(TRACK_START.heading);
  const rightDirectionZ = -Math.sin(TRACK_START.heading);
  for (let across = -7; across < 7; across += 1) {
    for (let along = 0; along < 2; along += 1) {
      const square = new THREE.Mesh(flat(new THREE.PlaneGeometry(CHECKER, CHECKER)), (across + along) % 2 === 0 ? black : white);
      const acrossMeters = (across + 0.5) * CHECKER;
      const alongMeters = (along - 0.5) * CHECKER;
      square.position.set(
        TRACK_START.x + rightDirectionX * acrossMeters + startDirectionX * alongMeters,
        0,
        TRACK_START.z + rightDirectionZ * acrossMeters + startDirectionZ * alongMeters,
      );
      square.rotation.y = TRACK_START.heading;
      add(square, -0.002);
    }
  }
  const addGridSlot = (alongMeters: number, acrossMeters: number): void => {
    const slotGroup = new THREE.Group();
    const frontBar = new THREE.Mesh(flat(new THREE.PlaneGeometry(2.1, 0.16)), white);
    const leftBar = new THREE.Mesh(flat(new THREE.PlaneGeometry(0.16, 1.4)), white);
    const rightBar = new THREE.Mesh(flat(new THREE.PlaneGeometry(0.16, 1.4)), white);
    leftBar.position.set(-0.97, 0, -0.7);
    rightBar.position.set(0.97, 0, -0.7);
    frontBar.receiveShadow = true;
    leftBar.receiveShadow = true;
    rightBar.receiveShadow = true;
    disposables.push(frontBar.geometry, leftBar.geometry, rightBar.geometry);
    slotGroup.add(frontBar, leftBar, rightBar);
    slotGroup.position.set(
      TRACK_START.x + startDirectionX * alongMeters + rightDirectionX * acrossMeters,
      -0.003,
      TRACK_START.z + startDirectionZ * alongMeters + rightDirectionZ * acrossMeters,
    );
    slotGroup.rotation.y = TRACK_START.heading;
    group.add(slotGroup);
  };
  for (let row = 0; row < 6; row += 1) {
    const lateral = row % 2 === 0 ? -3.0 : 3.0;
    addGridSlot(-5 - row * 4.5, lateral);
  }

  // 8. Textured concrete grandstand on the infield side of the start straight.
  const concreteGrandstandMaterial = createTrackPbrMaterial('concrete', 3, 2, {
    normalScale: 0.75,
    aoMapIntensity: 0.85,
    tint: 0xbdb8ac,
  });
  const darkMetalMaterial = flatMaterial(0x3c4148, 0.55);
  darkMetalMaterial.metalness = 0.6;
  const roofMaterial = flatMaterial(0x8c2f26, 0.65);

  const grandstand = new THREE.Group();
  grandstand.position.set(
    TRACK_START.x + startDirectionX * -8 + rightDirectionX * 25,
    0,
    TRACK_START.z + startDirectionZ * -8 + rightDirectionZ * 25,
  );
  grandstand.rotation.y = TRACK_START.heading + Math.PI / 2;
  const addStandPart = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    disposables.push(mesh.geometry);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grandstand.add(mesh);
    return mesh;
  };
  addStandPart(20, 1, 7, concreteGrandstandMaterial, 0, 0.5, 0);
  for (let step = 0; step < 5; step += 1) {
    addStandPart(20, 0.55, 1.3, concreteGrandstandMaterial, 0, 1.28 + step * 0.55, -1.8 + step * 1.3);
  }
  const grandstandRoof = addStandPart(21, 0.25, 8.5, roofMaterial, 0, 6.4, 0.8);
  grandstandRoof.rotation.x = -0.1;
  for (const postX of [-9, -3, 3, 9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.4, 8), darkMetalMaterial);
    disposables.push(post.geometry);
    post.position.set(postX, 3.2, 3.2);
    post.castShadow = true;
    grandstand.add(post);
  }
  group.add(grandstand);

  // 9. Populate circuit-wide scenery from FloraGen, PropCraft and PolyCraft GLBs.
  const scenery = populateTrackScenery(group, maxAnisotropy);

  return {
    group,
    dispose: () => {
      scenery.dispose();
      disposables.forEach((item) => item.dispose());
    },
  };
}
