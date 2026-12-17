#include "vehiclecraft/render/render-engine.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <iterator>
#include <numbers>
#include <semaphore>

#include <backend/PixelBufferDescriptor.h>
#include <filament/LightManager.h>
#include <filament/RenderableManager.h>
#include <filament/TextureSampler.h>
#include <filament/Viewport.h>
#include <math/mat4.h>
#include <math/vec2.h>
#include <utils/EntityManager.h>

#include "vehiclecraft/render/feature-level.hpp"

namespace vehiclecraft::render {
namespace {

using namespace filament;

Engine::Backend graphicsBackendOf(const GraphicsBackendKind backendKind) {
  return backendKind == GraphicsBackendKind::Vulkan ? Engine::Backend::VULKAN : Engine::Backend::OPENGL;
}

std::expected<Engine*, std::string> createFilamentEngine(const RenderEngineOptions& options) {
  Engine* engine = nullptr;
  if (options.featureLevel.has_value()) {
    const auto range = validateFeatureLevelRange(*options.featureLevel);
    if (!range) {
      return std::unexpected(range.error());
    }
    Engine::Builder engineBuilder;
    engineBuilder.backend(graphicsBackendOf(options.backend));
    engineBuilder.featureLevel(static_cast<Engine::FeatureLevel>(*options.featureLevel));
    engine = engineBuilder.build();
  } else {
    engine = Engine::create(graphicsBackendOf(options.backend));
  }
  if (engine == nullptr) {
    return std::unexpected(std::string("não foi possível criar o motor Filament (backend gráfico indisponível)"));
  }
  return engine;
}

bool normalizeVector3(std::array<double, 3>& vector) {
  const double length = std::sqrt(vector[0] * vector[0] + vector[1] * vector[1] + vector[2] * vector[2]);
  if (!(length > 1e-6)) {
    return false;
  }
  std::transform(vector.begin(), vector.end(), vector.begin(), [length](const double component) { return component / length; });
  return true;
}

// Deterministic gradient sky (zenith → horizon → ground, plus a sun glow) baked into a cubemap at startup.
// shortcut: replaces the package KTX environment, whose filtered values rendered as colored noise on both backends.
double smoothstepOf(const double edge0, const double edge1, const double value) {
  const double fraction = std::clamp((value - edge0) / (edge1 - edge0), 0.0, 1.0);
  return fraction * fraction * (3.0 - 2.0 * fraction);
}

float computeRadialMotionBlurStrength(const double speedMetersPerSecond, const double intensity) {
  if (!(intensity > 0.0) || !(speedMetersPerSecond > 8.0)) {
    return 0.0F;
  }
  const double clampedIntensity = std::clamp(intensity, 0.0, 1.0);
  const double speedRamp = smoothstepOf(8.0, 42.0, speedMetersPerSecond);
  constexpr double kMaximumRadialStrength = 0.095;
  return static_cast<float>(kMaximumRadialStrength * speedRamp * clampedIntensity);
}

void applyScenePostProcessEffects(View& sceneView, const bool supportsMsaa, const settings::VisualSettings& settings) {
  TemporalAntiAliasingOptions temporalAntiAliasing;
  temporalAntiAliasing.enabled = settings.isTemporalAntiAliasingEnabled;
  temporalAntiAliasing.sharpness = 0.25F;
  sceneView.setTemporalAntiAliasingOptions(temporalAntiAliasing);

  BloomOptions bloom;
  bloom.enabled = settings.isBloomEnabled;
  bloom.strength = 0.08F;
  bloom.resolution = 384;
  bloom.levels = 6;
  bloom.blendMode = BloomOptions::BlendMode::ADD;
  bloom.threshold = true;
  bloom.highlight = 1000.0F;
  bloom.quality = QualityLevel::MEDIUM;
  sceneView.setBloomOptions(bloom);

  AmbientOcclusionOptions ambientOcclusion;
  ambientOcclusion.aoType = AmbientOcclusionOptions::AmbientOcclusionType::GTAO;
  ambientOcclusion.enabled = supportsMsaa && settings.isAmbientOcclusionEnabled;
  ambientOcclusion.radius = 0.55F;
  ambientOcclusion.power = 1.15F;
  ambientOcclusion.intensity = 1.1F;
  ambientOcclusion.resolution = 0.5F;
  ambientOcclusion.quality = QualityLevel::MEDIUM;
  ambientOcclusion.lowPassFilter = QualityLevel::MEDIUM;
  ambientOcclusion.upsampling = QualityLevel::LOW;
  sceneView.setAmbientOcclusionOptions(ambientOcclusion);
}

void applySunShadowSettings(Engine& engine, const utils::Entity sunEntity, const bool highQualityShadows) {
  if (sunEntity.isNull()) {
    return;
  }
  auto& lightManager = engine.getLightManager();
  const auto sunInstance = lightManager.getInstance(sunEntity);
  if (!sunInstance.isValid()) {
    return;
  }
  LightManager::ShadowOptions shadowOptions;
  if (highQualityShadows) {
    shadowOptions.mapSize = 2048;
    shadowOptions.shadowCascades = 3;
    shadowOptions.cascadeSplitPositions[0] = 0.10F;
    shadowOptions.cascadeSplitPositions[1] = 0.30F;
    shadowOptions.cascadeSplitPositions[2] = 0.65F;
    shadowOptions.shadowFar = 180.0F;
    shadowOptions.screenSpaceContactShadows = true;
  } else {
    shadowOptions.mapSize = 1024;
    shadowOptions.shadowCascades = 1;
    shadowOptions.shadowFar = 0.0F;
    shadowOptions.screenSpaceContactShadows = false;
  }
  lightManager.setShadowOptions(sunInstance, shadowOptions);
}

Texture* makeGradientSkyCubemap(Engine& engine) {
  constexpr uint32_t faceSize = kSkyCubemapFaceSizePixels;
  constexpr int directionCount = static_cast<int>(kSkyCubemapFaceCount);
  // Direction the sunlight travels, matching the sun light below (from the sun toward the scene is the opposite).
  const std::array<double, 3> sunDirection{-0.353, 0.840, 0.462};
  const auto directionForFacePixel = [](const int faceIndex, const double across, const double vertical) {
    switch (faceIndex) {
    case 0:
      return std::array<double, 3>{1.0, vertical, -across};
    case 1:
      return std::array<double, 3>{-1.0, vertical, across};
    case 2:
      return std::array<double, 3>{across, 1.0, -vertical};
    case 3:
      return std::array<double, 3>{across, -1.0, vertical};
    case 4:
      return std::array<double, 3>{across, vertical, 1.0};
    default:
      return std::array<double, 3>{-across, vertical, -1.0};
    }
  };
  auto* cubemap = Texture::Builder()
                      .width(faceSize)
                      .height(faceSize)
                      .depth(6)
                      .levels(7)
                      .sampler(Texture::Sampler::SAMPLER_CUBEMAP)
                      .usage(Texture::Usage::SAMPLEABLE | Texture::Usage::UPLOADABLE | Texture::Usage::GEN_MIPMAPPABLE)
                      .format(Texture::InternalFormat::SRGB8_A8)
                      .build(engine);
  if (cubemap == nullptr) {
    return nullptr;
  }
  const std::array<double, 3> zenithColor{0.30, 0.52, 0.85};
  const std::array<double, 3> horizonColor{0.82, 0.89, 0.96};
  const std::array<double, 3> groundColor{0.42, 0.46, 0.38};
  for (int faceIndex = 0; faceIndex < directionCount; ++faceIndex) {
    auto facePixels = std::make_unique<uint8_t[]>(static_cast<std::size_t>(faceSize) * faceSize * 4);
    for (uint32_t row = 0; row < faceSize; ++row) {
      const double vertical = 1.0 - (2.0 * (static_cast<double>(row) + 0.5) / static_cast<double>(faceSize) - 1.0);
      for (uint32_t column = 0; column < faceSize; ++column) {
        const double across = 2.0 * (static_cast<double>(column) + 0.5) / static_cast<double>(faceSize) - 1.0;
        std::array<double, 3> direction = directionForFacePixel(faceIndex, across, vertical);
        const double directionLength = std::sqrt(direction[0] * direction[0] + direction[1] * direction[1] + direction[2] * direction[2]);
        std::transform(direction.begin(), direction.end(), direction.begin(),
                       [directionLength](const double component) { return component / directionLength; });
        std::array<double, 3> color;
        if (direction[1] >= 0.0) {
          const double blend = smoothstepOf(0.0, 0.75, direction[1]);
          for (int channel = 0; channel < 3; ++channel) {
            color[static_cast<std::size_t>(channel)] =
                horizonColor[static_cast<std::size_t>(channel)] * (1.0 - blend) + zenithColor[static_cast<std::size_t>(channel)] * blend;
          }
        } else {
          const double blend = smoothstepOf(0.0, 0.25, -direction[1]);
          for (int channel = 0; channel < 3; ++channel) {
            color[static_cast<std::size_t>(channel)] =
                horizonColor[static_cast<std::size_t>(channel)] * (1.0 - blend) + groundColor[static_cast<std::size_t>(channel)] * blend;
          }
        }
        const double sunAmount = direction[0] * sunDirection[0] + direction[1] * sunDirection[1] + direction[2] * sunDirection[2];
        if (sunAmount > 0.0) {
          const double glow = std::pow(sunAmount, 350.0) * 8.0 + std::pow(sunAmount, 8.0) * 0.18;
          color[0] = std::min(1.0, color[0] + glow);
          color[1] = std::min(1.0, color[1] + glow * 0.92);
          color[2] = std::min(1.0, color[2] + glow * 0.78);
        }
        const std::size_t pixelIndex = static_cast<std::size_t>((row * faceSize + column) * 4);
        facePixels[pixelIndex] = static_cast<uint8_t>(std::clamp(color[0], 0.0, 1.0) * 255.0);
        facePixels[pixelIndex + 1] = static_cast<uint8_t>(std::clamp(color[1], 0.0, 1.0) * 255.0);
        facePixels[pixelIndex + 2] = static_cast<uint8_t>(std::clamp(color[2], 0.0, 1.0) * 255.0);
        facePixels[pixelIndex + 3] = 255;
      }
    }
    cubemap->setImage(engine, 0, 0, 0, static_cast<uint32_t>(faceIndex), faceSize, faceSize, 1,
                      Texture::PixelBufferDescriptor(
                          facePixels.release(), static_cast<std::size_t>(faceSize) * faceSize * 4, Texture::Format::RGBA,
                          Texture::Type::UBYTE,
                          [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                            std::unique_ptr<uint8_t[]>{static_cast<uint8_t*>(bufferData)}.reset();
                          },
                          nullptr));
  }
  cubemap->generateMipmaps(engine);
  return cubemap;
}

std::vector<uint8_t> readAllBytes(const std::filesystem::path& filePath) {
  std::ifstream inputStream(filePath, std::ios::binary);
  return std::vector<uint8_t>((std::istreambuf_iterator<char>(inputStream)), std::istreambuf_iterator<char>());
}

Material* loadMaterialPackage(Engine& engine, const std::filesystem::path& materialPath, const char* materialName) {
  const std::vector<uint8_t> materialBytes = readAllBytes(materialPath);
  if (materialBytes.empty()) {
    return nullptr;
  }
  (void)materialName;
  return Material::Builder().package(materialBytes.data(), materialBytes.size()).build(engine);
}

// Both game material packages are loaded once and checked against the active feature level
// (the track scene reuses the lit material instead of loading its own copy).
std::expected<Material*, std::string> loadCheckedMaterialPackage(Engine& engine, const std::filesystem::path& materialsDirectory,
                                                                 const char* materialFile) {
  Material* material = loadMaterialPackage(engine, materialsDirectory / materialFile, materialFile);
  if (material == nullptr) {
    return std::unexpected(std::string("material ") + materialFile + " não encontrado em " + materialsDirectory.string());
  }
  const int requiredLevel = static_cast<int>(material->getFeatureLevel());
  const int activeLevel = static_cast<int>(engine.getActiveFeatureLevel());
  if (requiredLevel > activeLevel) {
    engine.destroy(material);
    return std::unexpected(std::string("o feature level ") + std::to_string(activeLevel) +
                           " não é suportado pelos materiais do jogo (mínimo " + std::to_string(requiredLevel) + "); use --feature-level " +
                           std::to_string(requiredLevel));
  }
  return material;
}

struct CheckedMaterials {
  Material* uiMaterial = nullptr;
  Material* litMaterial = nullptr;
};

std::expected<CheckedMaterials, std::string> loadCheckedMaterials(Engine& engine, const std::filesystem::path& materialsDirectory) {
  auto uiResult = loadCheckedMaterialPackage(engine, materialsDirectory, "ui-unlit.filamat");
  if (!uiResult) {
    return std::unexpected(uiResult.error());
  }
  auto litResult = loadCheckedMaterialPackage(engine, materialsDirectory, "lit-textured.filamat");
  if (!litResult) {
    engine.destroy(*uiResult);
    return std::unexpected(litResult.error());
  }
  return CheckedMaterials{*uiResult, *litResult};
}

// Full-screen clip-space quad (z = 0) for the motion blur pass: positions in [-1, 1], UVs with v = 0 at the top.
void buildFullscreenQuad(Engine& engine, VertexBuffer*& vertexBuffer, IndexBuffer*& indexBuffer) {
  struct QuadVertex {
    float position[3];
    float uv[2];
  };
  constexpr std::array<QuadVertex, 4> vertices = {{{{-1.0F, -1.0F, 0.0F}, {0.0F, 1.0F}},
                                                   {{1.0F, -1.0F, 0.0F}, {1.0F, 1.0F}},
                                                   {{1.0F, 1.0F, 0.0F}, {1.0F, 0.0F}},
                                                   {{-1.0F, 1.0F, 0.0F}, {0.0F, 0.0F}}}};
  constexpr std::array<uint32_t, 6> indices = {0, 1, 2, 0, 2, 3};
  vertexBuffer = VertexBuffer::Builder()
                     .bufferCount(1)
                     .vertexCount(static_cast<uint32_t>(vertices.size()))
                     .attribute(VertexAttribute::POSITION, 0, VertexBuffer::AttributeType::FLOAT3, 0, sizeof(QuadVertex))
                     .attribute(VertexAttribute::UV0, 0, VertexBuffer::AttributeType::FLOAT2, sizeof(float) * 3, sizeof(QuadVertex))
                     .build(engine);
  auto vertexCopy = std::make_unique<QuadVertex[]>(vertices.size());
  std::copy_n(vertices.data(), vertices.size(), vertexCopy.get());
  vertexBuffer->setBufferAt(engine, 0,
                            VertexBuffer::BufferDescriptor(
                                vertexCopy.release(), vertices.size() * sizeof(QuadVertex),
                                [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                  std::unique_ptr<QuadVertex[]>{static_cast<QuadVertex*>(bufferData)}.reset();
                                },
                                nullptr));
  indexBuffer =
      IndexBuffer::Builder().indexCount(static_cast<uint32_t>(indices.size())).bufferType(IndexBuffer::IndexType::UINT).build(engine);
  auto indexCopy = std::make_unique<uint32_t[]>(indices.size());
  std::copy_n(indices.data(), indices.size(), indexCopy.get());
  indexBuffer->setBuffer(engine, IndexBuffer::BufferDescriptor(
                                     indexCopy.release(), indices.size() * sizeof(uint32_t),
                                     [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                       std::unique_ptr<uint32_t[]>{static_cast<uint32_t*>(bufferData)}.reset();
                                     },
                                     nullptr));
}

} // namespace

std::expected<int, std::string> validateRequestedFeatureLevel(const int requested, const int supported, const int active) {
  const auto range = validateFeatureLevelRange(requested);
  if (!range) {
    return std::unexpected(range.error());
  }
  if (requested > supported || active != requested) {
    return std::unexpected(std::string("o backend não suporta o feature level ") + std::to_string(requested) + " (suportado até " +
                           std::to_string(supported) + "); feature level ativo: " + std::to_string(active));
  }
  return requested;
}

RenderEngine::~RenderEngine() {
  if (engine_ == nullptr) {
    return;
  }
  engine_->flushAndWait();
  destroyMotionBlurResources();
  if (carModel_ != nullptr) {
    carModel_->removeFromScene(*scene_);
    carModel_->destroyAssets();
    carModel_.reset();
  }
  trackResources_.destroy(*engine_);
  if (userInterfaceRenderer_ != nullptr) {
    userInterfaceRenderer_.reset();
  }
  if (userInterfaceMaterial_ != nullptr) {
    engine_->destroy(userInterfaceMaterial_);
    userInterfaceMaterial_ = nullptr;
  }
  if (litMaterial_ != nullptr) {
    engine_->destroy(litMaterial_);
    litMaterial_ = nullptr;
  }
  if (skybox_ != nullptr) {
    engine_->destroy(skybox_);
    skybox_ = nullptr;
  }
  if (indirectLight_ != nullptr) {
    engine_->destroy(indirectLight_);
    indirectLight_ = nullptr;
  }
  if (skyCubemapTexture_ != nullptr) {
    engine_->destroy(skyCubemapTexture_);
    skyCubemapTexture_ = nullptr;
  }
  if (!sunEntity_.isNull()) {
    engine_->destroy(sunEntity_);
    sunEntity_ = {};
  }
  if (view_ != nullptr) {
    engine_->destroy(view_);
    view_ = nullptr;
  }
  if (userInterfaceView_ != nullptr) {
    engine_->destroy(userInterfaceView_);
    userInterfaceView_ = nullptr;
  }
  if (scene_ != nullptr) {
    engine_->destroy(scene_);
    scene_ = nullptr;
  }
  if (userInterfaceScene_ != nullptr) {
    engine_->destroy(userInterfaceScene_);
    userInterfaceScene_ = nullptr;
  }
  if (!cameraEntity_.isNull()) {
    engine_->destroyCameraComponent(cameraEntity_);
    utils::EntityManager::get().destroy(cameraEntity_);
    cameraEntity_ = {};
  }
  if (!userInterfaceCameraEntity_.isNull()) {
    engine_->destroyCameraComponent(userInterfaceCameraEntity_);
    utils::EntityManager::get().destroy(userInterfaceCameraEntity_);
    userInterfaceCameraEntity_ = {};
  }
  if (swapChain_ != nullptr) {
    engine_->destroy(swapChain_);
    swapChain_ = nullptr;
  }
  if (renderer_ != nullptr) {
    engine_->destroy(renderer_);
    renderer_ = nullptr;
  }
  if (sceneColorGrading_ != nullptr) {
    engine_->destroy(sceneColorGrading_);
    sceneColorGrading_ = nullptr;
  }
  if (userInterfaceColorGrading_ != nullptr) {
    engine_->destroy(userInterfaceColorGrading_);
    userInterfaceColorGrading_ = nullptr;
  }
  Engine::destroy(&engine_);
  engine_ = nullptr;
}

std::expected<std::unique_ptr<RenderEngine>, std::string> RenderEngine::create(const RenderEngineOptions& options) {
  auto renderEngine = std::make_unique<RenderEngine>();
  renderEngine->options_ = options;
  renderEngine->nativeWindowHandle_ = options.nativeWindowHandle;
  renderEngine->widthPixels_ = options.widthPixels;
  renderEngine->heightPixels_ = options.heightPixels;
  const auto createdEngine = createFilamentEngine(options);
  if (!createdEngine) {
    return std::unexpected(createdEngine.error());
  }
  Engine* engine = *createdEngine;
  renderEngine->engine_ = engine;
  if (options.featureLevel.has_value()) {
    const auto validation = validateRequestedFeatureLevel(*options.featureLevel, static_cast<int>(engine->getSupportedFeatureLevel()),
                                                          static_cast<int>(engine->getActiveFeatureLevel()));
    if (!validation) {
      return std::unexpected(validation.error());
    }
  }
  auto materials = loadCheckedMaterials(*engine, options.materialsDirectory);
  if (!materials) {
    return std::unexpected(materials.error());
  }
  renderEngine->userInterfaceMaterial_ = materials->uiMaterial;
  renderEngine->litMaterial_ = materials->litMaterial;
  renderEngine->createSwapChain(options);
  renderEngine->createViews(options);
  renderEngine->createCameras();
  renderEngine->createLightingAndSky();
  renderEngine->createUserInterfaceAndBlur(options);
  renderEngine->applyVisualSettings(settings::defaultVisualSettings());
  return renderEngine;
}

void RenderEngine::createSwapChain(const RenderEngineOptions& options) {
  Engine& engine = *engine_;
  renderer_ = engine.createRenderer();
  if (options.nativeWindowHandle != 0) {
    // Filament takes the native window as a void*: on this desktop it is the X11 window number from SDL.
    // PRUMO:ESCAPE_HATCH[filament-window] the native handle crosses the C API boundary as an opaque pointer.
    void* nativeWindow = reinterpret_cast<void*>(options.nativeWindowHandle); // NOLINT(performance-no-int-to-ptr)
    // No CONFIG_READABLE on the windowed swap chain: nothing reads it back, and the readable path
    // costs present bandwidth/latency on every frame. Only the offscreen chain below needs it.
    swapChain_ = engine.createSwapChain(nativeWindow);
  } else {
    // Offscreen: headless captures read this swap chain back, which requires CONFIG_READABLE.
    swapChain_ = engine.createSwapChain(options.widthPixels, options.heightPixels, SwapChain::CONFIG_READABLE);
  }
  // Pace to every display refresh (interval 1): the windowed loop relies on Filament's pacing.
  Renderer::FrameRateOptions frameRateOptions;
  frameRateOptions.interval = 1;
  renderer_->setFrameRateOptions(frameRateOptions);
}

void RenderEngine::createViews(const RenderEngineOptions& options) {
  Engine& engine = *engine_;
  scene_ = engine.createScene();
  userInterfaceScene_ = engine.createScene();
  view_ = engine.createView();
  userInterfaceView_ = engine.createView();
  view_->setScene(scene_);
  view_->setViewport(Viewport{0, 0, options.widthPixels, options.heightPixels});
  // The default color grading is ACES; the UI view uses linear tone mapping to preserve RCSS hex values.
  view_->setAntiAliasing(View::AntiAliasing::FXAA);
  view_->setShadowingEnabled(true);
  userInterfaceView_->setScene(userInterfaceScene_);
  userInterfaceView_->setViewport(Viewport{0, 0, options.widthPixels, options.heightPixels});
  userInterfaceView_->setShadowingEnabled(false);
  userInterfaceView_->setBlendMode(BlendMode::TRANSLUCENT);
  filament::LinearToneMapper linearToneMapper;
  userInterfaceColorGrading_ = ColorGrading::Builder().toneMapper(&linearToneMapper).build(engine);
  userInterfaceView_->setColorGrading(userInterfaceColorGrading_);
  Renderer::ClearOptions clearOptions;
  clearOptions.clearColor = math::double4{0.35, 0.5, 0.7, 1.0};
  clearOptions.clear = true;
  renderer_->setClearOptions(clearOptions);
}

void RenderEngine::createCameras() {
  Engine& engine = *engine_;
  cameraEntity_ = utils::EntityManager::get().create();
  camera_ = engine.createCamera(cameraEntity_);
  view_->setCamera(camera_);
  userInterfaceCameraEntity_ = utils::EntityManager::get().create();
  userInterfaceCamera_ = engine.createCamera(userInterfaceCameraEntity_);
  userInterfaceView_->setCamera(userInterfaceCamera_);
  updateUserInterfaceCameraProjection();
}

void RenderEngine::createLightingAndSky() {
  Engine& engine = *engine_;
  sunEntity_ = utils::EntityManager::get().create();
  LightManager::Builder(LightManager::Type::SUN)
      .color({1.0F, 0.97F, 0.92F})
      .intensity(100000.0F)
      .direction({0.42F, -1.0F, -0.55F})
      .castShadows(true)
      .build(engine, sunEntity_);
  scene_->addEntity(sunEntity_);
  skyCubemapTexture_ = makeGradientSkyCubemap(engine);
  if (skyCubemapTexture_ != nullptr) {
    indirectLight_ =
        IndirectLight::Builder().reflections(skyCubemapTexture_).irradiance(skyCubemapTexture_).intensity(30000.0F).build(engine);
    scene_->setIndirectLight(indirectLight_);
    skybox_ = Skybox::Builder().environment(skyCubemapTexture_).intensity(1.0F).build(engine);
  } else {
    skybox_ = Skybox::Builder().color({0.35F, 0.5F, 0.7F, 1.0F}).build(engine);
  }
  scene_->setSkybox(skybox_);
}

void RenderEngine::createUserInterfaceAndBlur(const RenderEngineOptions& options) {
  userInterfaceRenderer_ = std::make_unique<RmlRenderInterface>(*engine_, *userInterfaceScene_, *userInterfaceMaterial_);
  userInterfaceRenderer_->setViewportSize(static_cast<int>(options.widthPixels), static_cast<int>(options.heightPixels));
  userInterfaceRenderer_->setScissorOriginAtTop(options.backend == GraphicsBackendKind::Vulkan);
  // Motion blur is optional: a missing or unsupported package falls back to the direct render path.
  Material* blurMaterial = loadMaterialPackage(*engine_, options.materialsDirectory / "blur-post.filamat", "BlurPost");
  if (blurMaterial != nullptr && static_cast<int>(blurMaterial->getFeatureLevel()) <= static_cast<int>(engine_->getActiveFeatureLevel())) {
    blurMaterial_ = blurMaterial;
    ensureMotionBlurResources();
  } else if (blurMaterial != nullptr) {
    engine_->destroy(blurMaterial);
  }
}

void RenderEngine::ensureMotionBlurResources() {
  if (engine_ == nullptr || blurMaterial_ == nullptr || widthPixels_ == 0 || heightPixels_ == 0) {
    return;
  }
  if (blurRenderTarget_ != nullptr) {
    engine_->destroy(blurRenderTarget_);
    blurRenderTarget_ = nullptr;
  }
  if (blurTexture_ != nullptr) {
    engine_->destroy(blurTexture_);
    blurTexture_ = nullptr;
  }
  blurTexture_ = Texture::Builder()
                     .width(widthPixels_)
                     .height(heightPixels_)
                     .levels(1)
                     .usage(Texture::Usage::COLOR_ATTACHMENT | Texture::Usage::SAMPLEABLE)
                     .format(Texture::InternalFormat::RGBA8)
                     .build(*engine_);
  if (blurTexture_ == nullptr) {
    return;
  }
  blurRenderTarget_ = RenderTarget::Builder().texture(RenderTarget::AttachmentPoint::COLOR0, blurTexture_).build(*engine_);
  if (blurRenderTarget_ == nullptr) {
    engine_->destroy(blurTexture_);
    blurTexture_ = nullptr;
    return;
  }
  if (blurView_ != nullptr) {
    return;
  }
  blurScene_ = engine_->createScene();
  blurView_ = engine_->createView();
  blurCameraEntity_ = utils::EntityManager::get().create();
  blurCamera_ = engine_->createCamera(blurCameraEntity_);
  blurCamera_->setCustomProjection(math::mat4::ortho(-1.0, 1.0, -1.0, 1.0, -1.0, 1.0), -1.0, 1.0);
  blurView_->setScene(blurScene_);
  blurView_->setCamera(blurCamera_);
  blurView_->setViewport(Viewport{0, 0, widthPixels_, heightPixels_});
  blurView_->setShadowingEnabled(false);
  filament::LinearToneMapper linearToneMapper;
  blurColorGrading_ = filament::ColorGrading::Builder().toneMapper(&linearToneMapper).build(*engine_);
  blurView_->setColorGrading(blurColorGrading_);
  blurMaterialInstance_ = blurMaterial_->createInstance();
  buildFullscreenQuad(*engine_, blurVertexBuffer_, blurIndexBuffer_);
  blurQuadEntity_ = utils::EntityManager::get().create();
  filament::Box boundingBox;
  boundingBox.set(math::float3{-1.0F, -1.0F, -1.0F}, math::float3{1.0F, 1.0F, 1.0F});
  (void)RenderableManager::Builder(1)
      .boundingBox(boundingBox)
      .culling(false)
      .material(0, blurMaterialInstance_)
      .geometry(0, RenderableManager::PrimitiveType::TRIANGLES, blurVertexBuffer_, blurIndexBuffer_, 0, 6)
      .build(*engine_, blurQuadEntity_);
  blurScene_->addEntity(blurQuadEntity_);
}

void RenderEngine::destroyMotionBlurResources() {
  if (engine_ == nullptr) {
    return;
  }
  if (blurScene_ != nullptr && !blurQuadEntity_.isNull()) {
    blurScene_->removeEntities(&blurQuadEntity_, 1);
  }
  if (!blurQuadEntity_.isNull()) {
    engine_->destroy(blurQuadEntity_);
    blurQuadEntity_ = {};
  }
  if (blurVertexBuffer_ != nullptr) {
    engine_->destroy(blurVertexBuffer_);
    blurVertexBuffer_ = nullptr;
  }
  if (blurIndexBuffer_ != nullptr) {
    engine_->destroy(blurIndexBuffer_);
    blurIndexBuffer_ = nullptr;
  }
  if (blurMaterialInstance_ != nullptr) {
    engine_->destroy(blurMaterialInstance_);
    blurMaterialInstance_ = nullptr;
  }
  if (blurMaterial_ != nullptr) {
    engine_->destroy(blurMaterial_);
    blurMaterial_ = nullptr;
  }
  if (blurView_ != nullptr) {
    engine_->destroy(blurView_);
    blurView_ = nullptr;
  }
  if (!blurCameraEntity_.isNull()) {
    engine_->destroyCameraComponent(blurCameraEntity_);
    utils::EntityManager::get().destroy(blurCameraEntity_);
    blurCameraEntity_ = {};
    blurCamera_ = nullptr;
  }
  if (blurScene_ != nullptr) {
    engine_->destroy(blurScene_);
    blurScene_ = nullptr;
  }
  if (blurRenderTarget_ != nullptr) {
    engine_->destroy(blurRenderTarget_);
    blurRenderTarget_ = nullptr;
  }
  if (blurTexture_ != nullptr) {
    engine_->destroy(blurTexture_);
    blurTexture_ = nullptr;
  }
  if (blurColorGrading_ != nullptr) {
    engine_->destroy(blurColorGrading_);
    blurColorGrading_ = nullptr;
  }
}

bool RenderEngine::isMotionBlurActive() const {
  return visualSettings_.isMotionBlurEnabled && isMotionBlurScreenAllowed_ && blurRenderTarget_ != nullptr &&
         blurMaterialInstance_ != nullptr && isSceneRenderingEnabled_;
}

void RenderEngine::setMotionBlurScreenAllowed(const bool isAllowed) {
  if (isMotionBlurScreenAllowed_ != isAllowed) {
    isMotionBlurScreenAllowed_ = isAllowed;
    hasPreviousCameraPose_ = false;
    panBlurU_ = 0.0F;
    panBlurV_ = 0.0F;
  }
}

void RenderEngine::updateMotionBlurVector(const sim::CameraPose& cameraPose) {
  const std::array<double, 3> position = cameraPose.positionMeters;
  std::array<double, 3> forward{};
  for (std::size_t axis = 0; axis < 3; ++axis) {
    forward[axis] = cameraPose.targetMeters[axis] - position[axis];
  }
  if (!normalizeVector3(forward)) {
    panBlurU_ = 0.0F;
    panBlurV_ = 0.0F;
    return;
  }
  // Right = forward x worldUp, matching Filament's lookAt basis.
  std::array<double, 3> right{-forward[2], 0.0, forward[0]};
  if (!normalizeVector3(right)) {
    panBlurU_ = 0.0F;
    panBlurV_ = 0.0F;
    return;
  }
  const std::array<double, 3> up{right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2],
                                 right[0] * forward[1] - right[1] * forward[0]};
  if (!hasPreviousCameraPose_) {
    previousCameraForward_ = forward;
    hasPreviousCameraPose_ = true;
    panBlurU_ = 0.0F;
    panBlurV_ = 0.0F;
    return;
  }
  // Measure only angular camera pan between frames; straight-line speed blur comes from radialStrength
  // in the shader so the car and ground HUD stay sharp inside the focal deadzone.
  const std::array<double, 3> previousForward = previousCameraForward_;
  previousCameraForward_ = forward;
  const double aspect = heightPixels_ > 0 ? static_cast<double>(widthPixels_) / static_cast<double>(heightPixels_) : 1.0;
  const double depth = previousForward[0] * forward[0] + previousForward[1] * forward[1] + previousForward[2] * forward[2];
  const double tanHalfFov = std::tan(cameraPose.fieldOfViewDegrees * std::numbers::pi / 360.0);
  if (!(depth > 0.1) || !(tanHalfFov > 1e-6)) {
    panBlurU_ = 0.0F;
    panBlurV_ = 0.0F;
    return;
  }
  const double relativeRight = previousForward[0] * right[0] + previousForward[1] * right[1] + previousForward[2] * right[2];
  const double relativeUp = previousForward[0] * up[0] + previousForward[1] * up[1] + previousForward[2] * up[2];
  const double ndcX = relativeRight / (depth * tanHalfFov * aspect);
  const double ndcY = relativeUp / (depth * tanHalfFov);
  constexpr double kPanShutterScale = 1.2;
  constexpr double kMaximumPanBlurUv = 0.045;
  panBlurU_ = static_cast<float>(std::clamp(ndcX * 0.5 * kPanShutterScale, -kMaximumPanBlurUv, kMaximumPanBlurUv));
  panBlurV_ = static_cast<float>(std::clamp(-ndcY * 0.5 * kPanShutterScale, -kMaximumPanBlurUv, kMaximumPanBlurUv));
}

