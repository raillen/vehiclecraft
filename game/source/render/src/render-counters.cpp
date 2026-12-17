#include "vehiclecraft/render/render-counters.hpp"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <exception>

#include <nlohmann/json.hpp>

namespace vehiclecraft::render {
namespace {

constexpr double kBytesPerMegabyte = 1024.0 * 1024.0;

// GLB container (glTF 2.0 §4.4) and accessor component types (glTF 2.0 §3.6.2.3).
constexpr uint32_t kGlbMagic = 0x46546C67U;
constexpr uint32_t kGlbJsonChunkType = 0x4E4F534AU;
constexpr uint32_t kGlbBinaryChunkType = 0x004E4942U;
constexpr std::size_t kGlbHeaderBytes = 12;
constexpr std::size_t kGlbChunkHeaderBytes = 8;
constexpr std::size_t kGlbJsonChunkHeaderBytes = kGlbHeaderBytes + kGlbChunkHeaderBytes;
constexpr std::size_t kGlbJsonLengthOffset = 12;
constexpr std::size_t kGlbJsonTypeOffset = 16;
constexpr std::size_t kGlbChunkTypeOffset = 4;

// PNG IHDR layout (ISO/IEC 15948): 8-byte signature + 4-byte length + 4-byte type + width + height.
constexpr uint64_t kPngIhdrMinimumBytes = 24;
constexpr uint64_t kPngWidthOffset = 16;
constexpr uint64_t kPngHeightOffset = 20;

constexpr int kGltfComponentByte = 5120;
constexpr int kGltfComponentUnsignedByte = 5121;
constexpr int kGltfComponentShort = 5122;
constexpr int kGltfComponentUnsignedShort = 5123;
constexpr int kGltfComponentUnsignedInt = 5125;
constexpr int kGltfComponentFloat = 5126;

using json = nlohmann::json;

uint64_t componentSizeOf(const int componentType) {
  switch (componentType) {
  case kGltfComponentByte:
  case kGltfComponentUnsignedByte:
    return 1;
  case kGltfComponentShort:
  case kGltfComponentUnsignedShort:
    return 2;
  case kGltfComponentUnsignedInt:
  case kGltfComponentFloat:
    return 4;
  default:
    return 0;
  }
}

uint64_t componentCountOf(const std::string& type) {
  if (type == "SCALAR") {
    return 1;
  }
  if (type == "VEC2") {
    return 2;
  }
  if (type == "VEC3") {
    return 3;
  }
  if (type == "VEC4" || type == "MAT2") {
    return 4;
  }
  if (type == "MAT3") {
    return 9;
  }
  if (type == "MAT4") {
    return 16;
  }
  return 0;
}

uint32_t readLittleEndian32(const std::vector<uint8_t>& bytes, const std::size_t offset) {
  return static_cast<uint32_t>(bytes[offset]) | (static_cast<uint32_t>(bytes[offset + 1]) << 8U) |
         (static_cast<uint32_t>(bytes[offset + 2]) << 16U) | (static_cast<uint32_t>(bytes[offset + 3]) << 24U);
}

uint32_t readBigEndian32(const std::vector<uint8_t>& bytes, const std::size_t offset) {
  return (static_cast<uint32_t>(bytes[offset]) << 24U) | (static_cast<uint32_t>(bytes[offset + 1]) << 16U) |
         (static_cast<uint32_t>(bytes[offset + 2]) << 8U) | static_cast<uint32_t>(bytes[offset + 3]);
}

bool readIndex(const json& value, std::size_t& output) {
  if (value.is_number_unsigned()) {
    output = value.get<std::size_t>();
    return true;
  }
  if (value.is_number_integer()) {
    const auto signedValue = value.get<int64_t>();
    if (signedValue < 0) {
      return false;
    }
    output = static_cast<std::size_t>(signedValue);
    return true;
  }
  return false;
}

bool readIndexField(const json& object, const char* key, std::size_t& output) {
  if (!object.is_object()) {
    return false;
  }
  const auto iterator = object.find(key);
  return iterator != object.end() && readIndex(*iterator, output);
}

uint64_t readCountField(const json& object, const char* key) {
  std::size_t count = 0;
  return readIndexField(object, key, count) ? static_cast<uint64_t>(count) : 0;
}

uint64_t pngPixelBytes(const std::vector<uint8_t>& bytes, const uint64_t offset, const uint64_t length) {
  constexpr std::array<uint8_t, 8> pngSignature{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
  if (length < kPngIhdrMinimumBytes || offset > bytes.size() || kPngIhdrMinimumBytes > bytes.size() - offset) {
    return 0;
  }
  if (!std::equal(pngSignature.begin(), pngSignature.end(), bytes.begin() + static_cast<std::ptrdiff_t>(offset))) {
    return 0;
  }
  const uint32_t width = readBigEndian32(bytes, static_cast<std::size_t>(offset + kPngWidthOffset));
  const uint32_t height = readBigEndian32(bytes, static_cast<std::size_t>(offset + kPngHeightOffset));
  return static_cast<uint64_t>(width) * height * kRgbaBytesPerPixel;
}

uint64_t accessorBytesOf(const json& accessor) {
  const uint64_t count = readCountField(accessor, "count");
  const int componentType = static_cast<int>(readCountField(accessor, "componentType"));
  const auto typeIterator = accessor.find("type");
  const std::string type = (typeIterator != accessor.end() && typeIterator->is_string()) ? typeIterator->get<std::string>() : "";
  return count * componentSizeOf(componentType) * componentCountOf(type);
}

uint64_t glbTextureBytesOf(const json& document, const std::vector<uint8_t>& binaryChunk) {
  const auto imagesIterator = document.find("images");
  const auto viewsIterator = document.find("bufferViews");
  if (imagesIterator == document.end() || viewsIterator == document.end() || !imagesIterator->is_array() || !viewsIterator->is_array()) {
    return 0;
  }
  uint64_t totalBytes = 0;
  for (const auto& image : *imagesIterator) {
    std::size_t viewIndex = 0;
    if (!readIndexField(image, "bufferView", viewIndex) || viewIndex >= viewsIterator->size()) {
      continue;
    }
    const auto& view = viewsIterator->at(viewIndex);
    totalBytes += pngPixelBytes(binaryChunk, readCountField(view, "byteOffset"), readCountField(view, "byteLength"));
  }
  return totalBytes;
}

std::expected<json, std::string> parseGlbJson(const std::vector<uint8_t>& glbBytes, std::size_t& jsonChunkLength) {
  if (glbBytes.size() < kGlbJsonChunkHeaderBytes || readLittleEndian32(glbBytes, 0) != kGlbMagic) {
    return std::unexpected(std::string("GLB inválido: cabeçalho ausente ou incorreto"));
  }
  jsonChunkLength = readLittleEndian32(glbBytes, kGlbJsonLengthOffset);
  if (readLittleEndian32(glbBytes, kGlbJsonTypeOffset) != kGlbJsonChunkType ||
      kGlbJsonChunkHeaderBytes + jsonChunkLength > glbBytes.size()) {
    return std::unexpected(std::string("GLB inválido: bloco JSON ausente ou truncado"));
  }
  try {
    json document = json::parse(glbBytes.begin() + static_cast<std::ptrdiff_t>(kGlbJsonChunkHeaderBytes),
                                glbBytes.begin() + static_cast<std::ptrdiff_t>(kGlbJsonChunkHeaderBytes + jsonChunkLength));
    if (!document.is_object()) {
      return std::unexpected(std::string("GLB inválido: raiz JSON não é um objeto"));
    }
    return document;
  } catch (const std::exception&) {
    return std::unexpected(std::string("GLB inválido: bloco JSON não pôde ser lido"));
  }
}

std::vector<uint8_t> glbBinaryChunkOf(const std::vector<uint8_t>& glbBytes, const std::size_t jsonChunkLength) {
  std::vector<uint8_t> binaryChunk;
  const std::size_t binaryHeaderOffset = kGlbJsonChunkHeaderBytes + jsonChunkLength;
  if (binaryHeaderOffset + kGlbChunkHeaderBytes > glbBytes.size()) {
    return binaryChunk;
  }
  const uint32_t binaryLength = readLittleEndian32(glbBytes, binaryHeaderOffset);
  const std::size_t binaryDataOffset = binaryHeaderOffset + kGlbChunkHeaderBytes;
  if (readLittleEndian32(glbBytes, binaryHeaderOffset + kGlbChunkTypeOffset) == kGlbBinaryChunkType &&
      binaryDataOffset + binaryLength <= glbBytes.size()) {
    binaryChunk.assign(glbBytes.begin() + static_cast<std::ptrdiff_t>(binaryDataOffset),
                       glbBytes.begin() + static_cast<std::ptrdiff_t>(binaryDataOffset + binaryLength));
  }
  return binaryChunk;
}

std::vector<uint64_t> meshUseCountsOf(const json& document, const json& meshes) {
  std::vector<uint64_t> meshUseCount(meshes.size(), 0);
  const auto nodesIterator = document.find("nodes");
  if (nodesIterator != document.end() && nodesIterator->is_array()) {
    for (const auto& node : *nodesIterator) {
      std::size_t meshIndex = 0;
      if (readIndexField(node, "mesh", meshIndex) && meshIndex < meshUseCount.size()) {
        meshUseCount[meshIndex] += 1;
      }
    }
  }
  if (std::all_of(meshUseCount.begin(), meshUseCount.end(), [](const uint64_t count) { return count == 0; })) {
    std::fill(meshUseCount.begin(), meshUseCount.end(), 1);
  }
  return meshUseCount;
}

struct PrimitiveStats {
  uint64_t vertexBytes = 0;
  uint64_t indexBytes = 0;
  uint64_t triangleCount = 0;
};

PrimitiveStats primitiveStatsOf(const json& primitive, const json& accessors) {
  PrimitiveStats stats;
  uint64_t positionCount = 0;
  const auto attributesIterator = primitive.find("attributes");
  if (primitive.is_object() && attributesIterator != primitive.end() && attributesIterator->is_object()) {
    for (const auto& [attributeName, accessorValue] : attributesIterator->items()) {
      std::size_t accessorIndex = 0;
      if (!readIndex(accessorValue, accessorIndex) || accessorIndex >= accessors.size()) {
        continue;
      }
      const auto& accessor = accessors.at(accessorIndex);
      stats.vertexBytes += accessorBytesOf(accessor);
      if (attributeName == "POSITION") {
        positionCount = readCountField(accessor, "count");
      }
    }
  }
  stats.triangleCount = positionCount / 3;
  std::size_t indexAccessor = 0;
  if (readIndexField(primitive, "indices", indexAccessor) && indexAccessor < accessors.size()) {
    const auto& accessor = accessors.at(indexAccessor);
    stats.indexBytes = accessorBytesOf(accessor);
    stats.triangleCount = readCountField(accessor, "count") / 3;
  }
  return stats;
}

void accumulateMeshStats(const json& document, GlbRenderStats& stats) {
  const auto accessorsIterator = document.find("accessors");
  const auto meshesIterator = document.find("meshes");
  if (accessorsIterator == document.end() || meshesIterator == document.end() || !accessorsIterator->is_array() ||
      !meshesIterator->is_array()) {
    return;
  }
  const std::vector<uint64_t> meshUseCount = meshUseCountsOf(document, *meshesIterator);
  for (std::size_t meshIndex = 0; meshIndex < meshesIterator->size(); ++meshIndex) {
    const uint64_t uses = meshUseCount[meshIndex];
    const auto& meshObject = meshesIterator->at(meshIndex);
    const auto primitivesIterator = meshObject.is_object() ? meshObject.find("primitives") : meshObject.end();
    if (uses == 0 || primitivesIterator == meshObject.end() || !primitivesIterator->is_array()) {
      continue;
    }
    for (const auto& primitive : *primitivesIterator) {
      const PrimitiveStats primitiveStats = primitiveStatsOf(primitive, *accessorsIterator);
      stats.primitiveCount += uses;
      stats.vertexBufferBytes += primitiveStats.vertexBytes * uses;
      stats.indexBufferBytes += primitiveStats.indexBytes * uses;
      stats.triangleCount += primitiveStats.triangleCount * uses;
    }
  }
}

} // namespace

RenderCounters deriveRenderCounters(const RenderSceneStats& stats) {
  RenderCounters counters;
  const uint64_t primitives = stats.carPrimitiveCount + stats.trackPrimitiveCount;
  const uint64_t shadowPasses = stats.shadowCastingLightCount * stats.shadowCascadeCount;
  const double passes = 1.0 + static_cast<double>(shadowPasses);
  counters.drawCalls.value = static_cast<double>(primitives) * passes;
  counters.triangles.value = static_cast<double>(stats.carTriangleCount + stats.trackTriangleCount);
  counters.textureMegabytes.value =
      static_cast<double>(stats.carTextureBytes + stats.trackTextureBytes + stats.skyTextureBytes) / kBytesPerMegabyte;
  counters.bufferMegabytes.value = static_cast<double>(stats.carVertexBufferBytes + stats.carIndexBufferBytes +
                                                       stats.trackVertexBufferBytes + stats.trackIndexBufferBytes) /
                                   kBytesPerMegabyte;
  counters.shadowPasses.value = static_cast<double>(shadowPasses);
  counters.materials.value = static_cast<double>(stats.carMaterialCount + stats.trackMaterialCount);
  counters.materialInstances.value = static_cast<double>(stats.carMaterialInstanceCount + stats.trackMaterialInstanceCount);
  if (stats.visibleRenderableCount >= 0) {
    counters.visibleRenderables = CounterMetric{static_cast<double>(stats.visibleRenderableCount), CounterMethod::Measured};
  }
  return counters;
}

const char* counterMethodName(const CounterMethod method) {
  return method == CounterMethod::Measured ? "medido" : "derivado";
}

std::expected<GlbRenderStats, std::string> extractGlbRenderStats(const std::vector<uint8_t>& glbBytes) {
  std::size_t jsonChunkLength = 0;
  auto documentResult = parseGlbJson(glbBytes, jsonChunkLength);
  if (!documentResult) {
    return std::unexpected(documentResult.error());
  }
  const json& document = *documentResult;
  const std::vector<uint8_t> binaryChunk = glbBinaryChunkOf(glbBytes, jsonChunkLength);
  try {
    GlbRenderStats stats;
    accumulateMeshStats(document, stats);
    stats.textureBytes = glbTextureBytesOf(document, binaryChunk);
    const auto materialsIterator = document.find("materials");
    stats.materialCount = (materialsIterator != document.end() && materialsIterator->is_array()) ? materialsIterator->size() : 0;
    return stats;
  } catch (const std::exception&) {
    return std::unexpected(std::string("GLB inválido: dados de malha ou material malformados"));
  }
}

} // namespace vehiclecraft::render
