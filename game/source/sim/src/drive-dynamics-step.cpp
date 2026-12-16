#include "vehiclecraft/sim/drive-dynamics-step.hpp"

#include <numbers>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::sim {
namespace {

// Telemetry cap: a wheel with no load that is still asked for force would otherwise report an infinite use of grip.
constexpr double kMaximumReportedGripUtilization = 4.0;
// HUD telemetry only: a force held back by less than this is rounding, not an assist acting.
constexpr double kForceToleranceNewtons = 1.0;

enum class PedalMode { Drive, Coast, ServiceBrake, Reverse };

struct AxlePair {
  double front = 0.0;
  double rear = 0.0;
};

struct WheelPair {
  double left = 0.0;
  double right = 0.0;
};

PedalMode pedalModeOf(const DynamicsControls& controls, const DynamicsMotion& motion) {
  const double aheadSpeedMetersPerSecond = motion.aheadSpeedMetersPerSecond;
  // In the manual reverse gear the pedals swap jobs: throttle drives backwards, brake stops the backward roll.
  if (motion.isReverseGearSelected) {
    if (controls.isThrottlePressed) {
      return PedalMode::Reverse;
    }
    if (controls.isBrakePressed && aheadSpeedMetersPerSecond < -kBrakePedalReverseSpeedThresholdMetersPerSecond) {
      return PedalMode::ServiceBrake;
    }
    return PedalMode::Coast;
  }
  if (controls.isBrakePressed) {
    return aheadSpeedMetersPerSecond > kBrakePedalReverseSpeedThresholdMetersPerSecond ? PedalMode::ServiceBrake : PedalMode::Reverse;
  }
  // Same dead band as the brake: on a slope gravity leaves the car creeping backwards every step.
  if (controls.isThrottlePressed) {
    return aheadSpeedMetersPerSecond < -kBrakePedalReverseSpeedThresholdMetersPerSecond ? PedalMode::ServiceBrake : PedalMode::Drive;
  }
  return PedalMode::Coast;
}

// The assists as the dynamics apply them: the arcade style never switches them off (handling spec §2.3).
bool isTractionControlActive(const DynamicsControls& controls) {
  return controls.isArcadeStyle || controls.isTractionControlEnabled;
}

bool isStabilityControlActive(const DynamicsControls& controls) {
  return controls.isArcadeStyle || controls.isStabilityControlEnabled;
}

bool isAntilockBrakingActive(const DynamicsControls& controls) {
  return controls.isArcadeStyle || controls.isAntilockBrakingEnabled;
}

bool isManualGearboxActive(const DynamicsControls& controls) {
  return !controls.isArcadeStyle && controls.isManualGearboxEnabled;
}

// Tire friction of the style over the summary value (the arcade tire grips harder, §2.3).
double effectiveFrictionCoefficientOf(const DriveDynamics& dynamics, const DynamicsControls& controls) {
  return dynamics.frictionCoefficient * (controls.isArcadeStyle ? kArcadeFrictionFactor : 1.0);
}

double weightNewtonsOf(const DriveDynamics& dynamics) {
  return dynamics.massKilograms * kGravityMetersPerSecondSquared;
}

// Static split of the weight with the longitudinal transfer `ΔN = m·a·h/L` moving load to the rear while accelerating, plus the
// aerodynamic downforce of §1.4 (doubled in the arcade, §2.3) pressing both axles down as speed squared.
AxlePair axleLoadsOf(const DriveDynamics& dynamics, const DynamicsControls& controls,
                     const double longitudinalAccelerationMetersPerSecondSquared, const double aheadSpeedMetersPerSecond) {
  const double weightNewtons = weightNewtonsOf(dynamics);
  const double transferNewtons =
      (dynamics.massKilograms * longitudinalAccelerationMetersPerSecondSquared * dynamics.centerOfMassHeightMeters) /
      dynamics.wheelbaseMeters;
  const double frontOnWeightNewtons = clampValue(weightNewtons * dynamics.frontWeightFraction - transferNewtons, 0.0, weightNewtons);
  const double liftFactor = controls.isArcadeStyle ? kArcadeLiftAreaFactor : 1.0;
  const double downforceNewtons =
      0.5 * kAirDensityKilogramsPerCubicMeter * dynamics.liftAreaSquareMeters * liftFactor * squaredOf(aheadSpeedMetersPerSecond);
  return AxlePair{frontOnWeightNewtons + kDownforceFrontShare * downforceNewtons,
                  (weightNewtons - frontOnWeightNewtons) + (1.0 - kDownforceFrontShare) * downforceNewtons};
}

// Static load of one wheel of each axle, the reference the load sensitivity measures against (§1.2).
AxlePair staticWheelLoadsOf(const DriveDynamics& dynamics) {
  const double weightNewtons = weightNewtonsOf(dynamics);
  return AxlePair{weightNewtons * dynamics.frontWeightFraction / 2.0, weightNewtons * (1.0 - dynamics.frontWeightFraction) / 2.0};
}

// Load of the left and right wheel of one axle; cornering to the left (positive) moves load to the right wheel.
WheelPair wheelLoadsOf(const double axleLoadNewtons, const double lateralTransferNewtons) {
  const double halfAxleLoadNewtons = axleLoadNewtons / 2.0;
  const double shiftedNewtons = clampValue(lateralTransferNewtons, -halfAxleLoadNewtons, halfAxleLoadNewtons);
  return WheelPair{halfAxleLoadNewtons - shiftedNewtons, halfAxleLoadNewtons + shiftedNewtons};
}

double forceAtGearNewtons(const DriveDynamics& dynamics, const int gearIndex, const double speedMetersPerSecond,
                          const double redlineFactor) {
  const double redlineLimitRevolutionsPerMinute = dynamics.drivetrain.redlineRevolutionsPerMinute * redlineFactor;
  return wheelTorqueNewtonMetersAtGearOf(dynamics.drivetrain, gearIndex,
                                         curveRevolutionsPerMinuteOf(dynamics.drivetrain, gearIndex, speedMetersPerSecond),
                                         redlineLimitRevolutionsPerMinute) /
         dynamics.drivetrain.tireRadiusMeters;
}

struct GearSelection {
  int gearIndex = 0;
  bool isReverseGearSelected = false;
  double shiftTimerSeconds = 0.0;
  double timeInCurrentGearSeconds = 0.0;
};

// The gearbox after this step: the manual box (§1.8) only moves on shift edges and reverses below first gear at a crawl; the
// automatic box shifts up at the (possibly nitro-lifted) redline, in the arcade a little below it, and down only when the lower
// gear pulls clearly harder, so the box does not hunt. A change opens the no-traction window of its style.
GearSelection selectGearOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                           const double dtSeconds) {
  const int lastGearIndex = static_cast<int>(dynamics.drivetrain.gearRatios.size()) - 1;
  const int clampedGearIndex = motion.gearIndex < 0 ? 0 : (motion.gearIndex > lastGearIndex ? lastGearIndex : motion.gearIndex);
  GearSelection selection;
  selection.gearIndex = clampedGearIndex;
  selection.isReverseGearSelected = motion.isReverseGearSelected;
  selection.shiftTimerSeconds = maximumOf(0.0, motion.shiftTimerSeconds - dtSeconds);
  selection.timeInCurrentGearSeconds = motion.timeInCurrentGearSeconds + dtSeconds;
  if (isManualGearboxActive(controls)) {
    if (controls.isShiftUpPressed && selection.isReverseGearSelected) {
      selection.isReverseGearSelected = false;
      selection.gearIndex = 0;
    } else if (controls.isShiftUpPressed && selection.gearIndex < lastGearIndex) {
      selection.gearIndex += 1;
    } else if (controls.isShiftDownPressed && selection.gearIndex > 0) {
      selection.gearIndex -= 1;
    } else if (controls.isShiftDownPressed && !selection.isReverseGearSelected &&
               absoluteValueOf(motion.aheadSpeedMetersPerSecond) <= kBrakePedalReverseSpeedThresholdMetersPerSecond) {
      selection.isReverseGearSelected = true;
    }
    if (selection.gearIndex != clampedGearIndex || selection.isReverseGearSelected != motion.isReverseGearSelected) {
      selection.shiftTimerSeconds = kShiftDurationSeconds;
      selection.timeInCurrentGearSeconds = 0.0;
    }
    return selection;
  }
  if (selection.isReverseGearSelected) {
    selection.isReverseGearSelected = false;
  }
  const double speedMetersPerSecond = absoluteValueOf(motion.aheadSpeedMetersPerSecond);
  const double effectiveRedlineRevolutionsPerMinute = dynamics.drivetrain.redlineRevolutionsPerMinute * controls.redlineFactor;
  const double shiftRevolutionsPerMinute =
      effectiveRedlineRevolutionsPerMinute - (controls.isArcadeStyle ? kArcadeShiftBelowRedlineRevolutionsPerMinute : 0.0);
  // The arcade box holds each gear for a minimum time and only downshifts inside its rpm
  // hysteresis band, so an upshift near the redline is never undone on the very next step (F1).
  const bool canShift = !controls.isArcadeStyle || motion.timeInCurrentGearSeconds >= kArcadeMinimumGearHoldSeconds;
  int selectedGearIndex = clampedGearIndex;
  if (canShift && selectedGearIndex < lastGearIndex &&
      engineRevolutionsPerMinuteAt(dynamics.drivetrain, selectedGearIndex, speedMetersPerSecond) >= shiftRevolutionsPerMinute &&
      engineRevolutionsPerMinuteAt(dynamics.drivetrain, selectedGearIndex + 1, speedMetersPerSecond) <
          effectiveRedlineRevolutionsPerMinute) {
    selectedGearIndex += 1;
  }
  while (canShift && selectedGearIndex > 0) {
    // Never downshift into a gear that would sit past the (lifted) redline at this speed; in the
    // arcade the lower gear must also sit inside the hysteresis band below the redline.
    const double lowerGearRevolutionsPerMinute =
        engineRevolutionsPerMinuteAt(dynamics.drivetrain, selectedGearIndex - 1, speedMetersPerSecond);
    const double maximumLowerGearRevolutionsPerMinute = controls.isArcadeStyle
                                                            ? effectiveRedlineRevolutionsPerMinute * kArcadeDownshiftMaximumRedlineShare
                                                            : effectiveRedlineRevolutionsPerMinute;
    if (lowerGearRevolutionsPerMinute > maximumLowerGearRevolutionsPerMinute) {
      break;
    }
    const double forceMargin = controls.isArcadeStyle ? kArcadeDownshiftForceMarginFraction : kGearDownshiftForceMarginFraction;
    if (forceAtGearNewtons(dynamics, selectedGearIndex - 1, speedMetersPerSecond, controls.redlineFactor) <=
        forceMargin * forceAtGearNewtons(dynamics, selectedGearIndex, speedMetersPerSecond, controls.redlineFactor)) {
      break;
    }
    selectedGearIndex -= 1;
  }
  selection.gearIndex = selectedGearIndex;
  if (selectedGearIndex != clampedGearIndex) {
    selection.timeInCurrentGearSeconds = 0.0;
    if (controls.isArcadeStyle) {
      selection.shiftTimerSeconds = kArcadeShiftDurationSeconds;
    }
  }
  return selection;
}

