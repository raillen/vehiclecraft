#include "sim/simulation.hpp"

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include <bit>
#include <cstdint>

namespace {

game::simulation::SimulationState runSteps(long long stepCount, bool isHandbrakeEngaged) {
  game::simulation::SimulationState state;
  const game::simulation::SimulationInput input{
    .longitudinal = 1.0, .steering = 0.0, .isHandbrakeEngaged = isHandbrakeEngaged};
  for (long long stepIndex = 0; stepIndex < stepCount; ++stepIndex) {
    state = game::simulation::stepSimulation(state, input, game::simulation::fixedStepSeconds);
  }
  return state;
}

bool sameBits(const game::simulation::SimulationState& left,
              const game::simulation::SimulationState& right) {
  // Bitwise on purpose: equality of doubles would let -0.0 pass as 0.0.
  return std::bit_cast<std::uint64_t>(left.positionMeters[0]) ==
           std::bit_cast<std::uint64_t>(right.positionMeters[0]) &&
         std::bit_cast<std::uint64_t>(left.positionMeters[1]) ==
           std::bit_cast<std::uint64_t>(right.positionMeters[1]) &&
         std::bit_cast<std::uint64_t>(left.headingRadians) ==
           std::bit_cast<std::uint64_t>(right.headingRadians) &&
         std::bit_cast<std::uint64_t>(left.speedMetersPerSecond) ==
           std::bit_cast<std::uint64_t>(right.speedMetersPerSecond);
}

} // namespace

TEST_CASE("one full-throttle step matches the hand-checked value") {
  // Hand check: acceleration 6 m/s^2 for one step of 1/120 s from rest, so
  // speed = 6/120 = 0.05 m/s and, heading 0, z = 0.05/120 m, x stays 0.
  const game::simulation::SimulationState state = runSteps(1, false);
  REQUIRE(state.speedMetersPerSecond == Catch::Approx(0.05).margin(1e-12));
  REQUIRE(state.positionMeters[1] == Catch::Approx(0.05 / 120.0).margin(1e-12));
  REQUIRE(state.positionMeters[0] == 0.0);
  REQUIRE(state.headingRadians == 0.0);
}

TEST_CASE("same inputs give bit-identical state") {
  const game::simulation::SimulationState first = runSteps(240, false);
  const game::simulation::SimulationState second = runSteps(240, false);
  REQUIRE(sameBits(first, second));
}

TEST_CASE("full throttle for one second reaches the model limit") {
  // 120 steps at 6 m/s^2: speed is 6 m/s, up to floating-point summation.
  const game::simulation::SimulationState state = runSteps(120, false);
  REQUIRE(state.speedMetersPerSecond == Catch::Approx(6.0).margin(1e-9));
}

TEST_CASE("braking never drives the speed negative") {
  game::simulation::SimulationState state;
  state.speedMetersPerSecond = 3.0;
  const game::simulation::SimulationInput braking{
    .longitudinal = -1.0, .steering = 0.0, .isHandbrakeEngaged = false};
  for (int stepIndex = 0; stepIndex < 240; ++stepIndex) {
    state = game::simulation::stepSimulation(state, braking, game::simulation::fixedStepSeconds);
  }
  REQUIRE(state.speedMetersPerSecond == 0.0);
}