void RenderEngine::applyVisualSettings(const settings::VisualSettings& settings) {
  visualSettings_ = settings::sanitizedVisualSettings(settings);
  if (engine_ == nullptr) {
    return;
  }
  const bool supportsMsaa = activeFeatureLevel() >= 1;
  view_->setAntiAliasing(visualSettings_.isFxaaEnabled ? View::AntiAliasing::FXAA : View::AntiAliasing::NONE);
  MultiSampleAntiAliasingOptions sceneMsaa;
  sceneMsaa.enabled = supportsMsaa && visualSettings_.msaaSamplesScene > 0;
  sceneMsaa.sampleCount = static_cast<uint8_t>(sceneMsaa.enabled ? visualSettings_.msaaSamplesScene : 1);
  view_->setMultiSampleAntiAliasingOptions(sceneMsaa);
  MultiSampleAntiAliasingOptions userInterfaceMsaa;
  userInterfaceMsaa.enabled = supportsMsaa && visualSettings_.msaaSamplesUserInterface > 0;
  userInterfaceMsaa.sampleCount = static_cast<uint8_t>(userInterfaceMsaa.enabled ? visualSettings_.msaaSamplesUserInterface : 1);
  userInterfaceView_->setMultiSampleAntiAliasingOptions(userInterfaceMsaa);

  applyScenePostProcessEffects(*view_, supportsMsaa, visualSettings_);
  view_->setShadowType(ShadowType::PCF);
  view_->setDithering(Dithering::TEMPORAL);
  applySunShadowSettings(*engine_, sunEntity_, visualSettings_.isHighQualityShadowsEnabled);

  const float anisotropy = static_cast<float>(visualSettings_.anisotropyLevel);
  userInterfaceRenderer_->setTextureAnisotropy(anisotropy);
  applyTrackTextureAnisotropy(trackResources_, anisotropy);
}

