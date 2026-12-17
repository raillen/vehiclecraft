#pragma once

#include <memory>
#include <optional>

#include "vehiclecraft/sim/body-attitude.hpp"
#include "vehiclecraft/sim/car-pose.hpp"
#include "vehiclecraft/sim/chase-camera.hpp"
#include "vehiclecraft/sim/drive-physics.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::session {

// The pose types live in the sim (plain data); the session computes them and the render layer only reads them.
using sim::CameraMode;
using sim::CameraPose;
using sim::CarPose;

// One driving session: fixed 120 Hz steps with an accumulator, attitude and wheel travel, lap timing and cameras.
// Owns the vehicle and circuit definitions (kept unmoved so the geometry metadata pointer stays valid).
class DrivingSession {
public:
  DrivingSession(std::unique_ptr<world::VehicleDefinition> vehicleDefinition,
                 std::shared_ptr<const world::CircuitDefinition> circuitDefinition, sim::DrivingStyleKind drivingStyle);

  void resetToStart();
  void setDrivingStyle(sim::DrivingStyleKind drivingStyle);
  // Pause-menu toggles (§1.5/§1.8); they persist across restarts and style changes within the session.
  void setDrivingAssists(const sim::DrivingAssists& assists) {
    drivingAssists_ = assists;
  }
  sim::DrivingAssists drivingAssists() const {
    return drivingAssists_;
  }
  void setCameraLook(const sim::ChaseLook& look);
  sim::ChaseLook cameraLook() const {
    return cameraLook_;
  }

  // Advances the simulation by the elapsed frame time (clamped to a quarter second), returns the number of fixed steps run.
  int advance(const sim::DriveInput& input, double elapsedSeconds);
  // Exactly one fixed step of 1/120 s with the given input.
  void stepOnce(const sim::DriveInput& input);

  // `interpolation` is the share of the next fixed step already accumulated (0 = previous step, 1 = the current state; the default).
  CarPose carPose(double interpolation = 1.0) const;
  // Pure preview of the camera pose: never mutates chase or orbit state, so a skipped frame changes nothing.
  // previewPendingOrbitStep previews an uncommitted step (e.g. menu preview); driving steps advance orbit in stepOnce.
  CameraPose cameraPose(CameraMode cameraMode, double dtSeconds, double interpolation = 1.0, bool previewPendingOrbitStep = false) const;
  // Advances the orbit camera angle only when the caller wants that frame to count for the orbit animation.
  void advanceOrbitCamera(double dtSeconds);
  // Commits camera state mutations for a frame that beginFrame() actually accepted (optional orbit step and chase state).
  void commitCameraFrame(CameraMode cameraMode, double dtSeconds, double interpolation = 1.0, bool advanceOrbit = true);
  // Visual interpolation fraction between the previous and the current 120 Hz state (0..1).
  double interpolationFraction() const;

  const sim::DriveState& state() const {
    return state_;
  }
  const sim::DriveBody& body() const {
    return body_;
  }
  const world::VehicleDefinition& vehicle() const {
    return *vehicleDefinition_;
  }
  const world::CircuitDefinition& circuit() const {
    return *circuitDefinition_;
  }
  sim::DrivingStyleKind drivingStyle() const {
    return drivingStyle_;
  }
  sim::BodyAttitude bodyAttitude() const {
    return bodyAttitude_;
  }
  double simulationTimeSeconds() const {
    return simulationTimeSeconds_;
  }
  double currentLapTimeSeconds() const {
    return simulationTimeSeconds_ - lapStartedAtSeconds_;
  }
  std::optional<double> lastLapTimeSeconds() const {
    return lastLapTimeSeconds_;
  }
  std::optional<double> bestLapTimeSeconds() const {
    return bestLapTimeSeconds_;
  }
  int lapNumber() const {
    return lapNumber_;
  }
  int accumulatedSamples() const {
    return accumulatedSamples_;
  }

  // Input that follows the centerline (headless autopilot and captures).
  sim::DriveInput autopilotInput() const;

private:
  void stepAttitudeAndWheels();
  void updateLapTiming();
  sim::DriveState interpolatedCameraState(double interpolation) const;

  std::unique_ptr<world::VehicleDefinition> vehicleDefinition_;
  std::shared_ptr<const world::CircuitDefinition> circuitDefinition_;
  sim::DriveBody body_;
  sim::VehicleGeometryMetadata geometryMetadata_;
  std::optional<sim::BodyAttitudeSpec> attitudeSpec_;
  sim::SurfaceSampler surfaceSampler_;
  sim::GroundSampler groundSampler_;

  sim::DriveState state_;
  sim::DriveState previousState_;
  sim::DriveInput lastDriveInput_;
  sim::BodyAttitude bodyAttitude_;
  sim::BodyAttitude previousBodyAttitude_;
  double wheelTravelRadians_ = 0.0;
  double previousWheelTravelRadians_ = 0.0;
  // Spring and damper that smooth the rendered body height over bumps and steps (backlog F10).
  double visualHeightMeters_ = 0.0;
  double visualVerticalVelocityMetersPerSecond_ = 0.0;
  double previousVisualHeightMeters_ = 0.0;
  double pendingSeconds_ = 0.0;
  double simulationTimeSeconds_ = 0.0;
  sim::DrivingStyleKind drivingStyle_;
  sim::DrivingAssists drivingAssists_;
  sim::ChaseState chaseState_;
  sim::ChaseLook cameraLook_;
  double orbitAngleRadians_ = 0.0;

  int previousSampleIndex_ = 0;
  int accumulatedSamples_ = 0;
  double lapStartedAtSeconds_ = 0.0;
  std::optional<double> lastLapTimeSeconds_;
  std::optional<double> bestLapTimeSeconds_;
  int lapNumber_ = 1;
};

} // namespace vehiclecraft::session
