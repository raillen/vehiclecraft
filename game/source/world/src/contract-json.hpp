#pragma once

#include <array>
#include <cmath>
#include <expected>
#include <fstream>
#include <sstream>
#include <string>

#include <nlohmann/json.hpp>

#include "vehiclecraft/world/contract-error.hpp"

namespace vehiclecraft::world::json_detail {

using ContractResult = std::expected<void, ContractError>;

inline ContractError makeError(const ContractError::Kind kind, const std::string& path, const std::string& message) {
  return ContractError{kind, path, message};
}

inline std::expected<nlohmann::json, ContractError> parseJsonFile(const std::filesystem::path& filePath) {
  std::ifstream inputStream(filePath, std::ios::binary);
  if (!inputStream.is_open()) {
    return std::unexpected(
        makeError(ContractError::Kind::FileUnreadable, "$", "não foi possível abrir o arquivo '" + filePath.string() + "'"));
  }
  std::ostringstream contents;
  contents << inputStream.rdbuf();
  try {
    return nlohmann::json::parse(contents.str());
  } catch (const nlohmann::json::exception&) {
    return std::unexpected(makeError(ContractError::Kind::InvalidJson, "$", "o arquivo '" + filePath.string() + "' não é JSON válido"));
  }
}

inline const nlohmann::json* findField(const nlohmann::json& object, const std::string& fieldName, const std::string& path) {
  const auto fieldIterator = object.find(fieldName);
  if (fieldIterator == object.end()) {
    return nullptr;
  }
  (void)path;
  return &(*fieldIterator);
}

inline std::expected<const nlohmann::json*, ContractError> requireField(const nlohmann::json& object, const std::string& fieldName,
                                                                        const std::string& path) {
  if (!object.is_object()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, path, "esperado um objeto em '" + path + "'"));
  }
  const nlohmann::json* field = findField(object, fieldName, path);
  if (field == nullptr) {
    return std::unexpected(
        makeError(ContractError::Kind::MissingField, path + "." + fieldName, "campo ausente em '" + path + "." + fieldName + "'"));
  }
  return field;
}

inline ContractResult requireObjectType(const nlohmann::json& value, const std::string& path) {
  if (!value.is_object()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, path, "esperado um objeto em '" + path + "'"));
  }
  return {};
}

inline std::expected<double, ContractError> requireFiniteNumber(const nlohmann::json& value, const std::string& path) {
  if (!value.is_number()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, path, "esperado um número em '" + path + "'"));
  }
  const double number = value.get<double>();
  if (!std::isfinite(number)) {
    return std::unexpected(makeError(ContractError::Kind::NonFiniteNumber, path, "número não finito em '" + path + "'"));
  }
  return number;
}

inline std::expected<double, ContractError> requireNumberField(const nlohmann::json& object, const std::string& fieldName,
                                                               const std::string& path) {
  auto fieldResult = requireField(object, fieldName, path);
  if (!fieldResult) {
    return std::unexpected(fieldResult.error());
  }
  return requireFiniteNumber(**fieldResult, path + "." + fieldName);
}

inline std::expected<std::string, ContractError> requireStringField(const nlohmann::json& object, const std::string& fieldName,
                                                                    const std::string& path) {
  auto fieldResult = requireField(object, fieldName, path);
  if (!fieldResult) {
    return std::unexpected(fieldResult.error());
  }
  const nlohmann::json& field = **fieldResult;
  if (!field.is_string()) {
    return std::unexpected(
        makeError(ContractError::Kind::WrongType, path + "." + fieldName, "esperado texto em '" + path + "." + fieldName + "'"));
  }
  return field.get<std::string>();
}

inline std::expected<bool, ContractError> requireBooleanField(const nlohmann::json& object, const std::string& fieldName,
                                                              const std::string& path) {
  auto fieldResult = requireField(object, fieldName, path);
  if (!fieldResult) {
    return std::unexpected(fieldResult.error());
  }
  const nlohmann::json& field = **fieldResult;
  if (!field.is_boolean()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, path + "." + fieldName,
                                     "esperado verdadeiro ou falso em '" + path + "." + fieldName + "'"));
  }
  return field.get<bool>();
}

template <std::size_t ComponentCount>
std::expected<std::array<double, ComponentCount>, ContractError> requireNumberArray(const nlohmann::json& value, const std::string& path) {
  if (!value.is_array()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, path, "esperada uma lista em '" + path + "'"));
  }
  if (value.size() != ComponentCount) {
    return std::unexpected(
        makeError(ContractError::Kind::SizeMismatch, path,
                  "esperados " + std::to_string(ComponentCount) + " números em '" + path + "', vieram " + std::to_string(value.size())));
  }
  std::array<double, ComponentCount> numbers{};
  for (std::size_t index = 0; index < ComponentCount; ++index) {
    auto numberResult = requireFiniteNumber(value[index], path + "[" + std::to_string(index) + "]");
    if (!numberResult) {
      return std::unexpected(numberResult.error());
    }
    numbers[index] = *numberResult;
  }
  return numbers;
}

template <std::size_t ComponentCount>
std::expected<std::array<double, ComponentCount>, ContractError>
requireNumberArrayField(const nlohmann::json& object, const std::string& fieldName, const std::string& path) {
  auto fieldResult = requireField(object, fieldName, path);
  if (!fieldResult) {
    return std::unexpected(fieldResult.error());
  }
  return requireNumberArray<ComponentCount>(**fieldResult, path + "." + fieldName);
}

inline ContractResult checkContractHeader(const nlohmann::json& document, const std::string& expectedName) {
  if (!document.is_object()) {
    return std::unexpected(makeError(ContractError::Kind::WrongType, "$", "o documento precisa ser um objeto JSON"));
  }
  auto nameResult = requireStringField(document, "contract", "$");
  if (!nameResult) {
    return std::unexpected(nameResult.error());
  }
  if (*nameResult != expectedName) {
    return std::unexpected(
        makeError(ContractError::Kind::WrongContractName, "$.contract", "contrato '" + *nameResult + "' não é '" + expectedName + "'"));
  }
  auto versionResult = requireNumberField(document, "version", "$");
  if (!versionResult) {
    return std::unexpected(versionResult.error());
  }
  if (*versionResult != 1.0) {
    return std::unexpected(makeError(ContractError::Kind::WrongContractVersion, "$.version",
                                     "versão de contrato " + std::to_string(*versionResult) + " não suportada (esperada 1)"));
  }
  return {};
}

inline ContractResult requirePositive(const double value, const std::string& path, const std::string& description) {
  if (!(value > 0.0)) {
    return std::unexpected(makeError(ContractError::Kind::OutOfRange, path, description + " precisa ser maior que zero em '" + path + "'"));
  }
  return {};
}

inline ContractResult requireRange(const double value, const double minimumInclusive, const double maximumInclusive,
                                   const std::string& path, const std::string& description) {
  if (value < minimumInclusive || value > maximumInclusive) {
    return std::unexpected(makeError(ContractError::Kind::OutOfRange, path, description + " fora da faixa permitida em '" + path + "'"));
  }
  return {};
}

} // namespace vehiclecraft::world::json_detail
