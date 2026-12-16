#include "benchmark.hpp"

#include <chrono>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <memory>
#include <string>
#include <vector>

#include <unistd.h>

#include <nlohmann/json.hpp>

#include "benchmark-measure.hpp"
#include "build-info.hpp"
#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {
namespace {

using json = nlohmann::json;

json frameSummaryJson(const std::vector<double>& samples) {
  const FrameSummary summary = summarizeFrames(samples);
  return json{{"p50", roundMetric(summary.p50)},
              {"p95", roundMetric(summary.p95)},
              {"p99", roundMetric(summary.p99)},
              {"max", roundMetric(summary.max)},
              {"media", roundMetric(summary.mean)}};
}

json timingJson(const std::vector<double>& samples) {
  const TwoPercentiles summary = summarizeTwo(samples);
  if (!summary.valid) {
    return json{{"p50", nullptr}, {"p99", nullptr}};
  }
  return json{{"p50", roundMetric(summary.p50)}, {"p99", roundMetric(summary.p99)}};
}

json countersJson(const render::RenderCounters& counters) {
  const auto method = [](const render::CounterMetric& metric) { return render::counterMethodName(metric.method); };
  return json{{"draw_calls", static_cast<uint64_t>(std::llround(counters.drawCalls.value))},
              {"triangulos", static_cast<uint64_t>(std::llround(counters.triangles.value))},
              {"textura_mb", roundMetric(counters.textureMegabytes.value)},
              {"buffers_mb", roundMetric(counters.bufferMegabytes.value)},
              {"passes_sombra", static_cast<uint64_t>(std::llround(counters.shadowPasses.value))},
              {"materiais", static_cast<uint64_t>(std::llround(counters.materials.value))},
              {"instancias_material", static_cast<uint64_t>(std::llround(counters.materialInstances.value))},
              {"metodo",
               {{"draw_calls", method(counters.drawCalls)},
                {"triangulos", method(counters.triangles)},
                {"textura_mb", method(counters.textureMegabytes)},
                {"buffers_mb", method(counters.bufferMegabytes)},
                {"passes_sombra", method(counters.shadowPasses)},
                {"materiais", method(counters.materials)},
                {"instancias_material", method(counters.materialInstances)}}}};
}

json repetitionJson(const FrameSamples& samples, const LoadAverage loadStart, const LoadAverage loadEnd) {
  return json{{"load_average", {roundMetric(loadStart.oneMinute), roundMetric(loadEnd.oneMinute)}},
              {"quadros", samples.frameCount},
              {"quadro_ms", frameSummaryJson(samples.frameMilliseconds)},
              {"cpu_ms",
               {{"sim", timingJson(samples.simMilliseconds)},
                {"sessao", timingJson(samples.sessionMilliseconds)},
                {"render_submissao", timingJson(samples.submitMilliseconds)},
                {"ui", timingJson(samples.uiMilliseconds)}}},
              {"gpu_ms", timingJson(samples.gpuMilliseconds)},
              {"vsyncs_perdidos", nullptr}};
}

std::string backendName(const GraphicsBackendChoice backend) {
  return backend == GraphicsBackendChoice::OpenGL ? "opengl" : "vulkan";
}

std::string styleName(const sim::DrivingStyleKind style) {
  return style == sim::DrivingStyleKind::Simcade ? "simcade" : "arcade";
}

std::expected<std::string, std::string> resolveCarIdentifier(const CommandLineOptions& options,
                                                             const std::filesystem::path& generatedDirectory) {
  if (options.carIdentifier.has_value()) {
    return *options.carIdentifier;
  }
  std::string smallest;
  std::error_code error;
  for (const std::filesystem::directory_entry& entry : std::filesystem::directory_iterator(generatedDirectory, error)) {
    const std::string fileName = entry.path().filename().string();
    if (entry.path().extension() != ".json" || fileName.size() < 13 || fileName.substr(fileName.size() - 13) != ".vehicle.json") {
      continue;
    }
    auto vehicle = world::loadVehicleContractFile(entry.path());
    if (vehicle && (smallest.empty() || vehicle->identifier < smallest)) {
      smallest = vehicle->identifier;
    }
  }
  if (smallest.empty()) {
    return std::unexpected(std::string("nenhum carro exportado encontrado; rode `npm run game:assets`"));
  }
  return smallest;
}

struct BenchmarkScene {
  std::shared_ptr<const world::CircuitDefinition> circuit;
  std::unique_ptr<render::RenderEngine> renderEngine;
  std::unique_ptr<session::DrivingSession> drivingSession;
  std::string carIdentifier;
  sim::DrivingStyleKind style = sim::DrivingStyleKind::Arcade;
  sim::CameraMode cameraMode = sim::CameraMode::Chase;
};

std::expected<BenchmarkScene, std::string> loadBenchmarkScene(const CommandLineOptions& options, const uint32_t widthPixels,
                                                              const uint32_t heightPixels, const std::filesystem::path& generatedDirectory,
                                                              const std::filesystem::path& materialsDirectory) {
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  if (!circuitResult) {
    return std::unexpected("circuito inválido: " + circuitResult.error().message);
  }
  auto carResult = resolveCarIdentifier(options, generatedDirectory);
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
  BenchmarkScene scene;
  scene.circuit = std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult));
  scene.carIdentifier = *carResult;
  scene.style = options.drivingStyle.value_or(sim::DrivingStyleKind::Arcade);
  scene.cameraMode = options.cameraMode.value_or(sim::CameraMode::Chase);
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
  scene.renderEngine = std::move(*engineResult);
  scene.renderEngine->setCircuitScene(*scene.circuit);
  auto loadResult = scene.renderEngine->loadCarFromGlbFile(generatedDirectory / vehicleResult->glbFileName);
  if (!loadResult) {
    return std::unexpected("não foi possível carregar o carro " + scene.carIdentifier + ": " + loadResult.error());
  }
  auto vehicleDefinition = std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult));
  scene.drivingSession = std::make_unique<session::DrivingSession>(std::move(vehicleDefinition), scene.circuit, scene.style);
  return scene;
}

