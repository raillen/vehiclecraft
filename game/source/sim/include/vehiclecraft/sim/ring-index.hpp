#pragma once

#include <vector>

#include "vehiclecraft/sim/drive-physics.hpp"

namespace vehiclecraft::sim {

// Every segment of the closed ring whose bounding box may lie within the radius of (x, z), in ascending order (a superset).
// The TypeScript model answers through a lazily built spatial grid; here the same superset is produced by a bounding-box
// filter, which keeps the segment order (and therefore every floating point result) identical.
std::vector<int> segmentsNearRing(const TrackRing& ring, double xMeters, double zMeters, double radiusMeters);

} // namespace vehiclecraft::sim
