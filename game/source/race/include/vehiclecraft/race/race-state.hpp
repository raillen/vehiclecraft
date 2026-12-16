#pragma once

#include <array>
#include <cstdint>
#include <optional>
#include <string_view>
#include <vector>

namespace vehiclecraft::race {

inline constexpr int kDefaultRaceLapCount = 7;
inline constexpr int kPaceRivalCount = 19;
inline constexpr int kRaceSectorCount = 3;
// Ritmo nominal de referência dos rivais de ritmo; quem chama passa o tempo de volta medido do circuito.
inline constexpr double kDefaultNominalLapTimeSeconds = 60.0;
// Escalonamento do grid de largada dos rivais, em metros entre um carro e o seguinte.
inline constexpr double kRivalGridStaggerMeters = 8.0;

// A corrida com voltas e chegada da especificação do HUD. O modo livre atual não usa este modelo.
class RaceModel {
public:
  explicit RaceModel(int totalLaps = kDefaultRaceLapCount);

  // Posiciona a corrida pela distância total percorrida; comprimentos inválidos são ignorados.
  void setTotalDistanceMeters(double totalDistanceMeters, double lapLengthMeters);

  int totalLaps() const {
    return totalLaps_;
  }
  int currentLap() const {
    return currentLap_;
  }
  bool isFinished() const {
    return isFinished_;
  }
  double totalDistanceMeters() const {
    return totalDistanceMeters_;
  }
  double distanceAlongLapMeters() const {
    return distanceAlongLapMeters_;
  }

private:
  int totalLaps_ = kDefaultRaceLapCount;
  int currentLap_ = 1;
  bool isFinished_ = false;
  double totalDistanceMeters_ = 0.0;
  double distanceAlongLapMeters_ = 0.0;
};

// Volta atual (1-based, limitada ao total) para uma distância total percorrida.
int raceLapNumberForTotalDistance(double totalDistanceMeters, double lapLengthMeters, int totalLaps);
// Verdadeiro quando a distância cobre todas as voltas da corrida.
bool isRaceFinishedAtTotalDistance(double totalDistanceMeters, double lapLengthMeters, int totalLaps);

// Setor atual (1, 2 ou 3): três trechos de comprimento igual contados da linha de largada.
int sectorOfLapDistance(double distanceAlongLapMeters, double lapLengthMeters);
// Distância ao longo da volta onde o setor atual termina (a marca do minimapa).
double sectorEndDistanceMeters(double distanceAlongLapMeters, double lapLengthMeters);

enum class RaceFlag { Green, Yellow, White, Chequered };

std::string_view raceFlagLabel(RaceFlag flag);
// Classe de estilo do documento do HUD (`flag-green`, `flag-yellow`, `flag-white`, `flag-chequered`).
std::string_view raceFlagCssClass(RaceFlag flag);

struct RaceFlagConditions {
  int currentLap = 1;
  int totalLaps = kDefaultRaceLapCount;
  bool isRaceFinished = false;
  // Jogador fora da pista ou se recuperando para a pista.
  bool isPlayerOffTrackOrRecovering = false;
};

// Precedência: chegada (xadrez) > amarela (incidente do jogador) > branca (última volta) > verde.
RaceFlag raceFlagFor(const RaceFlagConditions& conditions);

// Um rival de ritmo: marcador fictício sem física nem colisão, só ritmo determinístico.
struct PaceRival {
  std::string_view name;
  // > 1 é mais lento que o ritmo nominal; < 1, mais rápido.
  double paceFactor = 1.0;
  // Deslocamento no grid em relação à linha, em metros (positivo à frente).
  double startOffsetMeters = 0.0;
  int rivalIndex = 0;
};

// Os 19 rivais da especificação, com nomes fictícios nossos em dados (nunca pilotos reais da referência).
// Mesma semente, mesmos rivais: o fator de cada um deriva de um hash inteiro estável da semente.
std::array<PaceRival, kPaceRivalCount> createPaceRivals(std::uint64_t seed);

// Tempo de uma volta do rival: nominal × fator próprio × variação determinística da volta (±0,5 %).
double paceRivalLapTimeSeconds(const PaceRival& rival, int lapIndexZeroBased, double nominalLapTimeSeconds, std::uint64_t seed);

// Distância total do rival após o tempo decorrido, integrando as voltas com a variação de cada uma.
double paceRivalTotalDistanceMeters(const PaceRival& rival, double elapsedSeconds, double nominalLapTimeSeconds, double lapLengthMeters,
                                    std::uint64_t seed);

struct RaceEntrant {
  bool isPlayer = false;
  std::string_view name;
  double totalDistanceMeters = 0.0;
};

struct ClassifiedEntrant {
  int position = 0;
  bool isPlayer = false;
  std::string_view name;
  double totalDistanceMeters = 0.0;
  // Tempo até o carro imediatamente à frente; vazio para o líder.
  std::optional<double> gapToCarAheadSeconds;
};

struct RaceClassification {
  std::vector<ClassifiedEntrant> entrants;
  // Posição (1-based) do jogador; 0 quando ele não está na lista.
  int playerPosition = 0;
  std::optional<double> playerGapToCarAheadSeconds;
};

// Intervalo em segundos para uma distância atrás, ao ritmo médio nominal da volta.
std::optional<double> gapSecondsForDistanceBehind(double distanceBehindMeters, double lapLengthMeters, double nominalLapTimeSeconds);

// Classificação por distância total percorrida (desempate determinístico por nome).
RaceClassification classifyRaceEntrants(std::vector<RaceEntrant> entrants, double lapLengthMeters, double nominalLapTimeSeconds);

// Entrantes do jogador mais os 19 rivais no instante dado; o jogador entra com o rótulo "YOU".
std::vector<RaceEntrant> raceEntrantsAtElapsedTime(double playerTotalDistanceMeters, const std::array<PaceRival, kPaceRivalCount>& rivals,
                                                   double elapsedSeconds, double nominalLapTimeSeconds, double lapLengthMeters,
                                                   std::uint64_t seed);

} // namespace vehiclecraft::race
