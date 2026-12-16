// Handling acceptance tests of docs/game/handling-spec.md (semi-sim §1, arcade §2), on a synthetic car: every scenario is a
// recorded input sequence at fixed step, so a failure names the exact number of the spec that moved.
#include <algorithm>
#include <array>
#include <cmath>
#include <filesystem>
#include <memory>
#include <numbers>
#include <vector>

#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/sim/drive-dynamics-step.hpp"
#include "vehiclecraft/sim/drive-physics.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace {

using namespace vehiclecraft;

sim::VehiclePhysicsSummary makePhysicsSummary(const sim::DrivenAxlesKind drivenAxles) {
  sim::VehiclePhysicsSummary summary;
  summary.version = 1;
  summary.massKilograms = 1200.0;
  summary.centerOfMassMeters = std::array<double, 3>{0.0, 0.5, 0.0};
  summary.frontWeightFraction = 0.55;
  summary.wheelbaseMeters = 2.7;
  summary.frontTrackMeters = 1.55;
  summary.rearTrackMeters = 1.55;
  summary.yawInertiaKilogramSquareMeters = 1800.0;
  summary.drivenAxles = drivenAxles;
  summary.tireFrictionCoefficient = 0.9;
  summary.tireRollingResistanceCoefficient = 0.0085;
  summary.frontTireRadiusMeters = 0.33;
  summary.rearTireRadiusMeters = 0.33;
  summary.powertrainKind = sim::PowertrainKind::Combustion;
  summary.torqueCurve = std::vector<sim::TorqueCurvePoint>{{1000.0, 150.0}, {3000.0, 230.0}, {5000.0, 210.0}, {6500.0, 150.0}};
  summary.idleRevolutionsPerMinute = 900.0;
  summary.redlineRevolutionsPerMinute = 6500.0;
  summary.peakPowerKilowatts = 150.0;
  summary.peakTorqueNewtonMeters = 230.0;
  summary.gearRatios = std::vector<double>{3.6, 2.1, 1.4, 1.0, 0.8};
  summary.finalDriveRatio = 4.1;
  summary.drivetrainEfficiency = 0.85;
  summary.dragAreaSquareMeters = 0.6;
  return summary;
}

sim::DriveBody makeBody(const sim::DrivenAxlesKind drivenAxles) {
  sim::DriveBody body;
  body.wheelbaseMeters = 2.7;
  body.halfLengthMeters = 2.3;
  body.halfWidthMeters = 0.9;
  body.maximumSteerRadians = 0.8;
  body.dynamics = sim::driveDynamicsFromPhysicsSummary(makePhysicsSummary(drivenAxles));
  return body;
}

const std::vector<sim::TrackRing> kNoWalls;

sim::DriveState stepCar(sim::DriveState state, const sim::DriveBody& body, const sim::DriveInput& input, const sim::DrivingStyleKind style,
                        const sim::DrivingAssists& assists) {
  sim::StepDriveRequest request;
  request.state = &state;
  request.input = input;
  request.body = &body;
  request.walls = &kNoWalls;
  request.drivingStyle = style;
  request.assists = assists;
  return sim::stepDrive(request);
}

sim::DriveState stateAtSpeed(const double aheadSpeedMetersPerSecond) {
  sim::DriveState state;
  state.velocityZMetersPerSecond = aheadSpeedMetersPerSecond;
  return state;
}

double degreesOf(const double radians) {
  return radians * (180.0 / std::numbers::pi);
}

std::shared_ptr<world::CircuitDefinition> makeBumpCircuit() {
  auto circuit = std::make_shared<world::CircuitDefinition>();
  circuit->lengthMeters = 500.0;
  circuit->sampleCount = 501;
  for (int index = 0; index < 501; ++index) {
    const double z = static_cast<double>(index) - 100.0;
    circuit->centerline.push_back(sim::TrackPoint{0.0, z});
    circuit->tangents.push_back(sim::TrackPoint{0.0, 1.0});
    circuit->outwardNormals.push_back(sim::TrackPoint{1.0, 0.0});
  }
  circuit->startXMeters = 0.0;
  circuit->startZMeters = 0.0;
  circuit->startHeadingRadians = 0.0;
  circuit->terrain = sim::TerrainGrid{0.0, 0.0, 1.0, 1.0, 2, 2, {0.0, 0.0, 0.0, 0.0}};
  circuit->bumps.push_back(sim::TrackBump{0.0, 150.0, 0.0, 4.0});
  circuit->surfaceBands.asphaltHalfWidthMeters = 6.0;
  circuit->surfaceBands.kerbOuterMeters = 8.0;
  return circuit;
}

} // namespace

TEST_CASE("1. locked wheels without ABS lose the yaw", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::All);
  const auto runWithAbs = [&body](const bool isAbsEnabled) {
    sim::DrivingAssists assists;
    assists.isAntilockBrakingEnabled = isAbsEnabled;
    sim::DriveState state = stateAtSpeed(25.0);
    sim::DriveInput turnInput;
    turnInput.isLeftPressed = true;
    for (int step = 0; step < 144; ++step) {
      state = stepCar(state, body, turnInput, sim::DrivingStyleKind::Simcade, assists);
    }
    sim::DriveInput brakeInput;
    brakeInput.isLeftPressed = true;
    brakeInput.isBrakePressed = true;
    double yawSum = 0.0;
    for (int step = 0; step < 60; ++step) {
      state = stepCar(state, body, brakeInput, sim::DrivingStyleKind::Simcade, assists);
      if (step >= 48) {
        yawSum += std::abs(state.yawRateRadiansPerSecond);
      }
    }
    return yawSum / 12.0;
  };
  const double yawWithAbs = runWithAbs(true);
  const double yawWithoutAbs = runWithAbs(false);
  INFO("guinada média com ABS=" << yawWithAbs << " sem ABS=" << yawWithoutAbs);
  REQUIRE(yawWithAbs > 0.0);
  REQUIRE(yawWithoutAbs < 0.3 * yawWithAbs);
}

TEST_CASE("2. wheelspin without traction control, capped with it", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DriveInput input;
  input.isThrottlePressed = true;
  const auto maximumRearGripUseWithTcs = [&body, &input](const bool isTcsEnabled) {
    sim::DrivingAssists assists;
    assists.isTractionControlEnabled = isTcsEnabled;
    sim::DriveState state;
    double maximumRearGripUse = 0.0;
    for (int step = 0; step < 60; ++step) {
      state = stepCar(state, body, input, sim::DrivingStyleKind::Simcade, assists);
      maximumRearGripUse =
          std::max({maximumRearGripUse, state.telemetry.wheelGripUtilizations[2], state.telemetry.wheelGripUtilizations[3]});
    }
    return maximumRearGripUse;
  };
  const double withoutTcs = maximumRearGripUseWithTcs(false);
  const double withTcs = maximumRearGripUseWithTcs(true);
  INFO("uso traseiro sem TCS=" << withoutTcs << " com TCS=" << withTcs);
  REQUIRE(withoutTcs > 1.0);
  REQUIRE(withTcs <= 1.05);
}

