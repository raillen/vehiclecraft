#pragma once

#include <chrono>
#include <cstdint>
#include <optional>
#include <vector>

#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"

namespace vehiclecraft::app {

// Load average (1 min) above which measured frame times are contaminated by host background work.
// On a quiet 12-thread host free load sits around 0.7-1.15, so > 1.2 flags noisy runs.
inline constexpr double kMaximumAcceptableLoadAverage = 1.2;
// The autopilot lap must close within this much simulated time; a partial lap is a failure.
inline constexpr double kMaximumLapSeconds = 300.0;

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
  // Frames Filament's pacing refused to draw. Their wall time accumulates into pendingSkippedMilliseconds
  // and is charged to the next drawn frame so skipped frames count as stutter rather than short samples.
  uint64_t skippedFrameCount = 0;
  double pendingSkippedMilliseconds = 0.0;
  // Last GPU frame identifier already sampled, so a stale history entry is never counted twice.
  std::optional<uint32_t> lastGpuFrameIdentifier;
  // Visible renderables in the last drawn frame; -1 when Filament has no cached value.
  int visibleRenderables = -1;
  bool isLapComplete = false;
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

// Records one frame attempt: skipped attempts accumulate into pendingSkippedMilliseconds and are
// folded into the next drawn frame so frameMilliseconds reflects the true presentation stutter.
void recordFrameAttempt(double elapsedMilliseconds, bool isDrawn, FrameSamples& samples);
void finalizePendingSkippedMilliseconds(FrameSamples& samples);
// Returns true when an RGBA8 framebuffer is empty or spatially uniform within dithering tolerance
// (for example, only the solid clear color without any rendered scene contrast).
bool isBlankOrUniformFrame(const std::vector<uint8_t>& rgbaPixels);

// Renders warm-up frames and verifies the offscreen framebuffer is not blank (retries up to 12 times).
bool warmUpWithBlankRetry(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, sim::CameraMode cameraMode);
// Runs one fixed-step autopilot lap (two 120 Hz steps per 1/60 s frame) and collects frame samples.
FrameSamples runBenchmarkLap(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, sim::CameraMode cameraMode,
                             std::chrono::steady_clock::time_point processStart);

} // namespace vehiclecraft::app
