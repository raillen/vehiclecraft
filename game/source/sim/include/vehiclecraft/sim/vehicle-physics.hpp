#pragma once

#include <array>
#include <optional>
#include <string>
#include <vector>

namespace vehiclecraft::sim {

// The physics summary of one vehicle (contract `vehiclecraft.vehicle` version 1, nested `physics` object).
// Field names mirror the TypeScript `VehiclePhysicsSummary` so a reader can compare both sides.
struct TorqueCurvePoint {
  double revolutionsPerMinute = 0.0;
  double torqueNewtonMeters = 0.0;
};

struct SuspensionAxleSummary {
  double rideFrequencyHertz = 0.0;
  double dampingRatio = 0.0;
  double springRateNewtonsPerMeter = 0.0;
  double dampingNewtonSecondsPerMeter = 0.0;
  double totalTravelMillimeters = 0.0;
  double jounceTravelMillimeters = 0.0;
  double reboundTravelMillimeters = 0.0;
  double visualJounceMillimeters = 0.0;
};

enum class PowertrainKind { Combustion, Hybrid, Electric };
enum class DrivenAxlesKind { Front, Rear, All };
enum class ForwardAxisKind { PositiveZ, NegativeZ, PositiveX, NegativeX };

struct VehiclePhysicsSummary {
  int version = 0;
  double massKilograms = 0.0;
  std::array<double, 3> centerOfMassMeters{0.0, 0.0, 0.0};
  double frontWeightFraction = 0.0;
  double wheelbaseMeters = 0.0;
  double frontTrackMeters = 0.0;
  double rearTrackMeters = 0.0;
  double yawInertiaKilogramSquareMeters = 0.0;
  DrivenAxlesKind drivenAxles = DrivenAxlesKind::Front;
  double tireFrictionCoefficient = 0.0;
  double tireRollingResistanceCoefficient = 0.0;
  double frontTireRadiusMeters = 0.0;
  double rearTireRadiusMeters = 0.0;
  PowertrainKind powertrainKind = PowertrainKind::Combustion;
  std::vector<TorqueCurvePoint> torqueCurve;
  std::optional<double> constantPowerKilowatts;
  double idleRevolutionsPerMinute = 0.0;
  double redlineRevolutionsPerMinute = 0.0;
  double peakPowerKilowatts = 0.0;
  double peakTorqueNewtonMeters = 0.0;
  std::vector<double> gearRatios;
  double finalDriveRatio = 0.0;
  double drivetrainEfficiency = 0.0;
  std::optional<double> dragAreaSquareMeters;
  // Lift area (`ClA`) of the physics summary when the contract carries one; without it the dynamics use the fallback.
  std::optional<double> liftAreaSquareMeters;
  SuspensionAxleSummary suspensionFront;
  SuspensionAxleSummary suspensionRear;
};

struct PivotSummary {
  std::string identifier;
  std::string role;
  std::array<double, 3> origin{0.0, 0.0, 0.0};
  std::array<double, 3> axis{0.0, 1.0, 0.0};
  std::array<double, 2> limits{0.0, 0.0};
  std::optional<std::string> parentPivotIdentifier;
};

// Geometry the driving body is derived from (bounds, axes, pivots, ground contacts plus the physics summary).
struct VehicleGeometryMetadata {
  std::array<double, 3> boundsMinimum{0.0, 0.0, 0.0};
  std::array<double, 3> boundsMaximum{0.0, 0.0, 0.0};
  ForwardAxisKind forwardAxis = ForwardAxisKind::PositiveZ;
  std::vector<PivotSummary> pivots;
  std::vector<std::array<double, 3>> groundContacts;
  const VehiclePhysicsSummary* physicsSummary = nullptr;
};

} // namespace vehiclecraft::sim
