#pragma once

#include <expected>
#include <string>

namespace vehiclecraft::render {

// Single source for the accepted feature-level range: the CLI parser and engine creation both
// call this, so the bounds are written once (Filament 1.82 exposes levels 0..3).
inline constexpr int kMinimumFeatureLevel = 0;
inline constexpr int kMaximumFeatureLevel = 3;

inline std::expected<void, std::string> validateFeatureLevelRange(const int level) {
  if (level < kMinimumFeatureLevel || level > kMaximumFeatureLevel) {
    return std::unexpected("feature level " + std::to_string(level) + " não existe. Use 0, 1, 2 ou 3");
  }
  return {};
}

} // namespace vehiclecraft::render
