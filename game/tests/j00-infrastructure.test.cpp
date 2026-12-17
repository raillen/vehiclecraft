// J00 infrastructure: CLI arguments, build info, feature-level validation, render counters,
// audio mailbox coherence, SDL audio thread callback, and stdout flushing.
#include <fcntl.h>
#include <unistd.h>

#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

#include <SDL3/SDL.h>
#include <catch2/catch_test_macros.hpp>

#include "benchmark-assets.hpp"
#include "benchmark.hpp"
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

std::vector<uint8_t> makeSingleChunkGlb(const std::string& jsonText) {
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
  return glb;
}

bool statesMatch(const audio::DriveAudioState& left, const audio::DriveAudioState& right) {
  return left.revolutionsPerMinute == right.revolutionsPerMinute && left.idleRevolutionsPerMinute == right.idleRevolutionsPerMinute &&
         left.redlineRevolutionsPerMinute == right.redlineRevolutionsPerMinute && left.cylinderCount == right.cylinderCount &&
         left.throttleFraction == right.throttleFraction && left.isIgnitionCut == right.isIgnitionCut &&
         left.isNitroActive == right.isNitroActive && left.surfaceKind == right.surfaceKind;
}

} // namespace

TEST_CASE("CLI aceita benchmark, câmera, tela de configurações e feature level", "[j00]") {
  const auto options = app::parseCommandLine({"--benchmark", "--benchmark-repeats", "3", "--benchmark-out", "saida.json", "--feature-level",
                                              "2", "--camera", "hood", "--car", "car.opala", "--style", "simcade", "--capture-screen",
                                              "settings", "--window-size", "1920x1080"});
  REQUIRE(options.has_value());
  CHECK(options->isBenchmarkEnabled);
  CHECK(options->benchmarkRepeats == 3);
  CHECK(options->benchmarkOutputPath == std::filesystem::path("saida.json"));
  CHECK(options->featureLevel == 2);
  CHECK(options->cameraMode == sim::CameraMode::Hood);
  CHECK(options->carIdentifier == "car.opala");
  CHECK(options->drivingStyle == sim::DrivingStyleKind::Simcade);
  CHECK(options->captureScreen == app::CaptureScreenKind::Settings);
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

  const auto badScreen = app::parseCommandLine({"--capture-screen", "garagem"});
  REQUIRE_FALSE(badScreen.has_value());
  CHECK(badScreen.error().find("tela de captura") != std::string::npos);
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

TEST_CASE("contadores de render derivam de cena conhecida e registram visíveis", "[j00]") {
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
  stats.shadowCascadeCount = 1;
  stats.visibleRenderableCount = 24;
  const render::RenderCounters first = render::deriveRenderCounters(stats);
  const render::RenderCounters second = render::deriveRenderCounters(stats);
  CHECK(first.drawCalls.value == 30.0);
  CHECK(first.triangles.value == 300.0);
  CHECK(first.shadowPasses.value == 1.0);
  CHECK(first.materials.value == 5.0);
  CHECK(first.materialInstances.value == 29.0);
  CHECK(first.visibleRenderables.value == 24.0);
  CHECK(std::string(render::counterMethodName(first.visibleRenderables.method)) == "medido");
  CHECK(first.textureMegabytes.value == 2.0 + 0.25 + (6.0 * 64.0 * 64.0 * 4.0) / (1024.0 * 1024.0));
  CHECK(first.bufferMegabytes.value == 3072.0 / (1024.0 * 1024.0));
  CHECK(first.textureMegabytes.value == second.textureMegabytes.value);
  CHECK(std::string(render::counterMethodName(first.drawCalls.method)) == "derivado");

  stats.shadowCascadeCount = 3;
  const render::RenderCounters threeCascades = render::deriveRenderCounters(stats);
  CHECK(threeCascades.shadowPasses.value == 3.0);
  CHECK(threeCascades.drawCalls.value == 60.0);
}

TEST_CASE("extrator GLB rejeita entrada inválida e tipos malformados sem exceção", "[j00]") {
  const std::vector<uint8_t> garbage{1, 2, 3, 4};
  const auto result = render::extractGlbRenderStats(garbage);
  REQUIRE_FALSE(result.has_value());
  CHECK(result.error().find("GLB inválido") != std::string::npos);

  const std::vector<uint8_t> badTypesGlb =
      makeSingleChunkGlb(R"({"accessors":[{"componentType":"float","count":"3","type":123}],)"
                         R"("meshes":[{"primitives":[{"attributes":{"POSITION":"zero"},"indices":-1}]}],)"
                         R"("nodes":[{"mesh":"bad"}],)"
                         R"("images":[{"bufferView":"bad"}],"bufferViews":"not-array","materials":[]})");
  const auto safeResult = render::extractGlbRenderStats(badTypesGlb);
  REQUIRE(safeResult.has_value());
  CHECK(safeResult->primitiveCount == 1);
  CHECK(safeResult->triangleCount == 0);
}

TEST_CASE("extrator GLB conta primitivas e triângulos de um GLB mínimo", "[j00]") {
  const std::vector<uint8_t> glb =
      makeSingleChunkGlb(R"({"buffers":[{"byteLength":12}],"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":12}],)"
                         R"("accessors":[{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3"}],)"
                         R"("meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}],"nodes":[{"mesh":0}],"materials":[{}]})");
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

