// Headless GLB 2.0 writer/reader (adapted from PropCraft src/export/asset-glb.ts).
// Adds: baked PNG base-color textures (ADR-02), one node per part with translation = node origin
// (so named pivots rotate nodes in place, ADR-05) and VehicleCraft metadata in `extras`.
import { encodePngRgba } from '../core/encoding/png';
import { bakeTexture, createTextureBakeInput, textureCacheKey } from '../core/materials/texture-recipes';
import { getStyleDescriptor, type AssetResult, type PartMaterialSpec } from '../model/assets/contract';

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function hexToLinear(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  if (!Number.isFinite(value)) return [0.5, 0.5, 0.5];
  return [srgbToLinear(((value >> 16) & 255) / 255), srgbToLinear(((value >> 8) & 255) / 255), srgbToLinear((value & 255) / 255)];
}

const align4 = (n: number): number => (n + 3) & ~3;

export function exportAssetToGlb(asset: AssetResult): Uint8Array {
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const materialIndex = new Map<string, number>();
  const images: Record<string, unknown>[] = [];
  const textures: Record<string, unknown>[] = [];
  const textureIndex = new Map<string, number>();
  const meshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];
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
  const appendTyped = (array: Float32Array | Uint32Array, target: number): number =>
    appendBytes(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), target);

  const textureFor = (material: PartMaterialSpec): number => {
    const input = createTextureBakeInput(material, asset.recipe.style);
    const key = textureCacheKey(input);
    const existing = textureIndex.get(key);
    if (existing !== undefined) return existing;
    const image = bakeTexture(input);
    images.push({ bufferView: appendBytes(encodePngRgba(image.width, image.height, image.data)), mimeType: 'image/png' });
    textures.push({ source: images.length - 1, sampler: 0 });
    textureIndex.set(key, textures.length - 1);
    return textures.length - 1;
  };

  const materialFor = (part: AssetResult['parts'][number]): number => {
    const key = JSON.stringify([part.materialSlot, part.material]);
    const existing = materialIndex.get(key);
    if (existing !== undefined) return existing;
    const m = part.material;
    const emissive = hexToLinear(m.emissiveColor).map((c) => Math.min(1, c * m.emissiveIntensity));
    const entry: Record<string, unknown> = {
      name: `${part.materialSlot}_${m.preset}`,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, m.opacity],
        baseColorTexture: { index: textureFor(m) },
        metallicFactor: m.metalness,
        roughnessFactor: m.roughness,
      },
      emissiveFactor: emissive,
      extras: { preset: m.preset, texture: m.texture, textureVariant: m.textureVariant, clearcoat: m.clearcoat },
    };
    if (m.opacity < 0.999) entry['alphaMode'] = 'BLEND';
    materials.push(entry);
    materialIndex.set(key, materials.length - 1);
    return materials.length - 1;
  };

  const childIndices: number[] = [];
  nodes.push({
    name: `${asset.recipe.generatorId}:${asset.recipe.seed}`,
    children: childIndices,
    extras: {
      vehiclecraft: {
        recipe: asset.recipe,
        axes: asset.metadata.axes,
        pivotMode: asset.metadata.pivotMode,
        dimensions: asset.metadata.dimensions,
        pivots: asset.metadata.pivots,
        sockets: asset.metadata.sockets,
        groundContacts: asset.metadata.groundContacts,
        modules: asset.metadata.modules,
      },
    },
  });

  for (const part of asset.parts) {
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
    const positionAccessor = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(normals, ARRAY_BUFFER), componentType: 5126, count: vertexCount, type: 'VEC3' });
    const normalAccessor = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(uvs, ARRAY_BUFFER), componentType: 5126, count: vertexCount, type: 'VEC2' });
    const uvAccessor = accessors.length - 1;
    accessors.push({ bufferView: appendTyped(indices, ELEMENT_ARRAY_BUFFER), componentType: 5125, count: indices.length, type: 'SCALAR' });
    const indexAccessor = accessors.length - 1;
    meshes.push({
      name: part.partId,
      primitives: [{ attributes: { POSITION: positionAccessor, NORMAL: normalAccessor, TEXCOORD_0: uvAccessor }, indices: indexAccessor, material: materialFor(part) }],
    });
    nodes.push({
      name: part.partId,
      mesh: meshes.length - 1,
      translation: [...part.transform.position],
      extras: { label: part.label, ownerModule: part.ownerModule, tags: part.tags, materialSlot: part.materialSlot },
    });
    childIndices.push(nodes.length - 1);
  }

  const nearest = style.quantizeRgb555;
  const gltf = {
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
    triangleCount,
    binary,
  };
}
