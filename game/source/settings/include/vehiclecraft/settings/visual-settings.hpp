#pragma once

#include <cstdint>
#include <expected>
#include <filesystem>
#include <string>
#include <string_view>

namespace vehiclecraft::settings {

enum class VisualQualityPreset { Quality, Balanced, Performance };

// Configurações visuais do jogo: persistidas em JSON e aplicadas ao RenderEngine.
// Os campos têm intervalos discretos (MSAA e anisotropia) para baterem com o que o Filament aceita.
struct VisualSettings {
  bool isFxaaEnabled = true;
  uint32_t msaaSamplesScene = 4;
  uint32_t msaaSamplesUserInterface = 4;
  uint32_t anisotropyLevel = 16;
  bool isTemporalAntiAliasingEnabled = false;
  bool isBloomEnabled = true;
  bool isAmbientOcclusionEnabled = true;
  bool isHighQualityShadowsEnabled = true;
  bool isMotionBlurEnabled = true;
  double motionBlurIntensity = 0.5;
};

// Valores padrão entregam MSAA 4x, anisotropia 16x, sombras/AO/bloom e blur em alta velocidade.
VisualSettings defaultVisualSettings();

// Perfis prontos para alternar rapidamente entre visual máximo e compatibilidade com GPU antiga.
VisualSettings visualSettingsForPreset(VisualQualityPreset preset);

// Traz cada campo para a faixa/valor discreto aceito (nunca falha).
VisualSettings sanitizedVisualSettings(const VisualSettings& settings);

// JSON inválido, campo com tipo errado ou raiz que não é objeto retornam erro em português.
// Valores numéricos fora da faixa são limitados em vez de rejeitados.
std::expected<VisualSettings, std::string> parseVisualSettingsJson(std::string_view jsonText);
std::string serializeVisualSettingsJson(const VisualSettings& settings);

// Caminho padrão de persistência: $XDG_CONFIG_HOME/vehiclecraft/visual-settings.json ou
// ~/.config/vehiclecraft/visual-settings.json.
std::filesystem::path defaultVisualSettingsFilePath();

std::expected<VisualSettings, std::string> loadVisualSettingsFile(const std::filesystem::path& filePath);
std::expected<void, std::string> saveVisualSettingsFile(const std::filesystem::path& filePath, const VisualSettings& settings);

} // namespace vehiclecraft::settings