TEST_CASE("3. yaw acceleration never passes the ceiling", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::All);
  sim::DrivingAssists assists;
  sim::DriveState state = stateAtSpeed(20.0);
  sim::DriveInput input;
  input.isThrottlePressed = true;
  double maximumYawAcceleration = 0.0;
  for (int step = 0; step < 240; ++step) {
    input.isLeftPressed = (step / 30) % 2 == 0;
    input.isRightPressed = !input.isLeftPressed;
    const double previousYawRate = state.yawRateRadiansPerSecond;
    const double previousSideslip = sim::sideslipRadiansOf(state);
    state = stepCar(state, body, input, sim::DrivingStyleKind::Simcade, assists);
    const double yawAcceleration = std::abs(state.yawRateRadiansPerSecond - previousYawRate) / sim::kPhysicsStepSeconds;
    const bool isCountersteering =
        state.steerRadians * previousYawRate < 0.0 && std::abs(previousSideslip) > sim::kCountersteerDriftThresholdRadians;
    const double ceiling = isCountersteering
                               ? sim::kYawAccelerationCeilingWithStabilityRadiansPerSecondSquared * sim::kCountersteerYawCeilingFactor
                               : sim::kYawAccelerationCeilingWithStabilityRadiansPerSecondSquared;
    INFO("passo " << step << " aceleração=" << yawAcceleration << " teto=" << ceiling);
    REQUIRE(yawAcceleration <= ceiling + 1e-9);
    maximumYawAcceleration = std::max(maximumYawAcceleration, yawAcceleration);
  }
  REQUIRE(maximumYawAcceleration > 1.0);
}

TEST_CASE("4. tire relaxation reaches 63% at sigma over v", "[handling]") {
  const sim::DriveDynamics dynamics = *sim::driveDynamicsFromPhysicsSummary(makePhysicsSummary(sim::DrivenAxlesKind::Rear));
  const double dtSeconds = 1.0 / 960.0;
  const double speedMetersPerSecond = 20.0;
  sim::DynamicsControls controls;
  sim::DynamicsMotion motion;
  motion.aheadSpeedMetersPerSecond = speedMetersPerSecond;
  motion.gearIndex = 2;
  sim::DynamicsStepResult result;
  for (int step = 0; step < 240; ++step) {
    result = sim::stepDriveDynamics(dynamics, controls, motion, dtSeconds);
    motion.frontSlipAngleRadians = result.frontSlipAngleRadians;
    motion.rearSlipAngleRadians = result.rearSlipAngleRadians;
    motion.gearIndex = result.gearIndex;
    motion.previousLongitudinalAccelerationMetersPerSecondSquared = result.longitudinalAccelerationMetersPerSecondSquared;
    motion.previousLateralAccelerationMetersPerSecondSquared = result.lateralAccelerationMetersPerSecondSquared;
  }
  motion.steerAngleRadians = 0.02;
  double frontForceAtStep = 0.0;
  double steadyFrontForce = 0.0;
  std::vector<double> frontForces;
  for (int step = 0; step < 240; ++step) {
    result = sim::stepDriveDynamics(dynamics, controls, motion, dtSeconds);
    frontForces.push_back(std::abs(result.frontLateralForceNewtons));
    motion.frontSlipAngleRadians = result.frontSlipAngleRadians;
    motion.rearSlipAngleRadians = result.rearSlipAngleRadians;
    motion.gearIndex = result.gearIndex;
    motion.previousLongitudinalAccelerationMetersPerSecondSquared = result.longitudinalAccelerationMetersPerSecondSquared;
    motion.previousLateralAccelerationMetersPerSecondSquared = result.lateralAccelerationMetersPerSecondSquared;
    frontForceAtStep = frontForces.back();
    steadyFrontForce = frontForceAtStep;
  }
  REQUIRE(steadyFrontForce > 0.0);
  const double tauSeconds = sim::kTireRelaxationLengthMeters / speedMetersPerSecond;
  double timeTo63Percent = -1.0;
  for (std::size_t step = 0; step < frontForces.size(); ++step) {
    if (frontForces[step] >= 0.63 * steadyFrontForce) {
      timeTo63Percent = static_cast<double>(step + 1) * dtSeconds;
      break;
    }
  }
  INFO("tau=" << tauSeconds << " t63=" << timeTo63Percent << " força final=" << steadyFrontForce);
  REQUIRE(timeTo63Percent >= 0.8 * tauSeconds);
  REQUIRE(timeTo63Percent <= 1.2 * tauSeconds);
}

TEST_CASE("5. arcade handbrake drift settles between 20 and 40 degrees", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  sim::DriveState state = stateAtSpeed(25.0);
  sim::DriveInput input;
  input.isHandbrakeEngaged = true;
  input.isLeftPressed = true;
  for (int step = 0; step < 30; ++step) {
    state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
  }
  // The driver unwinds the wheel before releasing the handbrake, so the counter-steer is already coming up.
  input.isLeftPressed = false;
  for (int step = 0; step < 18; ++step) {
    state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
  }
  input.isHandbrakeEngaged = false;
  input.isThrottlePressed = true;
  double inBandSeconds = 0.0;
  double maximumSideslipDegrees = 0.0;
  bool hasDrifted = false;
  for (int step = 0; step < 360; ++step) {
    // A human driver holds the drift by feathering the counter-steer key to regulate the yaw rate (§2.2.6): press
    // while the car rotates too fast for its sideslip, release (gentle counter-steer) while it rotates too slowly.
    // Full throttle transfers load to the rear and unbalances it (§2.2.5), so the driver also holds about 20 m/s.
    const double sideslipDegrees = degreesOf(sim::sideslipRadiansOf(state));
    const double speedMetersPerSecond = sim::forwardSpeedOf(state);
    if (sideslipDegrees > 46.0 || speedMetersPerSecond > 24.0) {
      input.isThrottlePressed = false;
    } else if (sideslipDegrees < 42.0 && speedMetersPerSecond < 21.0) {
      input.isThrottlePressed = true;
    }
    const double wantedYawRate = 0.62 - 0.008 * sideslipDegrees;
    input.isRightPressed = state.yawRateRadiansPerSecond > wantedYawRate + 0.08;
    input.isLeftPressed = state.yawRateRadiansPerSecond < wantedYawRate - 0.25 && sideslipDegrees < 18.0;
    state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
    const double nextSideslipDegrees = std::abs(degreesOf(sim::sideslipRadiansOf(state)));
    maximumSideslipDegrees = std::max(maximumSideslipDegrees, nextSideslipDegrees);
    hasDrifted = hasDrifted || state.arcadeDrift.has_value();
    if (nextSideslipDegrees >= 20.0 && nextSideslipDegrees <= 40.0) {
      inBandSeconds += sim::kPhysicsStepSeconds;
    }
  }
  INFO("banda=" << inBandSeconds << "s máxima=" << maximumSideslipDegrees << "° derivou=" << hasDrifted);
  REQUIRE(hasDrifted);
  REQUIRE(inBandSeconds >= 2.0);
  REQUIRE(maximumSideslipDegrees < 80.0);
}

TEST_CASE("6. tapped key turns less than held key, and speed shrinks the lock", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::All);
  sim::DrivingAssists assists;
  sim::DriveInput left;
  left.isLeftPressed = true;
  sim::DriveState tappedState;
  tappedState = stepCar(tappedState, body, left, sim::DrivingStyleKind::Arcade, assists);
  const double tappedAngle = std::abs(tappedState.steerRadians);
  sim::DriveState parkedState;
  for (int step = 0; step < 72; ++step) {
    parkedState = stepCar(parkedState, body, left, sim::DrivingStyleKind::Arcade, assists);
  }
  const double parkedAngle = std::abs(parkedState.steerRadians);
  sim::DriveState fastState = stateAtSpeed(50.0);
  for (int step = 0; step < 72; ++step) {
    fastState = stepCar(fastState, body, left, sim::DrivingStyleKind::Arcade, assists);
  }
  const double fastAngle = std::abs(fastState.steerRadians);
  INFO("tocado=" << tappedAngle << " segurado=" << parkedAngle << " a 50 m/s=" << fastAngle);
  REQUIRE(tappedAngle > 0.0);
  REQUIRE(parkedAngle > 1.2 * tappedAngle);
  REQUIRE(fastAngle < 0.25 * parkedAngle);
  // Ackermann (§2.1.7): turning left, the left wheel is the inner one and keeps δ; the right opens by L·δ/(L + δ·W).
  const double trackMeters = body.dynamics->averageTrackMeters;
  const double expectedOuter = (body.wheelbaseMeters * parkedAngle) / (body.wheelbaseMeters + parkedAngle * trackMeters);
  REQUIRE(std::abs(parkedState.steerAngleLeftRadians - parkedAngle) < 1e-9);
  REQUIRE(std::abs(std::abs(parkedState.steerAngleRightRadians) - expectedOuter) < 1e-9);
}

