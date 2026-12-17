#pragma once

#include <array>
#include <cstdint>
#include <expected>
#include <filesystem>
#include <memory>
#include <optional>
#include <string>
#include <vector>

// car-model.hpp (and the world headers inside it) first: Filament's utils/debug.h defines an
// `assert_invariant` macro that would break nlohmann/json if they were parsed afterwards.
#include "vehiclecraft/render/car-model.hpp"

#include <filament/Camera.h>
#include <filament/ColorGrading.h>
#include <filament/Engine.h>
#include <filament/IndirectLight.h>
#include <filament/Material.h>
#include <filament/RenderTarget.h>
#include <filament/Renderer.h>
#include <filament/Scene.h>
#include <filament/Skybox.h>
#include <filament/SwapChain.h>
#include <filament/Texture.h>
#include <filament/ToneMapper.h>
#include <filament/View.h>
#include <utils/Entity.h>

#include "vehiclecraft/render/rml-render-interface.hpp"
#include "vehiclecraft/render/track-scene.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"

namespace vehiclecraft::render {

enum class GraphicsBackendKind { Vulkan, OpenGL };

// Checks a requested feature level against the values reported by the backend (Portuguese error when unsupported).
std::expected<int, std::string> validateRequestedFeatureLevel(int requested, int supported, int active);

// One entry of the renderer's frame-timing history (steady-clock nanoseconds; negative values are
// Filament's INVALID/PENDING sentinels when the backend cannot report that timestamp — on the
// Linux Vulkan backend displayPresent comes back INVALID, so measurements use gpuFrameComplete
// and displayPresentInterval instead).
struct FrameTimingSnapshot {
  uint32_t frameIdentifier = 0;
  int64_t beginFrameNanoseconds = -1;
  int64_t endFrameNanoseconds = -1;
  int64_t gpuFrameDurationNanoseconds = -1;
  int64_t vsyncNanoseconds = -1;
  int64_t gpuFrameCompleteNanoseconds = -1;
  int64_t displayPresentNanoseconds = -1;
  int64_t displayPresentIntervalNanoseconds = 0;
};

struct RenderEngineOptions {
  GraphicsBackendKind backend = GraphicsBackendKind::Vulkan;
  uint32_t widthPixels = 1280;
  uint32_t heightPixels = 720;
  // Native window handle for the swap chain (X11 window number on this desktop); 0 builds an offscreen swap chain.
  uintptr_t nativeWindowHandle = 0;
  std::filesystem::path materialsDirectory;
  // Requested Filament feature level (0..3). Empty keeps Filament's default.
  std::optional<int> featureLevel;
};

// RAII owner of the Filament engine, both views (3D + UI), the track scene resources and the car model.
class RenderEngine {
public:
  RenderEngine() = default;
  ~RenderEngine();

  RenderEngine(const RenderEngine&) = delete;
  RenderEngine& operator=(const RenderEngine&) = delete;

  static std::expected<std::unique_ptr<RenderEngine>, std::string> create(const RenderEngineOptions& options);

  void setCircuitScene(const world::CircuitDefinition& circuit);
  std::expected<void, std::string> loadCarFromGlbFile(const std::filesystem::path& glbPath);
  void applyCarPose(const sim::CarPose& pose, const world::VehicleDefinition& vehicle);
  void setCamera(const sim::CameraPose& cameraPose);
  // Applies anti-aliasing, anisotropy and motion blur settings to the live views (values are sanitized first).
  void applyVisualSettings(const settings::VisualSettings& settings);
  [[nodiscard]] const settings::VisualSettings& visualSettings() const {
    return visualSettings_;
  }
  // True when the motion blur post-process is actually running (enabled, resources ready, scene visible).
  [[nodiscard]] bool isMotionBlurActive() const;

  // Returns false when Filament's frame pacing says to skip this frame (GPU behind the CPU);
  // the caller must not render or call endFrame() for a skipped frame.
  bool beginFrame();
  [[nodiscard]] uint64_t frameSkipCount() const {
    return frameSkipCount_;
  }
  std::vector<FrameTimingSnapshot> recentFrameTimings(size_t historySize);
  [[nodiscard]] int activeFeatureLevel() const;
  [[nodiscard]] int supportedFeatureLevel() const;
  // Filament's own count of renderables visible in the last render of the 3D view (-1 when the cache is invalid).
  [[nodiscard]] int visibleRenderableCount() const;
  // Derived scene counters + measured visible renderables (see render-counters.hpp and docs/game/README.md).
  [[nodiscard]] RenderCounters renderCounters() const;
  void flushAndWait() {
    engine_->flushAndWait();
  }
  // Linear-space clear color of the frame (before any scene/UI render).
  void setClearColor(float red, float green, float blue, float alpha);
  // False clears the frame to the clear color without drawing the 3D scene (HUD demo backdrop).
  void setSceneRenderingEnabled(bool isEnabled);
  // Restricts motion blur to live driving so pause, start and settings screens stay sharp.
  void setMotionBlurScreenAllowed(bool isAllowed);
  void renderScene();
  void renderUserInterface();
  void endFrame();

