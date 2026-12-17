#include "benchmark-measure.hpp"

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <numeric>

namespace vehiclecraft::app {
namespace {

using Clock = std::chrono::steady_clock;

constexpr double kFixedFrameSeconds = 1.0 / 60.0;
constexpr int kMaxBlankWarmupAttempts = 12;

double millisecondsBetween(const Clock::time_point start, const Clock::time_point end) {
  return std::chrono::duration<double, std::milli>(end - start).count();
}

void appendGpuSample(render::RenderEngine& renderEngine, FrameSamples& samples) {
  const auto timings = renderEngine.recentFrameTimings(8);
  const auto latest = std::max_element(timings.begin(), timings.end(),
                                       [](const render::FrameTimingSnapshot& first, const render::FrameTimingSnapshot& second) {
                                         return first.frameIdentifier < second.frameIdentifier;
                                       });
  if (latest == timings.end() ||
      (samples.lastGpuFrameIdentifier.has_value() && latest->frameIdentifier <= *samples.lastGpuFrameIdentifier)) {
    return;
  }
  samples.lastGpuFrameIdentifier = latest->frameIdentifier;
  if (latest->gpuFrameDurationNanoseconds > 0) {
    samples.gpuMilliseconds.push_back(static_cast<double>(latest->gpuFrameDurationNanoseconds) / 1.0e6);
  }
}

struct FramePhases {
  double submitSceneMilliseconds = 0.0;
  double uiMilliseconds = 0.0;
  double submitTailMilliseconds = 0.0;
};

FramePhases renderAndTimePhases(render::RenderEngine& renderEngine) {
  const auto submitStart = Clock::now();
  renderEngine.renderScene();
  const auto submitSceneEnd = Clock::now();
  const auto uiStart = Clock::now();
  renderEngine.renderUserInterface();
  const auto uiEnd = Clock::now();
  renderEngine.endFrame();
  const auto submitEnd = Clock::now();
  return FramePhases{millisecondsBetween(submitStart, submitSceneEnd), millisecondsBetween(uiStart, uiEnd),
                     millisecondsBetween(uiEnd, submitEnd)};
}

void measureFrame(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, const sim::CameraMode cameraMode,
                  FrameSamples& samples) {
  const auto latchStart = Clock::now();
  const auto simStart = Clock::now();
  const sim::DriveInput input = drivingSession.autopilotInput();
  drivingSession.stepOnce(input);
  drivingSession.stepOnce(input);
  const auto simEnd = Clock::now();
  const auto sessionStart = Clock::now();
  const double interpolation = drivingSession.interpolationFraction();
  renderEngine.applyCarPose(drivingSession.carPose(interpolation), drivingSession.vehicle());
  renderEngine.setCamera(drivingSession.cameraPose(cameraMode, kFixedFrameSeconds, interpolation, false));
  const auto sessionEnd = Clock::now();
  samples.simMilliseconds.push_back(millisecondsBetween(simStart, simEnd));
  samples.sessionMilliseconds.push_back(millisecondsBetween(sessionStart, sessionEnd));
  if (!renderEngine.beginFrame()) {
    // Skipped frames delay presentation: fold this attempt's wall time into the next drawn frame.
    recordFrameAttempt(millisecondsBetween(latchStart, Clock::now()), false, samples);
    return;
  }
  drivingSession.commitCameraFrame(cameraMode, kFixedFrameSeconds, interpolation, false);
  const FramePhases phases = renderAndTimePhases(renderEngine);
  renderEngine.flushAndWait();
  const auto latchEnd = Clock::now();
  recordFrameAttempt(millisecondsBetween(latchStart, latchEnd), true, samples);
  samples.visibleRenderables = renderEngine.visibleRenderableCount();
  samples.uiMilliseconds.push_back(phases.uiMilliseconds);
  samples.submitMilliseconds.push_back(phases.submitSceneMilliseconds + phases.submitTailMilliseconds);
  appendGpuSample(renderEngine, samples);
}

} // namespace

LoadAverage readLoadAverage() {
  std::ifstream input("/proc/loadavg");
  double oneMinute = 0.0;
  if (input >> oneMinute) {
    return LoadAverage{oneMinute};
  }
  return LoadAverage{};
}

double roundMetric(const double value) {
  return std::round(value * 10000.0) / 10000.0;
}

double percentileOf(const std::vector<double>& samples, const double percentile) {
  if (samples.empty()) {
    return 0.0;
  }
  std::vector<double> sorted = samples;
  std::sort(sorted.begin(), sorted.end());
  const double rank = std::ceil(percentile / 100.0 * static_cast<double>(sorted.size()));
  const std::size_t index = std::min(sorted.size() - 1, static_cast<std::size_t>(std::max(1.0, rank)) - 1);
  return sorted[index];
}

double medianOf(std::vector<double> values) {
  if (values.empty()) {
    return 0.0;
  }
  std::sort(values.begin(), values.end());
  const std::size_t middle = values.size() / 2;
  return values.size() % 2 == 0 ? (values[middle - 1] + values[middle]) / 2.0 : values[middle];
}

FrameSummary summarizeFrames(const std::vector<double>& samples) {
  FrameSummary summary;
  if (samples.empty()) {
    return summary;
  }
  const double sum = std::accumulate(samples.begin(), samples.end(), 0.0);
  summary.p50 = percentileOf(samples, 50.0);
  summary.p95 = percentileOf(samples, 95.0);
  summary.p99 = percentileOf(samples, 99.0);
  summary.max = *std::max_element(samples.begin(), samples.end());
  summary.mean = sum / static_cast<double>(samples.size());
  return summary;
}

TwoPercentiles summarizeTwo(const std::vector<double>& samples) {
  if (samples.empty()) {
    return TwoPercentiles{};
  }
  return TwoPercentiles{true, percentileOf(samples, 50.0), percentileOf(samples, 99.0)};
}

void recordFrameAttempt(const double elapsedMilliseconds, const bool isDrawn, FrameSamples& samples) {
  if (!isDrawn) {
    samples.skippedFrameCount += 1;
    samples.pendingSkippedMilliseconds += elapsedMilliseconds;
    return;
  }
  samples.frameMilliseconds.push_back(elapsedMilliseconds + samples.pendingSkippedMilliseconds);
  samples.pendingSkippedMilliseconds = 0.0;
  samples.frameCount += 1;
}

void finalizePendingSkippedMilliseconds(FrameSamples& samples) {
  if (samples.pendingSkippedMilliseconds > 0.0 && !samples.frameMilliseconds.empty()) {
    samples.frameMilliseconds.back() += samples.pendingSkippedMilliseconds;
    samples.pendingSkippedMilliseconds = 0.0;
  }
}

bool isBlankOrUniformFrame(const std::vector<uint8_t>& rgbaPixels) {
  if (rgbaPixels.size() < 8 || rgbaPixels.size() % 4 != 0) {
    return true;
  }
  constexpr int kUniformChannelTolerance = 4;
  const std::array<int, 3> referenceRgb{rgbaPixels[0], rgbaPixels[1], rgbaPixels[2]};
  for (std::size_t offset = 4; offset < rgbaPixels.size(); offset += 4) {
    for (std::size_t channel = 0; channel < 3; ++channel) {
      const int delta = std::abs(static_cast<int>(rgbaPixels[offset + channel]) - referenceRgb[channel]);
      if (delta > kUniformChannelTolerance) {
        return false;
      }
    }
  }
  return true;
}

bool warmUpWithBlankRetry(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, const sim::CameraMode cameraMode) {
  for (int attempt = 0; attempt < kMaxBlankWarmupAttempts; ++attempt) {
    renderEngine.applyCarPose(drivingSession.carPose(1.0), drivingSession.vehicle());
    renderEngine.setCamera(drivingSession.cameraPose(cameraMode, kFixedFrameSeconds, 1.0, false));
    if (!renderEngine.beginFrame()) {
      continue;
    }
    drivingSession.commitCameraFrame(cameraMode, kFixedFrameSeconds, 1.0, false);
    renderEngine.renderScene();
    renderEngine.renderUserInterface();
    const std::vector<uint8_t> pixels = renderEngine.endFrameAndReadPixelsRgba();
    if (!isBlankOrUniformFrame(pixels)) {
      return true;
    }
  }
  return false;
}

FrameSamples runBenchmarkLap(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, const sim::CameraMode cameraMode,
                             const Clock::time_point processStart) {
  FrameSamples samples;
  bool awaitingFirstFrame = true;
  while (!drivingSession.lastLapTimeSeconds().has_value() && drivingSession.simulationTimeSeconds() <= kMaximumLapSeconds) {
    measureFrame(renderEngine, drivingSession, cameraMode, samples);
    if (awaitingFirstFrame && samples.frameCount > 0) {
      samples.loadingMilliseconds = millisecondsBetween(processStart, Clock::now());
      awaitingFirstFrame = false;
    }
  }
  finalizePendingSkippedMilliseconds(samples);
  samples.isLapComplete = drivingSession.lastLapTimeSeconds().has_value();
  return samples;
}

} // namespace vehiclecraft::app
