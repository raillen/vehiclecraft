// J00 benchmark validation, JSON schema fields, blank detection, output validation, and camera preview invariants.
#include <unistd.h>

#include <atomic>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <memory>
#include <string>
#include <vector>

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "benchmark-measure.hpp"
#include "benchmark-report.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace {

using namespace vehiclecraft;

std::filesystem::path uniqueBenchmarkTempPath(const std::string& prefix) {
  static std::atomic<uint64_t> counter{0};
  const uint64_t sequence = counter.fetch_add(1, std::memory_order_relaxed);
  return std::filesystem::temp_directory_path() / (prefix + "-" + std::to_string(::getpid()) + "-" + std::to_string(sequence));
}

struct BenchmarkTempGuard {
  std::filesystem::path path;
  bool restorePermissions = false;
  ~BenchmarkTempGuard() {
    std::error_code error;
    if (restorePermissions) {
      std::filesystem::permissions(path, std::filesystem::perms::owner_all, error);
    }
    std::filesystem::remove_all(path, error);
  }
};

} // namespace

TEST_CASE("validação de volta e carga do benchmark distingue sucesso, volta parcial e carga alta", "[j00]") {
  CHECK(app::kMaximumAcceptableLoadAverage == Catch::Approx(1.2));

  app::FrameSamples completeSamples;
  completeSamples.frameCount = 120;
  completeSamples.skippedFrameCount = 2;
  completeSamples.visibleRenderables = 58;
  completeSamples.isLapComplete = true;
  completeSamples.frameMilliseconds = {1.2, 1.5, 2.0};
  completeSamples.simMilliseconds = {0.04, 0.05};
  completeSamples.sessionMilliseconds = {0.01, 0.02};
  completeSamples.submitMilliseconds = {0.10, 0.12};
  completeSamples.uiMilliseconds = {0.01, 0.02};
  CHECK(app::validateLapCompletion(completeSamples, 2.0).has_value());

  app::FrameSamples partialSamples = completeSamples;
  partialSamples.isLapComplete = false;
  const auto partialError = app::validateLapCompletion(partialSamples, 300.016);
  REQUIRE_FALSE(partialError.has_value());
  CHECK(partialError.error().find("volta parcial") != std::string::npos);

  app::FrameSamples emptySamples;
  emptySamples.isLapComplete = true;
  const auto emptyError = app::validateLapCompletion(emptySamples, 1.0);
  REQUIRE_FALSE(emptyError.has_value());
  CHECK(emptyError.error().find("não completou") != std::string::npos);

  CHECK_FALSE(app::isLoadAboveLimit(app::LoadAverage{0.9}, app::LoadAverage{app::kMaximumAcceptableLoadAverage}));
  CHECK(app::isLoadAboveLimit(app::LoadAverage{0.9}, app::LoadAverage{app::kMaximumAcceptableLoadAverage + 0.1}));

  const nlohmann::json rep = app::repetitionJson(completeSamples, app::LoadAverage{0.8}, app::LoadAverage{1.0});
  CHECK(rep.at("carga_alta") == false);
  CHECK(rep.at("frames_skipped") == 2);
  CHECK(rep.at("renderables_visiveis") == 58);
  CHECK(rep.at("volta_completa") == true);
  CHECK(rep.at("vsyncs_perdidos").is_null());

  const nlohmann::json noisyRep = app::repetitionJson(completeSamples, app::LoadAverage{0.8}, app::LoadAverage{1.3});
  CHECK(noisyRep.at("carga_alta") == true);

  render::RenderCounters counters;
  counters.visibleRenderables = render::CounterMetric{58.0, render::CounterMethod::Measured};
  const nlohmann::json cnt = app::countersJson(counters);
  CHECK(cnt.at("renderables_visiveis") == 58);
  CHECK(cnt.at("metodo").at("renderables_visiveis") == "medido");
}

