#include "render/render-engine.hpp"

#include <filament/Camera.h>
#include <filament/Engine.h>
#include <filament/Renderer.h>
#include <filament/Scene.h>
#include <filament/Skybox.h>
#include <filament/SwapChain.h>
#include <filament/View.h>
#include <filament/Viewport.h>
#include <utils/EntityManager.h>

#include <utility>

namespace game::render {
namespace {

constexpr double verticalFieldOfViewDegrees = 40.0;
constexpr double nearPlaneMeters = 0.1;
constexpr double farPlaneMeters = 100.0;

filament::Engine::Backend toFilamentBackend(RenderBackend backend) {
  return backend == RenderBackend::Vulkan ? filament::Engine::Backend::VULKAN
                                          : filament::Engine::Backend::OPENGL;
}

} // namespace

std::expected<RenderEngine, RenderError> RenderEngine::create(RenderBackend backend,
                                                              void* nativeWindow,
                                                              std::uint32_t width,
                                                              std::uint32_t height) {
  if (width == 0 || height == 0) {
    return std::unexpected(RenderError::InvalidSize);
  }

  RenderEngine renderEngine;
  renderEngine.engine_ = filament::Engine::create(toFilamentBackend(backend));
  if (renderEngine.engine_ == nullptr) {
    return std::unexpected(RenderError::EngineCreationFailed);
  }
  filament::Engine* engine = renderEngine.engine_;

  if (nativeWindow != nullptr) {
    renderEngine.swapChain_ = engine->createSwapChain(nativeWindow);
  } else {
    renderEngine.swapChain_ =
      engine->createSwapChain(width, height, filament::SwapChain::CONFIG_READABLE);
  }
  renderEngine.renderer_ = engine->createRenderer();
  renderEngine.scene_ = engine->createScene();
  renderEngine.view_ = engine->createView();
  renderEngine.skybox_ = filament::Skybox::Builder().color({0.2F, 0.4F, 0.8F, 1.0F}).build(*engine);
  renderEngine.scene_->setSkybox(renderEngine.skybox_);

  renderEngine.cameraEntity_ = utils::EntityManager::get().create();
  filament::Camera* camera = engine->createCamera(renderEngine.cameraEntity_);
  const double aspectRatio = static_cast<double>(width) / static_cast<double>(height);
  camera->setProjection(verticalFieldOfViewDegrees, aspectRatio, nearPlaneMeters, farPlaneMeters);
  camera->lookAt({0.0, 0.0, 5.0}, {0.0, 0.0, 0.0});

  renderEngine.view_->setCamera(camera);
  renderEngine.view_->setScene(renderEngine.scene_);
  renderEngine.view_->setViewport({0, 0, width, height});
  renderEngine.width_ = width;
  renderEngine.height_ = height;
  return renderEngine;
}

RenderEngine::~RenderEngine() {
  destroyOwnedObjects();
}

RenderEngine::RenderEngine(RenderEngine&& other) noexcept
  : engine_(std::exchange(other.engine_, nullptr)),
    swapChain_(std::exchange(other.swapChain_, nullptr)),
    renderer_(std::exchange(other.renderer_, nullptr)),
    scene_(std::exchange(other.scene_, nullptr)), view_(std::exchange(other.view_, nullptr)),
    skybox_(std::exchange(other.skybox_, nullptr)),
    cameraEntity_(std::exchange(other.cameraEntity_, utils::Entity{})),
    width_(std::exchange(other.width_, 0)), height_(std::exchange(other.height_, 0)) {}

RenderEngine& RenderEngine::operator=(RenderEngine&& other) noexcept {
  if (this != &other) {
    destroyOwnedObjects();
    engine_ = std::exchange(other.engine_, nullptr);
    swapChain_ = std::exchange(other.swapChain_, nullptr);
    renderer_ = std::exchange(other.renderer_, nullptr);
    scene_ = std::exchange(other.scene_, nullptr);
    view_ = std::exchange(other.view_, nullptr);
    skybox_ = std::exchange(other.skybox_, nullptr);
    cameraEntity_ = std::exchange(other.cameraEntity_, utils::Entity{});
    width_ = std::exchange(other.width_, 0);
    height_ = std::exchange(other.height_, 0);
  }
  return *this;
}

bool RenderEngine::renderFrame() {
  if (engine_ == nullptr) {
    return false;
  }
  if (!renderer_->beginFrame(swapChain_)) {
    return false;
  }
  renderer_->render(view_);
  renderer_->endFrame();
  return true;
}

void RenderEngine::destroyOwnedObjects() noexcept {
  if (engine_ == nullptr) {
    return;
  }
  engine_->flushAndWait();
  // Filament sample order: swap chain first, engine last. The camera has no
  // destroy(Camera*) overload; destroying its entity tears the component down.
  engine_->destroy(swapChain_);
  engine_->destroy(renderer_);
  engine_->destroy(scene_);
  engine_->destroy(view_);
  engine_->destroy(skybox_);
  engine_->destroy(cameraEntity_);
  filament::Engine::destroy(&engine_);
  releaseOwnership();
}

void RenderEngine::releaseOwnership() noexcept {
  engine_ = nullptr;
  swapChain_ = nullptr;
  renderer_ = nullptr;
  scene_ = nullptr;
  view_ = nullptr;
  skybox_ = nullptr;
  cameraEntity_ = utils::Entity{};
  width_ = 0;
  height_ = 0;
}

} // namespace game::render