TEST_CASE("7. nitro boosts, drains in five seconds and then does nothing", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::All);
  sim::DrivingAssists assists;
  const auto runWithNitro = [&body, &assists](const bool isNitroHeld, const int steps) {
    sim::DriveState state;
    sim::DriveInput input;
    input.isThrottlePressed = true;
    input.isNitroPressed = isNitroHeld;
    for (int step = 0; step < steps; ++step) {
      state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
    }
    return state;
  };
  const sim::DriveState withNitro = runWithNitro(true, 480);
  const sim::DriveState withoutNitro = runWithNitro(false, 480);
  const double withNitroKmh = sim::forwardSpeedOf(withNitro) * 3.6;
  const double withoutNitroKmh = sim::forwardSpeedOf(withoutNitro) * 3.6;
  INFO("velocidade com nitro=" << withNitroKmh << " km/h sem=" << withoutNitroKmh << " km/h");
  // The boost must be measurable, not just positive (backlog F1): at least 8 km/h after 4 s.
  REQUIRE(withNitroKmh >= withoutNitroKmh + 8.0);
  const sim::DriveState drainedBottle = runWithNitro(true, 600);
  REQUIRE(drainedBottle.nitroFraction < 1e-9);
  sim::DriveInput input;
  input.isThrottlePressed = true;
  input.isNitroPressed = true;
  const sim::DriveState afterEmpty = stepCar(drainedBottle, body, input, sim::DrivingStyleKind::Arcade, assists);
  REQUIRE_FALSE(afterEmpty.isNitroActive);
}

TEST_CASE("8. both styles are bit-identical under the same inputs", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  const auto runScript = [&body](const sim::DrivingStyleKind style, const sim::DrivingAssists& assists) {
    sim::DriveState state = stateAtSpeed(15.0);
    sim::DriveInput input;
    input.isThrottlePressed = true;
    for (int step = 0; step < 600; ++step) {
      if (step == 60) {
        input.isLeftPressed = true;
      }
      if (step == 180) {
        input.isHandbrakeEngaged = true;
        input.isNitroPressed = true;
      }
      if (step == 240) {
        input.isHandbrakeEngaged = false;
        input.isLeftPressed = false;
        input.isRightPressed = true;
        input.isShiftUpPressed = true;
      }
      if (step == 300) {
        input.isShiftUpPressed = false;
        input.isShiftDownPressed = true;
      }
      if (step == 360) {
        input.isShiftDownPressed = false;
        input.isRightPressed = false;
        input.isNitroPressed = false;
      }
      if (step == 420) {
        input.isBrakePressed = true;
        input.isThrottlePressed = false;
      }
      state = stepCar(state, body, input, style, assists);
    }
    return state;
  };
  const auto statesAreIdentical = [](const sim::DriveState& first, const sim::DriveState& second) {
    const std::array<double, 29> firstValues{first.xMeters,
                                             first.zMeters,
                                             first.headingRadians,
                                             first.velocityXMetersPerSecond,
                                             first.velocityZMetersPerSecond,
                                             first.steerRadians,
                                             first.yawRateRadiansPerSecond,
                                             static_cast<double>(first.gearIndex),
                                             first.previousLongitudinalAccelerationMetersPerSecondSquared,
                                             first.previousLateralAccelerationMetersPerSecondSquared,
                                             first.engineRevolutionsPerMinute,
                                             first.gripUtilization,
                                             first.nitroFraction,
                                             first.rearGripFactor,
                                             first.frontSlipAngleRadians,
                                             first.rearSlipAngleRadians,
                                             first.shiftTimerSeconds,
                                             first.timeInCurrentGearSeconds,
                                             first.brakeHeldSeconds,
                                             first.steerInputHistory[10],
                                             first.steerInputHistory[42],
                                             first.steerTouchTimerSeconds,
                                             first.arcadeDriftDurationSeconds,
                                             first.steerAngleLeftRadians,
                                             first.steerAngleRightRadians,
                                             first.heightMeters,
                                             first.verticalVelocityMetersPerSecond,
                                             first.groundSlope,
                                             first.landingImpulseMetersPerSecond};
    const std::array<double, 29> secondValues{second.xMeters,
                                              second.zMeters,
                                              second.headingRadians,
                                              second.velocityXMetersPerSecond,
                                              second.velocityZMetersPerSecond,
                                              second.steerRadians,
                                              second.yawRateRadiansPerSecond,
                                              static_cast<double>(second.gearIndex),
                                              second.previousLongitudinalAccelerationMetersPerSecondSquared,
                                              second.previousLateralAccelerationMetersPerSecondSquared,
                                              second.engineRevolutionsPerMinute,
                                              second.gripUtilization,
                                              second.nitroFraction,
                                              second.rearGripFactor,
                                              second.frontSlipAngleRadians,
                                              second.rearSlipAngleRadians,
                                              second.shiftTimerSeconds,
                                              second.timeInCurrentGearSeconds,
                                              second.brakeHeldSeconds,
                                              second.steerInputHistory[10],
                                              second.steerInputHistory[42],
                                              second.steerTouchTimerSeconds,
                                              second.arcadeDriftDurationSeconds,
                                              second.steerAngleLeftRadians,
                                              second.steerAngleRightRadians,
                                              second.heightMeters,
                                              second.verticalVelocityMetersPerSecond,
                                              second.groundSlope,
                                              second.landingImpulseMetersPerSecond};
    for (std::size_t index = 0; index < firstValues.size(); ++index) {
      if (!(firstValues[index] == secondValues[index])) {
        return false;
      }
    }
    return first.isSlipping == second.isSlipping && first.isDriftHeld == second.isDriftHeld &&
           first.isReverseGearSelected == second.isReverseGearSelected && first.isAirborne == second.isAirborne &&
           first.arcadeDrift.has_value() == second.arcadeDrift.has_value();
  };
  sim::DrivingAssists manualAssists;
  manualAssists.isManualGearboxEnabled = true;
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    const sim::DriveState firstRun = runScript(style, manualAssists);
    const sim::DriveState secondRun = runScript(style, manualAssists);
    REQUIRE(statesAreIdentical(firstRun, secondRun));
    REQUIRE(std::isfinite(firstRun.xMeters));
    REQUIRE(std::isfinite(firstRun.zMeters));
  }
}

