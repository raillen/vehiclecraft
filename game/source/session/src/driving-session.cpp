#include "vehiclecraft/session/driving-session.hpp"

#include <algorithm>
#include <numbers>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::session {
namespace {

constexpr double kMaximumFrameSeconds = 0.25;
constexpr double kHoodHeightMeters = 1.02;
constexpr double kHoodFieldOfViewDegrees = 62.0;
constexpr double kOrbitRadiusMeters = 9.0;
constexpr double kOrbitHeightMeters = 3.2;
constexpr double kOrbitFieldOfViewDegrees = 50.0;
constexpr double kOrbitAngularSpeedRadiansPerSecond = 0.25;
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
// Visual body-height filter (backlog F10): a spring and damper at the ride frequency, critically damped is not required.
constexpr double kVisualHeightAngularFrequencyRadiansPerSecond = 9.0;
constexpr double kVisualHeightDampingRatio = 1.0;

struct Quaternion {
  double x = 0.0;
  double y = 0.0;
  double z = 0.0;
  double w = 1.0;
};

Quaternion multiplyQuaternions(const Quaternion& first, const Quaternion& second) {
  return Quaternion{first.w * second.x + first.x * second.w + first.y * second.z - first.z * second.y,
                    first.w * second.y - first.x * second.z + first.y * second.w + first.z * second.x,
                    first.w * second.z + first.x * second.y - first.y * second.x + first.z * second.w,
                    first.w * second.w - first.x * second.x - first.y * second.y - first.z * second.z};
}

Quaternion axisAngleQuaternion(const std::array<double, 3>& axis, const double angleRadians) {
  const double halfAngle = angleRadians / 2.0;
  const double sineHalf = sim::sineOf(halfAngle);
  return Quaternion{axis[0] * sineHalf, axis[1] * sineHalf, axis[2] * sineHalf, sim::cosineOf(halfAngle)};
}

Quaternion conjugateQuaternion(const Quaternion& quaternion) {
  return Quaternion{-quaternion.x, -quaternion.y, -quaternion.z, quaternion.w};
}

std::array<double, 3> rotateVectorByQuaternion(const std::array<double, 3>& vector, const Quaternion& quaternion) {
  const Quaternion vectorQuaternion{vector[0], vector[1], vector[2], 0.0};
  const Quaternion rotated = multiplyQuaternions(multiplyQuaternions(quaternion, vectorQuaternion), conjugateQuaternion(quaternion));
  return std::array<double, 3>{rotated.x, rotated.y, rotated.z};
}

double wrapAngleRadians(const double angleRadians) {
  return sim::arcTangentTwoOf(sim::sineOf(angleRadians), sim::cosineOf(angleRadians));
}

sim::DriveState interpolateDriveState(const sim::DriveState& previous, const sim::DriveState& current, const double share) {
  if (share >= 1.0) {
    return current;
  }
  const auto mix = [share](const double from, const double to) { return from + (to - from) * share; };
  sim::DriveState state = current;
  state.xMeters = mix(previous.xMeters, current.xMeters);
  state.zMeters = mix(previous.zMeters, current.zMeters);
  const double headingDelta = wrapAngleRadians(current.headingRadians - previous.headingRadians);
  state.headingRadians = previous.headingRadians + headingDelta * share;
  state.heightMeters = mix(previous.heightMeters, current.heightMeters);
  state.groundSlope = mix(previous.groundSlope, current.groundSlope);
  state.steerRadians = mix(previous.steerRadians, current.steerRadians);
  state.steerAngleLeftRadians = mix(previous.steerAngleLeftRadians, current.steerAngleLeftRadians);
  state.steerAngleRightRadians = mix(previous.steerAngleRightRadians, current.steerAngleRightRadians);
  state.velocityXMetersPerSecond = mix(previous.velocityXMetersPerSecond, current.velocityXMetersPerSecond);
  state.velocityZMetersPerSecond = mix(previous.velocityZMetersPerSecond, current.velocityZMetersPerSecond);
  return state;
}

sim::BodyAttitude interpolateBodyAttitude(const sim::BodyAttitude& previous, const sim::BodyAttitude& current, const double share) {
  if (share >= 1.0) {
    return current;
  }
  return sim::BodyAttitude{previous.pitchRadians + (current.pitchRadians - previous.pitchRadians) * share,
                           previous.rollRadians + (current.rollRadians - previous.rollRadians) * share};
}

sim::DriveState initialDriveState(const world::CircuitDefinition& circuit) {
  sim::DriveState state;
  state.xMeters = circuit.startXMeters;
  state.zMeters = circuit.startZMeters;
  state.headingRadians = circuit.startHeadingRadians;
  return state;
}

} // namespace

