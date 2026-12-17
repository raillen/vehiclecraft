#include "vehiclecraft/settings/visual-settings.hpp"

#include <array>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <numeric>
#include <sstream>

#include <nlohmann/json.hpp>

namespace vehiclecraft::settings {
namespace {

constexpr std::array<uint32_t, 4> kAllowedMsaaSamples = {0, 2, 4, 8};
constexpr std::array<uint32_t, 5> kAllowedAnisotropyLevels = {1, 2, 4, 8, 16};
constexpr double kMinimumMotionBlurIntensity = 0.0;
constexpr double kMaximumMotionBlurIntensity = 1.0;

struct BooleanFieldBinding {
  const char* key;
  bool VisualSettings::*member;
};

constexpr std::array<BooleanFieldBinding, 6> kBooleanBindings = {{
    {"fxaa", &VisualSettings::isFxaaEnabled},
    {"taa", &VisualSettings::isTemporalAntiAliasingEnabled},
    {"bloom", &VisualSettings::isBloomEnabled},
    {"ambientOcclusion", &VisualSettings::isAmbientOcclusionEnabled},
    {"highShadows", &VisualSettings::isHighQualityShadowsEnabled},
    {"motionBlurEnabled", &VisualSettings::isMotionBlurEnabled},
}};

template <std::size_t Size> uint32_t snapToAllowed(const double value, const std::array<uint32_t, Size>& allowed) {
  if (!(value > static_cast<double>(allowed.front()))) {
    return allowed.front();
  }
  return std::accumulate(allowed.begin(), allowed.end(), allowed.front(), [value](const uint32_t current, const uint32_t candidate) {
    return value >= static_cast<double>(candidate) ? candidate : current;
  });
}

std::expected<bool, std::string> readBoolean(const nlohmann::json& object, const char* key, const bool currentValue) {
  const auto iterator = object.find(key);
  if (iterator == object.end()) {
    return currentValue;
  }
  if (!iterator->is_boolean()) {
    return std::unexpected(std::string("o campo `") + key + "` precisa ser booleano");
  }
  return iterator->get<bool>();
}

std::expected<double, std::string> readNumber(const nlohmann::json& object, const char* key, const double currentValue) {
  const auto iterator = object.find(key);
  if (iterator == object.end()) {
    return currentValue;
  }
  if (!iterator->is_number()) {
    return std::unexpected(std::string("o campo `") + key + "` precisa ser numérico");
  }
  const double value = iterator->get<double>();
  if (!std::isfinite(value)) {
    return std::unexpected(std::string("o campo `") + key + "` precisa ser numérico finito");
  }
  return value;
}

} // namespace

VisualSettings defaultVisualSettings() {
  return VisualSettings{};
}

VisualSettings visualSettingsForPreset(const VisualQualityPreset preset) {
  VisualSettings settings = defaultVisualSettings();
  if (preset == VisualQualityPreset::Balanced) {
    settings.msaaSamplesScene = 2;
    settings.msaaSamplesUserInterface = 2;
    settings.anisotropyLevel = 8;
    settings.isAmbientOcclusionEnabled = false;
    settings.isHighQualityShadowsEnabled = false;
    settings.motionBlurIntensity = 0.4;
  } else if (preset == VisualQualityPreset::Performance) {
    settings.msaaSamplesScene = 0;
    settings.msaaSamplesUserInterface = 0;
    settings.anisotropyLevel = 1;
    settings.isBloomEnabled = false;
    settings.isAmbientOcclusionEnabled = false;
    settings.isHighQualityShadowsEnabled = false;
    settings.isMotionBlurEnabled = false;
  }
  return settings;
}

VisualSettings sanitizedVisualSettings(const VisualSettings& settings) {
  VisualSettings sanitized = settings;
  sanitized.msaaSamplesScene = snapToAllowed(static_cast<double>(settings.msaaSamplesScene), kAllowedMsaaSamples);
  sanitized.msaaSamplesUserInterface = snapToAllowed(static_cast<double>(settings.msaaSamplesUserInterface), kAllowedMsaaSamples);
  sanitized.anisotropyLevel = snapToAllowed(static_cast<double>(settings.anisotropyLevel), kAllowedAnisotropyLevels);
  if (!(settings.motionBlurIntensity >= kMinimumMotionBlurIntensity)) {
    sanitized.motionBlurIntensity = kMinimumMotionBlurIntensity;
  } else if (settings.motionBlurIntensity > kMaximumMotionBlurIntensity) {
    sanitized.motionBlurIntensity = kMaximumMotionBlurIntensity;
  }
  return sanitized;
}

std::expected<VisualSettings, std::string> parseVisualSettingsJson(const std::string_view jsonText) {
  nlohmann::json document;
  try {
    document = nlohmann::json::parse(jsonText);
  } catch (const nlohmann::json::parse_error& error) {
    return std::unexpected(std::string("JSON inválido nas configurações visuais: ") + error.what());
  }
  if (!document.is_object()) {
    return std::unexpected(std::string("as configurações visuais precisam ser um objeto JSON"));
  }

  VisualSettings settings = defaultVisualSettings();
  for (const BooleanFieldBinding& binding : kBooleanBindings) {
    auto fieldValue = readBoolean(document, binding.key, settings.*(binding.member));
    if (!fieldValue) {
      return std::unexpected(fieldValue.error());
    }
    settings.*(binding.member) = *fieldValue;
  }

  auto blurIntensity = readNumber(document, "motionBlurIntensity", settings.motionBlurIntensity);
  if (!blurIntensity) {
    return std::unexpected(blurIntensity.error());
  }
  settings.motionBlurIntensity = *blurIntensity;

  auto msaaScene = readNumber(document, "msaa3d", static_cast<double>(settings.msaaSamplesScene));
  if (!msaaScene) {
    return std::unexpected(msaaScene.error());
  }
  settings.msaaSamplesScene = snapToAllowed(*msaaScene, kAllowedMsaaSamples);

  auto msaaUi = readNumber(document, "msaaUi", static_cast<double>(settings.msaaSamplesUserInterface));
  if (!msaaUi) {
    return std::unexpected(msaaUi.error());
  }
  settings.msaaSamplesUserInterface = snapToAllowed(*msaaUi, kAllowedMsaaSamples);

  auto anisotropy = readNumber(document, "anisotropy", static_cast<double>(settings.anisotropyLevel));
  if (!anisotropy) {
    return std::unexpected(anisotropy.error());
  }
  settings.anisotropyLevel = snapToAllowed(*anisotropy, kAllowedAnisotropyLevels);

  return sanitizedVisualSettings(settings);
}

std::string serializeVisualSettingsJson(const VisualSettings& settings) {
  const VisualSettings sanitized = sanitizedVisualSettings(settings);
  nlohmann::json document;
  for (const BooleanFieldBinding& binding : kBooleanBindings) {
    document[binding.key] = sanitized.*(binding.member);
  }
  document["msaa3d"] = sanitized.msaaSamplesScene;
  document["msaaUi"] = sanitized.msaaSamplesUserInterface;
  document["anisotropy"] = sanitized.anisotropyLevel;
  document["motionBlurIntensity"] = sanitized.motionBlurIntensity;
  return document.dump(2) + "\n";
}

std::filesystem::path defaultVisualSettingsFilePath() {
  if (const char* configHome = std::getenv("XDG_CONFIG_HOME"); configHome != nullptr && configHome[0] != '\0') {
    return std::filesystem::path(configHome) / "vehiclecraft" / "visual-settings.json";
  }
  if (const char* homeDirectory = std::getenv("HOME"); homeDirectory != nullptr && homeDirectory[0] != '\0') {
    return std::filesystem::path(homeDirectory) / ".config" / "vehiclecraft" / "visual-settings.json";
  }
  return std::filesystem::path("visual-settings.json");
}

std::expected<VisualSettings, std::string> loadVisualSettingsFile(const std::filesystem::path& filePath) {
  std::ifstream inputStream(filePath, std::ios::binary);
  if (!inputStream) {
    return std::unexpected(std::string("não foi possível abrir as configurações visuais em ") + filePath.string());
  }
  std::ostringstream buffer;
  buffer << inputStream.rdbuf();
  if (!inputStream.good() && !inputStream.eof()) {
    return std::unexpected(std::string("falha ao ler as configurações visuais em ") + filePath.string());
  }
  auto parsed = parseVisualSettingsJson(buffer.str());
  if (!parsed) {
    return std::unexpected(parsed.error() + " (" + filePath.string() + ")");
  }
  return *parsed;
}

std::expected<void, std::string> saveVisualSettingsFile(const std::filesystem::path& filePath, const VisualSettings& settings) {
  std::error_code directoryError;
  if (filePath.has_parent_path()) {
    std::filesystem::create_directories(filePath.parent_path(), directoryError);
    if (directoryError) {
      return std::unexpected(std::string("não foi possível criar a pasta de configurações em ") + filePath.parent_path().string() + ": " +
                             directoryError.message());
    }
  }
  const std::filesystem::path temporaryPath = filePath.string() + ".tmp";
  {
    std::ofstream outputStream(temporaryPath, std::ios::binary | std::ios::trunc);
    if (!outputStream) {
      return std::unexpected(std::string("não foi possível gravar as configurações visuais em ") + temporaryPath.string());
    }
    outputStream << serializeVisualSettingsJson(settings);
    outputStream.flush();
    if (!outputStream.good()) {
      return std::unexpected(std::string("falha ao gravar as configurações visuais em ") + temporaryPath.string());
    }
  }
  std::error_code renameError;
  std::filesystem::rename(temporaryPath, filePath, renameError);
  if (renameError) {
    std::error_code removeError;
    std::filesystem::remove(temporaryPath, removeError);
    return std::unexpected(std::string("não foi possível substituir as configurações visuais em ") + filePath.string() + ": " +
                           renameError.message());
  }
  return {};
}

} // namespace vehiclecraft::settings