TEST_CASE("9. the autopilot completes two laps in both styles with speed control", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  REQUIRE(circuitResult.has_value());
  const auto circuit = std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult));
  const double arcCircumferenceMeters = circuit->lengthMeters;
  REQUIRE(arcCircumferenceMeters > 0.0);
  double secondLapArcadeSeconds = -1.0;
  double secondLapSimcadeSeconds = -1.0;
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
    REQUIRE(vehicleResult.has_value());
    session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)), circuit, style);
    const int maximumSteps = 120 * 240;
    int steps = 0;
    int brakeSteps = 0;
    int throttleSteps = 0;
    double maximumSpeedKmh = 0.0;
    double maximumDeviationMeters = 0.0;
    while (session.lapNumber() < 3 && steps < maximumSteps) {
      const sim::DriveInput input = session.autopilotInput();
      if (input.isBrakePressed) {
        brakeSteps += 1;
      }
      if (input.isThrottlePressed) {
        throttleSteps += 1;
      }
      session.stepOnce(input);
      steps += 1;
      maximumSpeedKmh = std::max(maximumSpeedKmh, std::abs(sim::forwardSpeedOf(session.state())) * 3.6);
      const int nearestIndex = circuit->nearestSampleIndex(session.state().xMeters, session.state().zMeters);
      const sim::TrackPoint& nearestPoint = circuit->centerline[static_cast<std::size_t>(nearestIndex)];
      maximumDeviationMeters = std::max(maximumDeviationMeters, std::hypot(session.state().xMeters - nearestPoint.xMeters,
                                                                           session.state().zMeters - nearestPoint.zMeters));
    }
    const double brakeFraction = steps > 0 ? static_cast<double>(brakeSteps) / static_cast<double>(steps) : 0.0;
    const double throttleFraction = steps > 0 ? static_cast<double>(throttleSteps) / static_cast<double>(steps) : 0.0;
    INFO("estilo=" << (style == sim::DrivingStyleKind::Arcade ? "arcade" : "simcade")
                   << " volta2=" << (session.lastLapTimeSeconds().has_value() ? *session.lastLapTimeSeconds() : -1.0)
                   << " freio=" << brakeFraction << " acelerador=" << throttleFraction << " vmax=" << maximumSpeedKmh
                   << " km/h desvioMax=" << maximumDeviationMeters << " m");
    REQUIRE(session.lapNumber() >= 3);
    REQUIRE(session.lastLapTimeSeconds().has_value());
    REQUIRE(*session.lastLapTimeSeconds() < 75.0);
    if (style == sim::DrivingStyleKind::Arcade) {
      secondLapArcadeSeconds = *session.lastLapTimeSeconds();
    } else {
      secondLapSimcadeSeconds = *session.lastLapTimeSeconds();
    }
    if (style == sim::DrivingStyleKind::Simcade) {
      // The speed-controlled pilot brakes for the corners and stays on the racing line (backlog G1).
      REQUIRE(brakeFraction >= 0.05);
      REQUIRE(brakeFraction <= 0.30);
      REQUIRE(throttleFraction >= 0.50);
      REQUIRE(maximumSpeedKmh >= 100.0);
      REQUIRE(maximumDeviationMeters <= 3.0);
    } else {
      // Arcade bounds calibrated to the pre-F1 gearbox (top speed near 90 km/h): the pilot must
      // still brake measurably; the lap-time ratio bound against the sim-cade comes with F1 (L1).
      REQUIRE(brakeFraction >= 0.008);
      REQUIRE(throttleFraction <= 0.98);
      REQUIRE(maximumSpeedKmh >= 85.0);
      REQUIRE(maximumDeviationMeters <= 8.0);
    }
  }
  INFO("razão de voltas arcade/simcade=" << secondLapArcadeSeconds / secondLapSimcadeSeconds);
  REQUIRE(secondLapSimcadeSeconds > 0.0);
  // With the F1 gearbox the arcade lap is measured against the sim-cade one (backlog G1);
  // the bound is the measured ratio after F1, tightened as L2 grip work lands.
  REQUIRE(secondLapArcadeSeconds <= 1.30 * secondLapSimcadeSeconds);
}

TEST_CASE("hud telemetry view reports grip band, assists, drift and shift light", "[handling]") {
  sim::DriveState state;
  state.velocityZMetersPerSecond = 20.0;
  state.velocityXMetersPerSecond = -5.0;
  state.gripUtilization = 0.5;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).gripBand == sim::GripUtilizationBand::Comfortable);
  state.gripUtilization = 0.90;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).gripBand == sim::GripUtilizationBand::Limit);
  state.gripUtilization = 1.10;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).gripBand == sim::GripUtilizationBand::Limit);
  state.gripUtilization = 1.11;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).gripBand == sim::GripUtilizationBand::Sliding);

  const sim::DriveTelemetryView view = sim::driveTelemetryViewOf(state, 7000.0);
  REQUIRE(std::abs(std::abs(view.sideslipDegrees) - 14.036) < 0.01);
  REQUIRE_FALSE(view.isShiftLightOn);
  state.engineRevolutionsPerMinute = 6700.0;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).isShiftLightOn);
  state.engineRevolutionsPerMinute = 6000.0;
  state.shiftTimerSeconds = 0.05;
  REQUIRE(sim::driveTelemetryViewOf(state, 7000.0).isShiftLightOn);
  state.shiftTimerSeconds = 0.0;

  state.telemetry.isAntilockActive = true;
  state.telemetry.isTractionControlActive = true;
  state.telemetry.isStabilityControlActive = true;
  state.arcadeDrift = sim::ArcadeDrift{1, sim::ArcadeDriftPhase::Held};
  state.arcadeDriftDurationSeconds = 2.5;
  const sim::DriveTelemetryView activeView = sim::driveTelemetryViewOf(state, 7000.0);
  REQUIRE(activeView.isAntilockActive);
  REQUIRE(activeView.isTractionControlActive);
  REQUIRE(activeView.isStabilityControlActive);
  REQUIRE(activeView.hasDrift);
  REQUIRE(activeView.driftDurationSeconds == 2.5);
  REQUIRE_FALSE(sim::driveTelemetryViewOf(state, 0.0).isShiftLightOn);
}

TEST_CASE("arcade slip angle relaxes over the shorter length", "[handling]") {
  // Same step-steer protocol as test 4, but in the arcade style: the front force must chase its
  // steady value over kArcadeTireRelaxationLengthMeters, not jump there in one step (backlog F2).
  const sim::DriveDynamics dynamics = *sim::driveDynamicsFromPhysicsSummary(makePhysicsSummary(sim::DrivenAxlesKind::Rear));
  const double dtSeconds = 1.0 / 960.0;
  const double speedMetersPerSecond = 20.0;
  sim::DynamicsControls controls;
  controls.isArcadeStyle = true;
  sim::DynamicsMotion motion;
  motion.aheadSpeedMetersPerSecond = speedMetersPerSecond;
  motion.gearIndex = 2;
  motion.timeInCurrentGearSeconds = 10.0;
  sim::DynamicsStepResult result;
  const auto stepOnce = [&dynamics, &controls, &motion, &result, dtSeconds]() {
    result = sim::stepDriveDynamics(dynamics, controls, motion, dtSeconds);
    motion.frontSlipAngleRadians = result.frontSlipAngleRadians;
    motion.rearSlipAngleRadians = result.rearSlipAngleRadians;
    motion.gearIndex = result.gearIndex;
    motion.shiftTimerSeconds = result.shiftTimerSeconds;
    motion.timeInCurrentGearSeconds = result.timeInCurrentGearSeconds;
    motion.previousLongitudinalAccelerationMetersPerSecondSquared = result.longitudinalAccelerationMetersPerSecondSquared;
    motion.previousLateralAccelerationMetersPerSecondSquared = result.lateralAccelerationMetersPerSecondSquared;
  };
  for (int step = 0; step < 240; ++step) {
    stepOnce();
  }
  motion.steerAngleRadians = 0.02;
  std::vector<double> frontForces;
  for (int step = 0; step < 240; ++step) {
    stepOnce();
    frontForces.push_back(std::abs(result.frontLateralForceNewtons));
  }
  const double steadyFrontForce = frontForces.back();
  REQUIRE(steadyFrontForce > 0.0);
  const double tauSeconds = sim::kArcadeTireRelaxationLengthMeters / speedMetersPerSecond;
  double timeTo63Percent = -1.0;
  for (std::size_t step = 0; step < frontForces.size(); ++step) {
    if (frontForces[step] >= 0.63 * steadyFrontForce) {
      timeTo63Percent = static_cast<double>(step + 1) * dtSeconds;
      break;
    }
  }
  INFO("tau=" << tauSeconds << " t63=" << timeTo63Percent << " força final=" << steadyFrontForce);
  REQUIRE(timeTo63Percent >= 0.7 * tauSeconds);
  REQUIRE(timeTo63Percent <= 1.3 * tauSeconds);
}

