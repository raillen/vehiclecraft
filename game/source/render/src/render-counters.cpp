#include "vehiclecraft/render/render-counters.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <map>

#include <nlohmann/json.hpp>

namespace vehiclecraft::render {
namespace {

constexpr double kBytesPerMegabyte = 1024.0 * 1024.0;

uint64_t componentSizeOf(const int componentType) {
  switch (componentType) {
  case 5120:
  case 5121:
    return 1;
  case 5122:
  case 5123:
    return 2;
  case 5125:
  case 5126:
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
  if (type == "VEC4") {
    return 4;
  }
  if (type == "MAT2") {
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

uint64_t pngPixelBytes(const std::vector<uint8_t>& bytes, const uint64_t offset, const uint64_t length) {
  // PNG signature followed by the IHDR chunk: width and height are big-endian at bytes 16..23.
  constexpr std::array<uint8_t, 8> pngSignature{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
  if (length < 24 || offset + 24 > bytes.size()) {
    return 0;
  }
  if (!std::equal(pngSignature.begin(), pngSignature.end(), bytes.begin() + static_cast<std::ptrdiff_t>(offset))) {
    return 0;
  }
  const uint32_t width = readBigEndian32(bytes, static_cast<std::size_t>(offset + 16));
  const uint32_t height = readBigEndian32(bytes, static_cast<std::size_t>(offset + 20));
  return static_cast<uint64_t>(width) * height * 4;
}

uint64_t accessorBytesOf(const nlohmann::json& accessor) {
  const uint64_t count = accessor.value("count", uint64_t{0});
  const uint64_t elementSize =
      componentSizeOf(accessor.value("componentType", 0)) * componentCountOf(accessor.value("type", std::string{}));
  return count * elementSize;
}

uint64_t glbTextureBytesOf(const nlohmann::json& document, const std::vector<uint8_t>& binaryChunk) {
  uint64_t totalBytes = 0;
  if (!document.contains("images") || !document.contains("bufferViews")) {
    return 0;
  }
  const auto& images = document.at("images");
  const auto& bufferViews = document.at("bufferViews");
  for (const auto& image : images) {
    if (!image.contains("bufferView")) {
      continue;
    }
    const std::size_t viewIndex = image.at("bufferView").get<std::size_t>();
    if (viewIndex >= bufferViews.size()) {
      continue;
    }
    const auto& view = bufferViews.at(viewIndex);
    totalBytes += pngPixelBytes(binaryChunk, view.value("byteOffset", uint64_t{0}), view.value("byteLength", uint64_t{0}));
  }
  return totalBytes;
}

} // namespace

RenderCounters deriveRenderCounters(const RenderSceneStats& stats) {
  RenderCounters counters;
  const uint64_t primitives = stats.carPrimitiveCount + stats.trackPrimitiveCount;
  const double passes = 1.0 + static_cast<double>(stats.shadowCastingLightCount);
  counters.drawCalls.value = static_cast<double>(primitives) * passes;
  counters.triangles.value = static_cast<double>(stats.carTriangleCount + stats.trackTriangleCount);
  counters.textureMegabytes.value =
      static_cast<double>(stats.carTextureBytes + stats.trackTextureBytes + stats.skyTextureBytes) / kBytesPerMegabyte;
  counters.bufferMegabytes.value = static_cast<double>(stats.carVertexBufferBytes + stats.carIndexBufferBytes +
                                                       stats.trackVertexBufferBytes + stats.trackIndexBufferBytes) /
                                   kBytesPerMegabyte;
  counters.shadowPasses.value = static_cast<double>(stats.shadowCastingLightCount);
  counters.materials.value = static_cast<double>(stats.carMaterialCount + stats.trackMaterialCount);
  counters.materialInstances.value = static_cast<double>(stats.carMaterialInstanceCount + stats.trackMaterialInstanceCount);
  return counters;
}

const char* counterMethodName(const CounterMethod method) {
  return method == CounterMethod::Measured ? "medido" : "derivado";
}

std::expected<GlbRenderStats, std::string> extractGlbRenderStats(const std::vector<uint8_t>& glbBytes) {
  constexpr uint32_t kGlbMagic = 0x46546C67U;
  constexpr uint32_t kJsonChunkType = 0x4E4F534AU;
  if (glbBytes.size() < 20 || readLittleEndian32(glbBytes, 0) != kGlbMagic) {
    return std::unexpected(std::string("GLB inválido: cabeçalho ausente ou incorreto"));
  }
  const uint32_t jsonChunkLength = readLittleEndian32(glbBytes, 12);
  if (readLittleEndian32(glbBytes, 16) != kJsonChunkType || 20ULL + jsonChunkLength > glbBytes.size()) {
    return std::unexpected(std::string("GLB inválido: bloco JSON ausente ou truncado"));
  }
  nlohmann::json document;
  try {
    document = nlohmann::json::parse(glbBytes.begin() + 20, glbBytes.begin() + 20 + jsonChunkLength);
  } catch (const std::exception&) {
    return std::unexpected(std::string("GLB inválido: bloco JSON não pôde ser lido"));
  }
  if (!document.is_object()) {
    return std::unexpected(std::string("GLB inválido: raiz JSON não é um objeto"));
  }
  std::vector<uint8_t> binaryChunk;
  const std::size_t binaryHeaderOffset = 20ULL + jsonChunkLength;
  if (binaryHeaderOffset + 8 <= glbBytes.size() && readLittleEndian32(glbBytes, binaryHeaderOffset) < glbBytes.size()) {
    const uint32_t binaryLength = readLittleEndian32(glbBytes, binaryHeaderOffset);
    const std::size_t binaryDataOffset = binaryHeaderOffset + 8;
    if (readLittleEndian32(glbBytes, binaryHeaderOffset + 4) == 0x004E4942U && binaryDataOffset + binaryLength <= glbBytes.size()) {
      binaryChunk.assign(glbBytes.begin() + static_cast<std::ptrdiff_t>(binaryDataOffset),
                         glbBytes.begin() + static_cast<std::ptrdiff_t>(binaryDataOffset + binaryLength));
    }
  }
  const auto& accessors = document.value("accessors", nlohmann::json::array());
  const auto& meshes = document.value("meshes", nlohmann::json::array());
  std::vector<uint64_t> meshUseCount(meshes.size(), 0);
  if (document.contains("nodes") && document.at("nodes").is_array()) {
    for (const auto& node : document.at("nodes")) {
      if (node.contains("mesh")) {
        const std::size_t meshIndex = node.at("mesh").get<std::size_t>();
        if (meshIndex < meshUseCount.size()) {
          meshUseCount[meshIndex] += 1;
        }
      }
    }
  }
  if (std::all_of(meshUseCount.begin(), meshUseCount.end(), [](const uint64_t count) { return count == 0; })) {
    std::fill(meshUseCount.begin(), meshUseCount.end(), 1);
  }
  GlbRenderStats stats;
  for (std::size_t meshIndex = 0; meshIndex < meshes.size(); ++meshIndex) {
    const uint64_t uses = meshUseCount[meshIndex];
    if (uses == 0) {
      continue;
    }
    const auto& primitives = meshes.at(meshIndex).value("primitives", nlohmann::json::array());
    for (const auto& primitive : primitives) {
      stats.primitiveCount += uses;
      uint64_t vertexBytes = 0;
      uint64_t positionCount = 0;
      if (primitive.contains("attributes")) {
        for (const auto& [attributeName, accessorValue] : primitive.at("attributes").items()) {
          const std::size_t accessorIndex = accessorValue.get<std::size_t>();
          if (accessorIndex >= accessors.size()) {
            continue;
          }
          const auto& accessor = accessors.at(accessorIndex);
          vertexBytes += accessorBytesOf(accessor);
          if (attributeName == "POSITION") {
            positionCount = accessor.value("count", uint64_t{0});
          }
        }
      }
      uint64_t indexBytes = 0;
      uint64_t triangleCount = positionCount / 3;
      if (primitive.contains("indices")) {
        const std::size_t accessorIndex = primitive.at("indices").get<std::size_t>();
        if (accessorIndex < accessors.size()) {
          const auto& accessor = accessors.at(accessorIndex);
          indexBytes = accessorBytesOf(accessor);
          triangleCount = accessor.value("count", uint64_t{0}) / 3;
        }
      }
      stats.vertexBufferBytes += vertexBytes * uses;
      stats.indexBufferBytes += indexBytes * uses;
      stats.triangleCount += triangleCount * uses;
    }
  }
  stats.textureBytes = glbTextureBytesOf(document, binaryChunk);
  stats.materialCount = document.value("materials", nlohmann::json::array()).size();
  return stats;
}

} // namespace vehiclecraft::render
