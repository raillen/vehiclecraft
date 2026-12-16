#include "vehiclecraft/world/vehicle-contract.hpp"

#include <cmath>

#include "contract-json.hpp"

namespace vehiclecraft::world {
namespace {

using namespace json_detail;

// Best-effort cylinder count from the recipe layout code ("i4", "v8", "flat6"…): the trailing digits, when they
// form a plausible count. Absent or malformed recipe values simply yield nothing (the sound falls back to a default).
std::optional<int> engineCylinderCountOf(const nlohmann::json& recipeParameters) {
  const auto layoutIterator = recipeParameters.find("powertrain.engineLayout");
  if (layoutIterator == recipeParameters.end() || !layoutIterator->is_string()) {
    return std::nullopt;
  }
  const std::string layoutCode = layoutIterator->get<std::string>();
  std::size_t digitStart = layoutCode.size();
  while (digitStart > 0 && layoutCode[digitStart - 1] >= '0' && layoutCode[digitStart - 1] <= '9') {
    digitStart -= 1;
  }
  if (digitStart == layoutCode.size()) {
    return std::nullopt;
  }
  const int cylinderCount = std::stoi(layoutCode.substr(digitStart));
  if (cylinderCount < 1 || cylinderCount > 16) {
    return std::nullopt;
  }
  return cylinderCount;
}

std::expected<sim::VehiclePhysicsSummary, ContractError> loadPhysicsSummary(const nlohmann::json& physicsDocument,
                                                                            const std::string& path) {
  if (auto checkResult = requireObjectType(physicsDocument, path); !checkResult) {
    return std::unexpected(checkResult.error());
  }
  sim::VehiclePhysicsSummary summary;
  auto versionResult = requireNumberField(physicsDocument, "version", path);
  if (!versionResult) {
    return std::unexpected(versionResult.error());
  }
  summary.version = static_cast<int>(*versionResult);
  if (*versionResult != 1.0) {
    return std::unexpected(
        makeError(ContractError::Kind::WrongContractVersion, path + ".version", "resumo de física de versão não suportada"));
  }
  auto massResult = requireNumberField(physicsDocument, "massKilograms", path);
  if (!massResult) {
    return std::unexpected(massResult.error());
  }
  summary.massKilograms = *massResult;
  if (auto rangeCheck = requirePositive(summary.massKilograms, path + ".massKilograms", "a massa"); !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto centerOfMassResult = requireNumberArrayField<3>(physicsDocument, "centerOfMassMeters", path);
  if (!centerOfMassResult) {
    return std::unexpected(centerOfMassResult.error());
  }
  summary.centerOfMassMeters = *centerOfMassResult;
  auto frontWeightResult = requireNumberField(physicsDocument, "frontWeightFraction", path);
  if (!frontWeightResult) {
    return std::unexpected(frontWeightResult.error());
  }
  summary.frontWeightFraction = *frontWeightResult;
  if (summary.frontWeightFraction <= 0.0 || summary.frontWeightFraction >= 1.0) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, path + ".frontWeightFraction", "a fração de peso na frente precisa estar entre 0 e 1"));
  }
  const std::array<const char*, 4> positiveFieldNames{"wheelbaseMeters", "frontTrackMeters", "rearTrackMeters",
                                                      "yawInertiaKilogramSquareMeters"};
  std::array<double*, 4> positiveFieldTargets{&summary.wheelbaseMeters, &summary.frontTrackMeters, &summary.rearTrackMeters,
                                              &summary.yawInertiaKilogramSquareMeters};
  for (std::size_t index = 0; index < positiveFieldNames.size(); ++index) {
    auto fieldResult = requireNumberField(physicsDocument, positiveFieldNames[index], path);
    if (!fieldResult) {
      return std::unexpected(fieldResult.error());
    }
    *positiveFieldTargets[index] = *fieldResult;
    if (auto rangeCheck = requirePositive(*fieldResult, path + "." + positiveFieldNames[index], "o valor"); !rangeCheck) {
      return std::unexpected(rangeCheck.error());
    }
  }
  auto drivenAxlesResult = requireStringField(physicsDocument, "drivenAxles", path);
  if (!drivenAxlesResult) {
    return std::unexpected(drivenAxlesResult.error());
  }
  if (*drivenAxlesResult == "front") {
    summary.drivenAxles = sim::DrivenAxlesKind::Front;
  } else if (*drivenAxlesResult == "rear") {
    summary.drivenAxles = sim::DrivenAxlesKind::Rear;
  } else if (*drivenAxlesResult == "all") {
    summary.drivenAxles = sim::DrivenAxlesKind::All;
  } else {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, path + ".drivenAxles", "tração desconhecida '" + *drivenAxlesResult + "'"));
  }
  auto tireResult = requireField(physicsDocument, "tire", path);
  if (!tireResult) {
    return std::unexpected(tireResult.error());
  }
  const nlohmann::json& tireDocument = **tireResult;
  const std::string tirePath = path + ".tire";
  auto frictionResult = requireNumberField(tireDocument, "frictionCoefficient", tirePath);
  if (!frictionResult) {
    return std::unexpected(frictionResult.error());
  }
  summary.tireFrictionCoefficient = *frictionResult;
  if (auto rangeCheck =
          requireRange(summary.tireFrictionCoefficient, 0.0, 2.0, tirePath + ".frictionCoefficient", "o coeficiente de atrito");
      !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto rollingResult = requireNumberField(tireDocument, "rollingResistanceCoefficient", tirePath);
  if (!rollingResult) {
    return std::unexpected(rollingResult.error());
  }
  summary.tireRollingResistanceCoefficient = *rollingResult;
  if (summary.tireRollingResistanceCoefficient < 0.0) {
    return std::unexpected(makeError(ContractError::Kind::OutOfRange, tirePath + ".rollingResistanceCoefficient",
                                     "a resistência ao rolamento não pode ser negativa"));
  }
  const std::array<const char*, 2> tireRadiusFieldNames{"frontRadiusMeters", "rearRadiusMeters"};
  std::array<double*, 2> tireRadiusTargets{&summary.frontTireRadiusMeters, &summary.rearTireRadiusMeters};
  for (std::size_t index = 0; index < tireRadiusFieldNames.size(); ++index) {
    auto fieldResult = requireNumberField(tireDocument, tireRadiusFieldNames[index], tirePath);
    if (!fieldResult) {
      return std::unexpected(fieldResult.error());
    }
    *tireRadiusTargets[index] = *fieldResult;
    if (auto rangeCheck = requirePositive(*fieldResult, tirePath + "." + tireRadiusFieldNames[index], "o raio do pneu"); !rangeCheck) {
      return std::unexpected(rangeCheck.error());
    }
  }
  auto engineResult = requireField(physicsDocument, "engine", path);
  if (!engineResult) {
    return std::unexpected(engineResult.error());
  }
  const nlohmann::json& engineDocument = **engineResult;
  const std::string enginePath = path + ".engine";
  auto engineTypeResult = requireStringField(engineDocument, "type", enginePath);
  if (!engineTypeResult) {
    return std::unexpected(engineTypeResult.error());
  }
  if (*engineTypeResult == "combustion") {
    summary.powertrainKind = sim::PowertrainKind::Combustion;
  } else if (*engineTypeResult == "hybrid") {
    summary.powertrainKind = sim::PowertrainKind::Hybrid;
  } else if (*engineTypeResult == "electric") {
    summary.powertrainKind = sim::PowertrainKind::Electric;
  } else {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, enginePath + ".type", "tipo de trem de força desconhecido '" + *engineTypeResult + "'"));
  }
  auto torqueCurveResult = requireField(engineDocument, "torqueCurve", enginePath);
  if (!torqueCurveResult) {
    return std::unexpected(torqueCurveResult.error());
  }
  const nlohmann::json& torqueCurveDocument = **torqueCurveResult;
  if (!torqueCurveDocument.is_array() || torqueCurveDocument.empty()) {
    return std::unexpected(
        makeError(ContractError::Kind::SizeMismatch, enginePath + ".torqueCurve", "a curva de torque precisa de pelo menos um ponto"));
  }
  double previousRevolutionsPerMinute = 0.0;
  for (std::size_t index = 0; index < torqueCurveDocument.size(); ++index) {
    const nlohmann::json& pointDocument = torqueCurveDocument[index];
    const std::string pointPath = enginePath + ".torqueCurve[" + std::to_string(index) + "]";
    auto revolutionsResult = requireNumberField(pointDocument, "revolutionsPerMinute", pointPath);
    if (!revolutionsResult) {
      return std::unexpected(revolutionsResult.error());
    }
    auto torqueResult = requireNumberField(pointDocument, "torqueNewtonMeters", pointPath);
    if (!torqueResult) {
      return std::unexpected(torqueResult.error());
    }
    if (*revolutionsResult < 0.0) {
      return std::unexpected(
          makeError(ContractError::Kind::OutOfRange, pointPath + ".revolutionsPerMinute", "a rotação da curva não pode ser negativa"));
    }
    if (*torqueResult < 0.0) {
      return std::unexpected(
          makeError(ContractError::Kind::OutOfRange, pointPath + ".torqueNewtonMeters", "o torque da curva não pode ser negativo"));
    }
    if (index > 0 && *revolutionsResult < previousRevolutionsPerMinute) {
      return std::unexpected(makeError(ContractError::Kind::OutOfRange, pointPath + ".revolutionsPerMinute",
                                       "a curva de torque precisa estar ordenada por rotação"));
    }
    previousRevolutionsPerMinute = *revolutionsResult;
    summary.torqueCurve.push_back(sim::TorqueCurvePoint{*revolutionsResult, *torqueResult});
  }
  {
    auto constantPowerResult = requireField(engineDocument, "constantPowerKilowatts", enginePath);
    if (!constantPowerResult) {
      return std::unexpected(constantPowerResult.error());
    }
    const nlohmann::json& constantPowerDocument = **constantPowerResult;
    if (constantPowerDocument.is_null()) {
      summary.constantPowerKilowatts = std::nullopt;
    } else {
      auto powerResult = requireFiniteNumber(constantPowerDocument, enginePath + ".constantPowerKilowatts");
      if (!powerResult) {
        return std::unexpected(powerResult.error());
      }
      if (auto rangeCheck = requirePositive(*powerResult, enginePath + ".constantPowerKilowatts", "a potência constante"); !rangeCheck) {
        return std::unexpected(rangeCheck.error());
      }
      summary.constantPowerKilowatts = *powerResult;
    }
  }
  const std::array<const char*, 4> engineNumberFieldNames{"idleRevolutionsPerMinute", "redlineRevolutionsPerMinute", "peakPowerKilowatts",
                                                          "peakTorqueNewtonMeters"};
  std::array<double*, 4> engineNumberTargets{&summary.idleRevolutionsPerMinute, &summary.redlineRevolutionsPerMinute,
                                             &summary.peakPowerKilowatts, &summary.peakTorqueNewtonMeters};
  for (std::size_t index = 0; index < engineNumberFieldNames.size(); ++index) {
    auto fieldResult = requireNumberField(engineDocument, engineNumberFieldNames[index], enginePath);
    if (!fieldResult) {
      return std::unexpected(fieldResult.error());
    }
    *engineNumberTargets[index] = *fieldResult;
  }
  if (summary.idleRevolutionsPerMinute < 0.0) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, enginePath + ".idleRevolutionsPerMinute", "a marcha lenta não pode ser negativa"));
  }
  if (auto rangeCheck =
          requirePositive(summary.redlineRevolutionsPerMinute, enginePath + ".redlineRevolutionsPerMinute", "o corte de rotação");
      !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto gearingResult = requireField(physicsDocument, "gearing", path);
  if (!gearingResult) {
    return std::unexpected(gearingResult.error());
  }
  const nlohmann::json& gearingDocument = **gearingResult;
  const std::string gearingPath = path + ".gearing";
  auto gearRatiosResult = requireField(gearingDocument, "gearRatios", gearingPath);
  if (!gearRatiosResult) {
    return std::unexpected(gearRatiosResult.error());
  }
  const nlohmann::json& gearRatiosDocument = **gearRatiosResult;
  if (!gearRatiosDocument.is_array() || gearRatiosDocument.empty()) {
    return std::unexpected(makeError(ContractError::Kind::SizeMismatch, gearingPath + ".gearRatios", "é preciso pelo menos uma marcha"));
  }
  for (std::size_t index = 0; index < gearRatiosDocument.size(); ++index) {
    auto ratioResult = requireFiniteNumber(gearRatiosDocument[index], gearingPath + ".gearRatios[" + std::to_string(index) + "]");
    if (!ratioResult) {
      return std::unexpected(ratioResult.error());
    }
    if (auto rangeCheck = requirePositive(*ratioResult, gearingPath + ".gearRatios[" + std::to_string(index) + "]", "a relação de marcha");
        !rangeCheck) {
      return std::unexpected(rangeCheck.error());
    }
    summary.gearRatios.push_back(*ratioResult);
  }
  auto finalDriveResult = requireNumberField(gearingDocument, "finalDriveRatio", gearingPath);
  if (!finalDriveResult) {
    return std::unexpected(finalDriveResult.error());
  }
  summary.finalDriveRatio = *finalDriveResult;
  if (auto rangeCheck = requirePositive(summary.finalDriveRatio, gearingPath + ".finalDriveRatio", "a relação final"); !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  auto efficiencyResult = requireNumberField(gearingDocument, "efficiency", gearingPath);
  if (!efficiencyResult) {
    return std::unexpected(efficiencyResult.error());
  }
  summary.drivetrainEfficiency = *efficiencyResult;
  if (auto rangeCheck = requireRange(summary.drivetrainEfficiency, 0.0, 1.0, gearingPath + ".efficiency", "a eficiência da transmissão");
      !rangeCheck) {
    return std::unexpected(rangeCheck.error());
  }
  if (!std::isfinite(summary.drivetrainEfficiency) || summary.drivetrainEfficiency <= 0.0) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, gearingPath + ".efficiency", "a eficiência da transmissão precisa ser maior que zero"));
  }
  {
    const nlohmann::json* aeroField = findField(physicsDocument, "aero", path);
    if (aeroField != nullptr && !aeroField->is_null()) {
      auto dragAreaResult = requireNumberField(*aeroField, "dragAreaSquareMeters", path + ".aero");
      if (!dragAreaResult) {
        return std::unexpected(dragAreaResult.error());
      }
      if (*dragAreaResult < 0.0) {
        return std::unexpected(
            makeError(ContractError::Kind::OutOfRange, path + ".aero.dragAreaSquareMeters", "a área de arrasto não pode ser negativa"));
      }
      summary.dragAreaSquareMeters = *dragAreaResult;
      const nlohmann::json* liftAreaField = findField(*aeroField, "liftAreaSquareMeters", path + ".aero");
      if (liftAreaField != nullptr && !liftAreaField->is_null()) {
        auto liftAreaResult = requireFiniteNumber(*liftAreaField, path + ".aero.liftAreaSquareMeters");
        if (!liftAreaResult) {
          return std::unexpected(liftAreaResult.error());
        }
        if (*liftAreaResult < 0.0) {
          return std::unexpected(makeError(ContractError::Kind::OutOfRange, path + ".aero.liftAreaSquareMeters",
                                           "a área de sustentação não pode ser negativa"));
        }
        summary.liftAreaSquareMeters = *liftAreaResult;
      }
    }
  }
  auto suspensionResult = requireField(physicsDocument, "suspension", path);
  if (!suspensionResult) {
    return std::unexpected(suspensionResult.error());
  }
  const nlohmann::json& suspensionDocument = **suspensionResult;
  const std::array<const char*, 2> axleFieldNames{"front", "rear"};
  std::array<sim::SuspensionAxleSummary*, 2> axleTargets{&summary.suspensionFront, &summary.suspensionRear};
  const std::array<const char*, 8> suspensionFieldNames{"rideFrequencyHertz",        "dampingRatio",
                                                        "springRateNewtonsPerMeter", "dampingNewtonSecondsPerMeter",
                                                        "totalTravelMillimeters",    "jounceTravelMillimeters",
                                                        "reboundTravelMillimeters",  "visualJounceMillimeters"};
  for (std::size_t axleIndex = 0; axleIndex < axleFieldNames.size(); ++axleIndex) {
    auto axleResult = requireField(suspensionDocument, axleFieldNames[axleIndex], path + ".suspension");
    if (!axleResult) {
      return std::unexpected(axleResult.error());
    }
    const std::string axlePath = path + ".suspension." + axleFieldNames[axleIndex];
    std::array<double*, 8> fieldTargets{
        &axleTargets[axleIndex]->rideFrequencyHertz,        &axleTargets[axleIndex]->dampingRatio,
        &axleTargets[axleIndex]->springRateNewtonsPerMeter, &axleTargets[axleIndex]->dampingNewtonSecondsPerMeter,
        &axleTargets[axleIndex]->totalTravelMillimeters,    &axleTargets[axleIndex]->jounceTravelMillimeters,
        &axleTargets[axleIndex]->reboundTravelMillimeters,  &axleTargets[axleIndex]->visualJounceMillimeters};
    for (std::size_t fieldIndex = 0; fieldIndex < suspensionFieldNames.size(); ++fieldIndex) {
      auto fieldResult = requireNumberField(**axleResult, suspensionFieldNames[fieldIndex], axlePath);
      if (!fieldResult) {
        return std::unexpected(fieldResult.error());
      }
      *fieldTargets[fieldIndex] = *fieldResult;
    }
  }
  return summary;
}

} // namespace