struct SlipAngles {
  double front = 0.0;
  double rear = 0.0;
};

// Slip angles seen in the direction of travel, so reversing gives the mirrored (and correct) signs.
SlipAngles slipAnglesOf(const DriveDynamics& dynamics, const DynamicsMotion& motion) {
  const double direction = motion.aheadSpeedMetersPerSecond < 0.0 ? -1.0 : 1.0;
  const double referenceSpeed = maximumOf(absoluteValueOf(motion.aheadSpeedMetersPerSecond), kMinimumSlipSpeedMetersPerSecond);
  const double frontSideSpeed = motion.sideSpeedMetersPerSecond + dynamics.centerOfMassToFrontAxleMeters * motion.yawRateRadiansPerSecond;
  const double rearSideSpeed = motion.sideSpeedMetersPerSecond - dynamics.centerOfMassToRearAxleMeters * motion.yawRateRadiansPerSecond;
  return SlipAngles{motion.steerAngleRadians - arcTangentOf((direction * frontSideSpeed) / referenceSpeed),
                    -arcTangentOf((direction * rearSideSpeed) / referenceSpeed)};
}

// Below the minimum slip speed the slip angle means nothing: the lateral forces fade out and the kinematic model takes over.
double kinematicBlendOf(const double aheadSpeedMetersPerSecond) {
  return clampValue(absoluteValueOf(aheadSpeedMetersPerSecond) / kMinimumSlipSpeedMetersPerSecond, 0.0, 1.0);
}

// The slip angles chased over the relaxation length, with the exact step of §1.1 so a fast spin of the wheel never overshoots. The
// arcade chases over its shorter length (backlog F2), so a binary key tap does not jump the tire to full slip in one step.
SlipAngles relaxedSlipAnglesOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                               const double dtSeconds) {
  const SlipAngles kinematicSlipAngles = slipAnglesOf(dynamics, motion);
  const double relaxationLengthMeters = controls.isArcadeStyle ? kArcadeTireRelaxationLengthMeters : kTireRelaxationLengthMeters;
  const double referenceSpeed = maximumOf(absoluteValueOf(motion.aheadSpeedMetersPerSecond), kMinimumSlipSpeedMetersPerSecond);
  const double chaseShare = 1.0 - exponentOf(-referenceSpeed * dtSeconds / relaxationLengthMeters);
  return SlipAngles{motion.frontSlipAngleRadians + (kinematicSlipAngles.front - motion.frontSlipAngleRadians) * chaseShare,
                    motion.rearSlipAngleRadians + (kinematicSlipAngles.rear - motion.rearSlipAngleRadians) * chaseShare};
}