TEST_CASE("caixa triple-buffer do áudio entrega snapshots inteiros sem rasgo lógico (TSan)", "[j00][audio]") {
  audio::DriveAudioState stateA;
  stateA.revolutionsPerMinute = 2000.0;
  stateA.idleRevolutionsPerMinute = 800.0;
  stateA.redlineRevolutionsPerMinute = 6000.0;
  stateA.cylinderCount = 4;
  stateA.throttleFraction = 0.25;
  stateA.isNitroActive = false;
  stateA.surfaceKind = audio::AudioSurfaceKind::Asphalt;

  audio::DriveAudioState stateB;
  stateB.revolutionsPerMinute = 5500.0;
  stateB.idleRevolutionsPerMinute = 1100.0;
  stateB.redlineRevolutionsPerMinute = 7500.0;
  stateB.cylinderCount = 6;
  stateB.throttleFraction = 0.90;
  stateB.isNitroActive = true;
  stateB.surfaceKind = audio::AudioSurfaceKind::Grass;

  audio::AudioStateMailbox mailbox(stateA);
  std::atomic<bool> keepRunning{true};
  std::atomic<uint64_t> tornCount{0};
  std::atomic<uint64_t> readCount{0};
  std::thread consumer([&]() {
    while (keepRunning.load(std::memory_order_acquire)) {
      const audio::DriveAudioState snapshot = mailbox.consume();
      if (!statesMatch(snapshot, stateA) && !statesMatch(snapshot, stateB)) {
        tornCount.fetch_add(1, std::memory_order_relaxed);
      }
      readCount.fetch_add(1, std::memory_order_relaxed);
    }
  });
  for (int iteration = 0; iteration < 20000; ++iteration) {
    mailbox.publish((iteration % 2 == 0) ? stateA : stateB);
  }
  keepRunning.store(false, std::memory_order_release);
  consumer.join();
  CHECK(tornCount.load() == 0);
  CHECK(readCount.load() > 0);
}

TEST_CASE("callback real do SDL consome a caixa de áudio entre threads (TSan)", "[j00][audio]") {
  // Driver "dummy": abre um dispositivo real sem hardware para que a thread de áudio do SDL rode.
  SDL_SetHint(SDL_HINT_AUDIO_DRIVER, "dummy");
  SDL_SetHint(SDL_HINT_AUDIO_DUMMY_TIMESCALE, "0.05");
  audio::SdlAudioOutput output(48000.0, 4);
  std::string errorMessage;
  REQUIRE(output.open(errorMessage));
  REQUIRE(output.isOpen());

  audio::DriveAudioState state;
  state.revolutionsPerMinute = 2500.0;
  state.idleRevolutionsPerMinute = 900.0;
  state.redlineRevolutionsPerMinute = 6500.0;
  state.cylinderCount = 4;
  state.throttleFraction = 0.7;
  state.masterVolumeFraction = 1.0;
  state.isNitroActive = true;
  output.publishState(state);

  const auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds(5);
  while (output.renderedSampleFrameCount() == 0 && std::chrono::steady_clock::now() < deadline) {
    std::this_thread::sleep_for(std::chrono::milliseconds(1));
  }
  CHECK(output.renderedSampleFrameCount() > 0);

  for (int iteration = 0; iteration < 5000; ++iteration) {
    state.revolutionsPerMinute = 1500.0 + static_cast<double>(iteration % 100);
    output.publishState(state);
  }
  output.close();
  const audio::DriveAudioState snapshot = output.publishedState();
  CHECK(snapshot.cylinderCount == 4);
  CHECK(snapshot.isNitroActive);
  CHECK(snapshot.revolutionsPerMinute >= 1500.0);
  CHECK(snapshot.revolutionsPerMinute < 1600.0);
  CHECK(output.lastConsumedState().cylinderCount == 4);
}

TEST_CASE("flush do stdout entra no descritor redirecionado antes de restaurar", "[j00]") {
  const std::filesystem::path capturePath = std::filesystem::temp_directory_path() / "vehiclecraft-stdout-flush.log";
  const int savedStdout = ::dup(STDOUT_FILENO);
  REQUIRE(savedStdout >= 0);
  const int captureDescriptor = ::open(capturePath.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0600);
  REQUIRE(captureDescriptor >= 0);
  REQUIRE(::dup2(captureDescriptor, STDOUT_FILENO) >= 0);
  ::close(captureDescriptor);

  std::cout << "marcador-cpp";
  std::fputs("marcador-c", stdout);
  app::flushStandardOutput();

  REQUIRE(::dup2(savedStdout, STDOUT_FILENO) >= 0);
  ::close(savedStdout);
  std::ifstream capturedFile(capturePath);
  const std::string captured((std::istreambuf_iterator<char>(capturedFile)), std::istreambuf_iterator<char>());
  capturedFile.close();
  std::filesystem::remove(capturePath);
  CHECK(captured.find("marcador-cpp") != std::string::npos);
  CHECK(captured.find("marcador-c") != std::string::npos);
}
