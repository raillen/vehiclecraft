#include "vehiclecraft/sim/chase-camera.hpp"

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::sim {
namespace {

constexpr double kYawSmoothSeconds = 0.32;
constexpr double kPaceSmoothSeconds = 0.55;
constexpr double kRecentreAfterSeconds = 1.2;
constexpr double kFastSpeedMetersPerSecond = 28.0;
// Below this forward speed (m/s) the camera stays behind the nose; above it, leans toward the motion.
constexpr double kLeanSpeedMetersPerSecond = 4.0;

double wrapAngleRadians(const double angleRadians) {
  return arcTangentTwoOf(sineOf(angleRadians), cosineOf(angleRadians));
}
double mixValue(const double fromValue, const double toValue, const double fraction) {
  return fromValue + (toValue - fromValue) * fraction;
}

} // namespace

std::array<double, 2> smoothDampValue(const double currentValue, const double targetValue, const double velocity,
                                      const double smoothTimeSeconds, const double dtSeconds) {
  const double omega = 2.0 / smoothTimeSeconds;
  const double x = omega * dtSeconds;
  const double decay = 1.0 / (1.0 + x + 0.48 * x * x + 0.235 * x * x * x);
  const double change = currentValue - targetValue;
  const double temp = (velocity + omega * change) * dtSeconds;
  return std::array<double, 2>{targetValue + (change + temp) * decay, (velocity - omega * temp) * decay};
}

ChaseState startChaseCamera(const ChaseCar& car) {
  ChaseState state;
  state.yawRadians = car.headingRadians;
  state.heightMeters = car.yMeters;
  state.idleSeconds = kRecentreAfterSeconds;
  return state;
}

// O tipo pequeno é copiado por design na API do sim (chamado em passo fixo de 120 Hz).
// cppcheck-suppress passedByValue
ChaseState updateChaseCamera(const ChaseState state, const ChaseCar& car, const ChaseLook& look, const double dtSeconds,
                             const bool followHeading) {
  const double aheadSpeed =
      car.velocityXMetersPerSecond * sineOf(car.headingRadians) + car.velocityZMetersPerSecond * cosineOf(car.headingRadians);
  // In a drift the nose and the motion differ: the camera sits between them, which is what shows the slide.
  const double leanRadians =
      aheadSpeed > kLeanSpeedMetersPerSecond
          ? wrapAngleRadians(arcTangentTwoOf(car.velocityXMetersPerSecond, car.velocityZMetersPerSecond) - car.headingRadians) * 0.5
          : 0.0;
  const double wantedYawRadians =
      followHeading ? state.yawRadians + wrapAngleRadians(car.headingRadians + leanRadians - state.yawRadians) : state.yawRadians;
  const std::array<double, 2> yawStep =
      smoothDampValue(state.yawRadians, wantedYawRadians, state.yawVelocityRadiansPerSecond, kYawSmoothSeconds, dtSeconds);
  const std::array<double, 2> paceStep = smoothDampValue(
      state.pace, minimumOf(1.0, hypotenuseOf(car.velocityXMetersPerSecond, car.velocityZMetersPerSecond) / kFastSpeedMetersPerSecond),
      state.paceVelocity, kPaceSmoothSeconds, dtSeconds);
  const double idleSeconds = look.isDragging ? 0.0 : state.idleSeconds + dtSeconds;
  const double recentreShare = !look.isDragging && idleSeconds > kRecentreAfterSeconds ? 1.0 - exponentOf(-3.0 * dtSeconds) : 0.0;
  ChaseState nextState;
  nextState.yawRadians = yawStep[0];
  nextState.yawVelocityRadiansPerSecond = yawStep[1];
  nextState.pace = paceStep[0];
  nextState.paceVelocity = paceStep[1];
  nextState.heightMeters = mixValue(state.heightMeters, car.yMeters, 1.0 - exponentOf(-6.0 * dtSeconds));
  nextState.look.yawRadians = mixValue(wrapAngleRadians(look.yawRadians), 0.0, recentreShare);
  nextState.look.pitchRadians = mixValue(look.pitchRadians, 0.0, recentreShare);
  nextState.look.isDragging = look.isDragging;
  nextState.idleSeconds = idleSeconds;
  return nextState;
}

ChaseView chaseViewOf(const ChaseState& state, const ChaseCar& car) {
  const double headingRadians = state.yawRadians + state.look.yawRadians;
  const double forwardX = sineOf(headingRadians);
  const double forwardZ = cosineOf(headingRadians);
  const double distanceMeters = mixValue(8.0, 9.5, state.pace);
  const double elevationRadians = clampValue(0.36 + state.look.pitchRadians, 0.05, 1.2);
  // Looks down the road ahead, unless the user turned to look around the car.
  const double reachMeters = mixValue(3.0, 6.5, state.pace) * maximumOf(0.0, cosineOf(state.look.yawRadians));
  ChaseView view;
  view.positionMeters = std::array<double, 3>{car.xMeters - forwardX * distanceMeters * cosineOf(elevationRadians),
                                              state.heightMeters + 0.6 + distanceMeters * sineOf(elevationRadians),
                                              car.zMeters - forwardZ * distanceMeters * cosineOf(elevationRadians)};
  view.targetMeters =
      std::array<double, 3>{car.xMeters + forwardX * reachMeters, state.heightMeters + 1.0, car.zMeters + forwardZ * reachMeters};
  view.fieldOfViewDegrees = mixValue(52.0, 66.0, state.pace);
  return view;
}

} // namespace vehiclecraft::sim