TEST_CASE("arcade steady cornering sweep at 20 m/s stays smooth", "[handling]") {
  // Fixed-speed sweep with the car-frame rotation of the full step emulated between steps
  // (velocity rebuilt at the old heading, then the heading turns by yaw*dt): the lateral
  // acceleration must grow smoothly to the tire peak without a step or a sideslip jump (F2/F3).
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
  REQUIRE(vehicleResult.has_value());
  world::VehicleDefinition definition(std::move(*vehicleResult));
  const sim::DriveBody body = sim::driveBodyOf(definition.geometryMetadata());
  REQUIRE(body.dynamics.has_value());
  const sim::DriveDynamics& dynamics = *body.dynamics;
  const double dtSeconds = sim::kPhysicsStepSeconds;
  const double heldSpeedMetersPerSecond = 20.0;
  std::array<double, 15> lateralGBySteerDegrees{};
  std::array<double, 15> sideslipDegreesBySteer{};
  std::array<double, 15> gripBySteer{};
  for (int steerDegrees = 1; steerDegrees <= 14; ++steerDegrees) {
    sim::DynamicsControls controls;
    controls.isArcadeStyle = true;
    controls.isThrottlePressed = true;
    sim::DynamicsMotion motion;
    motion.aheadSpeedMetersPerSecond = heldSpeedMetersPerSecond;
    motion.gearIndex = 2;
    motion.timeInCurrentGearSeconds = 10.0;
    motion.steerAngleRadians = static_cast<double>(steerDegrees) * std::numbers::pi / 180.0;
    sim::DynamicsStepResult result;
    for (int step = 0; step < 360; ++step) {
      result = sim::stepDriveDynamics(dynamics, controls, motion, dtSeconds);
      const double headingChange = result.yawRateRadiansPerSecond * dtSeconds;
      const double rotatedAhead =
          result.aheadSpeedMetersPerSecond * std::cos(headingChange) + result.sideSpeedMetersPerSecond * std::sin(headingChange);
      const double rotatedSide =
          -result.aheadSpeedMetersPerSecond * std::sin(headingChange) + result.sideSpeedMetersPerSecond * std::cos(headingChange);
      const double rescale = heldSpeedMetersPerSecond / rotatedAhead;
      motion.aheadSpeedMetersPerSecond = heldSpeedMetersPerSecond;
      motion.sideSpeedMetersPerSecond = rotatedSide * rescale;
      motion.yawRateRadiansPerSecond = result.yawRateRadiansPerSecond;
      motion.frontSlipAngleRadians = result.frontSlipAngleRadians;
      motion.rearSlipAngleRadians = result.rearSlipAngleRadians;
      motion.gearIndex = result.gearIndex;
      motion.shiftTimerSeconds = result.shiftTimerSeconds;
      motion.timeInCurrentGearSeconds = result.timeInCurrentGearSeconds;
      motion.previousLongitudinalAccelerationMetersPerSecondSquared = result.longitudinalAccelerationMetersPerSecondSquared;
      motion.previousLateralAccelerationMetersPerSecondSquared = result.lateralAccelerationMetersPerSecondSquared;
    }
    lateralGBySteerDegrees[static_cast<std::size_t>(steerDegrees)] = result.lateralAccelerationMetersPerSecondSquared / 9.81;
    sideslipDegreesBySteer[static_cast<std::size_t>(steerDegrees)] =
        degreesOf(-std::atan2(motion.sideSpeedMetersPerSecond, heldSpeedMetersPerSecond));
    gripBySteer[static_cast<std::size_t>(steerDegrees)] = result.gripUtilization;
  }
  INFO("lat2g=" << lateralGBySteerDegrees[2] << " lat4g=" << lateralGBySteerDegrees[4] << " beta4=" << sideslipDegreesBySteer[4]
                << " grip4=" << gripBySteer[4] << " grip14=" << gripBySteer[14]);
  REQUIRE(lateralGBySteerDegrees[2] >= 0.35);
  REQUIRE(lateralGBySteerDegrees[2] <= 0.55);
  REQUIRE(lateralGBySteerDegrees[4] >= 0.65);
  REQUIRE(lateralGBySteerDegrees[4] <= 0.95);
  REQUIRE(std::abs(sideslipDegreesBySteer[4]) <= 15.0);
  REQUIRE(gripBySteer[4] <= 2.2);
  REQUIRE(gripBySteer[14] <= 2.5);
  REQUIRE(lateralGBySteerDegrees[14] > lateralGBySteerDegrees[4]);
  // From 4° up the tire curve bends toward its peak, so each extra degree may add at most 35%.
  for (int steerDegrees = 4; steerDegrees <= 14; ++steerDegrees) {
    INFO("volante " << steerDegrees << "° lat=" << lateralGBySteerDegrees[static_cast<std::size_t>(steerDegrees)] << "g");
    REQUIRE(lateralGBySteerDegrees[static_cast<std::size_t>(steerDegrees)] <=
            1.35 * lateralGBySteerDegrees[static_cast<std::size_t>(steerDegrees - 1)]);
  }
}

