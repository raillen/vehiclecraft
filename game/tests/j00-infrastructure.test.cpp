// J00 infrastructure: CLI arguments, build info, feature-level validation, render counters and audio mailbox.
#include <atomic>
#include <cstdint>
#include <cstdio>
#include <string>
#include <thread>
#include <vector>

#include <catch2/catch_test_macros.hpp>

#include "benchmark-assets.hpp"
#include "build-info.hpp"
#include "command-line.hpp"
#include "vehiclecraft/audio/sdl-audio-output.hpp"
#include "vehiclecraft/render/render-counters.hpp"
#include "vehiclecraft/render/render-engine.hpp"

namespace {

using namespace vehiclecraft;

std::vector<uint8_t> littleEndian32(const uint32_t value) {
  return {static_cast<uint8_t>(value & 0xFFU), static_cast<uint8_t>((value >> 8U) & 0xFFU), static_cast<uint8_t>((value >> 16U) & 0xFFU),
          static_cast<uint8_t>((value >> 24U) & 0xFFU)};
}

} // namespace

TEST_CASE("CLI aceita benchmark, câmera e feature level", "[j00]") {
  const auto options =
      app::parseCommandLine({"--benchmark", "--benchmark-repeats", "3", "--benchmark-out", "saida.json", "--feature-level", "2", "--camera",
                             "hood", "--car", "car.opala", "--style", "simcade", "--window-size", "1920x1080"});
  REQUIRE(options.has_value());
  CHECK(options->isBenchmarkEnabled);
  CHECK(options->benchmarkRepeats == 3);
  CHECK(options->benchmarkOutputPath == std::filesystem::path("saida.json"));
  CHECK(options->featureLevel == 2);
  CHECK(options->cameraMode == sim::CameraMode::Hood);
  CHECK(options->carIdentifier == "car.opala");
  CHECK(options->drivingStyle == sim::DrivingStyleKind::Simcade);
  CHECK(options->windowSizePixels == std::make_pair(1920, 1080));
}

TEST_CASE("CLI rejeita argumentos novos inválidos em português", "[j00]") {
  const auto badCamera = app::parseCommandLine({"--camera", "lateral"});
  REQUIRE_FALSE(badCamera.has_value());
  CHECK(badCamera.error().find("câmera") != std::string::npos);

  const auto badLevel = app::parseCommandLine({"--feature-level", "9"});
  REQUIRE_FALSE(badLevel.has_value());
  CHECK(badLevel.error().find("feature level") != std::string::npos);

  const auto badRepeats = app::parseCommandLine({"--benchmark-repeats", "0"});
  REQUIRE_FALSE(badRepeats.has_value());
  CHECK(badRepeats.error().find("maior que zero") != std::string::npos);

  const auto missingValue = app::parseCommandLine({"--benchmark-out"});
  REQUIRE_FALSE(missingValue.has_value());
  CHECK(missingValue.error().find("precisa de um valor") != std::string::npos);

  const auto zeroWidth = app::parseCommandLine({"--window-size", "0x720"});
  REQUIRE_FALSE(zeroWidth.has_value());
  CHECK(zeroWidth.error().find("positivos") != std::string::npos);

  const auto zeroHeight = app::parseCommandLine({"--window-size", "1280x0"});
  REQUIRE_FALSE(zeroHeight.has_value());
  CHECK(zeroHeight.error().find("positivos") != std::string::npos);
}

TEST_CASE("CLI aceita as três câmeras", "[j00]") {
  for (const auto& [name, expected] : std::vector<std::pair<std::string, sim::CameraMode>>{
           {"chase", sim::CameraMode::Chase}, {"hood", sim::CameraMode::Hood}, {"orbit", sim::CameraMode::Orbit}}) {
    const auto options = app::parseCommandLine({"--camera", name});
    REQUIRE(options.has_value());
    REQUIRE(options->cameraMode.has_value());
    CHECK(*options->cameraMode == expected);
  }
}

TEST_CASE("build-info reporta versão e detecta build sem otimização", "[j00]") {
  const app::BuildInfo release{"Release", "-O2", "abc123"};
  CHECK_FALSE(app::isUnoptimizedBuild(release));
  CHECK(app::isUnoptimizedBuild(app::BuildInfo{"Debug", "-O0", "abc123"}));
  CHECK(app::versionText().find("otimização") != std::string::npos);
}

TEST_CASE("feature level valida contra o suporte do backend", "[j00]") {
  const auto ok = render::validateRequestedFeatureLevel(1, 3, 1);
  REQUIRE(ok.has_value());
  CHECK(*ok == 1);

  const auto unsupported = render::validateRequestedFeatureLevel(3, 1, 1);
  REQUIRE_FALSE(unsupported.has_value());
  CHECK(unsupported.error().find("não suporta") != std::string::npos);

  const auto outOfRange = render::validateRequestedFeatureLevel(4, 3, 3);
  REQUIRE_FALSE(outOfRange.has_value());
  CHECK(outOfRange.error().find("não existe") != std::string::npos);
}

