#pragma once

#include <array>
#include <cstddef>
#include <optional>
#include <vector>

namespace vehiclecraft::race {

// Consumo em fração do tanque por segundo com acelerador cheio e giro no corte.
// Com folga para a corrida inteira: mesmo a meio acelerador e meio giro, sete voltas longas não esvaziam o tanque.
inline constexpr double kMaximumFuelFractionPerSecond = 0.0018;
// Giro de referência quando o carro não tem leitura de motor (fallback cinemático).
inline constexpr double kFallbackRedlineRevolutionsPerMinute = 6500.0;

// Taxa de consumo (fração/s) proporcional a acelerador × giro, como pede a especificação.
double fuelConsumptionFractionPerSecond(double throttleFraction, double engineRevolutionsPerMinute, double redlineRevolutionsPerMinute);

class FuelTankModel {
public:
  explicit FuelTankModel(double initialFraction = 1.0);

  void consume(double throttleFraction, double engineRevolutionsPerMinute, double redlineRevolutionsPerMinute, double elapsedSeconds);

  double fractionRemaining() const {
    return fractionRemaining_;
  }
  double percentRemaining() const {
    return fractionRemaining_ * 100.0;
  }

private:
  double fractionRemaining_ = 1.0;
};

// Intervalo entre amostras do traço de delta, em metros ao longo da volta.
inline constexpr double kDeltaSampleIntervalMeters = 25.0;

struct DeltaSample {
  double distanceAlongLapMeters = 0.0;
  double elapsedLapSeconds = 0.0;
};

// Delta para a melhor volta amostrado por distância percorrida, não por tempo (bloco 4 da especificação).
class BestLapDeltaTracker {
public:
  void recordSample(double distanceAlongLapMeters, double elapsedLapSeconds);
  // Fecha a volta: se for a melhor até aqui, o traço atual vira a referência. Sempre limpa o traço atual.
  void completeLap(double lapTimeSeconds);

  // Diferença para a melhor volta na mesma distância (negativo = à frente do melhor tempo); vazio sem melhor volta.
  std::optional<double> deltaSeconds(double distanceAlongLapMeters, double currentElapsedLapSeconds) const;
  std::optional<double> bestLapTimeSeconds() const {
    return bestLapTimeSeconds_;
  }
  bool hasReferenceSamples() const {
    return !bestSamples_.empty();
  }

private:
  double bestElapsedSecondsAtDistance(double distanceAlongLapMeters) const;

  std::vector<DeltaSample> currentSamples_;
  std::vector<DeltaSample> bestSamples_;
  std::optional<double> bestLapTimeSeconds_;
};

// Ordem dos pneus no painel opcional de telemetria.
enum class TirePosition { FrontLeft, FrontRight, RearLeft, RearRight };

inline constexpr std::size_t kTireCount = 4;
inline constexpr double kTireOperatingMinimumCelsius = 70.0;
inline constexpr double kTireOperatingMaximumCelsius = 110.0;
inline constexpr double kTireMaximumCelsius = 130.0;
// Aquecimento máximo, °C/s: pneu patinando por completo.
inline constexpr double kTireSlipHeatingCelsiusPerSecond = 12.0;
// Resfriamento proporcional à diferença para o ambiente, por segundo, parado e a cada m/s de velocidade.
inline constexpr double kTireCoolingRatePerSecond = 0.015;
inline constexpr double kTireSpeedCoolingRatePerSecondPerMeterPerSecond = 0.0015;

enum class TireTemperatureBand { Cold, Operating, Hot };

TireTemperatureBand tireTemperatureBand(double temperatureCelsius);

struct TireThermalInput {
  // Escorregamento de cada pneu, 0 (rolando) a 1 (patinando), na ordem de TirePosition.
  std::array<double, kTireCount> slipSeverityFractionByTire{};
  double speedMetersPerSecond = 0.0;
  double ambientTemperatureCelsius = 25.0;
};

// Modelo térmico simples dos quatro pneus para o painel opcional: aquece com a energia do escorregamento,
// esfria com o ar. Não altera a física; só alimenta a tela.
class TireThermalModel {
public:
  explicit TireThermalModel(double initialTemperatureCelsius = 25.0);

  void advance(const TireThermalInput& input, double elapsedSeconds);

  const std::array<double, kTireCount>& temperaturesCelsius() const {
    return temperaturesCelsius_;
  }
  double temperatureCelsius(TirePosition tirePosition) const;
  bool areAllTiresInOperatingWindow() const;

private:
  std::array<double, kTireCount> temperaturesCelsius_{};
};

} // namespace vehiclecraft::race
