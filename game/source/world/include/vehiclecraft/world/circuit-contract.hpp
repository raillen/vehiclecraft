#pragma once

#include <array>
#include <expected>
#include <filesystem>
#include <string>
#include <vector>

#include <nlohmann/json.hpp>

#include "vehiclecraft/sim/drive-physics.hpp"
#include "vehiclecraft/sim/terrain.hpp"
#include "vehiclecraft/world/contract-error.hpp"

namespace vehiclecraft::world {

struct CircuitSurfaceBands {
  double asphaltHalfWidthMeters = 0.0;
  double kerbOuterMeters = 0.0;
  // Indexed by TrackSurfaceKind: asphalt, sidewalk, grass.
  std::array<sim::TrackSurface, 3> surfacesByKind;
};

// The Pirulito circuit (`vehiclecraft.circuit` version 1), validated at the border.
struct CircuitDefinition {
  std::string name;
  double widthMeters = 0.0;
  double halfWidthMeters = 0.0;
  double kerbWidthMeters = 0.0;
  double guardrailOffsetMeters = 0.0;
  double lengthMeters = 0.0;
  int sampleCount = 0;
  std::vector<sim::TrackPoint> centerline;
  std::vector<sim::TrackPoint> tangents;
  std::vector<sim::TrackPoint> outwardNormals;
  std::vector<sim::TrackPoint> innerEdge;
  std::vector<sim::TrackPoint> outerEdge;
  std::vector<sim::TrackPoint> innerKerbEdge;
  std::vector<sim::TrackPoint> outerKerbEdge;
  std::vector<sim::TrackPoint> guardrailLine;
  std::vector<sim::TrackRing> walls;
  double startXMeters = 0.0;
  double startZMeters = 0.0;
  double startHeadingRadians = 0.0;
  double pirulitoXMeters = 0.0;
  double pirulitoZMeters = 0.0;
  sim::TerrainGrid terrain;
  std::vector<sim::TrackBump> bumps;
  CircuitSurfaceBands surfaceBands;

  // Surface under a point, by distance band from the nearest centerline sample.
  sim::TrackSurface surfaceAtPoint(double xMeters, double zMeters) const;
  // Ground under the two axles from the circuit terrain and bumps.
  sim::GroundUnderAxles groundAtAxles(double xMeters, double zMeters, double headingRadians, double wheelbaseMeters) const;
  // Index of the centerline sample nearest a world point.
  int nearestSampleIndex(double xMeters, double zMeters) const;

  sim::SurfaceSampler surfaceSampler() const;
  sim::GroundSampler groundSampler() const;
};

// Signed steps from one sample to the next around the loop, wrapped to the shorter way round.
int circuitSampleDelta(int previousIndex, int nextIndex, int sampleCount);

std::expected<CircuitDefinition, ContractError> loadCircuitContract(const nlohmann::json& document);
std::expected<CircuitDefinition, ContractError> loadCircuitContractFile(const std::filesystem::path& filePath);

} // namespace vehiclecraft::world