DrivingSession::DrivingSession(std::unique_ptr<world::VehicleDefinition> vehicleDefinition,
                               std::shared_ptr<const world::CircuitDefinition> circuitDefinition, const sim::DrivingStyleKind drivingStyle)
    : vehicleDefinition_(std::move(vehicleDefinition)), circuitDefinition_(std::move(circuitDefinition)), drivingStyle_(drivingStyle) {
  geometryMetadata_ = vehicleDefinition_->geometryMetadata();
  body_ = sim::driveBodyOf(geometryMetadata_);
  const sim::VehiclePhysicsSummary* physicsSummary =
      vehicleDefinition_->physicsSummary.has_value() ? &*vehicleDefinition_->physicsSummary : nullptr;
  const sim::DriveDynamics* dynamics = body_.dynamics.has_value() ? &*body_.dynamics : nullptr;
  if (physicsSummary != nullptr && dynamics != nullptr) {
    attitudeSpec_ = sim::bodyAttitudeSpecOf(*physicsSummary, *dynamics);
  }
  surfaceSampler_ = circuitDefinition_->surfaceSampler();
  groundSampler_ = circuitDefinition_->groundSampler();
  resetToStart();
}

void DrivingSession::resetToStart() {
  state_ = initialDriveState(*circuitDefinition_);
  const sim::GroundUnderAxles startGround =
      circuitDefinition_->groundAtAxles(state_.xMeters, state_.zMeters, state_.headingRadians, body_.wheelbaseMeters);
  state_.heightMeters = startGround.heightMeters;
  state_.groundSlope = startGround.slope;
  previousState_ = state_;
  bodyAttitude_ = sim::kLevelBodyAttitude;
  previousBodyAttitude_ = bodyAttitude_;
  wheelTravelRadians_ = 0.0;
  previousWheelTravelRadians_ = 0.0;
  visualHeightMeters_ = state_.heightMeters;
  visualVerticalVelocityMetersPerSecond_ = 0.0;
  previousVisualHeightMeters_ = visualHeightMeters_;
  pendingSeconds_ = 0.0;
  simulationTimeSeconds_ = 0.0;
  previousSampleIndex_ = circuitDefinition_->nearestSampleIndex(state_.xMeters, state_.zMeters);
  accumulatedSamples_ = 0;
  lapStartedAtSeconds_ = 0.0;
  lastLapTimeSeconds_.reset();
  bestLapTimeSeconds_.reset();
  lapNumber_ = 1;
  const sim::ChaseCar chaseCar{state_.xMeters,
                               state_.heightMeters,
                               state_.zMeters,
                               state_.headingRadians,
                               state_.velocityXMetersPerSecond,
                               state_.velocityZMetersPerSecond};
  chaseState_ = sim::startChaseCamera(chaseCar);
  cameraLook_ = sim::ChaseLook{};
}

void DrivingSession::setDrivingStyle(const sim::DrivingStyleKind drivingStyle) {
  drivingStyle_ = drivingStyle;
}

void DrivingSession::setCameraLook(const sim::ChaseLook& look) {
  cameraLook_ = look;
}

void DrivingSession::stepAttitudeAndWheels() {
  wheelTravelRadians_ += sim::forwardSpeedOf(state_) * sim::kPhysicsStepSeconds;
  if (attitudeSpec_.has_value()) {
    bodyAttitude_ = sim::stepBodyAttitude(bodyAttitude_, *attitudeSpec_, state_.previousLateralAccelerationMetersPerSecondSquared,
                                          state_.previousLongitudinalAccelerationMetersPerSecondSquared, sim::kPhysicsStepSeconds);
  }
  const double omega = kVisualHeightAngularFrequencyRadiansPerSecond;
  const double acceleration = omega * omega * (state_.heightMeters - visualHeightMeters_) -
                              2.0 * kVisualHeightDampingRatio * omega * visualVerticalVelocityMetersPerSecond_;
  visualVerticalVelocityMetersPerSecond_ += acceleration * sim::kPhysicsStepSeconds;
  visualHeightMeters_ += visualVerticalVelocityMetersPerSecond_ * sim::kPhysicsStepSeconds;
}

