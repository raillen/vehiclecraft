#include "sim/simulation.hpp"

#include <cstdio>
#include <cstdlib>
#include <cstring>

namespace {

constexpr long long defaultStepCount = 120;

bool parsePositiveInteger(const char* text, long long& value) {
  char* endPointer = nullptr;
  const long long parsed = std::strtoll(text, &endPointer, 10);
  if (parsed < 0 || endPointer == text || *endPointer != '\0') {
    return false;
  }
  value = parsed;
  return true;
}

} // namespace

// Headless loop over the simulation only: same core as the client, no
// window, no renderer, no platform SDK. Networking enters above this loop.
int main(int argc, char** argv) {
  long long stepCount = defaultStepCount;
  if (argc == 3 && argv[1][0] == '-' && argv[1][1] == '-' && std::strcmp(argv[1], "--steps") == 0) {
    if (!parsePositiveInteger(argv[2], stepCount)) {
      std::fprintf(stderr, "usage: game-server [--steps <count>]\n");
      return 2;
    }
  } else if (argc != 1) {
    std::fprintf(stderr, "usage: game-server [--steps <count>]\n");
    return 2;
  }

  game::simulation::SimulationState state;
  const game::simulation::SimulationInput fullThrottle{
    .longitudinal = 1.0, .steering = 0.0, .isHandbrakeEngaged = false};
  for (long long stepIndex = 0; stepIndex < stepCount; ++stepIndex) {
    state =
      game::simulation::stepSimulation(state, fullThrottle, game::simulation::fixedStepSeconds);
  }
  std::printf("server smoke: steps=%lld speed=%.17g m/s pos=(%.17g, %.17g)\n",
              stepCount,
              state.speedMetersPerSecond,
              state.positionMeters[0],
              state.positionMeters[1]);
  return 0;
}
