#include "vehiclecraft/session/driving-session.hpp"

#include <algorithm>
#include <cmath>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::session {
namespace {

// Autopilot speed control (backlog G1): the target speed follows the curvature ahead so lap
// times measure the car, not a driver that barely brakes.
constexpr double kAutopilotMaximumSpeedMetersPerSecond = 55.0;
constexpr double kAutopilotLateralAccelerationSimcadeMetersPerSecondSquared = 7.0;
constexpr double kAutopilotLateralAccelerationArcadeMetersPerSecondSquared = 6.5;
constexpr double kAutopilotBrakingDecelerationMetersPerSecondSquared = 5.0;
// Extra meters scanned ahead of the braking distance so the car slows before the corner, not in it.
constexpr double kAutopilotBrakingLookaheadExtraMeters = 15.0;
constexpr double kAutopilotBrakeSpeedMarginMetersPerSecond = 1.0;
constexpr double kAutopilotThrottleSpeedMarginMetersPerSecond = 0.5;
constexpr double kAutopilotSteeringDeadbandRadians = 0.04;

double wrapAngleRadians(const double angleRadians) {
  return sim::arcTangentTwoOf(sim::sineOf(angleRadians), sim::cosineOf(angleRadians));
}

// Index of the centerline sample `aheadMeters` from `startIndex` (walking the loop).
int sampleIndexAheadByMeters(const world::CircuitDefinition& circuit, const int startIndex, const double aheadMeters) {
  const int sampleCount = circuit.sampleCount;
  double walkedMeters = 0.0;
  int index = startIndex;
  while (walkedMeters < aheadMeters) {
    const sim::TrackPoint& currentPoint = circuit.centerline[static_cast<std::size_t>(index)];
    const sim::TrackPoint& nextPoint = circuit.centerline[static_cast<std::size_t>((index + 1) % sampleCount)];
    walkedMeters += sim::hypotenuseOf(nextPoint.xMeters - currentPoint.xMeters, nextPoint.zMeters - currentPoint.zMeters);
    index = (index + 1) % sampleCount;
  }
  return index;
}

// Curvature of the centerline at a sample: the tangent direction change over the arc spanning
// `offsetSamples` on each side, divided by that arc length.
double curvatureAtSample(const world::CircuitDefinition& circuit, const int sampleIndex, const int offsetSamples) {
  const int sampleCount = circuit.sampleCount;
  const sim::TrackPoint& firstTangent =
      circuit.tangents[static_cast<std::size_t>((sampleIndex - offsetSamples + sampleCount) % sampleCount)];
  const sim::TrackPoint& lastTangent = circuit.tangents[static_cast<std::size_t>((sampleIndex + offsetSamples) % sampleCount)];
  double arcLengthMeters = 0.0;
  int arcIndex = (sampleIndex - offsetSamples + sampleCount) % sampleCount;
  const int lastIndex = (sampleIndex + offsetSamples) % sampleCount;
  while (arcIndex != lastIndex) {
    const sim::TrackPoint& currentPoint = circuit.centerline[static_cast<std::size_t>(arcIndex)];
    const int nextIndex = (arcIndex + 1) % sampleCount;
    const sim::TrackPoint& nextPoint = circuit.centerline[static_cast<std::size_t>(nextIndex)];
    arcLengthMeters += sim::hypotenuseOf(nextPoint.xMeters - currentPoint.xMeters, nextPoint.zMeters - currentPoint.zMeters);
    arcIndex = nextIndex;
  }
  if (arcLengthMeters <= 0.0) {
    return 0.0;
  }
  const double directionChangeRadians =
      sim::absoluteValueOf(sim::arcTangentTwoOf(firstTangent.xMeters * lastTangent.zMeters - firstTangent.zMeters * lastTangent.xMeters,
                                                firstTangent.xMeters * lastTangent.xMeters + firstTangent.zMeters * lastTangent.zMeters));
  return directionChangeRadians / arcLengthMeters;
}

// Speed allowed now by every curve up to the braking horizon (`v² = v_curve² + 2·a·d`).
double targetSpeedAheadMetersPerSecond(const world::CircuitDefinition& circuit, const int nearestIndex, const double speedMetersPerSecond,
                                       const double lateralAccelerationTarget) {
  const double averageSampleSpacingMeters = circuit.sampleCount > 0 ? circuit.lengthMeters / static_cast<double>(circuit.sampleCount) : 1.0;
  const double halfWindowMeters = 3.0 + 0.25 * speedMetersPerSecond;
  const int offsetSamples = std::max(1, static_cast<int>(std::round(halfWindowMeters / std::max(averageSampleSpacingMeters, 1e-9))));
  const double horizonMeters = (speedMetersPerSecond * speedMetersPerSecond) / (2.0 * kAutopilotBrakingDecelerationMetersPerSecondSquared) +
                               kAutopilotBrakingLookaheadExtraMeters;
  double targetSpeed = kAutopilotMaximumSpeedMetersPerSecond;
  const int sampleCount = circuit.sampleCount;
  double walkedMeters = 0.0;
  int index = nearestIndex;
  while (walkedMeters < horizonMeters) {
    const double curvature = curvatureAtSample(circuit, index, offsetSamples);
    if (curvature > 1e-9) {
      const double curveSpeed = sim::squareRootOf(lateralAccelerationTarget / curvature);
      const double allowedSpeed =
          sim::squareRootOf(curveSpeed * curveSpeed + 2.0 * kAutopilotBrakingDecelerationMetersPerSecondSquared * walkedMeters);
      targetSpeed = std::min(targetSpeed, allowedSpeed);
    }
    const sim::TrackPoint& currentPoint = circuit.centerline[static_cast<std::size_t>(index)];
    const sim::TrackPoint& nextPoint = circuit.centerline[static_cast<std::size_t>((index + 1) % sampleCount)];
    walkedMeters += sim::hypotenuseOf(nextPoint.xMeters - currentPoint.xMeters, nextPoint.zMeters - currentPoint.zMeters);
    index = (index + 1) % sampleCount;
  }
  return targetSpeed;
}

} // namespace

