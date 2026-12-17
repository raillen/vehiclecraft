// Configurações visuais (FXAA, MSAA, anisotropia, TAA, bloom, AO, sombras, blur): padrões,
// perfis, sanitização, JSON validado e persistência em arquivo — tudo puro, sem GPU.
#include <filesystem>
#include <fstream>
#include <string>

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/settings/visual-settings.hpp"

namespace {

using vehiclecraft::settings::VisualQualityPreset;
using vehiclecraft::settings::VisualSettings;

} // namespace

TEST_CASE("os padrões visuais ativam antialias, anisotropia, iluminação e motion blur", "[visual-settings]") {
  const VisualSettings defaults = vehiclecraft::settings::defaultVisualSettings();
  REQUIRE(defaults.isFxaaEnabled);
  REQUIRE(defaults.msaaSamplesScene == 4);
  REQUIRE(defaults.msaaSamplesUserInterface == 4);
  REQUIRE(defaults.anisotropyLevel == 16);
  REQUIRE_FALSE(defaults.isTemporalAntiAliasingEnabled);
  REQUIRE(defaults.isBloomEnabled);
  REQUIRE(defaults.isAmbientOcclusionEnabled);
  REQUIRE(defaults.isHighQualityShadowsEnabled);
  REQUIRE(defaults.isMotionBlurEnabled);
  REQUIRE(defaults.motionBlurIntensity == Catch::Approx(0.5));

  const VisualSettings balanced = vehiclecraft::settings::visualSettingsForPreset(VisualQualityPreset::Balanced);
  REQUIRE(balanced.msaaSamplesScene == 2);
  REQUIRE(balanced.anisotropyLevel == 8);
  REQUIRE_FALSE(balanced.isAmbientOcclusionEnabled);

  const VisualSettings performance = vehiclecraft::settings::visualSettingsForPreset(VisualQualityPreset::Performance);
  REQUIRE(performance.msaaSamplesScene == 0);
  REQUIRE(performance.msaaSamplesUserInterface == 0);
  REQUIRE(performance.anisotropyLevel == 1);
  REQUIRE_FALSE(performance.isBloomEnabled);
  REQUIRE_FALSE(performance.isMotionBlurEnabled);
}

TEST_CASE("a sanitização encaixa os valores nos discretos aceitos", "[visual-settings]") {
  VisualSettings settings;
  settings.msaaSamplesScene = 3;
  settings.msaaSamplesUserInterface = 99;
  settings.anisotropyLevel = 7;
  settings.motionBlurIntensity = 4.0;
  const VisualSettings sanitized = vehiclecraft::settings::sanitizedVisualSettings(settings);
  REQUIRE(sanitized.msaaSamplesScene == 2);
  REQUIRE(sanitized.msaaSamplesUserInterface == 8);
  REQUIRE(sanitized.anisotropyLevel == 4);
  REQUIRE(sanitized.motionBlurIntensity == Catch::Approx(1.0));

  settings.motionBlurIntensity = -2.0;
  REQUIRE(vehiclecraft::settings::sanitizedVisualSettings(settings).motionBlurIntensity == Catch::Approx(0.0));
  settings.anisotropyLevel = 0;
  REQUIRE(vehiclecraft::settings::sanitizedVisualSettings(settings).anisotropyLevel == 1);
}

TEST_CASE("o JSON visual faz ida e volta e rejeita entradas malformadas", "[visual-settings]") {
  VisualSettings settings;
  settings.isFxaaEnabled = false;
  settings.msaaSamplesScene = 8;
  settings.msaaSamplesUserInterface = 2;
  settings.anisotropyLevel = 4;
  settings.isTemporalAntiAliasingEnabled = true;
  settings.isBloomEnabled = false;
  settings.isAmbientOcclusionEnabled = false;
  settings.isHighQualityShadowsEnabled = false;
  settings.isMotionBlurEnabled = false;
  settings.motionBlurIntensity = 0.25;

  const std::string serialized = vehiclecraft::settings::serializeVisualSettingsJson(settings);
  auto parsed = vehiclecraft::settings::parseVisualSettingsJson(serialized);
  REQUIRE(parsed.has_value());
  REQUIRE_FALSE(parsed->isFxaaEnabled);
  REQUIRE(parsed->msaaSamplesScene == 8);
  REQUIRE(parsed->msaaSamplesUserInterface == 2);
  REQUIRE(parsed->anisotropyLevel == 4);
  REQUIRE(parsed->isTemporalAntiAliasingEnabled);
  REQUIRE_FALSE(parsed->isBloomEnabled);
  REQUIRE_FALSE(parsed->isAmbientOcclusionEnabled);
  REQUIRE_FALSE(parsed->isHighQualityShadowsEnabled);
  REQUIRE_FALSE(parsed->isMotionBlurEnabled);
  REQUIRE(parsed->motionBlurIntensity == Catch::Approx(0.25));

  REQUIRE_FALSE(vehiclecraft::settings::parseVisualSettingsJson("{").has_value());
  REQUIRE_FALSE(vehiclecraft::settings::parseVisualSettingsJson("[]").has_value());
  REQUIRE_FALSE(vehiclecraft::settings::parseVisualSettingsJson(R"({"fxaa":"sim"})").has_value());
  REQUIRE_FALSE(vehiclecraft::settings::parseVisualSettingsJson(R"({"bloom":"sim"})").has_value());
  REQUIRE_FALSE(vehiclecraft::settings::parseVisualSettingsJson(R"({"anisotropy":"alto"})").has_value());

  auto clamped = vehiclecraft::settings::parseVisualSettingsJson(R"({"msaa3d":6,"anisotropy":12,"motionBlurIntensity":3})");
  REQUIRE(clamped.has_value());
  REQUIRE(clamped->msaaSamplesScene == 4);
  REQUIRE(clamped->anisotropyLevel == 8);
  REQUIRE(clamped->motionBlurIntensity == Catch::Approx(1.0));
}

TEST_CASE("as configurações visuais persistem em arquivo", "[visual-settings]") {
  const std::filesystem::path temporaryDirectory = std::filesystem::temp_directory_path() / "vehiclecraft-visual-settings-test";
  std::error_code cleanupError;
  std::filesystem::remove_all(temporaryDirectory, cleanupError);
  const std::filesystem::path filePath = temporaryDirectory / "nested" / "visual-settings.json";

  auto missing = vehiclecraft::settings::loadVisualSettingsFile(filePath);
  REQUIRE_FALSE(missing.has_value());

  VisualSettings settings;
  settings.msaaSamplesScene = 8;
  settings.isMotionBlurEnabled = true;
  settings.motionBlurIntensity = 0.75;
  REQUIRE(vehiclecraft::settings::saveVisualSettingsFile(filePath, settings).has_value());
  REQUIRE(std::filesystem::exists(filePath));

  auto loaded = vehiclecraft::settings::loadVisualSettingsFile(filePath);
  REQUIRE(loaded.has_value());
  REQUIRE(loaded->msaaSamplesScene == 8);
  REQUIRE(loaded->isMotionBlurEnabled);
  REQUIRE(loaded->motionBlurIntensity == Catch::Approx(0.75));

  {
    std::ofstream brokenFile(filePath, std::ios::trunc);
    brokenFile << "{ isto não é json";
  }
  REQUIRE_FALSE(vehiclecraft::settings::loadVisualSettingsFile(filePath).has_value());

  std::filesystem::remove_all(temporaryDirectory, cleanupError);
}
