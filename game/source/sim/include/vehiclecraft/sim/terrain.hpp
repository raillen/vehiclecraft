#pragma once

#include <vector>

namespace vehiclecraft::sim {

// Regular height grid in the play frame (the circuit contract carries it as JSON).
struct TerrainGrid {
  double originXMeters = 0.0;
  double originZMeters = 0.0;
  double stepXMeters = 1.0;
  double stepZMeters = 1.0;
  int columns = 0;
  int rows = 0;
  std::vector<double> heightsMeters;
};

// Bilinear height at (x, z); outside the grid the border height continues flat.
double sampleTerrainHeight(const TerrainGrid& terrainGrid, double xMeters, double zMeters);

struct TrackBump {
  double xMeters = 0.0;
  double zMeters = 0.0;
  double headingRadians = 0.0;
  double spanMeters = 0.0;
};

} // namespace vehiclecraft::sim