sim::DriveInput DrivingSession::autopilotInput() const {
  const int nearestIndex = circuitDefinition_->nearestSampleIndex(state_.xMeters, state_.zMeters);
  const double speedMetersPerSecond = sim::hypotenuseOf(state_.velocityXMetersPerSecond, state_.velocityZMetersPerSecond);
  const double forwardSpeed = sim::forwardSpeedOf(state_);
  const double lookaheadMeters = 6.0 + 0.55 * speedMetersPerSecond;
  const int targetIndex = sampleIndexAheadByMeters(*circuitDefinition_, nearestIndex, lookaheadMeters);
  const sim::TrackPoint& targetPoint = circuitDefinition_->centerline[static_cast<std::size_t>(targetIndex)];
  const double desiredHeadingRadians = sim::arcTangentTwoOf(targetPoint.xMeters - state_.xMeters, targetPoint.zMeters - state_.zMeters);
  const double headingErrorRadians = wrapAngleRadians(desiredHeadingRadians - state_.headingRadians);
  sim::DriveInput input;
  input.isLeftPressed = headingErrorRadians > kAutopilotSteeringDeadbandRadians;
  input.isRightPressed = headingErrorRadians < -kAutopilotSteeringDeadbandRadians;
  const double lateralAccelerationTarget = drivingStyle_ == sim::DrivingStyleKind::Arcade
                                               ? kAutopilotLateralAccelerationArcadeMetersPerSecondSquared
                                               : kAutopilotLateralAccelerationSimcadeMetersPerSecondSquared;
  const double targetSpeedMetersPerSecond =
      targetSpeedAheadMetersPerSecond(*circuitDefinition_, nearestIndex, speedMetersPerSecond, lateralAccelerationTarget);
  input.isBrakePressed = forwardSpeed > targetSpeedMetersPerSecond + kAutopilotBrakeSpeedMarginMetersPerSecond;
  input.isThrottlePressed = forwardSpeed < targetSpeedMetersPerSecond - kAutopilotThrottleSpeedMarginMetersPerSecond;
  return input;
}

} // namespace vehiclecraft::session
