#include "vehiclecraft/render/rml-render-interface.hpp"

#include <algorithm>
#include <cmath>
#include <cstdlib>

#include <filament/Box.h>
#include <filament/RenderableManager.h>
#include <filament/TextureSampler.h>
#include <math/vec4.h>
#include <utils/EntityManager.h>

namespace vehiclecraft::render {
namespace {

constexpr std::size_t kMaximumDrawSlots = 256;

struct UiVertex {
  float positionX;
  float positionY;
  float positionZ;
  float uvX;
  float uvY;
  float colorRed;
  float colorGreen;
  float colorBlue;
  float colorAlpha;
};

} // namespace

RmlRenderInterface::RmlRenderInterface(filament::Engine& engine, filament::Scene& uiScene, filament::Material& uiMaterial)
    : engine_(engine), uiScene_(uiScene), uiMaterial_(uiMaterial) {
  // Bound on untextured draws so UiUnlit never leaves its sampler slot unbound.
  fallbackWhiteTexture_ = filament::Texture::Builder().width(1).height(1).format(filament::Texture::InternalFormat::RGBA8).build(engine_);
  if (fallbackWhiteTexture_ != nullptr) {
    auto whitePixel = std::make_unique<uint8_t[]>(4);
    std::fill_n(whitePixel.get(), 4, static_cast<uint8_t>(255));
    fallbackWhiteTexture_->setImage(engine_, 0,
                                    filament::Texture::PixelBufferDescriptor(
                                        whitePixel.release(), 4, filament::Texture::Format::RGBA, filament::Texture::Type::UBYTE,
                                        [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                          std::unique_ptr<uint8_t[]>{static_cast<uint8_t*>(bufferData)}.reset();
                                        },
                                        nullptr));
  }
}

RmlRenderInterface::~RmlRenderInterface() {
  if (fallbackWhiteTexture_ != nullptr) {
    engine_.destroy(fallbackWhiteTexture_);
    fallbackWhiteTexture_ = nullptr;
  }
  for (const auto& [handle, texture] : texturesByHandle_) {
    (void)handle;
    engine_.destroy(texture);
  }
  texturesByHandle_.clear();
  for (DrawSlot& slot : slots_) {
    if (slot.hasRenderable) {
      uiScene_.removeEntities(&slot.entity, 1);
      engine_.destroy(slot.entity);
    }
    if (slot.vertexBuffer != nullptr) {
      engine_.destroy(slot.vertexBuffer);
    }
    if (slot.indexBuffer != nullptr) {
      engine_.destroy(slot.indexBuffer);
    }
    if (slot.materialInstance != nullptr) {
      engine_.destroy(slot.materialInstance);
    }
    if (!slot.hasRenderable) {
      engine_.destroy(slot.entity);
    }
  }
  slots_.clear();
}

Rml::CompiledGeometryHandle RmlRenderInterface::CompileGeometry(const Rml::Span<const Rml::Vertex> vertices,
                                                                const Rml::Span<const int> indices) {
  auto geometry = std::make_shared<CompiledGeometry>();
  geometry->vertices.assign(vertices.begin(), vertices.end());
  geometry->indices.assign(indices.begin(), indices.end());
  const Rml::CompiledGeometryHandle handle = nextGeometryHandle_++;
  geometriesByHandle_[handle] = geometry;
  return handle;
}

void RmlRenderInterface::RenderGeometry(const Rml::CompiledGeometryHandle geometry, const Rml::Vector2f translation,
                                        const Rml::TextureHandle texture) {
  const auto geometryIterator = geometriesByHandle_.find(geometry);
  if (geometryIterator == geometriesByHandle_.end() || geometryIterator->second->indices.empty()) {
    return;
  }
  RecordedDraw draw;
  draw.geometry = geometryIterator->second;
  draw.translation = translation;
  draw.texture = texture;
  draw.isScissorEnabled = isScissorEnabled_;
  draw.scissorRegion = scissorRegion_;
  draw.transform = currentTransform_;
  recordedDraws_.push_back(draw);
}

void RmlRenderInterface::ReleaseGeometry(const Rml::CompiledGeometryHandle geometry) {
  geometriesByHandle_.erase(geometry);
}

Rml::TextureHandle RmlRenderInterface::LoadTexture(Rml::Vector2i& textureDimensions, const Rml::String& source) {
  (void)textureDimensions;
  (void)source;
  // The documents use no image files; font atlases arrive through GenerateTexture.
  return 0;
}

Rml::TextureHandle RmlRenderInterface::GenerateTexture(const Rml::Span<const Rml::byte> source, const Rml::Vector2i sourceDimensions) {
  if (sourceDimensions.x <= 0 || sourceDimensions.y <= 0 || source.empty()) {
    return 0;
  }
  // RmlUi calls this mid-frame; creating the GL texture here loses the upload, so queue the pixels and
  // create the texture in uploadPendingTextures() before the next frame begins.
  PendingTexture pending;
  pending.widthPixels = sourceDimensions.x;
  pending.heightPixels = sourceDimensions.y;
  pending.pixelData.assign(source.begin(), source.end());
  const Rml::TextureHandle handle = nextTextureHandle_++;
  pendingTexturesByHandle_[handle] = std::move(pending);
  return handle;
}

void RmlRenderInterface::uploadPendingTextures() {
  for (auto& [handle, pending] : pendingTexturesByHandle_) {
    auto* texture = filament::Texture::Builder()
                        .width(static_cast<uint32_t>(pending.widthPixels))
                        .height(static_cast<uint32_t>(pending.heightPixels))
                        .format(filament::Texture::InternalFormat::RGBA8)
                        .build(engine_);
    if (texture == nullptr) {
      continue;
    }
    auto pixelCopy = std::make_unique<Rml::byte[]>(pending.pixelData.size());
    std::copy_n(pending.pixelData.data(), pending.pixelData.size(), pixelCopy.get());
    texture->setImage(engine_, 0,
                      filament::Texture::PixelBufferDescriptor(
                          pixelCopy.release(), pending.pixelData.size(), filament::Texture::Format::RGBA, filament::Texture::Type::UBYTE,
                          [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                            std::unique_ptr<Rml::byte[]>{static_cast<Rml::byte*>(bufferData)}.reset();
                          },
                          nullptr));
    texturesByHandle_[handle] = texture;
  }
  pendingTexturesByHandle_.clear();
}

void RmlRenderInterface::ReleaseTexture(const Rml::TextureHandle texture) {
  pendingTexturesByHandle_.erase(texture);
  const auto textureIterator = texturesByHandle_.find(texture);
  if (textureIterator != texturesByHandle_.end()) {
    engine_.destroy(textureIterator->second);
    texturesByHandle_.erase(textureIterator);
  }
}

void RmlRenderInterface::EnableScissorRegion(const bool enable) {
  isScissorEnabled_ = enable;
}

void RmlRenderInterface::SetScissorRegion(const Rml::Rectanglei region) {
  scissorRegion_ = region;
}

void RmlRenderInterface::SetTransform(const Rml::Matrix4f* transform) {
  if (transform != nullptr) {
    currentTransform_ = *transform;
  } else {
    currentTransform_.reset();
  }
}

filament::Texture* RmlRenderInterface::textureFromHandle(const Rml::TextureHandle handle) {
  const auto textureIterator = texturesByHandle_.find(handle);
  return textureIterator == texturesByHandle_.end() ? nullptr : textureIterator->second;
}

RmlRenderInterface::DrawSlot& RmlRenderInterface::acquireSlot(const std::size_t slotIndex) {
  while (slots_.size() <= slotIndex) {
    DrawSlot slot;
    slot.entity = utils::EntityManager::get().create();
    slot.materialInstance = uiMaterial_.createInstance();
    uiScene_.addEntity(slot.entity);
    slots_.push_back(slot);
  }
  return slots_[slotIndex];
}

void RmlRenderInterface::flush(filament::Engine& engine) {
  filament::RenderableManager& renderableManager = engine.getRenderableManager();
  const std::size_t drawCount = std::min(recordedDraws_.size(), kMaximumDrawSlots);
  for (std::size_t drawIndex = 0; drawIndex < drawCount; ++drawIndex) {
    const RecordedDraw& draw = recordedDraws_[drawIndex];
    const CompiledGeometry& geometry = *draw.geometry;
    DrawSlot& slot = acquireSlot(drawIndex);

    // Bake/bake-transform the vertices on the CPU: positions stay in RmlUi pixels, the UI camera projection maps them to NDC.
    auto vertexData = std::make_unique<UiVertex[]>(geometry.vertices.size());
    for (std::size_t vertexIndex = 0; vertexIndex < geometry.vertices.size(); ++vertexIndex) {
      const Rml::Vertex& sourceVertex = geometry.vertices[vertexIndex];
      float positionX = sourceVertex.position.x + draw.translation.x;
      float positionY = sourceVertex.position.y + draw.translation.y;
      if (draw.transform.has_value()) {
        // RmlUi 3D transforms (matrix3d) require the perspective divide; flat transforms keep w = 1.
        const Rml::Vector4f transformed = (*draw.transform) * Rml::Vector4f{positionX, positionY, 0.0F, 1.0F};
        const float homogenousW = std::abs(transformed.w) > 1e-6F ? transformed.w : 1.0F;
        positionX = transformed.x / homogenousW;
        positionY = transformed.y / homogenousW;
      }
      vertexData[vertexIndex] = UiVertex{positionX,
                                         positionY,
                                         0.0F,
                                         sourceVertex.tex_coord.x,
                                         sourceVertex.tex_coord.y,
                                         static_cast<float>(sourceVertex.colour.red) / 255.0F,
                                         static_cast<float>(sourceVertex.colour.green) / 255.0F,
                                         static_cast<float>(sourceVertex.colour.blue) / 255.0F,
                                         static_cast<float>(sourceVertex.colour.alpha) / 255.0F};
    }
    // shortcut: buffers are rebuilt per frame from the pool slots; switch to BufferObject uploads if profiling flags it.
    if (slot.vertexBuffer != nullptr) {
      engine.destroy(slot.vertexBuffer);
    }
    if (slot.indexBuffer != nullptr) {
      engine.destroy(slot.indexBuffer);
    }
    slot.vertexBuffer = filament::VertexBuffer::Builder()
                            .bufferCount(1)
                            .vertexCount(static_cast<uint32_t>(geometry.vertices.size()))
                            .attribute(filament::VertexAttribute::POSITION, 0, filament::VertexBuffer::AttributeType::FLOAT3, 0,
                                       static_cast<uint8_t>(sizeof(UiVertex)))
                            .attribute(filament::VertexAttribute::UV0, 0, filament::VertexBuffer::AttributeType::FLOAT2,
                                       static_cast<uint32_t>(offsetof(UiVertex, uvX)), static_cast<uint8_t>(sizeof(UiVertex)))
                            .attribute(filament::VertexAttribute::CUSTOM0, 0, filament::VertexBuffer::AttributeType::FLOAT4,
                                       static_cast<uint32_t>(offsetof(UiVertex, colorRed)), static_cast<uint8_t>(sizeof(UiVertex)))
                            .build(engine);
    slot.vertexBuffer->setBufferAt(engine, 0,
                                   filament::VertexBuffer::BufferDescriptor(
                                       vertexData.release(), geometry.vertices.size() * sizeof(UiVertex),
                                       [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                         std::unique_ptr<UiVertex[]>{static_cast<UiVertex*>(bufferData)}.reset();
                                       },
                                       nullptr));
    auto indexData = std::make_unique<uint32_t[]>(geometry.indices.size());
    for (std::size_t indexIndex = 0; indexIndex < geometry.indices.size(); ++indexIndex) {
      indexData[indexIndex] = static_cast<uint32_t>(geometry.indices[indexIndex]);
    }
    slot.indexBuffer = filament::IndexBuffer::Builder()
                           .indexCount(static_cast<uint32_t>(geometry.indices.size()))
                           .bufferType(filament::IndexBuffer::IndexType::UINT)
                           .build(engine);
    slot.indexBuffer->setBuffer(engine, filament::IndexBuffer::BufferDescriptor(
                                            indexData.release(), geometry.indices.size() * sizeof(uint32_t),
                                            [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                                              std::unique_ptr<uint32_t[]>{static_cast<uint32_t*>(bufferData)}.reset();
                                            },
                                            nullptr));

    filament::Texture* drawTexture = draw.texture != 0 ? textureFromHandle(draw.texture) : nullptr;
    slot.materialInstance->setParameter("useTexture", drawTexture != nullptr ? 1.0F : 0.0F);
    filament::Texture* boundTexture = drawTexture != nullptr ? drawTexture : fallbackWhiteTexture_;
    if (boundTexture != nullptr) {
      filament::TextureSampler sampler(filament::TextureSampler::MinFilter::LINEAR, filament::TextureSampler::MagFilter::LINEAR,
                                       filament::TextureSampler::WrapMode::CLAMP_TO_EDGE);
      sampler.setAnisotropy(textureAnisotropy_);
      slot.materialInstance->setParameter("map", boundTexture, sampler);
    }
    slot.materialInstance->setParameter("useScissor", draw.isScissorEnabled ? 1.0F : 0.0F);
    if (draw.isScissorEnabled) {
      // RmlUi regions are top-left origin. gl_FragCoord shares that origin on Vulkan, but is bottom-left on OpenGL.
      const float scissorBottom =
          isScissorOriginAtTop_ ? static_cast<float>(draw.scissorRegion.Top())
                                : static_cast<float>(viewportHeightPixels_ - (draw.scissorRegion.Top() + draw.scissorRegion.Height()));
      slot.materialInstance->setParameter("scissorRect",
                                          filament::math::float4{static_cast<float>(draw.scissorRegion.Left()), scissorBottom,
                                                                 static_cast<float>(draw.scissorRegion.Width()),
                                                                 static_cast<float>(draw.scissorRegion.Height())});
    }

    // Both Builder::geometry() and setGeometryAt() take a count of indices, not primitives.
    const uint32_t indexCount = static_cast<uint32_t>(geometry.indices.size());
    if (!slot.hasRenderable) {
      filament::Box boundingBox;
      boundingBox.set(filament::math::float3{0.0F, 0.0F, -1.0F},
                      filament::math::float3{static_cast<float>(viewportWidthPixels_), static_cast<float>(viewportHeightPixels_), 1.0F});
      const filament::RenderableManager::Builder::Result buildResult =
          filament::RenderableManager::Builder(1)
              .boundingBox(boundingBox)
              .material(0, slot.materialInstance)
              .geometry(0, filament::RenderableManager::PrimitiveType::TRIANGLES, slot.vertexBuffer, slot.indexBuffer, 0, indexCount)
              .build(engine, slot.entity);
      slot.hasRenderable = buildResult == filament::RenderableManager::Builder::Result::Success;
    } else {
      const filament::RenderableManager::Instance slotInstance = renderableManager.getInstance(slot.entity);
      // Why: setGeometryAt's count is a number of indices (the Builder's geometry() takes primitives) — passing primitives truncated every
      // text draw.
      renderableManager.setGeometryAt(slotInstance, 0, filament::RenderableManager::PrimitiveType::TRIANGLES, slot.vertexBuffer,
                                      slot.indexBuffer, 0, geometry.indices.size());
      renderableManager.setMaterialInstanceAt(slotInstance, 0, slot.materialInstance);
    }
    // Why: Filament sorts transparent renderables by blend order, then depth. All UI draws share
    // depth (z=0), so without an explicit order a later background can paint over earlier text.
    // Recorded draws arrive in RmlUi painter's order; keep it as the blend order.
    if (slot.hasRenderable) {
      const filament::RenderableManager::Instance slotInstance = renderableManager.getInstance(slot.entity);
      renderableManager.setBlendOrderAt(slotInstance, 0, static_cast<uint16_t>(drawIndex));
    }
  }
  for (std::size_t slotIndex = drawCount; slotIndex < slotsUsedPreviousFlush_; ++slotIndex) {
    DrawSlot& slot = slots_[slotIndex];
    if (slot.hasRenderable) {
      const filament::RenderableManager::Instance slotInstance = renderableManager.getInstance(slot.entity);
      renderableManager.setGeometryAt(slotInstance, 0, filament::RenderableManager::PrimitiveType::TRIANGLES, slot.vertexBuffer,
                                      slot.indexBuffer, 0, 0);
    }
  }
  slotsUsedPreviousFlush_ = drawCount;
  recordedDraws_.clear();
}

} // namespace vehiclecraft::render