TEST_CASE("arcade automatic gearbox does not hunt between first and second", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  struct StraightRun {
    int shiftsIn20Seconds = 0;
    double cutFractionIn20Seconds = 0.0;
    double zeroToHundredKmhSeconds = -1.0;
    double speedAt20SecondsKmh = 0.0;
    int gearAt20Seconds = 0;
    double speedAt60SecondsKmh = 0.0;
  };
  const auto runStraight = [](const sim::DriveBody& body, const bool isNitroHeld, const int totalSeconds) {
    sim::DrivingAssists assists;
    sim::DriveState state;
    sim::DriveInput input;
    input.isThrottlePressed = true;
    input.isNitroPressed = isNitroHeld;
    StraightRun run;
    int previousGear = state.gearIndex;
    int cutStepsIn20Seconds = 0;
    const int totalSteps = totalSeconds * 120;
    for (int step = 0; step < totalSteps; ++step) {
      state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
      const double speedKmh = sim::forwardSpeedOf(state) * 3.6;
      if (run.zeroToHundredKmhSeconds < 0.0 && speedKmh >= 100.0) {
        run.zeroToHundredKmhSeconds = static_cast<double>(step + 1) / 120.0;
      }
      if (step < 20 * 120) {
        if (state.gearIndex != previousGear) {
          run.shiftsIn20Seconds += 1;
        }
        if (state.shiftTimerSeconds > 0.0) {
          cutStepsIn20Seconds += 1;
        }
      }
      previousGear = state.gearIndex;
      if (step == 20 * 120 - 1) {
        run.speedAt20SecondsKmh = speedKmh;
        run.gearAt20Seconds = state.gearIndex;
      }
      run.speedAt60SecondsKmh = speedKmh;
    }
    run.cutFractionIn20Seconds = static_cast<double>(cutStepsIn20Seconds) / (20.0 * 120.0);
    return run;
  };
  struct CarExpectation {
    const char* carFileStem;
    double maximumZeroToHundredSeconds;
    double minimumTopSpeedAt60SecondsKmh;
  };
  for (const CarExpectation& expectation :
       std::array<CarExpectation, 2>{CarExpectation{"car.evo-sedan", 6.5, 210.0}, CarExpectation{"car.opala", 12.0, 180.0}}) {
    auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / (std::string(expectation.carFileStem) + ".vehicle.json"));
    REQUIRE(vehicleResult.has_value());
    world::VehicleDefinition definition(std::move(*vehicleResult));
    const sim::DriveBody body = sim::driveBodyOf(definition.geometryMetadata());
    REQUIRE(body.dynamics.has_value());
    const StraightRun withoutNitro = runStraight(body, false, 60);
    const StraightRun withNitro = runStraight(body, true, 20);
    INFO("carro=" << expectation.carFileStem << " trocas20s=" << withoutNitro.shiftsIn20Seconds
                  << " corte20s=" << withoutNitro.cutFractionIn20Seconds << " 0-100=" << withoutNitro.zeroToHundredKmhSeconds
                  << "s v20=" << withoutNitro.speedAt20SecondsKmh << " km/h v60=" << withoutNitro.speedAt60SecondsKmh
                  << " km/h nitroV20=" << withNitro.speedAt20SecondsKmh << " km/h");
    REQUIRE(withoutNitro.shiftsIn20Seconds <= 8);
    REQUIRE(withoutNitro.cutFractionIn20Seconds <= 0.10);
    REQUIRE(withoutNitro.zeroToHundredKmhSeconds > 0.0);
    REQUIRE(withoutNitro.zeroToHundredKmhSeconds <= expectation.maximumZeroToHundredSeconds);
    REQUIRE(withoutNitro.speedAt60SecondsKmh >= expectation.minimumTopSpeedAt60SecondsKmh);
    REQUIRE(withoutNitro.gearAt20Seconds >= 2);
    REQUIRE(withNitro.speedAt20SecondsKmh >= withoutNitro.speedAt20SecondsKmh + 10.0);
  }
}

TEST_CASE("manual gearbox, limiter and burnout", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  assists.isManualGearboxEnabled = true;
  sim::DriveState state = stateAtSpeed(10.0);
  sim::DriveInput input;
  input.isThrottlePressed = true;
  input.isShiftUpPressed = true;
  state = stepCar(state, body, input, sim::DrivingStyleKind::Simcade, assists);
  REQUIRE(state.gearIndex == 1);
  input.isShiftUpPressed = false;
  for (int step = 0; step < 30; ++step) {
    state = stepCar(state, body, input, sim::DrivingStyleKind::Simcade, assists);
  }
  input.isShiftDownPressed = true;
  state = stepCar(state, body, input, sim::DrivingStyleKind::Simcade, assists);
  input.isShiftDownPressed = false;
  REQUIRE(state.gearIndex == 0);
  REQUIRE_FALSE(state.isReverseGearSelected);

  sim::DriveState parkedState;
  sim::DriveInput downshift;
  downshift.isShiftDownPressed = true;
  parkedState = stepCar(parkedState, body, downshift, sim::DrivingStyleKind::Simcade, assists);
  REQUIRE(parkedState.isReverseGearSelected);
  sim::DriveInput reverseThrottle;
  reverseThrottle.isThrottlePressed = true;
  for (int step = 0; step < 60; ++step) {
    parkedState = stepCar(parkedState, body, reverseThrottle, sim::DrivingStyleKind::Simcade, assists);
  }
  REQUIRE(sim::forwardSpeedOf(parkedState) < -0.5);

  sim::DriveState limiterState = stateAtSpeed(30.0);
  limiterState.gearIndex = 0;
  const double initialSpeed = sim::forwardSpeedOf(limiterState);
  sim::DriveInput throttle;
  throttle.isThrottlePressed = true;
  for (int step = 0; step < 60; ++step) {
    limiterState = stepCar(limiterState, body, throttle, sim::DrivingStyleKind::Simcade, assists);
  }
  REQUIRE(sim::forwardSpeedOf(limiterState) < initialSpeed);

  sim::DriveState burnoutState;
  sim::DriveInput burnoutInput;
  burnoutInput.isThrottlePressed = true;
  burnoutInput.isBrakePressed = true;
  for (int step = 0; step < 30; ++step) {
    burnoutState = stepCar(burnoutState, body, burnoutInput, sim::DrivingStyleKind::Simcade, assists);
  }
  REQUIRE(burnoutState.telemetry.isWheelspinning);
  REQUIRE(burnoutState.engineRevolutionsPerMinute > 4000.0);
  REQUIRE(std::abs(sim::forwardSpeedOf(burnoutState)) < 0.5);
}

TEST_CASE("kinematic fallback still steers with Ackermann and uses nitro", "[handling]") {
  sim::DriveBody body;
  body.wheelbaseMeters = 2.7;
  body.halfLengthMeters = 2.3;
  body.halfWidthMeters = 0.9;
  body.maximumSteerRadians = 0.8;
  REQUIRE_FALSE(body.dynamics.has_value());
  sim::DrivingAssists assists;
  sim::DriveInput left;
  left.isLeftPressed = true;
  sim::DriveState steeringState;
  for (int step = 0; step < 72; ++step) {
    steeringState = stepCar(steeringState, body, left, sim::DrivingStyleKind::Arcade, assists);
  }
  const double angle = std::abs(steeringState.steerRadians);
  const double trackMeters = 2.0 * body.halfWidthMeters;
  const double expectedOuter = (body.wheelbaseMeters * angle) / (body.wheelbaseMeters + angle * trackMeters);
  REQUIRE(angle > 0.0);
  REQUIRE(std::abs(steeringState.steerAngleLeftRadians - angle) < 1e-9);
  REQUIRE(std::abs(std::abs(steeringState.steerAngleRightRadians) - expectedOuter) < 1e-9);

  const auto runWithNitro = [&body, &assists](const bool isNitroHeld, const int steps) {
    sim::DriveState state;
    sim::DriveInput input;
    input.isThrottlePressed = true;
    input.isNitroPressed = isNitroHeld;
    for (int step = 0; step < steps; ++step) {
      state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
    }
    return state;
  };
  REQUIRE(sim::forwardSpeedOf(runWithNitro(true, 240)) > sim::forwardSpeedOf(runWithNitro(false, 240)));
  REQUIRE(runWithNitro(true, 600).nitroFraction < 1e-9);
}

TEST_CASE("the rendered car pose carries both front wheel angles", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  REQUIRE(circuitResult.has_value());
  auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
  REQUIRE(vehicleResult.has_value());
  session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)),
                                  std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult)),
                                  sim::DrivingStyleKind::Arcade);
  sim::DriveInput left;
  left.isLeftPressed = true;
  for (int step = 0; step < 60; ++step) {
    session.stepOnce(left);
  }
  const sim::CarPose pose = session.carPose();
  REQUIRE(pose.steerAngleLeftRadians == session.state().steerAngleLeftRadians);
  REQUIRE(pose.steerAngleRightRadians == session.state().steerAngleRightRadians);
  REQUIRE(pose.steerAngleLeftRadians > pose.steerAngleRightRadians);
  REQUIRE(pose.steerAngleRightRadians > 0.0);
}