void DrivingSession::updateLapTiming() {
  const int currentSampleIndex = circuitDefinition_->nearestSampleIndex(state_.xMeters, state_.zMeters);
  const int delta = world::circuitSampleDelta(previousSampleIndex_, currentSampleIndex, circuitDefinition_->sampleCount);
  // Reversing shrinks the accumulator but never below zero, so backing over the line cannot farm laps.
  accumulatedSamples_ = std::max(0, accumulatedSamples_ + delta);
  previousSampleIndex_ = currentSampleIndex;
  if (accumulatedSamples_ >= circuitDefinition_->sampleCount) {
    const double completedLapSeconds = simulationTimeSeconds_ - lapStartedAtSeconds_;
    lastLapTimeSeconds_ = completedLapSeconds;
    bestLapTimeSeconds_ = bestLapTimeSeconds_.has_value() ? std::min(*bestLapTimeSeconds_, completedLapSeconds) : completedLapSeconds;
    lapNumber_ += 1;
    accumulatedSamples_ -= circuitDefinition_->sampleCount;
    lapStartedAtSeconds_ = simulationTimeSeconds_;
    // The nitro bottle refills at the start of every lap (§2.4).
    state_.nitroFraction = 1.0;
  }
}

void DrivingSession::stepOnce(const sim::DriveInput& input) {
  previousState_ = state_;
  previousBodyAttitude_ = bodyAttitude_;
  previousWheelTravelRadians_ = wheelTravelRadians_;
  previousVisualHeightMeters_ = visualHeightMeters_;
  lastDriveInput_ = input;
  sim::StepDriveRequest request;
  request.state = &state_;
  request.input = input;
  request.body = &body_;
  request.walls = &circuitDefinition_->walls;
  request.drivingStyle = drivingStyle_;
  request.assists = drivingAssists_;
  request.surfaceOf = &surfaceSampler_;
  request.groundOf = &groundSampler_;
  state_ = sim::stepDrive(request);
  simulationTimeSeconds_ += sim::kPhysicsStepSeconds;
  stepAttitudeAndWheels();
  updateLapTiming();
}

double DrivingSession::interpolationFraction() const {
  const double fraction = pendingSeconds_ / sim::kPhysicsStepSeconds;
  return fraction < 0.0 ? 0.0 : (fraction > 1.0 ? 1.0 : fraction);
}

int DrivingSession::advance(const sim::DriveInput& input, const double elapsedSeconds) {
  pendingSeconds_ += std::min(elapsedSeconds, kMaximumFrameSeconds);
  int stepsRun = 0;
  while (pendingSeconds_ >= sim::kPhysicsStepSeconds) {
    stepOnce(input);
    pendingSeconds_ -= sim::kPhysicsStepSeconds;
    stepsRun += 1;
  }
  return stepsRun;
}

