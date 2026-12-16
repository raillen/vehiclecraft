// Determinism: two runs of the same inputs must give bit-identical state, in both driving styles.
#include <array>
#include <cmath>
#include <vector>

#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/sim/drive-physics.hpp"

namespace {

using namespace vehiclecraft;

sim::DriveBody makeBody() {
  sim::VehiclePhysicsSummary summary;
  summary.version = 1;
  summary.massKilograms = 1200.0;
  summary.centerOfMassMeters = std::array<double, 3>{0.0, 0.5, 0.0};
  summary.frontWeightFraction = 0.55;
  summary.wheelbaseMeters = 2.7;
  summary.frontTrackMeters = 1.55;
  summary.rearTrackMeters = 1.55;
  summary.yawInertiaKilogramSquareMeters = 1800.0;
  summary.drivenAxles = sim::DrivenAxlesKind::All;
  summary.tireFrictionCoefficient = 0.9;
  summary.tireRollingResistanceCoefficient = 0.0085;
  summary.frontTireRadiusMeters = 0.33;
  summary.rearTireRadiusMeters = 0.33;
  summary.torqueCurve = std::vector<sim::TorqueCurvePoint>{{1000.0, 150.0}, {3000.0, 230.0}, {5000.0, 210.0}, {6500.0, 150.0}};
  summary.idleRevolutionsPerMinute = 900.0;
  summary.redlineRevolutionsPerMinute = 6500.0;
  summary.gearRatios = std::vector<double>{3.6, 2.1, 1.4, 1.0, 0.8};
  summary.finalDriveRatio = 4.1;
  summary.drivetrainEfficiency = 0.85;
  sim::DriveBody body;
  body.wheelbaseMeters = 2.7;
  body.halfLengthMeters = 2.3;
  body.halfWidthMeters = 0.9;
  body.maximumSteerRadians = 0.8;
  body.dynamics = sim::driveDynamicsFromPhysicsSummary(summary);
  return body;
}

bool statesAreBitIdentical(const sim::DriveState& firstState, const sim::DriveState& secondState) {
  const std::array<double, 16> firstValues{firstState.xMeters,
                                           firstState.zMeters,
                                           firstState.headingRadians,
                                           firstState.velocityXMetersPerSecond,
                                           firstState.velocityZMetersPerSecond,
                                           firstState.steerRadians,
                                           firstState.yawRateRadiansPerSecond,
                                           static_cast<double>(firstState.gearIndex),
                                           firstState.previousLongitudinalAccelerationMetersPerSecondSquared,
                                           firstState.previousLateralAccelerationMetersPerSecondSquared,
                                           firstState.engineRevolutionsPerMinute,
                                           firstState.gripUtilization,
                                           firstState.nitroFraction,
                                           firstState.frontSlipAngleRadians,
                                           firstState.rearSlipAngleRadians,
                                           firstState.steerAngleLeftRadians};
  const std::array<double, 16> secondValues{secondState.xMeters,
                                            secondState.zMeters,
                                            secondState.headingRadians,
                                            secondState.velocityXMetersPerSecond,
                                            secondState.velocityZMetersPerSecond,
                                            secondState.steerRadians,
                                            secondState.yawRateRadiansPerSecond,
                                            static_cast<double>(secondState.gearIndex),
                                            secondState.previousLongitudinalAccelerationMetersPerSecondSquared,
                                            secondState.previousLateralAccelerationMetersPerSecondSquared,
                                            secondState.engineRevolutionsPerMinute,
                                            secondState.gripUtilization,
                                            secondState.nitroFraction,
                                            secondState.frontSlipAngleRadians,
                                            secondState.rearSlipAngleRadians,
                                            secondState.steerAngleLeftRadians};
  for (std::size_t index = 0; index < firstValues.size(); ++index) {
    if (!(firstValues[index] == secondValues[index])) {
      return false;
    }
  }
  return firstState.isSlipping == secondState.isSlipping && firstState.isDriftHeld == secondState.isDriftHeld &&
         firstState.arcadeDrift.has_value() == secondState.arcadeDrift.has_value();
}

} // namespace

TEST_CASE("two runs of the same inputs are bit-identical", "[determinism]") {
  const sim::DriveBody body = makeBody();
  const std::vector<sim::TrackRing> noWalls;
  const auto runTimeline = [&body, &noWalls](const sim::DrivingStyleKind style) {
    sim::DriveState state;
    state.velocityZMetersPerSecond = 15.0;
    sim::DriveInput input;
    input.isThrottlePressed = true;
    for (int step = 0; step < 2400; ++step) {
      if (step == 900) {
        input.isLeftPressed = true;
        input.isHandbrakeEngaged = true;
      }
      if (step == 1100) {
        input.isHandbrakeEngaged = false;
        input.isNitroPressed = true;
      }
      if (step == 1600) {
        input.isLeftPressed = false;
        input.isThrottlePressed = false;
        input.isBrakePressed = true;
      }
      sim::StepDriveRequest request;
      request.state = &state;
      request.input = input;
      request.body = &body;
      request.walls = &noWalls;
      request.drivingStyle = style;
      state = sim::stepDrive(request);
    }
    return state;
  };
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    const sim::DriveState firstRun = runTimeline(style);
    const sim::DriveState secondRun = runTimeline(style);
    REQUIRE(statesAreBitIdentical(firstRun, secondRun));
    REQUIRE(std::isfinite(firstRun.xMeters));
    REQUIRE(std::isfinite(firstRun.zMeters));
  }
}
