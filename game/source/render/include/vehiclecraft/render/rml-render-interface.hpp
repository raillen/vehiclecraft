#pragma once

#include <cstdint>
#include <optional>
#include <unordered_map>
#include <vector>

#include <RmlUi/Core/RenderInterface.h>
#include <filament/Engine.h>
#include <filament/IndexBuffer.h>
#include <filament/Material.h>
#include <filament/MaterialInstance.h>
#include <filament/Scene.h>
#include <filament/Texture.h>
#include <filament/VertexBuffer.h>
#include <utils/Entity.h>

namespace vehiclecraft::render {

// RmlUi render interface over Filament: a small pool of dynamic draw slots in the UI scene,
// one material instance per slot (texture + scissor per draw), rebuilt GPU buffers per frame.
// Colors arrive premultiplied from RmlUi and go to the unlit material unchanged.
class RmlRenderInterface final : public Rml::RenderInterface {
public:
  RmlRenderInterface(filament::Engine& engine, filament::Scene& uiScene, filament::Material& uiMaterial);
  ~RmlRenderInterface() override;

  void setViewportSize(int widthPixels, int heightPixels) {
    viewportWidthPixels_ = widthPixels;
    viewportHeightPixels_ = heightPixels;
  }
  // gl_FragCoord has a bottom-left origin on OpenGL and a top-left origin on Vulkan; the scissor test flips only for OpenGL.
  void setScissorOriginAtTop(const bool originAtTop) {
    isScissorOriginAtTop_ = originAtTop;
  }
  void setTextureAnisotropy(const float anisotropy) {
    textureAnisotropy_ = anisotropy > 1.0F ? anisotropy : 1.0F;
  }

  // Uploads every geometry recorded since the last flush and draws them in the UI scene.
  // Call after RmlUi renders its documents, before the UI view is rendered.
  void flush(filament::Engine& engine);

  // Creates the GL textures queued by GenerateTexture (which RmlUi calls mid-frame; uploading then loses the data).
  // Call before the frame begins.
  void uploadPendingTextures();

  // Rml::RenderInterface
  Rml::CompiledGeometryHandle CompileGeometry(Rml::Span<const Rml::Vertex> vertices, Rml::Span<const int> indices) override;
  void RenderGeometry(Rml::CompiledGeometryHandle geometry, Rml::Vector2f translation, Rml::TextureHandle texture) override;
  void ReleaseGeometry(Rml::CompiledGeometryHandle geometry) override;
  Rml::TextureHandle LoadTexture(Rml::Vector2i& textureDimensions, const Rml::String& source) override;
  Rml::TextureHandle GenerateTexture(Rml::Span<const Rml::byte> source, Rml::Vector2i sourceDimensions) override;
  void ReleaseTexture(Rml::TextureHandle texture) override;
  void EnableScissorRegion(bool enable) override;
  void SetScissorRegion(Rml::Rectanglei region) override;
  void SetTransform(const Rml::Matrix4f* transform) override;

private:
  struct CompiledGeometry {
    std::vector<Rml::Vertex> vertices;
    std::vector<int> indices;
  };
  struct RecordedDraw {
    std::shared_ptr<const CompiledGeometry> geometry;
    Rml::Vector2f translation;
    Rml::TextureHandle texture = 0;
    bool isScissorEnabled = false;
    Rml::Rectanglei scissorRegion;
    std::optional<Rml::Matrix4f> transform;
  };
  struct DrawSlot {
    utils::Entity entity;
    filament::MaterialInstance* materialInstance = nullptr;
    filament::VertexBuffer* vertexBuffer = nullptr;
    filament::IndexBuffer* indexBuffer = nullptr;
    bool hasRenderable = false;
  };

  filament::Texture* textureFromHandle(Rml::TextureHandle handle);
  DrawSlot& acquireSlot(std::size_t slotIndex);

  filament::Engine& engine_;
  filament::Scene& uiScene_;
  filament::Material& uiMaterial_;
  filament::Texture* fallbackWhiteTexture_ = nullptr;

  std::unordered_map<Rml::CompiledGeometryHandle, std::shared_ptr<const CompiledGeometry>> geometriesByHandle_;
  Rml::CompiledGeometryHandle nextGeometryHandle_ = 1;
  std::unordered_map<Rml::TextureHandle, filament::Texture*> texturesByHandle_;
  struct PendingTexture {
    int widthPixels = 0;
    int heightPixels = 0;
    std::vector<Rml::byte> pixelData;
  };
  std::unordered_map<Rml::TextureHandle, PendingTexture> pendingTexturesByHandle_;
  Rml::TextureHandle nextTextureHandle_ = 1;
  std::vector<RecordedDraw> recordedDraws_;
  std::vector<DrawSlot> slots_;
  std::size_t slotsUsedPreviousFlush_ = 0;

  bool isScissorEnabled_ = false;
  Rml::Rectanglei scissorRegion_{};
  std::optional<Rml::Matrix4f> currentTransform_;

  int viewportWidthPixels_ = 1;
  int viewportHeightPixels_ = 1;
  bool isScissorOriginAtTop_ = true;
  float textureAnisotropy_ = 1.0F;
};

} // namespace vehiclecraft::render
