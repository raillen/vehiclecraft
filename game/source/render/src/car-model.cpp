#include "vehiclecraft/render/car-model.hpp"

#include <algorithm>
#include <vector>

#include <filament/RenderableManager.h>
#include <filament/Scene.h>
#include <filament/TransformManager.h>
#include <gltfio/ResourceLoader.h>
#include <gltfio/TextureProvider.h>
#include <gltfio/materials/uberarchive.h>
#include <math/quat.h>
#include <utils/EntityManager.h>

#include "vehiclecraft/sim/drive-physics.hpp"

namespace vehiclecraft::render {
namespace {

using namespace filament;

math::float3 translationOf(const math::mat4f& transform) {
  return math::float3{transform[3].x, transform[3].y, transform[3].z};
}

math::quatf quaternionOf(const sim::CarPose& pose) {
  return math::quatf{static_cast<float>(pose.quaternionXyzw[3]), static_cast<float>(pose.quaternionXyzw[0]),
                     static_cast<float>(pose.quaternionXyzw[1]), static_cast<float>(pose.quaternionXyzw[2])};
}

math::quatf tiltInverseOf(const sim::CarPose& pose) {
  return math::quatf{static_cast<float>(pose.tiltInverseQuaternionXyzw[3]), static_cast<float>(pose.tiltInverseQuaternionXyzw[0]),
                     static_cast<float>(pose.tiltInverseQuaternionXyzw[1]), static_cast<float>(pose.tiltInverseQuaternionXyzw[2])};
}

math::mat4f axisAngleMatrix(const math::float3& axis, const float angleRadians) {
  const float axisLength = std::sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
  if (axisLength <= 0.0F) {
    return math::mat4f{};
  }
  const math::float3 unitAxis = axis / axisLength;
  const float cosine = std::cos(angleRadians);
  const float sine = std::sin(angleRadians);
  const float oneMinusCosine = 1.0F - cosine;
  const float x = unitAxis.x;
  const float y = unitAxis.y;
  const float z = unitAxis.z;
  math::mat4f rotationMatrix;
  rotationMatrix[0] =
      math::float4{cosine + x * x * oneMinusCosine, y * x * oneMinusCosine + z * sine, z * x * oneMinusCosine - y * sine, 0.0F};
  rotationMatrix[1] =
      math::float4{x * y * oneMinusCosine - z * sine, cosine + y * y * oneMinusCosine, z * y * oneMinusCosine + x * sine, 0.0F};
  rotationMatrix[2] =
      math::float4{x * z * oneMinusCosine + y * sine, y * z * oneMinusCosine - x * sine, cosine + z * z * oneMinusCosine, 0.0F};
  rotationMatrix[3] = math::float4{0.0F, 0.0F, 0.0F, 1.0F};
  return rotationMatrix;
}

uint64_t countDistinctMaterialInstances(Engine& engine, const gltfio::FilamentAsset& asset) {
  const RenderableManager& renderableManager = engine.getRenderableManager();
  std::vector<const MaterialInstance*> instances;
  const utils::Entity* renderables = asset.getRenderableEntities();
  for (std::size_t entityIndex = 0; entityIndex < asset.getRenderableEntityCount(); ++entityIndex) {
    const RenderableManager::Instance instance = renderableManager.getInstance(renderables[entityIndex]);
    for (std::size_t primitiveIndex = 0; primitiveIndex < renderableManager.getPrimitiveCount(instance); ++primitiveIndex) {
      const MaterialInstance* materialInstance = renderableManager.getMaterialInstanceAt(instance, primitiveIndex);
      if (materialInstance != nullptr) {
        instances.push_back(materialInstance);
      }
    }
  }
  std::sort(instances.begin(), instances.end());
  instances.erase(std::unique(instances.begin(), instances.end()), instances.end());
  return static_cast<uint64_t>(instances.size());
}

} // namespace

CarModel::~CarModel() = default;

std::expected<std::unique_ptr<CarModel>, std::string> CarModel::load(Engine& engine, const std::vector<uint8_t>& glbBytes) {
  auto carModel = std::make_unique<CarModel>();
  carModel->materialProvider_.reset(gltfio::createUbershaderProvider(&engine, UBERARCHIVE_DEFAULT_DATA, UBERARCHIVE_DEFAULT_SIZE));
  carModel->nameComponentManager_ = std::make_unique<utils::NameComponentManager>(utils::EntityManager::get());
  carModel->assetLoader_ = gltfio::AssetLoader::create({&engine, carModel->materialProvider_.get(), carModel->nameComponentManager_.get()});
  if (carModel->assetLoader_ == nullptr) {
    return std::unexpected(std::string("não foi possível criar o carregador GLB"));
  }
  carModel->asset_ = carModel->assetLoader_->createAsset(glbBytes.data(), static_cast<uint32_t>(glbBytes.size()));
  if (carModel->asset_ == nullptr) {
    return std::unexpected(std::string("o arquivo GLB é inválido ou não pôde ser lido"));
  }
  gltfio::ResourceConfiguration resourceConfig;
  resourceConfig.engine = &engine;
  resourceConfig.normalizeSkinningWeights = false;
  gltfio::ResourceLoader resourceLoader(resourceConfig);
  carModel->textureProvider_.reset(gltfio::createStbProvider(&engine));
  resourceLoader.addTextureProvider("image/png", carModel->textureProvider_.get());
  resourceLoader.addTextureProvider("image/jpeg", carModel->textureProvider_.get());
  resourceLoader.loadResources(carModel->asset_);
  carModel->asset_->releaseSourceData();
  auto statsResult = extractGlbRenderStats(glbBytes);
  if (!statsResult) {
    return std::unexpected(statsResult.error());
  }
  carModel->renderStats_ = *statsResult;
  carModel->materialInstanceCount_ = countDistinctMaterialInstances(engine, *carModel->asset_);
  return carModel;
}

void CarModel::addToScene(Scene& scene) {
  if (asset_ != nullptr) {
    scene.addEntities(asset_->getEntities(), asset_->getEntityCount());
  }
}

void CarModel::destroyAssets() {
  if (assetLoader_ != nullptr && asset_ != nullptr) {
    assetLoader_->destroyAsset(asset_);
    asset_ = nullptr;
  }
  if (assetLoader_ != nullptr) {
    gltfio::AssetLoader::destroy(&assetLoader_);
    assetLoader_ = nullptr;
  }
  if (materialProvider_ != nullptr) {
    materialProvider_->destroyMaterials();
    materialProvider_.reset();
  }
  textureProvider_.reset();
  nameComponentManager_.reset();
}

void CarModel::removeFromScene(Scene& scene) {
  if (asset_ != nullptr) {
    scene.removeEntities(asset_->getEntities(), asset_->getEntityCount());
  }
}

void CarModel::applyPose(Engine& engine, const sim::CarPose& pose, const world::VehicleDefinition& vehicle) {
  if (asset_ == nullptr) {
    return;
  }
  TransformManager& transformManager = engine.getTransformManager();
  const utils::Entity rootEntity = asset_->getRoot();
  const math::mat4f rootTransform =
      math::mat4f::translation(math::float3{static_cast<float>(pose.positionMeters[0]), static_cast<float>(pose.positionMeters[1]),
                                            static_cast<float>(pose.positionMeters[2])}) *
      math::mat4f(quaternionOf(pose));
  transformManager.setTransform(transformManager.getInstance(rootEntity), rootTransform);

  // Resolve pivot entities once (by the named nodes of the GLB), capturing their rest transforms.
  if (wheelPivots_.empty()) {
    for (const sim::PivotSummary& pivot : vehicle.pivots) {
      if (pivot.role != "wheel-spin" && pivot.role != "wheel-steer") {
        continue;
      }
      const utils::Entity pivotEntity = asset_->getFirstEntityByName(pivot.identifier.c_str());
      if (pivotEntity.isNull()) {
        continue;
      }
      WheelPivotNodes nodes;
      nodes.pivotIdentifier = pivot.identifier;
      nodes.entity = pivotEntity;
      nodes.restLocalTransform = transformManager.getTransform(transformManager.getInstance(pivotEntity));
      nodes.isTopLevel = !pivot.parentPivotIdentifier.has_value();
      wheelPivots_.push_back(nodes);
    }
    for (const world::LightChannelDefinition& channel : vehicle.lightChannels) {
      if (channel.identifier != "brake") {
        continue;
      }
      for (const std::string& partIdentifier : channel.partIdentifiers) {
        const utils::Entity partEntity = asset_->getFirstEntityByName(partIdentifier.c_str());
        if (partEntity.isNull()) {
          continue;
        }
        BrakeLightNode node;
        node.entity = partEntity;
        node.restLocalTransform = transformManager.getTransform(transformManager.getInstance(partEntity));
        node.restTranslation = translationOf(node.restLocalTransform);
        brakeLightNodes_.push_back(node);
      }
    }
  }

  const math::quatf tiltInverse = tiltInverseOf(pose);
  const math::float3 springPivot{static_cast<float>(pose.springPivotMeters[0]), static_cast<float>(pose.springPivotMeters[1]),
                                 static_cast<float>(pose.springPivotMeters[2])};
  // Left of the car in asset axes, and the body center, to tell the left wheel pivot from the right one.
  const std::array<double, 2> forward = sim::forwardVectorOf(vehicle.forwardAxis);
  const float leftX = static_cast<float>(forward[1]);
  const float leftZ = static_cast<float>(-forward[0]);
  const float centerX = static_cast<float>((vehicle.boundsMinimum[0] + vehicle.boundsMaximum[0]) / 2.0);
  const float centerZ = static_cast<float>((vehicle.boundsMinimum[2] + vehicle.boundsMaximum[2]) / 2.0);
  for (const WheelPivotNodes& nodes : wheelPivots_) {
    const auto foundPivot = std::ranges::find_if(
        vehicle.pivots, [&nodes](const sim::PivotSummary& candidate) { return candidate.identifier == nodes.pivotIdentifier; });
    const sim::PivotSummary* pivot = foundPivot == vehicle.pivots.end() ? nullptr : &*foundPivot;
    if (pivot == nullptr) {
      continue;
    }
    float angleRadians = 0.0F;
    if (pivot->role == "wheel-spin") {
      const float wheelRadius = std::max(0.05F, static_cast<float>(pivot->origin[1] - vehicle.boundsMinimum[1]));
      angleRadians = static_cast<float>(pose.wheelTravelRadians) / wheelRadius;
    } else {
      const float offsetX = static_cast<float>(pivot->origin[0]) - centerX;
      const float offsetZ = static_cast<float>(pivot->origin[2]) - centerZ;
      const bool isLeftWheel = offsetX * leftX + offsetZ * leftZ > 0.0F;
      const double wheelSteerRadians = isLeftWheel ? pose.steerAngleLeftRadians : pose.steerAngleRightRadians;
      float steerDegrees = static_cast<float>(wheelSteerRadians) * 57.29577951308232F;
      steerDegrees = std::clamp(steerDegrees, static_cast<float>(pivot->limits[0]), static_cast<float>(pivot->limits[1]));
      angleRadians = steerDegrees * 0.017453292519943295F;
    }
    const math::float3 pivotAxis{static_cast<float>(pivot->axis[0]), static_cast<float>(pivot->axis[1]),
                                 static_cast<float>(pivot->axis[2])};
    math::mat4f localTransform;
    if (nodes.isTopLevel) {
      // The wheels stay level with the ground while the body tilts (ADR-29): counter-rotate about the spring pivot.
      const math::float3 restTranslation = translationOf(nodes.restLocalTransform);
      const math::float3 rotatedOffset = tiltInverse * (restTranslation - springPivot);
      const math::float3 adjustedTranslation = rotatedOffset + springPivot;
      localTransform = math::mat4f::translation(adjustedTranslation) * math::mat4f(tiltInverse) * axisAngleMatrix(pivotAxis, angleRadians);
    } else {
      localTransform = nodes.restLocalTransform * axisAngleMatrix(pivotAxis, angleRadians);
    }
    transformManager.setTransform(transformManager.getInstance(nodes.entity), localTransform);
  }

  if (pose.isBrakeLightOn != isBrakeLightOn_) {
    isBrakeLightOn_ = pose.isBrakeLightOn;
    for (const BrakeLightNode& node : brakeLightNodes_) {
      math::mat4f nodeTransform = node.restLocalTransform;
      if (isBrakeLightOn_) {
        // The exporter writes switched-off lights with a zero scale; turning them on restores unit scale at the same place.
        nodeTransform = math::mat4f::translation(node.restTranslation);
      }
      transformManager.setTransform(transformManager.getInstance(node.entity), nodeTransform);
    }
  }
}

} // namespace vehiclecraft::render
