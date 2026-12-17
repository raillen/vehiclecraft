#include "vehiclecraft/sim/body-attitude.hpp"

#include <cmath>
#include <numbers>

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::sim {
namespace {

constexpr double kMillimetersPerMeter = 1000.0;
constexpr double kFullCircleRadians = 2.0 * std::numbers::pi;

bool isPositiveFinite(const double value) {
  return std::isfinite(value) && value > 0.0;
}

// How far the body drops at its lowest wheel, as a share of that axle's visible travel.
double deepestCornerShareOf(const double rollRadians, const double pitchRadians, const BodyAttitudeSpec& spec) {
  const double noseDropMeters = spec.centerOfMassToFrontAxleMeters * pitchRadians;
  const double tailDropMeters = -spec.centerOfMassToRearAxleMeters * pitchRadians;
  const double frontShare = (spec.frontHalfTrackMeters * absoluteValueOf(rollRadians) + noseDropMeters) / spec.frontVisualJounceMeters;
  const double rearShare = (spec.rearHalfTrackMeters * absoluteValueOf(rollRadians) + tailDropMeters) / spec.rearVisualJounceMeters;
  return maximumOf(frontShare, rearShare);
}

// One spring and damper step (semi-implicit Euler): the rate first, then the angle with the new rate.
std::array<double, 2> springStepOf(const double angleRadians, const double rateRadiansPerSecond, const double targetRadians,
                                   const BodyAttitudeSpec& spec, const double dtSeconds) {
  const double omega = spec.angularFrequencyRadiansPerSecond;
  const double nextRate =
      rateRadiansPerSecond +
      (squaredOf(omega) * (targetRadians - angleRadians) - 2.0 * spec.dampingRatio * omega * rateRadiansPerSecond) * dtSeconds;
  return std::array<double, 2>{angleRadians + nextRate * dtSeconds, nextRate};
}

} // namespace

std::optional<BodyAttitudeSpec> bodyAttitudeSpecOf(const VehiclePhysicsSummary& physicsSummary, const DriveDynamics& dynamics) {
  const SuspensionAxleSummary& front = physicsSummary.suspensionFront;
  const SuspensionAxleSummary& rear = physicsSummary.suspensionRear;
  const double frontHalfTrackMeters = physicsSummary.frontTrackMeters / 2.0;
  const double rearHalfTrackMeters = physicsSummary.rearTrackMeters / 2.0;
  const double springRollStiffness = front.springRateNewtonsPerMeter * 2.0 * squaredOf(frontHalfTrackMeters) +
                                     rear.springRateNewtonsPerMeter * 2.0 * squaredOf(rearHalfTrackMeters);
  const double rollStiffness = springRollStiffness / (1.0 - kAntiRollBarStiffnessShare);
  const double toFrontAxleMeters = dynamics.centerOfMassToFrontAxleMeters;
  const double toRearAxleMeters = dynamics.centerOfMassToRearAxleMeters;
  const double pitchStiffness =
      2.0 * (front.springRateNewtonsPerMeter * squaredOf(toFrontAxleMeters) + rear.springRateNewtonsPerMeter * squaredOf(toRearAxleMeters));
  const double rollArmMeters = maximumOf(0.0, dynamics.centerOfMassHeightMeters - kRollCenterHeightMeters);
  BodyAttitudeSpec spec;
  spec.rollRadiansPerLateralAcceleration = (dynamics.massKilograms * rollArmMeters) / rollStiffness;
  spec.pitchRadiansPerLongitudinalAcceleration = -(dynamics.massKilograms * dynamics.centerOfMassHeightMeters) / pitchStiffness;
  spec.angularFrequencyRadiansPerSecond = kFullCircleRadians * (front.rideFrequencyHertz + rear.rideFrequencyHertz) / 2.0;
  spec.dampingRatio = (front.dampingRatio + rear.dampingRatio) / 2.0;
  spec.frontHalfTrackMeters = frontHalfTrackMeters;
  spec.rearHalfTrackMeters = rearHalfTrackMeters;
  spec.centerOfMassToFrontAxleMeters = toFrontAxleMeters;
  spec.centerOfMassToRearAxleMeters = toRearAxleMeters;
  spec.frontVisualJounceMeters = front.visualJounceMillimeters / kMillimetersPerMeter;
  spec.rearVisualJounceMeters = rear.visualJounceMillimeters / kMillimetersPerMeter;
  const bool areValuesUsable = isPositiveFinite(rollStiffness) && isPositiveFinite(pitchStiffness) &&
                               isPositiveFinite(spec.angularFrequencyRadiansPerSecond) && isPositiveFinite(spec.dampingRatio) &&
                               isPositiveFinite(toFrontAxleMeters) && isPositiveFinite(toRearAxleMeters) &&
                               isPositiveFinite(spec.frontVisualJounceMeters) && isPositiveFinite(spec.rearVisualJounceMeters) &&
                               std::isfinite(spec.rollRadiansPerLateralAcceleration);
  if (!areValuesUsable) {
    return std::nullopt;
  }
  return spec;
}

std::array<double, 4> wheelTravelSharesOf(const BodyAttitude& attitude, const BodyAttitudeSpec& spec) {
  const double noseDropMeters = spec.centerOfMassToFrontAxleMeters * attitude.pitchRadians;
  const double tailDropMeters = -spec.centerOfMassToRearAxleMeters * attitude.pitchRadians;
  const double frontRollMeters = spec.frontHalfTrackMeters * attitude.rollRadians;
  const double rearRollMeters = spec.rearHalfTrackMeters * attitude.rollRadians;
  const auto shareOf = [](const double dropMeters, const double travelMeters) { return clampValue(dropMeters / travelMeters, 0.0, 1.0); };
  return std::array<double, 4>{shareOf(noseDropMeters - frontRollMeters, spec.frontVisualJounceMeters),
                               shareOf(noseDropMeters + frontRollMeters, spec.frontVisualJounceMeters),
                               shareOf(tailDropMeters - rearRollMeters, spec.rearVisualJounceMeters),
                               shareOf(tailDropMeters + rearRollMeters, spec.rearVisualJounceMeters)};
}

// O tipo pequeno é copiado por design na API do sim (chamado em passo fixo de 120 Hz).
// cppcheck-suppress passedByValue
BodyAttitude stepBodyAttitude(const BodyAttitude attitude, const BodyAttitudeSpec& spec,
                              const double lateralAccelerationMetersPerSecondSquared,
                              const double longitudinalAccelerationMetersPerSecondSquared, const double dtSeconds) {
  const double rollTargetRadians = spec.rollRadiansPerLateralAcceleration * lateralAccelerationMetersPerSecondSquared;
  const double pitchTargetRadians = spec.pitchRadiansPerLongitudinalAcceleration * longitudinalAccelerationMetersPerSecondSquared;
  const std::array<double, 2> rollStep =
      springStepOf(attitude.rollRadians, attitude.rollRateRadiansPerSecond, rollTargetRadians, spec, dtSeconds);
  const std::array<double, 2> pitchStep =
      springStepOf(attitude.pitchRadians, attitude.pitchRateRadiansPerSecond, pitchTargetRadians, spec, dtSeconds);
  BodyAttitude nextAttitude{rollStep[0], rollStep[1], pitchStep[0], pitchStep[1]};
  const double share = deepestCornerShareOf(rollStep[0], pitchStep[0], spec);
  if (share <= 1.0) {
    return nextAttitude;
  }
  const double scale = 1.0 / share;
  nextAttitude.rollRadians *= scale;
  nextAttitude.rollRateRadiansPerSecond *= scale;
  nextAttitude.pitchRadians *= scale;
  nextAttitude.pitchRateRadiansPerSecond *= scale;
  return nextAttitude;
}

} // namespace vehiclecraft::sim