void RenderEngine::updateUserInterfaceCameraProjection() {
  // Pixel space with the origin at the top-left, matching RmlUi coordinates: x right, y down.
  const double width = static_cast<double>(widthPixels_);
  const double height = static_cast<double>(heightPixels_);
  const math::mat4 projection = math::mat4::ortho(0.0, width, height, 0.0, -1.0, 1.0);
  userInterfaceCamera_->setCustomProjection(projection, -1.0, 1.0);
}

void RenderEngine::setCircuitScene(const world::CircuitDefinition& circuit) {
  trackResources_.destroy(*engine_);
  trackResources_ = buildTrackScene(*engine_, *scene_, circuit, *litMaterial_, static_cast<float>(visualSettings_.anisotropyLevel));
}

std::expected<void, std::string> RenderEngine::loadCarFromGlbFile(const std::filesystem::path& glbPath) {
  const std::vector<uint8_t> glbBytes = readAllBytes(glbPath);
  if (glbBytes.empty()) {
    return std::unexpected(std::string("não foi possível ler o GLB '") + glbPath.string() + "'");
  }
  auto carModelResult = CarModel::load(*engine_, glbBytes);
  if (!carModelResult) {
    return std::unexpected(carModelResult.error());
  }
  if (carModel_ != nullptr) {
    carModel_->removeFromScene(*scene_);
    carModel_->destroyAssets();
    carModel_.reset();
  }
  carModel_ = std::move(*carModelResult);
  carModel_->addToScene(*scene_);
  return {};
}