// Lateral magic formula without the curvature term, as a share of the peak force.
double lateralShareOf(const double slipAngleRadians, const double peakSlipAngleRadians) {
  const double stiffness = tangentOf(std::numbers::pi / (2.0 * kTireShapeFactor)) / peakSlipAngleRadians;
  return sineOf(kTireShapeFactor * arcTangentOf(stiffness * slipAngleRadians));
}

// How hard the slip angle works the tire: the force share up to the peak, then the slip angle over the peak one.
double lateralUseOf(const double slipAngleRadians, const double peakSlipAngleRadians) {
  const double ratio = absoluteValueOf(slipAngleRadians) / peakSlipAngleRadians;
  return ratio <= 1.0 ? absoluteValueOf(lateralShareOf(slipAngleRadians, peakSlipAngleRadians)) : ratio;
}

struct AxleLateral {
  // Signed share of the axle's lateral grip the slip angle asks for (positive to the left), after the low-speed blend.
  double share = 0.0;
  // Unsigned demand for the telemetry: above 1 the tire is past its peak and slides.
  double use = 0.0;
};

// What the slip angles ask of each axle; the handbrake locks the rear, which then needs a much larger slip angle to grip. Locked
// front wheels (no anti-lock, §1.5) keep only a share of their lateral grip, so the car plows straight on.
std::array<AxleLateral, 2> axleLateralsOf(const DynamicsControls& controls, const DynamicsMotion& motion, const SlipAngles& slipAngles,
                                          const bool areWheelsLocked) {
  const double blend = kinematicBlendOf(motion.aheadSpeedMetersPerSecond);
  const double direction = motion.aheadSpeedMetersPerSecond < 0.0 ? -1.0 : 1.0;
  const double rearPeakSlipAngleRadians =
      kTireSlipAngleAtPeakRadians / (controls.isHandbrakeEngaged ? kHandbrakeRearCorneringStiffnessFraction : 1.0);
  const auto lateralOf = [direction, blend](const double slipAngleRadians, const double peakSlipAngleRadians) {
    return AxleLateral{direction * blend * lateralShareOf(slipAngleRadians, peakSlipAngleRadians),
                       blend * lateralUseOf(slipAngleRadians, peakSlipAngleRadians)};
  };
  std::array<AxleLateral, 2> laterals{std::array<AxleLateral, 2>{lateralOf(slipAngles.front, kTireSlipAngleAtPeakRadians),
                                                                 lateralOf(slipAngles.rear, rearPeakSlipAngleRadians)}};
  if (areWheelsLocked) {
    laterals[0].share *= kLockedFrontLateralShare;
  }
  return laterals;
}

// Share of an axle's longitudinal grip an assist leaves beside the lateral demand (friction ellipse), never below the assist's floor.
double longitudinalReserveOf(const double lateralShare, const double minimumShare) {
  return maximumOf(minimumShare, squareRootOf(maximumOf(0.0, 1.0 - lateralShare * lateralShare)));
}

struct LongitudinalDemand {
  AxlePair axleNewtons;
  bool isDriveForceApplied = false;
  double frontBrakeNewtons = 0.0;
  double frontDriveShare = 0.0;
  bool isAntilockActive = false;
  bool isTractionControlActive = false;
};

struct DemandInput {
  const DriveDynamics* dynamics = nullptr;
  const DynamicsControls* controls = nullptr;
  PedalMode mode = PedalMode::Coast;
  double aheadSpeedMetersPerSecond = 0.0;
  int gearIndex = 0;
  AxlePair axleLoadsNewtons;
  AxlePair axleGripNewtons;
  std::array<AxleLateral, 2> laterals;
  double shiftTimerSeconds = 0.0;
  bool isBurnout = false;
  double effectiveFrictionCoefficient = 0.0;
};

// Signed force of the powertrain at the driven axle(s): positive in drive, negative in reverse and when lifting off. A gear change
// in course cuts the drive force; nitro multiplies it while it flows.
double powertrainForceNewtonsOf(const DemandInput& input) {
  const double speed = absoluteValueOf(input.aheadSpeedMetersPerSecond);
  const double redlineFactor = input.controls->redlineFactor;
  if (input.mode == PedalMode::Drive) {
    if (input.shiftTimerSeconds > 0.0) {
      return 0.0;
    }
    return input.controls->nitroTorqueFactor * forceAtGearNewtons(*input.dynamics, input.gearIndex, speed, redlineFactor);
  }
  if (input.mode == PedalMode::Reverse) {
    if (input.shiftTimerSeconds > 0.0) {
      return 0.0;
    }
    return input.aheadSpeedMetersPerSecond > -kReverseMaximumSpeedMetersPerSecond
               ? -kReverseForceFraction * forceAtGearNewtons(*input.dynamics, 0, speed, redlineFactor)
               : 0.0;
  }
  if (input.mode == PedalMode::Coast && input.aheadSpeedMetersPerSecond > 0.0) {
    return -kEngineBrakingTorqueFraction * forceAtGearNewtons(*input.dynamics, input.gearIndex, speed, redlineFactor);
  }
  return 0.0;
}

// Brake force asked of each axle: the pedal demand split by the fixed bias, with what one axle cannot hold handed to the other.
AxlePair brakeSplitNewtons(const DriveDynamics& dynamics, const double effectiveFrictionCoefficient, const AxlePair& capacitiesNewtons) {
  const double demandNewtons = kFullBrakeFrictionDemandFraction * effectiveFrictionCoefficient * weightNewtonsOf(dynamics);
  const double frontNewtons = demandNewtons * kDefaultBrakeFrontBiasRatio;
  const double rearNewtons = demandNewtons - frontNewtons;
  if (rearNewtons > capacitiesNewtons.rear) {
    return AxlePair{minimumOf(capacitiesNewtons.front, frontNewtons + rearNewtons - capacitiesNewtons.rear), capacitiesNewtons.rear};
  }
  if (frontNewtons > capacitiesNewtons.front) {
    return AxlePair{capacitiesNewtons.front, minimumOf(capacitiesNewtons.rear, rearNewtons + frontNewtons - capacitiesNewtons.front)};
  }
  return AxlePair{frontNewtons, rearNewtons};
}

// Traction control: the drive (or reverse) force of an axle never takes more than the grip its lateral demand leaves.
double tractionCappedNewtons(const double forceNewtons, const double capacityNewtons) {
  return signOf(forceNewtons) * minimumOf(absoluteValueOf(forceNewtons), capacityNewtons);
}

// Share of the engine force each axle gets; the all-wheel layout follows the dynamic axle loads.
AxlePair drivenAxleSharesOf(const DrivenAxlesKind drivenAxles, const AxlePair& axleLoadsNewtons) {
  switch (drivenAxles) {
  case DrivenAxlesKind::Front:
    return AxlePair{1.0, 0.0};
  case DrivenAxlesKind::Rear:
    return AxlePair{0.0, 1.0};
  case DrivenAxlesKind::All: {
    const double totalLoadNewtons = axleLoadsNewtons.front + axleLoadsNewtons.rear;
    return AxlePair{axleLoadsNewtons.front / totalLoadNewtons, axleLoadsNewtons.rear / totalLoadNewtons};
  }
  }
  return AxlePair{1.0, 0.0};
}

