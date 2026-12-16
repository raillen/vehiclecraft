#include "vehiclecraft/audio/drive-audio.hpp"

#include <algorithm>
#include <cmath>
#include <numbers>
#include <utility>

namespace vehiclecraft::audio {
namespace {

constexpr double kDegreesPerRevolution = 360.0;
constexpr double kSecondsPerMinute = 60.0;
constexpr double kFourStrokeCycleDegrees = 720.0;
constexpr double kPi = std::numbers::pi;

// Controller tunings (from the studio `EngineSoundController`, same values).
constexpr double kThrottleRisePerSecond = 4.0;
constexpr double kThrottleFallPerSecond = 6.0;
constexpr double kGearChangeCutSeconds = 0.12;
constexpr double kLimiterTriggerFractionOfRedline = 0.995;
constexpr double kLimiterPeriodSeconds = 0.16;
constexpr double kLimiterCutSeconds = 0.08;
constexpr double kDownshiftBlipSeconds = 0.14;
constexpr double kDownshiftBlipThrottle = 0.35;

// Synthesizer tunings (design port of the studio combustion/tire voices; openness is fixed — see README).
constexpr double kIdleLoadFraction = 0.2;
constexpr double kCylinderBiasSpread = 0.05;
constexpr double kFiringVariationSpread = 0.03;
constexpr double kToneBaseCutoffHertz = 1800.0;
constexpr double kToneOpennessSpanHertz = 5200.0;
constexpr double kFixedExhaustOpennessFraction = 0.5;
constexpr double kToneThrottleFloor = 0.55;
constexpr double kMaximumCutoffFractionOfSampleRate = 0.45;
constexpr double kDcBlockerCutoffHertz = 8.0;
constexpr double kIgnitionGateSeconds = 0.012;
constexpr double kThrottleSmoothingSeconds = 0.05;
constexpr double kFullShaftSpeedRadiansPerSecond = 40.0;
constexpr double kMinimumLoudness = 0.3;
constexpr double kThrottleShareOfLoudness = 0.6;
constexpr double kToneGain = 0.3;
constexpr double kEngineMixGain = 0.85;
constexpr double kTireMixGain = 0.85;
constexpr double kBackfirePoolRatePerSecond = 2.2;
constexpr double kBackfireDecelPoolRatePerSecond = 1.4;
constexpr double kBackfirePoolDecaySeconds = 0.5;
constexpr double kBackfireTriggerPool = 0.3;
constexpr double kBackfireGain = 0.9;
constexpr double kBackfireAttackSeconds = 0.004;
constexpr double kBackfireDecaySeconds = 0.014;
constexpr double kBackfireCooldownSeconds = 0.18;
constexpr double kRecentLoadDecaySeconds = 0.8;

// Tire/brake tunings (design port of the studio tire voice, surface set of the circuit contract).
constexpr double kReferenceSpeedMetersPerSecond = 27.8;
constexpr double kRoadGainExponent = 2.2;
constexpr double kRoadMaximumGain = 0.55;
constexpr double kRoadCutoffBaseHertz = 500.0;
constexpr double kRoadCutoffPerSpeedHertz = 55.0;
constexpr double kSlipSquealBaseHertz = 950.0;
constexpr double kSlipSquealSeveritySpanHertz = 500.0;
constexpr double kSlipSquealWobbleHertz = 140.0;
constexpr double kSlipSquealGain = 0.32;
constexpr double kSlipNoiseGain = 0.3;
constexpr double kSlipNoiseCenterHertz = 1300.0;
constexpr double kBrakeNoiseGain = 0.4;
constexpr double kBrakeNoiseCenterHertz = 2800.0;
constexpr double kNitroNoiseCenterHertz = 2400.0;
constexpr double kNitroNoiseGain = 0.5;
constexpr double kNitroAttackSeconds = 0.03;
constexpr double kNitroReleaseSeconds = 0.15;
constexpr double kTireOutputGain = 0.85;

// Slip-severity derivation thresholds.
constexpr double kGripSeverityStart = 0.85;
constexpr double kGripSeveritySpan = 0.6;
constexpr double kSlipAngleSeveritySpanRadians = 0.25;
constexpr double kSideslipSeverityStartRadians = (8.0 * std::numbers::pi) / 180.0;
constexpr double kSideslipSeveritySpanRadians = 0.35;
constexpr double kHandbrakeSlipSeverity = 0.55;
constexpr double kWheelspinSlipSeverity = 0.8;
constexpr double kLockupSlipSeverity = 0.6;
constexpr double kLockupDelaySeconds = 0.3;

// Fallback cars (kinematic model reports no engine speed): documented estimate from rolling speed alone.
constexpr double kFallbackIdleRevolutionsPerMinute = 900.0;
constexpr double kFallbackRedlineRevolutionsPerMinute = 6500.0;
constexpr double kFallbackEstimateFullSpeedMetersPerSecond = 50.0;
constexpr double kFallbackEstimateRedlineShare = 0.92;

constexpr int kMaximumCylinderCount = 16;

double finiteOrZero(double value) {
  return std::isfinite(value) ? value : 0.0;
}

double clampFraction(double value) {
  return std::clamp(finiteOrZero(value), 0.0, 1.0);
}

double clampCutoffHertz(double cutoffHertz, double sampleRateHertz) {
  return std::clamp(cutoffHertz, 5.0, sampleRateHertz * kMaximumCutoffFractionOfSampleRate);
}

double smoothstep(double edge0, double edge1, double value) {
  const double fraction = clampFraction((value - edge0) / (edge1 - edge0));
  return fraction * fraction * (3.0 - 2.0 * fraction);
}

double loadEnergyOf(double throttleFraction) {
  return kIdleLoadFraction + (1.0 - kIdleLoadFraction) * throttleFraction;
}

int validCylinderCountOrDefault(int cylinderCount) {
  return cylinderCount >= 1 && cylinderCount <= kMaximumCylinderCount ? cylinderCount : kDefaultEngineCylinderCount;
}

struct SurfaceGains {
  double road = 1.0;
  double squeal = 1.0;
  double roadCutoffFactor = 1.0;
};

SurfaceGains surfaceGainsOf(AudioSurfaceKind surfaceKind) {
  switch (surfaceKind) {
  case AudioSurfaceKind::Sidewalk:
    return SurfaceGains{1.15, 1.1, 1.0};
  case AudioSurfaceKind::Grass:
    return SurfaceGains{0.4, 0.3, 0.35};
  case AudioSurfaceKind::Asphalt:
    return SurfaceGains{1.0, 1.0, 1.0};
  }
  return SurfaceGains{};
}

DriveAudioState sanitizedStateOf(const DriveAudioState& state) {
  DriveAudioState sanitized;
  sanitized.revolutionsPerMinute = std::max(0.0, finiteOrZero(state.revolutionsPerMinute));
  sanitized.idleRevolutionsPerMinute = std::max(0.0, finiteOrZero(state.idleRevolutionsPerMinute));
  sanitized.redlineRevolutionsPerMinute = std::max(0.0, finiteOrZero(state.redlineRevolutionsPerMinute));
  sanitized.cylinderCount = validCylinderCountOrDefault(state.cylinderCount);
  sanitized.throttleFraction = clampFraction(state.throttleFraction);
  sanitized.isIgnitionCut = state.isIgnitionCut;
  sanitized.speedMetersPerSecond = std::max(0.0, finiteOrZero(state.speedMetersPerSecond));
  sanitized.slipSeverityFraction = clampFraction(state.slipSeverityFraction);
  sanitized.brakePressureFraction = clampFraction(state.brakePressureFraction);
  sanitized.isNitroActive = state.isNitroActive;
  sanitized.surfaceKind = state.surfaceKind;
  sanitized.masterVolumeFraction = clampFraction(state.masterVolumeFraction);
  return sanitized;
}

double interpolateValue(double previousValue, double targetValue, double blend) {
  return previousValue + (targetValue - previousValue) * blend;
}

} // namespace

DriveAudioReading driveAudioReadingFromState(const sim::DriveState& state, const sim::DriveInput& input,
                                             const std::optional<sim::VehiclePhysicsSummary>& physicsSummary,
                                             const sim::TrackSurfaceKind surfaceKind, const int cylinderCount) {
  DriveAudioReading reading;
  reading.cylinderCount = validCylinderCountOrDefault(cylinderCount);
  reading.gearIndex = state.gearIndex;
  reading.isThrottlePressed = input.isThrottlePressed;
  reading.isBrakePressed = input.isBrakePressed;
  reading.isHandbrakeEngaged = input.isHandbrakeEngaged;
  reading.isGearShiftCutActive = state.shiftTimerSeconds > 0.0;
  reading.isReverseGearSelected = state.isReverseGearSelected;
  reading.isNitroActive = state.isNitroActive;
  reading.isAirborne = state.isAirborne;
  reading.brakePressureFraction = input.isBrakePressed ? 0.85 : 0.0;

  const double forwardSpeed = sim::forwardSpeedOf(state);
  const double headingCosine = std::cos(state.headingRadians);
  const double headingSine = std::sin(state.headingRadians);
  const double sideSpeed = state.velocityXMetersPerSecond * headingCosine - state.velocityZMetersPerSecond * headingSine;
  const double speedMetersPerSecond = std::hypot(state.velocityXMetersPerSecond, state.velocityZMetersPerSecond);
  reading.speedMetersPerSecond = speedMetersPerSecond;

  if (physicsSummary.has_value()) {
    reading.idleRevolutionsPerMinute = std::max(0.0, physicsSummary->idleRevolutionsPerMinute);
    reading.redlineRevolutionsPerMinute = std::max(0.0, physicsSummary->redlineRevolutionsPerMinute);
  }
  if (state.engineRevolutionsPerMinute > 0.0) {
    reading.revolutionsPerMinute = state.engineRevolutionsPerMinute;
  } else {
    // Kinematic fallback car: estimate the engine speed from rolling speed so it still has a voice.
    const double idleRevolutionsPerMinute =
        reading.idleRevolutionsPerMinute > 0.0 ? reading.idleRevolutionsPerMinute : kFallbackIdleRevolutionsPerMinute;
    const double redlineRevolutionsPerMinute =
        reading.redlineRevolutionsPerMinute > 0.0 ? reading.redlineRevolutionsPerMinute : kFallbackRedlineRevolutionsPerMinute;
    const double speedShare = clampFraction(speedMetersPerSecond / kFallbackEstimateFullSpeedMetersPerSecond);
    reading.revolutionsPerMinute =
        idleRevolutionsPerMinute + speedShare * (kFallbackEstimateRedlineShare * redlineRevolutionsPerMinute - idleRevolutionsPerMinute);
    reading.idleRevolutionsPerMinute = reading.idleRevolutionsPerMinute > 0.0 ? reading.idleRevolutionsPerMinute : idleRevolutionsPerMinute;
    reading.redlineRevolutionsPerMinute =
        reading.redlineRevolutionsPerMinute > 0.0 ? reading.redlineRevolutionsPerMinute : redlineRevolutionsPerMinute;
  }

  double slipSeverity = 0.0;
  if (!state.isAirborne) {
    const double gripSeverity = clampFraction((state.gripUtilization - kGripSeverityStart) / kGripSeveritySpan);
    const double largestSlipAngle = std::max(std::fabs(state.frontSlipAngleRadians), std::fabs(state.rearSlipAngleRadians));
    const double slipAngleSeverity = clampFraction((largestSlipAngle - sim::kTireSlipAngleAtPeakRadians) / kSlipAngleSeveritySpanRadians);
    double sideslipSeverity = 0.0;
    if (std::fabs(forwardSpeed) > 1.0) {
      const double sideslipRadians = std::atan2(sideSpeed, forwardSpeed);
      sideslipSeverity = clampFraction((std::fabs(sideslipRadians) - kSideslipSeverityStartRadians) / kSideslipSeveritySpanRadians);
    }
    const double handbrakeSeverity = input.isHandbrakeEngaged && speedMetersPerSecond > 2.0 ? kHandbrakeSlipSeverity : 0.0;
    const double wheelspinSeverity = state.telemetry.isWheelspinning ? kWheelspinSlipSeverity : 0.0;
    const double lockupSeverity =
        !state.telemetry.isAntilockActive && state.brakeHeldSeconds > kLockupDelaySeconds ? kLockupSlipSeverity : 0.0;
    slipSeverity = std::max({gripSeverity, slipAngleSeverity, sideslipSeverity, handbrakeSeverity, wheelspinSeverity, lockupSeverity});
  }
  reading.slipSeverityFraction = slipSeverity;

  switch (surfaceKind) {
  case sim::TrackSurfaceKind::Sidewalk:
    reading.surfaceKind = AudioSurfaceKind::Sidewalk;
    break;
  case sim::TrackSurfaceKind::Grass:
    reading.surfaceKind = AudioSurfaceKind::Grass;
    break;
  case sim::TrackSurfaceKind::Asphalt:
    reading.surfaceKind = AudioSurfaceKind::Asphalt;
    break;
  }
  return reading;
}

DriveAudioState DriveAudioController::update(const DriveAudioReading& reading, const double deltaSeconds) {
  const double timeStepSeconds = std::max(0.0, finiteOrZero(deltaSeconds));
  throttleFraction_ = followThrottle(reading.isThrottlePressed, timeStepSeconds);

  if (hasPreviousGearIndex_ && reading.gearIndex != previousGearIndex_) {
    gearChangeCutRemainingSeconds_ = kGearChangeCutSeconds;
    if (reading.gearIndex < previousGearIndex_) {
      downshiftBlipRemainingSeconds_ = kDownshiftBlipSeconds;
    }
  } else {
    gearChangeCutRemainingSeconds_ = std::max(0.0, gearChangeCutRemainingSeconds_ - timeStepSeconds);
  }
  previousGearIndex_ = reading.gearIndex;
  hasPreviousGearIndex_ = true;

  double blipThrottle = 0.0;
  if (downshiftBlipRemainingSeconds_ > 0.0) {
    blipThrottle = kDownshiftBlipThrottle * (downshiftBlipRemainingSeconds_ / kDownshiftBlipSeconds);
    downshiftBlipRemainingSeconds_ = std::max(0.0, downshiftBlipRemainingSeconds_ - timeStepSeconds);
  }

  DriveAudioState state;
  state.revolutionsPerMinute = reading.revolutionsPerMinute;
  state.idleRevolutionsPerMinute = reading.idleRevolutionsPerMinute;
  state.redlineRevolutionsPerMinute = reading.redlineRevolutionsPerMinute;
  state.cylinderCount = reading.cylinderCount;
  state.throttleFraction = clampFraction(throttleFraction_ + blipThrottle);
  state.isIgnitionCut = reading.isGearShiftCutActive || gearChangeCutRemainingSeconds_ > 0.0 || isLimiterCutting(reading, timeStepSeconds);
  state.speedMetersPerSecond = reading.speedMetersPerSecond;
  state.slipSeverityFraction = reading.slipSeverityFraction;
  state.brakePressureFraction = reading.brakePressureFraction;
  state.isNitroActive = reading.isNitroActive && !reading.isAirborne;
  state.surfaceKind = reading.surfaceKind;
  state.masterVolumeFraction = isMuted_ ? 0.0 : clampFraction(masterVolumeFraction_);
  return state;
}

double DriveAudioController::followThrottle(const bool isPressed, const double deltaSeconds) {
  const double target = isPressed ? 1.0 : 0.0;
  const double maximumStep = (isPressed ? kThrottleRisePerSecond : kThrottleFallPerSecond) * deltaSeconds;
  return throttleFraction_ + std::clamp(target - throttleFraction_, -maximumStep, maximumStep);
}

bool DriveAudioController::isLimiterCutting(const DriveAudioReading& reading, const double deltaSeconds) {
  const bool isAtLimit = reading.isThrottlePressed && reading.redlineRevolutionsPerMinute > 0.0 &&
                         reading.revolutionsPerMinute >= kLimiterTriggerFractionOfRedline * reading.redlineRevolutionsPerMinute;
  if (!isAtLimit) {
    limiterClockSeconds_ = 0.0;
    return false;
  }
  limiterClockSeconds_ += deltaSeconds;
  return std::fmod(limiterClockSeconds_, kLimiterPeriodSeconds) < kLimiterCutSeconds;
}

void DriveAudioSynthesizer::OnePoleLowPassFilter::setCutoff(const double cutoffHertz, const double sampleRateHertz) {
  const double timeStepSeconds = 1.0 / sampleRateHertz;
  const double resistorCapacitorSeconds = 1.0 / (2.0 * kPi * clampCutoffHertz(cutoffHertz, sampleRateHertz));
  alpha = timeStepSeconds / (resistorCapacitorSeconds + timeStepSeconds);
}

double DriveAudioSynthesizer::OnePoleLowPassFilter::process(const double inputSample) {
  state = alpha * inputSample + (1.0 - alpha) * state;
  return state;
}

void DriveAudioSynthesizer::BandPassFilter::configure(const double centerHertz, const double qualityFactor, const double sampleRateHertz) {
  const double angularFrequency = (2.0 * kPi * clampCutoffHertz(centerHertz, sampleRateHertz)) / sampleRateHertz;
  const double bandwidthTerm = std::sin(angularFrequency) / (2.0 * qualityFactor);
  const double normalization = 1.0 + bandwidthTerm;
  feedForwardCoefficient = bandwidthTerm / normalization;
  feedbackCoefficient1 = (-2.0 * std::cos(angularFrequency)) / normalization;
  feedbackCoefficient2 = (1.0 - bandwidthTerm) / normalization;
}

double DriveAudioSynthesizer::BandPassFilter::process(const double inputSample) {
  const double outputSample = feedForwardCoefficient * (inputSample - previousInput2) - feedbackCoefficient1 * previousOutput1 -
                              feedbackCoefficient2 * previousOutput2;
  previousInput2 = previousInput1;
  previousInput1 = inputSample;
  previousOutput2 = previousOutput1;
  previousOutput1 = outputSample;
  return outputSample;
}

DriveAudioSynthesizer::DriveAudioSynthesizer(const double sampleRateHertz, const int cylinderCount, const unsigned long long noiseSeed)
    : sampleRateHertz_(sampleRateHertz > 0.0 && std::isfinite(sampleRateHertz) ? sampleRateHertz : 44100.0),
      cylinderCount_(validCylinderCountOrDefault(cylinderCount)), noiseState_(noiseSeed) {
  cylinderBiases_.reserve(static_cast<std::size_t>(kMaximumCylinderCount));
  unsigned long long biasState = noiseSeed;
  for (int cylinderIndex = 0; cylinderIndex < kMaximumCylinderCount; ++cylinderIndex) {
    biasState += 0x9E3779B97F4A7C15ULL;
    unsigned long long mixed = biasState;
    mixed = (mixed ^ (mixed >> 30U)) * 0xBF58476D1CE4E5B9ULL;
    mixed = (mixed ^ (mixed >> 27U)) * 0x94D049BB133111EBULL;
    const double unitSample = static_cast<double>((mixed ^ (mixed >> 31U)) >> 11U) * (1.0 / 9007199254740992.0);
    cylinderBiases_.push_back(1.0 + kCylinderBiasSpread * (2.0 * unitSample - 1.0));
  }
  dcBlockerFilter_.setCutoff(kDcBlockerCutoffHertz, sampleRateHertz_);
  squealWobbleFilter_.setCutoff(0.8, sampleRateHertz_);
  slipBandPassFilter_.configure(kSlipNoiseCenterHertz, 1.1, sampleRateHertz_);
  brakeBandPassFilter_.configure(kBrakeNoiseCenterHertz, 0.7, sampleRateHertz_);
  nitroBandPassFilter_.configure(kNitroNoiseCenterHertz, 0.7, sampleRateHertz_);
}

void DriveAudioSynthesizer::updateCylinderCount(const int requestedCylinderCount) {
  const int validCylinderCount = validCylinderCountOrDefault(requestedCylinderCount);
  if (validCylinderCount == cylinderCount_) {
    return;
  }
  cylinderCount_ = validCylinderCount;
  const double firingIntervalDegrees = kFourStrokeCycleDegrees / static_cast<double>(cylinderCount_);
  degreesSinceFiring_ = std::fmod(degreesSinceFiring_, firingIntervalDegrees);
  nextCylinderIndex_ %= cylinderCount_;
}

double DriveAudioSynthesizer::nextNoiseSample() {
  // SplitMix64: deterministic, allocation-free, and good enough for shaped noise voices.
  noiseState_ += 0x9E3779B97F4A7C15ULL;
  unsigned long long mixed = noiseState_;
  mixed = (mixed ^ (mixed >> 30U)) * 0xBF58476D1CE4E5B9ULL;
  mixed = (mixed ^ (mixed >> 27U)) * 0x94D049BB133111EBULL;
  const double unitSample = static_cast<double>((mixed ^ (mixed >> 31U)) >> 11U) * (1.0 / 9007199254740992.0);
  return unitSample * 2.0 - 1.0;
}

void DriveAudioSynthesizer::renderSamples(float* const outputSamples, const std::size_t sampleCount, const DriveAudioState& targetState) {
  if (outputSamples == nullptr || sampleCount == 0) {
    return;
  }
  const DriveAudioState sanitizedTarget = sanitizedStateOf(targetState);
  updateCylinderCount(sanitizedTarget.cylinderCount);
  if (!hasPreviousState_) {
    previousState_ = sanitizedTarget;
    previousState_.masterVolumeFraction = 0.0;
  }
  for (std::size_t sampleIndex = 0; sampleIndex < sampleCount; ++sampleIndex) {
    const double blend = static_cast<double>(sampleIndex + 1) / static_cast<double>(sampleCount);
    DriveAudioState interpolated = sanitizedTarget;
    interpolated.revolutionsPerMinute = interpolateValue(previousState_.revolutionsPerMinute, sanitizedTarget.revolutionsPerMinute, blend);
    interpolated.idleRevolutionsPerMinute =
        interpolateValue(previousState_.idleRevolutionsPerMinute, sanitizedTarget.idleRevolutionsPerMinute, blend);
    interpolated.redlineRevolutionsPerMinute =
        interpolateValue(previousState_.redlineRevolutionsPerMinute, sanitizedTarget.redlineRevolutionsPerMinute, blend);
    interpolated.throttleFraction = interpolateValue(previousState_.throttleFraction, sanitizedTarget.throttleFraction, blend);
    interpolated.speedMetersPerSecond = interpolateValue(previousState_.speedMetersPerSecond, sanitizedTarget.speedMetersPerSecond, blend);
    interpolated.slipSeverityFraction = interpolateValue(previousState_.slipSeverityFraction, sanitizedTarget.slipSeverityFraction, blend);
    interpolated.brakePressureFraction =
        interpolateValue(previousState_.brakePressureFraction, sanitizedTarget.brakePressureFraction, blend);
    interpolated.masterVolumeFraction = interpolateValue(previousState_.masterVolumeFraction, sanitizedTarget.masterVolumeFraction, blend);
    outputSamples[sampleIndex] = static_cast<float>(renderSample(interpolated));
  }
  previousState_ = sanitizedTarget;
  hasPreviousState_ = true;
}

double DriveAudioSynthesizer::renderSample(const DriveAudioState& state) {
  const double timeStepSeconds = 1.0 / sampleRateHertz_;
  const double gateSmoothing = 1.0 - std::exp(-timeStepSeconds / kIgnitionGateSeconds);
  ignitionGate_ += ((state.isIgnitionCut ? 0.0 : 1.0) - ignitionGate_) * gateSmoothing;
  const double throttleSmoothing = 1.0 - std::exp(-timeStepSeconds / kThrottleSmoothingSeconds);
  smoothedThrottleFraction_ += (state.throttleFraction - smoothedThrottleFraction_) * throttleSmoothing;

  const double revolutionsFraction = state.redlineRevolutionsPerMinute > state.idleRevolutionsPerMinute
                                         ? clampFraction((state.revolutionsPerMinute - state.idleRevolutionsPerMinute) /
                                                         (state.redlineRevolutionsPerMinute - state.idleRevolutionsPerMinute))
                                         : 0.0;
  const double effort = kThrottleShareOfLoudness * state.throttleFraction + (1.0 - kThrottleShareOfLoudness) * revolutionsFraction;
  const double shaftSpeedRadiansPerSecond =
      std::min(state.revolutionsPerMinute * 2.0 * kPi / kSecondsPerMinute, kFullShaftSpeedRadiansPerSecond);
  const double stallFade = std::pow(shaftSpeedRadiansPerSecond / kFullShaftSpeedRadiansPerSecond, 3.0);
  const double loudness = (kMinimumLoudness + (1.0 - kMinimumLoudness) * effort) * stallFade;

  const double brightness = kToneThrottleFloor + (1.0 - kToneThrottleFloor) * smoothedThrottleFraction_;
  const double wantedCutoff = (kToneBaseCutoffHertz + kToneOpennessSpanHertz * kFixedExhaustOpennessFraction) * brightness;
  exhaustLowPassFilter_.setCutoff(std::min(wantedCutoff, sampleRateHertz_ * kMaximumCutoffFractionOfSampleRate), sampleRateHertz_);
  const double exhaustInput = exhaustPressureOf(state) + backfireSignalOf(state);
  const double collected = exhaustLowPassFilter_.process(exhaustInput);
  const double dcBlocked = collected - dcBlockerFilter_.process(collected);
  const double engineSignal = std::tanh(dcBlocked * loudness * 1.6) * ignitionGate_;

  const double mixed = kEngineMixGain * engineSignal + kTireMixGain * tireAndBrakeSignalOf(state);
  double sample = std::tanh(mixed) * state.masterVolumeFraction;
  if (!std::isfinite(sample)) {
    sample = 0.0;
  }
  return std::clamp(sample, -1.0, 1.0);
}

double DriveAudioSynthesizer::exhaustPressureOf(const DriveAudioState& state) {
  const double firingFrequencyHertz = (state.revolutionsPerMinute / kSecondsPerMinute) * static_cast<double>(cylinderCount_) / 2.0;
  const double firingIntervalDegrees = kFourStrokeCycleDegrees / static_cast<double>(cylinderCount_);
  const double degreesAdvanced = (state.revolutionsPerMinute * kDegreesPerRevolution) / (kSecondsPerMinute * sampleRateHertz_);
  degreesSinceFiring_ += degreesAdvanced;
  while (degreesSinceFiring_ >= firingIntervalDegrees) {
    degreesSinceFiring_ -= firingIntervalDegrees;
    const double variation = 1.0 + kFiringVariationSpread * nextNoiseSample();
    const double cylinderBias = cylinderBiases_[static_cast<std::size_t>(nextCylinderIndex_)];
    currentFiringEnergy_ = loadEnergyOf(state.throttleFraction) * cylinderBias * variation;
    nextCylinderIndex_ = (nextCylinderIndex_ + 1) % cylinderCount_;
  }
  const double intervalShare = clampFraction(degreesSinceFiring_ / firingIntervalDegrees);
  const double hump = std::sin(kPi * intervalShare);
  const double pulsePressure = currentFiringEnergy_ * hump * hump;
  tonePhaseTurns_ += firingFrequencyHertz / sampleRateHertz_;
  const double tonePressure = kToneGain * loadEnergyOf(state.throttleFraction) * std::sin(2.0 * kPi * tonePhaseTurns_);
  return pulsePressure + tonePressure;
}

double DriveAudioSynthesizer::backfireSignalOf(const DriveAudioState& state) {
  const double timeStepSeconds = 1.0 / sampleRateHertz_;
  const double redlineShare =
      state.redlineRevolutionsPerMinute > 0.0 ? std::min(1.0, state.revolutionsPerMinute / state.redlineRevolutionsPerMinute) : 0.0;
  const double loadNow = loadEnergyOf(state.throttleFraction) * redlineShare;
  recentLoad_ = std::max(recentLoad_ * std::exp(-timeStepSeconds / kRecentLoadDecaySeconds), loadNow);
  if (state.isIgnitionCut) {
    exhaustFuelPool_ = std::min(1.0, exhaustFuelPool_ + timeStepSeconds * kBackfirePoolRatePerSecond * loadNow);
  } else if (state.throttleFraction < 0.08 && state.redlineRevolutionsPerMinute > 0.0 &&
             state.revolutionsPerMinute > 0.4 * state.redlineRevolutionsPerMinute) {
    exhaustFuelPool_ = std::min(1.0, exhaustFuelPool_ + timeStepSeconds * kBackfireDecelPoolRatePerSecond * recentLoad_);
  } else {
    exhaustFuelPool_ *= std::exp(-timeStepSeconds / kBackfirePoolDecaySeconds);
  }
  popCooldownSeconds_ -= timeStepSeconds;
  const bool cutJustEnded = wasIgnitionCut_ && !state.isIgnitionCut;
  const bool liftedOff = previousThrottleFraction_ > 0.5 && state.throttleFraction < 0.08;
  if (popCooldownSeconds_ <= 0.0 && exhaustFuelPool_ > kBackfireTriggerPool && (cutJustEnded || liftedOff)) {
    popLevel_ = std::min(1.0, exhaustFuelPool_ * 1.3);
    popAgeSeconds_ = 0.0;
    exhaustFuelPool_ = 0.0;
    popCooldownSeconds_ = kBackfireCooldownSeconds;
  }
  wasIgnitionCut_ = state.isIgnitionCut;
  previousThrottleFraction_ = state.throttleFraction;
  popAgeSeconds_ += timeStepSeconds;
  if (popAgeSeconds_ > 0.08) {
    popLevel_ = 0.0;
    return 0.0;
  }
  const double envelope =
      popLevel_ * (1.0 - std::exp(-popAgeSeconds_ / kBackfireAttackSeconds)) * std::exp(-popAgeSeconds_ / kBackfireDecaySeconds);
  return envelope * kBackfireGain * nextNoiseSample();
}

double DriveAudioSynthesizer::tireAndBrakeSignalOf(const DriveAudioState& state) {
  const double timeStepSeconds = 1.0 / sampleRateHertz_;
  const double speed = state.speedMetersPerSecond;
  const double slipSeverity = clampFraction(state.slipSeverityFraction);
  const SurfaceGains gains = surfaceGainsOf(state.surfaceKind);
  double signal = 0.0;

  const double roadCutoff = std::min((kRoadCutoffBaseHertz + kRoadCutoffPerSpeedHertz * speed) * gains.roadCutoffFactor,
                                     sampleRateHertz_ * kMaximumCutoffFractionOfSampleRate);
  roadLowPassFilter_.setCutoff(roadCutoff, sampleRateHertz_);
  const double roadGain =
      std::min(gains.road * kRoadMaximumGain * std::pow(std::max(0.0, speed / kReferenceSpeedMetersPerSecond), kRoadGainExponent), 0.8);
  signal += roadGain * roadLowPassFilter_.process(nextNoiseSample());

  const double slipSpeedGate = smoothstep(2.0, 6.0, speed);
  const double wobbleHertz = squealWobbleFilter_.process(nextNoiseSample()) * kSlipSquealWobbleHertz;
  const double squealHertz = kSlipSquealBaseHertz + kSlipSquealSeveritySpanHertz * slipSeverity + wobbleHertz;
  squealPhaseRadians_ += (2.0 * kPi * squealHertz) / sampleRateHertz_;
  const double squealTone = std::sin(squealPhaseRadians_) + 0.35 * std::sin(2.0 * squealPhaseRadians_ + 0.7);
  const double slipNoise = slipBandPassFilter_.process(nextNoiseSample());
  if (slipSeverity > 0.0 && slipSpeedGate > 0.0) {
    signal += gains.squeal * kSlipSquealGain * slipSeverity * slipSeverity * slipSpeedGate * squealTone;
    signal += gains.squeal * kSlipNoiseGain * slipSeverity * slipSpeedGate * slipNoise;
  }

  const double brakeGate = smoothstep(0.5, 3.0, speed);
  signal += kBrakeNoiseGain * clampFraction(state.brakePressureFraction) * brakeGate * brakeBandPassFilter_.process(nextNoiseSample());

  const double nitroTarget = state.isNitroActive ? 1.0 : 0.0;
  const double nitroTimeConstant = nitroTarget > nitroLevel_ ? kNitroAttackSeconds : kNitroReleaseSeconds;
  nitroLevel_ += (nitroTarget - nitroLevel_) * (1.0 - std::exp(-timeStepSeconds / nitroTimeConstant));
  signal += kNitroNoiseGain * nitroLevel_ * nitroBandPassFilter_.process(nextNoiseSample());

  return std::tanh(signal * kTireOutputGain);
}

} // namespace vehiclecraft::audio
