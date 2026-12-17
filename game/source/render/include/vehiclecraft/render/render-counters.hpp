#pragma once

#include <cstdint>
#include <expected>
#include <string>
#include <vector>

namespace vehiclecraft::render {

// Shared scene texture dimensions: the render engine creates them and the counter derivation reads them.
inline constexpr uint32_t kSkyCubemapFaceSizePixels = 64;
inline constexpr uint64_t kSkyCubemapFaceCount = 6;
inline constexpr uint32_t kTrackAsphaltTextureSizePixels = 256;
inline constexpr uint64_t kRgbaBytesPerPixel = 4;

enum class CounterMethod { Derived, Measured };

// Scene data used to derive the render counters. Filament 1.82 exposes no public draw-call,
// triangle, shadow-pass or texture-memory counter; View::getVisibleRenderableCount() is measured.
struct RenderSceneStats {
  uint64_t carPrimitiveCount = 0;
  uint64_t carTriangleCount = 0;
  uint64_t carVertexBufferBytes = 0;
  uint64_t carIndexBufferBytes = 0;
  uint64_t carTextureBytes = 0;
  uint64_t carMaterialCount = 0;
  uint64_t carMaterialInstanceCount = 0;
  uint64_t trackPrimitiveCount = 0;
  uint64_t trackTriangleCount = 0;
  uint64_t trackVertexBufferBytes = 0;
  uint64_t trackIndexBufferBytes = 0;
  uint64_t trackTextureBytes = 0;
  uint64_t trackMaterialCount = 0;
  uint64_t trackMaterialInstanceCount = 0;
  uint64_t skyTextureBytes = 0;
  uint64_t shadowCastingLightCount = 0;
  uint64_t shadowCascadeCount = 1;
  int visibleRenderableCount = -1;
};

struct CounterMetric {
  double value = 0.0;
  CounterMethod method = CounterMethod::Derived;
};

struct RenderCounters {
  CounterMetric drawCalls;
  CounterMetric triangles;
  CounterMetric textureMegabytes;
  CounterMetric bufferMegabytes;
  CounterMetric shadowPasses;
  CounterMetric materials;
  CounterMetric materialInstances;
  CounterMetric visibleRenderables;
};

// Derived formulas (documented in docs/game/README.md):
// draw_calls = primitives x (1 + shadow_passes); triangles = track + instanced car triangles;
// MB = bytes / 1048576 (base-level RGBA8 textures and source attribute/index bytes);
// shadow_passes = shadow-casting lights x active cascades; materials/instances = track + car.
RenderCounters deriveRenderCounters(const RenderSceneStats& stats);

// Metric identifier in the benchmark JSON: "medido" or "derivado".
const char* counterMethodName(CounterMethod method);

struct GlbRenderStats {
  uint64_t primitiveCount = 0;
  uint64_t triangleCount = 0;
  uint64_t vertexBufferBytes = 0;
  uint64_t indexBufferBytes = 0;
  uint64_t textureBytes = 0;
  uint64_t materialCount = 0;
};

// Reads the JSON chunk of a GLB (meshes/accessors/nodes/images). Returns a Portuguese error on malformed input.
std::expected<GlbRenderStats, std::string> extractGlbRenderStats(const std::vector<uint8_t>& glbBytes);

} // namespace vehiclecraft::render