LongitudinalDemand longitudinalDemandOf(const DemandInput& input) {
  const DriveDynamics& dynamics = *input.dynamics;
  const DynamicsControls& controls = *input.controls;
  const double travelDirection = input.aheadSpeedMetersPerSecond < 0.0 ? -1.0 : 1.0;
  // The engine spins the spinning parts up with the car, so only this share of its force reaches the road (Gillespie); in a held drift the
  // driven wheels already spin at a steady overspeed, nothing speeds up with the car, and the whole force reaches the sliding tire.
  const double rotatingMassFactor =
      controls.isDriftHeld
          ? 1.0
          : rotationalMassFactorOf(overallGearRatioOf(dynamics.drivetrain, input.mode == PedalMode::Reverse ? 0 : input.gearIndex));
  const double powertrainNewtons = powertrainForceNewtonsOf(input) / rotatingMassFactor;
  const AxlePair axleShares = drivenAxleSharesOf(dynamics.drivenAxles, input.axleLoadsNewtons);
  const bool isTractionControlOn = isTractionControlActive(controls);
  const bool isAntilockOn = isAntilockBrakingActive(controls);
  // With the traction control off the driven axle keeps the whole engine force; the wheelspin grip loss does the rest (§1.5).
  const auto driveCapacityOf = [&input, isTractionControlOn](const int axleIndex) {
    const double axleGripNewtons = axleIndex == 0 ? input.axleGripNewtons.front : input.axleGripNewtons.rear;
    const double lateralShare = input.laterals[static_cast<std::size_t>(axleIndex)].share;
    return axleGripNewtons * longitudinalReserveOf(lateralShare, kTractionControlMinimumDriveShare) * (isTractionControlOn ? 1.0 : 1e9);
  };
  // Without anti-lock the brake may ask for the whole axle grip; the ellipse and the lockup timer punish it (§1.5).
  const auto brakeCapacityOf = [&input, isAntilockOn](const int axleIndex, const double minimumShare) {
    const double axleGripNewtons = axleIndex == 0 ? input.axleGripNewtons.front : input.axleGripNewtons.rear;
    if (!isAntilockOn) {
      return axleGripNewtons;
    }
    const double lateralShare = input.laterals[static_cast<std::size_t>(axleIndex)].share;
    return axleGripNewtons * longitudinalReserveOf(lateralShare, minimumShare);
  };
  const bool isPowered = input.mode == PedalMode::Drive || input.mode == PedalMode::Reverse;
  // A held drift lets only the rear wheels spin (ADR-28): spun front wheels would only take the steering away.
  const bool isRearTractionCapped = isPowered && !controls.isDriftHeld;
  const double frontDriveNewtons =
      isPowered ? tractionCappedNewtons(powertrainNewtons * axleShares.front, driveCapacityOf(0)) : powertrainNewtons * axleShares.front;
  const double rearDriveNewtons = isRearTractionCapped ? tractionCappedNewtons(powertrainNewtons * axleShares.rear, driveCapacityOf(1))
                                                       : powertrainNewtons * axleShares.rear;
  const AxlePair brakeNewtons =
      input.mode == PedalMode::ServiceBrake
          ? brakeSplitNewtons(dynamics, input.effectiveFrictionCoefficient,
                              AxlePair{brakeCapacityOf(0, kAntilockMinimumBrakeShare), brakeCapacityOf(1, kAntilockMinimumRearBrakeShare)})
          : AxlePair{0.0, 0.0};
  const double handbrakeNewtons = controls.isHandbrakeEngaged ? kHandbrakeRearForceFraction * input.axleGripNewtons.rear : 0.0;
  // Burnout (§1.9): the front brakes hold the car while the driven rear wheels spin free and deliver nothing.
  const double frontTotalNewtons =
      input.isBurnout ? -travelDirection * input.axleGripNewtons.front : frontDriveNewtons - travelDirection * brakeNewtons.front;
  const double rearTotalNewtons =
      input.isBurnout ? 0.0
                      : rearDriveNewtons - travelDirection * brakeNewtons.rear - signOf(input.aheadSpeedMetersPerSecond) * handbrakeNewtons;
  const bool isAntilockActive =
      isAntilockOn && input.mode == PedalMode::ServiceBrake &&
      brakeNewtons.front + brakeNewtons.rear <
          kFullBrakeFrictionDemandFraction * input.effectiveFrictionCoefficient * weightNewtonsOf(dynamics) - kForceToleranceNewtons;
  const bool isTractionControlAlreadyActive =
      isTractionControlOn && isPowered &&
      absoluteValueOf(frontDriveNewtons) + absoluteValueOf(rearDriveNewtons) < absoluteValueOf(powertrainNewtons) - kForceToleranceNewtons;
  LongitudinalDemand demand;
  demand.axleNewtons = AxlePair{frontTotalNewtons, rearTotalNewtons};
  demand.isDriveForceApplied = !input.isBurnout && isPowered && powertrainNewtons != 0.0;
  demand.frontBrakeNewtons = brakeNewtons.front;
  demand.frontDriveShare = axleShares.front;
  demand.isAntilockActive = isAntilockActive;
  demand.isTractionControlActive = isTractionControlAlreadyActive;
  return demand;
}

struct AxleResult {
  double longitudinalNewtons = 0.0;
  double lateralNewtons = 0.0;
  double gripUtilization = 0.0;
  WheelPair wheelGripUtilizations;
};

struct AxleInput {
  WheelPair wheelLoadsNewtons;
  double longitudinalDemandNewtons = 0.0;
  AxleLateral lateral;
  double frictionCoefficient = 0.0;
  double lateralGripFactor = 1.0;
  // Static load of one wheel of this axle, for the load sensitivity (§1.2); 0 disables it.
  double staticWheelLoadNewtons = 0.0;
  // Load sensitivity gain and its factor band (§1.2); a gain of 0 disables it.
  double loadSensitivity = 0.0;
  double loadSensitivityMinimumFactor = 1.0;
  double loadSensitivityMaximumFactor = 1.0;
  // Extra grip lost past the friction ellipse peak (§1.3); 0 disables it.
  double slideGripDrop = 0.0;
};

// A heavier wheel grips proportionally less: the effective friction falls as the load rises over the static one (§1.2).
double loadSensitiveFrictionOf(const AxleInput& input, const double wheelLoadNewtons) {
  if (input.loadSensitivity == 0.0 || input.staticWheelLoadNewtons <= 0.0) {
    return input.frictionCoefficient;
  }
  const double factor = clampValue(1.0 - input.loadSensitivity * (wheelLoadNewtons / input.staticWheelLoadNewtons - 1.0),
                                   input.loadSensitivityMinimumFactor, input.loadSensitivityMaximumFactor);
  return input.frictionCoefficient * factor;
}

