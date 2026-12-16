#pragma once

#include <array>
#include <numbers>
#include <optional>

#include "vehiclecraft/sim/engine-curve.hpp"
#include "vehiclecraft/sim/vehicle-physics.hpp"

namespace vehiclecraft::sim {

// Model constants of the driving dynamics (ported from `drive-dynamics.ts`; provenance labels kept in comments).
// Slip angle of the lateral force peak of a passenger tire, the low end of the 9–11° measured band (`dossie`).
inline constexpr double kTireSlipAngleAtPeakRadians = (9.0 * std::numbers::pi) / 180.0;
// Shape factor `C` of the lateral magic formula (Pacejka, typical 1.3).
inline constexpr double kTireShapeFactor = 1.3;
// Lateral grip of the rear axle over the front one (`design-range`).
inline constexpr double kRearLateralGripFactor = 1.08;
// The anti-lock brakes keep this share of the brake force even at the lateral limit (`design-range`).
inline constexpr double kAntilockMinimumBrakeShare = 0.3;
// The rear axle keeps only this share under anti-lock braking (`design-range`, ADR-24).
inline constexpr double kAntilockMinimumRearBrakeShare = 0.1;
// The traction control keeps this share of the drive force at the lateral limit (`design-range`).
inline constexpr double kTractionControlMinimumDriveShare = 0.2;
// Body sideslip at which the stability control starts / acts in full (`design-range`).
inline constexpr double kStabilityControlStartSideslipRadians = (8.0 * std::numbers::pi) / 180.0;
inline constexpr double kStabilityControlFullSideslipRadians = (14.0 * std::numbers::pi) / 180.0;
// The stability control judges the sideslip this many seconds ahead at its present rate (`design-range`).
inline constexpr double kStabilityControlLookaheadSeconds = 0.3;
// How fast (1/s) the stability control cancels the growth of the sideslip (`design-range`).
inline constexpr double kStabilityControlRatePerSecond = 8.0;
// Below this forward speed (m/s) the stability control stays off.
inline constexpr double kStabilityControlMinimumSpeedMetersPerSecond = 5.0;
// Floor of the slip-angle denominator; below it the kinematic model takes over (`design-range`).
inline constexpr double kMinimumSlipSpeedMetersPerSecond = 1.0;
// How fast the yaw rate relaxes to the kinematic one at a crawl (`design-range`).
inline constexpr double kLowSpeedYawRecoveryRatePerSecond = 10.0;
// The `GRIP` of the arcade model, kept for the sideways speed of a car that barely moves (`derived`).
inline constexpr double kLowSpeedLateralDampingRatePerSecond = 9.0;
// The pedal asks for the whole friction limit; each axle then caps it at `μ · N` (`design-range`).
inline constexpr double kFullBrakeFrictionDemandFraction = 0.95;
// Share of the pedal demand sent to the front axle (`design-range`).
inline constexpr double kDefaultBrakeFrontBiasRatio = 0.65;
// Rear-axle share of `μ · N_rear` the handbrake asks for (`design-range`).
inline constexpr double kHandbrakeRearForceFraction = 0.85;
// Grip use past which the car counts as sliding (`design-range`).
inline constexpr double kSlidingGripUtilization = 1.1;
// `HANDBRAKE_GRIP / GRIP` of the arcade model (1.6 / 9) (`derived`).
inline constexpr double kHandbrakeRearCorneringStiffnessFraction = 1.6 / 9.0;
// Lift-off drag as a share of the engine torque at the same speed (`design-range`).
inline constexpr double kEngineBrakingTorqueFraction = 0.15;
// A lower gear is chosen only when it pulls this much harder than the current one (`design-range`).
inline constexpr double kGearDownshiftForceMarginFraction = 1.05;
// Arcade downshift hysteresis (backlog F1): the lower gear is taken only below this share of the
// (possibly nitro-lifted) redline and only when it pulls this much harder, so the box cannot hunt
// between the shift-up point just below the redline and an immediate shift back down.
inline constexpr double kArcadeDownshiftMaximumRedlineShare = 0.82;
inline constexpr double kArcadeDownshiftForceMarginFraction = 1.15;
// Minimum seconds in a gear before the arcade automatic box may shift again (`design-range`).
inline constexpr double kArcadeMinimumGearHoldSeconds = 0.5;
// `REVERSE / ENGINE` of the arcade model (3 / 7) (`derived`).
inline constexpr double kReverseForceFraction = 3.0 / 7.0;
// The `REVERSE_TOP` of the arcade model (`derived`).
inline constexpr double kReverseMaximumSpeedMetersPerSecond = 6.0;
// The brake pedal brakes above this forward speed and reverses below it (the arcade rule).
inline constexpr double kBrakePedalReverseSpeedThresholdMetersPerSecond = 0.3;
// Drag area of a car whose summary has no `aero` (middle of the 0.62–0.72 m² band the dyno uses).
inline constexpr double kFallbackDragAreaSquareMeters = 0.67;
// Tire relaxation length: the slip angle chases the kinematic one over this rolling distance (`design-range`, handling spec §1.1).
inline constexpr double kTireRelaxationLengthMeters = 0.45;
// Arcade relaxation length: shorter than the sim-cade one, so the front still answers crisply (backlog F2).
inline constexpr double kArcadeTireRelaxationLengthMeters = 0.30;
// How much a wheel's grip falls as its load rises above the static one (`design-range`, handling spec §1.2).
inline constexpr double kLoadSensitivity = 0.12;
inline constexpr double kLoadSensitivityMinimumFactor = 0.75;
inline constexpr double kLoadSensitivityMaximumFactor = 1.15;
// Extra grip lost while sliding past the friction ellipse peak (`design-range`, handling spec §1.3).
inline constexpr double kSlideGripDrop = 0.12;
// Arcade load sensitivity and slide drop, reduced against the sim-cade values (backlog F3).
inline constexpr double kArcadeLoadSensitivity = 0.08;
inline constexpr double kArcadeLoadSensitivityMinimumFactor = 0.80;
inline constexpr double kArcadeLoadSensitivityMaximumFactor = 1.12;
inline constexpr double kArcadeSlideGripDrop = 0.08;
// Lift area of a car whose summary carries none (`design-range`, handling spec §1.4).
inline constexpr double kFallbackLiftAreaSquareMeters = 0.25;
// Share of the downforce the front axle carries (`design-range`, handling spec §1.4).
inline constexpr double kDownforceFrontShare = 0.45;
// Grip the driven wheels lose at a standstill with the traction control off, fading out by this speed (`design-range`, §1.5).
inline constexpr double kRawWheelspinGripLoss = 0.35;
inline constexpr double kRawWheelspinMaximumSpeedMetersPerSecond = 15.0;
// Full braking without the accelerator this long locks the wheels with the anti-lock off (`design-range`, §1.5).
inline constexpr double kLockupDelaySeconds = 0.3;
inline constexpr double kLockedGripLoss = 0.25;
inline constexpr double kLockedFrontLateralShare = 0.1;
// Yaw acceleration ceilings in rad/s² (`design-range`, handling spec §1.7 and §2.3).
inline constexpr double kYawAccelerationCeilingWithStabilityRadiansPerSecondSquared = 7.0;
inline constexpr double kYawAccelerationCeilingWithoutStabilityRadiansPerSecondSquared = 11.0;
inline constexpr double kCountersteerYawCeilingFactor = 1.4;
inline constexpr double kCountersteerDriftThresholdRadians = 0.1;
inline constexpr double kArcadeYawAccelerationCeilingRadiansPerSecondSquared = 9.0;
inline constexpr double kArcadeCountersteerYawCeilingRadiansPerSecondSquared = 14.0;
// Seconds without drive force while a manual shift engages (`design-range`, handling spec §1.8).
inline constexpr double kShiftDurationSeconds = 0.15;
// Seconds without drive force in an arcade gear change (`design-range`, handling spec §2.5).
inline constexpr double kArcadeShiftDurationSeconds = 0.08;
// The arcade box shifts this far below the redline (`design-range`, handling spec §2.5).
inline constexpr double kArcadeShiftBelowRedlineRevolutionsPerMinute = 100.0;
// Brake-and-throttle below this speed spins the driven wheels (`design-range`, handling spec §1.9).
inline constexpr double kBurnoutMaximumSpeedMetersPerSecond = 4.0;
// Arcade tire grip over the summary friction (`design-range`, handling spec §2.3).
inline constexpr double kArcadeFrictionFactor = 1.25;
// Arcade downforce over the summary lift area (`design-range`, handling spec §2.3).
inline constexpr double kArcadeLiftAreaFactor = 2.0;
// Body sideslip where the arcade stability control starts (`design-range`, handling spec §2.3).
inline constexpr double kArcadeStabilityControlStartSideslipRadians = (25.0 * std::numbers::pi) / 180.0;
// Nitro: engine torque multiplier and limiter lift while the bottle lasts (`design-range`, handling spec §2.4).
inline constexpr double kNitroTorqueFactor = 1.45;
inline constexpr double kNitroRedlineFactor = 1.12;
// Bottle drained per second while in use, and refilled per second outside it (`design-range`, handling spec §2.4).
inline constexpr double kNitroDrainPerSecond = 0.2;
inline constexpr double kNitroRefillPerSecond = 0.02;
// Bottle gained when a drift longer than the minimum is completed (`design-range`, handling spec §2.4).
inline constexpr double kNitroDriftCompletionBonus = 0.1;
inline constexpr double kNitroDriftMinimumSeconds = 1.5;
// How hard (1/s over the yaw inertia) the drift assistant pushes back against the spin (`design-range`, handling spec §2.2.4).
// The base value holds the drift equilibrium; a catch term up to the spec's 6/s bleeds a fast spin on entry.
inline constexpr double kDriftAssistantYawDampingPerSecond = 2.0;
inline constexpr double kDriftAssistantCatchYawDampingPerSecond = 4.0;
// Yaw rate above which the catch term fades in, and over how much yaw rate it reaches full (§2.2.4).
inline constexpr double kDriftAssistantCatchThresholdRadiansPerSecond = 0.8;
inline constexpr double kDriftAssistantCatchSpanRadiansPerSecond = 0.8;

// Numbers of one car for the driving dynamics, read from the physics summary.
struct DriveDynamics {
  double massKilograms = 0.0;
  double centerOfMassHeightMeters = 0.0;
  double wheelbaseMeters = 0.0;
  double frontWeightFraction = 0.0;
  double centerOfMassToFrontAxleMeters = 0.0;
  double centerOfMassToRearAxleMeters = 0.0;
  double yawInertiaKilogramSquareMeters = 0.0;
  double averageTrackMeters = 0.0;
  double frictionCoefficient = 0.0;
  double rollingResistanceCoefficient = 0.0;
  double dragAreaSquareMeters = 0.0;
  // Lift area (`ClA`) for the downforce, already resolved with the fallback when the summary carries none.
  double liftAreaSquareMeters = 0.0;
  DrivenAxlesKind drivenAxles = DrivenAxlesKind::Front;
  DrivetrainView drivetrain;
};

// The dynamics of a car from its physics summary, or nothing when any number is unusable.
// `groundLevelMeters` is the ground in the frame of `centerOfMassMeters` (0 unless the pivot mode moves the origin).
std::optional<DriveDynamics> driveDynamicsFromPhysicsSummary(const VehiclePhysicsSummary& physicsSummary, double groundLevelMeters = 0.0);

// What one step did, read for the driving HUD only: nothing in the physics reads it back.
struct DriveTelemetry {
  // Grip use of each wheel: front-left, front-right, rear-left, rear-right.
  std::array<double, 4> wheelGripUtilizations{0.0, 0.0, 0.0, 0.0};
  // Share of the drive force sent to the front axle: 0 rear-wheel drive, 1 front-wheel drive, the load share in all-wheel drive.
  double frontDriveShare = 0.0;
  bool isAntilockActive = false;
  bool isTractionControlActive = false;
  bool isStabilityControlActive = false;
  // The driven wheels spin without moving the car (brake-and-throttle burnout, handling spec §1.9).
  bool isWheelspinning = false;
};

inline constexpr DriveTelemetry kAtRestTelemetry{};

struct DynamicsControls {
  bool isThrottlePressed = false;
  bool isBrakePressed = false;
  bool isHandbrakeEngaged = false;
  bool isLeftPressed = false;
  bool isRightPressed = false;
  // A drift the handbrake started and the car still holds (ADR-28).
  bool isDriftHeld = false;
  // The arcade style drives the same dynamics with its own grip, ceilings and assists always on.
  bool isArcadeStyle = false;
  // The car is in an arcade drift (handling spec §2.2), which narrows the rear grip and feeds the drift assistant.
  bool isArcadeDrifting = false;
  // Rear lateral grip left by the handbrake ramp (1 outside the arcade, handling spec §2.2.2).
  double rearGripFactor = 1.0;
  // Driver assist toggles (semi-sim only); turning one off adds the raw behavior of handling spec §1.5.
  bool isTractionControlEnabled = true;
  bool isStabilityControlEnabled = true;
  bool isAntilockBrakingEnabled = true;
  // Manual gearbox (semi-sim only): the gear stays where the shift edges put it and the engine hits the limiter.
  bool isManualGearboxEnabled = false;
  bool isShiftUpPressed = false;
  bool isShiftDownPressed = false;
  // Engine torque multiplier and limiter lift while nitro flows (1 outside the arcade).
  double nitroTorqueFactor = 1.0;
  double redlineFactor = 1.0;
  // Off the ground no tire or brake touches the road: only aerodynamic drag and the low-speed yaw damping act.
  bool isAirborne = false;
};

// State in the car frame: ahead along the heading, side to the left, yaw positive turning left.
struct DynamicsMotion {
  double aheadSpeedMetersPerSecond = 0.0;
  double sideSpeedMetersPerSecond = 0.0;
  double yawRateRadiansPerSecond = 0.0;
  double steerAngleRadians = 0.0;
  int gearIndex = 0;
  double previousLongitudinalAccelerationMetersPerSecondSquared = 0.0;
  double previousLateralAccelerationMetersPerSecondSquared = 0.0;
  // Relaxed tire slip angles of the previous step (handling spec §1.1).
  double frontSlipAngleRadians = 0.0;
  double rearSlipAngleRadians = 0.0;
  // Seconds left of the no-traction window of the current gear change.
  double shiftTimerSeconds = 0.0;
  // Seconds spent in the current gear (the arcade automatic box minimum hold, backlog F1).
  double timeInCurrentGearSeconds = 0.0;
  // Seconds of full braking without the accelerator held so far (wheel lockup, §1.5).
  double brakeHeldSeconds = 0.0;
  // The manual box sits in reverse, below the first gear (§1.8).
  bool isReverseGearSelected = false;
};

// Per-axle surface multipliers sampled by the caller (front first, rear second).
struct DynamicsSurface {
  std::array<double, 2> frictionFactors{1.0, 1.0};
  std::array<double, 2> rollingResistanceFactors{1.0, 1.0};
};

struct DynamicsStepResult {
  double aheadSpeedMetersPerSecond = 0.0;
  double sideSpeedMetersPerSecond = 0.0;
  double yawRateRadiansPerSecond = 0.0;
  int gearIndex = 0;
  double longitudinalAccelerationMetersPerSecondSquared = 0.0;
  double lateralAccelerationMetersPerSecondSquared = 0.0;
  double engineRevolutionsPerMinute = 0.0;
  // Largest demanded share of the tire grip over the wheels, before the friction circle clips it.
  double gripUtilization = 0.0;
  bool isSlipping = false;
  DriveTelemetry telemetry;
  // Relaxed slip angles, shift timer and lockup timer after this step, to feed the next one.
  double frontSlipAngleRadians = 0.0;
  double rearSlipAngleRadians = 0.0;
  double shiftTimerSeconds = 0.0;
  double timeInCurrentGearSeconds = 0.0;
  double brakeHeldSeconds = 0.0;
  bool isReverseGearSelected = false;
  // Lateral force each axle delivered this step (the relaxation acceptance test reads the front one).
  double frontLateralForceNewtons = 0.0;
  double rearLateralForceNewtons = 0.0;
};

} // namespace vehiclecraft::sim
