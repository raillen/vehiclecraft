#include "sim/simulation.hpp"

#include <algorithm>
#include <cmath>

namespace game::simulation {
namespace {

// Starter model limits. Real profiles replace these constants as data.
constexpr double maximumAccelerationMetersPerSecondSquared = 6.0;
constexpr double maximumBrakingMetersPerSecondSquared = 9.0;
constexpr double maximumYawRateRadiansPerSecond = 0.6;

} // namespace

SimulationState
stepSimulation(const SimulationState& state, const SimulationInput& input, double stepSeconds) {
  const double commandedAcceleration =
    input.longitudinal >= 0.0 ? input.longitudinal * maximumAccelerationMetersPerSecondSquared
                              : input.longitudinal * maximumBrakingMetersPerSecondSquared;
  const double handbrakeFactor = input.isHandbrakeEngaged ? 0.5 : 1.0;
  const double nextSpeed = std::max(
    0.0, state.speedMetersPerSecond + commandedAcceleration * handbrakeFactor * stepSeconds);
  const double yawRate =
    std::clamp(input.steering * maximumYawRateRadiansPerSecond * handbrakeFactor,
               -maximumYawRateRadiansPerSecond,
               maximumYawRateRadiansPerSecond);
  const double nextHeading = state.headingRadians + yawRate * stepSeconds;
  const double distanceMeters = nextSpeed * stepSeconds;

  SimulationState nextState = state;
  nextState.positionMeters[0] = state.positionMeters[0] + std::sin(nextHeading) * distanceMeters;
  nextState.positionMeters[1] = state.positionMeters[1] + std::cos(nextHeading) * distanceMeters;
  nextState.headingRadians = nextHeading;
  nextState.speedMetersPerSecond = nextSpeed;
  return nextState;
}

} // namespace game::simulation
