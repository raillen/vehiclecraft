// J00 infrastructure: CLI arguments, build info, feature-level validation, render counters,
// PNG/GLB bounds, vehicle contract lookup, and stdout flushing.
#include <fcntl.h>
#include <unistd.h>

#include <atomic>
#include <cstdint>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <functional>
#include <iostream>
#include <string>
#include <vector>

#include <catch2/catch_test_macros.hpp>

#include "benchmark-assets.hpp"
#include "benchmark.hpp"
#include "build-info.hpp"
#include "command-line.hpp"
#include "vehiclecraft/render/feature-level.hpp"
#include "vehiclecraft/render/render-counters.hpp"
#include "vehiclecraft/render/render-engine.hpp"

namespace {

using namespace vehiclecraft;

std::vector<uint8_t> littleEndian32(const uint32_t value) {
  return {static_cast<uint8_t>(value & 0xFFU), static_cast<uint8_t>((value >> 8U) & 0xFFU), static_cast<uint8_t>((value >> 16U) & 0xFFU),
          static_cast<uint8_t>((value >> 24U) & 0xFFU)};
}

std::vector<uint8_t> makeGlbWithBinary(const std::string& jsonText, const std::vector<uint8_t>& binaryChunk) {
  std::string paddedJson = jsonText;
  while (paddedJson.size() % 4 != 0) {
    paddedJson.push_back(' ');
  }
  std::vector<uint8_t> paddedBinary = binaryChunk;
  while (paddedBinary.size() % 4 != 0) {
    paddedBinary.push_back(0);
  }
  const uint32_t totalBytes = static_cast<uint32_t>(12 + 8 + paddedJson.size() + (paddedBinary.empty() ? 0 : 8 + paddedBinary.size()));
  std::vector<uint8_t> glb = littleEndian32(0x46546C67U);
  const auto appendWords = [&glb](const std::vector<uint8_t>& bytes) { glb.insert(glb.end(), bytes.begin(), bytes.end()); };
  appendWords(littleEndian32(2U));
  appendWords(littleEndian32(totalBytes));
  appendWords(littleEndian32(static_cast<uint32_t>(paddedJson.size())));
  appendWords(littleEndian32(0x4E4F534AU));
  glb.insert(glb.end(), paddedJson.begin(), paddedJson.end());
  if (!paddedBinary.empty()) {
    appendWords(littleEndian32(static_cast<uint32_t>(paddedBinary.size())));
    appendWords(littleEndian32(0x004E4942U));
    glb.insert(glb.end(), paddedBinary.begin(), paddedBinary.end());
  }
  return glb;
}

std::vector<uint8_t> makeSingleChunkGlb(const std::string& jsonText) {
  return makeGlbWithBinary(jsonText, {});
}

std::filesystem::path uniqueTempPath(const std::string& prefix) {
  static std::atomic<uint64_t> counter{0};
  const uint64_t sequence = counter.fetch_add(1, std::memory_order_relaxed);
  return std::filesystem::temp_directory_path() / (prefix + "-" + std::to_string(::getpid()) + "-" + std::to_string(sequence));
}

struct TempPathGuard {
  std::filesystem::path path;
  bool restorePermissions = false;
  ~TempPathGuard() {
    std::error_code error;
    if (restorePermissions) {
      std::filesystem::permissions(path, std::filesystem::perms::owner_all, error);
    }
    std::filesystem::remove_all(path, error);
  }
};

std::string captureFlushedStdout(const std::function<void()>& writeAction) {
  const TempPathGuard guard{uniqueTempPath("vehiclecraft-stdout-flush")};
  const int savedStdout = ::dup(STDOUT_FILENO);
  REQUIRE(savedStdout >= 0);
  const int captureDescriptor = ::open(guard.path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0600);
  if (captureDescriptor < 0) {
    ::close(savedStdout);
    FAIL("não foi possível abrir arquivo temporário de captura");
  }
  const int redirected = ::dup2(captureDescriptor, STDOUT_FILENO);
  ::close(captureDescriptor);
  if (redirected < 0) {
    ::close(savedStdout);
    FAIL("não foi possível redirecionar stdout");
  }
  writeAction();
  app::flushStandardOutput();
  ::dup2(savedStdout, STDOUT_FILENO);
  ::close(savedStdout);
  std::ifstream capturedFile(guard.path);
  return std::string((std::istreambuf_iterator<char>(capturedFile)), std::istreambuf_iterator<char>());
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
  CHECK(badLevel.error() == render::invalidFeatureLevelMessage("9"));

  const auto nonNumericLevel = app::parseCommandLine({"--feature-level", "abc"});
  REQUIRE_FALSE(nonNumericLevel.has_value());
  CHECK(nonNumericLevel.error() == render::invalidFeatureLevelMessage("abc"));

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

TEST_CASE("CLI aceita as três câmeras e ajuda deriva faixa de feature level", "[j00]") {
  for (const auto& [name, expected] : std::vector<std::pair<std::string, sim::CameraMode>>{
           {"chase", sim::CameraMode::Chase}, {"hood", sim::CameraMode::Hood}, {"orbit", sim::CameraMode::Orbit}}) {
    const auto options = app::parseCommandLine({"--camera", name});
    REQUIRE(options.has_value());
    REQUIRE(options->cameraMode.has_value());
    CHECK(*options->cameraMode == expected);
  }
  CHECK(render::validFeatureLevelListText() == "0, 1, 2 ou 3");
  CHECK(app::commandLineHelpText().find("--feature-level " + render::validFeatureLevelPipeText()) != std::string::npos);
}

TEST_CASE("build-info reporta versão e detecta build sem otimização", "[j00]") {
  const app::BuildInfo release{"Release", "-O2", "abc123"};
  CHECK_FALSE(app::isUnoptimizedBuild(release));
  CHECK(app::isUnoptimizedBuild(app::BuildInfo{"Debug", "-O0", "abc123"}));
  CHECK(app::versionText().find("otimização") != std::string::npos);
}

TEST_CASE("feature level valida contra o suporte do backend usando mensagem única", "[j00]") {
  const auto ok = render::validateRequestedFeatureLevel(1, 3, 1);
  REQUIRE(ok.has_value());
  CHECK(*ok == 1);

  const auto unsupported = render::validateRequestedFeatureLevel(3, 1, 1);
  REQUIRE_FALSE(unsupported.has_value());
  CHECK(unsupported.error().find("não suporta") != std::string::npos);

  const auto outOfRange = render::validateRequestedFeatureLevel(4, 3, 3);
  REQUIRE_FALSE(outOfRange.has_value());
  CHECK(outOfRange.error() == render::invalidFeatureLevelMessage("4"));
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

TEST_CASE("extrator GLB protege pngPixelBytes contra overflow de byteOffset e lê PNG IHDR", "[j00]") {
  // byteOffset = UINT64_MAX - 15 wraps offset + 24 to 8 <= 32 if arithmetic overflows.
  const std::vector<uint8_t> overflowGlb =
      makeGlbWithBinary(R"({"bufferViews":[{"buffer":0,"byteOffset":18446744073709551600,"byteLength":24}],"images":[{"bufferView":0}]})",
                        std::vector<uint8_t>(32, 0xAAU));
  const auto overflowResult = render::extractGlbRenderStats(overflowGlb);
  REQUIRE(overflowResult.has_value());
  CHECK(overflowResult->textureBytes == 0);

  const std::vector<uint8_t> pngIhdr{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
                                     'I',  'H',  'D',  'R',  0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0x08};
  const std::vector<uint8_t> validGlb =
      makeGlbWithBinary(R"({"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":24}],"images":[{"bufferView":0}]})", pngIhdr);
  const auto validResult = render::extractGlbRenderStats(validGlb);
  REQUIRE(validResult.has_value());
  CHECK(validResult->textureBytes == 16ULL * 8ULL * 4ULL);
}

TEST_CASE("carro inexistente e carro existente são resolvidos com erro em português", "[j00]") {
  const std::filesystem::path generatedDirectory(VEHICLECRAFT_GENERATED_DIR);
  REQUIRE(std::filesystem::exists(generatedDirectory / "circuit.json"));
  const auto defaultCar = app::findDefaultCarIdentifier(generatedDirectory);
  REQUIRE(defaultCar.has_value());
  CHECK(*defaultCar == "car.evo-sedan");
  const auto existing = app::findVehicleContractPath(generatedDirectory, "car.opala");
  REQUIRE(existing.has_value());
  const auto missing = app::findVehicleContractPath(generatedDirectory, "car.inexistente");
  REQUIRE_FALSE(missing.has_value());
  CHECK(missing.error().find("carro `car.inexistente` não existe") != std::string::npos);
}

TEST_CASE("busca de contratos reporta diretório ausente, arquivo ou ilegível explicitamente", "[j00]") {
  const std::filesystem::path missingDirectory = uniqueTempPath("vehiclecraft-missing-assets");
  const auto missingDefault = app::findDefaultCarIdentifier(missingDirectory);
  REQUIRE_FALSE(missingDefault.has_value());
  CHECK(missingDefault.error().find("não existe") != std::string::npos);
  const auto missingCar = app::findVehicleContractPath(missingDirectory, "car.opala");
  REQUIRE_FALSE(missingCar.has_value());
  CHECK(missingCar.error().find("pasta de ativos") != std::string::npos);
  CHECK(missingCar.error().find("carro `car.opala` não existe") == std::string::npos);

  const TempPathGuard fileGuard{uniqueTempPath("vehiclecraft-assets-file")};
  {
    std::ofstream regularFile(fileGuard.path);
    regularFile << "nao-diretorio";
  }
  const auto fileAsDir = app::findVehicleContractPath(fileGuard.path, "car.opala");
  REQUIRE_FALSE(fileAsDir.has_value());
  CHECK(fileAsDir.error().find("não é um diretório") != std::string::npos);

  if (::geteuid() != 0) {
    TempPathGuard unreadableGuard{uniqueTempPath("vehiclecraft-unreadable-assets"), true};
    REQUIRE(std::filesystem::create_directory(unreadableGuard.path));
    std::filesystem::permissions(unreadableGuard.path, std::filesystem::perms::none);
    const auto unreadableResult = app::findVehicleContractPath(unreadableGuard.path, "car.opala");
    REQUIRE_FALSE(unreadableResult.has_value());
    CHECK(unreadableResult.error().find("não foi possível listar") != std::string::npos);
  }
}

TEST_CASE("flush do stdout descarrega fluxos C e C++ independentemente em caminho único", "[j00]") {
  const std::string cppCaptured = captureFlushedStdout([]() { std::cout << "cpp-fluxo"; });
  CHECK(cppCaptured == "cpp-fluxo");

  const std::string stdioCaptured = captureFlushedStdout([]() { std::fputs("stdio-linha", stdout); });
  CHECK(stdioCaptured == "stdio-linha");
}
