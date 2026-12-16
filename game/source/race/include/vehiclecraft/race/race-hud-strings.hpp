#pragma once

#include <string_view>

namespace vehiclecraft::race {

// Rótulos do HUD de corrida. A referência usa inglês em maiúsculas (docs/game/hud-corrida.md);
// o rodapé do painel opcional de telemetria é a adaptação em português decidida na especificação.
struct RaceHudStrings {
  std::string_view lapLabel = "LAP";
  std::string_view youLabel = "YOU";
  std::string_view greenFlagLabel = "GREEN FLAG";
  std::string_view yellowFlagLabel = "YELLOW FLAG";
  std::string_view whiteFlagLabel = "WHITE FLAG";
  std::string_view chequeredFlagLabel = "CHEQUERED FLAG";
  std::string_view sectorLabel = "SECTOR";
  std::string_view fuelLabel = "FUEL";
  std::string_view slipLabel = "SLIP";
  std::string_view speedUnitLabel = "KM/H";
  std::string_view tiresOkLabel = "PNEUS OK";
  std::string_view tiresColdLabel = "PNEUS FRIOS";
  std::string_view tiresHotLabel = "PNEUS QUENTES";
  std::string_view nitroLabel = "NITRO";
  std::string_view temperatureLabel = "TEMP";
};

inline constexpr RaceHudStrings kDefaultRaceHudStrings{};

} // namespace vehiclecraft::race
