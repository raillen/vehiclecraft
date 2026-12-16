#pragma once

#include <utils/Entity.h>

#include <cstdint>
#include <expected>

namespace filament {
class Engine;
class Renderer;
class Scene;
class Skybox;
class SwapChain;
class View;
} // namespace filament

namespace game::render {

enum class RenderBackend : std::uint8_t {
  Vulkan,
  OpenGl,
};

enum class RenderError : std::uint8_t {
  EngineCreationFailed,
  InvalidSize,
};

// RAII owner of one Filament engine and the objects the template draws with:
// a skybox-colored scene seen by one camera. The simulation never sees this
// class; app code feeds it finished frames.
//
// Two swap chain modes, decided by the caller:
// - nativeWindow != nullptr: present to that OS window (Vulkan on X11).
// - nativeWindow == nullptr: offscreen swap chain of the given size, readable
//   back. OpenGL takes this path in the template because Filament's GLX
//   platform fails with BadMatch on an XWayland window (see kit README,
//   pending spikes) -- the choice is explicit here, not a silent fallback.
class RenderEngine {
public:
  static std::expected<RenderEngine, RenderError>
  create(RenderBackend backend, void* nativeWindow, std::uint32_t width, std::uint32_t height);

  ~RenderEngine();

  RenderEngine(const RenderEngine&) = delete;
  RenderEngine& operator=(const RenderEngine&) = delete;
  RenderEngine(RenderEngine&& other) noexcept;
  RenderEngine& operator=(RenderEngine&& other) noexcept;

  // Draws one frame. Returns false only when Filament asks to skip it
  // (beginFrame returned false); the caller then simply does not count it.
  bool renderFrame();

private:
  RenderEngine() = default;
  void destroyOwnedObjects() noexcept;
  void releaseOwnership() noexcept;

  filament::Engine* engine_ = nullptr;
  filament::SwapChain* swapChain_ = nullptr;
  filament::Renderer* renderer_ = nullptr;
  filament::Scene* scene_ = nullptr;
  filament::View* view_ = nullptr;
  filament::Skybox* skybox_ = nullptr;
  utils::Entity cameraEntity_;
  std::uint32_t width_ = 0;
  std::uint32_t height_ = 0;
};

} // namespace game::render
