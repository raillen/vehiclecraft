#include "vehiclecraft/race/race-state.hpp"

#include <algorithm>
#include <cmath>

#include "vehiclecraft/race/race-hud-strings.hpp"

namespace vehiclecraft::race {
namespace {

constexpr std::array<std::string_view, kPaceRivalCount> kPaceRivalNames = {
    "ALMEIDA", "PRADO",   "SERRA",  "VILELA",   "BRAGANCA", "DUARTE",   "CAMPOS", "RIBEIRO", "TEIXEIRA", "MOREIRA",
    "FONSECA", "PEIXOTO", "AVELAR", "SIQUEIRA", "MONTEIRO", "NOGUEIRA", "CASTRO", "PESSOA",  "GUEDES",
};

// Maior número de voltas integradas ao projetar um rival; protege contra tempos absurdos.
constexpr int kMaximumProjectedLaps = 10000;
// Faixa do fator de ritmo dos rivais em relação ao nominal: 0,965 (rápido) a 1,040 (lento).
constexpr double kFastestPaceFactor = 0.965;
constexpr double kPaceFactorSpread = 0.075;
// Variação determinística do ritmo entre voltas do mesmo rival, para cada lado.
constexpr double kLapPaceVariationFraction = 0.005;

double finiteOrZero(const double value) {
  return std::isfinite(value) ? value : 0.0;
}

double positiveOr(const double value, const double fallback) {
  return (std::isfinite(value) && value > 0.0) ? value : fallback;
}

// Hash inteiro estável (splitmix64): mesma semente e mesmo índice, mesmo valor, sem relógio nem aleatoriedade.
std::uint64_t stableHash(std::uint64_t value) {
  value += 0x9E3779B97F4A7C15ULL;
  value = (value ^ (value >> 30U)) * 0xBF58476D1CE4E5B9ULL;
  value = (value ^ (value >> 27U)) * 0x94D049BB133111EBULL;
  return value ^ (value >> 31U);
}

// Unidade determinística em [0, 1) para um dono e um componente da derivação.
double unitFromSeed(const std::uint64_t seed, const std::uint64_t ownerIndex, const std::uint64_t componentIndex) {
  const std::uint64_t combined = seed ^ (ownerIndex * 0xD6E8FEB86659FD93ULL) ^ (componentIndex * 0xA0761D6478BD642FULL);
  const std::uint64_t hashed = stableHash(combined);
  // Os 53 bits altos viram uma fração exata em double.
  return static_cast<double>(hashed >> 11U) * (1.0 / 9007199254740992.0);
}

double wrappedLapDistance(const double totalDistanceMeters, const double lapLengthMeters) {
  const double distance = finiteOrZero(totalDistanceMeters);
  double wrapped = std::fmod(distance, lapLengthMeters);
  if (wrapped < 0.0) {
    wrapped += lapLengthMeters;
  }
  return wrapped;
}

} // namespace

RaceModel::RaceModel(const int totalLaps) : totalLaps_(totalLaps > 0 ? totalLaps : kDefaultRaceLapCount) {}

void RaceModel::setTotalDistanceMeters(const double totalDistanceMeters, const double lapLengthMeters) {
  if (!std::isfinite(lapLengthMeters) || lapLengthMeters <= 0.0) {
    return;
  }
  totalDistanceMeters_ = finiteOrZero(totalDistanceMeters);
  if (isRaceFinishedAtTotalDistance(totalDistanceMeters_, lapLengthMeters, totalLaps_)) {
    isFinished_ = true;
    currentLap_ = totalLaps_;
    distanceAlongLapMeters_ = lapLengthMeters;
    return;
  }
  isFinished_ = false;
  currentLap_ = raceLapNumberForTotalDistance(totalDistanceMeters_, lapLengthMeters, totalLaps_);
  distanceAlongLapMeters_ = wrappedLapDistance(totalDistanceMeters_, lapLengthMeters);
}

int raceLapNumberForTotalDistance(const double totalDistanceMeters, const double lapLengthMeters, const int totalLaps) {
  const int clampedTotalLaps = totalLaps > 0 ? totalLaps : kDefaultRaceLapCount;
  const double validLapLength = positiveOr(lapLengthMeters, 0.0);
  if (validLapLength <= 0.0 || !std::isfinite(totalDistanceMeters) || totalDistanceMeters <= 0.0) {
    return 1;
  }
  const double completedLaps = std::floor(totalDistanceMeters / validLapLength);
  const long long lapNumber = static_cast<long long>(completedLaps) + 1;
  if (lapNumber < 1) {
    return 1;
  }
  if (lapNumber > clampedTotalLaps) {
    return clampedTotalLaps;
  }
  return static_cast<int>(lapNumber);
}

bool isRaceFinishedAtTotalDistance(const double totalDistanceMeters, const double lapLengthMeters, const int totalLaps) {
  const int clampedTotalLaps = totalLaps > 0 ? totalLaps : kDefaultRaceLapCount;
  if (!std::isfinite(totalDistanceMeters) || !std::isfinite(lapLengthMeters) || lapLengthMeters <= 0.0) {
    return false;
  }
  return totalDistanceMeters >= static_cast<double>(clampedTotalLaps) * lapLengthMeters;
}

int sectorOfLapDistance(const double distanceAlongLapMeters, const double lapLengthMeters) {
  const double validLapLength = positiveOr(lapLengthMeters, 0.0);
  if (validLapLength <= 0.0) {
    return 1;
  }
  const double fractionAlongLap = wrappedLapDistance(distanceAlongLapMeters, validLapLength) / validLapLength;
  const int sector = static_cast<int>(fractionAlongLap * static_cast<double>(kRaceSectorCount)) + 1;
  if (sector < 1) {
    return 1;
  }
  if (sector > kRaceSectorCount) {
    return kRaceSectorCount;
  }
  return sector;
}

double sectorEndDistanceMeters(const double distanceAlongLapMeters, const double lapLengthMeters) {
  const double validLapLength = positiveOr(lapLengthMeters, 0.0);
  if (validLapLength <= 0.0) {
    return 0.0;
  }
  const int sector = sectorOfLapDistance(distanceAlongLapMeters, validLapLength);
  return validLapLength * static_cast<double>(sector) / static_cast<double>(kRaceSectorCount);
}

std::string_view raceFlagLabel(const RaceFlag flag) {
  switch (flag) {
  case RaceFlag::Green:
    return kDefaultRaceHudStrings.greenFlagLabel;
  case RaceFlag::Yellow:
    return kDefaultRaceHudStrings.yellowFlagLabel;
  case RaceFlag::White:
    return kDefaultRaceHudStrings.whiteFlagLabel;
  case RaceFlag::Chequered:
    return kDefaultRaceHudStrings.chequeredFlagLabel;
  }
  return kDefaultRaceHudStrings.greenFlagLabel;
}

std::string_view raceFlagCssClass(const RaceFlag flag) {
  switch (flag) {
  case RaceFlag::Green:
    return "flag-green";
  case RaceFlag::Yellow:
    return "flag-yellow";
  case RaceFlag::White:
    return "flag-white";
  case RaceFlag::Chequered:
    return "flag-chequered";
  }
  return "flag-green";
}

RaceFlag raceFlagFor(const RaceFlagConditions& conditions) {
  if (conditions.isRaceFinished) {
    return RaceFlag::Chequered;
  }
  if (conditions.isPlayerOffTrackOrRecovering) {
    return RaceFlag::Yellow;
  }
  if (conditions.totalLaps > 0 && conditions.currentLap >= conditions.totalLaps) {
    return RaceFlag::White;
  }
  return RaceFlag::Green;
}

std::array<PaceRival, kPaceRivalCount> createPaceRivals(const std::uint64_t seed) {
  std::array<PaceRival, kPaceRivalCount> rivals{};
  constexpr std::uint64_t kPaceFactorComponent = 1;
  for (int rivalIndex = 0; rivalIndex < kPaceRivalCount; ++rivalIndex) {
    const auto index = static_cast<std::size_t>(rivalIndex);
    PaceRival rival;
    rival.name = kPaceRivalNames[index];
    rival.rivalIndex = rivalIndex;
    rival.paceFactor =
        kFastestPaceFactor + unitFromSeed(seed, static_cast<std::uint64_t>(rivalIndex), kPaceFactorComponent) * kPaceFactorSpread;
    // Nove rivais largam à frente do jogador e dez, atrás, escalonados de oito em oito metros.
    const int gridSlotFromPlayer = rivalIndex < 9 ? rivalIndex + 1 : -(rivalIndex - 8);
    rival.startOffsetMeters = static_cast<double>(gridSlotFromPlayer) * kRivalGridStaggerMeters;
    rivals[index] = rival;
  }
  return rivals;
}

double paceRivalLapTimeSeconds(const PaceRival& rival, const int lapIndexZeroBased, const double nominalLapTimeSeconds,
                               const std::uint64_t seed) {
  const double nominal = positiveOr(nominalLapTimeSeconds, kDefaultNominalLapTimeSeconds);
  const double paceFactor = positiveOr(rival.paceFactor, 1.0);
  const std::uint64_t lapComponent = static_cast<std::uint64_t>(lapIndexZeroBased > 0 ? lapIndexZeroBased : 0) + 2;
  const double variationUnit = unitFromSeed(seed, static_cast<std::uint64_t>(rival.rivalIndex), lapComponent);
  const double variationFactor = 1.0 + (variationUnit - 0.5) * 2.0 * kLapPaceVariationFraction;
  return nominal * paceFactor * variationFactor;
}

double paceRivalTotalDistanceMeters(const PaceRival& rival, const double elapsedSeconds, const double nominalLapTimeSeconds,
                                    const double lapLengthMeters, const std::uint64_t seed) {
  const double validLapLength = positiveOr(lapLengthMeters, 0.0);
  const double startOffset = finiteOrZero(rival.startOffsetMeters);
  if (validLapLength <= 0.0) {
    return startOffset;
  }
  double remainingSeconds = elapsedSeconds > 0.0 ? finiteOrZero(elapsedSeconds) : 0.0;
  double distanceMeters = startOffset;
  int lapIndex = 0;
  while (remainingSeconds > 0.0 && lapIndex < kMaximumProjectedLaps) {
    const double lapTimeSeconds = paceRivalLapTimeSeconds(rival, lapIndex, nominalLapTimeSeconds, seed);
    if (remainingSeconds < lapTimeSeconds) {
      distanceMeters += validLapLength * (remainingSeconds / lapTimeSeconds);
      break;
    }
    remainingSeconds -= lapTimeSeconds;
    distanceMeters += validLapLength;
    ++lapIndex;
  }
  return distanceMeters;
}

std::optional<double> gapSecondsForDistanceBehind(const double distanceBehindMeters, const double lapLengthMeters,
                                                  const double nominalLapTimeSeconds) {
  const double validLapLength = positiveOr(lapLengthMeters, 0.0);
  const double validNominal = positiveOr(nominalLapTimeSeconds, 0.0);
  if (validLapLength <= 0.0 || validNominal <= 0.0 || !std::isfinite(distanceBehindMeters)) {
    return std::nullopt;
  }
  const double behind = distanceBehindMeters > 0.0 ? distanceBehindMeters : 0.0;
  const double averageSpeedMetersPerSecond = validLapLength / validNominal;
  return behind / averageSpeedMetersPerSecond;
}

RaceClassification classifyRaceEntrants(std::vector<RaceEntrant> entrants, const double lapLengthMeters,
                                        const double nominalLapTimeSeconds) {
  std::sort(entrants.begin(), entrants.end(), [](const RaceEntrant& first, const RaceEntrant& second) {
    if (first.totalDistanceMeters != second.totalDistanceMeters) {
      return first.totalDistanceMeters > second.totalDistanceMeters;
    }
    if (first.name != second.name) {
      return first.name < second.name;
    }
    return first.isPlayer && !second.isPlayer;
  });

  RaceClassification classification;
  classification.entrants.reserve(entrants.size());
  for (std::size_t entrantIndex = 0; entrantIndex < entrants.size(); ++entrantIndex) {
    const RaceEntrant& entrant = entrants[entrantIndex];
    ClassifiedEntrant classified;
    classified.position = static_cast<int>(entrantIndex) + 1;
    classified.isPlayer = entrant.isPlayer;
    classified.name = entrant.name;
    classified.totalDistanceMeters = entrant.totalDistanceMeters;
    if (entrantIndex > 0) {
      const double distanceBehindAhead = entrants[entrantIndex - 1].totalDistanceMeters - entrant.totalDistanceMeters;
      classified.gapToCarAheadSeconds = gapSecondsForDistanceBehind(distanceBehindAhead, lapLengthMeters, nominalLapTimeSeconds);
    }
    if (entrant.isPlayer) {
      classification.playerPosition = classified.position;
      classification.playerGapToCarAheadSeconds = classified.gapToCarAheadSeconds;
    }
    classification.entrants.push_back(classified);
  }
  return classification;
}

std::vector<RaceEntrant> raceEntrantsAtElapsedTime(const double playerTotalDistanceMeters,
                                                   const std::array<PaceRival, kPaceRivalCount>& rivals, const double elapsedSeconds,
                                                   const double nominalLapTimeSeconds, const double lapLengthMeters,
                                                   const std::uint64_t seed) {
  std::vector<RaceEntrant> entrants;
  entrants.reserve(rivals.size() + 1);
  RaceEntrant player;
  player.isPlayer = true;
  player.name = kDefaultRaceHudStrings.youLabel;
  player.totalDistanceMeters = finiteOrZero(playerTotalDistanceMeters);
  entrants.push_back(player);
  for (const PaceRival& rival : rivals) {
    RaceEntrant entrant;
    entrant.isPlayer = false;
    entrant.name = rival.name;
    entrant.totalDistanceMeters = paceRivalTotalDistanceMeters(rival, elapsedSeconds, nominalLapTimeSeconds, lapLengthMeters, seed);
    entrants.push_back(entrant);
  }
  return entrants;
}

} // namespace vehiclecraft::race
