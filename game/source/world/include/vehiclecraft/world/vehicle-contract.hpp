#pragma once

#include <expected>
#include <filesystem>
#include <optional>
#include <string>
#include <vector>

#include <nlohmann/json.hpp>

#include "vehiclecraft/sim/vehicle-physics.hpp"
#include "vehiclecraft/world/contract-error.hpp"

namespace vehiclecraft::world {

struct LightChannelDefinition {
  std::string identifier;
  std::vector<std::string> partIdentifiers;
  bool isDefaultOn = false;
};

struct ModuleVersionDefinition {
  std::string moduleIdentifier;
  int version = 0;
};

// One exported car of the studio (`vehiclecraft.vehicle` version 1), validated at the border.
struct VehicleDefinition {
  std::string identifier;
  std::string displayName;
  std::string glbFileName;
  std::optional<sim::VehiclePhysicsSummary> physicsSummary;
  // Cylinder count read from the recipe's `powertrain.engineLayout` (e.g. "i6" → 6), when the exported recipe carries
  // one; nothing when it does not. Only the procedural engine sound uses it (the physics summary has no such field).
  std::optional<int> engineCylinderCount;
  std::array<double, 3> boundsMinimum{0.0, 0.0, 0.0};
  std::array<double, 3> boundsMaximum{0.0, 0.0, 0.0};
  std::array<double, 3> dimensions{0.0, 0.0, 0.0};
  std::string pivotMode;
  sim::ForwardAxisKind forwardAxis = sim::ForwardAxisKind::PositiveZ;
  std::vector<sim::PivotSummary> pivots;
  std::vector<LightChannelDefinition> lightChannels;
  std::vector<std::array<double, 3>> groundContacts;
  std::vector<ModuleVersionDefinition> modules;

  // Geometry view for the simulation (the physics pointer refers to this definition: keep the definition unmoved).
  sim::VehicleGeometryMetadata geometryMetadata() const;
};

std::expected<VehicleDefinition, ContractError> loadVehicleContract(const nlohmann::json& document);
std::expected<VehicleDefinition, ContractError> loadVehicleContractFile(const std::filesystem::path& filePath);

} // namespace vehiclecraft::world