void RenderEngine::applyCarPose(const sim::CarPose& pose, const world::VehicleDefinition& vehicle) {
  carSpeedMetersPerSecond_ = std::isfinite(pose.forwardSpeedMetersPerSecond) ? std::abs(pose.forwardSpeedMetersPerSecond) : 0.0;
  if (carModel_ != nullptr) {
    carModel_->applyPose(*engine_, pose, vehicle);
  }
}

void RenderEngine::setCamera(const sim::CameraPose& cameraPose) {
  updateMotionBlurVector(cameraPose);
  camera_->setProjection(static_cast<float>(cameraPose.fieldOfViewDegrees),
                         static_cast<double>(widthPixels_) / static_cast<double>(heightPixels_), 0.1, 1200.0);
  camera_->lookAt({static_cast<float>(cameraPose.positionMeters[0]), static_cast<float>(cameraPose.positionMeters[1]),
                   static_cast<float>(cameraPose.positionMeters[2])},
                  {static_cast<float>(cameraPose.targetMeters[0]), static_cast<float>(cameraPose.targetMeters[1]),
                   static_cast<float>(cameraPose.targetMeters[2])},
                  {0.0F, 1.0F, 0.0F});
}

bool RenderEngine::beginFrame() {
  userInterfaceRenderer_->uploadPendingTextures();
  const bool shouldDrawFrame = renderer_->beginFrame(swapChain_);
  if (!shouldDrawFrame) {
    frameSkipCount_ += 1;
  }
  return shouldDrawFrame;
}

