#include "vehiclecraft/sim/drive-dynamics.hpp"

#include <cmath>

namespace vehiclecraft::sim {
namespace {

constexpr double kMaximumFrictionCoefficient = 2.0;
constexpr double kWattsPerKilowatt = 1000.0;

bool isPositiveFinite(const double value) {
  return std::isfinite(value) && value > 0.0;
}

bool isValidTorqueCurve(const VehiclePhysicsSummary& physicsSummary) {
  if (physicsSummary.torqueCurve.empty()) {
    return false;
  }
  for (std::size_t index = 0; index < physicsSummary.torqueCurve.size(); ++index) {
    const TorqueCurvePoint& point = physicsSummary.torqueCurve[index];
    const bool isSorted = index == 0 || point.revolutionsPerMinute >= physicsSummary.torqueCurve[index - 1].revolutionsPerMinute;
    if (!isSorted || !std::isfinite(point.revolutionsPerMinute) || point.revolutionsPerMinute < 0.0 ||
        !std::isfinite(point.torqueNewtonMeters) || point.torqueNewtonMeters < 0.0) {
      return false;
    }
  }
  return true;
}

bool isValidPhysicsSummary(const VehiclePhysicsSummary& physicsSummary, const double centerOfMassHeightMeters,
                           const double dragAreaSquareMeters) {
  bool areRequiredNumbersPositive =
      isPositiveFinite(physicsSummary.massKilograms) && isPositiveFinite(physicsSummary.wheelbaseMeters) &&
      isPositiveFinite(physicsSummary.frontTrackMeters) && isPositiveFinite(physicsSummary.rearTrackMeters) &&
      isPositiveFinite(physicsSummary.yawInertiaKilogramSquareMeters) && isPositiveFinite(physicsSummary.tireFrictionCoefficient) &&
      isPositiveFinite(physicsSummary.frontTireRadiusMeters) && isPositiveFinite(physicsSummary.rearTireRadiusMeters) &&
      isPositiveFinite(physicsSummary.redlineRevolutionsPerMinute) && isPositiveFinite(physicsSummary.finalDriveRatio) &&
      isPositiveFinite(physicsSummary.drivetrainEfficiency);
  for (const double gearRatio : physicsSummary.gearRatios) {
    areRequiredNumbersPositive = areRequiredNumbersPositive && isPositiveFinite(gearRatio);
  }
  return areRequiredNumbersPositive && !physicsSummary.gearRatios.empty() && physicsSummary.drivetrainEfficiency <= 1.0 &&
         physicsSummary.tireFrictionCoefficient <= kMaximumFrictionCoefficient &&
         std::isfinite(physicsSummary.tireRollingResistanceCoefficient) && physicsSummary.tireRollingResistanceCoefficient >= 0.0 &&
         physicsSummary.frontWeightFraction > 0.0 && physicsSummary.frontWeightFraction < 1.0 && std::isfinite(centerOfMassHeightMeters) &&
         centerOfMassHeightMeters >= 0.0 && std::isfinite(dragAreaSquareMeters) && dragAreaSquareMeters >= 0.0 &&
         (!physicsSummary.liftAreaSquareMeters.has_value() ||
          (std::isfinite(*physicsSummary.liftAreaSquareMeters) && *physicsSummary.liftAreaSquareMeters >= 0.0)) &&
         std::isfinite(physicsSummary.idleRevolutionsPerMinute) && physicsSummary.idleRevolutionsPerMinute >= 0.0 &&
         (!physicsSummary.constantPowerKilowatts.has_value() || isPositiveFinite(*physicsSummary.constantPowerKilowatts)) &&
         isValidTorqueCurve(physicsSummary);
}

} // namespace

std::optional<DriveDynamics> driveDynamicsFromPhysicsSummary(const VehiclePhysicsSummary& physicsSummary, const double groundLevelMeters) {
  const double centerOfMassHeightMeters = physicsSummary.centerOfMassMeters[1] - groundLevelMeters;
  const double dragAreaSquareMeters = physicsSummary.dragAreaSquareMeters.value_or(kFallbackDragAreaSquareMeters);
  const double liftAreaSquareMeters = physicsSummary.liftAreaSquareMeters.value_or(kFallbackLiftAreaSquareMeters);
  if (!isValidPhysicsSummary(physicsSummary, centerOfMassHeightMeters, dragAreaSquareMeters)) {
    return std::nullopt;
  }
  DriveDynamics dynamics;
  dynamics.massKilograms = physicsSummary.massKilograms;
  dynamics.centerOfMassHeightMeters = centerOfMassHeightMeters;
  dynamics.wheelbaseMeters = physicsSummary.wheelbaseMeters;
  dynamics.frontWeightFraction = physicsSummary.frontWeightFraction;
  dynamics.centerOfMassToFrontAxleMeters = (1.0 - physicsSummary.frontWeightFraction) * physicsSummary.wheelbaseMeters;
  dynamics.centerOfMassToRearAxleMeters = physicsSummary.frontWeightFraction * physicsSummary.wheelbaseMeters;
  dynamics.yawInertiaKilogramSquareMeters = physicsSummary.yawInertiaKilogramSquareMeters;
  dynamics.averageTrackMeters = (physicsSummary.frontTrackMeters + physicsSummary.rearTrackMeters) / 2.0;
  dynamics.frictionCoefficient = physicsSummary.tireFrictionCoefficient;
  dynamics.rollingResistanceCoefficient = physicsSummary.tireRollingResistanceCoefficient;
  dynamics.dragAreaSquareMeters = dragAreaSquareMeters;
  dynamics.liftAreaSquareMeters = liftAreaSquareMeters;
  dynamics.drivenAxles = physicsSummary.drivenAxles;
  DrivetrainView& drivetrain = dynamics.drivetrain;
  drivetrain.powertrainKind = physicsSummary.powertrainKind;
  drivetrain.torqueCurve = physicsSummary.torqueCurve;
  drivetrain.hasConstantPower = physicsSummary.constantPowerKilowatts.has_value();
  drivetrain.constantPowerWatts = physicsSummary.constantPowerKilowatts.value_or(0.0) * kWattsPerKilowatt;
  drivetrain.idleRevolutionsPerMinute = physicsSummary.idleRevolutionsPerMinute;
  drivetrain.redlineRevolutionsPerMinute = physicsSummary.redlineRevolutionsPerMinute;
  drivetrain.gearRatios = physicsSummary.gearRatios;
  drivetrain.finalDriveRatio = physicsSummary.finalDriveRatio;
  drivetrain.tireRadiusMeters =
      physicsSummary.drivenAxles == DrivenAxlesKind::Rear ? physicsSummary.rearTireRadiusMeters : physicsSummary.frontTireRadiusMeters;
  drivetrain.drivetrainEfficiency = physicsSummary.drivetrainEfficiency;
  return dynamics;
}

} // namespace vehiclecraft::sim
