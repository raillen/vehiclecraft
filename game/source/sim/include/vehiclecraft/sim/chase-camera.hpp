#pragma once

#include <array>

namespace vehiclecraft::sim {

struct ChaseCar {
  double xMeters = 0.0;
  double yMeters = 0.0;
  double zMeters = 0.0;
  double headingRadians = 0.0;
  double velocityXMetersPerSecond = 0.0;
  double velocityZMetersPerSecond = 0.0;
};

struct ChaseLook {
  // Mouse look offsets in radians, and whether the user is dragging right now.
  double yawRadians = 0.0;
  double pitchRadians = 0.0;
  bool isDragging = false;
};

struct ChaseState {
  double yawRadians = 0.0;
  double yawVelocityRadiansPerSecond = 0.0;
  // Smoothed 0..1 share of top speed: drives distance, look-ahead and field of view.
  double pace = 0.0;
  double paceVelocity = 0.0;
  // Smoothed ground height, so bumps do not shake the view.
  double heightMeters = 0.0;
  ChaseLook look;
  // Seconds since the user last dragged.
  double idleSeconds = 0.0;
};

struct ChaseView {
  std::array<double, 3> positionMeters{0.0, 0.0, 0.0};
  std::array<double, 3> targetMeters{0.0, 0.0, 0.0};
  double fieldOfViewDegrees = 0.0;
};

// Critically damped spring: starts gently, never overshoots and gives the same path at any frame rate. Returns {value, velocity}.
std::array<double, 2> smoothDampValue(double currentValue, double targetValue, double velocity, double smoothTimeSeconds, double dtSeconds);

ChaseState startChaseCamera(const ChaseCar& car);

ChaseState updateChaseCamera(ChaseState state, const ChaseCar& car, const ChaseLook& look, double dtSeconds, bool followHeading = true);

ChaseView chaseViewOf(const ChaseState& state, const ChaseCar& car);

} // namespace vehiclecraft::sim