sim::VehicleGeometryMetadata VehicleDefinition::geometryMetadata() const {
  sim::VehicleGeometryMetadata metadata;
  metadata.boundsMinimum = boundsMinimum;
  metadata.boundsMaximum = boundsMaximum;
  metadata.forwardAxis = forwardAxis;
  metadata.pivots = pivots;
  metadata.groundContacts = groundContacts;
  metadata.physicsSummary = physicsSummary.has_value() ? &*physicsSummary : nullptr;
  return metadata;
}

std::expected<VehicleDefinition, ContractError> loadVehicleContract(const nlohmann::json& document) {
  if (auto headerResult = checkContractHeader(document, "vehiclecraft.vehicle"); !headerResult) {
    return std::unexpected(headerResult.error());
  }
  VehicleDefinition definition;
  auto idResult = requireStringField(document, "id", "$");
  if (!idResult) {
    return std::unexpected(idResult.error());
  }
  definition.identifier = *idResult;
  if (definition.identifier.empty()) {
    return std::unexpected(makeError(ContractError::Kind::OutOfRange, "$.id", "o identificador do carro não pode ser vazio"));
  }
  auto displayNameResult = requireStringField(document, "displayName", "$");
  if (!displayNameResult) {
    return std::unexpected(displayNameResult.error());
  }
  definition.displayName = *displayNameResult;
  auto glbFileNameResult = requireStringField(document, "glbFileName", "$");
  if (!glbFileNameResult) {
    return std::unexpected(glbFileNameResult.error());
  }
  definition.glbFileName = *glbFileNameResult;
  if (const auto recipeIterator = document.find("recipe"); recipeIterator != document.end() && recipeIterator->is_object()) {
    if (const auto parametersIterator = recipeIterator->find("parameters");
        parametersIterator != recipeIterator->end() && parametersIterator->is_object()) {
      definition.engineCylinderCount = engineCylinderCountOf(*parametersIterator);
    }
  }
  if (definition.glbFileName.empty() || definition.glbFileName.find('/') != std::string::npos ||
      definition.glbFileName.find('\\') != std::string::npos) {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, "$.glbFileName", "o nome do arquivo GLB precisa ser um nome simples, sem caminho"));
  }
  auto boundsResult = requireField(document, "bounds", "$");
  if (!boundsResult) {
    return std::unexpected(boundsResult.error());
  }
  auto boundsMinimumResult = requireNumberArrayField<3>(**boundsResult, "min", "$.bounds");
  if (!boundsMinimumResult) {
    return std::unexpected(boundsMinimumResult.error());
  }
  auto boundsMaximumResult = requireNumberArrayField<3>(**boundsResult, "max", "$.bounds");
  if (!boundsMaximumResult) {
    return std::unexpected(boundsMaximumResult.error());
  }
  definition.boundsMinimum = *boundsMinimumResult;
  definition.boundsMaximum = *boundsMaximumResult;
  for (std::size_t axisIndex = 0; axisIndex < 3; ++axisIndex) {
    if (!(definition.boundsMaximum[axisIndex] > definition.boundsMinimum[axisIndex])) {
      return std::unexpected(makeError(ContractError::Kind::OutOfRange, "$.bounds",
                                       "os limites do carro precisam ter máximo maior que o mínimo em todos os eixos"));
    }
  }
  auto dimensionsResult = requireNumberArrayField<3>(document, "dimensions", "$");
  if (!dimensionsResult) {
    return std::unexpected(dimensionsResult.error());
  }
  definition.dimensions = *dimensionsResult;
  auto pivotModeResult = requireStringField(document, "pivotMode", "$");
  if (!pivotModeResult) {
    return std::unexpected(pivotModeResult.error());
  }
  definition.pivotMode = *pivotModeResult;
  auto axesResult = requireField(document, "axes", "$");
  if (!axesResult) {
    return std::unexpected(axesResult.error());
  }
  auto forwardResult = requireStringField(**axesResult, "forward", "$.axes");
  if (!forwardResult) {
    return std::unexpected(forwardResult.error());
  }
  if (*forwardResult == "+z") {
    definition.forwardAxis = sim::ForwardAxisKind::PositiveZ;
  } else if (*forwardResult == "-z") {
    definition.forwardAxis = sim::ForwardAxisKind::NegativeZ;
  } else if (*forwardResult == "+x") {
    definition.forwardAxis = sim::ForwardAxisKind::PositiveX;
  } else if (*forwardResult == "-x") {
    definition.forwardAxis = sim::ForwardAxisKind::NegativeX;
  } else {
    return std::unexpected(
        makeError(ContractError::Kind::OutOfRange, "$.axes.forward", "eixo de frente desconhecido '" + *forwardResult + "'"));
  }
  auto pivotsResult = requireField(document, "pivots", "$");
  if (!pivotsResult) {
    return std::unexpected(pivotsResult.error());
  }
  const nlohmann::json& pivotsDocument = **pivotsResult;
  if (!pivotsDocument.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, "$.pivots", "esperada uma lista de pivôs"));
  }
  for (std::size_t index = 0; index < pivotsDocument.size(); ++index) {
    const nlohmann::json& pivotDocument = pivotsDocument[index];
    const std::string pivotPath = "$.pivots[" + std::to_string(index) + "]";
    sim::PivotSummary pivot;
    auto pivotIdResult = requireStringField(pivotDocument, "id", pivotPath);
    if (!pivotIdResult) {
      return std::unexpected(pivotIdResult.error());
    }
    pivot.identifier = *pivotIdResult;
    auto pivotRoleResult = requireStringField(pivotDocument, "role", pivotPath);
    if (!pivotRoleResult) {
      return std::unexpected(pivotRoleResult.error());
    }
    pivot.role = *pivotRoleResult;
    auto originResult = requireNumberArrayField<3>(pivotDocument, "origin", pivotPath);
    if (!originResult) {
      return std::unexpected(originResult.error());
    }
    pivot.origin = *originResult;
    auto axisResult = requireNumberArrayField<3>(pivotDocument, "axis", pivotPath);
    if (!axisResult) {
      return std::unexpected(axisResult.error());
    }
    pivot.axis = *axisResult;
    auto limitsResult = requireNumberArrayField<2>(pivotDocument, "limits", pivotPath);
    if (!limitsResult) {
      return std::unexpected(limitsResult.error());
    }
    pivot.limits = *limitsResult;
    const nlohmann::json* parentField = findField(pivotDocument, "parentPivotId", pivotPath);
    if (parentField != nullptr && !parentField->is_null()) {
      if (!parentField->is_string()) {
        return std::unexpected(
            makeError(ContractError::Kind::WrongType, pivotPath + ".parentPivotId", "esperado texto ou nulo no pivô pai"));
      }
      pivot.parentPivotIdentifier = parentField->get<std::string>();
    }
    definition.pivots.push_back(pivot);
  }
  auto lightChannelsResult = requireField(document, "lightChannels", "$");
  if (!lightChannelsResult) {
    return std::unexpected(lightChannelsResult.error());
  }
  const nlohmann::json& lightChannelsDocument = **lightChannelsResult;
  if (!lightChannelsDocument.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, "$.lightChannels", "esperada uma lista de canais de luz"));
  }
  for (std::size_t index = 0; index < lightChannelsDocument.size(); ++index) {
    const nlohmann::json& channelDocument = lightChannelsDocument[index];
    const std::string channelPath = "$.lightChannels[" + std::to_string(index) + "]";
    LightChannelDefinition channel;
    auto channelIdResult = requireStringField(channelDocument, "id", channelPath);
    if (!channelIdResult) {
      return std::unexpected(channelIdResult.error());
    }
    channel.identifier = *channelIdResult;
    auto defaultOnResult = requireBooleanField(channelDocument, "defaultOn", channelPath);
    if (!defaultOnResult) {
      return std::unexpected(defaultOnResult.error());
    }
    channel.isDefaultOn = *defaultOnResult;
    auto partIdsResult = requireField(channelDocument, "partIds", channelPath);
    if (!partIdsResult) {
      return std::unexpected(partIdsResult.error());
    }
    const nlohmann::json& partIdsDocument = **partIdsResult;
    if (!partIdsDocument.is_array()) {
      return std::unexpected(makeError(ContractError::Kind::WrongType, channelPath + ".partIds", "esperada uma lista de peças"));
    }
    for (const nlohmann::json& partIdValue : partIdsDocument) {
      if (!partIdValue.is_string()) {
        return std::unexpected(makeError(ContractError::Kind::WrongType, channelPath + ".partIds", "cada peça precisa ser texto"));
      }
      channel.partIdentifiers.push_back(partIdValue.get<std::string>());
    }
    definition.lightChannels.push_back(channel);
  }
  auto groundContactsResult = requireField(document, "groundContacts", "$");
  if (!groundContactsResult) {
    return std::unexpected(groundContactsResult.error());
  }
  const nlohmann::json& groundContactsDocument = **groundContactsResult;
  if (!groundContactsDocument.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, "$.groundContacts", "esperada uma lista de contatos com o solo"));
  }
  for (std::size_t index = 0; index < groundContactsDocument.size(); ++index) {
    auto contactResult = requireNumberArray<3>(groundContactsDocument[index], "$.groundContacts[" + std::to_string(index) + "]");
    if (!contactResult) {
      return std::unexpected(contactResult.error());
    }
    definition.groundContacts.push_back(*contactResult);
  }
  {
    const nlohmann::json* physicsField = findField(document, "physics", "$");
    if (physicsField == nullptr) {
      return std::unexpected(makeError(ContractError::Kind::MissingField, "$.physics", "campo ausente em '$.physics'"));
    }
    if (!physicsField->is_null()) {
      auto physicsResult = loadPhysicsSummary(*physicsField, "$.physics");
      if (!physicsResult) {
        return std::unexpected(physicsResult.error());
      }
      definition.physicsSummary = *physicsResult;
    }
  }
  return definition;
}

std::expected<VehicleDefinition, ContractError> loadVehicleContractFile(const std::filesystem::path& filePath) {
  auto documentResult = parseJsonFile(filePath);
  if (!documentResult) {
    return std::unexpected(documentResult.error());
  }
  return loadVehicleContract(*documentResult);
}

} // namespace vehiclecraft::world