TEST_CASE("quadros pulados acumulam no próximo quadro desenhado como engasgo", "[j00]") {
  app::FrameSamples samples;
  app::recordFrameAttempt(0.05, false, samples);
  CHECK(samples.skippedFrameCount == 1);
  CHECK(samples.frameCount == 0);
  CHECK(samples.frameMilliseconds.empty());
  CHECK(samples.pendingSkippedMilliseconds == Catch::Approx(0.05));

  app::recordFrameAttempt(1.20, true, samples);
  CHECK(samples.skippedFrameCount == 1);
  CHECK(samples.frameCount == 1);
  REQUIRE(samples.frameMilliseconds.size() == 1);
  CHECK(samples.frameMilliseconds[0] == Catch::Approx(1.25));
  CHECK(samples.pendingSkippedMilliseconds == 0.0);

  app::recordFrameAttempt(0.04, false, samples);
  app::finalizePendingSkippedMilliseconds(samples);
  CHECK(samples.skippedFrameCount == 2);
  CHECK(samples.frameCount == 1);
  CHECK(samples.frameMilliseconds[0] == Catch::Approx(1.29));
  CHECK(samples.pendingSkippedMilliseconds == 0.0);
}

TEST_CASE("relatório do benchmark registra preset_visual real no config", "[j00]") {
  app::BenchmarkReportMetadata metadata;
  metadata.build = app::BuildInfo{"Release", "-O2", "abc123"};
  metadata.carIdentifier = "car.evo-sedan";
  metadata.style = sim::DrivingStyleKind::Arcade;
  metadata.backend = app::GraphicsBackendChoice::OpenGL;
  metadata.featureLevel = 1;
  metadata.widthPixels = 1280;
  metadata.heightPixels = 720;
  metadata.repeatCount = 5;
  metadata.visualPreset = settings::VisualQualityPreset::Performance;

  const nlohmann::json doc = app::buildBenchmarkJson(metadata, render::RenderCounters{}, app::BenchmarkRepetitionSeries{});
  CHECK(doc.at("esquema") == 1);
  CHECK(doc.at("config").at("preset") == "padrao");
  CHECK(doc.at("config").at("preset_visual") == "desempenho");
  CHECK(doc.at("config").at("limite_carga_alta") == Catch::Approx(1.2));
}

TEST_CASE("validação antecipada de --benchmark-out rejeita caminho inválido", "[j00]") {
  CHECK(app::validateBenchmarkOutputPath(std::nullopt).has_value());

  const auto emptyResult = app::validateBenchmarkOutputPath(std::filesystem::path(""));
  REQUIRE_FALSE(emptyResult.has_value());
  CHECK(emptyResult.error().find("vazio") != std::string::npos);

  const std::filesystem::path missingParent = uniqueBenchmarkTempPath("vehiclecraft-missing-dir") / "x.json";
  const auto missingResult = app::validateBenchmarkOutputPath(missingParent);
  REQUIRE_FALSE(missingResult.has_value());
  CHECK(missingResult.error().find("não existe") != std::string::npos);
  CHECK_FALSE(std::filesystem::exists(missingParent.parent_path()));

  const BenchmarkTempGuard dirGuard{uniqueBenchmarkTempPath("vehiclecraft-out-dir")};
  REQUIRE(std::filesystem::create_directory(dirGuard.path));
  const auto directoryResult = app::validateBenchmarkOutputPath(dirGuard.path);
  REQUIRE_FALSE(directoryResult.has_value());
  CHECK(directoryResult.error().find("diretório") != std::string::npos);
}

TEST_CASE("validação antecipada de --benchmark-out preserva arquivo existente e não vaza vazio", "[j00]") {
  const BenchmarkTempGuard dirGuard{uniqueBenchmarkTempPath("vehiclecraft-out-valid")};
  REQUIRE(std::filesystem::create_directory(dirGuard.path));

  const std::filesystem::path validNewFile = dirGuard.path / "novo.json";
  CHECK(app::validateBenchmarkOutputPath(validNewFile).has_value());
  CHECK_FALSE(std::filesystem::exists(validNewFile));

  const std::filesystem::path existingFile = dirGuard.path / "existente.json";
  {
    std::ofstream output(existingFile);
    output << "dados-preservados";
  }
  CHECK(app::validateBenchmarkOutputPath(existingFile).has_value());
  {
    std::ifstream input(existingFile);
    const std::string content((std::istreambuf_iterator<char>(input)), std::istreambuf_iterator<char>());
    CHECK(content == "dados-preservados");
  }

  if (::geteuid() != 0) {
    BenchmarkTempGuard readonlyGuard{dirGuard.path / "somente-leitura.json", true};
    {
      std::ofstream output(readonlyGuard.path);
      output << "protegido";
    }
    std::filesystem::permissions(readonlyGuard.path, std::filesystem::perms::owner_read | std::filesystem::perms::group_read |
                                                         std::filesystem::perms::others_read);
    const auto readonlyResult = app::validateBenchmarkOutputPath(readonlyGuard.path);
    REQUIRE_FALSE(readonlyResult.has_value());
  }
}

