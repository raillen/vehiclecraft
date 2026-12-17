#include "mesh-builder.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>

#include <filament/Box.h>
#include <filament/IndexBuffer.h>
#include <filament/RenderableManager.h>
#include <filament/VertexBuffer.h>
#include <math/vec3.h>
#include <utils/EntityManager.h>

namespace vehiclecraft::render {
namespace {

using namespace filament;

math::float3 crossOf(const math::float3& first, const math::float3& second) {
  return math::float3{first.y * second.z - first.z * second.y, first.z * second.x - first.x * second.z,
                      first.x * second.y - first.y * second.x};
}

float lengthOf(const math::float3& vector) {
  return std::sqrt(vector.x * vector.x + vector.y * vector.y + vector.z * vector.z);
}

math::float3 normalizeOf(const math::float3& vector) {
  const float vectorLength = lengthOf(vector);
  return vectorLength > 0.0F ? vector / vectorLength : vector;
}

math::float4 normalizeOf(const math::float4& vector) {
  const float vectorLength = std::sqrt(vector.x * vector.x + vector.y * vector.y + vector.z * vector.z + vector.w * vector.w);
  return vectorLength > 0.0F ? vector / vectorLength : vector;
}

math::float3 faceNormal(const MeshBuilder::Vertex& first, const MeshBuilder::Vertex& second, const MeshBuilder::Vertex& third) {
  const math::float3 edgeOne{second.x - first.x, second.y - first.y, second.z - first.z};
  const math::float3 edgeTwo{third.x - first.x, third.y - first.y, third.z - first.z};
  math::float3 normal = crossOf(edgeOne, edgeTwo);
  const float length = lengthOf(normal);
  if (length <= 0.0F) {
    return math::float3{0.0F, 1.0F, 0.0F};
  }
  return normal / length;
}

std::pair<float, float> rotatedPoint(const float centerX, const float centerZ, const float localX, const float localZ,
                                     const float yawRadians) {
  const float cosine = std::cos(yawRadians);
  const float sine = std::sin(yawRadians);
  return std::pair<float, float>{centerX + localX * cosine + localZ * sine, centerZ - localX * sine + localZ * cosine};
}

struct GpuVertex {
  float x = 0.0F;
  float y = 0.0F;
  float z = 0.0F;
  float tangentX = 0.0F;
  float tangentY = 0.0F;
  float tangentZ = 0.0F;
  float tangentW = 1.0F;
  float uvX = 0.0F;
  float uvY = 0.0F;
};

} // namespace

std::size_t MeshBuilder::vertexBufferBytes() const {
  return vertices_.size() * sizeof(GpuVertex);
}

void MeshBuilder::computeFlatNormalForQuad(Vertex* quadVertices) {
  const math::float3 normal = faceNormal(quadVertices[0], quadVertices[1], quadVertices[2]);
  for (int vertexIndex = 0; vertexIndex < 4; ++vertexIndex) {
    quadVertices[vertexIndex].normalX = normal.x;
    quadVertices[vertexIndex].normalY = normal.y;
    quadVertices[vertexIndex].normalZ = normal.z;
  }
}

void MeshBuilder::addBox(const float centerX, const float centerY, const float centerZ, const float sizeX, const float sizeY,
                         const float sizeZ, const float yawRadians) {
  const float halfX = sizeX / 2.0F;
  const float halfY = sizeY / 2.0F;
  const float halfZ = sizeZ / 2.0F;
  const auto corner = [&](const float localX, const float localY, const float localZ) {
    const std::pair<float, float> rotated = rotatedPoint(centerX, centerZ, localX, localZ, yawRadians);
    return Vertex{rotated.first, centerY + localY, rotated.second, 0.0F, 1.0F, 0.0F, 0.0F, 0.0F};
  };
  // Six faces, wound outward.
  addQuad(corner(-halfX, halfY, -halfZ), corner(-halfX, halfY, halfZ), corner(halfX, halfY, halfZ), corner(halfX, halfY, -halfZ)); // top
  addQuad(corner(-halfX, -halfY, halfZ), corner(-halfX, -halfY, -halfZ), corner(halfX, -halfY, -halfZ),
          corner(halfX, -halfY, halfZ)); // bottom
  addQuad(corner(-halfX, -halfY, halfZ), corner(-halfX, halfY, halfZ), corner(halfX, halfY, halfZ),
          corner(halfX, -halfY, halfZ)); // south (+Z)
  addQuad(corner(halfX, -halfY, -halfZ), corner(halfX, halfY, -halfZ), corner(-halfX, halfY, -halfZ),
          corner(-halfX, -halfY, -halfZ)); // north (-Z)
  addQuad(corner(halfX, -halfY, halfZ), corner(halfX, halfY, halfZ), corner(halfX, halfY, -halfZ),
          corner(halfX, -halfY, -halfZ)); // east (+X)
  addQuad(corner(-halfX, -halfY, -halfZ), corner(-halfX, halfY, -halfZ), corner(-halfX, halfY, halfZ),
          corner(-halfX, -halfY, halfZ)); // west (-X)
}

void MeshBuilder::addCylinder(const float centerX, const float baseY, const float centerZ, const float radius, const float height,
                              const int sideCount) {
  const auto rimPoint = [&](const int sideIndex, const float y) {
    const float angleRadians = static_cast<float>(sideIndex) * 2.0F * 3.141592653589793F / static_cast<float>(sideCount);
    return Vertex{centerX + std::cos(angleRadians) * radius, y, centerZ + std::sin(angleRadians) * radius, 0.0F, 1.0F, 0.0F, 0.0F, 0.0F};
  };
  for (int sideIndex = 0; sideIndex < sideCount; ++sideIndex) {
    addQuad(rimPoint(sideIndex, baseY), rimPoint(sideIndex + 1, baseY), rimPoint(sideIndex + 1, baseY + height),
            rimPoint(sideIndex, baseY + height));
    // Top cap fan as a quad with coincident center handled by a degenerate triangle pair.
    const uint32_t baseIndex = static_cast<uint32_t>(vertices_.size());
    const Vertex centerVertex{centerX, baseY + height, centerZ, 0.0F, 1.0F, 0.0F, 0.0F, 0.0F};
    vertices_.push_back(centerVertex);
    vertices_.push_back(rimPoint(sideIndex, baseY + height));
    vertices_.push_back(rimPoint(sideIndex + 1, baseY + height));
    addTriangleIndices(baseIndex, baseIndex + 1, baseIndex + 2);
  }
}

void MeshBuilder::addSphere(const float centerX, const float centerY, const float centerZ, const float radiusX, const float radiusY,
                            const float radiusZ, const int longitudeSegments, const int latitudeSegments) {
  const auto spherePoint = [&](const int longitudeIndex, const int latitudeIndex) {
    const float longitudeRadians = static_cast<float>(longitudeIndex) * 2.0F * 3.141592653589793F / static_cast<float>(longitudeSegments);
    const float latitudeRadians =
        -3.141592653589793F / 2.0F + static_cast<float>(latitudeIndex) * 3.141592653589793F / static_cast<float>(latitudeSegments);
    return Vertex{centerX + std::cos(latitudeRadians) * std::cos(longitudeRadians) * radiusX,
                  centerY + std::sin(latitudeRadians) * radiusY,
                  centerZ + std::cos(latitudeRadians) * std::sin(longitudeRadians) * radiusZ,
                  0.0F,
                  1.0F,
                  0.0F,
                  0.0F,
                  0.0F};
  };
  for (int latitudeIndex = 0; latitudeIndex < latitudeSegments; ++latitudeIndex) {
    for (int longitudeIndex = 0; longitudeIndex < longitudeSegments; ++longitudeIndex) {
      addQuad(spherePoint(longitudeIndex, latitudeIndex), spherePoint(longitudeIndex, latitudeIndex + 1),
              spherePoint(longitudeIndex + 1, latitudeIndex + 1), spherePoint(longitudeIndex + 1, latitudeIndex));
    }
  }
}

void MeshBuilder::addFrustum(const float centerX, const float baseY, const float centerZ, const float bottomHalfSize,
                             const float topHalfSize, const float height) {
  const auto cornerAt = [&](const float halfSize, const float y, const float signX, const float signZ) {
    return Vertex{centerX + signX * halfSize, y, centerZ + signZ * halfSize, 0.0F, 1.0F, 0.0F, 0.0F, 0.0F};
  };
  addQuad(cornerAt(bottomHalfSize, baseY, -1.0F, 1.0F), cornerAt(topHalfSize, baseY + height, -1.0F, 1.0F),
          cornerAt(topHalfSize, baseY + height, 1.0F, 1.0F), cornerAt(bottomHalfSize, baseY, 1.0F, 1.0F));
  addQuad(cornerAt(bottomHalfSize, baseY, 1.0F, -1.0F), cornerAt(topHalfSize, baseY + height, 1.0F, -1.0F),
          cornerAt(topHalfSize, baseY + height, -1.0F, -1.0F), cornerAt(bottomHalfSize, baseY, -1.0F, -1.0F));
  addQuad(cornerAt(bottomHalfSize, baseY, 1.0F, 1.0F), cornerAt(topHalfSize, baseY + height, 1.0F, 1.0F),
          cornerAt(topHalfSize, baseY + height, 1.0F, -1.0F), cornerAt(bottomHalfSize, baseY, 1.0F, -1.0F));
  addQuad(cornerAt(bottomHalfSize, baseY, -1.0F, -1.0F), cornerAt(topHalfSize, baseY + height, -1.0F, -1.0F),
          cornerAt(topHalfSize, baseY + height, -1.0F, 1.0F), cornerAt(bottomHalfSize, baseY, -1.0F, 1.0F));
  addQuad(cornerAt(topHalfSize, baseY + height, -1.0F, -1.0F), cornerAt(topHalfSize, baseY + height, 1.0F, -1.0F),
          cornerAt(topHalfSize, baseY + height, 1.0F, 1.0F), cornerAt(topHalfSize, baseY + height, -1.0F, 1.0F));
}

utils::Entity MeshBuilder::buildRenderable(Engine& engine, MaterialInstance& materialInstance,
                                           std::vector<VertexBuffer*>& ownedVertexBuffers,
                                           std::vector<IndexBuffer*>& ownedIndexBuffers) const {
  const utils::Entity entity = utils::EntityManager::get().create();
  if (isEmpty()) {
    return entity;
  }
  // Filament encodes the normal (with an arbitrary tangent) as a TANGENTS quaternion.
  const auto tangentQuaternionForNormal = [](const math::float3& normal) {
    const math::float3 referenceAxis = std::abs(normal.y) < 0.9F ? math::float3{0.0F, 1.0F, 0.0F} : math::float3{1.0F, 0.0F, 0.0F};
    const math::float3 tangentAxis = normalizeOf(crossOf(normal, referenceAxis));
    const math::float3 bitangentAxis = crossOf(normal, tangentAxis);
    // Rotation matrix with columns (tangent, bitangent, normal), converted to a quaternion.
    const float trace = tangentAxis.x + bitangentAxis.y + normal.z;
    math::float4 quaternion;
    if (trace > 0.0F) {
      const float scale = std::sqrt(trace + 1.0F) * 2.0F;
      quaternion = math::float4{(bitangentAxis.z - normal.y) / scale, (normal.x - tangentAxis.z) / scale,
                                (tangentAxis.y - bitangentAxis.x) / scale, 0.25F * scale};
    } else if (tangentAxis.x > bitangentAxis.y && tangentAxis.x > normal.z) {
      const float scale = std::sqrt(1.0F + tangentAxis.x - bitangentAxis.y - normal.z) * 2.0F;
      quaternion = math::float4{0.25F * scale, (tangentAxis.y + bitangentAxis.x) / scale, (normal.x + tangentAxis.z) / scale,
                                (bitangentAxis.z - normal.y) / scale};
    } else if (bitangentAxis.y > normal.z) {
      const float scale = std::sqrt(1.0F + bitangentAxis.y - tangentAxis.x - normal.z) * 2.0F;
      quaternion = math::float4{(tangentAxis.y + bitangentAxis.x) / scale, 0.25F * scale, (bitangentAxis.z + normal.y) / scale,
                                (normal.x - tangentAxis.z) / scale};
    } else {
      const float scale = std::sqrt(1.0F + normal.z - tangentAxis.x - bitangentAxis.y) * 2.0F;
      quaternion = math::float4{(normal.x + tangentAxis.z) / scale, (bitangentAxis.z + normal.y) / scale, 0.25F * scale,
                                (tangentAxis.y - bitangentAxis.x) / scale};
    }
    return normalizeOf(quaternion);
  };
  // shortcut: Filament takes ownership of the raw arrays through the BufferDescriptor callback, so the copy is heap-owned
  // and released by Filament itself; upgrade to BufferObject uploads if frame-time profiling ever flags this path.
  auto vertexData = std::make_unique<GpuVertex[]>(vertices_.size());
  for (std::size_t vertexIndex = 0; vertexIndex < vertices_.size(); ++vertexIndex) {
    const Vertex& vertex = vertices_[vertexIndex];
    const math::float4 tangentQuaternion = tangentQuaternionForNormal(math::float3{vertex.normalX, vertex.normalY, vertex.normalZ});
    vertexData[vertexIndex] =
        GpuVertex{vertex.x,   vertex.y,  vertex.z, tangentQuaternion.x, tangentQuaternion.y, tangentQuaternion.z, tangentQuaternion.w,
                  vertex.uvX, vertex.uvY};
  }
  auto* vertexBuffer =
      VertexBuffer::Builder()
          .bufferCount(1)
          .vertexCount(static_cast<uint32_t>(vertices_.size()))
          .attribute(VertexAttribute::POSITION, 0, VertexBuffer::AttributeType::FLOAT3, 0, static_cast<uint8_t>(sizeof(GpuVertex)))
          .attribute(VertexAttribute::TANGENTS, 0, VertexBuffer::AttributeType::FLOAT4,
                     static_cast<uint32_t>(offsetof(GpuVertex, tangentX)), static_cast<uint8_t>(sizeof(GpuVertex)))
          .attribute(VertexAttribute::UV0, 0, VertexBuffer::AttributeType::FLOAT2, static_cast<uint32_t>(offsetof(GpuVertex, uvX)),
                     static_cast<uint8_t>(sizeof(GpuVertex)))
          .build(engine);
  vertexBuffer->setBufferAt(engine, 0,
                            VertexBuffer::BufferDescriptor(
                                vertexData.release(), vertices_.size() * sizeof(GpuVertex),
                                [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                  std::unique_ptr<GpuVertex[]>{static_cast<GpuVertex*>(bufferData)}.reset();
                                },
                                nullptr));
  ownedVertexBuffers.push_back(vertexBuffer);

  auto indexData = std::make_unique<uint32_t[]>(indices_.size());
  std::copy(indices_.begin(), indices_.end(), indexData.get());
  auto* indexBuffer =
      IndexBuffer::Builder().indexCount(static_cast<uint32_t>(indices_.size())).bufferType(IndexBuffer::IndexType::UINT).build(engine);
  indexBuffer->setBuffer(engine, IndexBuffer::BufferDescriptor(
                                     indexData.release(), indices_.size() * sizeof(uint32_t),
                                     [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                       std::unique_ptr<uint32_t[]>{static_cast<uint32_t*>(bufferData)}.reset();
                                     },
                                     nullptr));
  ownedIndexBuffers.push_back(indexBuffer);

  math::float3 boxMinimum{vertices_.front().x, vertices_.front().y, vertices_.front().z};
  math::float3 boxMaximum = boxMinimum;
  for (const Vertex& vertex : vertices_) {
    boxMinimum.x = std::min(boxMinimum.x, vertex.x);
    boxMinimum.y = std::min(boxMinimum.y, vertex.y);
    boxMinimum.z = std::min(boxMinimum.z, vertex.z);
    boxMaximum.x = std::max(boxMaximum.x, vertex.x);
    boxMaximum.y = std::max(boxMaximum.y, vertex.y);
    boxMaximum.z = std::max(boxMaximum.z, vertex.z);
  }
  Box boundingBox;
  boundingBox.set(boxMinimum, boxMaximum);
  const RenderableManager::Builder::Result buildResult =
      RenderableManager::Builder(1)
          .boundingBox(boundingBox)
          .material(0, &materialInstance)
          .geometry(0, RenderableManager::PrimitiveType::TRIANGLES, vertexBuffer, indexBuffer, 0, static_cast<uint32_t>(indices_.size()))
          .build(engine, entity);
  if (buildResult != RenderableManager::Builder::Result::Success) {
    std::fprintf(stderr, "MeshBuilder: falha ao criar renderable (%d vértices)\n", static_cast<int>(buildResult));
  }
  return entity;
}

} // namespace vehiclecraft::render
