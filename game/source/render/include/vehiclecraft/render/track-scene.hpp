#pragma once

#include <cstdint>
#include <filesystem>
#include <vector>

// World headers first: Filament's utils/debug.h defines an `assert_invariant` macro that would break nlohmann/json.
#include "vehiclecraft/world/circuit-contract.hpp"

#include <filament/Engine.h>
#include <filament/IndexBuffer.h>
#include <filament/Material.h>
#include <filament/MaterialInstance.h>
#include <filament/Scene.h>
#include <filament/Texture.h>
#include <filament/VertexBuffer.h>
#include <utils/Entity.h>

namespace vehiclecraft::render {

// Everything the static track scene owns, destroyed in bulk by destroy().
struct TrackSceneResources {
  filament::Material* litMaterial = nullptr;
  filament::Texture* asphaltTexture = nullptr;
  std::vector<filament::MaterialInstance*> materialInstances;
  std::vector<utils::Entity> entities;
  std::vector<filament::VertexBuffer*> vertexBuffers;
  std::vector<filament::IndexBuffer*> indexBuffers;
  uint64_t primitiveCount = 0;
  uint64_t triangleCount = 0;
  uint64_t vertexBufferBytes = 0;
  uint64_t indexBufferBytes = 0;
  uint64_t textureBytes = 0;
  uint64_t materialCount = 0;
  float textureAnisotropy = 1.0F;

  void destroy(filament::Engine& engine);
};

// Builds the road, kerbs, walls, scenery and the Pirulito obelisk from the circuit contract, and adds them to the scene.
TrackSceneResources buildTrackScene(filament::Engine& engine, filament::Scene& scene, const world::CircuitDefinition& circuit,
                                    const std::filesystem::path& materialsDirectory, float textureAnisotropy = 1.0F);

// Re-binds the track texture sampler with a new anisotropy level without rebuilding the meshes.
void applyTrackTextureAnisotropy(TrackSceneResources& resources, float anisotropy);

} // namespace vehiclecraft::render
