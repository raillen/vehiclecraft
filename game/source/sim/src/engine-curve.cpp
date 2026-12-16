#include "vehiclecraft/sim/engine-curve.hpp"

#include <limits>
#include <numbers>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::sim {
namespace {

constexpr double kSecondsPerMinute = 60.0;
constexpr double kFullCircleRadians = 2.0 * std::numbers::pi;
// Wheels, tires, brakes and half-shafts, which turn with the road whatever the gear (Gillespie, Fundamentals of Vehicle Dynamics, §2).
constexpr double kWheelsAndAxlesMassShare = 0.04;
// Flywheel, clutch and gearbox input, seen from the road through the square of the overall ratio (same source).
constexpr double kEngineSideMassSharePerSquaredRatio = 0.0025;

double revolutionsPerMinuteToRadiansPerSecondOf(const double revolutionsPerMinute) {
  return (revolutionsPerMinute * kFullCircleRadians) / kSecondsPerMinute;
}

double interpolateTorqueNewtonMeters(const std::vector<TorqueCurvePoint>& torqueCurve, const double revolutionsPerMinute) {
  const TorqueCurvePoint& firstPoint = torqueCurve.front();
  const TorqueCurvePoint& lastPoint = torqueCurve.back();
  if (revolutionsPerMinute <= firstPoint.revolutionsPerMinute) {
    return firstPoint.torqueNewtonMeters;
  }
  if (revolutionsPerMinute >= lastPoint.revolutionsPerMinute) {
    return lastPoint.torqueNewtonMeters;
  }
  for (std::size_t index = 1; index < torqueCurve.size(); ++index) {
    const TorqueCurvePoint& upperPoint = torqueCurve[index];
    if (revolutionsPerMinute > upperPoint.revolutionsPerMinute) {
      continue;
    }
    const TorqueCurvePoint& lowerPoint = torqueCurve[index - 1];
    const double fraction =
        (revolutionsPerMinute - lowerPoint.revolutionsPerMinute) / (upperPoint.revolutionsPerMinute - lowerPoint.revolutionsPerMinute);
    return lowerPoint.torqueNewtonMeters + fraction * (upperPoint.torqueNewtonMeters - lowerPoint.torqueNewtonMeters);
  }
  return lastPoint.torqueNewtonMeters;
}

} // namespace

double overallGearRatioOf(const DrivetrainView& drivetrain, const int gearIndex) {
  if (gearIndex < 0 || static_cast<std::size_t>(gearIndex) >= drivetrain.gearRatios.size()) {
    return std::numeric_limits<double>::quiet_NaN();
  }
  return drivetrain.gearRatios[static_cast<std::size_t>(gearIndex)] * drivetrain.finalDriveRatio;
}

double engineRevolutionsPerMinuteAt(const DrivetrainView& drivetrain, const int gearIndex, const double speedMetersPerSecond) {
  return (((speedMetersPerSecond / drivetrain.tireRadiusMeters) * overallGearRatioOf(drivetrain, gearIndex)) * kSecondsPerMinute) /
         kFullCircleRadians;
}

double curveRevolutionsPerMinuteOf(const DrivetrainView& drivetrain, const int gearIndex, const double speedMetersPerSecond) {
  const double revolutionsPerMinute = engineRevolutionsPerMinuteAt(drivetrain, gearIndex, speedMetersPerSecond);
  const bool isLaunchGear = gearIndex == 0 && drivetrain.powertrainKind != PowertrainKind::Electric;
  if (!isLaunchGear) {
    return revolutionsPerMinute;
  }
  const double launchRevolutionsPerMinute =
      drivetrain.torqueCurve.size() > 1 ? drivetrain.torqueCurve[1].revolutionsPerMinute : drivetrain.idleRevolutionsPerMinute;
  return maximumOf(revolutionsPerMinute, launchRevolutionsPerMinute);
}

int nextGearIndexAfter(const DrivetrainView& drivetrain, const int gearIndex, const double speedMetersPerSecond) {
  const int lastGearIndex = static_cast<int>(drivetrain.gearRatios.size()) - 1;
  if (gearIndex >= lastGearIndex) {
    return gearIndex;
  }
  return engineRevolutionsPerMinuteAt(drivetrain, gearIndex, speedMetersPerSecond) >= drivetrain.redlineRevolutionsPerMinute ? gearIndex + 1
                                                                                                                             : gearIndex;
}

double torqueNewtonMetersAtRevolutionsOf(const DrivetrainView& drivetrain, const double revolutionsPerMinute,
                                         const double redlineLimitRevolutionsPerMinute) {
  const double effectiveRedlineRevolutionsPerMinute =
      redlineLimitRevolutionsPerMinute > 0.0 ? redlineLimitRevolutionsPerMinute : drivetrain.redlineRevolutionsPerMinute;
  if (revolutionsPerMinute > effectiveRedlineRevolutionsPerMinute) {
    return 0.0;
  }
  if (!drivetrain.torqueCurve.empty()) {
    const TorqueCurvePoint& plateauEnd = drivetrain.torqueCurve.back();
    if (drivetrain.hasConstantPower && revolutionsPerMinute > plateauEnd.revolutionsPerMinute) {
      return drivetrain.constantPowerWatts / revolutionsPerMinuteToRadiansPerSecondOf(revolutionsPerMinute);
    }
  }
  return interpolateTorqueNewtonMeters(drivetrain.torqueCurve, revolutionsPerMinute);
}

double wheelTorqueNewtonMetersAtGearOf(const DrivetrainView& drivetrain, const int gearIndex, const double revolutionsPerMinute,
                                       const double redlineLimitRevolutionsPerMinute) {
  return torqueNewtonMetersAtRevolutionsOf(drivetrain, revolutionsPerMinute, redlineLimitRevolutionsPerMinute) *
         overallGearRatioOf(drivetrain, gearIndex) * drivetrain.drivetrainEfficiency;
}

double rotationalMassFactorOf(const double overallRatio) {
  return 1.0 + kWheelsAndAxlesMassShare + kEngineSideMassSharePerSquaredRatio * overallRatio * overallRatio;
}

} // namespace vehiclecraft::sim