  // Must be called between beginFrame() and endFrame(), after the renders. Rows come out top row first.
  // Issues a full-frame readback, ends the open frame and blocks until the pixels are copied.
  // Call only right after a successful beginFrame()+render*, with no endFrame() afterwards.
  std::vector<uint8_t> endFrameAndReadPixelsRgba();

  void resize(uint32_t widthPixels, uint32_t heightPixels);
  [[nodiscard]] uint32_t widthPixels() const {
    return widthPixels_;
  }
  [[nodiscard]] uint32_t heightPixels() const {
    return heightPixels_;
  }
  RmlRenderInterface& userInterfaceRenderer() {
    return *userInterfaceRenderer_;
  }

private:
  void updateUserInterfaceCameraProjection();
  void createSwapChain(const RenderEngineOptions& options);
  void createViews(const RenderEngineOptions& options);
  void createCameras();
  void createLightingAndSky();
  void createUserInterfaceAndBlur(const RenderEngineOptions& options);
  void destroySceneAssets();
  void destroyLightingAndSky();
  void destroyViewsAndCameras();
  void destroySwapChainAndEngine();
  void ensureMotionBlurResources();
  void destroyMotionBlurResources();
  void updateMotionBlurVector(const sim::CameraPose& cameraPose);

  filament::Engine* engine_ = nullptr;
  filament::Renderer* renderer_ = nullptr;
  filament::SwapChain* swapChain_ = nullptr;
  filament::Scene* scene_ = nullptr;
  filament::Scene* userInterfaceScene_ = nullptr;
  filament::View* view_ = nullptr;
  filament::View* userInterfaceView_ = nullptr;
  filament::Camera* camera_ = nullptr;
  filament::Camera* userInterfaceCamera_ = nullptr;
  utils::Entity cameraEntity_;
  utils::Entity userInterfaceCameraEntity_;
  utils::Entity sunEntity_;
  filament::IndirectLight* indirectLight_ = nullptr;
  filament::Skybox* skybox_ = nullptr;
  filament::ColorGrading* sceneColorGrading_ = nullptr;
  filament::ColorGrading* userInterfaceColorGrading_ = nullptr;
  filament::Texture* skyCubemapTexture_ = nullptr;
  filament::Material* userInterfaceMaterial_ = nullptr;
  filament::Material* litMaterial_ = nullptr;
  std::unique_ptr<RmlRenderInterface> userInterfaceRenderer_;
  TrackSceneResources trackResources_;
  std::unique_ptr<CarModel> carModel_;
  settings::VisualSettings visualSettings_;
  bool isSceneRenderingEnabled_ = true;
  bool isMotionBlurScreenAllowed_ = true;
  bool hasPreviousCameraPose_ = false;
  std::array<double, 3> previousCameraForward_{0.0, 0.0, -1.0};
  float panBlurU_ = 0.0F;
  float panBlurV_ = 0.0F;
  double carSpeedMetersPerSecond_ = 0.0;
  filament::Material* blurMaterial_ = nullptr;
  filament::MaterialInstance* blurMaterialInstance_ = nullptr;
  filament::Scene* blurScene_ = nullptr;
  filament::View* blurView_ = nullptr;
  filament::Camera* blurCamera_ = nullptr;
  utils::Entity blurCameraEntity_;
  utils::Entity blurQuadEntity_;
  filament::VertexBuffer* blurVertexBuffer_ = nullptr;
  filament::IndexBuffer* blurIndexBuffer_ = nullptr;
  filament::Texture* blurTexture_ = nullptr;
  filament::RenderTarget* blurRenderTarget_ = nullptr;
  filament::ColorGrading* blurColorGrading_ = nullptr;
  uint64_t frameSkipCount_ = 0;
  uintptr_t nativeWindowHandle_ = 0;
  uint32_t widthPixels_ = 0;
  uint32_t heightPixels_ = 0;
  RenderEngineOptions options_;
};

} // namespace vehiclecraft::render
