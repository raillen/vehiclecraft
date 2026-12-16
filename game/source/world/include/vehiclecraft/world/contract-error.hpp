#pragma once

#include <string>

namespace vehiclecraft::world {

// Typed failure of a contract load: JSON that never becomes a partial domain object.
struct ContractError {
  enum class Kind {
    FileUnreadable,
    InvalidJson,
    WrongContractName,
    WrongContractVersion,
    MissingField,
    WrongType,
    NonFiniteNumber,
    OutOfRange,
    SizeMismatch,
  };

  Kind kind = Kind::MissingField;
  // Dotted path inside the JSON document ("$" is the root).
  std::string path;
  // Short didactic message in Portuguese: what is wrong and where.
  std::string message;
};

inline const char* contractErrorKindName(const ContractError::Kind kind) {
  switch (kind) {
  case ContractError::Kind::FileUnreadable:
    return "arquivo ilegível";
  case ContractError::Kind::InvalidJson:
    return "JSON inválido";
  case ContractError::Kind::WrongContractName:
    return "contrato errado";
  case ContractError::Kind::WrongContractVersion:
    return "versão de contrato não suportada";
  case ContractError::Kind::MissingField:
    return "campo ausente";
  case ContractError::Kind::WrongType:
    return "tipo errado";
  case ContractError::Kind::NonFiniteNumber:
    return "número não finito";
  case ContractError::Kind::OutOfRange:
    return "valor fora da faixa";
  case ContractError::Kind::SizeMismatch:
    return "tamanho divergente";
  }
  return "erro de contrato";
}

} // namespace vehiclecraft::world