CarPose DrivingSession::carPose(const double interpolation) const {
  const double share = interpolation < 0.0 ? 0.0 : (interpolation > 1.0 ? 1.0 : interpolation);
  sim::DriveState interpolatedState = interpolateDriveState(previousState_, state_, share);
  interpolatedState.heightMeters = previousVisualHeightMeters_ + (visualHeightMeters_ - previousVisualHeightMeters_) * share;
  const sim::BodyAttitude interpolatedBodyAttitude = interpolateBodyAttitude(previousBodyAttitude_, bodyAttitude_, share);
  const double wheelTravelRadians = previousWheelTravelRadians_ + (wheelTravelRadians_ - previousWheelTravelRadians_) * share;
  const std::array<double, 2> forwardVector = sim::forwardVectorOf(vehicleDefinition_->forwardAxis);
  const double forwardX = forwardVector[0];
  const double forwardZ = forwardVector[1];
  const double yawRadians = interpolatedState.headingRadians - sim::arcTangentTwoOf(forwardX, forwardZ);
  // Yaw about +Y, then pitch about the car's own left axis: nose up on the way onto a bump.
  const Quaternion levelQuaternion = multiplyQuaternions(
      axisAngleQuaternion(std::array<double, 3>{0.0, 1.0, 0.0}, yawRadians),
      axisAngleQuaternion(std::array<double, 3>{forwardZ, 0.0, -forwardX}, -sim::arcTangentOf(interpolatedState.groundSlope)));
  // The physics tracks the middle of the car; the asset origin may be elsewhere (pivot modes).
  const std::array<double, 3> boundsMiddle{(vehicleDefinition_->boundsMinimum[0] + vehicleDefinition_->boundsMaximum[0]) / 2.0,
                                           vehicleDefinition_->boundsMinimum[1],
                                           (vehicleDefinition_->boundsMinimum[2] + vehicleDefinition_->boundsMaximum[2]) / 2.0};
  const std::array<double, 3> rotatedMiddle = rotateVectorByQuaternion(boundsMiddle, levelQuaternion);
  std::array<double, 3> springPivot{0.0, 0.0, 0.0};
  const sim::VehiclePhysicsSummary* physicsSummary =
      vehicleDefinition_->physicsSummary.has_value() ? &*vehicleDefinition_->physicsSummary : nullptr;
  if (physicsSummary != nullptr) {
    const double scale = body_.wheelbaseMeters / physicsSummary->wheelbaseMeters;
    springPivot = std::array<double, 3>{physicsSummary->centerOfMassMeters[0] * scale, vehicleDefinition_->boundsMinimum[1],
                                        physicsSummary->centerOfMassMeters[2] * scale};
  }
  // Roll about the car's forward axis (left side up when positive), then pitch about its left axis (nose down when positive).
  const Quaternion tiltQuaternion =
      multiplyQuaternions(axisAngleQuaternion(std::array<double, 3>{forwardX, 0.0, forwardZ}, interpolatedBodyAttitude.rollRadians),
                          axisAngleQuaternion(std::array<double, 3>{forwardZ, 0.0, -forwardX}, interpolatedBodyAttitude.pitchRadians));
  const Quaternion rootQuaternion = multiplyQuaternions(levelQuaternion, tiltQuaternion);
  // The body leans on its springs about a point on the ground (ADR-29): shift the root so the spring pivot stays put.
  const std::array<double, 3> pivotAtLevel = rotateVectorByQuaternion(springPivot, levelQuaternion);
  const std::array<double, 3> pivotAtTilt = rotateVectorByQuaternion(springPivot, rootQuaternion);
  CarPose pose;
  pose.positionMeters = std::array<double, 3>{interpolatedState.xMeters - rotatedMiddle[0] + pivotAtLevel[0] - pivotAtTilt[0],
                                              interpolatedState.heightMeters - rotatedMiddle[1] + pivotAtLevel[1] - pivotAtTilt[1],
                                              interpolatedState.zMeters - rotatedMiddle[2] + pivotAtLevel[2] - pivotAtTilt[2]};
  pose.quaternionXyzw = std::array<double, 4>{rootQuaternion.x, rootQuaternion.y, rootQuaternion.z, rootQuaternion.w};
  const Quaternion tiltInverse = conjugateQuaternion(tiltQuaternion);
  pose.tiltInverseQuaternionXyzw = std::array<double, 4>{tiltInverse.x, tiltInverse.y, tiltInverse.z, tiltInverse.w};
  pose.springPivotMeters = springPivot;
  pose.xMeters = interpolatedState.xMeters;
  pose.zMeters = interpolatedState.zMeters;
  pose.groundHeightMeters = interpolatedState.heightMeters;
  pose.headingRadians = interpolatedState.headingRadians;
  pose.steerRadians = interpolatedState.steerRadians;
  pose.steerAngleLeftRadians = interpolatedState.steerAngleLeftRadians;
  pose.steerAngleRightRadians = interpolatedState.steerAngleRightRadians;
  pose.wheelTravelRadians = wheelTravelRadians;
  pose.velocityXMetersPerSecond = interpolatedState.velocityXMetersPerSecond;
  pose.velocityZMetersPerSecond = interpolatedState.velocityZMetersPerSecond;
  pose.forwardSpeedMetersPerSecond = sim::forwardSpeedOf(interpolatedState);
  pose.isBrakeLightOn = (lastDriveInput_.isBrakePressed && pose.forwardSpeedMetersPerSecond > 0.3) || lastDriveInput_.isHandbrakeEngaged;
  return pose;
}

