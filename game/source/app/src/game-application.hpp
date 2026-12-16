#pragma once

#include <chrono>

#include "command-line.hpp"
#include "vehiclecraft/platform/platform-services.hpp"
#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {

// Runs the game: interactive window by default, headless capture/autopilot with the matching flags.
// Returns the process exit code (0 on a clean run).
int runGameApplication(const CommandLineOptions& options, std::chrono::steady_clock::time_point processStart);

} // namespace vehiclecraft::app