std::vector<FrameTimingSnapshot> RenderEngine::recentFrameTimings(const size_t historySize) {
  std::vector<FrameTimingSnapshot> timings;
  const auto history = renderer_->getFrameInfoHistory(historySize);
  timings.reserve(history.size());
  std::transform(history.begin(), history.end(), std::back_inserter(timings), [](const Renderer::FrameInfo& frameInfo) {
    return FrameTimingSnapshot{frameInfo.frameId, frameInfo.beginFrame,       frameInfo.endFrame,       frameInfo.gpuFrameDuration,
                               frameInfo.vsync,   frameInfo.gpuFrameComplete, frameInfo.displayPresent, frameInfo.displayPresentInterval};
  });
  return timings;
}

int RenderEngine::activeFeatureLevel() const {
  return engine_ != nullptr ? static_cast<int>(engine_->getActiveFeatureLevel()) : -1;
}

int RenderEngine::supportedFeatureLevel() const {
  return engine_ != nullptr ? static_cast<int>(engine_->getSupportedFeatureLevel()) : -1;
}

int RenderEngine::visibleRenderableCount() const {
  return view_ != nullptr ? view_->getVisibleRenderableCount() : -1;
}

RenderCounters RenderEngine::renderCounters() const {
  RenderSceneStats stats;
  stats.shadowCastingLightCount = 1;
  uint64_t activeCascades = visualSettings_.isHighQualityShadowsEnabled ? 3ULL : 1ULL;
  if (engine_ != nullptr && !sunEntity_.isNull()) {
    const auto& lightManager = engine_->getLightManager();
    const auto sunInstance = lightManager.getInstance(sunEntity_);
    if (sunInstance.isValid()) {
      activeCascades = std::max<uint64_t>(1, lightManager.getShadowOptions(sunInstance).shadowCascades);
    }
  }
  stats.shadowCascadeCount = activeCascades;
  stats.visibleRenderableCount = visibleRenderableCount();
  // Sky cubemap: base level only (mip chain not counted).
  stats.skyTextureBytes = kSkyCubemapFaceCount * kSkyCubemapFaceSizePixels * kSkyCubemapFaceSizePixels * kRgbaBytesPerPixel;
  stats.trackPrimitiveCount = trackResources_.primitiveCount;
  stats.trackTriangleCount = trackResources_.triangleCount;
  stats.trackVertexBufferBytes = trackResources_.vertexBufferBytes;
  stats.trackIndexBufferBytes = trackResources_.indexBufferBytes;
  stats.trackTextureBytes = trackResources_.textureBytes;
  stats.trackMaterialCount = trackResources_.materialCount;
  stats.trackMaterialInstanceCount = trackResources_.materialInstances.size();
  if (carModel_ != nullptr) {
    const GlbRenderStats& carStats = carModel_->renderStats();
    stats.carPrimitiveCount = carStats.primitiveCount;
    stats.carTriangleCount = carStats.triangleCount;
    stats.carVertexBufferBytes = carStats.vertexBufferBytes;
    stats.carIndexBufferBytes = carStats.indexBufferBytes;
    stats.carTextureBytes = carStats.textureBytes;
    stats.carMaterialCount = carStats.materialCount;
    stats.carMaterialInstanceCount = carModel_->materialInstanceCount();
  }
  return deriveRenderCounters(stats);
}