// Friction ellipse per wheel. The axle force is shared by wheel load, and a demand beyond the ellipse is scaled back in proportion.
AxleResult axleForcesOf(const AxleInput& input) {
  const double axleLoadNewtons = input.wheelLoadsNewtons.left + input.wheelLoadsNewtons.right;
  AxleResult result;
  const std::array<double, 2> wheelLoadArray{input.wheelLoadsNewtons.left, input.wheelLoadsNewtons.right};
  std::array<double, 2> wheelGripArray{0.0, 0.0};
  for (std::size_t wheelIndex = 0; wheelIndex < wheelLoadArray.size(); ++wheelIndex) {
    const double loadNewtons = wheelLoadArray[wheelIndex];
    const double limitNewtons = loadSensitiveFrictionOf(input, loadNewtons) * loadNewtons;
    const double longitudinalDemandNewtons =
        axleLoadNewtons > 0.0 ? (input.longitudinalDemandNewtons * loadNewtons) / axleLoadNewtons : input.longitudinalDemandNewtons / 2.0;
    if (limitNewtons <= 0.0) {
      if (longitudinalDemandNewtons != 0.0 || input.lateral.use > 0.0) {
        result.gripUtilization = kMaximumReportedGripUtilization;
      }
      wheelGripArray[wheelIndex] = result.gripUtilization;
      continue;
    }
    const double longitudinalUse = longitudinalDemandNewtons / limitNewtons;
    const double excess = hypotenuseOf(longitudinalUse, input.lateral.share);
    // Past the ellipse the grip also falls a little, so a slide loosens gradually instead of letting go (§1.3).
    const double slideDrop = 1.0 - input.slideGripDrop * clampValue(excess - 1.0, 0.0, 1.0);
    const double scale = (excess > 1.0 ? 1.0 / excess : 1.0) * slideDrop;
    result.longitudinalNewtons += longitudinalDemandNewtons * scale;
    result.lateralNewtons += input.lateral.share * input.lateralGripFactor * limitNewtons * scale;
    const double wheelUse = minimumOf(hypotenuseOf(longitudinalUse, input.lateral.use), kMaximumReportedGripUtilization);
    wheelGripArray[wheelIndex] = wheelUse;
    result.gripUtilization = maximumOf(result.gripUtilization, wheelUse);
  }
  result.wheelGripUtilizations = WheelPair{wheelGripArray[0], wheelGripArray[1]};
  return result;
}

// Air drag on the whole car plus rolling resistance summed per axle, each with its surface multiplier.
double resistanceNewtonsOf(const DriveDynamics& dynamics, const double aheadSpeedMetersPerSecond, const AxlePair& axleLoadsNewtons,
                           const WheelPair& rollingResistanceFactors) {
  const double rollingNewtons =
      (axleLoadsNewtons.front * rollingResistanceFactors.left + axleLoadsNewtons.rear * rollingResistanceFactors.right) *
      dynamics.rollingResistanceCoefficient * signOf(aheadSpeedMetersPerSecond);
  return -(0.5 * kAirDensityKilogramsPerCubicMeter * dynamics.dragAreaSquareMeters * aheadSpeedMetersPerSecond *
               absoluteValueOf(aheadSpeedMetersPerSecond) +
           rollingNewtons);
}

double revolutionsForDisplay(const DriveDynamics& dynamics, const PedalMode mode, const int gearIndex, const double speedMetersPerSecond,
                             const bool isBurnout) {
  if (isBurnout) {
    // The spinning wheels race the engine independently of the road speed (§1.9).
    return clampValue(0.85 * dynamics.drivetrain.redlineRevolutionsPerMinute, dynamics.drivetrain.idleRevolutionsPerMinute,
                      dynamics.drivetrain.redlineRevolutionsPerMinute);
  }
  const bool isEngineLoaded = mode == PedalMode::Drive || mode == PedalMode::Reverse;
  const double revolutionsPerMinute = isEngineLoaded ? curveRevolutionsPerMinuteOf(dynamics.drivetrain, gearIndex, speedMetersPerSecond)
                                                     : engineRevolutionsPerMinuteAt(dynamics.drivetrain, gearIndex, speedMetersPerSecond);
  return clampValue(revolutionsPerMinute, dynamics.drivetrain.idleRevolutionsPerMinute, dynamics.drivetrain.redlineRevolutionsPerMinute);
}

// Body sideslip in the drive-physics convention: positive when the nose points left of where the car travels.
double bodySideslipRadiansOf(const DynamicsMotion& motion) {
  return -arcTangentTwoOf(motion.sideSpeedMetersPerSecond, motion.aheadSpeedMetersPerSecond);
}

// Yaw acceleration ceiling of §1.7/§2.3: counter-steering a deep drift is allowed to rotate faster.
double yawAccelerationCeilingOf(const DynamicsControls& controls, const DynamicsMotion& motion) {
  const bool isCountersteering = motion.steerAngleRadians * motion.yawRateRadiansPerSecond < 0.0 &&
                                 absoluteValueOf(bodySideslipRadiansOf(motion)) > kCountersteerDriftThresholdRadians;
  if (controls.isArcadeStyle) {
    return isCountersteering ? kArcadeCountersteerYawCeilingRadiansPerSecondSquared : kArcadeYawAccelerationCeilingRadiansPerSecondSquared;
  }
  const double ceiling = isStabilityControlActive(controls) ? kYawAccelerationCeilingWithStabilityRadiansPerSecondSquared
                                                            : kYawAccelerationCeilingWithoutStabilityRadiansPerSecondSquared;
  return isCountersteering ? ceiling * kCountersteerYawCeilingFactor : ceiling;
}

// The arcade drift assistant (§2.2.4): while the tail steps out, a yaw moment against the rotation grows with the drift angle.
double driftAssistantMomentNewtonsMetersOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion) {
  if (!controls.isArcadeDrifting || controls.isAirborne) {
    return 0.0;
  }
  const double sideslipRadians = bodySideslipRadiansOf(motion);
  if (sideslipRadians * motion.yawRateRadiansPerSecond <= 0.0) {
    return 0.0;
  }
  const double driftDegrees = absoluteValueOf(sideslipRadians) * (180.0 / std::numbers::pi);
  const double gain = driftDegrees <= 30.0 ? 0.45 * driftDegrees / 30.0 : clampValue(0.45 + 0.55 * (driftDegrees - 30.0) / 30.0, 0.0, 1.0);
  const double catchShare = clampValue((absoluteValueOf(motion.yawRateRadiansPerSecond) - kDriftAssistantCatchThresholdRadiansPerSecond) /
                                           kDriftAssistantCatchSpanRadiansPerSecond,
                                       0.0, 1.0);
  const double dampingPerSecond = kDriftAssistantYawDampingPerSecond + kDriftAssistantCatchYawDampingPerSecond * catchShare;
  return -dampingPerSecond * dynamics.yawInertiaKilogramSquareMeters * gain * motion.yawRateRadiansPerSecond;
}