TEST_CASE("detector de quadro em branco rejeita imagem vazia ou uniforme e aceita cena desenhada", "[j00]") {
  CHECK(app::isBlankOrUniformFrame({}));
  CHECK(app::isBlankOrUniformFrame(std::vector<uint8_t>{0, 0, 0, 0, 0, 0, 0, 0}));

  // Clear color (0.35, 0.5, 0.7, 1.0) in RGBA8 plus ±1 dithering: still uniform clear background.
  const std::vector<uint8_t> solidClear{89, 128, 179, 255, 89, 128, 179, 255, 90, 127, 180, 255};
  CHECK(app::isBlankOrUniformFrame(solidClear));

  const std::vector<uint8_t> drawnScene{89, 128, 179, 255, 42, 44, 48, 255, 230, 235, 240, 255};
  CHECK_FALSE(app::isBlankOrUniformFrame(drawnScene));
}

TEST_CASE("preset Performance do benchmark mantém 1 cascata e efeitos caros desligados", "[j00]") {
  const settings::VisualSettings perf = settings::visualSettingsForPreset(settings::VisualQualityPreset::Performance);
  CHECK_FALSE(perf.isHighQualityShadowsEnabled);
  CHECK_FALSE(perf.isBloomEnabled);
  CHECK_FALSE(perf.isAmbientOcclusionEnabled);
  CHECK_FALSE(perf.isMotionBlurEnabled);
  CHECK(perf.msaaSamplesScene == 0);
  CHECK(perf.anisotropyLevel == 1);
}

TEST_CASE("cameraPose é pura e não muta estado em quadros pulados", "[j00]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  REQUIRE(std::filesystem::exists(generatedDirectory / "circuit.json"));
  auto circuitResult = world::loadCircuitContractFile(generatedDirectory / "circuit.json");
  REQUIRE(circuitResult.has_value());
  auto vehicleResult = world::loadVehicleContractFile(generatedDirectory / "car.evo-sedan.vehicle.json");
  REQUIRE(vehicleResult.has_value());

  session::DrivingSession session(std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult)),
                                  std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult)),
                                  sim::DrivingStyleKind::Arcade);
  session.stepOnce(session.autopilotInput());

  // Repeated preview calls (simulating beginFrame() == false skips) must produce identical poses.
  const sim::CameraPose chaseFirst = session.cameraPose(sim::CameraMode::Chase, 1.0 / 60.0, 1.0, false);
  const sim::CameraPose chaseSecond = session.cameraPose(sim::CameraMode::Chase, 1.0 / 60.0, 1.0, false);
  CHECK(chaseFirst.positionMeters == chaseSecond.positionMeters);
  CHECK(chaseFirst.targetMeters == chaseSecond.targetMeters);

  const sim::CameraPose orbitFirst = session.cameraPose(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  const sim::CameraPose orbitSecond = session.cameraPose(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  CHECK(orbitFirst.positionMeters == orbitSecond.positionMeters);

  session.commitCameraFrame(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  const sim::CameraPose orbitAfterDisabledCommit = session.cameraPose(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  CHECK(orbitAfterDisabledCommit.positionMeters == orbitFirst.positionMeters);

  session.commitCameraFrame(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, true);
  const sim::CameraPose orbitAfterCommit = session.cameraPose(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  CHECK(orbitAfterCommit.positionMeters != orbitFirst.positionMeters);

  session.stepOnce(session.autopilotInput());
  const sim::CameraPose orbitAfterStep = session.cameraPose(sim::CameraMode::Orbit, 1.0 / 60.0, 1.0, false);
  CHECK(orbitAfterStep.positionMeters != orbitAfterCommit.positionMeters);
}
