#include "benchmark.hpp"

#include <chrono>
#include <cstdio>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

#include <unistd.h>

#include <nlohmann/json.hpp>

#include "benchmark-measure.hpp"
#include "benchmark-report.hpp"
#include "build-info.hpp"
#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {
namespace {

using json = nlohmann::json;

// Provisional B-03 mitigation until J05 defines presets: benchmark runs Performance (no expensive MSAA/AO/Bloom/3-cascade/blur)
// while keeping schema v1 `"preset": "padrao"` and recording `"preset_visual": "desempenho"`.
constexpr settings::VisualQualityPreset kBenchmarkVisualPreset = settings::VisualQualityPreset::Performance;

struct LoadedContracts {
  std::shared_ptr<const world::CircuitDefinition> circuit;
  world::VehicleDefinition vehicle;
  std::string carIdentifier;
};

struct BenchmarkScene {
  std::shared_ptr<const world::CircuitDefinition> circuit;
  std::unique_ptr<render::RenderEngine> renderEngine;
  std::unique_ptr<session::DrivingSession> drivingSession;
  std::string carIdentifier;
  sim::DrivingStyleKind style = sim::DrivingStyleKind::Arcade;
  sim::CameraMode cameraMode = sim::CameraMode::Chase;
};

struct BenchmarkResolution {
  int widthPixels = 0;
  int heightPixels = 0;
};

struct BenchmarkMeasurements {
  render::RenderCounters counters;
  BenchmarkRepetitionSeries series;
};

std::expected<LoadedContracts, std::string> loadBenchmarkContracts(const CommandLineOptions& options,
                                                                   const std::filesystem::path& generatedDirectory) {
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  if (!circuitResult) {
    return std::unexpected("circuito inválido: " + circuitResult.error().message);
  }
  auto carResult = options.carIdentifier.has_value() ? std::expected<std::string, std::string>(*options.carIdentifier)
                                                     : findDefaultCarIdentifier(generatedDirectory);
  if (!carResult) {
    return std::unexpected(carResult.error());
  }
  auto vehiclePathResult = findVehicleContractPath(generatedDirectory, *carResult);
  if (!vehiclePathResult) {
    return std::unexpected(vehiclePathResult.error());
  }
  auto vehicleResult = world::loadVehicleContractFile(*vehiclePathResult);
  if (!vehicleResult) {
    return std::unexpected("veículo inválido: " + vehicleResult.error().message);
  }
  return LoadedContracts{std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult)), std::move(*vehicleResult),
                         *carResult};
}

std::expected<std::unique_ptr<render::RenderEngine>, std::string> createBenchmarkEngine(const CommandLineOptions& options,
                                                                                        const uint32_t widthPixels,
                                                                                        const uint32_t heightPixels,
                                                                                        const std::filesystem::path& materialsDirectory) {
  render::RenderEngineOptions engineOptions;
  engineOptions.backend =
      options.backend == GraphicsBackendChoice::OpenGL ? render::GraphicsBackendKind::OpenGL : render::GraphicsBackendKind::Vulkan;
  engineOptions.widthPixels = widthPixels;
  engineOptions.heightPixels = heightPixels;
  engineOptions.nativeWindowHandle = 0;
  engineOptions.materialsDirectory = materialsDirectory;
  engineOptions.featureLevel = options.featureLevel;
  auto engineResult = render::RenderEngine::create(engineOptions);
  if (!engineResult) {
    return std::unexpected("motor gráfico: " + engineResult.error());
  }
  // Provisional B-03 mitigation until J05 defines presets: benchmark applies kBenchmarkVisualPreset (Performance)
  // while keeping schema v1 `"preset": "padrao"`, preserving the interactive Qualidade default.
  (*engineResult)->applyVisualSettings(settings::visualSettingsForPreset(kBenchmarkVisualPreset));
  return std::move(*engineResult);
}

