#pragma once

#include <expected>
#include <filesystem>
#include <string>

namespace vehiclecraft::app {

// Resolves exported assets and car contracts (Portuguese error when missing).
std::expected<std::filesystem::path, std::string> findGeneratedDirectoryForBenchmark();
std::expected<std::filesystem::path, std::string> findMaterialsDirectoryForBenchmark();
std::expected<std::string, std::string> findDefaultCarIdentifier(const std::filesystem::path& generatedDirectory);
std::expected<std::filesystem::path, std::string> findVehicleContractPath(const std::filesystem::path& generatedDirectory,
                                                                          const std::string& carIdentifier);

} // namespace vehiclecraft::app