struct AxleSet {
  AxleResult front;
  AxleResult rear;
};

struct AxleGripFactors {
  double frontFrictionFactor = 1.0;
  double rearFrictionFactor = 1.0;
  double rearLateralGripFactor = kRearLateralGripFactor;
};

// Per-axle grip multipliers of §1.5/§2.2: the driven wheels lose grip to wheelspin with the traction control off, every wheel loses
// grip while locked, and in an arcade drift the rear lateral grip follows the drift angle instead of the semi-sim value.
AxleGripFactors axleGripFactorsOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                                  const PedalMode mode, const bool areWheelsLocked) {
  AxleGripFactors factors;
  const double speedMetersPerSecond = absoluteValueOf(motion.aheadSpeedMetersPerSecond);
  const bool isWheelspinning = !isTractionControlActive(controls) && mode == PedalMode::Drive && controls.isThrottlePressed &&
                               speedMetersPerSecond < kRawWheelspinMaximumSpeedMetersPerSecond;
  const double wheelspinLoss =
      isWheelspinning ? kRawWheelspinGripLoss * (1.0 - speedMetersPerSecond / kRawWheelspinMaximumSpeedMetersPerSecond) : 0.0;
  if (dynamics.drivenAxles == DrivenAxlesKind::Front || dynamics.drivenAxles == DrivenAxlesKind::All) {
    factors.frontFrictionFactor *= 1.0 - wheelspinLoss;
  }
  if (dynamics.drivenAxles == DrivenAxlesKind::Rear || dynamics.drivenAxles == DrivenAxlesKind::All) {
    factors.rearFrictionFactor *= 1.0 - wheelspinLoss;
  }
  if (areWheelsLocked) {
    factors.frontFrictionFactor *= 1.0 - kLockedGripLoss;
    factors.rearFrictionFactor *= 1.0 - kLockedGripLoss;
  }
  if (controls.isArcadeStyle) {
    factors.rearLateralGripFactor *= controls.rearGripFactor;
    if (controls.isArcadeDrifting) {
      const double sideslipRadians = arcTangentTwoOf(motion.sideSpeedMetersPerSecond, motion.aheadSpeedMetersPerSecond);
      const double driftShare = clampValue(absoluteValueOf(sideslipRadians) / ((45.0 * std::numbers::pi) / 180.0), 0.0, 1.0);
      factors.rearLateralGripFactor = (0.85 - 0.22 * driftShare) * controls.rearGripFactor;
    }
  }
  return factors;
}

// Forces of both axles: the lateral load transfer is split by the static weight of each axle.
AxleSet axleSetOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                  const LongitudinalDemand& demand, const std::array<AxleLateral, 2>& laterals, const AxlePair& axleLoadsNewtons,
                  const DynamicsSurface& surface, const double effectiveFrictionCoefficient, const AxleGripFactors& gripFactors) {
  const double rollTransferNewtons =
      (dynamics.massKilograms * motion.previousLateralAccelerationMetersPerSecondSquared * dynamics.centerOfMassHeightMeters) /
      dynamics.averageTrackMeters;
  const AxlePair staticWheelLoadsNewtons = staticWheelLoadsOf(dynamics);
  // Load sensitivity and slide drop run in both styles; the arcade uses the reduced gains of §2 (backlog F3).
  const double loadSensitivity = controls.isArcadeStyle ? kArcadeLoadSensitivity : kLoadSensitivity;
  const double loadSensitivityMinimumFactor = controls.isArcadeStyle ? kArcadeLoadSensitivityMinimumFactor : kLoadSensitivityMinimumFactor;
  const double loadSensitivityMaximumFactor = controls.isArcadeStyle ? kArcadeLoadSensitivityMaximumFactor : kLoadSensitivityMaximumFactor;
  const double slideGripDrop = controls.isArcadeStyle ? kArcadeSlideGripDrop : kSlideGripDrop;
  AxleSet axleSet;
  axleSet.front = axleForcesOf(
      AxleInput{wheelLoadsOf(axleLoadsNewtons.front, rollTransferNewtons * dynamics.frontWeightFraction), demand.axleNewtons.front,
                laterals[0], effectiveFrictionCoefficient * surface.frictionFactors[0] * gripFactors.frontFrictionFactor, 1.0,
                staticWheelLoadsNewtons.front, loadSensitivity, loadSensitivityMinimumFactor, loadSensitivityMaximumFactor, slideGripDrop});
  axleSet.rear = axleForcesOf(AxleInput{
      wheelLoadsOf(axleLoadsNewtons.rear, rollTransferNewtons * (1.0 - dynamics.frontWeightFraction)), demand.axleNewtons.rear, laterals[1],
      effectiveFrictionCoefficient * surface.frictionFactors[1] * gripFactors.rearFrictionFactor, gripFactors.rearLateralGripFactor,
      staticWheelLoadsNewtons.rear, loadSensitivity, loadSensitivityMinimumFactor, loadSensitivityMaximumFactor, slideGripDrop});
  return axleSet;
}

struct StabilityAction {
  double yawMomentNewtonMeters = 0.0;
  double dragNewtons = 0.0;
};

constexpr StabilityAction kNoStabilityAction{};

// In a held drift (ADR-28) the stability control lets the car slide, and only stops it rotating against the held key.
StabilityAction driftYawGuardOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                                const double rearGripNewtons) {
  const double key = (controls.isLeftPressed ? 1.0 : 0.0) - (controls.isRightPressed ? 1.0 : 0.0);
  if (key * motion.yawRateRadiansPerSecond >= 0.0) {
    return kNoStabilityAction;
  }
  const double leverMeters = dynamics.averageTrackMeters / 2.0;
  const double maximumMomentNewtonMeters = (rearGripNewtons / 2.0) * leverMeters;
  const double wantedMomentNewtonMeters =
      -dynamics.yawInertiaKilogramSquareMeters * kStabilityControlRatePerSecond * motion.yawRateRadiansPerSecond;
  const double yawMomentNewtonMeters = clampValue(wantedMomentNewtonMeters, -maximumMomentNewtonMeters, maximumMomentNewtonMeters);
  return StabilityAction{yawMomentNewtonMeters, absoluteValueOf(yawMomentNewtonMeters) / leverMeters};
}