std::expected<BenchmarkScene, std::string> loadBenchmarkScene(const CommandLineOptions& options, const uint32_t widthPixels,
                                                              const uint32_t heightPixels, const std::filesystem::path& generatedDirectory,
                                                              const std::filesystem::path& materialsDirectory) {
  auto contracts = loadBenchmarkContracts(options, generatedDirectory);
  if (!contracts) {
    return std::unexpected(contracts.error());
  }
  auto engineResult = createBenchmarkEngine(options, widthPixels, heightPixels, materialsDirectory);
  if (!engineResult) {
    return std::unexpected(engineResult.error());
  }
  BenchmarkScene scene;
  scene.circuit = contracts->circuit;
  scene.carIdentifier = contracts->carIdentifier;
  scene.style = options.drivingStyle.value_or(sim::DrivingStyleKind::Arcade);
  scene.cameraMode = options.cameraMode.value_or(sim::CameraMode::Chase);
  scene.renderEngine = std::move(*engineResult);
  scene.renderEngine->setCircuitScene(*scene.circuit);
  auto loadResult = scene.renderEngine->loadCarFromGlbFile(generatedDirectory / contracts->vehicle.glbFileName);
  if (!loadResult) {
    return std::unexpected("não foi possível carregar o carro " + scene.carIdentifier + ": " + loadResult.error());
  }
  auto vehicleDefinition = std::make_unique<world::VehicleDefinition>(std::move(contracts->vehicle));
  scene.drivingSession = std::make_unique<session::DrivingSession>(std::move(vehicleDefinition), scene.circuit, scene.style);
  return scene;
}

std::expected<BenchmarkRepetitionSeries, std::string> runRepetitions(BenchmarkScene& scene, const int repeatCount,
                                                                     const std::chrono::steady_clock::time_point processStart) {
  BenchmarkRepetitionSeries series;
  std::vector<double> p99Samples;
  for (int repetitionIndex = 0; repetitionIndex < repeatCount; ++repetitionIndex) {
    const LoadAverage loadStart = readLoadAverage();
    scene.drivingSession->resetToStart();
    const FrameSamples samples = runBenchmarkLap(*scene.renderEngine, *scene.drivingSession, scene.cameraMode, processStart);
    const LoadAverage loadEnd = readLoadAverage();
    if (const auto lapCheck = validateLapCompletion(samples, scene.drivingSession->simulationTimeSeconds()); !lapCheck) {
      return std::unexpected(lapCheck.error());
    }
    if (isLoadAboveLimit(loadStart, loadEnd)) {
      series.isLoadAcceptable = false;
      std::fprintf(stderr,
                   "Benchmark: aviso: load average acima do limite %.1f nesta repetição (início %.2f, fim %.2f); repetição marcada com "
                   "carga_alta.\n",
                   kMaximumAcceptableLoadAverage, loadStart.oneMinute, loadEnd.oneMinute);
    }
    if (repetitionIndex == 0) {
      series.loadingMilliseconds = samples.loadingMilliseconds;
    }
    p99Samples.push_back(percentileOf(samples.frameMilliseconds, 99.0));
    series.repetitions.push_back(repetitionJson(samples, loadStart, loadEnd));
  }
  series.p99MedianMilliseconds = medianOf(p99Samples);
  return series;
}

std::expected<BenchmarkResolution, std::string> resolveBenchmarkResolution(const CommandLineOptions& options) {
  const int widthPixels = options.windowSizePixels ? options.windowSizePixels->first : 1280;
  const int heightPixels = options.windowSizePixels ? options.windowSizePixels->second : 720;
  if (widthPixels <= 0 || heightPixels <= 0) {
    return std::unexpected("resolução inválida para o benchmark: " + std::to_string(widthPixels) + "x" + std::to_string(heightPixels));
  }
  return BenchmarkResolution{widthPixels, heightPixels};
}

struct BenchmarkPrerequisites {
  BuildInfo build;
  BenchmarkResolution resolution;
};

