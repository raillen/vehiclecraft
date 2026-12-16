#pragma once

#include <chrono>
#include <filesystem>

#include "benchmark-assets.hpp"
#include "command-line.hpp"

namespace vehiclecraft::app {

// Runs the fixed-step headless benchmark (full autopilot lap per repetition) and emits the schema v1 JSON.
// Returns the process exit code (0 on success).
int runBenchmark(const CommandLineOptions& options, std::chrono::steady_clock::time_point processStart);

} // namespace vehiclecraft::app
