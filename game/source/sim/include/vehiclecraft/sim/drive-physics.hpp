#pragma once

#include <array>
#include <functional>
#include <optional>
#include <vector>

#include "vehiclecraft/sim/drive-dynamics.hpp"
#include "vehiclecraft/sim/terrain.hpp"
#include "vehiclecraft/sim/vehicle-physics.hpp"

namespace vehiclecraft::sim {

inline constexpr double kPhysicsStepSeconds = 1.0 / 120.0;
// Barriers are centered on the wall lines: the car stops at their face, half a thickness before.
inline constexpr double kBarrierThicknessMeters = 0.5;
// Speed bump profile: a smooth hump this long (travel direction) and high.
inline constexpr double kBumpLengthMeters = 3.2;
inline constexpr double kBumpHeightMeters = 0.16;

struct DriveInput {
  bool isThrottlePressed = false;
  // Brakes while rolling forward; held at a standstill it reverses.
  bool isBrakePressed = false;
  bool isLeftPressed = false;
  bool isRightPressed = false;
  bool isHandbrakeEngaged = false;
  // Nitro held (arcade only, handling spec §2.4).
  bool isNitroPressed = false;
  // Manual shift held; the edge between steps is what changes the gear (§1.8).
  bool isShiftUpPressed = false;
  bool isShiftDownPressed = false;
};

// Driver assist toggles of the pause menu (semi-sim only; the arcade always drives with them on, §2.3).
struct DrivingAssists {
  bool isTractionControlEnabled = true;
  bool isStabilityControlEnabled = true;
  bool isAntilockBrakingEnabled = true;
  bool isManualGearboxEnabled = false;
};

inline constexpr DriveInput kNoDriveInput{};

enum class ArcadeDriftPhase { Held, Recovering };

// An arcade drift (ADR-30): the side it turns to, and whether the key still holds it or the car is straightening out of it.
struct ArcadeDrift {
  int direction = 1;
  ArcadeDriftPhase phase = ArcadeDriftPhase::Held;
};

struct DriveState {
  double xMeters = 0.0;
  double zMeters = 0.0;
  // Radians about +Y: 0 faces +Z, π/2 faces +X; turning left increases it.
  double headingRadians = 0.0;
  double velocityXMetersPerSecond = 0.0;
  double velocityZMetersPerSecond = 0.0;
  // Front wheel angle in radians, positive to the left.
  double steerRadians = 0.0;
  // Vertical state of the body: contact-plane height, vertical speed and last ground slope (frozen in the air); `isAirborne` below.
  double heightMeters = 0.0;
  double verticalVelocityMetersPerSecond = 0.0;
  double groundSlope = 0.0;
  // Impact speed of the last landing (m/s, positive), nonzero only on the touchdown step after a real drop (backlog F4).
  double landingImpulseMetersPerSecond = 0.0;
  // Rotation speed about +Y in rad/s (positive turning left); the arcade model has none and keeps 0.
  double yawRateRadiansPerSecond = 0.0;
  // Accelerations of the previous step, which the dynamics read to move load between the wheels.
  double previousLongitudinalAccelerationMetersPerSecondSquared = 0.0;
  double previousLateralAccelerationMetersPerSecondSquared = 0.0;
  // Engine speed for the HUD; 0 in the arcade model.
  double engineRevolutionsPerMinute = 0.0;
  // Largest demanded share of the tire grip over the wheels (above 1 a wheel slides); 0 in the arcade model.
  double gripUtilization = 0.0;
  // Nitro bottle of the arcade: full at the start and at every lap start, drained while in use (§2.4).
  double nitroFraction = 1.0;
  // Seconds the current arcade drift has lasted, for the completion bonus (§2.4).
  double arcadeDriftDurationSeconds = 0.0;
  // Rear lateral grip left by the handbrake ramp of §2.2.2 (1 outside the arcade handbrake).
  double rearGripFactor = 1.0;
  // Seconds left of the tap boost after a key press or inversion (§2.1.6); the previous key direction feeds the edge.
  double steerTouchTimerSeconds = 0.0;
  double previousSteerKeyDirection = 0.0;
  // Relaxed tire slip angles and gearbox/lockup timers carried between steps (§1.1, §1.5, §1.8).
  double frontSlipAngleRadians = 0.0;
  double rearSlipAngleRadians = 0.0;
  double shiftTimerSeconds = 0.0;
  double timeInCurrentGearSeconds = 0.0;
  double brakeHeldSeconds = 0.0;
  // Per-wheel steer angles after the Ackermann geometry of §2.1.7 (inner wheel turns more); the bicycle angle stays in `steerRadians`.
  double steerAngleLeftRadians = 0.0;
  double steerAngleRightRadians = 0.0;
  // HUD-only readings of the last step (per-wheel grip, torque split, assists); at rest in the arcade model.
  DriveTelemetry telemetry;
  // Ring of the last steer keys sampled per step, the moving average of §2.1 over a 0.5 s window at 120 Hz.
  std::array<double, 60> steerInputHistory{};
  // Gearbox gear, 0 being the first; the arcade model has no gearbox and keeps 0.
  int gearIndex = 0;
  int steerInputHistoryCount = 0;
  int steerInputHistoryIndex = 0;
  // The drift the arcade style holds as a game state (ADR-30); nothing outside it and always nothing in sim-cade.
  std::optional<ArcadeDrift> arcadeDrift;
  // Body above the ground at the current position: false on contact, true in flight (vertical model, §2.3).
  bool isAirborne = false;
  bool isSlipping = false;
  // A drift the handbrake started and the car still holds (ADR-28); always false in the arcade model.
  bool isDriftHeld = false;
  bool isNitroActive = false;
  bool isReverseGearSelected = false;
  bool wasShiftUpPressed = false;
  bool wasShiftDownPressed = false;
};

struct DriveBody {
  double wheelbaseMeters = 0.0;
  double halfLengthMeters = 0.0;
  double halfWidthMeters = 0.0;
  // Maximum front inner wheel angle in radians, read from the asset's `wheel-steer` pivot limits.
  double maximumSteerRadians = 0.0;
  // Nothing when the asset has no physics summary or the dynamics refuse it: the car then drives with the arcade model.
  std::optional<DriveDynamics> dynamics;
};

// Forward unit vector (x, z) of an axis convention.
std::array<double, 2> forwardVectorOf(ForwardAxisKind forwardAxis);

// Physics size of a car, read from its geometry metadata (any forward axis, pivot mode or scale).
DriveBody driveBodyOf(const VehicleGeometryMetadata& metadata);

// Signed speed along the heading (m/s, negative in reverse).
double forwardSpeedOf(const DriveState& state);

// Body sideslip of the state (rad): positive when the nose points left of where the car travels.
double sideslipRadiansOf(const DriveState& state);

// Grip-use bands of the HUD telemetry (backlog G2): comfortable below the limit band, sliding above it.
inline constexpr double kGripUtilizationLimitBandStart = 0.90;
inline constexpr double kGripUtilizationSlidingBandStart = 1.10;
// The shift light lights this many rpm below the (possibly nitro-lifted) redline.
inline constexpr double kShiftLightBelowRedlineRevolutionsPerMinute = 300.0;

enum class GripUtilizationBand { Comfortable, Limit, Sliding };

// What the driving HUD shows beyond speed/gear, as pure data read from one state (backlog G2).
struct DriveTelemetryView {
  double sideslipDegrees = 0.0;
  double gripUtilization = 0.0;
  GripUtilizationBand gripBand = GripUtilizationBand::Comfortable;
  double driftDurationSeconds = 0.0;
  bool hasDrift = false;
  bool isAntilockActive = false;
  bool isTractionControlActive = false;
  bool isStabilityControlActive = false;
  bool isShiftLightOn = false;
};

// Telemetry view of a state; `redlineRevolutionsPerMinute` is 0 for a car with no engine readout.
DriveTelemetryView driveTelemetryViewOf(const DriveState& state, double redlineRevolutionsPerMinute);

// Height a speed bump adds at (x, z): zero away from every bump.
double bumpHeightAt(double xMeters, double zMeters, const std::vector<TrackBump>& bumps);

// Height of the ground at (x, z): the terrain plus any speed bump on it.
double groundHeightAt(double xMeters, double zMeters, const std::vector<TrackBump>& bumps, const TerrainGrid& terrainGrid);

struct GroundUnderAxles {
  double heightMeters = 0.0;
  // Rise over wheelbase, positive nose up.
  double slope = 0.0;
  bool isOnBump = false;
};

// Ground under the two axles: body height, slope and whether an axle sits on a speed bump.
GroundUnderAxles groundHeightAtAxles(double xMeters, double zMeters, double headingRadians, double wheelbaseMeters,
                                     const std::vector<TrackBump>& bumps, const TerrainGrid& terrainGrid);

// Level ground with no bump, for driving tests that must not depend on the circuit relief.
GroundUnderAxles flatGroundAt(double xMeters, double zMeters, double headingRadians, double wheelbaseMeters);

enum class DrivingStyleKind { Arcade, Simcade };

enum class TrackSurfaceKind { Asphalt, Sidewalk, Grass };

struct TrackSurface {
  TrackSurfaceKind kind = TrackSurfaceKind::Asphalt;
  double frictionFactor = 1.0;
  double rollingResistanceFactor = 1.0;
};

using SurfaceSampler = std::function<TrackSurface(double xMeters, double zMeters)>;
using GroundSampler = std::function<GroundUnderAxles(double xMeters, double zMeters, double headingRadians, double wheelbaseMeters)>;

struct TrackPoint {
  double xMeters = 0.0;
  double zMeters = 0.0;
};

using TrackRing = std::vector<TrackPoint>;

struct StepDriveRequest {
  const DriveState* state = nullptr;
  DriveInput input;
  const DriveBody* body = nullptr;
  // Collision rings (closed), in order; the car is pushed out of every wall segment it touches.
  const std::vector<TrackRing>* walls = nullptr;
  double dtSeconds = kPhysicsStepSeconds;
  // Surface sampler by world position; empty means asphalt everywhere.
  const SurfaceSampler* surfaceOf = nullptr;
  // Driving style (ADR-30); the default matches the model the physics tests pin (sim-cade).
  DrivingStyleKind drivingStyle = DrivingStyleKind::Simcade;
  // Pause-menu assist toggles; the defaults are every assist on with the automatic gearbox.
  DrivingAssists assists;
  // Ground under the axles; empty means level ground (the game always passes the circuit ground).
  const GroundSampler* groundOf = nullptr;
};

// One physics step. Both styles run the tire dynamics when the body has them; the kinematic arcade model is only the fallback
// for a car without a usable physics summary.
DriveState stepDrive(const StepDriveRequest& request);

// Wheel angle (rad) a held key asks for in the arcade model: it shrinks with speed so the car does not spin out at the top.
double steerRangeRadiansOf(const DriveBody& body, double aheadSpeedMetersPerSecond);

} // namespace vehiclecraft::sim
