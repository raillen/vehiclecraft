// J00 benchmark validation, JSON schema fields, and non-mutating camera preview invariants.
#include <filesystem>
#include <memory>

#include <catch2/catch_test_macros.hpp>

#include "benchmark-measure.hpp"
#include "benchmark-report.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace {

using namespace vehiclecraft;

} // namespace

TEST_CASE("validação de volta e carga do benchmark distingue sucesso, volta parcial e carga alta", "[j00]") {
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

  CHECK_FALSE(app::isLoadAboveLimit(app::LoadAverage{1.5}, app::LoadAverage{app::kMaximumAcceptableLoadAverage}));
  CHECK(app::isLoadAboveLimit(app::LoadAverage{1.5}, app::LoadAverage{app::kMaximumAcceptableLoadAverage + 0.1}));

  const nlohmann::json rep = app::repetitionJson(completeSamples, app::LoadAverage{1.4}, app::LoadAverage{1.8});
  CHECK(rep.at("carga_alta") == false);
  CHECK(rep.at("frames_skipped") == 2);
  CHECK(rep.at("renderables_visiveis") == 58);
  CHECK(rep.at("volta_completa") == true);
  CHECK(rep.at("vsyncs_perdidos").is_null());

  render::RenderCounters counters;
  counters.visibleRenderables = render::CounterMetric{58.0, render::CounterMethod::Measured};
  const nlohmann::json cnt = app::countersJson(counters);
  CHECK(cnt.at("renderables_visiveis") == 58);
  CHECK(cnt.at("metodo").at("renderables_visiveis") == "medido");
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
  if (!std::filesystem::exists(generatedDirectory / "circuit.json")) {
    WARN("ativos gerados ausentes; teste de sessão ignorado");
    return;
  }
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
