#pragma once

#include <array>
#include <optional>
#include <string>

namespace vehiclecraft::race {

// Texto do HUD da corrida (docs/game/hud-corrida.md): formatação pura e determinística.
// Entradas inválidas (NaN, infinito, negativo onde não cabe) são limitadas ao zero, nunca quebram a tela.

// `m:ss.mmm` — ex.: 94.215 vira "1:34.215".
std::string formatLapTime(double seconds);

// `±s.mmm` com sinal sempre — ex.: -0.285 vira "-0.285" (saldo à frente da melhor volta) e +0.4 vira "+0.400".
std::string formatSignedDelta(double seconds);

// Posição com dois dígitos — ex.: (3, 20) vira "03/20".
std::string formatRacePosition(int position, int totalEntrants);

// Intervalo para o carro imediatamente à frente — ex.: 1.8 vira "(+1.8s)".
std::string formatGapToCarAhead(double seconds);

// Fração restante do tanque — ex.: 0.42 vira "42%".
std::string formatFuelPercent(double fractionRemaining);

// Taxa de escorregamento em porcentagem com uma casa — ex.: 0.018 vira "1.8%".
std::string formatSlipPercent(double slipFraction);

// Marcha exibida: número positivo é a marcha, 0 é ponto morto ("N") e negativo é ré ("R").
std::string formatGearDisplay(int displayedGear);

// Câmera real da cena (mesma posição/alvo/FOV vertical que chegam ao RenderEngine).
struct SpeedClusterCameraPose {
  std::array<double, 3> positionMeters{0.0, 0.0, 0.0};
  std::array<double, 3> targetMeters{0.0, 0.0, 0.0};
  double fieldOfViewDegrees = 60.0;
};

// Carro no chão: centro da projeção, rumo e alcance traseiro para orientar o holograma atrás dele.
struct SpeedClusterGroundAnchor {
  double xMeters = 0.0;
  double zMeters = 0.0;
  double groundHeightMeters = 0.0;
  double headingRadians = 0.0;
  double rearExtentMeters = 2.35;
};

// Matriz CSS (`transform: matrix3d(...)`, 16 valores em ordem coluna-maior) que leva os cantos do
// bloco inferior do HUD, em dp de design, ao retângulo no chão atrás do carro, como se o bloco
// estivesse deitado no asfalto. `aspectRatio` é largura/altura em pixels e `densityRatio` é a
// razão dp→px do RmlUi. Retorna nullopt quando a câmera degenera ou algum canto fica atrás dela.
std::optional<std::array<double, 16>> speedClusterGroundMatrix3d(const SpeedClusterCameraPose& camera, const SpeedClusterGroundAnchor& car,
                                                                 double aspectRatio, double densityRatio);

} // namespace vehiclecraft::race
