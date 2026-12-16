#include "platform/platform-services.hpp"

namespace game::platform {

bool StubPlatformServices::isSteamAvailable() const {
  return false;
}

std::string StubPlatformServices::platformName() const {
  return "stub";
}

} // namespace game::platform
