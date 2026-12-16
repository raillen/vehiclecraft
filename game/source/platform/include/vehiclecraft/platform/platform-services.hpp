#pragma once

#include <string>

namespace vehiclecraft::platform {

// The only boundary to platform services (Steam and friends). This version ships the stub only:
// the game never talks to Steam outside this interface, and the stub reports "not available".
class PlatformServices {
public:
  virtual ~PlatformServices() = default;

  virtual bool isAvailable() const = 0;
  virtual std::string statusDescription() const = 0;
};

// Development stub: no SDK, no network, honest about being absent.
class StubPlatformServices final : public PlatformServices {
public:
  bool isAvailable() const override {
    return false;
  }
  std::string statusDescription() const override {
    return "Plataforma Steam não ligada nesta versão (stub).";
  }
};

} // namespace vehiclecraft::platform
