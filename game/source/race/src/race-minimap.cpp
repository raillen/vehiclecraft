#include "vehiclecraft/race/race-minimap.hpp"

#include <algorithm>
#include <cmath>

namespace vehiclecraft::race {
namespace {

constexpr double kDefaultBoxAspectRatio = 1.6;

double finiteOrZero(const double value) {
  return std::isfinite(value) ? value : 0.0;
}

double wrappedFraction(const double fraction) {
  double wrapped = std::fmod(finiteOrZero(fraction), 1.0);
  if (wrapped < 0.0) {
    wrapped += 1.0;
  }
  return wrapped;
}

struct TrackBounds {
  double minimumX = 0.0;
  double maximumX = 0.0;
  double minimumZ = 0.0;
  double maximumZ = 0.0;
};

TrackBounds boundsOf(const std::vector<RaceTrackPoint>& trackPoints) {
  TrackBounds bounds;
  bounds.minimumX = trackPoints.front().xMeters;
  bounds.maximumX = trackPoints.front().xMeters;
  bounds.minimumZ = trackPoints.front().zMeters;
  bounds.maximumZ = trackPoints.front().zMeters;
  for (const RaceTrackPoint& point : trackPoints) {
    bounds.minimumX = std::min(bounds.minimumX, point.xMeters);
    bounds.maximumX = std::max(bounds.maximumX, point.xMeters);
    bounds.minimumZ = std::min(bounds.minimumZ, point.zMeters);
    bounds.maximumZ = std::max(bounds.maximumZ, point.zMeters);
  }
  return bounds;
}

// Comprimento total do laço normalizado e comprimento acumulado em cada vértice.
struct NormalizedTraceLengths {
  std::vector<double> accumulatedMeters;
  double totalMeters = 0.0;
};

NormalizedTraceLengths lengthsOf(const std::vector<NormalizedTrackPoint>& normalizedTrace) {
  NormalizedTraceLengths lengths;
  lengths.accumulatedMeters.reserve(normalizedTrace.size());
  double accumulated = 0.0;
  for (std::size_t pointIndex = 0; pointIndex < normalizedTrace.size(); ++pointIndex) {
    lengths.accumulatedMeters.push_back(accumulated);
    const NormalizedTrackPoint& current = normalizedTrace[pointIndex];
    const NormalizedTrackPoint& next = normalizedTrace[(pointIndex + 1) % normalizedTrace.size()];
    accumulated += std::hypot(next.x - current.x, next.y - current.y);
  }
  lengths.totalMeters = accumulated;
  return lengths;
}

} // namespace

std::vector<NormalizedTrackPoint> projectTrackPointsToBox(const std::vector<RaceTrackPoint>& trackPoints, const double boxAspectRatio) {
  std::vector<NormalizedTrackPoint> projected;
  projected.reserve(trackPoints.size());
  if (trackPoints.empty()) {
    return projected;
  }

  const double validAspect = (std::isfinite(boxAspectRatio) && boxAspectRatio > 0.0) ? boxAspectRatio : kDefaultBoxAspectRatio;
  const TrackBounds naturalBounds = boundsOf(trackPoints);
  const double naturalExtentX = std::max(0.0, naturalBounds.maximumX - naturalBounds.minimumX);
  const double naturalExtentZ = std::max(0.0, naturalBounds.maximumZ - naturalBounds.minimumZ);

  // Sem extensão nos dois eixos não há traçado para projetar: tudo fica no centro da caixa.
  if (naturalExtentX <= 0.0 && naturalExtentZ <= 0.0) {
    projected.assign(trackPoints.size(), NormalizedTrackPoint{0.5, 0.5});
    return projected;
  }

  // Gira o traçado em passos finos e fica com o ângulo cujo retângulo envolvente tem o aspecto mais próximo da caixa
  // (minimiza a sobra de escala); empates mantêm o primeiro ângulo, então a projeção é determinística.
  constexpr int kRotationStepCount = 1800;
  constexpr double kRotationStepRadians = 3.14159265358979323846 / static_cast<double>(kRotationStepCount);
  double bestAngleRadians = 0.0;
  double bestMismatch = 0.0;
  TrackBounds bestBounds = naturalBounds;
  for (int stepIndex = 0; stepIndex < kRotationStepCount; ++stepIndex) {
    const double angleRadians = static_cast<double>(stepIndex) * kRotationStepRadians;
    const double cosine = std::cos(angleRadians);
    const double sine = std::sin(angleRadians);
    TrackBounds rotatedBounds;
    rotatedBounds.minimumX = trackPoints.front().xMeters * cosine - trackPoints.front().zMeters * sine;
    rotatedBounds.maximumX = rotatedBounds.minimumX;
    rotatedBounds.minimumZ = trackPoints.front().xMeters * sine + trackPoints.front().zMeters * cosine;
    rotatedBounds.maximumZ = rotatedBounds.minimumZ;
    for (const RaceTrackPoint& point : trackPoints) {
      const double rotatedX = point.xMeters * cosine - point.zMeters * sine;
      const double rotatedZ = point.xMeters * sine + point.zMeters * cosine;
      rotatedBounds.minimumX = std::min(rotatedBounds.minimumX, rotatedX);
      rotatedBounds.maximumX = std::max(rotatedBounds.maximumX, rotatedX);
      rotatedBounds.minimumZ = std::min(rotatedBounds.minimumZ, rotatedZ);
      rotatedBounds.maximumZ = std::max(rotatedBounds.maximumZ, rotatedZ);
    }
    const double extentX = rotatedBounds.maximumX - rotatedBounds.minimumX;
    const double extentZ = rotatedBounds.maximumZ - rotatedBounds.minimumZ;
    if (extentX <= 0.0 || extentZ <= 0.0) {
      continue;
    }
    const double mismatch = std::fabs(std::log((extentX / extentZ) / validAspect));
    if (stepIndex == 0 || mismatch < bestMismatch) {
      bestMismatch = mismatch;
      bestAngleRadians = angleRadians;
      bestBounds = rotatedBounds;
    }
  }

  const double cosine = std::cos(bestAngleRadians);
  const double sine = std::sin(bestAngleRadians);
  const double extentX = std::max(0.0, bestBounds.maximumX - bestBounds.minimumX);
  const double extentZ = std::max(0.0, bestBounds.maximumZ - bestBounds.minimumZ);
  // A caixa é tratada em "largura x altura" com altura 1 e largura validAspect; a escala é uniforme em pixels.
  double scale = 0.0;
  if (extentX > 0.0 && extentZ > 0.0) {
    scale = std::min(validAspect / extentX, 1.0 / extentZ);
  } else if (extentX > 0.0) {
    scale = validAspect / extentX;
  } else {
    scale = 1.0 / extentZ;
  }
  const double originPixelsX = (validAspect - extentX * scale) * 0.5 - bestBounds.minimumX * scale;
  const double originPixelsY = (1.0 - extentZ * scale) * 0.5 + bestBounds.maximumZ * scale;
  for (const RaceTrackPoint& point : trackPoints) {
    const double rotatedX = point.xMeters * cosine - point.zMeters * sine;
    const double rotatedZ = point.xMeters * sine + point.zMeters * cosine;
    NormalizedTrackPoint normalizedPoint;
    normalizedPoint.x = (originPixelsX + rotatedX * scale) / validAspect;
    normalizedPoint.y = originPixelsY - rotatedZ * scale;
    projected.push_back(normalizedPoint);
  }
  return projected;
}

double lapFractionForTotalDistance(const double totalDistanceMeters, const double lapLengthMeters) {
  if (!std::isfinite(lapLengthMeters) || lapLengthMeters <= 0.0) {
    return 0.0;
  }
  return wrappedFraction(finiteOrZero(totalDistanceMeters) / lapLengthMeters);
}

NormalizedTrackPoint normalizedPointAtLapFraction(const std::vector<NormalizedTrackPoint>& normalizedTrace, const double lapFraction,
                                                  double& tangentAngleRadians) {
  tangentAngleRadians = 0.0;
  if (normalizedTrace.empty()) {
    return NormalizedTrackPoint{0.5, 0.5};
  }
  if (normalizedTrace.size() == 1) {
    return normalizedTrace.front();
  }

  const NormalizedTraceLengths lengths = lengthsOf(normalizedTrace);
  if (lengths.totalMeters <= 0.0) {
    return normalizedTrace.front();
  }

  const double targetDistance = wrappedFraction(lapFraction) * lengths.totalMeters;
  for (std::size_t pointIndex = 0; pointIndex < normalizedTrace.size(); ++pointIndex) {
    const NormalizedTrackPoint& current = normalizedTrace[pointIndex];
    const NormalizedTrackPoint& next = normalizedTrace[(pointIndex + 1) % normalizedTrace.size()];
    const double segmentStart = lengths.accumulatedMeters[pointIndex];
    const double segmentLength = std::hypot(next.x - current.x, next.y - current.y);
    if (segmentLength <= targetDistance - segmentStart && pointIndex + 1 < normalizedTrace.size()) {
      continue;
    }
    if (segmentLength <= 0.0) {
      tangentAngleRadians = 0.0;
      return current;
    }
    const double segmentFraction = std::clamp((targetDistance - segmentStart) / segmentLength, 0.0, 1.0);
    tangentAngleRadians = std::atan2(next.y - current.y, next.x - current.x);
    NormalizedTrackPoint pointOnTrace;
    pointOnTrace.x = current.x + (next.x - current.x) * segmentFraction;
    pointOnTrace.y = current.y + (next.y - current.y) * segmentFraction;
    return pointOnTrace;
  }
  tangentAngleRadians = 0.0;
  return normalizedTrace.front();
}

double sectorEndLapFraction(const int sector) {
  int clampedSector = sector;
  if (clampedSector < 1) {
    clampedSector = 1;
  }
  if (clampedSector > 3) {
    clampedSector = 3;
  }
  return static_cast<double>(clampedSector) / 3.0;
}

} // namespace vehiclecraft::race