TEST_CASE("vertical flight follows the ground and launches off a drop", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  const sim::GroundSampler cliff = [](const double /*xMeters*/, const double zMeters, const double /*headingRadians*/,
                                      const double /*wheelbaseMeters*/) {
    return sim::GroundUnderAxles{zMeters < 0.0 ? 0.0 : -1.0, 0.0, false};
  };
  sim::DriveState state;
  state.heightMeters = 0.0;
  state.velocityZMetersPerSecond = 10.0;
  sim::StepDriveRequest request;
  request.state = &state;
  request.body = &body;
  request.walls = &kNoWalls;
  request.drivingStyle = sim::DrivingStyleKind::Simcade;
  request.assists = assists;
  request.groundOf = &cliff;
  sim::DriveInput input;
  request.input = input;
  for (int step = 0; step < 30; ++step) {
    state = sim::stepDrive(request);
    request.state = &state;
  }
  // Still in the air after 0.25 s from a 1 m drop at 10 m/s (the horizontal travel stays ballistic, no slope or bump drag):
  // height = -g t^2 / 2 ≈ -0.307 m.
  REQUIRE(state.isAirborne);
  REQUIRE(state.heightMeters < -0.25);
  REQUIRE(state.heightMeters > -0.4);
  REQUIRE(sim::forwardSpeedOf(state) > 9.9);
  for (int step = 0; step < 120 && state.isAirborne; ++step) {
    state = sim::stepDrive(request);
    request.state = &state;
  }
  REQUIRE_FALSE(state.isAirborne);
  REQUIRE(std::abs(state.heightMeters - (-1.0)) < 1e-9);
}

TEST_CASE("airborne yaw is damped in both styles at low and high rates", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  const sim::GroundSampler cliff = [](const double /*xMeters*/, const double zMeters, const double /*headingRadians*/,
                                      const double /*wheelbaseMeters*/) {
    return sim::GroundUnderAxles{zMeters < 0.0 ? 0.0 : -1.0, 0.0, false};
  };
  const sim::DriveState flatStart;
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    sim::StepDriveRequest request;
    request.body = &body;
    request.walls = &kNoWalls;
    request.drivingStyle = style;
    request.assists = assists;
    request.groundOf = &cliff;
    // Below 0.5 rad/s: 4.0/s damping in the air (backlog F4).
    sim::DriveState lowYaw = flatStart;
    lowYaw.velocityZMetersPerSecond = 10.0;
    lowYaw.yawRateRadiansPerSecond = 0.2;
    request.state = &lowYaw;
    lowYaw = sim::stepDrive(request);
    REQUIRE(lowYaw.isAirborne);
    REQUIRE(std::abs(lowYaw.yawRateRadiansPerSecond - 0.2 * std::exp(-4.0 * sim::kPhysicsStepSeconds)) < 1e-9);
    // Above 0.5 rad/s: 0.8/s damping in the air, not off (backlog F4).
    sim::DriveState highYaw = flatStart;
    highYaw.velocityZMetersPerSecond = 10.0;
    highYaw.yawRateRadiansPerSecond = 0.8;
    highYaw.heightMeters = 1.0;
    highYaw.isAirborne = true;
    highYaw.zMeters = 1.0;
    request.state = &highYaw;
    highYaw = sim::stepDrive(request);
    REQUIRE(highYaw.isAirborne);
    REQUIRE(std::abs(highYaw.yawRateRadiansPerSecond - 0.8 * std::exp(-0.8 * sim::kPhysicsStepSeconds)) < 1e-9);
    // 0.5 s in the air: low yaw decays at 4.0/s, high yaw at 0.8/s in both styles (backlog F4 acceptance).
    sim::DriveState sustained = flatStart;
    sustained.velocityZMetersPerSecond = 10.0;
    sustained.yawRateRadiansPerSecond = 0.4;
    sustained.heightMeters = 5.0;
    request.state = &sustained;
    for (int step = 0; step < 60; ++step) {
      sustained = sim::stepDrive(request);
      request.state = &sustained;
    }
    REQUIRE(sustained.isAirborne);
    REQUIRE(sustained.yawRateRadiansPerSecond <= 0.10);
    sustained.yawRateRadiansPerSecond = 1.0;
    for (int step = 0; step < 60; ++step) {
      sustained = sim::stepDrive(request);
      request.state = &sustained;
    }
    REQUIRE(sustained.isAirborne);
    REQUIRE(std::abs(sustained.yawRateRadiansPerSecond - std::exp(-0.8 * 0.5)) < 1e-9);
    REQUIRE(sustained.yawRateRadiansPerSecond <= 0.70);
  }
}

TEST_CASE("kinematic fallback ramps rear grip with the handbrake and enters an arcade drift", "[handling]") {
  sim::DriveBody body;
  body.wheelbaseMeters = 2.7;
  body.halfLengthMeters = 2.3;
  body.halfWidthMeters = 0.9;
  body.maximumSteerRadians = 0.8;
  REQUIRE_FALSE(body.dynamics.has_value());
  sim::DrivingAssists assists;
  sim::DriveState state = stateAtSpeed(25.0);
  sim::DriveInput input;
  input.isHandbrakeEngaged = true;
  input.isLeftPressed = true;
  for (int step = 0; step < 30; ++step) {
    state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
  }
  REQUIRE(state.rearGripFactor < 1.0);
  REQUIRE(state.rearGripFactor >= 0.5);
  input.isHandbrakeEngaged = false;
  input.isLeftPressed = false;
  input.isThrottlePressed = true;
  for (int step = 0; step < 30; ++step) {
    state = stepCar(state, body, input, sim::DrivingStyleKind::Arcade, assists);
  }
  REQUIRE(state.arcadeDrift.has_value());
  REQUIRE(state.rearGripFactor > 0.5);
}

TEST_CASE("visual pose interpolates between fixed steps", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  REQUIRE(circuitResult.has_value());
  auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
  REQUIRE(vehicleResult.has_value());
  session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)),
                                  std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult)),
                                  sim::DrivingStyleKind::Arcade);
  sim::DriveInput throttle;
  throttle.isThrottlePressed = true;
  session.stepOnce(throttle);
  const double earlierX = session.carPose().xMeters;
  const double elapsed = 1.5 * sim::kPhysicsStepSeconds;
  const int stepsRun = session.advance(throttle, elapsed);
  REQUIRE(stepsRun == 1);
  const double fraction = session.interpolationFraction();
  REQUIRE(fraction > 0.4);
  REQUIRE(fraction < 0.6);
  const double oldX = session.carPose(0.0).xMeters;
  const double newX = session.carPose(1.0).xMeters;
  const double midX = session.carPose(fraction).xMeters;
  REQUIRE(oldX == earlierX);
  const double stepX = newX - oldX;
  REQUIRE(std::abs(stepX) > 1e-4);
  REQUIRE((midX - oldX) * stepX > 0.0);
  REQUIRE(std::abs(midX - oldX) < std::abs(stepX));
  REQUIRE(session.carPose().xMeters == newX);
  REQUIRE(session.carPose(1.0).steerAngleLeftRadians == session.state().steerAngleLeftRadians);
}

