#include "vehiclecraft/race/race-consumables.hpp"

#include <algorithm>
#include <cmath>

namespace vehiclecraft::race {
namespace {

double finiteOrZero(const double value) {
  return std::isfinite(value) ? value : 0.0;
}

double clampedUnit(const double value) {
  const double finite = finiteOrZero(value);
  if (finite < 0.0) {
    return 0.0;
  }
  if (finite > 1.0) {
    return 1.0;
  }
  return finite;
}

} // namespace

double fuelConsumptionFractionPerSecond(const double throttleFraction, const double engineRevolutionsPerMinute,
                                        const double redlineRevolutionsPerMinute) {
  const double validRedline = (std::isfinite(redlineRevolutionsPerMinute) && redlineRevolutionsPerMinute > 0.0)
                                  ? redlineRevolutionsPerMinute
                                  : kFallbackRedlineRevolutionsPerMinute;
  const double revolutionsFraction = clampedUnit(engineRevolutionsPerMinute / validRedline);
  return kMaximumFuelFractionPerSecond * clampedUnit(throttleFraction) * revolutionsFraction;
}

FuelTankModel::FuelTankModel(const double initialFraction) : fractionRemaining_(clampedUnit(initialFraction)) {}

void FuelTankModel::consume(const double throttleFraction, const double engineRevolutionsPerMinute,
                            const double redlineRevolutionsPerMinute, const double elapsedSeconds) {
  const double validElapsed = elapsedSeconds > 0.0 ? finiteOrZero(elapsedSeconds) : 0.0;
  const double consumed =
      fuelConsumptionFractionPerSecond(throttleFraction, engineRevolutionsPerMinute, redlineRevolutionsPerMinute) * validElapsed;
  fractionRemaining_ -= consumed;
  if (fractionRemaining_ < 0.0) {
    fractionRemaining_ = 0.0;
  }
}

void BestLapDeltaTracker::recordSample(const double distanceAlongLapMeters, const double elapsedLapSeconds) {
  if (!std::isfinite(distanceAlongLapMeters) || !std::isfinite(elapsedLapSeconds) || distanceAlongLapMeters < 0.0 ||
      elapsedLapSeconds < 0.0) {
    return;
  }
  if (!currentSamples_.empty()) {
    DeltaSample& lastSample = currentSamples_.back();
    if (distanceAlongLapMeters < lastSample.distanceAlongLapMeters + kDeltaSampleIntervalMeters) {
      // Mesmo ponto de amostragem: a leitura mais recente substitui a anterior.
      if (distanceAlongLapMeters >= lastSample.distanceAlongLapMeters) {
        lastSample.distanceAlongLapMeters = distanceAlongLapMeters;
        lastSample.elapsedLapSeconds = elapsedLapSeconds;
      }
      return;
    }
  }
  DeltaSample sample;
  sample.distanceAlongLapMeters = distanceAlongLapMeters;
  sample.elapsedLapSeconds = elapsedLapSeconds;
  currentSamples_.push_back(sample);
}

void BestLapDeltaTracker::completeLap(const double lapTimeSeconds) {
  const bool isValidLap = std::isfinite(lapTimeSeconds) && lapTimeSeconds > 0.0;
  if (isValidLap && (!bestLapTimeSeconds_.has_value() || lapTimeSeconds < *bestLapTimeSeconds_)) {
    bestSamples_ = currentSamples_;
    bestLapTimeSeconds_ = lapTimeSeconds;
  }
  currentSamples_.clear();
}

std::optional<double> BestLapDeltaTracker::deltaSeconds(const double distanceAlongLapMeters, const double currentElapsedLapSeconds) const {
  if (bestSamples_.empty() || !std::isfinite(distanceAlongLapMeters) || !std::isfinite(currentElapsedLapSeconds)) {
    return std::nullopt;
  }
  return currentElapsedLapSeconds - bestElapsedSecondsAtDistance(distanceAlongLapMeters);
}

double BestLapDeltaTracker::bestElapsedSecondsAtDistance(const double distanceAlongLapMeters) const {
  if (bestSamples_.empty()) {
    return 0.0;
  }
  if (distanceAlongLapMeters <= bestSamples_.front().distanceAlongLapMeters) {
    return bestSamples_.front().elapsedLapSeconds;
  }
  if (distanceAlongLapMeters >= bestSamples_.back().distanceAlongLapMeters) {
    return bestSamples_.back().elapsedLapSeconds;
  }
  for (std::size_t sampleIndex = 1; sampleIndex < bestSamples_.size(); ++sampleIndex) {
    const DeltaSample& upperSample = bestSamples_[sampleIndex];
    if (distanceAlongLapMeters > upperSample.distanceAlongLapMeters) {
      continue;
    }
    const DeltaSample& lowerSample = bestSamples_[sampleIndex - 1];
    const double distanceSpan = upperSample.distanceAlongLapMeters - lowerSample.distanceAlongLapMeters;
    if (distanceSpan <= 0.0) {
      return upperSample.elapsedLapSeconds;
    }
    const double fraction = (distanceAlongLapMeters - lowerSample.distanceAlongLapMeters) / distanceSpan;
    return lowerSample.elapsedLapSeconds + (upperSample.elapsedLapSeconds - lowerSample.elapsedLapSeconds) * fraction;
  }
  return bestSamples_.back().elapsedLapSeconds;
}

TireTemperatureBand tireTemperatureBand(const double temperatureCelsius) {
  const double finite = finiteOrZero(temperatureCelsius);
  if (finite < kTireOperatingMinimumCelsius) {
    return TireTemperatureBand::Cold;
  }
  if (finite > kTireOperatingMaximumCelsius) {
    return TireTemperatureBand::Hot;
  }
  return TireTemperatureBand::Operating;
}

TireThermalModel::TireThermalModel(const double initialTemperatureCelsius) {
  const double initial = std::isfinite(initialTemperatureCelsius) ? initialTemperatureCelsius : 25.0;
  temperaturesCelsius_.fill(std::clamp(initial, -20.0, kTireMaximumCelsius));
}

void TireThermalModel::advance(const TireThermalInput& input, const double elapsedSeconds) {
  const double validElapsed = elapsedSeconds > 0.0 ? finiteOrZero(elapsedSeconds) : 0.0;
  if (validElapsed <= 0.0) {
    return;
  }
  const double ambient = std::isfinite(input.ambientTemperatureCelsius) ? input.ambientTemperatureCelsius : 25.0;
  const double speed = input.speedMetersPerSecond > 0.0 ? finiteOrZero(input.speedMetersPerSecond) : 0.0;
  const double coolingRate = kTireCoolingRatePerSecond + kTireSpeedCoolingRatePerSecondPerMeterPerSecond * speed;

  for (std::size_t tireIndex = 0; tireIndex < kTireCount; ++tireIndex) {
    const double slip = clampedUnit(input.slipSeverityFractionByTire[tireIndex]);
    const double heating = slip * slip * kTireSlipHeatingCelsiusPerSecond;
    double& temperature = temperaturesCelsius_[tireIndex];
    const double netRate = heating - coolingRate * (temperature - ambient);
    temperature += netRate * validElapsed;
    if (temperature > kTireMaximumCelsius) {
      temperature = kTireMaximumCelsius;
    }
    if (temperature < -20.0) {
      temperature = -20.0;
    }
  }
}

double TireThermalModel::temperatureCelsius(const TirePosition tirePosition) const {
  const auto tireIndex = static_cast<std::size_t>(tirePosition);
  if (tireIndex >= temperaturesCelsius_.size()) {
    return temperaturesCelsius_.front();
  }
  return temperaturesCelsius_[tireIndex];
}

bool TireThermalModel::areAllTiresInOperatingWindow() const {
  return std::all_of(temperaturesCelsius_.begin(), temperaturesCelsius_.end(), [](const double temperatureCelsius) {
    return tireTemperatureBand(temperatureCelsius) == TireTemperatureBand::Operating;
  });
}

} // namespace vehiclecraft::race