std::expected<BenchmarkPrerequisites, std::string> validateBenchmarkPrerequisites(const CommandLineOptions& options) {
  const BuildInfo build = buildInfo();
  if (isUnoptimizedBuild(build)) {
    return std::unexpected("o benchmark exige um build otimizado (atual: " + build.type + ", otimização " + build.optimization +
                           "). Use `cmake --preset release && cmake --build --preset release`");
  }
  if (const auto outputCheck = validateBenchmarkOutputPath(options.benchmarkOutputPath); !outputCheck) {
    return std::unexpected(outputCheck.error());
  }
  const auto resolution = resolveBenchmarkResolution(options);
  if (!resolution) {
    return std::unexpected(resolution.error());
  }
  return BenchmarkPrerequisites{build, *resolution};
}

std::expected<BenchmarkMeasurements, std::string> measureBenchmarkScene(BenchmarkScene& scene, const CommandLineOptions& options,
                                                                        const std::chrono::steady_clock::time_point processStart) {
  if (!warmUpWithBlankRetry(*scene.renderEngine, *scene.drivingSession, scene.cameraMode)) {
    const std::string backend = options.backend == GraphicsBackendChoice::OpenGL ? "opengl" : "vulkan";
    return std::unexpected("o benchmark detectou quadro em branco no backend " + backend +
                           " (offscreen). Limite conhecido do OpenGL offscreen; tente novamente ou use --backend vulkan");
  }
  const render::RenderCounters counters = scene.renderEngine->renderCounters();
  auto seriesResult = runRepetitions(scene, options.benchmarkRepeats, processStart);
  if (!seriesResult) {
    return std::unexpected(seriesResult.error());
  }
  return BenchmarkMeasurements{counters, std::move(*seriesResult)};
}

std::expected<json, std::string> buildBenchmarkDocument(const CommandLineOptions& options,
                                                        const std::chrono::steady_clock::time_point processStart) {
  const auto prerequisites = validateBenchmarkPrerequisites(options);
  if (!prerequisites) {
    return std::unexpected(prerequisites.error());
  }
  const auto generatedResult = findGeneratedDirectoryForBenchmark();
  if (!generatedResult) {
    return std::unexpected(generatedResult.error());
  }
  const auto materialsResult = findMaterialsDirectoryForBenchmark();
  if (!materialsResult) {
    return std::unexpected(materialsResult.error());
  }
  auto sceneResult = loadBenchmarkScene(options, static_cast<uint32_t>(prerequisites->resolution.widthPixels),
                                        static_cast<uint32_t>(prerequisites->resolution.heightPixels), *generatedResult, *materialsResult);
  if (!sceneResult) {
    return std::unexpected(sceneResult.error());
  }
  auto measurements = measureBenchmarkScene(*sceneResult, options, processStart);
  if (!measurements) {
    return std::unexpected(measurements.error());
  }
  const BenchmarkReportMetadata metadata{prerequisites->build,
                                         sceneResult->carIdentifier,
                                         sceneResult->style,
                                         options.backend,
                                         sceneResult->renderEngine->activeFeatureLevel(),
                                         prerequisites->resolution.widthPixels,
                                         prerequisites->resolution.heightPixels,
                                         options.benchmarkRepeats,
                                         kBenchmarkVisualPreset};
  return buildBenchmarkJson(metadata, measurements->counters, measurements->series);
}

} // namespace

void flushStandardOutput() {
  std::fflush(stdout);
  std::cout.flush();
}

int runBenchmark(const CommandLineOptions& options, const std::chrono::steady_clock::time_point processStart) {
  // Filament writes its startup log to stdout; keep stdout reserved for the JSON when no --benchmark-out is given.
  const int savedStdout = ::dup(STDOUT_FILENO);
  if (savedStdout >= 0) {
    ::dup2(STDERR_FILENO, STDOUT_FILENO);
  }
  auto documentResult = buildBenchmarkDocument(options, processStart);
  // Flush both C and C++ streams before restoring stdout, or Filament's buffered log leaks into the JSON.
  flushStandardOutput();
  if (savedStdout >= 0) {
    ::dup2(savedStdout, STDOUT_FILENO);
    ::close(savedStdout);
  }
  if (!documentResult) {
    std::fprintf(stderr, "Benchmark: %s\n", documentResult.error().c_str());
    return 1;
  }
  return writeBenchmarkDocument(options.benchmarkOutputPath, *documentResult);
}

} // namespace vehiclecraft::app
