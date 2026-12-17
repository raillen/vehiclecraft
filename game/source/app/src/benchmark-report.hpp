#pragma once

#include <expected>
#include <filesystem>
#include <optional>
#include <string>

#include <nlohmann/json.hpp>

#include "benchmark-measure.hpp"
#include "build-info.hpp"
#include "command-line.hpp"
#include "vehiclecraft/render/render-counters.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"

namespace vehiclecraft::app {

struct BenchmarkReportMetadata {
  BuildInfo build;
  std::string carIdentifier;
  sim::DrivingStyleKind style = sim::DrivingStyleKind::Arcade;
  GraphicsBackendChoice backend = GraphicsBackendChoice::Vulkan;
  int featureLevel = 0;
  int widthPixels = 0;
  int heightPixels = 0;
  int repeatCount = 0;
  settings::VisualQualityPreset visualPreset = settings::VisualQualityPreset::Performance;
};

struct BenchmarkRepetitionSeries {
  nlohmann::json repetitions = nlohmann::json::array();
  double p99MedianMilliseconds = 0.0;
  double loadingMilliseconds = 0.0;
  bool isLoadAcceptable = true;
};

bool isLoadAboveLimit(LoadAverage loadStart, LoadAverage loadEnd);
std::expected<void, std::string> validateLapCompletion(const FrameSamples& samples, double simulatedSeconds);
nlohmann::json countersJson(const render::RenderCounters& counters);
nlohmann::json repetitionJson(const FrameSamples& samples, LoadAverage loadStart, LoadAverage loadEnd);
nlohmann::json buildBenchmarkJson(const BenchmarkReportMetadata& metadata, const render::RenderCounters& counters,
                                  const BenchmarkRepetitionSeries& series);
std::expected<void, std::string> validateBenchmarkOutputPath(const std::optional<std::filesystem::path>& outputPath);
int writeBenchmarkDocument(const std::optional<std::filesystem::path>& outputPath, const nlohmann::json& document);

} // namespace vehiclecraft::app
