#include "vehiclecraft/sim/terrain.hpp"

#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::sim {
namespace {

double heightAtCell(const TerrainGrid& terrainGrid, const int rowIndex, const int columnIndex) {
  const auto index = static_cast<std::size_t>(rowIndex * terrainGrid.columns + columnIndex);
  return index < terrainGrid.heightsMeters.size() ? terrainGrid.heightsMeters[index] : 0.0;
}

} // namespace

double sampleTerrainHeight(const TerrainGrid& terrainGrid, const double xMeters, const double zMeters) {
  if (terrainGrid.columns < 2 || terrainGrid.rows < 2) {
    return heightAtCell(terrainGrid, 0, 0);
  }
  const double column =
      clampValue((xMeters - terrainGrid.originXMeters) / terrainGrid.stepXMeters, 0.0, static_cast<double>(terrainGrid.columns - 1));
  const double row =
      clampValue((zMeters - terrainGrid.originZMeters) / terrainGrid.stepZMeters, 0.0, static_cast<double>(terrainGrid.rows - 1));
  // `column` and `row` are already clamped to the grid, so truncation toward zero is the floor.
  int leftColumn = static_cast<int>(column);
  if (leftColumn > terrainGrid.columns - 2) {
    leftColumn = terrainGrid.columns - 2;
  }
  int topRow = static_cast<int>(row);
  if (topRow > terrainGrid.rows - 2) {
    topRow = terrainGrid.rows - 2;
  }
  const double across = column - static_cast<double>(leftColumn);
  const double down = row - static_cast<double>(topRow);
  const double northernHeight =
      heightAtCell(terrainGrid, topRow, leftColumn) * (1.0 - across) + heightAtCell(terrainGrid, topRow, leftColumn + 1) * across;
  const double southernHeight =
      heightAtCell(terrainGrid, topRow + 1, leftColumn) * (1.0 - across) + heightAtCell(terrainGrid, topRow + 1, leftColumn + 1) * across;
  return northernHeight * (1.0 - down) + southernHeight * down;
}

} // namespace vehiclecraft::sim
