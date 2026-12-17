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
  std::string smallest;
  std::error_code directoryError;
  for (const std::filesystem::directory_entry& entry : std::filesystem::directory_iterator(generatedDirectory, directoryError)) {
    if (!isVehicleContractFile(entry.path())) {
      continue;
    }
    auto vehicleResult = world::loadVehicleContractFile(entry.path());
    if (vehicleResult && (smallest.empty() || vehicleResult->identifier < smallest)) {
      smallest = vehicleResult->identifier;
    }
  }
  if (smallest.empty()) {
    return std::unexpected(std::string("nenhum carro exportado encontrado; rode `npm run game:assets`"));
  }
  return smallest;
}

std::expected<std::filesystem::path, std::string> findVehicleContractPath(const std::filesystem::path& generatedDirectory,
                                                                          const std::string& carIdentifier) {
  std::vector<std::string> available;
  std::error_code directoryError;
  for (const std::filesystem::directory_entry& entry : std::filesystem::directory_iterator(generatedDirectory, directoryError)) {
    if (!isVehicleContractFile(entry.path())) {
      continue;
    }
    auto vehicleResult = world::loadVehicleContractFile(entry.path());
    if (!vehicleResult) {
      return std::unexpected("veículo inválido em " + entry.path().string() + ": " + vehicleResult.error().message);
    }
    available.push_back(vehicleResult->identifier);
    if (vehicleResult->identifier == carIdentifier) {
      return entry.path();
    }
  }
  std::sort(available.begin(), available.end());
  std::string list;
  for (const std::string& identifier : available) {
    list += (list.empty() ? "" : ", ") + identifier;
  }
  return std::unexpected("carro `" + carIdentifier + "` não existe. Disponíveis: " + (list.empty() ? "nenhum" : list));
}

} // namespace vehiclecraft::app
