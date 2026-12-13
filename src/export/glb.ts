// Headless GLB 2.0 writer/reader v2 (adapted from PropCraft src/export/asset-glb.ts; ADR-02, ADR-05, ADR-09).
// - Node hierarchy from pivots: root → pivot nodes (nested steer → spin) → part nodes; every pivot node sits on
//   its origin, so rotating/translating it animates its parts in any glTF consumer.
// - Animations: one glTF animation per clip (rotation/translation on pivot nodes, scale on light emitters).
// - PBR maps baked on the CPU: baseColor, normal and metallicRoughness PNGs; clearcoat, iridescence and
//   emissive strength through core-supported KHR extensions; glass (1.52) and lamp lenses (1.56) carry
//   KHR_materials_ior so a consumer gets the right Fresnel reflectance (no KHR_materials_volume: the panes are
//   thin-walled and blend, not transmit).
import { encodePngRgba } from '../core/encoding/png';
import { bakeMaterialMaps, createTextureBakeInput, textureCacheKey, type TextureBakeInput, type TextureImage } from '../core/materials/texture-recipes';
import { getStyleDescriptor, textureIor, type AssetPart, type AssetResult, type NamedPivot, type VectorTuple } from '../model/assets/contract';

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;

/** glTF texture indices of one baked input; flat materials carry only the color and keep their PBR factors. */
interface BakedTextures {
  readonly baseColor: number;
  readonly surface: { readonly metallicRoughness: number; readonly normal: number } | null;
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function hexToLinear(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  if (!Number.isFinite(value)) return [0.5, 0.5, 0.5];
  return [srgbToLinear(((value >> 16) & 255) / 255), srgbToLinear(((value >> 8) & 255) / 255), srgbToLinear((value & 255) / 255)];
}

const align4 = (n: number): number => (n + 3) & ~3;

function axisAngleQuaternion(axis: VectorTuple, degrees: number): [number, number, number, number] {
  const length = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const half = (degrees * Math.PI) / 360;
  const s = Math.sin(half) / length;
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half)];
}

function pivotDepth(pivot: NamedPivot, byId: ReadonlyMap<string, NamedPivot>): number {
  let depth = 0;
  let current = pivot.parentPivotId ? byId.get(pivot.parentPivotId) : undefined;
  while (current) {
    depth += 1;
    current = current.parentPivotId ? byId.get(current.parentPivotId) : undefined;
  }
  return depth;
}

