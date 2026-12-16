#include "vehiclecraft/sim/ring-index.hpp"

#include <algorithm>

namespace vehiclecraft::sim {

std::vector<int> segmentsNearRing(const TrackRing& ring, const double xMeters, const double zMeters, const double radiusMeters) {
  std::vector<int> segments;
  if (ring.empty()) {
    return segments;
  }
  for (std::size_t index = 0; index < ring.size(); ++index) {
    const TrackPoint& firstPoint = ring[index];
    const TrackPoint& secondPoint = ring[(index + 1) % ring.size()];
    const double minimumX = std::min(firstPoint.xMeters, secondPoint.xMeters) - radiusMeters;
    const double maximumX = std::max(firstPoint.xMeters, secondPoint.xMeters) + radiusMeters;
    const double minimumZ = std::min(firstPoint.zMeters, secondPoint.zMeters) - radiusMeters;
    const double maximumZ = std::max(firstPoint.zMeters, secondPoint.zMeters) + radiusMeters;
    if (xMeters >= minimumX && xMeters <= maximumX && zMeters >= minimumZ && zMeters <= maximumZ) {
      segments.push_back(static_cast<int>(index));
    }
  }
  return segments;
}

} // namespace vehiclecraft::sim
