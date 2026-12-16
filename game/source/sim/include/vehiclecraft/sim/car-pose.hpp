#pragma once

#include <array>

namespace vehiclecraft::sim {

enum class CameraMode { Chase, Hood, Orbit };

// The rendered pose of the car, computed from the simulation state by value (the render layer never calls the sim).
struct CarPose {
  std::array<double, 3> positionMeters{0.0, 0.0, 0.0};
  // Quaternion (x, y, z, w) of the car root: yaw, then slope pitch, then the body tilt.
  std::array<double, 4> quaternionXyzw{0.0, 0.0, 0.0, 1.0};
  // Inverse of the body tilt, applied by the render layer to the top-level wheel pivots so the wheels stay on the road.
  std::array<double, 4> tiltInverseQuaternionXyzw{0.0, 0.0, 0.0, 1.0};
  // Spring pivot in the asset frame, around which the tilt compensation rotates the top-level wheel pivots.
  std::array<double, 3> springPivotMeters{0.0, 0.0, 0.0};
  double xMeters = 0.0;
  double zMeters = 0.0;
  double groundHeightMeters = 0.0;
  double headingRadians = 0.0;
  // Bicycle steering angle of the front axle, plus the Ackermann left/right wheel angles the render layer applies.
  double steerRadians = 0.0;
  double steerAngleLeftRadians = 0.0;
  double steerAngleRightRadians = 0.0;
  // Accumulated travel angle (distance driven), before dividing by each wheel radius.
  double wheelTravelRadians = 0.0;
  double velocityXMetersPerSecond = 0.0;
  double velocityZMetersPerSecond = 0.0;
  double forwardSpeedMetersPerSecond = 0.0;
  bool isBrakeLightOn = false;
};

struct CameraPose {
  std::array<double, 3> positionMeters{0.0, 0.0, 0.0};
  std::array<double, 3> targetMeters{0.0, 0.0, 0.0};
  double fieldOfViewDegrees = 55.0;
};

} // namespace vehiclecraft::sim
