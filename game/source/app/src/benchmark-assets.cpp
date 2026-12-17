#include "benchmark-assets.hpp"

#include <algorithm>
#include <cstdlib>
#include <string_view>
#include <vector>

#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {
namespace {

constexpr std::string_view kVehicleContractSuffix = ".vehicle.json";

std::filesystem::path executableDirectoryForBenchmark() {
  std::error_code error;
  const std::filesystem::path executablePath = std::filesystem::read_symlink("/proc/self/exe", error);
  if (!error && !executablePath.empty()) {
    return executablePath.parent_path();
  }
  return std::filesystem::current_path();
}

bool isVehicleContractFile(const std::filesystem::path& path) {
  return path.filename().string().ends_with(kVehicleContractSuffix);
}

struct VehicleContractEntry {
  std::string identifier;
  std::filesystem::path path;
};

std::expected<void, std::string> validateAssetsDirectory(const std::filesystem::path& directory) {
  std::error_code statusError;
  const std::filesystem::file_status status = std::filesystem::status(directory, statusError);
  if (statusError) {
    if (statusError == std::errc::no_such_file_or_directory) {
      return std::unexpected("pasta de ativos `" + directory.string() + "` não existe; rode `npm run game:assets`");
    }
    return std::unexpected("não foi possível acessar a pasta de ativos `" + directory.string() + "`: " + statusError.message());
  }
  if (!std::filesystem::exists(status)) {
    return std::unexpected("pasta de ativos `" + directory.string() + "` não existe; rode `npm run game:assets`");
  }
  if (!std::filesystem::is_directory(status)) {
    return std::unexpected("caminho de ativos `" + directory.string() + "` não é um diretório");
  }
  return {};
}

std::expected<std::vector<VehicleContractEntry>, std::string> loadVehicleContractEntries(const std::filesystem::path& generatedDirectory) {
  if (const auto directoryCheck = validateAssetsDirectory(generatedDirectory); !directoryCheck) {
    return std::unexpected(directoryCheck.error());
  }
  std::error_code directoryError;
  std::filesystem::directory_iterator iterator(generatedDirectory, directoryError);
  if (directoryError) {
    return std::unexpected("não foi possível listar a pasta de ativos `" + generatedDirectory.string() + "`: " + directoryError.message());
  }
  std::vector<VehicleContractEntry> entries;
  for (; iterator != std::filesystem::directory_iterator(); iterator.increment(directoryError)) {
    if (directoryError) {
      return std::unexpected("não foi possível ler a pasta de ativos `" + generatedDirectory.string() + "`: " + directoryError.message());
    }
    const std::filesystem::path& entryPath = iterator->path();
    if (!isVehicleContractFile(entryPath)) {
      continue;
    }
    auto vehicleResult = world::loadVehicleContractFile(entryPath);
    if (!vehicleResult) {
      return std::unexpected("veículo inválido em " + entryPath.string() + ": " + vehicleResult.error().message);
    }
    entries.push_back(VehicleContractEntry{vehicleResult->identifier, entryPath});
  }
  if (directoryError) {
    return std::unexpected("não foi possível ler a pasta de ativos `" + generatedDirectory.string() + "`: " + directoryError.message());
  }
  std::ranges::sort(entries, {}, &VehicleContractEntry::identifier);
  return entries;
}

} // namespace

std::expected<std::filesystem::path, std::string> findGeneratedDirectoryForBenchmark() {
  std::vector<std::filesystem::path> candidates;
  if (const char* environmentPath = std::getenv("VEHICLECRAFT_GAME_ASSETS")) {
    candidates.emplace_back(environmentPath);
  }
  const std::filesystem::path exeDir = executableDirectoryForBenchmark();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  candidates.push_back(exeDir / "assets" / "generated");
  candidates.push_back(exeDir / "assets");
  candidates.push_back(currentDir / "game" / "assets" / "generated");
  candidates.push_back(currentDir / "assets" / "generated");
  const auto found = std::ranges::find_if(
      candidates, [](const std::filesystem::path& candidate) { return std::filesystem::exists(candidate / "circuit.json"); });
  if (found != candidates.end()) {
    return *found;
  }
  return std::unexpected(std::string("circuito não encontrado (rode `npm run game:assets`)"));
}

std::expected<std::filesystem::path, std::string> findMaterialsDirectoryForBenchmark() {
  const std::filesystem::path exeDir = executableDirectoryForBenchmark();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  std::vector<std::filesystem::path> candidates;
  if (const char* materialsDirectory = std::getenv("VEHICLECRAFT_MATERIALS_DIR")) {
    candidates.emplace_back(materialsDirectory);
  }
  candidates.push_back(exeDir / "materials");
  candidates.push_back(currentDir / "game" / "build-release" / "materials");
  candidates.push_back(currentDir / "game" / "build" / "materials");
  const auto found = std::ranges::find_if(
      candidates, [](const std::filesystem::path& candidate) { return std::filesystem::exists(candidate / "lit-textured.filamat"); });
  if (found != candidates.end()) {
    return *found;
  }
  return std::unexpected(std::string("materiais não encontrados (lit-textured.filamat); rode um build com preset"));
}

std::expected<std::string, std::string> findDefaultCarIdentifier(const std::filesystem::path& generatedDirectory) {
  const auto entries = loadVehicleContractEntries(generatedDirectory);
  if (!entries) {
    return std::unexpected(entries.error());
  }
  if (entries->empty()) {
    return std::unexpected(std::string("nenhum carro exportado encontrado; rode `npm run game:assets`"));
  }
  return entries->front().identifier;
}

std::expected<std::filesystem::path, std::string> findVehicleContractPath(const std::filesystem::path& generatedDirectory,
                                                                          const std::string& carIdentifier) {
  const auto entries = loadVehicleContractEntries(generatedDirectory);
  if (!entries) {
    return std::unexpected(entries.error());
  }
  const auto found =
      std::ranges::find_if(*entries, [&carIdentifier](const VehicleContractEntry& entry) { return entry.identifier == carIdentifier; });
  if (found != entries->end()) {
    return found->path;
  }
  std::string list;
  for (const VehicleContractEntry& entry : *entries) {
    list += (list.empty() ? "" : ", ") + entry.identifier;
  }
  return std::unexpected("carro `" + carIdentifier + "` não existe. Disponíveis: " + (list.empty() ? "nenhum" : list));
}

} // namespace vehiclecraft::app