TEST_CASE("F4 landing applies one restitution and keeps contact", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  const sim::GroundSampler cliff = [](const double /*xMeters*/, const double zMeters, const double /*headingRadians*/,
                                      const double /*wheelbaseMeters*/) {
    return sim::GroundUnderAxles{zMeters < 0.0 ? 0.0 : -1.0, 0.0, false};
  };
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    sim::DriveState state;
    state.velocityZMetersPerSecond = 10.0;
    sim::DriveInput input;
    sim::StepDriveRequest request;
    request.state = &state;
    request.input = input;
    request.body = &body;
    request.walls = &kNoWalls;
    request.drivingStyle = style;
    request.assists = assists;
    request.groundOf = &cliff;
    bool hasLanded = false;
    for (int step = 0; step < 300 && !hasLanded; ++step) {
      state = sim::stepDrive(request);
      request.state = &state;
      if (!state.isAirborne) {
        hasLanded = true;
        INFO("estilo=" << (style == sim::DrivingStyleKind::Arcade ? "arcade" : "simcade")
                       << " impacto=" << state.landingImpulseMetersPerSecond << " vv=" << state.verticalVelocityMetersPerSecond);
        REQUIRE(std::abs(state.heightMeters - (-1.0)) < 1e-9);
        REQUIRE(state.landingImpulseMetersPerSecond > 1.5);
        REQUIRE(state.verticalVelocityMetersPerSecond > 0.0);
        REQUIRE(state.verticalVelocityMetersPerSecond <= 0.15 * state.landingImpulseMetersPerSecond + 1e-9);
        REQUIRE(std::abs(state.verticalVelocityMetersPerSecond - 0.12 * state.landingImpulseMetersPerSecond) < 1e-9);
      }
    }
    REQUIRE(hasLanded);
    for (int step = 0; step < 10; ++step) {
      state = sim::stepDrive(request);
      request.state = &state;
      REQUIRE_FALSE(state.isAirborne);
      REQUIRE(state.landingImpulseMetersPerSecond == 0.0);
      REQUIRE(std::abs(state.heightMeters - (-1.0)) < 1e-9);
    }
  }
}

TEST_CASE("F4 crest bump launches the car and caps ground-follow vertical speed", "[handling]") {
  const sim::DriveBody body = makeBody(sim::DrivenAxlesKind::Rear);
  sim::DrivingAssists assists;
  const std::vector<sim::TrackBump> bumps{{0.0, 3.0, 0.0, 3.0}};
  sim::TerrainGrid flat;
  const sim::GroundSampler bumpGround = [&bumps, &flat](const double xMeters, const double zMeters, const double headingRadians,
                                                        const double wheelbaseMeters) {
    return sim::groundHeightAtAxles(xMeters, zMeters, headingRadians, wheelbaseMeters, bumps, flat);
  };
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    sim::DriveState state;
    state.velocityZMetersPerSecond = 30.0;
    sim::DriveInput input;
    input.isThrottlePressed = true;
    sim::StepDriveRequest request;
    request.state = &state;
    request.input = input;
    request.body = &body;
    request.walls = &kNoWalls;
    request.drivingStyle = style;
    request.assists = assists;
    request.groundOf = &bumpGround;
    int airborneSteps = 0;
    double maxVv = 0.0;
    double maxGroundVv = 0.0;
    double maxHeight = -1e9;
    for (int step = 0; step < 240; ++step) {
      state = sim::stepDrive(request);
      request.state = &state;
      maxVv = std::max(maxVv, std::abs(state.verticalVelocityMetersPerSecond));
      maxHeight = std::max(maxHeight, state.heightMeters);
      if (state.isAirborne) {
        airborneSteps += 1;
      } else {
        maxGroundVv = std::max(maxGroundVv, std::abs(state.verticalVelocityMetersPerSecond));
      }
    }
    INFO("estilo=" << (style == sim::DrivingStyleKind::Arcade ? "arcade" : "simcade") << " passosAr=" << airborneSteps << " maxVv=" << maxVv
                   << " maxVvSolo=" << maxGroundVv << " alturaMax=" << maxHeight);
    REQUIRE(airborneSteps >= 6);
    REQUIRE(maxVv >= 1.5);
    REQUIRE(maxHeight <= 0.35);
    REQUIRE(maxGroundVv <= 1.5 + 1e-9);
  }
}

TEST_CASE("F4/F10 flat circuit autopilot stays grounded under 0.5 m/s vertical speed", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  REQUIRE(circuitResult.has_value());
  auto circuit = std::make_shared<world::CircuitDefinition>(std::move(*circuitResult));
  std::fill(circuit->terrain.heightsMeters.begin(), circuit->terrain.heightsMeters.end(), 0.0);
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
    REQUIRE(vehicleResult.has_value());
    session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)), circuit, style);
    int airborneSteps = 0;
    double maxGroundVv = 0.0;
    for (int step = 0; step < 120 * 10; ++step) {
      session.stepOnce(session.autopilotInput());
      const sim::DriveState& current = session.state();
      if (current.isAirborne) {
        airborneSteps += 1;
      } else {
        maxGroundVv = std::max(maxGroundVv, std::abs(current.verticalVelocityMetersPerSecond));
      }
    }
    INFO("estilo=" << (style == sim::DrivingStyleKind::Arcade ? "arcade" : "simcade") << " passosAr=" << airborneSteps
                   << " maxVvSolo=" << maxGroundVv);
    REQUIRE(airborneSteps == 0);
    REQUIRE(maxGroundVv <= 0.5);
  }
}

TEST_CASE("F10 bump caps ground vertical speed and smooths the visual height", "[handling]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  for (const sim::DrivingStyleKind style : {sim::DrivingStyleKind::Arcade, sim::DrivingStyleKind::Simcade}) {
    auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
    REQUIRE(vehicleResult.has_value());
    session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)), makeBumpCircuit(), style);
    double maxGroundVv = 0.0;
    double maxVisual = 0.0;
    double minVisual = 0.0;
    double previousVisual = 0.0;
    double maxVisualStep = 0.0;
    int bumpAirborneSteps = 0;
    for (int step = 0; step < 1500; ++step) {
      const double speed = sim::forwardSpeedOf(session.state());
      sim::DriveInput input;
      input.isThrottlePressed = speed < 30.0;
      input.isBrakePressed = speed > 32.0;
      session.stepOnce(input);
      const session::CarPose pose = session.carPose();
      const session::CameraPose camera = session.cameraPose(sim::CameraMode::Chase, sim::kPhysicsStepSeconds);
      const sim::BodyAttitude attitude = session.bodyAttitude();
      REQUIRE(std::isfinite(pose.positionMeters[1]));
      REQUIRE(std::isfinite(pose.groundHeightMeters));
      REQUIRE(std::isfinite(camera.positionMeters[1]));
      REQUIRE(std::isfinite(attitude.rollRadians));
      REQUIRE(std::isfinite(attitude.pitchRadians));
      const double visual = pose.groundHeightMeters;
      if (!session.state().isAirborne) {
        maxGroundVv = std::max(maxGroundVv, std::abs(session.state().verticalVelocityMetersPerSecond));
      }
      if (session.state().zMeters > 140.0 && session.state().zMeters < 200.0) {
        maxVisual = std::max(maxVisual, visual);
        minVisual = std::min(minVisual, visual);
        maxVisualStep = std::max(maxVisualStep, std::abs(visual - previousVisual));
        if (session.state().isAirborne) {
          bumpAirborneSteps += 1;
        }
      }
      previousVisual = visual;
      if (session.state().zMeters > 210.0) {
        break;
      }
    }
    INFO("estilo=" << (style == sim::DrivingStyleKind::Arcade ? "arcade" : "simcade") << " maxVvSolo=" << maxGroundVv << " passosArLombada="
                   << bumpAirborneSteps << " alturaVisualMax=" << maxVisual << " min=" << minVisual << " passoMax=" << maxVisualStep);
    REQUIRE(maxGroundVv <= 1.6);
    REQUIRE(bumpAirborneSteps >= 6);
    REQUIRE(maxVisual >= 0.06);
    REQUIRE(maxVisual <= 0.12);
    REQUIRE(minVisual >= -0.01);
    REQUIRE(std::isfinite(maxVisual));
    REQUIRE(maxVisualStep < 0.02);
  }
}
