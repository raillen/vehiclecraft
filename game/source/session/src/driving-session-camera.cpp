#include "vehiclecraft/session/driving-session.hpp"

#include <algorithm>
#include <array>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::session {
namespace {

constexpr double kHoodHeightMeters = 1.02;
constexpr double kHoodFieldOfViewDegrees = 62.0;
constexpr double kOrbitRadiusMeters = 9.0;
constexpr double kOrbitHeightMeters = 3.2;
constexpr double kOrbitFieldOfViewDegrees = 50.0;
constexpr double kOrbitAngularSpeedRadiansPerSecond = 0.25;

struct ChaseFrameUpdate {
  sim::ChaseState state;
  sim::ChaseLook look;
};

sim::ChaseCar chaseCarFromState(const sim::DriveState& state) {
  return sim::ChaseCar{state.xMeters,
                       state.heightMeters,
                       state.zMeters,
                       state.headingRadians,
                       state.velocityXMetersPerSecond,
                       state.velocityZMetersPerSecond};
}

ChaseFrameUpdate advanceChaseState(const sim::ChaseState& state, const sim::ChaseLook& look, const sim::ChaseCar& chaseCar,
                                   const double dtSeconds) {
  ChaseFrameUpdate update;
  update.state = sim::updateChaseCamera(state, chaseCar, look, std::max(dtSeconds, 1e-3), true);
  update.look = look;
  if (!look.isDragging) {
    update.look.yawRadians = update.state.look.yawRadians;
    update.look.pitchRadians = update.state.look.pitchRadians;
  }
  return update;
}

CameraPose hoodCameraPoseOf(const sim::DriveState& state, const double hoodOffsetMeters) {
  const double forwardX = sim::sineOf(state.headingRadians);
  const double forwardZ = sim::cosineOf(state.headingRadians);
  CameraPose pose;
  pose.positionMeters = std::array<double, 3>{state.xMeters + forwardX * hoodOffsetMeters, state.heightMeters + kHoodHeightMeters,
                                              state.zMeters + forwardZ * hoodOffsetMeters};
  pose.targetMeters = std::array<double, 3>{pose.positionMeters[0] + forwardX * 12.0, pose.positionMeters[1] - 0.4,
                                            pose.positionMeters[2] + forwardZ * 12.0};
  pose.fieldOfViewDegrees = kHoodFieldOfViewDegrees;
  return pose;
}

CameraPose orbitCameraPoseOf(const sim::DriveState& state, const double orbitAngle) {
  CameraPose pose;
  pose.positionMeters =
      std::array<double, 3>{state.xMeters + sim::sineOf(orbitAngle) * kOrbitRadiusMeters, state.heightMeters + kOrbitHeightMeters,
                            state.zMeters + sim::cosineOf(orbitAngle) * kOrbitRadiusMeters};
  pose.targetMeters = std::array<double, 3>{state.xMeters, state.heightMeters + 1.0, state.zMeters};
  pose.fieldOfViewDegrees = kOrbitFieldOfViewDegrees;
  return pose;
}

} // namespace

CameraPose DrivingSession::cameraPose(const CameraMode cameraMode, const double dtSeconds, const double interpolation,
                                      const bool previewPendingOrbitStep) const {
  const sim::DriveState interpolatedState = interpolatedCameraState(interpolation);
  if (cameraMode == CameraMode::Hood) {
    return hoodCameraPoseOf(interpolatedState, body_.halfLengthMeters * 0.5);
  }
  if (cameraMode == CameraMode::Orbit) {
    const double orbitAngle = orbitAngleRadians_ + (previewPendingOrbitStep ? dtSeconds * kOrbitAngularSpeedRadiansPerSecond : 0.0);
    return orbitCameraPoseOf(interpolatedState, orbitAngle);
  }
  const sim::ChaseCar chaseCar = chaseCarFromState(interpolatedState);
  const ChaseFrameUpdate chaseUpdate = advanceChaseState(chaseState_, cameraLook_, chaseCar, dtSeconds);
  const sim::ChaseView chaseView = sim::chaseViewOf(chaseUpdate.state, chaseCar);
  return CameraPose{chaseView.positionMeters, chaseView.targetMeters, chaseView.fieldOfViewDegrees};
}

void DrivingSession::advanceOrbitCamera(const double dtSeconds) {
  orbitAngleRadians_ += dtSeconds * kOrbitAngularSpeedRadiansPerSecond;
}

void DrivingSession::commitCameraFrame(const CameraMode cameraMode, const double dtSeconds, const double interpolation,
                                       const bool advanceOrbit) {
  if (advanceOrbit) {
    advanceOrbitCamera(dtSeconds);
  }
  if (cameraMode != CameraMode::Chase) {
    return;
  }
  const sim::DriveState interpolatedState = interpolatedCameraState(interpolation);
  const ChaseFrameUpdate update = advanceChaseState(chaseState_, cameraLook_, chaseCarFromState(interpolatedState), dtSeconds);
  chaseState_ = update.state;
  cameraLook_ = update.look;
}

} // namespace vehiclecraft::session