export function exportAssetToGlb(asset: AssetResult): Uint8Array {
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const materialIndex = new Map<string, number>();
  const images: Record<string, unknown>[] = [];
  const textures: Record<string, unknown>[] = [];
  const bakedTextures = new Map<string, BakedTextures>();
  const meshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];
  const extensionsUsed = new Set<string>();
  const style = getStyleDescriptor(asset.recipe.style);

  const appendBytes = (bytes: Uint8Array, target?: number): number => {
    const padded = new Uint8Array(align4(bytes.byteLength));
    padded.set(bytes);
    const view: Record<string, unknown> = { buffer: 0, byteOffset, byteLength: bytes.byteLength };
    if (target !== undefined) view['target'] = target;
    bufferViews.push(view);
    chunks.push(padded);
    byteOffset += padded.byteLength;
    return bufferViews.length - 1;
  };
  const appendTyped = (array: Float32Array | Uint32Array, target?: number): number =>
    appendBytes(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), target);

  const addTexture = (image: TextureImage): number => {
    images.push({ bufferView: appendBytes(encodePngRgba(image.width, image.height, image.data)), mimeType: 'image/png' });
    textures.push({ source: images.length - 1, sampler: 0 });
    return textures.length - 1;
  };

  /** Bakes and embeds each distinct input once; materials that differ only in slot or factors share its textures. */
  const bakedTexturesFor = (input: TextureBakeInput): BakedTextures => {
    const key = textureCacheKey(input);
    const existing = bakedTextures.get(key);
    if (existing) return existing;
    const maps = bakeMaterialMaps(input);
    const baked: BakedTextures = {
      baseColor: addTexture(maps.baseColor),
      surface: input.recipe === 'flat' ? null : { metallicRoughness: addTexture(maps.metallicRoughness), normal: addTexture(maps.normal) },
    };
    bakedTextures.set(key, baked);
    return baked;
  };

  const materialFor = (part: AssetPart): number => {
    const key = JSON.stringify([part.materialSlot, part.material]);
    const existing = materialIndex.get(key);
    if (existing !== undefined) return existing;
    const m = part.material;
    const { baseColor, surface } = bakedTexturesFor(createTextureBakeInput(m, asset.recipe.style));
    const entry: Record<string, unknown> = {
      name: `${part.materialSlot}_${m.preset}`,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, m.opacity],
        baseColorTexture: { index: baseColor },
        metallicFactor: surface ? 1 : m.metalness,
        roughnessFactor: surface ? 1 : m.roughness,
        ...(surface ? { metallicRoughnessTexture: { index: surface.metallicRoughness } } : {}),
      },
      ...(surface ? { normalTexture: { index: surface.normal, scale: 1 } } : {}),
      emissiveFactor: m.emissiveIntensity > 0 ? hexToLinear(m.emissiveColor) : [0, 0, 0],
      extras: { preset: m.preset, texture: m.texture, textureVariant: m.textureVariant, paint: m.paint },
    };
    const extensions: Record<string, unknown> = {};
    if (m.clearcoat > 0) {
      extensions['KHR_materials_clearcoat'] = { clearcoatFactor: m.clearcoat, clearcoatRoughnessFactor: m.paint?.clearcoatRoughness ?? 0.05 };
    }
    if ((m.paint?.iridescence ?? 0) > 0) {
      extensions['KHR_materials_iridescence'] = { iridescenceFactor: m.paint?.iridescence, iridescenceIor: 1.6, iridescenceThicknessMaximum: 650 }; // the minimum only applies with a thickness texture
    }
    if (m.emissiveIntensity > 0) extensions['KHR_materials_emissive_strength'] = { emissiveStrength: 1 + m.emissiveIntensity * 5 };
    const ior = textureIor(m.texture);
    if (ior !== 1.5) extensions['KHR_materials_ior'] = { ior };
    if (Object.keys(extensions).length > 0) {
      entry['extensions'] = extensions;
      for (const name of Object.keys(extensions)) extensionsUsed.add(name);
    }
    if (m.opacity < 0.999) entry['alphaMode'] = 'BLEND';
    materials.push(entry);
    materialIndex.set(key, materials.length - 1);
    return materials.length - 1;
  };

  const meshFor = (part: AssetPart): number => {
    const { positions, normals, uvs, indices } = part.mesh;
    const vertexCount = positions.length / 3;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i += 3) {
      for (let axis = 0; axis < 3; axis += 1) {
        const value = positions[i + axis] ?? 0;
        min[axis] = Math.min(min[axis] ?? 0, value);
        max[axis] = Math.max(max[axis] ?? 0, value);
      }
    }
    accessors.push({ bufferView: appendTyped(positions, ARRAY_BUFFER), componentType: 5126, count: vertexCount, type: 'VEC3', min, max });
    const position = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(normals, ARRAY_BUFFER), componentType: 5126, count: vertexCount, type: 'VEC3' });
    const normal = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(uvs, ARRAY_BUFFER), componentType: 5126, count: vertexCount, type: 'VEC2' });
    const uv = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(indices, ELEMENT_ARRAY_BUFFER), componentType: 5125, count: indices.length, type: 'SCALAR' });
    const index = accessors.length - 1;
    meshes.push({ name: part.partId, primitives: [{ attributes: { POSITION: position, NORMAL: normal, TEXCOORD_0: uv }, indices: index, material: materialFor(part) }] });
    return meshes.length - 1;
  };

  // ---- Hierarchy: root → pivot nodes → part nodes ----
  const pivots = asset.metadata.pivots;
  const pivotById = new Map(pivots.map((pivot) => [pivot.id, pivot]));
  const rootChildren: number[] = [];
  nodes.push({
    name: `${asset.recipe.generatorId}:${asset.recipe.seed}`,
    children: rootChildren,
    extras: {
      vehiclecraft: {
        recipe: asset.recipe,
        axes: asset.metadata.axes,
        pivotMode: asset.metadata.pivotMode,
        dimensions: asset.metadata.dimensions,
        pivots,
        lightChannels: asset.metadata.lightChannels,
        animations: asset.metadata.animations.map(({ name, label, loop }) => ({ name, label, loop })),
        sockets: asset.metadata.sockets,
        groundContacts: asset.metadata.groundContacts,
        modules: asset.metadata.modules,
        ...(asset.metadata.physics ? { physics: asset.metadata.physics } : {}),
      },
    },
  });
  const pivotNode = new Map<string, number>();
  const pivotChildren = new Map<string, number[]>();
  const orderedPivots = [...pivots].sort((a, b) => pivotDepth(a, pivotById) - pivotDepth(b, pivotById));
  for (const pivot of orderedPivots) {
    const parent = pivot.parentPivotId ? pivotById.get(pivot.parentPivotId) : undefined;
    const base: VectorTuple = parent ? parent.origin : [0, 0, 0];
    const children: number[] = [];
    nodes.push({
      name: pivot.id,
      translation: [pivot.origin[0] - base[0], pivot.origin[1] - base[1], pivot.origin[2] - base[2]],
      children,
      extras: { role: pivot.role, kind: pivot.kind, axis: pivot.axis, limits: pivot.limits, label: pivot.label },
    });
    pivotNode.set(pivot.id, nodes.length - 1);
    pivotChildren.set(pivot.id, children);
    const parentChildren = parent ? pivotChildren.get(parent.id) : rootChildren;
    parentChildren?.push(nodes.length - 1);
  }

  const offLights = new Set(asset.metadata.lightChannels.filter((channel) => !channel.defaultOn).flatMap((channel) => channel.partIds));
  const partNode = new Map<string, number>();
  for (const part of asset.parts) {
    const owner = pivots
      .filter((pivot) => pivot.partIds.includes(part.partId))
      .sort((a, b) => pivotDepth(b, pivotById) - pivotDepth(a, pivotById))[0];
    const base: VectorTuple = owner ? owner.origin : [0, 0, 0];
    const p = part.transform.position;
    nodes.push({
      name: part.partId,
      mesh: meshFor(part),
      translation: [p[0] - base[0], p[1] - base[1], p[2] - base[2]],
      ...(offLights.has(part.partId) ? { scale: [0, 0, 0] } : {}),
      extras: { label: part.label, ownerModule: part.ownerModule, tags: part.tags, materialSlot: part.materialSlot },
    });
    partNode.set(part.partId, nodes.length - 1);
    (owner ? pivotChildren.get(owner.id) : rootChildren)?.push(nodes.length - 1);
  }

  // ---- Animations ----
  const animations: Record<string, unknown>[] = [];
  for (const clip of asset.metadata.animations) {
    const samplers: Record<string, unknown>[] = [];
    const channels: Record<string, unknown>[] = [];
    for (const track of clip.tracks) {
      const times = Float32Array.from(track.times);
      accessors.push({ bufferView: appendTyped(times), componentType: 5126, count: times.length, type: 'SCALAR', min: [Math.min(...track.times)], max: [Math.max(...track.times)] });
      const input = accessors.length - 1;
      const addSampler = (values: Float32Array, type: 'VEC3' | 'VEC4', node: number, path: string): void => {
        accessors.push({ bufferView: appendTyped(values), componentType: 5126, count: track.times.length, type });
        samplers.push({ input, output: accessors.length - 1, interpolation: track.interpolation });
        channels.push({ sampler: samplers.length - 1, target: { node, path } });
      };
      const { target } = track;
      if (target.kind === 'root') {
        // Node 0 is the asset root and sits at the origin.
        if (target.path === 'translation') addSampler(Float32Array.from(track.values), 'VEC3', 0, 'translation');
        else addSampler(Float32Array.from(track.values.flatMap((value) => axisAngleQuaternion([0, 1, 0], value))), 'VEC4', 0, 'rotation');
      } else if (track.target.kind === 'pivot') {
        const pivot = pivotById.get(track.target.id);
        const node = pivotNode.get(track.target.id);
        if (!pivot || node === undefined) continue;
        if (pivot.kind === 'rotation') {
          addSampler(Float32Array.from(track.values.flatMap((value) => axisAngleQuaternion(pivot.axis, value))), 'VEC4', node, 'rotation');
        } else {
          const rest = (nodes[node]?.['translation'] as number[] | undefined) ?? [0, 0, 0];
          addSampler(Float32Array.from(track.values.flatMap((value) => [0, 1, 2].map((axis) => (rest[axis] ?? 0) + (pivot.axis[axis] ?? 0) * value))), 'VEC3', node, 'translation');
        }
      } else {
        const channel = asset.metadata.lightChannels.find((candidate) => candidate.id === target.id);
        for (const partId of channel?.partIds ?? []) {
          const node = partNode.get(partId);
          if (node !== undefined) addSampler(Float32Array.from(track.values.flatMap((value) => [value, value, value])), 'VEC3', node, 'scale');
        }
      }
    }
    if (channels.length > 0) animations.push({ name: clip.name, samplers, channels, extras: { label: clip.label, loop: clip.loop } });
  }

  const nearest = style.quantizeRgb555;
  const gltf: Record<string, unknown> = {
    asset: { version: '2.0', generator: 'VehicleCraft Studio' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes,
    meshes,
    materials,
    textures,
    images,
    samplers: [{ magFilter: nearest ? 9728 : 9729, minFilter: nearest ? 9728 : 9987, wrapS: 10497, wrapT: 10497 }],
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
    ...(animations.length > 0 ? { animations } : {}),
    ...(extensionsUsed.size > 0 ? { extensionsUsed: Array.from(extensionsUsed).sort() } : {}),
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonLength = align4(jsonBytes.byteLength);
  const totalLength = 12 + 8 + jsonLength + 8 + byteOffset;
  const output = new Uint8Array(totalLength);
  const view = new DataView(output.buffer);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, CHUNK_JSON, true);
  output.fill(0x20, 20, 20 + jsonLength);
  output.set(jsonBytes, 20);
  const binStart = 20 + jsonLength;
  view.setUint32(binStart, byteOffset, true);
  view.setUint32(binStart + 4, CHUNK_BIN, true);
  let cursor = binStart + 8;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

export interface GlbSummary {
  readonly json: Record<string, unknown>;
  readonly nodeCount: number;
  readonly meshCount: number;
  readonly materialCount: number;
  readonly imageCount: number;
  readonly animationCount: number;
  readonly triangleCount: number;
  readonly binary: Uint8Array;
}

function asArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`GLB inválido: "${label}" ausente.`);
  return value;
}