TEST_CASE("contadores de render derivam de cena conhecida de forma determinística", "[j00]") {
  render::RenderSceneStats stats;
  stats.carPrimitiveCount = 10;
  stats.carTriangleCount = 200;
  stats.carVertexBufferBytes = 1024;
  stats.carIndexBufferBytes = 512;
  stats.carTextureBytes = std::uint64_t{2} * 1024 * 1024;
  stats.carMaterialCount = 4;
  stats.carMaterialInstanceCount = 10;
  stats.trackPrimitiveCount = 5;
  stats.trackTriangleCount = 100;
  stats.trackVertexBufferBytes = 1024;
  stats.trackIndexBufferBytes = 512;
  stats.trackTextureBytes = std::uint64_t{256} * 256 * 4;
  stats.trackMaterialCount = 1;
  stats.trackMaterialInstanceCount = 19;
  stats.skyTextureBytes = std::uint64_t{6} * 64 * 64 * 4;
  stats.shadowCastingLightCount = 1;
  const render::RenderCounters first = render::deriveRenderCounters(stats);
  const render::RenderCounters second = render::deriveRenderCounters(stats);
  CHECK(first.drawCalls.value == 30.0);
  CHECK(first.triangles.value == 300.0);
  CHECK(first.shadowPasses.value == 1.0);
  CHECK(first.materials.value == 5.0);
  CHECK(first.materialInstances.value == 29.0);
  CHECK(first.textureMegabytes.value == 2.0 + 0.25 + (6.0 * 64.0 * 64.0 * 4.0) / (1024.0 * 1024.0));
  CHECK(first.bufferMegabytes.value == 3072.0 / (1024.0 * 1024.0));
  CHECK(first.textureMegabytes.value == second.textureMegabytes.value);
  CHECK(std::string(render::counterMethodName(first.drawCalls.method)) == "derivado");
}

TEST_CASE("extrator GLB rejeita entrada inválida em português", "[j00]") {
  const std::vector<uint8_t> garbage{1, 2, 3, 4};
  const auto result = render::extractGlbRenderStats(garbage);
  REQUIRE_FALSE(result.has_value());
  CHECK(result.error().find("GLB inválido") != std::string::npos);
}

TEST_CASE("extrator GLB conta primitivas e triângulos de um GLB mínimo", "[j00]") {
  const std::string jsonText = R"({"buffers":[{"byteLength":12}],"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":12}],)"
                               R"("accessors":[{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3"}],)"
                               R"("meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}],"nodes":[{"mesh":0}],"materials":[{}]})";
  std::string padded = jsonText;
  while (padded.size() % 4 != 0) {
    padded.push_back(' ');
  }
  std::vector<uint8_t> glb = littleEndian32(0x46546C67U);
  const std::vector<uint8_t> version = littleEndian32(2U);
  glb.insert(glb.end(), version.begin(), version.end());
  const std::vector<uint8_t> total = littleEndian32(static_cast<uint32_t>(12 + 8 + padded.size()));
  glb.insert(glb.end(), total.begin(), total.end());
  const std::vector<uint8_t> jsonLength = littleEndian32(static_cast<uint32_t>(padded.size()));
  glb.insert(glb.end(), jsonLength.begin(), jsonLength.end());
  const std::vector<uint8_t> jsonType = littleEndian32(0x4E4F534AU);
  glb.insert(glb.end(), jsonType.begin(), jsonType.end());
  glb.insert(glb.end(), padded.begin(), padded.end());
  const auto result = render::extractGlbRenderStats(glb);
  REQUIRE(result.has_value());
  CHECK(result->primitiveCount == 1);
  CHECK(result->triangleCount == 1);
  CHECK(result->vertexBufferBytes == 36);
  CHECK(result->materialCount == 1);
}

TEST_CASE("carro inexistente e carro existente são resolvidos com erro em português", "[j00]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  if (!std::filesystem::exists(generatedDirectory / "circuit.json")) {
    WARN("ativos gerados ausentes; teste de carro ignorado");
    return;
  }
  const auto existing = app::findVehicleContractPath(generatedDirectory, "car.opala");
  REQUIRE(existing.has_value());
  const auto missing = app::findVehicleContractPath(generatedDirectory, "car.inexistente");
  REQUIRE_FALSE(missing.has_value());
  CHECK(missing.error().find("carro `car.inexistente` não existe") != std::string::npos);
}

TEST_CASE("mailbox de áudio é seguro entre threads (TSan)", "[j00]") {
  audio::SdlAudioOutput output(44100.0, 4);
  std::atomic<bool> keepPublishing{true};
  std::thread publisher([&output, &keepPublishing]() {
    audio::DriveAudioState state;
    state.revolutionsPerMinute = 2500.0;
    state.idleRevolutionsPerMinute = 900.0;
    state.redlineRevolutionsPerMinute = 6500.0;
    state.cylinderCount = 4;
    state.throttleFraction = 0.7;
    state.masterVolumeFraction = 1.0;
    state.isNitroActive = true;
    for (int iteration = 0; iteration < 20000; ++iteration) {
      state.revolutionsPerMinute = 1500.0 + static_cast<double>(iteration % 100);
      output.publishState(state);
    }
    keepPublishing.store(false);
  });
  double observed = 0.0;
  while (keepPublishing.load()) {
    const audio::DriveAudioState snapshot = output.publishedState();
    observed += snapshot.revolutionsPerMinute;
  }
  publisher.join();
  const audio::DriveAudioState finalState = output.publishedState();
  CHECK(finalState.cylinderCount == 4);
  CHECK(finalState.isNitroActive);
  CHECK(observed >= 0.0);
}