void RenderEngine::setClearColor(const float red, const float green, const float blue, const float alpha) {
  Renderer::ClearOptions clearOptions;
  clearOptions.clearColor = math::double4{red, green, blue, alpha};
  clearOptions.clear = true;
  renderer_->setClearOptions(clearOptions);
}

void RenderEngine::setSceneRenderingEnabled(const bool isEnabled) {
  isSceneRenderingEnabled_ = isEnabled;
  view_->setScene(isEnabled ? scene_ : nullptr);
}

void RenderEngine::renderScene() {
  const float intensity = static_cast<float>(std::clamp(visualSettings_.motionBlurIntensity, 0.0, 1.0));
  const float radialStrength = computeRadialMotionBlurStrength(carSpeedMetersPerSecond_, visualSettings_.motionBlurIntensity);
  const float panU = panBlurU_ * intensity;
  const float panV = panBlurV_ * intensity;
  const bool hasVisibleBlur = radialStrength > 1e-4F || std::hypot(panU, panV) > 1e-4F;
  if (!isMotionBlurActive() || !hasVisibleBlur) {
    view_->setRenderTarget(nullptr);
    renderer_->render(view_);
    return;
  }
  view_->setRenderTarget(blurRenderTarget_);
  renderer_->render(view_);
  view_->setRenderTarget(nullptr);
  const filament::TextureSampler sampler(filament::TextureSampler::MinFilter::LINEAR, filament::TextureSampler::MagFilter::LINEAR,
                                         filament::TextureSampler::WrapMode::CLAMP_TO_EDGE);
  const float aspectRatio = heightPixels_ > 0 ? static_cast<float>(widthPixels_) / static_cast<float>(heightPixels_) : 1.0F;
  const float flipSceneY = options_.backend == GraphicsBackendKind::Vulkan ? 0.0F : 1.0F;
  blurMaterialInstance_->setParameter("sceneMap", blurTexture_, sampler);
  blurMaterialInstance_->setParameter("panBlurVector", math::float2{panU, panV});
  blurMaterialInstance_->setParameter("radialStrength", radialStrength);
  blurMaterialInstance_->setParameter("aspectRatio", aspectRatio);
  blurMaterialInstance_->setParameter("flipSceneY", flipSceneY);
  blurView_->setRenderTarget(nullptr);
  renderer_->render(blurView_);
}