// Stability control: once the body sideslip, judged a moment ahead at its present rate, passes its threshold and keeps growing, brake the
// outer front wheel to cancel that growth. Under braking it first moves the brake force already on the front axle from the inner wheel to
// the outer one (ADR-24), so only the moment beyond it adds drag.
StabilityAction stabilityActionOf(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                                  const double frontGripNewtons, const double frontBrakeNewtons, const double rearGripNewtons) {
  const double aheadSpeed = motion.aheadSpeedMetersPerSecond;
  if (!isStabilityControlActive(controls) || aheadSpeed < kStabilityControlMinimumSpeedMetersPerSecond) {
    return kNoStabilityAction;
  }
  if (controls.isDriftHeld) {
    return driftYawGuardOf(dynamics, controls, motion, rearGripNewtons);
  }
  if (controls.isHandbrakeEngaged) {
    return kNoStabilityAction;
  }
  const double sideslipRadians = arcTangentTwoOf(motion.sideSpeedMetersPerSecond, aheadSpeed);
  const double sideslipRate = motion.previousLateralAccelerationMetersPerSecondSquared / aheadSpeed - motion.yawRateRadiansPerSecond;
  const double predictedSideslipRadians = sideslipRadians + sideslipRate * kStabilityControlLookaheadSeconds;
  if (signOf(sideslipRate) != signOf(predictedSideslipRadians)) {
    return kNoStabilityAction;
  }
  // Sideslip on the side of the yaw is the geometry of a slow tight turn, not a spin: only the tail stepping out is corrected.
  if (signOf(predictedSideslipRadians) == signOf(motion.yawRateRadiansPerSecond)) {
    return kNoStabilityAction;
  }
  // The arcade lets the body slide much farther before correcting, so the drift survives the stability control (§2.3).
  const double startSideslipRadians =
      controls.isArcadeStyle ? kArcadeStabilityControlStartSideslipRadians : kStabilityControlStartSideslipRadians;
  const double fullSideslipRadians =
      controls.isArcadeStyle ? startSideslipRadians + (kStabilityControlFullSideslipRadians - kStabilityControlStartSideslipRadians)
                             : kStabilityControlFullSideslipRadians;
  const double weight = clampValue(
      (absoluteValueOf(predictedSideslipRadians) - startSideslipRadians) / (fullSideslipRadians - startSideslipRadians), 0.0, 1.0);
  const double leverMeters = dynamics.averageTrackMeters / 2.0;
  const double maximumMomentNewtonMeters = (frontGripNewtons / 2.0) * leverMeters;
  const double wantedMomentNewtonMeters = weight * dynamics.yawInertiaKilogramSquareMeters * kStabilityControlRatePerSecond * sideslipRate;
  const double yawMomentNewtonMeters = clampValue(wantedMomentNewtonMeters, -maximumMomentNewtonMeters, maximumMomentNewtonMeters);
  return StabilityAction{yawMomentNewtonMeters, maximumOf(0.0, absoluteValueOf(yawMomentNewtonMeters) / leverMeters - frontBrakeNewtons)};
}

struct BodyForces {
  double forwardNewtons = 0.0;
  double leftNewtons = 0.0;
  double yawMomentNewtonMeters = 0.0;
};

// The front wheel plane is turned by the steering, so its forces reach the body rotated by that angle.
BodyForces bodyForcesOf(const DriveDynamics& dynamics, const AxleSet& axles, const DynamicsMotion& motion, const AxlePair& axleLoadsNewtons,
                        const WheelPair& rollingResistanceFactors, const StabilityAction& stability) {
  const double steerCosine = cosineOf(motion.steerAngleRadians);
  const double steerSine = sineOf(motion.steerAngleRadians);
  const double frontForwardNewtons = axles.front.longitudinalNewtons * steerCosine - axles.front.lateralNewtons * steerSine;
  const double frontLeftNewtons = axles.front.longitudinalNewtons * steerSine + axles.front.lateralNewtons * steerCosine;
  BodyForces forces;
  forces.forwardNewtons = frontForwardNewtons + axles.rear.longitudinalNewtons - stability.dragNewtons +
                          resistanceNewtonsOf(dynamics, motion.aheadSpeedMetersPerSecond, axleLoadsNewtons, rollingResistanceFactors);
  forces.leftNewtons = frontLeftNewtons + axles.rear.lateralNewtons;
  forces.yawMomentNewtonMeters = dynamics.centerOfMassToFrontAxleMeters * frontLeftNewtons -
                                 dynamics.centerOfMassToRearAxleMeters * axles.rear.lateralNewtons + stability.yawMomentNewtonMeters;
  return forces;
}

struct IntegratedMotion {
  double aheadSpeedMetersPerSecond = 0.0;
  double sideSpeedMetersPerSecond = 0.0;
  double yawRateRadiansPerSecond = 0.0;
  double longitudinalAccelerationMetersPerSecondSquared = 0.0;
  double lateralAccelerationMetersPerSecondSquared = 0.0;
};

// Semi-implicit Euler in the car frame, with the low-speed mix that hands the car over to the kinematic model. The dynamic yaw
// rate never accelerates past the style ceiling, so no single step spins the car (§1.7/§2.3).
IntegratedMotion integrateMotion(const DriveDynamics& dynamics, const DynamicsMotion& motion, const BodyForces& forces,
                                 const bool isDriveForceApplied, const bool isAirborne, const double dtSeconds,
                                 const double yawAccelerationCeiling) {
  const double aheadSpeed = motion.aheadSpeedMetersPerSecond;
  const double longitudinalAcceleration = forces.forwardNewtons / dynamics.massKilograms;
  const double lateralAcceleration = forces.leftNewtons / dynamics.massKilograms;
  // Resistances and brakes stop the car; they never push it backwards.
  const double integratedAheadSpeed = aheadSpeed + longitudinalAcceleration * dtSeconds;
  const double nextAheadSpeed =
      !isDriveForceApplied && aheadSpeed != 0.0 && signOf(integratedAheadSpeed) != signOf(aheadSpeed) ? 0.0 : integratedAheadSpeed;
  const double lowSpeedWeight = isAirborne ? 0.0 : 1.0 - kinematicBlendOf(aheadSpeed);
  const double nextSideSpeed = (motion.sideSpeedMetersPerSecond + lateralAcceleration * dtSeconds) *
                               exponentOf(-kLowSpeedLateralDampingRatePerSecond * lowSpeedWeight * dtSeconds);
  const double uncappedYawRate =
      motion.yawRateRadiansPerSecond + (forces.yawMomentNewtonMeters / dynamics.yawInertiaKilogramSquareMeters) * dtSeconds;
  const double cappedYawAcceleration =
      clampValue((uncappedYawRate - motion.yawRateRadiansPerSecond) / dtSeconds, -yawAccelerationCeiling, yawAccelerationCeiling);
  const double dynamicYawRate = motion.yawRateRadiansPerSecond + cappedYawAcceleration * dtSeconds;
  const double kinematicYawRate = (aheadSpeed * tangentOf(motion.steerAngleRadians)) / dynamics.wheelbaseMeters;
  IntegratedMotion integrated;
  integrated.aheadSpeedMetersPerSecond = nextAheadSpeed;
  integrated.sideSpeedMetersPerSecond = nextSideSpeed;
  integrated.yawRateRadiansPerSecond =
      dynamicYawRate + (kinematicYawRate - dynamicYawRate) * minimumOf(1.0, kLowSpeedYawRecoveryRatePerSecond * lowSpeedWeight * dtSeconds);
  integrated.longitudinalAccelerationMetersPerSecondSquared = longitudinalAcceleration;
  integrated.lateralAccelerationMetersPerSecondSquared = lateralAcceleration;
  return integrated;
}

} // namespace

