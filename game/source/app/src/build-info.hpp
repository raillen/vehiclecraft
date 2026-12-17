#pragma once

#include <string>

#if defined(__has_include)
#if __has_include("build-git-info.hpp")
#include "build-git-info.hpp"
namespace vehiclecraft::app::detail {
inline constexpr bool kHasGeneratedGitCommit = true;
}
#else
namespace vehiclecraft::app::detail {
inline constexpr bool kHasGeneratedGitCommit = false;
inline constexpr const char* kGeneratedGitCommit = "desconhecido";
} // namespace vehiclecraft::app::detail
#endif
#else
namespace vehiclecraft::app::detail {
inline constexpr bool kHasGeneratedGitCommit = false;
inline constexpr const char* kGeneratedGitCommit = "desconhecido";
} // namespace vehiclecraft::app::detail
#endif

#ifdef VEHICLECRAFT_BUILD_TYPE
constexpr const char* kBuildType = VEHICLECRAFT_BUILD_TYPE;
#else
constexpr const char* kBuildType = "desconhecido";
#endif
#ifdef VEHICLECRAFT_BUILD_OPTIMIZATION
constexpr const char* kBuildOptimization = VEHICLECRAFT_BUILD_OPTIMIZATION;
#else
constexpr const char* kBuildOptimization = "desconhecida";
#endif
#ifdef VEHICLECRAFT_GIT_COMMIT
constexpr const char* kFallbackGitCommit = VEHICLECRAFT_GIT_COMMIT;
#else
constexpr const char* kFallbackGitCommit = "desconhecido";
#endif
constexpr const char* kBuildCommit =
    vehiclecraft::app::detail::kHasGeneratedGitCommit ? vehiclecraft::app::detail::kGeneratedGitCommit : kFallbackGitCommit;

namespace vehiclecraft::app {

struct BuildInfo {
  std::string type = kBuildType;
  std::string optimization = kBuildOptimization;
  std::string commit = kBuildCommit;
};

inline BuildInfo buildInfo() {
  return BuildInfo{};
}

inline bool isUnoptimizedBuild(const BuildInfo& info) {
  return info.optimization == "-O0" || info.optimization == "desconhecida";
}

inline std::string versionText() {
  const BuildInfo info = buildInfo();
  return "vehiclecraft-game " + info.commit + " (build " + info.type + ", otimização " + info.optimization + ")";
}

} // namespace vehiclecraft::app