/** Parses and structurally validates a GLB produced by this exporter (header, chunks, buffer ranges). */
export function parseGlb(bytes: Uint8Array): GlbSummary {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 28 || view.getUint32(0, true) !== GLB_MAGIC) throw new Error('GLB inválido: assinatura "glTF" ausente.');
  if (view.getUint32(4, true) !== 2) throw new Error('GLB inválido: versão diferente de 2.');
  if (view.getUint32(8, true) !== bytes.byteLength) throw new Error('GLB inválido: comprimento declarado não confere.');
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== CHUNK_JSON) throw new Error('GLB inválido: primeiro chunk não é JSON.');
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength))) as Record<string, unknown>;
  const binStart = 20 + jsonLength;
  const binLength = view.getUint32(binStart, true);
  if (view.getUint32(binStart + 4, true) !== CHUNK_BIN) throw new Error('GLB inválido: segundo chunk não é BIN.');
  const binary = bytes.subarray(binStart + 8, binStart + 8 + binLength);
  for (const raw of asArray(json['bufferViews'], 'bufferViews')) {
    const bufferView = raw as { byteOffset: number; byteLength: number };
    if (bufferView.byteOffset + bufferView.byteLength > binLength) throw new Error('GLB inválido: bufferView fora do buffer.');
  }
  const accessors = asArray(json['accessors'], 'accessors') as { count: number; type: string }[];
  let triangleCount = 0;
  for (const raw of asArray(json['meshes'], 'meshes')) {
    const mesh = raw as { primitives: { indices: number }[] };
    for (const primitive of mesh.primitives) triangleCount += (accessors[primitive.indices]?.count ?? 0) / 3;
  }
  return {
    json,
    nodeCount: asArray(json['nodes'], 'nodes').length,
    meshCount: asArray(json['meshes'], 'meshes').length,
    materialCount: asArray(json['materials'], 'materials').length,
    imageCount: asArray(json['images'], 'images').length,
    animationCount: Array.isArray(json['animations']) ? json['animations'].length : 0,
    triangleCount,
    binary,
  };
}
