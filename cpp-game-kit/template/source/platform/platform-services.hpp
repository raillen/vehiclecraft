#pragma once

#include <string>

namespace game::platform {

// The only boundary between the game and the platform SDKs (Steam today).
// Gameplay code depends on this interface, never on a concrete SDK: tests,
// the headless server and the web build run the stub implementation.
class PlatformServices {
public:
  virtual ~PlatformServices() = default;

  PlatformServices(const PlatformServices&) = delete;
  PlatformServices& operator=(const PlatformServices&) = delete;
  PlatformServices(PlatformServices&&) = delete;
  PlatformServices& operator=(PlatformServices&&) = delete;

  [[nodiscard]] virtual bool isSteamAvailable() const = 0;
  [[nodiscard]] virtual std::string platformName() const = 0;

protected:
  PlatformServices() = default;
};

// Development stub: no SDK linked, every answer is "not available".
class StubPlatformServices final : public PlatformServices {
public:
  [[nodiscard]] bool isSteamAvailable() const override;
  [[nodiscard]] std::string platformName() const override;
};

} // namespace game::platform
