#pragma once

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

// Rotação em graus (convenção CSS: positivo horário) do bloco inferior do HUD para ele parecer
// um holograma preso ao carro, acompanhando o yaw do carro em relação ao olhar da câmera.
double speedClusterRotationDegrees(double carHeadingRadians, double cameraViewYawRadians);

} // namespace vehiclecraft::race
