#pragma once

#include <chrono>

#include "benchmark-assets.hpp"
#include "command-line.hpp"

namespace vehiclecraft::app {

// Runs the fixed-step headless benchmark (full autopilot lap per repetition) and emits the schema v1 JSON.
// Returns the process exit code (0 on success).
int runBenchmark(const CommandLineOptions& options, std::chrono::steady_clock::time_point processStart);

// Empties the C (`stdout`) and C++ (`std::cout`) buffers. `runBenchmark` calls it before restoring the
// saved stdout descriptor; the test calls it directly to prove the ordering (D-M1).
void flushStandardOutput();

} // namespace vehiclecraft::app
