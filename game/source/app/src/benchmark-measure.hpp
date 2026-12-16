#pragma once

#include <chrono>
#include <cstdint>
#include <filesystem>
#include <vector>

#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"

namespace vehiclecraft::app {

struct LoadAverage {
  double oneMinute = 0.0;
};

struct FrameSamples {
  std::vector<double> frameMilliseconds;
  std::vector<double> simMilliseconds;
  std::vector<double> sessionMilliseconds;
  std::vector<double> submitMilliseconds;
  std::vector<double> uiMilliseconds;
  std::vector<double> gpuMilliseconds;
  uint64_t frameCount = 0;
  double loadingMilliseconds = 0.0;
};

struct FrameSummary {
  double p50 = 0.0;
  double p95 = 0.0;
  double p99 = 0.0;
  double max = 0.0;
  double mean = 0.0;
};

struct TwoPercentiles {
  bool valid = false;
  double p50 = 0.0;
  double p99 = 0.0;
};

LoadAverage readLoadAverage();
double roundMetric(double value);
double percentileOf(const std::vector<double>& samples, double percentile);
double medianOf(std::vector<double> values);
FrameSummary summarizeFrames(const std::vector<double>& samples);
TwoPercentiles summarizeTwo(const std::vector<double>& samples);

// Renders warm-up frames and verifies the offscreen framebuffer is not blank (retries up to 12 times).
bool warmUpWithBlankRetry(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, sim::CameraMode cameraMode);
// Runs one fixed-step autopilot lap (two 120 Hz steps per 1/60 s frame) and collects frame samples.
FrameSamples runBenchmarkLap(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, sim::CameraMode cameraMode,
                             std::chrono::steady_clock::time_point processStart);

} // namespace vehiclecraft::app