CameraPose DrivingSession::cameraPose(const CameraMode cameraMode, const double dtSeconds, const double interpolation) {
  const double share = interpolation < 0.0 ? 0.0 : (interpolation > 1.0 ? 1.0 : interpolation);
  sim::DriveState interpolatedState = interpolateDriveState(previousState_, state_, share);
  interpolatedState.heightMeters = previousVisualHeightMeters_ + (visualHeightMeters_ - previousVisualHeightMeters_) * share;
  CameraPose pose;
  if (cameraMode == CameraMode::Hood) {
    const double forwardX = sim::sineOf(interpolatedState.headingRadians);
    const double forwardZ = sim::cosineOf(interpolatedState.headingRadians);
    const double hoodOffsetMeters = body_.halfLengthMeters * 0.5;
    pose.positionMeters =
        std::array<double, 3>{interpolatedState.xMeters + forwardX * hoodOffsetMeters, interpolatedState.heightMeters + kHoodHeightMeters,
                              interpolatedState.zMeters + forwardZ * hoodOffsetMeters};
    pose.targetMeters = std::array<double, 3>{pose.positionMeters[0] + forwardX * 12.0, pose.positionMeters[1] - 0.4,
                                              pose.positionMeters[2] + forwardZ * 12.0};
    pose.fieldOfViewDegrees = kHoodFieldOfViewDegrees;
    return pose;
  }
  if (cameraMode == CameraMode::Orbit) {
    pose.positionMeters = std::array<double, 3>{interpolatedState.xMeters + sim::sineOf(orbitAngleRadians_) * kOrbitRadiusMeters,
                                                interpolatedState.heightMeters + kOrbitHeightMeters,
                                                interpolatedState.zMeters + sim::cosineOf(orbitAngleRadians_) * kOrbitRadiusMeters};
    pose.targetMeters = std::array<double, 3>{interpolatedState.xMeters, interpolatedState.heightMeters + 1.0, interpolatedState.zMeters};
    pose.fieldOfViewDegrees = kOrbitFieldOfViewDegrees;
    return pose;
  }
  const sim::ChaseCar chaseCar{interpolatedState.xMeters,
                               interpolatedState.heightMeters,
                               interpolatedState.zMeters,
                               interpolatedState.headingRadians,
                               interpolatedState.velocityXMetersPerSecond,
                               interpolatedState.velocityZMetersPerSecond};
  chaseState_ = sim::updateChaseCamera(chaseState_, chaseCar, cameraLook_, std::max(dtSeconds, 1e-3), true);
  if (!cameraLook_.isDragging) {
    cameraLook_.yawRadians = chaseState_.look.yawRadians;
    cameraLook_.pitchRadians = chaseState_.look.pitchRadians;
  }
  const sim::ChaseView chaseView = sim::chaseViewOf(chaseState_, chaseCar);
  pose.positionMeters = chaseView.positionMeters;
  pose.targetMeters = chaseView.targetMeters;
  pose.fieldOfViewDegrees = chaseView.fieldOfViewDegrees;
  return pose;
}

void DrivingSession::advanceOrbitCamera(const double dtSeconds) {
  orbitAngleRadians_ += dtSeconds * kOrbitAngularSpeedRadiansPerSecond;
}

namespace {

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
// `offsetSamples` on each side, divided by that arc length (the contract tangents are smooth
// where three sampled points would over-read the tightest bends).
double curvatureAtSample(const world::CircuitDefinition& circuit, const int sampleIndex, const int offsetSamples) {
  const int sampleCount = circuit.sampleCount;
  const sim::TrackPoint& firstTangent =
      circuit.tangents[static_cast<std::size_t>((sampleIndex - offsetSamples + sampleCount) % sampleCount)];
  const sim::TrackPoint& lastTangent = circuit.tangents[static_cast<std::size_t>((sampleIndex + offsetSamples) % sampleCount)];
  // Real arc length between the two samples (sample spacing varies along the circuit).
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

// Speed allowed now by every curve up to the braking horizon: each future curve caps the speed
// here at what full braking over the distance to it can shed (`v² = v_curve² + 2·a·d`), so the
// car brakes on a profile instead of crawling toward the tightest corner in sight.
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
  // Pure-pursuit steering: aim at the centerline ahead, farther at speed so the car stays ahead of the curves.
  const double lookaheadMeters = 6.0 + 0.55 * speedMetersPerSecond;
  const int targetIndex = sampleIndexAheadByMeters(*circuitDefinition_, nearestIndex, lookaheadMeters);
  const sim::TrackPoint& targetPoint = circuitDefinition_->centerline[static_cast<std::size_t>(targetIndex)];
  const double desiredHeadingRadians = sim::arcTangentTwoOf(targetPoint.xMeters - state_.xMeters, targetPoint.zMeters - state_.zMeters);
  const double headingErrorRadians = wrapAngleRadians(desiredHeadingRadians - state_.headingRadians);
  sim::DriveInput input;
  input.isLeftPressed = headingErrorRadians > kAutopilotSteeringDeadbandRadians;
  input.isRightPressed = headingErrorRadians < -kAutopilotSteeringDeadbandRadians;
  // Speed control: brake above the curvature target, accelerate below it, coast inside the band.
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
