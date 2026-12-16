#include "benchmark-measure.hpp"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <fstream>

namespace vehiclecraft::app {
namespace {

using Clock = std::chrono::steady_clock;

constexpr double kFixedFrameSeconds = 1.0 / 60.0;
constexpr double kMaximumLapSeconds = 300.0;
constexpr int kMaxBlankWarmupAttempts = 12;

double millisecondsBetween(const Clock::time_point start, const Clock::time_point end) {
  return std::chrono::duration<double, std::milli>(end - start).count();
}

void appendGpuSample(render::RenderEngine& renderEngine, FrameSamples& samples) {
  const auto timings = renderEngine.recentFrameTimings(8);
  const render::FrameTimingSnapshot* latest = nullptr;
  for (const render::FrameTimingSnapshot& timing : timings) {
    if (latest == nullptr || timing.frameIdentifier > latest->frameIdentifier) {
      latest = &timing;
    }
  }
  if (latest != nullptr && latest->gpuFrameDurationNanoseconds > 0) {
    samples.gpuMilliseconds.push_back(static_cast<double>(latest->gpuFrameDurationNanoseconds) / 1.0e6);
  }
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
  drivingSession.advanceOrbitCamera(kFixedFrameSeconds);
  renderEngine.setCamera(drivingSession.cameraPose(cameraMode, kFixedFrameSeconds, interpolation));
  const auto sessionEnd = Clock::now();
  if (!renderEngine.beginFrame()) {
    return;
  }
  const auto submitStart = Clock::now();
  renderEngine.renderScene();
  const auto submitSceneEnd = Clock::now();
  const auto uiStart = Clock::now();
  renderEngine.renderUserInterface();
  const auto uiEnd = Clock::now();
  renderEngine.endFrame();
  const auto submitEnd = Clock::now();
  renderEngine.flushAndWait();
  const auto latchEnd = Clock::now();
  samples.frameMilliseconds.push_back(millisecondsBetween(latchStart, latchEnd));
  samples.simMilliseconds.push_back(millisecondsBetween(simStart, simEnd));
  samples.sessionMilliseconds.push_back(millisecondsBetween(sessionStart, sessionEnd));
  samples.uiMilliseconds.push_back(millisecondsBetween(uiStart, uiEnd));
  samples.submitMilliseconds.push_back(millisecondsBetween(submitStart, submitSceneEnd) + millisecondsBetween(uiEnd, submitEnd));
  appendGpuSample(renderEngine, samples);
  samples.frameCount += 1;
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
  double sum = 0.0;
  for (const double value : samples) {
    sum += value;
  }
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

bool warmUpWithBlankRetry(render::RenderEngine& renderEngine, session::DrivingSession& drivingSession, const sim::CameraMode cameraMode) {
  for (int attempt = 0; attempt < kMaxBlankWarmupAttempts; ++attempt) {
    renderEngine.applyCarPose(drivingSession.carPose(1.0), drivingSession.vehicle());
    drivingSession.advanceOrbitCamera(kFixedFrameSeconds);
    renderEngine.setCamera(drivingSession.cameraPose(cameraMode, kFixedFrameSeconds, 1.0));
    if (!renderEngine.beginFrame()) {
      continue;
    }
    renderEngine.renderScene();
    renderEngine.renderUserInterface();
    const std::vector<uint8_t> pixels = renderEngine.endFrameAndReadPixelsRgba();
    if (std::any_of(pixels.begin(), pixels.end(), [](const uint8_t byte) { return byte != 0; })) {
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
  return samples;
}

} // namespace vehiclecraft::app