std::expected<json, std::string> runRepetitions(BenchmarkScene& scene, const int repeatCount,
                                                const std::chrono::steady_clock::time_point processStart) {
  json repetitions = json::array();
  std::vector<double> p99Samples;
  double loadingMilliseconds = 0.0;
  for (int repetitionIndex = 0; repetitionIndex < repeatCount; ++repetitionIndex) {
    const LoadAverage loadStart = readLoadAverage();
    scene.drivingSession->resetToStart();
    const FrameSamples samples = runBenchmarkLap(*scene.renderEngine, *scene.drivingSession, scene.cameraMode, processStart);
    const LoadAverage loadEnd = readLoadAverage();
    if (samples.frameCount == 0) {
      return std::unexpected(std::string("o benchmark não completou nenhuma volta dentro de 300 s de simulação"));
    }
    if (repetitionIndex == 0) {
      loadingMilliseconds = samples.loadingMilliseconds;
    }
    p99Samples.push_back(percentileOf(samples.frameMilliseconds, 99.0));
    repetitions.push_back(repetitionJson(samples, loadStart, loadEnd));
  }
  return json{{"repeticoes", repetitions},
              {"p99_mediana", roundMetric(medianOf(p99Samples))},
              {"carregamento_ms", roundMetric(loadingMilliseconds)}};
}

