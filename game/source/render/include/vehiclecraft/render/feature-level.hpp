#pragma once

#include <expected>
#include <string>
#include <string_view>

namespace vehiclecraft::render {

// Single source for the accepted feature-level range: the CLI parser and engine creation both
// call this, so the bounds are written once (Filament 1.82 exposes levels 0..3).
inline constexpr int kMinimumFeatureLevel = 0;
inline constexpr int kMaximumFeatureLevel = 3;

inline std::string formatFeatureLevelRange(const std::string_view separator, const std::string_view lastSeparator) {
  std::string text;
  for (int level = kMinimumFeatureLevel; level <= kMaximumFeatureLevel; ++level) {
    if (!text.empty()) {
      text += (level == kMaximumFeatureLevel) ? lastSeparator : separator;
    }
    text += std::to_string(level);
  }
  return text;
}

inline std::string validFeatureLevelListText() {
  return formatFeatureLevelRange(", ", " ou ");
}

inline std::string validFeatureLevelPipeText() {
  return formatFeatureLevelRange("|", "|");
}

inline std::string invalidFeatureLevelMessage(const std::string_view rawLevelText) {
  return "feature level `" + std::string(rawLevelText) + "` não existe. Use " + validFeatureLevelListText();
}

inline std::expected<void, std::string> validateFeatureLevelRange(const int level) {
  if (level < kMinimumFeatureLevel || level > kMaximumFeatureLevel) {
    return std::unexpected(invalidFeatureLevelMessage(std::to_string(level)));
  }
  return {};
}

} // namespace vehiclecraft::render
