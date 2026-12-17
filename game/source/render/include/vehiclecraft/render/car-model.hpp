#pragma once

#include <cstdint>
#include <expected>
#include <string>
#include <vector>

// World headers first: Filament's utils/debug.h defines an `assert_invariant` macro that would break nlohmann/json.
#include "vehiclecraft/render/render-counters.hpp"
#include "vehiclecraft/sim/car-pose.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

#include <filament/Engine.h>
#include <gltfio/AssetLoader.h>
#include <gltfio/MaterialProvider.h>
#include <gltfio/TextureProvider.h>
#include <math/mat4.h>
#include <utils/Entity.h>
#include <utils/NameComponentManager.h>

namespace vehiclecraft::render {

// One studio GLB (gltfio + ubershader), with its wheel pivots and brake-light nodes resolved by name.
class CarModel {
public:
  CarModel() = default;
  ~CarModel();

  CarModel(const CarModel&) = delete;
  CarModel& operator=(const CarModel&) = delete;

  static std::expected<std::unique_ptr<CarModel>, std::string> load(filament::Engine& engine, const std::vector<uint8_t>& glbBytes);

  void addToScene(filament::Scene& scene);
  void removeFromScene(filament::Scene& scene);

  // Frees the gltfio asset, loader, providers and name manager (the caller removed the entities from the scene first).
  void destroyAssets();

  // Sets the root transform and the wheel pivot rotations from the posed state.
  void applyPose(filament::Engine& engine, const sim::CarPose& pose, const world::VehicleDefinition& vehicle);

  [[nodiscard]] const GlbRenderStats& renderStats() const {
    return renderStats_;
  }

  // Distinct Filament material instances assigned to the loaded renderables, read from RenderableManager.
  [[nodiscard]] uint64_t materialInstanceCount() const {
    return materialInstanceCount_;
  }

private:
  struct WheelPivotNodes {
    std::string pivotIdentifier;
    utils::Entity entity;
    filament::math::mat4f restLocalTransform;
    bool isTopLevel = true;
  };
  struct BrakeLightNode {
    utils::Entity entity;
    filament::math::mat4f restLocalTransform;
    filament::math::float3 restTranslation;
  };

  filament::gltfio::AssetLoader* assetLoader_ = nullptr;
  std::unique_ptr<filament::gltfio::MaterialProvider> materialProvider_;
  std::unique_ptr<filament::gltfio::TextureProvider> textureProvider_;
  std::unique_ptr<utils::NameComponentManager> nameComponentManager_;
  filament::gltfio::FilamentAsset* asset_ = nullptr;
  std::vector<WheelPivotNodes> wheelPivots_;
  std::vector<BrakeLightNode> brakeLightNodes_;
  GlbRenderStats renderStats_;
  uint64_t materialInstanceCount_ = 0;
  bool isBrakeLightOn_ = false;
};

} // namespace vehiclecraft::render
