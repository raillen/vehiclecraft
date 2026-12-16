#pragma once

#include <array>
#include <optional>

#include "vehiclecraft/sim/drive-dynamics.hpp"
#include "vehiclecraft/sim/vehicle-physics.hpp"

namespace vehiclecraft::sim {

// Roll center height above the ground (`design-range`: road suspensions put it between about 50 and 150 mm).
inline constexpr double kRollCenterHeightMeters = 0.1;
// Share of the roll stiffness the anti-roll bars add over the springs (`design-range`).
inline constexpr double kAntiRollBarStiffnessShare = 0.4;

struct BodyAttitudeSpec {
  // Static roll per m/s² of lateral acceleration (positive left), in radians: positive raises the left side.
  double rollRadiansPerLateralAcceleration = 0.0;
  // Static pitch per m/s² of forward acceleration, in radians: positive lowers the nose, so braking dives.
  double pitchRadiansPerLongitudinalAcceleration = 0.0;
  double angularFrequencyRadiansPerSecond = 0.0;
  double dampingRatio = 0.0;
  double frontHalfTrackMeters = 0.0;
  double rearHalfTrackMeters = 0.0;
  double centerOfMassToFrontAxleMeters = 0.0;
  double centerOfMassToRearAxleMeters = 0.0;
  double frontVisualJounceMeters = 0.0;
  double rearVisualJounceMeters = 0.0;
};

struct BodyAttitude {
  double rollRadians = 0.0;
  double rollRateRadiansPerSecond = 0.0;
  double pitchRadians = 0.0;
  double pitchRateRadiansPerSecond = 0.0;
};

inline constexpr BodyAttitude kLevelBodyAttitude{};

// Null when the summary cannot give a body that leans (no spring, no travel): the car is then drawn level.
std::optional<BodyAttitudeSpec> bodyAttitudeSpecOf(const VehiclePhysicsSummary& physicsSummary, const DriveDynamics& dynamics);

// Share of each wheel's visible travel the body uses, in the order front-left, front-right, rear-left, rear-right.
std::array<double, 4> wheelTravelSharesOf(const BodyAttitude& attitude, const BodyAttitudeSpec& spec);

// One spring and damper step (semi-implicit Euler) toward the lean the accelerations ask for, stopped by the wheel travel.
BodyAttitude stepBodyAttitude(BodyAttitude attitude, const BodyAttitudeSpec& spec, double lateralAccelerationMetersPerSecondSquared,
                              double longitudinalAccelerationMetersPerSecondSquared, double dtSeconds);

} // namespace vehiclecraft::sim
