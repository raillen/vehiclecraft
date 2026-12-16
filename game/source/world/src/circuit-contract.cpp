#include "vehiclecraft/world/circuit-contract.hpp"

#include <cmath>

#include "contract-json.hpp"
#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::world {
namespace {

using namespace json_detail;

std::expected<std::vector<sim::TrackPoint>, ContractError> loadPointRing(const nlohmann::json& document, const std::string& fieldName,
                                                                         const std::string& path, const int expectedCount) {
  auto fieldResult = requireField(document, fieldName, path);
  if (!fieldResult) {
    return std::unexpected(fieldResult.error());
  }
  const nlohmann::json& ringDocument = **fieldResult;
  const std::string ringPath = path + "." + fieldName;
  if (!ringDocument.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, ringPath, "esperada uma lista de pontos"));
  }
  if (expectedCount > 0 && static_cast<int>(ringDocument.size()) != expectedCount) {
    return std::unexpected(
        makeError(ContractError::Kind::SizeMismatch, ringPath,
                  "esperados " + std::to_string(expectedCount) + " pontos, vieram " + std::to_string(ringDocument.size())));
  }
  std::vector<sim::TrackPoint> points;
  points.reserve(ringDocument.size());
  for (std::size_t index = 0; index < ringDocument.size(); ++index) {
    auto pointResult = requireNumberArray<2>(ringDocument[index], ringPath + "[" + std::to_string(index) + "]");
    if (!pointResult) {
      return std::unexpected(pointResult.error());
    }
    points.push_back(sim::TrackPoint{(*pointResult)[0], (*pointResult)[1]});
  }
  return points;
}

} // namespace

sim::TrackSurface CircuitDefinition::surfaceAtPoint(const double xMeters, const double zMeters) const {
  const int nearestIndex = nearestSampleIndex(xMeters, zMeters);
  const sim::TrackPoint& centerPoint = centerline[static_cast<std::size_t>(nearestIndex)];
  const sim::TrackPoint& outwardNormal = outwardNormals[static_cast<std::size_t>(nearestIndex)];
  const double offsetMeters = sim::absoluteValueOf((xMeters - centerPoint.xMeters) * outwardNormal.xMeters +
                                                   (zMeters - centerPoint.zMeters) * outwardNormal.zMeters);
  if (offsetMeters <= surfaceBands.asphaltHalfWidthMeters) {
    return surfaceBands.surfacesByKind[static_cast<std::size_t>(sim::TrackSurfaceKind::Asphalt)];
  }
  if (offsetMeters <= surfaceBands.kerbOuterMeters) {
    return surfaceBands.surfacesByKind[static_cast<std::size_t>(sim::TrackSurfaceKind::Sidewalk)];
  }
  return surfaceBands.surfacesByKind[static_cast<std::size_t>(sim::TrackSurfaceKind::Grass)];
}

sim::GroundUnderAxles CircuitDefinition::groundAtAxles(const double xMeters, const double zMeters, const double headingRadians,
                                                       const double wheelbaseMeters) const {
  return sim::groundHeightAtAxles(xMeters, zMeters, headingRadians, wheelbaseMeters, bumps, terrain);
}

int CircuitDefinition::nearestSampleIndex(const double xMeters, const double zMeters) const {
  int nearestIndex = 0;
  double nearestDistance = std::numeric_limits<double>::infinity();
  for (std::size_t index = 0; index < centerline.size(); ++index) {
    const double distance = sim::hypotenuseOf(centerline[index].xMeters - xMeters, centerline[index].zMeters - zMeters);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = static_cast<int>(index);
    }
  }
  return nearestIndex;
}

sim::SurfaceSampler CircuitDefinition::surfaceSampler() const {
  return [this](const double xMeters, const double zMeters) { return surfaceAtPoint(xMeters, zMeters); };
}

sim::GroundSampler CircuitDefinition::groundSampler() const {
  return [this](const double xMeters, const double zMeters, const double headingRadians, const double wheelbaseMeters) {
    return groundAtAxles(xMeters, zMeters, headingRadians, wheelbaseMeters);
  };
}

int circuitSampleDelta(const int previousIndex, const int nextIndex, const int sampleCount) {
  int delta = nextIndex - previousIndex;
  if (delta > sampleCount / 2) {
    delta -= sampleCount;
  }
  if (delta < -sampleCount / 2) {
    delta += sampleCount;
  }
  return delta;
}