std::expected<json, std::string> buildBenchmarkDocument(const CommandLineOptions& options,
                                                        const std::chrono::steady_clock::time_point processStart) {
  const BuildInfo build = buildInfo();
  if (isUnoptimizedBuild(build)) {
    return std::unexpected("o benchmark exige um build otimizado (atual: " + build.type + ", otimização " + build.optimization +
                           "). Use `cmake --preset release && cmake --build --preset release`");
  }
  const int widthPixels = options.windowSizePixels ? options.windowSizePixels->first : 1280;
  const int heightPixels = options.windowSizePixels ? options.windowSizePixels->second : 720;
  if (widthPixels <= 0 || heightPixels <= 0) {
    return std::unexpected("resolução inválida para o benchmark: " + std::to_string(widthPixels) + "x" + std::to_string(heightPixels));
  }
  auto generatedResult = findGeneratedDirectoryForBenchmark();
  if (!generatedResult) {
    return std::unexpected(generatedResult.error());
  }
  auto materialsResult = findMaterialsDirectoryForBenchmark();
  if (!materialsResult) {
    return std::unexpected(materialsResult.error());
  }
  auto sceneResult = loadBenchmarkScene(options, static_cast<uint32_t>(widthPixels), static_cast<uint32_t>(heightPixels), *generatedResult,
                                        *materialsResult);
  if (!sceneResult) {
    return std::unexpected(sceneResult.error());
  }
  BenchmarkScene& scene = *sceneResult;
  if (!warmUpWithBlankRetry(*scene.renderEngine, *scene.drivingSession, scene.cameraMode)) {
    return std::unexpected("o benchmark detectou quadro em branco no backend " + backendName(options.backend) +
                           " (offscreen). Limite conhecido do OpenGL offscreen; tente novamente ou use --backend vulkan");
  }
  const json counters = countersJson(scene.renderEngine->renderCounters());
  auto repetitionsResult = runRepetitions(scene, options.benchmarkRepeats, processStart);
  if (!repetitionsResult) {
    return std::unexpected(repetitionsResult.error());
  }
  return json{{"esquema", 1},
              {"build", {{"tipo", build.type}, {"otimizacao", build.optimization}, {"commit", build.commit}}},
              {"config",
               {{"carro", scene.carIdentifier},
                {"estilo", styleName(scene.style)},
                {"backend", backendName(options.backend)},
                {"feature_level", scene.renderEngine->activeFeatureLevel()},
                {"resolucao", {widthPixels, heightPixels}},
                {"preset", "padrao"},
                {"repeticoes", options.benchmarkRepeats}}},
              {"carregamento_ms", (*repetitionsResult)["carregamento_ms"]},
              {"repeticoes", (*repetitionsResult)["repeticoes"]},
              {"contadores", counters},
              {"agregado", {{"quadro_ms_p99_mediana_das_repeticoes", (*repetitionsResult)["p99_mediana"]}}}};
}

} // namespace

int runBenchmark(const CommandLineOptions& options, const std::chrono::steady_clock::time_point processStart) {
  // Filament writes its startup log to stdout; keep stdout reserved for the JSON when no --benchmark-out is given.
  const int savedStdout = ::dup(STDOUT_FILENO);
  if (savedStdout >= 0) {
    ::dup2(STDERR_FILENO, STDOUT_FILENO);
  }
  auto documentResult = buildBenchmarkDocument(options, processStart);
  if (savedStdout >= 0) {
    ::dup2(savedStdout, STDOUT_FILENO);
    ::close(savedStdout);
  }
  if (!documentResult) {
    std::fprintf(stderr, "Benchmark: %s\n", documentResult.error().c_str());
    return 1;
  }
  if (options.benchmarkOutputPath.has_value()) {
    std::ofstream outputFile(*options.benchmarkOutputPath);
    if (!outputFile) {
      std::fprintf(stderr, "Benchmark: não foi possível abrir '%s' para escrita.\n", options.benchmarkOutputPath->string().c_str());
      return 1;
    }
    outputFile << documentResult->dump(2) << '\n';
    return 0;
  }
  std::printf("%s\n", documentResult->dump(2).c_str());
  return 0;
}

} // namespace vehiclecraft::app
