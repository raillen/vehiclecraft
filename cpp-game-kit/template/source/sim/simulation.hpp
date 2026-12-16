#pragma once

namespace game::simulation {

// Fixed step of the simulation, in seconds (120 Hz). The clock lives outside
// the simulation; whoever drives the loop accumulates real time and calls
// stepSimulation() this many times per second.
inline constexpr double fixedStepSeconds = 1.0 / 120.0;

// Starter point-mass model. Real driving physics (tires, powertrain, drift
// profiles) enters as named parameters over this fixed step, with parity
// tests against observed behaviour. See the kit skill, physics-parity.md.
struct SimulationInput {
  // -1 (brake/reverse) to 1 (full throttle), normalized by the input layer.
  double longitudinal = 0.0;
  // -1 (right) to 1 (left), normalized by the input layer.
  double steering = 0.0;
  bool isHandbrakeEngaged = false;
};

// Complete vehicle state of the core. Plain values: the simulation step
// takes one by value and returns the next one.
struct SimulationState {
  double positionMeters[2] = {0.0, 0.0};
  double headingRadians = 0.0;
  double speedMetersPerSecond = 0.0;
};

[[nodiscard]] SimulationState
stepSimulation(const SimulationState& state, const SimulationInput& input, double stepSeconds);

} // namespace game::simulation
