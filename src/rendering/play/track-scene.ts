// The play circuit as simple primitives (ADR-16): grass, asphalt, barrier blocks, speed bumps and a chequered line,
// with ground textures ported from GLSL Studies (core/materials/track-textures.ts).
import * as THREE from 'three';
import { bakeTrackTexture, type TrackTextureKind } from '../../core/materials/track-textures';
import { BARRIER_THICKNESS, BUMP_LENGTH, groundHeight } from '../../model/play/drive-physics';
import { TRACK_BUMPS, TRACK_INFIELD, TRACK_ISLAND, TRACK_OUTER, TRACK_START, TRACK_WALLS, type TrackPoint } from '../../model/play/track';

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
  asphalt.holes = [TRACK_INFIELD, TRACK_ISLAND].map((hole) => new THREE.Path(ring(hole)));
  // Shape UVs are meters: one asphalt tile every 3,5 m.
  add(new THREE.Mesh(flat(new THREE.ShapeGeometry(asphalt)), textured('asphalt', 1 / 3.5, 0.86, 0.7)), -0.006);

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

  // Chequered line across the bottom straight, between the two walls.
  const [black, white] = [material(0x15161a), material(0xf4f4f2)];
  for (let across = -6; across < 6; across += 1) {
    for (let along = 0; along < 2; along += 1) {
      const square = new THREE.Mesh(flat(new THREE.PlaneGeometry(CHECKER, CHECKER)), (across + along) % 2 === 0 ? black : white);
      square.position.set(TRACK_START.x + (along - 1) * CHECKER, 0, TRACK_START.z + (across + 0.5) * CHECKER);
      add(square, -0.002);
    }
  }

  return { group, dispose: () => disposables.forEach((item) => item.dispose()) };
}
