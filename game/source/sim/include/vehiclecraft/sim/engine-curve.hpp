#pragma once

#include <vector>

#include "vehiclecraft/sim/vehicle-physics.hpp"

namespace vehiclecraft::sim {

inline constexpr double kGravityMetersPerSecondSquared = 9.81;
inline constexpr double kAirDensityKilogramsPerCubicMeter = 1.225;

// The drivetrain in the shape the curve helpers read (engine, gearing and the tire of the driven axle).
struct DrivetrainView {
  PowertrainKind powertrainKind = PowertrainKind::Combustion;
  std::vector<TorqueCurvePoint> torqueCurve;
  double constantPowerWatts = 0.0;
  bool hasConstantPower = false;
  double idleRevolutionsPerMinute = 0.0;
  double redlineRevolutionsPerMinute = 0.0;
  std::vector<double> gearRatios;
  double finalDriveRatio = 0.0;
  double tireRadiusMeters = 0.0;
  double drivetrainEfficiency = 1.0;
};

// Gear ratio times final drive (`NaN` for a gear the box does not have).
double overallGearRatioOf(const DrivetrainView& drivetrain, int gearIndex);
double engineRevolutionsPerMinuteAt(const DrivetrainView& drivetrain, int gearIndex, double speedMetersPerSecond);
double curveRevolutionsPerMinuteOf(const DrivetrainView& drivetrain, int gearIndex, double speedMetersPerSecond);
int nextGearIndexAfter(const DrivetrainView& drivetrain, int gearIndex, double speedMetersPerSecond);
// A limit of 0 keeps the drivetrain redline; a larger one lifts the limiter (nitro), so torque survives past the redline.
double torqueNewtonMetersAtRevolutionsOf(const DrivetrainView& drivetrain, double revolutionsPerMinute,
                                         double redlineLimitRevolutionsPerMinute = 0.0);
double wheelTorqueNewtonMetersAtGearOf(const DrivetrainView& drivetrain, int gearIndex, double revolutionsPerMinute,
                                       double redlineLimitRevolutionsPerMinute = 0.0);

// Gillespie: the engine pays for the spinning parts (wheels plus engine side through the squared overall ratio).
double rotationalMassFactorOf(double overallRatio);

} // namespace vehiclecraft::sim
