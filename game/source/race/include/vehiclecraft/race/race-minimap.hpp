#pragma once

#include <vector>

namespace vehiclecraft::race {

// Ponto do circuito em metros, visto de cima (mesmas unidades da linha de centro do contrato).
struct RaceTrackPoint {
  double xMeters = 0.0;
  double zMeters = 0.0;
};

// Ponto já projetado na caixa do minimapa: 0..1 nos dois eixos, origem no canto superior esquerdo.
struct NormalizedTrackPoint {
  double x = 0.0;
  double y = 0.0;
};

// Projeta a linha de centro do circuito na caixa do minimapa, girando para preencher a caixa
// e preservando o aspecto do traçado (escolhe o ângulo cujo retângulo envolvente mais se aproxima do da caixa).
std::vector<NormalizedTrackPoint> projectTrackPointsToBox(const std::vector<RaceTrackPoint>& trackPoints, double boxAspectRatio);

// Fração da volta (0..1) para uma distância total percorrida; distâncias negativas rodam para o fim da volta.
double lapFractionForTotalDistance(double totalDistanceMeters, double lapLengthMeters);

// Ponto do traçado normalizado numa fração da volta, com a tangente nesse ponto em coordenadas da caixa
// (ângulo a partir do eixo +x, com +y para baixo, como na tela). O traçado é um laço fechado.
NormalizedTrackPoint normalizedPointAtLapFraction(const std::vector<NormalizedTrackPoint>& normalizedTrace, double lapFraction,
                                                  double& tangentAngleRadians);

// Fração da volta onde termina o setor dado (1, 2 ou 3): a marca de fim de setor do minimapa.
double sectorEndLapFraction(int sector);

} // namespace vehiclecraft::race
