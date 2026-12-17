#pragma once

#include <algorithm>
#include <cstdint>
#include <iterator>
#include <vector>

#include <filament/Engine.h>
#include <filament/MaterialInstance.h>
#include <utils/Entity.h>

namespace vehiclecraft::render {

// CPU-side triangle accumulator for the static track scenery. Normals are flat per face (computed from the winding),
// which reads well for ribbons, walls and boxes and keeps the builder small.
class MeshBuilder {
public:
  struct Vertex {
    float x = 0.0F;
    float y = 0.0F;
    float z = 0.0F;
    float normalX = 0.0F;
    float normalY = 1.0F;
    float normalZ = 0.0F;
    float uvX = 0.0F;
    float uvY = 0.0F;
  };

  void addVertex(const Vertex& vertex) {
    vertices_.push_back(vertex);
  }

  // Adds one indexed triangle from three already-emitted vertex indices (normals untouched).
  void addTriangleIndices(const uint32_t firstIndex, const uint32_t secondIndex, const uint32_t thirdIndex) {
    indices_.push_back(firstIndex);
    indices_.push_back(secondIndex);
    indices_.push_back(thirdIndex);
  }

  // Adds a quad (two triangles) computing a flat normal from the winding.
  void addQuad(const Vertex& first, const Vertex& second, const Vertex& third, const Vertex& fourth) {
    const uint32_t baseIndex = static_cast<uint32_t>(vertices_.size());
    Vertex quadVertices[4] = {first, second, third, fourth};
    computeFlatNormalForQuad(quadVertices);
    std::copy(std::begin(quadVertices), std::end(quadVertices), std::back_inserter(vertices_));
    addTriangleIndices(baseIndex, baseIndex + 1, baseIndex + 2);
    addTriangleIndices(baseIndex, baseIndex + 2, baseIndex + 3);
  }

  // Adds an axis-aligned box (optionally yawed about its center) with flat normals.
  void addBox(float centerX, float centerY, float centerZ, float sizeX, float sizeY, float sizeZ, float yawRadians = 0.0F);
  // Adds a vertical cylinder with caps, flat normals.
  void addCylinder(float centerX, float baseY, float centerZ, float radius, float height, int sideCount = 10);
  // Adds a low-poly sphere (full UV sphere, flat normals).
  void addSphere(float centerX, float centerY, float centerZ, float radiusX, float radiusY, float radiusZ, int longitudeSegments = 8,
                 int latitudeSegments = 6);
  // Adds a tapered box (frustum) open at the bottom, for the obelisk shaft.
  void addFrustum(float centerX, float baseY, float centerZ, float bottomHalfSize, float topHalfSize, float height);

  [[nodiscard]] bool isEmpty() const {
    return indices_.empty();
  }
  [[nodiscard]] const std::vector<Vertex>& vertices() const {
    return vertices_;
  }
  [[nodiscard]] const std::vector<uint32_t>& indices() const {
    return indices_;
  }
  [[nodiscard]] std::size_t vertexBufferBytes() const;
  [[nodiscard]] std::size_t indexBufferBytes() const {
    return indices_.size() * sizeof(uint32_t);
  }

  // Builds a renderable entity with one primitive from this geometry. Caller owns the entity and the buffers:
  // the returned entity gets its material instance; buffers are tracked by the caller for destruction.
  utils::Entity buildRenderable(filament::Engine& engine, filament::MaterialInstance& materialInstance,
                                std::vector<filament::VertexBuffer*>& ownedVertexBuffers,
                                std::vector<filament::IndexBuffer*>& ownedIndexBuffers) const;

private:
  static void computeFlatNormalForQuad(Vertex* quadVertices);
  std::vector<Vertex> vertices_;
  std::vector<uint32_t> indices_;
};

} // namespace vehiclecraft::render