void RenderEngine::renderUserInterface() {
  userInterfaceRenderer_->flush(*engine_);
  renderer_->render(userInterfaceView_);
}

void RenderEngine::endFrame() {
  renderer_->endFrame();
}

std::vector<uint8_t> RenderEngine::endFrameAndReadPixelsRgba() {
  std::vector<uint8_t> pixels(static_cast<std::size_t>(widthPixels_) * heightPixels_ * 4);
  std::binary_semaphore readbackDone{0};
  struct ReadbackState {
    std::binary_semaphore* semaphore;
  } state{&readbackDone};
  renderer_->readPixels(
      0, 0, widthPixels_, heightPixels_,
      backend::PixelBufferDescriptor(
          pixels.data(), pixels.size(), backend::PixelDataFormat::RGBA, backend::PixelDataType::UBYTE,
          [](void* /*bufferData*/, size_t /*size*/, void* userData) { static_cast<ReadbackState*>(userData)->semaphore->release(); },
          &state));
  renderer_->endFrame();
  engine_->flushAndWait();
  readbackDone.acquire();
  return pixels;
}

void RenderEngine::resize(const uint32_t widthPixels, const uint32_t heightPixels) {
  widthPixels_ = widthPixels;
  heightPixels_ = heightPixels;
  view_->setViewport(Viewport{0, 0, widthPixels, heightPixels});
  userInterfaceView_->setViewport(Viewport{0, 0, widthPixels, heightPixels});
  updateUserInterfaceCameraProjection();
  userInterfaceRenderer_->setViewportSize(static_cast<int>(widthPixels), static_cast<int>(heightPixels));
  if (blurView_ != nullptr) {
    blurView_->setViewport(Viewport{0, 0, widthPixels, heightPixels});
  }
  ensureMotionBlurResources();
  if (swapChain_ != nullptr) {
    engine_->destroy(swapChain_);
  }
  if (nativeWindowHandle_ != 0) {
    // PRUMO:ESCAPE_HATCH[filament-window] opaque native handle across the C API boundary (see create()).
    void* nativeWindow = reinterpret_cast<void*>(nativeWindowHandle_); // NOLINT(performance-no-int-to-ptr)
    swapChain_ = engine_->createSwapChain(nativeWindow);
  } else {
    swapChain_ = engine_->createSwapChain(widthPixels, heightPixels, SwapChain::CONFIG_READABLE);
  }
}

} // namespace vehiclecraft::render
