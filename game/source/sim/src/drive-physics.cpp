#include "vehiclecraft/sim/drive-physics.hpp"

#include <numbers>

#include "vehiclecraft/sim/drive-dynamics-step.hpp"
#include "vehiclecraft/sim/math-functions.hpp"
#include "vehiclecraft/sim/ring-index.hpp"

namespace vehiclecraft::sim {
namespace {

// Arcade feel constants, the same for every car (tuned by hand in the TypeScript model).
constexpr double kArcadeEngineAccelerationMetersPerSecondSquared = 7.0;
constexpr double kArcadeTopSpeedMetersPerSecond = 30.0;
constexpr double kArcadeBrakeMetersPerSecondSquared = 16.0;
constexpr double kArcadeReverseMetersPerSecondSquared = 3.0;
constexpr double kArcadeReverseTopMetersPerSecond = 6.0;
constexpr double kArcadeHandbrakeMetersPerSecondSquared = 8.0;
constexpr double kArcadeRollingDragMetersPerSecondSquared = 0.5;
constexpr double kArcadeAirDragFactor = 0.0025;
constexpr double kArcadeGripPerSecond = 9.0;
constexpr double kArcadeHandbrakeGripPerSecond = 1.6;
constexpr double kDegreesPerHalfTurn = 180.0;
// Speed (m/s) at which the steering range is half of the parked one.
constexpr double kSteerFadeSpeedMetersPerSecond = 14.0;
constexpr double kSteerRateRadiansPerSecond = 2.5;
// Forward speeds (m/s) over which the dynamic steering hands over from the key angle of the arcade to the slip-angle assist.
constexpr double kSteerAssistStartSpeedMetersPerSecond = 3.0;
constexpr double kSteerAssistFullSpeedMetersPerSecond = 8.0;
// Seconds a held key takes to bring the front tires from straight to their peak slip angle (`design-range`, no source).
constexpr double kSteerAssistRampSeconds = 0.2;
// The wheels unwind this many times faster than they wind in (`design-range`, no source).
constexpr double kSteerAssistUnwindRateFactor = 3.0;
// Share of its peak slip angle at which a rear tire starts to take the front's slip target away (`design-range`, no source).
constexpr double kSteerAssistRearSlipStartShare = 0.6;
constexpr double kSteerAssistRearSlipEndShare = 1.0;
// The catch only counter-steers while the car turns faster than its grip carries (`design-range`, ADR-24).
constexpr double kSteerAssistYawUseStartShare = 0.7;
constexpr double kSteerAssistYawUseEndShare = 1.0;
// Body sideslip at which the catch counter-steers whatever the rotation (`design-range`, ADR-24).
constexpr double kSteerAssistSideslipStartRadians = (10.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kSteerAssistSideslipEndRadians = (18.0 * std::numbers::pi) / kDegreesPerHalfTurn;
// In a held drift the catch lets the car slide freely up to this sideslip (`design-range`, ADR-28).
constexpr double kDriftHoldCatchStartSideslipRadians = (25.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kDriftHoldCatchEndSideslipRadians = (40.0 * std::numbers::pi) / kDegreesPerHalfTurn;
// With no key, the wheels only line up with the front axle once the body slides past the first sideslip (`design-range`).
constexpr double kSteerReleaseAlignStartSideslipRadians = (4.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kSteerReleaseAlignEndSideslipRadians = (10.0 * std::numbers::pi) / kDegreesPerHalfTurn;
// A held drift ends once the body sideslip falls under this (`design-range`, ADR-28).
constexpr double kDriftHoldExitSideslipRadians = (6.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kWallBounceFactor = 0.25;
constexpr double kWallScrapePerSecond = 1.5;
// Contacts shallower than this turn the car along the wall (share of the difference per step).
constexpr double kSlideAngleRadians = (50.0 * std::numbers::pi) / 180.0;
constexpr double kSlideAlignShare = 0.3;
// Extra drag (m/s²) while a wheel axle is on a bump.
constexpr double kBumpDragMetersPerSecondSquared = 2.2;
// Steering of the handbrake turn in the arcade model.
constexpr double kArcadeHandbrakeTurnFactor = 1.5;
// Arcade/manual-free steering of §2.1: the key is averaged over half a second, the lock shrinks with speed, and a tap boost
// briefly raises the rate. All values are our tuning constants of the handling spec.
constexpr double kSteerInputWindowSeconds = 0.5;
constexpr double kSteerLockAtRestDegrees = 38.0;
constexpr double kSteerLockAtTopSpeedDegrees = 3.5;
constexpr double kSteerLockSpeedScaleMetersPerSecond = 9.0;
constexpr double kSteerHeldGainMaximum = 0.3;
constexpr double kSteerPedalBonusCoast = 0.4;
constexpr double kSteerPedalBonusBrake = 0.6;
constexpr double kSteerPedalBonusFadeSpeedMetersPerSecond = 60.0;
constexpr double kSteerRateFadeSpeedMetersPerSecond = 60.0;
constexpr double kSteerRateMinimumFactor = 0.35;
constexpr double kArcadeSteerRateDegreesPerSecond = 170.0;
constexpr double kSimcadeSteerRateDegreesPerSecond = 150.0;
constexpr double kSteerTouchBoostSeconds = 0.15;
constexpr double kSteerTouchBoostFactor = 1.5;
constexpr double kSteerMaximumAngleDegrees = 45.0;
constexpr double kCountersteerFullInputFactor = 0.95;
constexpr double kCountersteerNoInputFactor = 0.5;
// Arcade drift state of §2.2.3: wide hysteresis on the body sideslip, only at speed.
constexpr double kArcadeDriftEnterSideslipRadians = (15.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kArcadeDriftExitSideslipRadians = (5.0 * std::numbers::pi) / kDegreesPerHalfTurn;
constexpr double kArcadeDriftEnterSpeedMetersPerSecond = 12.0;
// Rear grip ramp of §2.2.2: fast in with the handbrake, slower back out.
constexpr double kRearGripFallPerSecond = 20.0;
constexpr double kRearGripRisePerSecond = 1.5;
constexpr double kRearGripMinimumFactor = 0.5;
// Airborne yaw damping of §2.3/§2.6, applied in both styles: below the low-yaw limit the yaw decays fast, above it slowly.
constexpr double kAirborneLowYawLimitRadiansPerSecond = 0.5;
constexpr double kAirborneLowYawDampingPerSecond = 4.0;
constexpr double kAirborneHighYawDampingPerSecond = 0.8;
// Tolerance for the contact test of the vertical state (`design-range`).
constexpr double kGroundContactToleranceMeters = 1e-6;
// Largest drop under the car in one step that the suspension follows instead of launching (`design-range`): absorbs the
// height jumps between the coarse terrain cells (up to ~0.15 m/step at top speed) while a real ledge still takes off.
constexpr double kGroundDropOffMeters = 0.2;
// Landing restitution returned once as upward vertical speed (share of the impact speed), and the impact that earns it (backlog F4).
constexpr double kLandingRestitution = 0.12;
constexpr double kLandingImpactMinimumVerticalSpeedMetersPerSecond = 1.5;
// Vertical speed cap the ground-follow suspension reports in contact (backlog F10): a bump shakes the body, not launches it.
constexpr double kMaximumGroundFollowVerticalSpeedMetersPerSecond = 1.5;
// Crest launch threshold (backlog F4): the implied ground-follow acceleration must drop faster than twice gravity, which the
// bilinear terrain grid's slope kinks do not reach but the bump crest does.
constexpr double kCrestLaunchMinimumDownwardAccelerationMetersPerSecondSquared = 2.0 * kGravityMetersPerSecondSquared;
// Degrees to radians for the constants above stated in degrees.
constexpr double kRadiansPerDegree = std::numbers::pi / kDegreesPerHalfTurn;

double keyDirectionOf(const DriveInput& input) {
  return (input.isLeftPressed ? 1.0 : 0.0) - (input.isRightPressed ? 1.0 : 0.0);
}

// Moves `value` toward 0 by at most `amount`.
double slowTowardZero(const double value, const double amount) {
  return absoluteValueOf(value) <= amount ? 0.0 : value - signOf(value) * amount;
}

// 0 → 1 as `value` goes from `start` to `end`.
double rampShareOf(const double value, const double start, const double end) {
  return clampValue((value - start) / (end - start), 0.0, 1.0);
}

// Closest point of segment a→b to (x, z).
TrackPoint closestPointOnSegment(const double xMeters, const double zMeters, const TrackPoint& firstPoint, const TrackPoint& secondPoint) {
  const double deltaX = secondPoint.xMeters - firstPoint.xMeters;
  const double deltaZ = secondPoint.zMeters - firstPoint.zMeters;
  const double lengthSquared = deltaX * deltaX + deltaZ * deltaZ;
  const double fraction =
      lengthSquared > 0.0
          ? clampValue(((xMeters - firstPoint.xMeters) * deltaX + (zMeters - firstPoint.zMeters) * deltaZ) / lengthSquared, 0.0, 1.0)
          : 0.0;
  return TrackPoint{firstPoint.xMeters + deltaX * fraction, firstPoint.zMeters + deltaZ * fraction};
}

// Pushes the car (three circles along its axis) out of every wall it touches.
DriveState collideWithWalls(DriveState state, const DriveBody& body, const std::vector<TrackRing>& walls, const double dtSeconds) {
  const double radiusMeters = body.halfWidthMeters + kBarrierThicknessMeters / 2.0;
  const double reachMeters = maximumOf(0.0, body.halfLengthMeters - body.halfWidthMeters);
  // Normal of the last wall touched.
  bool hasWallHit = false;
  double hitNormalX = 0.0;
  double hitNormalZ = 0.0;
  const std::array<double, 3> circleOffsets{reachMeters, 0.0, -reachMeters};
  for (const double offsetMeters : circleOffsets) {
    for (const TrackRing& wall : walls) {
      const double circleXMeters = state.xMeters + sineOf(state.headingRadians) * offsetMeters;
      const double circleZMeters = state.zMeters + cosineOf(state.headingRadians) * offsetMeters;
      for (const int segmentIndex : segmentsNearRing(wall, circleXMeters, circleZMeters, radiusMeters)) {
        const double currentCircleXMeters = state.xMeters + sineOf(state.headingRadians) * offsetMeters;
        const double currentCircleZMeters = state.zMeters + cosineOf(state.headingRadians) * offsetMeters;
        const TrackPoint& segmentStart = wall[static_cast<std::size_t>(segmentIndex)];
        const TrackPoint& segmentEnd = wall[(static_cast<std::size_t>(segmentIndex) + 1) % wall.size()];
        const TrackPoint closestPoint = closestPointOnSegment(currentCircleXMeters, currentCircleZMeters, segmentStart, segmentEnd);
        const double distance = hypotenuseOf(currentCircleXMeters - closestPoint.xMeters, currentCircleZMeters - closestPoint.zMeters);
        if (distance >= radiusMeters || distance < 1e-9) {
          continue;
        }
        const double normalX = (currentCircleXMeters - closestPoint.xMeters) / distance;
        const double normalZ = (currentCircleZMeters - closestPoint.zMeters) / distance;
        const double pushMeters = radiusMeters - distance;
        state.xMeters += normalX * pushMeters;
        state.zMeters += normalZ * pushMeters;
        // A hit away from the middle also turns the car, so it slides along the wall instead of pinning its nose.
        state.headingRadians +=
            ((normalX * cosineOf(state.headingRadians) - normalZ * sineOf(state.headingRadians)) * pushMeters * offsetMeters) /
            (body.halfLengthMeters * body.halfLengthMeters);
        const double intoWallSpeed = state.velocityXMetersPerSecond * normalX + state.velocityZMetersPerSecond * normalZ;
        if (intoWallSpeed < 0.0) {
          state.velocityXMetersPerSecond -= (1.0 + kWallBounceFactor) * intoWallSpeed * normalX;
          state.velocityZMetersPerSecond -= (1.0 + kWallBounceFactor) * intoWallSpeed * normalZ;
        }
        hasWallHit = true;
        hitNormalX = normalX;
        hitNormalZ = normalZ;
      }
    }
  }
  if (hasWallHit) {
    // Point the car along the wall; otherwise it keeps driving into it and loses its speed step by step.
    const double side = -hitNormalZ * sineOf(state.headingRadians) + hitNormalX * cosineOf(state.headingRadians) < 0.0 ? -1.0 : 1.0;
    const double alongRadians = arcTangentTwoOf(-hitNormalZ * side, hitNormalX * side);
    const double offRadians = arcTangentTwoOf(sineOf(alongRadians - state.headingRadians), cosineOf(alongRadians - state.headingRadians));
    if (absoluteValueOf(offRadians) < kSlideAngleRadians) {
      state.headingRadians += offRadians * kSlideAlignShare;
    }
    const double keepShare = maximumOf(0.0, 1.0 - kWallScrapePerSecond * dtSeconds);
    state.velocityXMetersPerSecond *= keepShare;
    state.velocityZMetersPerSecond *= keepShare;
  }
  return state;
}

struct ResolvedStepInput {
  DriveInput input;
  double dtSeconds = kPhysicsStepSeconds;
  DrivingStyleKind drivingStyle = DrivingStyleKind::Simcade;
  DrivingAssists assists;
  const SurfaceSampler* surfaceOf = nullptr;
  const GroundSampler* groundOf = nullptr;
};

TrackSurface surfaceAtPoint(const ResolvedStepInput& resolvedInput, const double xMeters, const double zMeters) {
  if (resolvedInput.surfaceOf != nullptr && *resolvedInput.surfaceOf) {
    return (*resolvedInput.surfaceOf)(xMeters, zMeters);
  }
  return TrackSurface{};
}

GroundUnderAxles groundAtPoint(const ResolvedStepInput& resolvedInput, const DriveState& state, const DriveBody& body) {
  if (resolvedInput.groundOf != nullptr && *resolvedInput.groundOf) {
    return (*resolvedInput.groundOf)(state.xMeters, state.zMeters, state.headingRadians, body.wheelbaseMeters);
  }
  return GroundUnderAxles{};
}

// Climbing slows and descending speeds up (gravity along the slope); a speed bump's hump also costs a little. In the air the wheels
// touch nothing, so neither slope gravity nor the bump acts on the car.
double aheadSpeedOnGround(const double aheadSpeed, const GroundUnderAxles& ground, const double dtSeconds, const bool isAirborne) {
  if (isAirborne) {
    return aheadSpeed;
  }
  const double afterGravity = aheadSpeed - kGravityMetersPerSecondSquared * ground.slope * dtSeconds;
  return ground.isOnBump ? slowTowardZero(afterGravity, kBumpDragMetersPerSecondSquared * dtSeconds) : afterGravity;
}

// Ground level in the frame of `centerOfMassMeters`: the lowest ground contact, taken back to scale 1 (the summary does not scale).
double groundLevelOf(const VehicleGeometryMetadata& metadata, const double wheelbaseMeters) {
  if (metadata.physicsSummary == nullptr || metadata.groundContacts.empty()) {
    return 0.0;
  }
  const double scale = wheelbaseMeters / metadata.physicsSummary->wheelbaseMeters;
  if (!std::isfinite(scale) || scale <= 0.0) {
    return 0.0;
  }
  double lowestContactMeters = metadata.groundContacts.front()[1];
  for (const std::array<double, 3>& contact : metadata.groundContacts) {
    lowestContactMeters = minimumOf(lowestContactMeters, contact[1]);
  }
  return lowestContactMeters / scale;
}

double nextSteerAngle(const DriveState& state, const DriveInput& input, const DriveBody& body, const double aheadSpeed,
                      const double dtSeconds) {
  const double rangeRadians = steerRangeRadiansOf(body, aheadSpeed);
  const double wantedRadians = keyDirectionOf(input) * rangeRadians;
  return state.steerRadians +
         clampValue(wantedRadians - state.steerRadians, -kSteerRateRadiansPerSecond * dtSeconds, kSteerRateRadiansPerSecond * dtSeconds);
}

struct SteerRates {
  double windRateRadiansPerSecond = 0.0;
  double unwindRateRadiansPerSecond = 0.0;
  double dtSeconds = 0.0;
};

// The smoothed key of §2.1 steps 1–4 and 6, computed from the stored history: the moving average over the window, the
// speed-shrunk lock, the held gain, the pedal bonus and the tap-boosted rate. The caller applies counter-steering (arcade)
// or its own slip-angle assist (sim-cade) on top of `targetRadians`.
struct SteerSmoothing {
  double keyAverage = 0.0;
  double targetRadians = 0.0;
  double rateRadiansPerSecond = 0.0;
  std::array<double, 60> history{};
  int historyCount = 0;
  int historyIndex = 0;
  double touchTimerSeconds = 0.0;
  double previousKeyDirection = 0.0;
};

SteerSmoothing steerSmoothingOf(const DriveState& state, const DriveInput& input, const DriveBody& body, const double aheadSpeed,
                                const double dtSeconds, const double baseRateDegreesPerSecond) {
  const double key = keyDirectionOf(input);
  SteerSmoothing smoothing;
  smoothing.history = state.steerInputHistory;
  smoothing.historyIndex = state.steerInputHistoryIndex;
  smoothing.history[static_cast<std::size_t>(smoothing.historyIndex)] = key;
  smoothing.historyIndex = (smoothing.historyIndex + 1) % static_cast<int>(smoothing.history.size());
  smoothing.historyCount = state.steerInputHistoryCount < static_cast<int>(smoothing.history.size())
                               ? state.steerInputHistoryCount + 1
                               : static_cast<int>(smoothing.history.size());
  smoothing.previousKeyDirection = key;
  const int windowSamples = static_cast<int>(clampValue(static_cast<double>(std::lround(kSteerInputWindowSeconds / dtSeconds)), 1.0,
                                                        static_cast<double>(smoothing.history.size())));
  double historySum = 0.0;
  for (int sampleOffset = 0; sampleOffset < windowSamples; ++sampleOffset) {
    const int sampleIndex = (smoothing.historyIndex - 1 - sampleOffset + static_cast<int>(smoothing.history.size())) %
                            static_cast<int>(smoothing.history.size());
    historySum += smoothing.history[static_cast<std::size_t>(sampleIndex)];
  }
  // The average divides by the whole window, so a one-step tap barely moves it and holding builds it over half a second.
  smoothing.keyAverage = historySum / static_cast<double>(windowSamples);
  const bool hasTouchEdge = key != 0.0 && key != state.previousSteerKeyDirection;
  const double touchTimerSeconds = hasTouchEdge ? kSteerTouchBoostSeconds : state.steerTouchTimerSeconds;
  smoothing.touchTimerSeconds = maximumOf(0.0, touchTimerSeconds - dtSeconds);
  const double speedMetersPerSecond = absoluteValueOf(aheadSpeed);
  const double lockDegrees =
      maximumOf(kSteerLockAtTopSpeedDegrees, kSteerLockAtRestDegrees / (1.0 + speedMetersPerSecond / kSteerLockSpeedScaleMetersPerSecond));
  const double heldGain = 1.0 + kSteerHeldGainMaximum * absoluteValueOf(smoothing.keyAverage);
  const double pedalBonusBase = input.isBrakePressed ? kSteerPedalBonusBrake : (input.isThrottlePressed ? 0.0 : kSteerPedalBonusCoast);
  const double pedalBonusRetention = 1.0 - 0.7 * clampValue(speedMetersPerSecond / kSteerPedalBonusFadeSpeedMetersPerSecond, 0.0, 1.0);
  const double pedalFactor = 1.0 + pedalBonusBase * pedalBonusRetention;
  const double bodyMaximumRadians =
      body.maximumSteerRadians > 0.0 ? body.maximumSteerRadians : kSteerMaximumAngleDegrees * kRadiansPerDegree;
  smoothing.targetRadians = clampValue(signOf(smoothing.keyAverage) * lockDegrees * kRadiansPerDegree * heldGain * pedalFactor,
                                       -bodyMaximumRadians, bodyMaximumRadians);
  if (smoothing.keyAverage == 0.0) {
    smoothing.targetRadians = 0.0;
  }
  const double rateSpeedFactor =
      1.0 - (1.0 - kSteerRateMinimumFactor) * clampValue(speedMetersPerSecond / kSteerRateFadeSpeedMetersPerSecond, 0.0, 1.0);
  const double touchFactor = touchTimerSeconds > 0.0 ? kSteerTouchBoostFactor : 1.0;
  smoothing.rateRadiansPerSecond = baseRateDegreesPerSecond * kRadiansPerDegree * rateSpeedFactor * touchFactor;
  return smoothing;
}

// Moves the wheels toward `wanted`, back toward the center at the unwind rate and away from it at the wind rate.
double rateLimitedSteerAngle(const double steerRadians, const double wantedRadians, const SteerRates& rates) {
  const bool crossesCenter = wantedRadians * steerRadians < 0.0;
  if (!crossesCenter) {
    const double rate =
        absoluteValueOf(wantedRadians) < absoluteValueOf(steerRadians) ? rates.unwindRateRadiansPerSecond : rates.windRateRadiansPerSecond;
    return steerRadians + clampValue(wantedRadians - steerRadians, -rate * rates.dtSeconds, rate * rates.dtSeconds);
  }
  const double secondsToCenter = absoluteValueOf(steerRadians) / rates.unwindRateRadiansPerSecond;
  if (secondsToCenter >= rates.dtSeconds) {
    return steerRadians - signOf(steerRadians) * rates.unwindRateRadiansPerSecond * rates.dtSeconds;
  }
  const double windLimit = rates.windRateRadiansPerSecond * (rates.dtSeconds - secondsToCenter);
  return clampValue(wantedRadians, -windLimit, windLimit);
}

/**
 * 0 while the rear tires hold, 1 once they are past their peak sliding toward the turn the key asks for. The steering assist then stops
 * asking the front for more yaw, so a car that steps out is caught instead of spun. A held drift (ADR-28) only catches a slide deeper
 * than a drift angle; it catches only a car that over-rotates or slides deep (ADR-24).
 */
double oversteerShareOf(const DriveState& state, const DriveDynamics& dynamics, const double sideSpeed, const double referenceSpeed,
                        const double key, const bool isDriftHeld, const double surfaceFrictionFactor) {
  if (key == 0.0) {
    return 0.0;
  }
  const double rearSlipRadians =
      -arcTangentOf((sideSpeed - dynamics.centerOfMassToRearAxleMeters * state.yawRateRadiansPerSecond) / referenceSpeed);
  const double towardTurn = (key * rearSlipRadians) / kTireSlipAngleAtPeakRadians;
  const double rearShare = rampShareOf(towardTurn, kSteerAssistRearSlipStartShare, kSteerAssistRearSlipEndShare);
  const double yawUse = (key * state.yawRateRadiansPerSecond * referenceSpeed) /
                        (dynamics.frictionCoefficient * surfaceFrictionFactor * kGravityMetersPerSecondSquared);
  const double overRotation = rampShareOf(yawUse, kSteerAssistYawUseStartShare, kSteerAssistYawUseEndShare);
  const double sideslipRadians = absoluteValueOf(arcTangentTwoOf(sideSpeed, referenceSpeed));
  if (isDriftHeld) {
    return rearShare * rampShareOf(sideslipRadians, kDriftHoldCatchStartSideslipRadians, kDriftHoldCatchEndSideslipRadians);
  }
  const double deepSlide = rampShareOf(sideslipRadians, kSteerAssistSideslipStartRadians, kSteerAssistSideslipEndRadians);
  return rearShare * maximumOf(overRotation, deepSlide);
}

/**
 * Steering of the dynamic car, as the standard steering of a racing game: at speed a held key aims the front tires at their peak slip
 * angle, measured from where the front axle is really going, and a released key lines them up with it. At a crawl the key angle of the
 * arcade takes over (there the slip angle means little).
 */
double nextAssistedSteerAngle(const DriveState& state, const DriveInput& input, const DriveBody& body, const DriveDynamics& dynamics,
                              const double aheadSpeed, const double sideSpeed, const double surfaceFrictionFactor, const bool isDriftHeld,
                              const double dtSeconds, const double keyAngleRadians, const double keySteerRateRadiansPerSecond) {
  const double key = keyDirectionOf(input);
  const double referenceSpeed = maximumOf(aheadSpeed, kSteerAssistStartSpeedMetersPerSecond);
  // The front axle is taken at the yaw rate of the path (`a_y / u`), not the measured one.
  const double pathYawRate = state.previousLateralAccelerationMetersPerSecondSquared / referenceSpeed;
  const double frontTravelRadians = arcTangentTwoOf(sideSpeed + dynamics.centerOfMassToFrontAxleMeters * pathYawRate, referenceSpeed);
  const double frontSlipTargetRadians =
      key * kTireSlipAngleAtPeakRadians *
      (1.0 - oversteerShareOf(state, dynamics, sideSpeed, referenceSpeed, key, isDriftHeld, surfaceFrictionFactor));
  const double releasedAlignShare = key == 0.0 ? rampShareOf(absoluteValueOf(arcTangentTwoOf(sideSpeed, referenceSpeed)),
                                                             kSteerReleaseAlignStartSideslipRadians, kSteerReleaseAlignEndSideslipRadians)
                                               : 1.0;
  const double assistedAngleRadians =
      clampValue(frontTravelRadians * releasedAlignShare + frontSlipTargetRadians, -body.maximumSteerRadians, body.maximumSteerRadians);
  const double assistWeight = clampValue((aheadSpeed - kSteerAssistStartSpeedMetersPerSecond) /
                                             (kSteerAssistFullSpeedMetersPerSecond - kSteerAssistStartSpeedMetersPerSecond),
                                         0.0, 1.0);
  const double wantedRadians = keyAngleRadians + (assistedAngleRadians - keyAngleRadians) * assistWeight;
  // The wind rate is the smoothed-key rate of §2.1 at the sim-cade base value; the catch may still wind faster to the peak slip.
  const double windRate = maximumOf(keySteerRateRadiansPerSecond, kTireSlipAngleAtPeakRadians / kSteerAssistRampSeconds);
  const double unwindRate = windRate * (1.0 + (kSteerAssistUnwindRateFactor - 1.0) * assistWeight);
  return rateLimitedSteerAngle(state.steerRadians, wantedRadians, SteerRates{windRate, unwindRate, dtSeconds});
}

// Arcade steering (§2.1): the smoothed key target, except that counter-steering a drift (or a sideslip past the request) points
// the wheels along the travel direction, scaled by how much key is held. The wheel angle is rate-limited by the tap-boosted rate.
double nextArcadeSteerAngle(const DriveState& state, const DriveInput& input, const DriveBody& body, const SteerSmoothing& smoothing,
                            const double aheadSpeedMetersPerSecond, const double sideslipRadians, const bool isDrifting,
                            const double dtSeconds) {
  const double key = keyDirectionOf(input);
  double wantedRadians = smoothing.targetRadians;
  const double travelDirectionRadians = -sideslipRadians;
  const bool isCountersteeringKey =
      isDrifting && key != 0.0 && signOf(key) == signOf(travelDirectionRadians) && absoluteValueOf(sideslipRadians) > 0.05;
  // Below the steer-assist start speed the sideslip quotient is numerical noise (the car barely
  // translates), so the counter-steer override stays off and the smoothed key alone steers the crawl.
  const bool isAtSteerAssistSpeed = absoluteValueOf(aheadSpeedMetersPerSecond) > kSteerAssistStartSpeedMetersPerSecond;
  if (isAtSteerAssistSpeed && (isCountersteeringKey || absoluteValueOf(sideslipRadians) > absoluteValueOf(wantedRadians))) {
    // The factor follows the key itself (§2.1.5): held, the wheels point almost along the travel; released, halfway.
    const double countersteerFactor = key != 0.0 ? kCountersteerFullInputFactor : kCountersteerNoInputFactor;
    const double maximumRadians = kSteerMaximumAngleDegrees * kRadiansPerDegree;
    wantedRadians = clampValue(travelDirectionRadians, -maximumRadians, maximumRadians) * countersteerFactor;
  }
  const double bodyMaximumRadians =
      body.maximumSteerRadians > 0.0 ? body.maximumSteerRadians : kSteerMaximumAngleDegrees * kRadiansPerDegree;
  wantedRadians = clampValue(wantedRadians, -bodyMaximumRadians, bodyMaximumRadians);
  return rateLimitedSteerAngle(state.steerRadians, wantedRadians,
                               SteerRates{smoothing.rateRadiansPerSecond, smoothing.rateRadiansPerSecond, dtSeconds});
}

// Per-wheel angles of §2.1.7: the inner wheel keeps δ, the outer opens by the wheelbase over wheelbase plus δ·track.
std::array<double, 2> ackermannSteerAnglesOf(const double steerRadians, const double wheelbaseMeters, const double trackMeters) {
  if (steerRadians == 0.0 || wheelbaseMeters <= 0.0 || trackMeters <= 0.0) {
    return std::array<double, 2>{steerRadians, steerRadians};
  }
  const double outerRadians = signOf(steerRadians) * (wheelbaseMeters * absoluteValueOf(steerRadians)) /
                              (wheelbaseMeters + absoluteValueOf(steerRadians) * trackMeters);
  return steerRadians > 0.0 ? std::array<double, 2>{steerRadians, outerRadians} : std::array<double, 2>{outerRadians, steerRadians};
}

// Whether the car holds a drift after this step (ADR-28).
bool nextDriftHeld(const DriveState& state, const DriveInput& input, const double aheadSpeed, const double sideSpeed) {
  if (aheadSpeed < kStabilityControlMinimumSpeedMetersPerSecond) {
    return false;
  }
  if (input.isHandbrakeEngaged) {
    return true;
  }
  if (!state.isDriftHeld || input.isBrakePressed || !input.isThrottlePressed) {
    return false;
  }
  return absoluteValueOf(arcTangentTwoOf(sideSpeed, aheadSpeed)) > kDriftHoldExitSideslipRadians;
}

// The arcade drift after this step (§2.2.3): entered on body sideslip at speed, held through the hysteresis band, always Held —
// the forces of §2.2 keep the angle, kinematics no longer writes the motion.
std::optional<ArcadeDrift> nextArcadeDrift(const std::optional<ArcadeDrift>& drift, const double aheadSpeed, const double sideslipRadians) {
  const int direction = sideslipRadians >= 0.0 ? 1 : -1;
  if (aheadSpeed > kArcadeDriftEnterSpeedMetersPerSecond && absoluteValueOf(sideslipRadians) > kArcadeDriftEnterSideslipRadians) {
    return ArcadeDrift{direction, ArcadeDriftPhase::Held};
  }
  if (drift.has_value() && absoluteValueOf(sideslipRadians) >= kArcadeDriftExitSideslipRadians) {
    return ArcadeDrift{direction, ArcadeDriftPhase::Held};
  }
  return std::nullopt;
}

struct PlanarMotion {
  double velocityXMetersPerSecond = 0.0;
  double velocityZMetersPerSecond = 0.0;
  double headingRadians = 0.0;
  double yawRateRadiansPerSecond = 0.0;
  double longitudinalAccelerationMetersPerSecondSquared = 0.0;
  double lateralAccelerationMetersPerSecondSquared = 0.0;
};

// The motion the tire dynamics give, with the bumps on top. The velocity is rebuilt at the OLD heading and the body turns afterwards.
PlanarMotion tireMotionOf(const DriveState& state, const DriveBody& body, const DynamicsStepResult& result, const double dtSeconds,
                          const ResolvedStepInput& resolvedInput) {
  const double forwardX = sineOf(state.headingRadians);
  const double forwardZ = cosineOf(state.headingRadians);
  const double aheadSpeed =
      aheadSpeedOnGround(result.aheadSpeedMetersPerSecond, groundAtPoint(resolvedInput, state, body), dtSeconds, state.isAirborne);
  PlanarMotion motion;
  motion.velocityXMetersPerSecond = forwardX * aheadSpeed + forwardZ * result.sideSpeedMetersPerSecond;
  motion.velocityZMetersPerSecond = forwardZ * aheadSpeed - forwardX * result.sideSpeedMetersPerSecond;
  motion.headingRadians = state.headingRadians + result.yawRateRadiansPerSecond * dtSeconds;
  motion.yawRateRadiansPerSecond = result.yawRateRadiansPerSecond;
  motion.longitudinalAccelerationMetersPerSecondSquared = result.longitudinalAccelerationMetersPerSecondSquared;
  motion.lateralAccelerationMetersPerSecondSquared = result.lateralAccelerationMetersPerSecondSquared;
  return motion;
}

DriveState stepArcadeModel(const DriveState& state, const ResolvedStepInput& resolvedInput, const DriveBody& body,
                           const std::vector<TrackRing>& walls) {
  const DriveInput& input = resolvedInput.input;
  const double dtSeconds = resolvedInput.dtSeconds;
  const double forwardX = sineOf(state.headingRadians);
  const double forwardZ = cosineOf(state.headingRadians);
  // Left of the car, in the same convention as the wheel steering (+ = toward +X when facing +Z).
  const double leftX = forwardZ;
  const double leftZ = -forwardX;
  double aheadSpeed = state.velocityXMetersPerSecond * forwardX + state.velocityZMetersPerSecond * forwardZ;
  double sideSpeed = state.velocityXMetersPerSecond * leftX + state.velocityZMetersPerSecond * leftZ;
  const bool isArcadeStyle = resolvedInput.drivingStyle == DrivingStyleKind::Arcade;
  const double rearGripFactor = !isArcadeStyle ? 1.0
                                : input.isHandbrakeEngaged
                                    ? maximumOf(kRearGripMinimumFactor, state.rearGripFactor - kRearGripFallPerSecond * dtSeconds)
                                    : minimumOf(1.0, state.rearGripFactor + kRearGripRisePerSecond * dtSeconds);
  double nitroFraction = state.nitroFraction;
  const bool isNitroActive = isArcadeStyle && input.isNitroPressed && input.isThrottlePressed && nitroFraction > 0.0;
  if (isArcadeStyle) {
    nitroFraction = isNitroActive ? maximumOf(0.0, nitroFraction - kNitroDrainPerSecond * dtSeconds)
                                  : minimumOf(1.0, nitroFraction + kNitroRefillPerSecond * dtSeconds);
  }
  const double nitroTorqueFactor = isNitroActive ? kNitroTorqueFactor : 1.0;
  const double nitroTopSpeedMetersPerSecond = kArcadeTopSpeedMetersPerSecond * (isNitroActive ? kNitroRedlineFactor : 1.0);

  if (input.isBrakePressed) {
    if (aheadSpeed > kBrakePedalReverseSpeedThresholdMetersPerSecond) {
      aheadSpeed = maximumOf(0.0, aheadSpeed - kArcadeBrakeMetersPerSecondSquared * dtSeconds);
    } else {
      aheadSpeed = maximumOf(-kArcadeReverseTopMetersPerSecond, aheadSpeed - kArcadeReverseMetersPerSecondSquared * dtSeconds);
    }
  } else if (input.isThrottlePressed) {
    aheadSpeed += (aheadSpeed < 0.0 ? kArcadeBrakeMetersPerSecondSquared
                                    : kArcadeEngineAccelerationMetersPerSecondSquared * nitroTorqueFactor *
                                          maximumOf(0.0, 1.0 - aheadSpeed / nitroTopSpeedMetersPerSecond)) *
                  dtSeconds;
  }
  if (input.isHandbrakeEngaged) {
    aheadSpeed = slowTowardZero(aheadSpeed, kArcadeHandbrakeMetersPerSecondSquared * dtSeconds);
  }
  aheadSpeed = aheadSpeedOnGround(aheadSpeed, groundAtPoint(resolvedInput, state, body), dtSeconds, state.isAirborne);
  const double halfWheelbase = body.wheelbaseMeters / 2.0;
  const TrackSurface frontSurface =
      surfaceAtPoint(resolvedInput, state.xMeters + forwardX * halfWheelbase, state.zMeters + forwardZ * halfWheelbase);
  const TrackSurface rearSurface =
      surfaceAtPoint(resolvedInput, state.xMeters - forwardX * halfWheelbase, state.zMeters - forwardZ * halfWheelbase);
  const double surfaceFrictionFactor = (frontSurface.frictionFactor + rearSurface.frictionFactor) / 2.0;
  const double surfaceRollingFactor = (frontSurface.rollingResistanceFactor + rearSurface.rollingResistanceFactor) / 2.0;
  aheadSpeed = slowTowardZero(
      aheadSpeed,
      (kArcadeRollingDragMetersPerSecondSquared * surfaceRollingFactor + kArcadeAirDragFactor * aheadSpeed * aheadSpeed) * dtSeconds);
  const double lateralGripPerSecond = input.isHandbrakeEngaged ? kArcadeHandbrakeGripPerSecond : kArcadeGripPerSecond;
  sideSpeed *= exponentOf(-lateralGripPerSecond * (isArcadeStyle ? rearGripFactor : 1.0) * surfaceFrictionFactor * dtSeconds);

  const double steerRadians = nextSteerAngle(state, input, body, aheadSpeed, dtSeconds);
  const double turnRadiansPerSecond =
      ((aheadSpeed * tangentOf(steerRadians)) / body.wheelbaseMeters) * (input.isHandbrakeEngaged ? kArcadeHandbrakeTurnFactor : 1.0);

  // Velocity keeps its world direction while the body turns: that difference is the slip the grip eats next step.
  const double velocityX = forwardX * aheadSpeed + leftX * sideSpeed;
  const double velocityZ = forwardZ * aheadSpeed + leftZ * sideSpeed;
  const double nextHeadingRadians = state.headingRadians + turnRadiansPerSecond * dtSeconds;
  const double nextAheadSpeed = velocityX * sineOf(nextHeadingRadians) + velocityZ * cosineOf(nextHeadingRadians);
  const double nextSideSpeed = velocityX * cosineOf(nextHeadingRadians) - velocityZ * sineOf(nextHeadingRadians);
  const double nextSideslipRadians = -arcTangentTwoOf(nextSideSpeed, nextAheadSpeed);
  const std::optional<ArcadeDrift> arcadeDrift =
      isArcadeStyle ? nextArcadeDrift(state.arcadeDrift, nextAheadSpeed, nextSideslipRadians) : std::nullopt;
  if (isArcadeStyle && state.arcadeDrift.has_value() && !arcadeDrift.has_value() &&
      state.arcadeDriftDurationSeconds > kNitroDriftMinimumSeconds) {
    nitroFraction = minimumOf(1.0, nitroFraction + kNitroDriftCompletionBonus);
  }
  const double arcadeDriftDurationSeconds =
      arcadeDrift.has_value() ? (state.arcadeDrift.has_value() ? state.arcadeDriftDurationSeconds + dtSeconds : dtSeconds) : 0.0;
  DriveState nextState = state;
  nextState.telemetry = kAtRestTelemetry;
  nextState.yawRateRadiansPerSecond = 0.0;
  nextState.gearIndex = 0;
  nextState.previousLongitudinalAccelerationMetersPerSecondSquared = 0.0;
  nextState.previousLateralAccelerationMetersPerSecondSquared = 0.0;
  nextState.engineRevolutionsPerMinute = 0.0;
  nextState.gripUtilization = 0.0;
  nextState.isSlipping = false;
  nextState.isDriftHeld = false;
  nextState.arcadeDrift = arcadeDrift;
  nextState.xMeters = state.xMeters + velocityX * dtSeconds;
  nextState.zMeters = state.zMeters + velocityZ * dtSeconds;
  nextState.headingRadians = nextHeadingRadians;
  nextState.velocityXMetersPerSecond = velocityX;
  nextState.velocityZMetersPerSecond = velocityZ;
  nextState.steerRadians = steerRadians;
  nextState.nitroFraction = nitroFraction;
  nextState.isNitroActive = isNitroActive;
  nextState.rearGripFactor = rearGripFactor;
  nextState.arcadeDriftDurationSeconds = arcadeDriftDurationSeconds;
  const std::array<double, 2> wheelSteerAngles = ackermannSteerAnglesOf(steerRadians, body.wheelbaseMeters, 2.0 * body.halfWidthMeters);
  nextState.steerAngleLeftRadians = wheelSteerAngles[0];
  nextState.steerAngleRightRadians = wheelSteerAngles[1];
  return collideWithWalls(nextState, body, walls, dtSeconds);
}

DriveState stepDynamicModel(const DriveState& state, const ResolvedStepInput& resolvedInput, const DriveBody& body,
                            const DriveDynamics& dynamics, const std::vector<TrackRing>& walls) {
  const double dtSeconds = resolvedInput.dtSeconds;
  const double forwardX = sineOf(state.headingRadians);
  const double forwardZ = cosineOf(state.headingRadians);
  const double leftX = forwardZ;
  const double leftZ = -forwardX;
  const double aheadSpeed = state.velocityXMetersPerSecond * forwardX + state.velocityZMetersPerSecond * forwardZ;
  const double sideSpeed = state.velocityXMetersPerSecond * leftX + state.velocityZMetersPerSecond * leftZ;
  const TrackSurface frontSurface = surfaceAtPoint(resolvedInput, state.xMeters + forwardX * dynamics.centerOfMassToFrontAxleMeters,
                                                   state.zMeters + forwardZ * dynamics.centerOfMassToFrontAxleMeters);
  const TrackSurface rearSurface = surfaceAtPoint(resolvedInput, state.xMeters - forwardX * dynamics.centerOfMassToRearAxleMeters,
                                                  state.zMeters - forwardZ * dynamics.centerOfMassToRearAxleMeters);
  const double surfaceFrictionFactor = (frontSurface.frictionFactor + rearSurface.frictionFactor) / 2.0;
  // Body angle to the path, positive when the nose points left of where the car goes.
  const double sideslipRadians = -arcTangentTwoOf(sideSpeed, aheadSpeed);
  const bool isArcadeStyle = resolvedInput.drivingStyle == DrivingStyleKind::Arcade;
  const std::optional<ArcadeDrift> arcadeDrift =
      isArcadeStyle ? nextArcadeDrift(state.arcadeDrift, aheadSpeed, sideslipRadians) : std::nullopt;
  const bool isDriftHeld = !isArcadeStyle && nextDriftHeld(state, resolvedInput.input, aheadSpeed, sideSpeed);
  // The handbrake ramp of §2.2.2: the rear grip falls fast while held and climbs back slowly once released.
  const double rearGripFactor = !isArcadeStyle ? 1.0
                                : resolvedInput.input.isHandbrakeEngaged
                                    ? maximumOf(kRearGripMinimumFactor, state.rearGripFactor - kRearGripFallPerSecond * dtSeconds)
                                    : minimumOf(1.0, state.rearGripFactor + kRearGripRisePerSecond * dtSeconds);
  // Nitro (§2.4): while held with the throttle it drains and boosts; outside use it refills slowly. A completed long drift pays a
  // bonus on top. The semi-sim bottle stays full and unused.
  double nitroFraction = state.nitroFraction;
  const bool isNitroActive =
      isArcadeStyle && resolvedInput.input.isNitroPressed && resolvedInput.input.isThrottlePressed && nitroFraction > 0.0;
  if (isArcadeStyle) {
    nitroFraction = isNitroActive ? maximumOf(0.0, nitroFraction - kNitroDrainPerSecond * dtSeconds)
                                  : minimumOf(1.0, nitroFraction + kNitroRefillPerSecond * dtSeconds);
    if (state.arcadeDrift.has_value() && !arcadeDrift.has_value() && state.arcadeDriftDurationSeconds > kNitroDriftMinimumSeconds) {
      nitroFraction = minimumOf(1.0, nitroFraction + kNitroDriftCompletionBonus);
    }
  }
  const double arcadeDriftDurationSeconds =
      arcadeDrift.has_value() ? (state.arcadeDrift.has_value() ? state.arcadeDriftDurationSeconds + dtSeconds : dtSeconds) : 0.0;
  // One smoothed key serves both styles (§2.1/§1.6); the base rate differs and the arcade adds its counter-steering on top.
  const SteerSmoothing smoothing = steerSmoothingOf(state, resolvedInput.input, body, aheadSpeed, dtSeconds,
                                                    isArcadeStyle ? kArcadeSteerRateDegreesPerSecond : kSimcadeSteerRateDegreesPerSecond);
  const double steerRadians =
      isArcadeStyle ? nextArcadeSteerAngle(state, resolvedInput.input, body, smoothing, aheadSpeed, sideslipRadians,
                                           arcadeDrift.has_value(), dtSeconds)
                    : nextAssistedSteerAngle(state, resolvedInput.input, body, dynamics, aheadSpeed, sideSpeed, surfaceFrictionFactor,
                                             isDriftHeld, dtSeconds, smoothing.targetRadians, smoothing.rateRadiansPerSecond);
  DynamicsControls controls;
  controls.isThrottlePressed = resolvedInput.input.isThrottlePressed;
  controls.isBrakePressed = resolvedInput.input.isBrakePressed;
  controls.isHandbrakeEngaged = resolvedInput.input.isHandbrakeEngaged;
  controls.isLeftPressed = resolvedInput.input.isLeftPressed;
  controls.isRightPressed = resolvedInput.input.isRightPressed;
  controls.isDriftHeld = isDriftHeld;
  controls.isArcadeStyle = isArcadeStyle;
  controls.isArcadeDrifting = arcadeDrift.has_value();
  controls.rearGripFactor = rearGripFactor;
  controls.isTractionControlEnabled = resolvedInput.assists.isTractionControlEnabled;
  controls.isStabilityControlEnabled = resolvedInput.assists.isStabilityControlEnabled;
  controls.isAntilockBrakingEnabled = resolvedInput.assists.isAntilockBrakingEnabled;
  controls.isManualGearboxEnabled = resolvedInput.assists.isManualGearboxEnabled;
  controls.isShiftUpPressed = resolvedInput.input.isShiftUpPressed && !state.wasShiftUpPressed;
  controls.isShiftDownPressed = resolvedInput.input.isShiftDownPressed && !state.wasShiftDownPressed;
  controls.nitroTorqueFactor = isNitroActive ? kNitroTorqueFactor : 1.0;
  controls.redlineFactor = isNitroActive ? kNitroRedlineFactor : 1.0;
  controls.isAirborne = state.isAirborne;
  DynamicsMotion motion;
  motion.aheadSpeedMetersPerSecond = aheadSpeed;
  motion.sideSpeedMetersPerSecond = sideSpeed;
  motion.yawRateRadiansPerSecond = state.yawRateRadiansPerSecond;
  motion.steerAngleRadians = steerRadians;
  motion.gearIndex = state.gearIndex;
  motion.previousLongitudinalAccelerationMetersPerSecondSquared = state.previousLongitudinalAccelerationMetersPerSecondSquared;
  motion.previousLateralAccelerationMetersPerSecondSquared = state.previousLateralAccelerationMetersPerSecondSquared;
  motion.frontSlipAngleRadians = state.frontSlipAngleRadians;
  motion.rearSlipAngleRadians = state.rearSlipAngleRadians;
  motion.shiftTimerSeconds = state.shiftTimerSeconds;
  motion.timeInCurrentGearSeconds = state.timeInCurrentGearSeconds;
  motion.brakeHeldSeconds = state.brakeHeldSeconds;
  motion.isReverseGearSelected = state.isReverseGearSelected;
  DynamicsSurface dynamicsSurface;
  dynamicsSurface.frictionFactors = std::array<double, 2>{frontSurface.frictionFactor, rearSurface.frictionFactor};
  dynamicsSurface.rollingResistanceFactors =
      std::array<double, 2>{frontSurface.rollingResistanceFactor, rearSurface.rollingResistanceFactor};
  const DynamicsStepResult result = stepDriveDynamics(dynamics, controls, motion, dtSeconds, dynamicsSurface);
  // Both styles run the tire dynamics now (§2): the arcade drift state is kept by the forces, not written by kinematics.
  const PlanarMotion planarMotion = tireMotionOf(state, body, result, dtSeconds, resolvedInput);
  DriveState nextState;
  nextState.xMeters = state.xMeters + planarMotion.velocityXMetersPerSecond * dtSeconds;
  nextState.zMeters = state.zMeters + planarMotion.velocityZMetersPerSecond * dtSeconds;
  nextState.headingRadians = planarMotion.headingRadians;
  nextState.velocityXMetersPerSecond = planarMotion.velocityXMetersPerSecond;
  nextState.velocityZMetersPerSecond = planarMotion.velocityZMetersPerSecond;
  nextState.steerRadians = steerRadians;
  nextState.yawRateRadiansPerSecond = planarMotion.yawRateRadiansPerSecond;
  nextState.gearIndex = result.gearIndex;
  nextState.previousLongitudinalAccelerationMetersPerSecondSquared = planarMotion.longitudinalAccelerationMetersPerSecondSquared;
  nextState.previousLateralAccelerationMetersPerSecondSquared = planarMotion.lateralAccelerationMetersPerSecondSquared;
  nextState.engineRevolutionsPerMinute = result.engineRevolutionsPerMinute;
  nextState.gripUtilization = result.gripUtilization;
  nextState.isSlipping = result.isSlipping;
  nextState.telemetry = result.telemetry;
  nextState.isDriftHeld = isDriftHeld;
  nextState.arcadeDrift = arcadeDrift;
  nextState.nitroFraction = nitroFraction;
  nextState.isNitroActive = isNitroActive;
  nextState.arcadeDriftDurationSeconds = arcadeDriftDurationSeconds;
  nextState.rearGripFactor = rearGripFactor;
  nextState.steerInputHistory = smoothing.history;
  nextState.steerInputHistoryCount = smoothing.historyCount;
  nextState.steerInputHistoryIndex = smoothing.historyIndex;
  nextState.steerTouchTimerSeconds = smoothing.touchTimerSeconds;
  nextState.previousSteerKeyDirection = smoothing.previousKeyDirection;
  nextState.frontSlipAngleRadians = result.frontSlipAngleRadians;
  nextState.rearSlipAngleRadians = result.rearSlipAngleRadians;
  nextState.shiftTimerSeconds = result.shiftTimerSeconds;
  nextState.timeInCurrentGearSeconds = result.timeInCurrentGearSeconds;
  nextState.brakeHeldSeconds = result.brakeHeldSeconds;
  nextState.isReverseGearSelected = result.isReverseGearSelected;
  nextState.wasShiftUpPressed = resolvedInput.input.isShiftUpPressed;
  nextState.wasShiftDownPressed = resolvedInput.input.isShiftDownPressed;
  const std::array<double, 2> wheelSteerAngles =
      ackermannSteerAnglesOf(steerRadians, dynamics.wheelbaseMeters, dynamics.averageTrackMeters);
  nextState.steerAngleLeftRadians = wheelSteerAngles[0];
  nextState.steerAngleRightRadians = wheelSteerAngles[1];
  return collideWithWalls(nextState, body, walls, dtSeconds);
}

// Vertical motion of the body: the horizontal step runs first, then the vertical contact is resolved at the new position. On
// contact the car follows the ground (small cell-to-cell drops are absorbed by the suspension); when the ground falls away
// faster than gravity can pull the body down, off a ledge or once already in flight, it moves ballistically until the ground
// catches it. The ground-follow vertical speed is capped (F10); a crest launch rewinds to the previous climb speed (F4).
void updateVerticalMotion(DriveState& nextState, const DriveState& state, const ResolvedStepInput& resolvedInput, const DriveBody& body,
                          const double dtSeconds) {
  const GroundUnderAxles ground = groundAtPoint(resolvedInput, nextState, body);
  nextState.landingImpulseMetersPerSecond = 0.0;
  const double dropOff = state.heightMeters - ground.heightMeters;
  const bool isLedgeDrop = dropOff > kGroundDropOffMeters;
  const double rawGroundVerticalSpeed = (ground.heightMeters - state.heightMeters) / dtSeconds;
  const double groundFollowVerticalSpeed = clampValue(rawGroundVerticalSpeed, -kMaximumGroundFollowVerticalSpeedMetersPerSecond,
                                                      kMaximumGroundFollowVerticalSpeedMetersPerSecond);
  // A crest hands the car back to ballistic motion once following the ground would need a downward acceleration faster than g.
  // The step right after a landing keeps contact (the restitution bounce is a single state reading, not a new flight).
  const bool isCrestLaunch = !state.isAirborne && !isLedgeDrop && state.landingImpulseMetersPerSecond == 0.0 &&
                             state.verticalVelocityMetersPerSecond > 0.0 &&
                             (groundFollowVerticalSpeed - state.verticalVelocityMetersPerSecond) / dtSeconds <
                                 -kCrestLaunchMinimumDownwardAccelerationMetersPerSecondSquared;
  const bool isLeavingGround = state.isAirborne || isLedgeDrop || isCrestLaunch;
  if (isLeavingGround) {
    const double ballisticVerticalSpeed = state.verticalVelocityMetersPerSecond - kGravityMetersPerSecondSquared * dtSeconds;
    const double ballisticHeight = state.heightMeters + ballisticVerticalSpeed * dtSeconds;
    if (state.isAirborne && ballisticHeight <= ground.heightMeters + kGroundContactToleranceMeters) {
      const double impactSpeed = -ballisticVerticalSpeed;
      nextState.heightMeters = ground.heightMeters;
      nextState.isAirborne = false;
      nextState.groundSlope = ground.slope;
      if (impactSpeed > kLandingImpactMinimumVerticalSpeedMetersPerSecond) {
        nextState.verticalVelocityMetersPerSecond = kLandingRestitution * impactSpeed;
        nextState.landingImpulseMetersPerSecond = impactSpeed;
      } else {
        nextState.verticalVelocityMetersPerSecond = 0.0;
      }
      return;
    }
    nextState.heightMeters = ballisticHeight;
    nextState.verticalVelocityMetersPerSecond = ballisticVerticalSpeed;
    nextState.isAirborne = true;
    nextState.groundSlope = state.groundSlope;
    return;
  }
  nextState.heightMeters = ground.heightMeters;
  nextState.verticalVelocityMetersPerSecond = groundFollowVerticalSpeed;
  nextState.isAirborne = false;
  nextState.groundSlope = ground.slope;
}

} // namespace

std::array<double, 2> forwardVectorOf(const ForwardAxisKind forwardAxis) {
  switch (forwardAxis) {
  case ForwardAxisKind::PositiveZ:
    return std::array<double, 2>{0.0, 1.0};
  case ForwardAxisKind::NegativeZ:
    return std::array<double, 2>{0.0, -1.0};
  case ForwardAxisKind::PositiveX:
    return std::array<double, 2>{1.0, 0.0};
  case ForwardAxisKind::NegativeX:
    return std::array<double, 2>{-1.0, 0.0};
  }
  return std::array<double, 2>{0.0, 1.0};
}

DriveBody driveBodyOf(const VehicleGeometryMetadata& metadata) {
  const std::array<double, 2> forwardVector = forwardVectorOf(metadata.forwardAxis);
  const double forwardX = forwardVector[0];
  const double forwardZ = forwardVector[1];
  const double sizeX = metadata.boundsMaximum[0] - metadata.boundsMinimum[0];
  const double sizeZ = metadata.boundsMaximum[2] - metadata.boundsMinimum[2];
  const double lengthMeters = absoluteValueOf(forwardX) * sizeX + absoluteValueOf(forwardZ) * sizeZ;
  const double widthMeters = absoluteValueOf(forwardZ) * sizeX + absoluteValueOf(forwardX) * sizeZ;
  bool hasWheelSpinPivots = false;
  double minimumAlongMeters = 0.0;
  double maximumAlongMeters = 0.0;
  int wheelSpinPivotCount = 0;
  for (const PivotSummary& pivot : metadata.pivots) {
    if (pivot.role != "wheel-spin") {
      continue;
    }
    const double alongMeters = pivot.origin[0] * forwardX + pivot.origin[2] * forwardZ;
    if (wheelSpinPivotCount == 0) {
      minimumAlongMeters = alongMeters;
      maximumAlongMeters = alongMeters;
      hasWheelSpinPivots = true;
    } else {
      minimumAlongMeters = minimumOf(minimumAlongMeters, alongMeters);
      maximumAlongMeters = maximumOf(maximumAlongMeters, alongMeters);
    }
    wheelSpinPivotCount += 1;
  }
  const double wheelbaseMeters =
      hasWheelSpinPivots && wheelSpinPivotCount > 1 ? maximumAlongMeters - minimumAlongMeters : lengthMeters * 0.6;
  double maximumSteerDegrees = 0.0;
  for (const PivotSummary& pivot : metadata.pivots) {
    if (pivot.role != "wheel-steer") {
      continue;
    }
    maximumSteerDegrees = maximumOf(maximumSteerDegrees, maximumOf(absoluteValueOf(pivot.limits[0]), absoluteValueOf(pivot.limits[1])));
  }
  DriveBody body;
  // shortcut: oversized cars (scale up to 4) collide as at most 5 × 12 m, so they can still move (kept from the TypeScript model).
  body.wheelbaseMeters = wheelbaseMeters;
  body.halfLengthMeters = minimumOf(6.0, lengthMeters / 2.0);
  body.halfWidthMeters = minimumOf(2.5, widthMeters / 2.0);
  body.maximumSteerRadians = (maximumSteerDegrees * std::numbers::pi) / kDegreesPerHalfTurn;
  if (metadata.physicsSummary != nullptr) {
    body.dynamics = driveDynamicsFromPhysicsSummary(*metadata.physicsSummary, groundLevelOf(metadata, wheelbaseMeters));
  }
  return body;
}

double forwardSpeedOf(const DriveState& state) {
  return state.velocityXMetersPerSecond * sineOf(state.headingRadians) + state.velocityZMetersPerSecond * cosineOf(state.headingRadians);
}

double sideslipRadiansOf(const DriveState& state) {
  const double sideSpeed =
      state.velocityXMetersPerSecond * cosineOf(state.headingRadians) - state.velocityZMetersPerSecond * sineOf(state.headingRadians);
  return -arcTangentTwoOf(sideSpeed, forwardSpeedOf(state));
}

DriveTelemetryView driveTelemetryViewOf(const DriveState& state, const double redlineRevolutionsPerMinute) {
  DriveTelemetryView view;
  view.sideslipDegrees = sideslipRadiansOf(state) / kRadiansPerDegree;
  view.gripUtilization = state.gripUtilization;
  view.gripBand = state.gripUtilization > kGripUtilizationSlidingBandStart  ? GripUtilizationBand::Sliding
                  : state.gripUtilization >= kGripUtilizationLimitBandStart ? GripUtilizationBand::Limit
                                                                            : GripUtilizationBand::Comfortable;
  view.hasDrift = state.arcadeDrift.has_value();
  view.driftDurationSeconds = state.arcadeDriftDurationSeconds;
  view.isAntilockActive = state.telemetry.isAntilockActive;
  view.isTractionControlActive = state.telemetry.isTractionControlActive;
  view.isStabilityControlActive = state.telemetry.isStabilityControlActive;
  view.isShiftLightOn = state.shiftTimerSeconds > 0.0 ||
                        (redlineRevolutionsPerMinute > 0.0 &&
                         state.engineRevolutionsPerMinute >= redlineRevolutionsPerMinute - kShiftLightBelowRedlineRevolutionsPerMinute);
  return view;
}

double bumpHeightAt(const double xMeters, const double zMeters, const std::vector<TrackBump>& bumps) {
  for (const TrackBump& bump : bumps) {
    const double alongMeters =
        (xMeters - bump.xMeters) * sineOf(bump.headingRadians) + (zMeters - bump.zMeters) * cosineOf(bump.headingRadians);
    const double acrossMeters =
        (xMeters - bump.xMeters) * cosineOf(bump.headingRadians) - (zMeters - bump.zMeters) * sineOf(bump.headingRadians);
    if (absoluteValueOf(alongMeters) < kBumpLengthMeters / 2.0 && absoluteValueOf(acrossMeters) < bump.spanMeters / 2.0) {
      return (kBumpHeightMeters / 2.0) * (1.0 + cosineOf((alongMeters / kBumpLengthMeters) * std::numbers::pi * 2.0));
    }
  }
  return 0.0;
}

double groundHeightAt(const double xMeters, const double zMeters, const std::vector<TrackBump>& bumps, const TerrainGrid& terrainGrid) {
  return sampleTerrainHeight(terrainGrid, xMeters, zMeters) + bumpHeightAt(xMeters, zMeters, bumps);
}

GroundUnderAxles groundHeightAtAxles(const double xMeters, const double zMeters, const double headingRadians, const double wheelbaseMeters,
                                     const std::vector<TrackBump>& bumps, const TerrainGrid& terrainGrid) {
  const double deltaX = (sineOf(headingRadians) * wheelbaseMeters) / 2.0;
  const double deltaZ = (cosineOf(headingRadians) * wheelbaseMeters) / 2.0;
  const double frontHeight = groundHeightAt(xMeters + deltaX, zMeters + deltaZ, bumps, terrainGrid);
  const double rearHeight = groundHeightAt(xMeters - deltaX, zMeters - deltaZ, bumps, terrainGrid);
  GroundUnderAxles ground;
  ground.heightMeters = (frontHeight + rearHeight) / 2.0;
  ground.slope = (frontHeight - rearHeight) / wheelbaseMeters;
  ground.isOnBump =
      bumpHeightAt(xMeters + deltaX, zMeters + deltaZ, bumps) > 0.0 || bumpHeightAt(xMeters - deltaX, zMeters - deltaZ, bumps) > 0.0;
  return ground;
}

GroundUnderAxles flatGroundAt(const double /*xMeters*/, const double /*zMeters*/, const double /*headingRadians*/,
                              const double /*wheelbaseMeters*/) {
  return GroundUnderAxles{};
}

double steerRangeRadiansOf(const DriveBody& body, const double aheadSpeedMetersPerSecond) {
  return body.maximumSteerRadians / (1.0 + squaredOf(aheadSpeedMetersPerSecond / kSteerFadeSpeedMetersPerSecond));
}

DriveState stepDrive(const StepDriveRequest& request) {
  ResolvedStepInput resolvedInput;
  resolvedInput.input = request.input;
  resolvedInput.dtSeconds = request.dtSeconds;
  resolvedInput.drivingStyle = request.drivingStyle;
  resolvedInput.assists = request.assists;
  resolvedInput.surfaceOf = request.surfaceOf;
  resolvedInput.groundOf = request.groundOf;
  const DriveState& state = *request.state;
  const DriveBody& body = *request.body;
  const std::vector<TrackRing>& walls = *request.walls;
  // The wheels act only while the body is at the ground; a body already above the ground at this position takes the step airborne.
  const GroundUnderAxles groundHere = groundAtPoint(resolvedInput, state, body);
  DriveState stepState = state;
  stepState.isAirborne = state.isAirborne || state.heightMeters - groundHere.heightMeters > kGroundDropOffMeters;
  DriveState nextState = body.dynamics.has_value() ? stepDynamicModel(stepState, resolvedInput, body, *body.dynamics, walls)
                                                   : stepArcadeModel(stepState, resolvedInput, body, walls);
  updateVerticalMotion(nextState, state, resolvedInput, body, request.dtSeconds);
  // §2.3/§2.6: with fewer than two wheels on the ground, the yaw decays in both styles: fast below the limit, slower above it.
  if (nextState.isAirborne) {
    const double dampingPerSecond = absoluteValueOf(nextState.yawRateRadiansPerSecond) < kAirborneLowYawLimitRadiansPerSecond
                                        ? kAirborneLowYawDampingPerSecond
                                        : kAirborneHighYawDampingPerSecond;
    nextState.yawRateRadiansPerSecond *= exponentOf(-dampingPerSecond * request.dtSeconds);
  }
  return nextState;
}

} // namespace vehiclecraft::sim