std::expected<CircuitDefinition, ContractError> loadCircuitContract(const nlohmann::json& document) {
  if (auto headerResult = checkContractHeader(document, "vehiclecraft.circuit"); !headerResult) {
    return std::unexpected(headerResult.error());
  }
  CircuitDefinition definition;
  auto nameResult = requireStringField(document, "name", "$");
  if (!nameResult) {
    return std::unexpected(nameResult.error());
  }
  definition.name = *nameResult;
  const std::array<const char*, 4> positiveFieldNames{"widthMeters", "halfWidthMeters", "kerbWidthMeters", "guardrailOffsetMeters"};
  std::array<double*, 4> positiveFieldTargets{&definition.widthMeters, &definition.halfWidthMeters, &definition.kerbWidthMeters,
                                              &definition.guardrailOffsetMeters};
  for (std::size_t index = 0; index < positiveFieldNames.size(); ++index) {
    auto fieldResult = requireNumberField(document, positiveFieldNames[index], "$");
    if (!fieldResult) {
      return std::unexpected(fieldResult.error());
    }
    *positiveFieldTargets[index] = *fieldResult;
    if (auto rangeCheck = requirePositive(*fieldResult, std::string("$.") + positiveFieldNames[index], "o valor"); !rangeCheck) {
      return std::unexpected(rangeCheck.error());
    }
  }
  auto sampleCountResult = requireNumberField(document, "sampleCount", "$");
  if (!sampleCountResult) {
    return std::unexpected(sampleCountResult.error());
  }
  if (*sampleCountResult < 3.0 || *sampleCountResult != std::floor(*sampleCountResult)) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, "$.sampleCount", "o número de amostras precisa ser inteiro e pelo menos 3"));
  }
  definition.sampleCount = static_cast<int>(*sampleCountResult);
  auto lengthResult = requireNumberField(document, "lengthMeters", "$");
  if (!lengthResult) {
    return std::unexpected(lengthResult.error());
  }
  definition.lengthMeters = *lengthResult;
  if (auto rangeCheck = requirePositive(definition.lengthMeters, "$.lengthMeters", "o comprimento da volta"); !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto centerlineResult = loadPointRing(document, "centerline", "$", definition.sampleCount);
  if (!centerlineResult) {
    return std::unexpected(centerlineResult.error());
  }
  definition.centerline = *centerlineResult;
  const std::array<const char*, 7> ringFieldNames{"tangents",      "outwardNormals", "innerEdge",    "outerEdge",
                                                  "innerKerbEdge", "outerKerbEdge",  "guardrailLine"};
  std::array<std::vector<sim::TrackPoint>*, 7> ringTargets{&definition.tangents,     &definition.outwardNormals, &definition.innerEdge,
                                                           &definition.outerEdge,    &definition.innerKerbEdge,  &definition.outerKerbEdge,
                                                           &definition.guardrailLine};
  for (std::size_t index = 0; index < ringFieldNames.size(); ++index) {
    auto ringResult = loadPointRing(document, ringFieldNames[index], "$", definition.sampleCount);
    if (!ringResult) {
      return std::unexpected(ringResult.error());
    }
    *ringTargets[index] = *ringResult;
  }
  auto wallsResult = requireField(document, "walls", "$");
  if (!wallsResult) {
    return std::unexpected(wallsResult.error());
  }
  const nlohmann::json& wallsDocument = **wallsResult;
  if (!wallsDocument.is_array() || wallsDocument.empty()) {
    return std::unexpected(makeError(ContractError::Kind::SizeMismatch, "$.walls", "é preciso pelo menos um anel de muro"));
  }
  for (std::size_t ringIndex = 0; ringIndex < wallsDocument.size(); ++ringIndex) {
    const nlohmann::json& ringDocument = wallsDocument[ringIndex];
    const std::string ringPath = "$.walls[" + std::to_string(ringIndex) + "]";
    if (!ringDocument.is_array() || static_cast<int>(ringDocument.size()) != definition.sampleCount) {
      return std::unexpected(makeError(ContractError::Kind::SizeMismatch, ringPath,
                                       "cada anel de muro precisa ter o mesmo número de amostras da linha de centro"));
    }
    sim::TrackRing ring;
    ring.reserve(ringDocument.size());
    for (std::size_t pointIndex = 0; pointIndex < ringDocument.size(); ++pointIndex) {
      auto pointResult = requireNumberArray<2>(ringDocument[pointIndex], ringPath + "[" + std::to_string(pointIndex) + "]");
      if (!pointResult) {
        return std::unexpected(pointResult.error());
      }
      ring.push_back(sim::TrackPoint{(*pointResult)[0], (*pointResult)[1]});
    }
    definition.walls.push_back(ring);
  }
  auto startResult = requireField(document, "start", "$");
  if (!startResult) {
    return std::unexpected(startResult.error());
  }
  auto startXResult = requireNumberField(**startResult, "x", "$.start");
  if (!startXResult) {
    return std::unexpected(startXResult.error());
  }
  auto startZResult = requireNumberField(**startResult, "z", "$.start");
  if (!startZResult) {
    return std::unexpected(startZResult.error());
  }
  auto startHeadingResult = requireNumberField(**startResult, "heading", "$.start");
  if (!startHeadingResult) {
    return std::unexpected(startHeadingResult.error());
  }
  definition.startXMeters = *startXResult;
  definition.startZMeters = *startZResult;
  definition.startHeadingRadians = *startHeadingResult;
  auto pirulitoResult = requireNumberArrayField<2>(document, "pirulitoPosition", "$");
  if (!pirulitoResult) {
    return std::unexpected(pirulitoResult.error());
  }
  definition.pirulitoXMeters = (*pirulitoResult)[0];
  definition.pirulitoZMeters = (*pirulitoResult)[1];
  auto terrainResult = requireField(document, "terrain", "$");
  if (!terrainResult) {
    return std::unexpected(terrainResult.error());
  }
  const nlohmann::json& terrainDocument = **terrainResult;
  const std::string terrainPath = "$.terrain";
  auto originXResult = requireNumberField(terrainDocument, "originX", terrainPath);
  if (!originXResult) {
    return std::unexpected(originXResult.error());
  }
  definition.terrain.originXMeters = *originXResult;
  auto originZResult = requireNumberField(terrainDocument, "originZ", terrainPath);
  if (!originZResult) {
    return std::unexpected(originZResult.error());
  }
  definition.terrain.originZMeters = *originZResult;
  auto stepXResult = requireNumberField(terrainDocument, "stepX", terrainPath);
  if (!stepXResult) {
    return std::unexpected(stepXResult.error());
  }
  definition.terrain.stepXMeters = *stepXResult;
  if (auto rangeCheck = requirePositive(definition.terrain.stepXMeters, terrainPath + ".stepX", "o passo do terreno"); !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto stepZResult = requireNumberField(terrainDocument, "stepZ", terrainPath);
  if (!stepZResult) {
    return std::unexpected(stepZResult.error());
  }
  definition.terrain.stepZMeters = *stepZResult;
  if (auto rangeCheck = requirePositive(definition.terrain.stepZMeters, terrainPath + ".stepZ", "o passo do terreno"); !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto columnsResult = requireNumberField(terrainDocument, "columns", terrainPath);
  if (!columnsResult) {
    return std::unexpected(columnsResult.error());
  }
  auto rowsResult = requireNumberField(terrainDocument, "rows", terrainPath);
  if (!rowsResult) {
    return std::unexpected(rowsResult.error());
  }
  if (*columnsResult < 2.0 || *columnsResult != std::floor(*columnsResult) || *rowsResult < 2.0 || *rowsResult != std::floor(*rowsResult)) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, terrainPath, "as dimensões do terreno precisam ser inteiras e pelo menos 2"));
  }
  definition.terrain.columns = static_cast<int>(*columnsResult);
  definition.terrain.rows = static_cast<int>(*rowsResult);
  auto heightsResult = requireField(terrainDocument, "heights", terrainPath);
  if (!heightsResult) {
    return std::unexpected(heightsResult.error());
  }
  const nlohmann::json& heightsDocument = **heightsResult;
  const std::size_t expectedHeightCount = static_cast<std::size_t>(definition.terrain.columns * definition.terrain.rows);
  if (!heightsDocument.is_array() || heightsDocument.size() != expectedHeightCount) {
    return std::unexpected(
        makeError(ContractError::Kind::SizeMismatch, terrainPath + ".heights", "o terreno precisa ter colunas × linhas alturas"));
  }
  definition.terrain.heightsMeters.reserve(expectedHeightCount);
  for (std::size_t index = 0; index < heightsDocument.size(); ++index) {
    auto heightResult = requireFiniteNumber(heightsDocument[index], terrainPath + ".heights[" + std::to_string(index) + "]");
    if (!heightResult) {
      return std::unexpected(heightResult.error());
    }
    definition.terrain.heightsMeters.push_back(*heightResult);
  }
  auto bumpsResult = requireField(document, "bumps", "$");
  if (!bumpsResult) {
    return std::unexpected(bumpsResult.error());
  }
  const nlohmann::json& bumpsDocument = **bumpsResult;
  if (!bumpsDocument.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, "$.bumps", "esperada uma lista de lombadas"));
  }
  for (std::size_t index = 0; index < bumpsDocument.size(); ++index) {
    const nlohmann::json& bumpDocument = bumpsDocument[index];
    const std::string bumpPath = "$.bumps[" + std::to_string(index) + "]";
    sim::TrackBump bump;
    auto bumpXResult = requireNumberField(bumpDocument, "x", bumpPath);
    if (!bumpXResult) {
      return std::unexpected(bumpXResult.error());
    }
    bump.xMeters = *bumpXResult;
    auto bumpZResult = requireNumberField(bumpDocument, "z", bumpPath);
    if (!bumpZResult) {
      return std::unexpected(bumpZResult.error());
    }
    bump.zMeters = *bumpZResult;
    auto bumpHeadingResult = requireNumberField(bumpDocument, "heading", bumpPath);
    if (!bumpHeadingResult) {
      return std::unexpected(bumpHeadingResult.error());
    }
    bump.headingRadians = *bumpHeadingResult;
    auto bumpSpanResult = requireNumberField(bumpDocument, "span", bumpPath);
    if (!bumpSpanResult) {
      return std::unexpected(bumpSpanResult.error());
    }
    bump.spanMeters = *bumpSpanResult;
    if (auto rangeCheck = requirePositive(bump.spanMeters, bumpPath + ".span", "a largura da lombada"); !rangeCheck) {
      return std::unexpected(rangeCheck.error());
    }
    definition.bumps.push_back(bump);
  }
  auto surfaceBandsResult = requireField(document, "surfaceBands", "$");
  if (!surfaceBandsResult) {
    return std::unexpected(surfaceBandsResult.error());
  }
  const nlohmann::json& surfaceBandsDocument = **surfaceBandsResult;
  auto asphaltHalfResult = requireNumberField(surfaceBandsDocument, "asphaltHalfWidthMeters", "$.surfaceBands");
  if (!asphaltHalfResult) {
    return std::unexpected(asphaltHalfResult.error());
  }
  definition.surfaceBands.asphaltHalfWidthMeters = *asphaltHalfResult;
  if (auto rangeCheck = requirePositive(definition.surfaceBands.asphaltHalfWidthMeters, "$.surfaceBands.asphaltHalfWidthMeters",
                                        "a meia-largura do asfalto");
      !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto kerbOuterResult = requireNumberField(surfaceBandsDocument, "kerbOuterMeters", "$.surfaceBands");
  if (!kerbOuterResult) {
    return std::unexpected(kerbOuterResult.error());
  }
  definition.surfaceBands.kerbOuterMeters = *kerbOuterResult;
  if (!(definition.surfaceBands.kerbOuterMeters > definition.surfaceBands.asphaltHalfWidthMeters)) {
    return std::unexpected(makeError(ContractError::Kind::OutOfRange, "$.surfaceBands.kerbOuterMeters",
                                     "a faixa da zebra precisa passar da borda do asfalto"));
  }
  auto surfacesResult = requireField(surfaceBandsDocument, "surfaces", "$.surfaceBands");
  if (!surfacesResult) {
    return std::unexpected(surfacesResult.error());
  }
  const std::array<const char*, 3> surfaceFieldNames{"asphalt", "sidewalk", "grass"};
  const std::array<sim::TrackSurfaceKind, 3> surfaceKinds{sim::TrackSurfaceKind::Asphalt, sim::TrackSurfaceKind::Sidewalk,
                                                          sim::TrackSurfaceKind::Grass};
  for (std::size_t index = 0; index < surfaceFieldNames.size(); ++index) {
    auto surfaceResult = requireField(**surfacesResult, surfaceFieldNames[index], "$.surfaceBands.surfaces");
    if (!surfaceResult) {
      return std::unexpected(surfaceResult.error());
    }
    const std::string surfacePath = std::string("$.surfaceBands.surfaces.") + surfaceFieldNames[index];
    auto frictionResult = requireNumberField(**surfaceResult, "frictionFactor", surfacePath);
    if (!frictionResult) {
      return std::unexpected(frictionResult.error());
    }
    auto rollingResult = requireNumberField(**surfaceResult, "rollingResistanceFactor", surfacePath);
    if (!rollingResult) {
      return std::unexpected(rollingResult.error());
    }
    if (*frictionResult < 0.0) {
      return std::unexpected(
          makeError(ContractError::Kind::OutOfRange, surfacePath + ".frictionFactor", "o fator de atrito não pode ser negativo"));
    }
    if (*rollingResult < 0.0) {
      return std::unexpected(makeError(ContractError::Kind::OutOfRange, surfacePath + ".rollingResistanceFactor",
                                       "o fator de rolamento não pode ser negativo"));
    }
    definition.surfaceBands.surfacesByKind[index] = sim::TrackSurface{surfaceKinds[index], *frictionResult, *rollingResult};
  }
  return definition;
}

std::expected<CircuitDefinition, ContractError> loadCircuitContractFile(const std::filesystem::path& filePath) {
  auto documentResult = parseJsonFile(filePath);
  if (!documentResult) {
    return std::unexpected(documentResult.error());
  }
  return loadCircuitContract(*documentResult);
}

} // namespace vehiclecraft::world
