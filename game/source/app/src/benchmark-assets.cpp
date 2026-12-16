#include "benchmark-assets.hpp"

#include <algorithm>
#include <cstdlib>
#include <vector>

#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {
namespace {

std::filesystem::path executableDirectoryForBenchmark() {
  std::error_code error;
  const std::filesystem::path executablePath = std::filesystem::read_symlink("/proc/self/exe", error);
  if (!error && !executablePath.empty()) {
    return executablePath.parent_path();
  }
  return std::filesystem::current_path();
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
  for (const std::filesystem::path& candidate : candidates) {
    if (std::filesystem::exists(candidate / "circuit.json")) {
      return candidate;
    }
  }
  return std::unexpected(std::string("circuito não encontrado (rode `npm run game:assets`)"));
}

std::expected<std::filesystem::path, std::string> findMaterialsDirectoryForBenchmark() {
  const std::filesystem::path exeDir = executableDirectoryForBenchmark();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  const std::vector<std::filesystem::path> candidates{exeDir / "materials", currentDir / "game" / "build" / "materials"};
  for (const std::filesystem::path& candidate : candidates) {
    if (std::filesystem::exists(candidate / "lit-textured.filamat")) {
      return candidate;
    }
  }
  return std::unexpected(std::string("materiais não encontrados (lit-textured.filamat); rode um build com preset"));
}

std::expected<std::filesystem::path, std::string> findVehicleContractPath(const std::filesystem::path& generatedDirectory,
                                                                          const std::string& carIdentifier) {
  std::vector<std::string> available;
  std::error_code directoryError;
  for (const std::filesystem::directory_entry& entry : std::filesystem::directory_iterator(generatedDirectory, directoryError)) {
    const std::string fileName = entry.path().filename().string();
    if (entry.path().extension() != ".json" || fileName.size() < 13 || fileName.substr(fileName.size() - 13) != ".vehicle.json") {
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