DynamicsStepResult stepDriveDynamics(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                                     const double dtSeconds, const std::optional<DynamicsSurface>& surface) {
  const double aheadSpeed = motion.aheadSpeedMetersPerSecond;
  const double speed = absoluteValueOf(aheadSpeed);
  const PedalMode mode = pedalModeOf(controls, motion);
  const GearSelection gearSelection = selectGearOf(dynamics, controls, motion, dtSeconds);
  const int gearIndex = gearSelection.gearIndex;
  const AxlePair axleLoadsNewtons =
      axleLoadsOf(dynamics, controls, motion.previousLongitudinalAccelerationMetersPerSecondSquared, aheadSpeed);
  const DynamicsSurface resolvedSurface = surface.value_or(DynamicsSurface{});
  const WheelPair rollingResistanceFactors{resolvedSurface.rollingResistanceFactors[0], resolvedSurface.rollingResistanceFactors[1]};
  const double effectiveFrictionCoefficient = effectiveFrictionCoefficientOf(dynamics, controls);
  const AxlePair axleGripNewtons{effectiveFrictionCoefficient * resolvedSurface.frictionFactors[0] * axleLoadsNewtons.front,
                                 effectiveFrictionCoefficient * resolvedSurface.frictionFactors[1] * axleLoadsNewtons.rear};
  // Full braking without the accelerator held long enough locks the wheels when the anti-lock is off (§1.5).
  const double brakeHeldSeconds =
      mode == PedalMode::ServiceBrake && !controls.isThrottlePressed ? motion.brakeHeldSeconds + dtSeconds : 0.0;
  const bool areWheelsLocked =
      !isAntilockBrakingActive(controls) && brakeHeldSeconds > kLockupDelaySeconds && mode == PedalMode::ServiceBrake;
  const bool isBurnout = controls.isThrottlePressed && controls.isBrakePressed && speed < kBurnoutMaximumSpeedMetersPerSecond &&
                         dynamics.drivenAxles != DrivenAxlesKind::Front && !motion.isReverseGearSelected;
  const SlipAngles slipAngles = relaxedSlipAnglesOf(dynamics, controls, motion, dtSeconds);
  const std::array<AxleLateral, 2> laterals = axleLateralsOf(controls, motion, slipAngles, areWheelsLocked);
  const AxleGripFactors gripFactors = axleGripFactorsOf(dynamics, controls, motion, mode, areWheelsLocked);
  DemandInput demandInput;
  demandInput.dynamics = &dynamics;
  demandInput.controls = &controls;
  demandInput.mode = mode;
  demandInput.aheadSpeedMetersPerSecond = aheadSpeed;
  demandInput.gearIndex = gearIndex;
  demandInput.axleLoadsNewtons = axleLoadsNewtons;
  demandInput.axleGripNewtons = axleGripNewtons;
  demandInput.laterals = laterals;
  demandInput.shiftTimerSeconds = gearSelection.shiftTimerSeconds;
  demandInput.isBurnout = isBurnout;
  demandInput.effectiveFrictionCoefficient = effectiveFrictionCoefficient;
  const LongitudinalDemand demand = longitudinalDemandOf(demandInput);
  const AxleSet axles =
      axleSetOf(dynamics, controls, motion, demand, laterals, axleLoadsNewtons, resolvedSurface, effectiveFrictionCoefficient, gripFactors);
  const StabilityAction stability =
      stabilityActionOf(dynamics, controls, motion, axleGripNewtons.front, demand.frontBrakeNewtons, axleGripNewtons.rear);
  BodyForces bodyForces = bodyForcesOf(dynamics, axles, motion, axleLoadsNewtons, rollingResistanceFactors, stability);
  bodyForces.yawMomentNewtonMeters += driftAssistantMomentNewtonsMetersOf(dynamics, controls, motion);
  if (controls.isAirborne) {
    // In the air no tire, brake or engine force reaches the body: only aerodynamic drag acts along the heading.
    const double airDragNewtons =
        -0.5 * kAirDensityKilogramsPerCubicMeter * dynamics.dragAreaSquareMeters * aheadSpeed * absoluteValueOf(aheadSpeed);
    bodyForces = BodyForces{airDragNewtons, 0.0, 0.0};
  }
  const IntegratedMotion integrated = integrateMotion(dynamics, motion, bodyForces, demand.isDriveForceApplied, controls.isAirborne,
                                                      dtSeconds, yawAccelerationCeilingOf(controls, motion));
  const double gripUtilization = maximumOf(axles.front.gripUtilization, axles.rear.gripUtilization);
  DynamicsStepResult result;
  result.aheadSpeedMetersPerSecond = integrated.aheadSpeedMetersPerSecond;
  result.sideSpeedMetersPerSecond = integrated.sideSpeedMetersPerSecond;
  result.yawRateRadiansPerSecond = integrated.yawRateRadiansPerSecond;
  result.gearIndex = gearIndex;
  result.longitudinalAccelerationMetersPerSecondSquared = integrated.longitudinalAccelerationMetersPerSecondSquared;
  result.lateralAccelerationMetersPerSecondSquared = integrated.lateralAccelerationMetersPerSecondSquared;
  result.engineRevolutionsPerMinute = revolutionsForDisplay(dynamics, mode, gearIndex, speed, isBurnout);
  result.frontSlipAngleRadians = slipAngles.front;
  result.rearSlipAngleRadians = slipAngles.rear;
  result.shiftTimerSeconds = gearSelection.shiftTimerSeconds;
  result.timeInCurrentGearSeconds = gearSelection.timeInCurrentGearSeconds;
  result.brakeHeldSeconds = brakeHeldSeconds;
  result.isReverseGearSelected = gearSelection.isReverseGearSelected;
  result.frontLateralForceNewtons = axles.front.lateralNewtons;
  result.rearLateralForceNewtons = axles.rear.lateralNewtons;
  result.gripUtilization = gripUtilization;
  result.isSlipping =
      gripUtilization > kSlidingGripUtilization || (controls.isHandbrakeEngaged && speed > kMinimumSlipSpeedMetersPerSecond);
  result.telemetry.wheelGripUtilizations =
      std::array<double, 4>{axles.front.wheelGripUtilizations.left, axles.front.wheelGripUtilizations.right,
                            axles.rear.wheelGripUtilizations.left, axles.rear.wheelGripUtilizations.right};
  result.telemetry.frontDriveShare = demand.frontDriveShare;
  result.telemetry.isAntilockActive = demand.isAntilockActive;
  result.telemetry.isTractionControlActive = demand.isTractionControlActive;
  result.telemetry.isStabilityControlActive = stability.yawMomentNewtonMeters != 0.0;
  result.telemetry.isWheelspinning = isBurnout;
  result.isSlipping = result.isSlipping || isBurnout;
  return result;
}

} // namespace vehiclecraft::sim
