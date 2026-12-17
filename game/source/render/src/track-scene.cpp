#include "vehiclecraft/render/track-scene.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <numeric>

#include <backend/PixelBufferDescriptor.h>
#include <filament/TextureSampler.h>
#include <math/vec4.h>
#include <utils/EntityManager.h>

#include "mesh-builder.hpp"
#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::render {
namespace {

using namespace filament;

// Deterministic pseudo-random stream for scenery placement (render only, never the simulation).
struct SeededScatter {
  uint32_t state = 22222U;
  float nextUnit() {
    state = state * 1664525U + 1013904223U;
    return static_cast<float>((state >> 8U) & 0xFFFFFFU) / 16777216.0F;
  }
  float range(const float minimum, const float maximum) {
    return minimum + nextUnit() * (maximum - minimum);
  }
};

math::float4 linearColorFromHex(const uint32_t packedRgb) {
  const auto convertChannel = [](const float channelSrgb) {
    return channelSrgb <= 0.04045F ? channelSrgb / 12.92F : std::pow((channelSrgb + 0.055F) / 1.055F, 2.4F);
  };
  const float red = convertChannel(static_cast<float>((packedRgb >> 16U) & 0xFFU) / 255.0F);
  const float green = convertChannel(static_cast<float>((packedRgb >> 8U) & 0xFFU) / 255.0F);
  const float blue = convertChannel(static_cast<float>(packedRgb & 0xFFU) / 255.0F);
  return math::float4{red, green, blue, 1.0F};
}

MaterialInstance*
makeLitInstance(Engine& /*engine*/, TrackSceneResources& resources, Material& material, const char* instanceName, const uint32_t packedRgb,
                const float roughness, const float metallic,
                Texture* texture = nullptr, // NOLINT(readability-non-const-parameter) Filament's setParameter binds Texture* handles
                const float textureStrength = 0.0F) {
  auto* materialInstance = material.createInstance(instanceName);
  materialInstance->setParameter("baseColor", linearColorFromHex(packedRgb));
  materialInstance->setParameter("roughness", roughness);
  materialInstance->setParameter("metallic", metallic);
  materialInstance->setParameter("textureStrength", textureStrength);
  if (texture != nullptr) {
    TextureSampler sampler(TextureSampler::MinFilter::LINEAR_MIPMAP_LINEAR, TextureSampler::MagFilter::LINEAR,
                           TextureSampler::WrapMode::REPEAT);
    sampler.setAnisotropy(resources.textureAnisotropy);
    materialInstance->setParameter("albedoMap", texture, sampler);
  }
  resources.materialInstances.push_back(materialInstance);
  return materialInstance;
}

float groundHeightOf(const world::CircuitDefinition& circuit, const double xMeters, const double zMeters) {
  return static_cast<float>(sim::groundHeightAt(xMeters, zMeters, circuit.bumps, circuit.terrain)) + 0.05F;
}

using Point3 = std::array<float, 3>;

Point3 trackPointAt(const world::CircuitDefinition& circuit, const sim::TrackPoint& point, const float heightOffset) {
  return Point3{static_cast<float>(point.xMeters), groundHeightOf(circuit, point.xMeters, point.zMeters) + heightOffset,
                static_cast<float>(point.zMeters)};
}

// Adds a flat quad, reversing the winding when the computed normal would point down.
void addUpwardQuad(MeshBuilder& builder, const MeshBuilder::Vertex& first, const MeshBuilder::Vertex& second,
                   const MeshBuilder::Vertex& third, const MeshBuilder::Vertex& fourth) {
  const float edgeOneX = second.x - first.x;
  const float edgeOneZ = second.z - first.z;
  const float edgeTwoX = third.x - first.x;
  const float edgeTwoZ = third.z - first.z;
  const float normalY = edgeOneZ * edgeTwoX - edgeOneX * edgeTwoZ;
  if (normalY >= 0.0F) {
    builder.addQuad(first, second, third, fourth);
  } else {
    builder.addQuad(first, fourth, third, second); // NOLINT(readability-suspicious-call-argument) winding flip is intentional
  }
}

// Flat ribbon between two point rows, with U following the accumulated length and V across.
void addFlatRibbon(MeshBuilder& builder, const std::vector<Point3>& firstRow, const std::vector<Point3>& secondRow,
                   const float textureRepeatMeters) {
  const int pointCount = static_cast<int>(std::min(firstRow.size(), secondRow.size()));
  float accumulatedMeters = 0.0F;
  for (int index = 0; index < pointCount; ++index) {
    const int nextIndex = (index + 1) % pointCount;
    const float uFirst = accumulatedMeters / textureRepeatMeters;
    const float segmentLength =
        std::hypot(secondRow[static_cast<std::size_t>(nextIndex)][0] - secondRow[static_cast<std::size_t>(index)][0],
                   secondRow[static_cast<std::size_t>(nextIndex)][2] - secondRow[static_cast<std::size_t>(index)][2]);
    const float uSecond = (accumulatedMeters + segmentLength) / textureRepeatMeters;
    const auto makeVertex = [](const Point3& point, const float uValue, const float vValue) {
      return MeshBuilder::Vertex{point[0], point[1], point[2], 0.0F, 1.0F, 0.0F, uValue, vValue};
    };
    addUpwardQuad(builder, makeVertex(firstRow[static_cast<std::size_t>(index)], uFirst, 0.0F),
                  makeVertex(firstRow[static_cast<std::size_t>(nextIndex)], uSecond, 0.0F),
                  makeVertex(secondRow[static_cast<std::size_t>(nextIndex)], uSecond, 1.0F),
                  makeVertex(secondRow[static_cast<std::size_t>(index)], uFirst, 1.0F));
    accumulatedMeters += segmentLength;
  }
}

// Vertical ribbon along a line (walls and guardrail), from the ground up to a fixed height.
void addVerticalRibbon(MeshBuilder& builder, const world::CircuitDefinition& circuit, const std::vector<sim::TrackPoint>& linePoints,
                       const float heightMeters) {
  const int pointCount = static_cast<int>(linePoints.size());
  for (int index = 0; index < pointCount; ++index) {
    const int nextIndex = (index + 1) % pointCount;
    const sim::TrackPoint& currentPoint = linePoints[static_cast<std::size_t>(index)];
    const sim::TrackPoint& nextPoint = linePoints[static_cast<std::size_t>(nextIndex)];
    const float currentGroundY = groundHeightOf(circuit, currentPoint.xMeters, currentPoint.zMeters);
    const float nextGroundY = groundHeightOf(circuit, nextPoint.xMeters, nextPoint.zMeters);
    const auto bottomCurrent = MeshBuilder::Vertex{
        static_cast<float>(currentPoint.xMeters), currentGroundY, static_cast<float>(currentPoint.zMeters), 0, 1, 0, 0, 0};
    const auto bottomNext =
        MeshBuilder::Vertex{static_cast<float>(nextPoint.xMeters), nextGroundY, static_cast<float>(nextPoint.zMeters), 0, 1, 0, 0, 0};
    const auto topCurrent = MeshBuilder::Vertex{bottomCurrent.x, currentGroundY + heightMeters, bottomCurrent.z, 0, 1, 0, 0, 1};
    const auto topNext = MeshBuilder::Vertex{bottomNext.x, nextGroundY + heightMeters, bottomNext.z, 0, 1, 0, 0, 1};
    builder.addQuad(bottomCurrent, bottomNext, topNext, topCurrent);
    builder.addQuad(bottomNext, bottomCurrent, topCurrent, topNext);
  }
}

std::vector<Point3> pointRowOf(const world::CircuitDefinition& circuit, const std::vector<sim::TrackPoint>& points,
                               const float heightOffset) {
  std::vector<Point3> row;
  row.reserve(points.size());
  for (const sim::TrackPoint& point : points) {
    row.push_back(trackPointAt(circuit, point, heightOffset));
  }
  return row;
}

// Small nudge of a track point along its outward normal (positive outward).
sim::TrackPoint offsetPoint(const sim::TrackPoint& point, const sim::TrackPoint& outwardNormal, const double offsetMeters) {
  return sim::TrackPoint{point.xMeters + outwardNormal.xMeters * offsetMeters, point.zMeters + outwardNormal.zMeters * offsetMeters};
}

Texture* makeAsphaltTexture(Engine& engine) {
  constexpr int textureSize = 256;
  std::vector<uint8_t> pixels(static_cast<std::size_t>(textureSize * textureSize * 4));
  uint32_t scatterState = 987654321U;
  const auto nextByte = [&scatterState]() {
    scatterState = scatterState * 1664525U + 1013904223U;
    return static_cast<uint8_t>((scatterState >> 24U) & 0xFFU);
  };
  for (int y = 0; y < textureSize; ++y) {
    for (int x = 0; x < textureSize; ++x) {
      const std::size_t pixelIndex = static_cast<std::size_t>((y * textureSize + x) * 4);
      const uint8_t noise = nextByte();
      pixels[pixelIndex] = static_cast<uint8_t>(74 + noise / 3);
      pixels[pixelIndex + 1] = static_cast<uint8_t>(78 + noise / 3);
      pixels[pixelIndex + 2] = static_cast<uint8_t>(82 + noise / 3);
      pixels[pixelIndex + 3] = 255;
    }
  }
  auto* texture = Texture::Builder()
                      .width(textureSize)
                      .height(textureSize)
                      .levels(8)
                      .usage(Texture::Usage::SAMPLEABLE | Texture::Usage::UPLOADABLE | Texture::Usage::GEN_MIPMAPPABLE)
                      .format(Texture::InternalFormat::RGBA8)
                      .build(engine);
  // Filament takes ownership of the pixel copy through the callback (same shortcut as the mesh builder).
  auto pixelCopy = std::make_unique<uint8_t[]>(pixels.size());
  std::copy(pixels.begin(), pixels.end(), pixelCopy.get());
  texture->setImage(engine, 0,
                    backend::PixelBufferDescriptor(
                        pixelCopy.release(), pixels.size(), backend::PixelDataFormat::RGBA, backend::PixelDataType::UBYTE,
                        [](void* bufferData, size_t /*size*/, void* /*userData*/) {
                          std::unique_ptr<uint8_t[]>{static_cast<uint8_t*>(bufferData)}.reset();
                        },
                        nullptr));
  texture->generateMipmaps(engine);
  return texture;
}

Material* loadLitMaterial(Engine& engine, const std::filesystem::path& materialsDirectory) {
  const std::filesystem::path materialPath = materialsDirectory / "lit-textured.filamat";
  std::ifstream materialStream(materialPath, std::ios::binary);
  std::vector<char> materialBytes((std::istreambuf_iterator<char>(materialStream)), std::istreambuf_iterator<char>());
  if (materialBytes.empty()) {
    std::fprintf(stderr, "material lit-textured.filamat vazio ou ausente em %s\n", materialPath.string().c_str());
    return nullptr;
  }
  Material* material = Material::Builder().package(materialBytes.data(), materialBytes.size()).build(engine);
  if (material == nullptr) {
    std::fprintf(stderr, "falha ao construir o material lit-textured de %s (%zu bytes)\n", materialPath.string().c_str(),
                 materialBytes.size());
  }
  return material;
}

} // namespace

void TrackSceneResources::destroy(Engine& engine) {
  for (utils::Entity entity : entities) {
    engine.destroy(entity);
  }
  entities.clear();
  for (VertexBuffer* vertexBuffer : vertexBuffers) {
    engine.destroy(vertexBuffer);
  }
  vertexBuffers.clear();
  for (IndexBuffer* indexBuffer : indexBuffers) {
    engine.destroy(indexBuffer);
  }
  indexBuffers.clear();
  for (MaterialInstance* materialInstance : materialInstances) {
    engine.destroy(materialInstance);
  }
  materialInstances.clear();
  if (asphaltTexture != nullptr) {
    engine.destroy(asphaltTexture);
    asphaltTexture = nullptr;
  }
  if (litMaterial != nullptr) {
    engine.destroy(litMaterial);
    litMaterial = nullptr;
  }
}

void applyTrackTextureAnisotropy(TrackSceneResources& resources, const float anisotropy) {
  const float clampedAnisotropy = anisotropy > 1.0F ? anisotropy : 1.0F;
  resources.textureAnisotropy = clampedAnisotropy;
  if (resources.asphaltTexture == nullptr) {
    return;
  }
  TextureSampler sampler(TextureSampler::MinFilter::LINEAR_MIPMAP_LINEAR, TextureSampler::MagFilter::LINEAR,
                         TextureSampler::WrapMode::REPEAT);
  sampler.setAnisotropy(clampedAnisotropy);
  for (MaterialInstance* materialInstance : resources.materialInstances) {
    materialInstance->setParameter("albedoMap", resources.asphaltTexture, sampler);
  }
}

TrackSceneResources buildTrackScene(Engine& engine, Scene& scene, const world::CircuitDefinition& circuit,
                                    const std::filesystem::path& materialsDirectory, const float textureAnisotropy) {
  TrackSceneResources resources;
  resources.textureAnisotropy = textureAnisotropy > 1.0F ? textureAnisotropy : 1.0F;
  resources.litMaterial = loadLitMaterial(engine, materialsDirectory);
  if (resources.litMaterial == nullptr) {
    return resources;
  }
  Material& litMaterial = *resources.litMaterial;
  resources.asphaltTexture = makeAsphaltTexture(engine);
  resources.textureBytes = 256ULL * 256ULL * 4ULL;
  resources.materialCount = 1;

  auto* asphaltInstance = makeLitInstance(engine, resources, litMaterial, "asphalt", 0x70767C, 0.95F, 0.0F, resources.asphaltTexture, 1.0F);
  auto* grassInstance = makeLitInstance(engine, resources, litMaterial, "grass", 0x5C7A3A, 1.0F, 0.0F);
  auto* concreteInstance = makeLitInstance(engine, resources, litMaterial, "concrete", 0xB9B6AF, 0.9F, 0.0F);
  auto* curbRedInstance = makeLitInstance(engine, resources, litMaterial, "curbRed", 0xB03030, 0.85F, 0.0F);
  auto* curbWhiteInstance = makeLitInstance(engine, resources, litMaterial, "curbWhite", 0xE8E6DF, 0.85F, 0.0F);
  auto* lineWhiteInstance = makeLitInstance(engine, resources, litMaterial, "lineWhite", 0xE3DFD2, 0.8F, 0.0F);
  auto* guardrailInstance = makeLitInstance(engine, resources, litMaterial, "guardrail", 0x9AA1A6, 0.42F, 0.85F);
  auto* stoneInstance = makeLitInstance(engine, resources, litMaterial, "stone", 0xCFC8B8, 0.85F, 0.0F);
  auto* bronzeInstance = makeLitInstance(engine, resources, litMaterial, "bronze", 0x8A6B3F, 0.35F, 0.9F);
  auto* trunkInstance = makeLitInstance(engine, resources, litMaterial, "trunk", 0x6B5138, 1.0F, 0.0F);
  auto* foliageInstance = makeLitInstance(engine, resources, litMaterial, "foliage", 0x4E7A34, 1.0F, 0.0F);
  auto* foliageLightInstance = makeLitInstance(engine, resources, litMaterial, "foliageLight", 0x6E9A44, 1.0F, 0.0F);
  auto* buildingInstanceA = makeLitInstance(engine, resources, litMaterial, "buildingsA", 0x8B8FA3, 0.9F, 0.0F);
  auto* buildingInstanceB = makeLitInstance(engine, resources, litMaterial, "buildingsB", 0xA39B8B, 0.9F, 0.0F);
  auto* seatsInstance = makeLitInstance(engine, resources, litMaterial, "seats", 0x3F5F8A, 0.9F, 0.0F);
  auto* tireBlackInstance = makeLitInstance(engine, resources, litMaterial, "tireBlack", 0x222224, 0.95F, 0.0F);
  auto* tirePaintedInstance = makeLitInstance(engine, resources, litMaterial, "tirePainted", 0xC8C4BC, 0.9F, 0.0F);
  auto* poleInstance = makeLitInstance(engine, resources, litMaterial, "pole", 0x4A4D4F, 0.6F, 0.6F);
  auto* lampHeadInstance = makeLitInstance(engine, resources, litMaterial, "lampHead", 0xD8D5C8, 0.5F, 0.2F);

  const auto finishMesh = [&engine, &scene, &resources](MeshBuilder& builder, MaterialInstance* materialInstance) {
    if (builder.isEmpty()) {
      return;
    }
    const utils::Entity entity = builder.buildRenderable(engine, *materialInstance, resources.vertexBuffers, resources.indexBuffers);
    scene.addEntity(entity);
    resources.entities.push_back(entity);
    resources.primitiveCount += 1;
    resources.triangleCount += builder.indices().size() / 3;
    resources.vertexBufferBytes += builder.vertexBufferBytes();
    resources.indexBufferBytes += builder.indexBufferBytes();
  };

  // Road ribbon.
  {
    MeshBuilder roadBuilder;
    addFlatRibbon(roadBuilder, pointRowOf(circuit, circuit.innerEdge, 0.015F), pointRowOf(circuit, circuit.outerEdge, 0.015F), 6.0F);
    finishMesh(roadBuilder, asphaltInstance);
  }
  // Kerbs alternating red and white every two samples.
  {
    MeshBuilder kerbRedBuilder;
    MeshBuilder kerbWhiteBuilder;
    const int sampleCount = circuit.sampleCount;
    const auto addKerbsForRow = [&](const std::vector<sim::TrackPoint>& edgeRow, const std::vector<sim::TrackPoint>& kerbRow) {
      for (int index = 0; index < sampleCount; index += 2) {
        const int nextIndex = (index + 1) % sampleCount;
        const int afterNextIndex = (index + 2) % sampleCount;
        MeshBuilder& targetBuilder = (index / 2) % 2 == 0 ? kerbRedBuilder : kerbWhiteBuilder;
        const auto vertexOf = [&circuit](const sim::TrackPoint& point, const float heightOffset) {
          return trackPointAt(circuit, point, heightOffset);
        };
        const Point3 firstEdge = vertexOf(edgeRow[static_cast<std::size_t>(index)], 0.03F);
        const Point3 secondEdge = vertexOf(edgeRow[static_cast<std::size_t>(nextIndex)], 0.03F);
        const Point3 thirdEdge = vertexOf(edgeRow[static_cast<std::size_t>(afterNextIndex)], 0.03F);
        const Point3 firstKerb = vertexOf(kerbRow[static_cast<std::size_t>(index)], 0.03F);
        const Point3 secondKerb = vertexOf(kerbRow[static_cast<std::size_t>(nextIndex)], 0.03F);
        const Point3 thirdKerb = vertexOf(kerbRow[static_cast<std::size_t>(afterNextIndex)], 0.03F);
        const auto toVertex = [](const Point3& point) { return MeshBuilder::Vertex{point[0], point[1], point[2], 0, 1, 0, 0, 0}; };
        addUpwardQuad(targetBuilder, toVertex(firstEdge), toVertex(secondEdge), toVertex(secondKerb), toVertex(firstKerb));
        addUpwardQuad(targetBuilder, toVertex(secondEdge), toVertex(thirdEdge), toVertex(thirdKerb), toVertex(secondKerb));
      }
    };
    addKerbsForRow(circuit.outerEdge, circuit.outerKerbEdge);
    addKerbsForRow(circuit.innerEdge, circuit.innerKerbEdge);
    finishMesh(kerbRedBuilder, curbRedInstance);
    finishMesh(kerbWhiteBuilder, curbWhiteInstance);
  }
  // Edge lines and dashed center line.
  {
    MeshBuilder linesBuilder;
    const float halfWidth = static_cast<float>(circuit.halfWidthMeters);
    const float lineHalfWidth = 0.09F;
    std::vector<Point3> leftLineInner;
    std::vector<Point3> leftLineOuter;
    std::vector<Point3> rightLineInner;
    std::vector<Point3> rightLineOuter;
    for (int index = 0; index < circuit.sampleCount; ++index) {
      const sim::TrackPoint& centerPoint = circuit.centerline[static_cast<std::size_t>(index)];
      const sim::TrackPoint& normal = circuit.outwardNormals[static_cast<std::size_t>(index)];
      leftLineInner.push_back(trackPointAt(circuit, offsetPoint(centerPoint, normal, -halfWidth + lineHalfWidth), 0.045F));
      leftLineOuter.push_back(trackPointAt(circuit, offsetPoint(centerPoint, normal, -halfWidth + 3.0F * lineHalfWidth), 0.045F));
      rightLineInner.push_back(trackPointAt(circuit, offsetPoint(centerPoint, normal, halfWidth - 3.0F * lineHalfWidth), 0.045F));
      rightLineOuter.push_back(trackPointAt(circuit, offsetPoint(centerPoint, normal, halfWidth - lineHalfWidth), 0.045F));
    }
    addFlatRibbon(linesBuilder, leftLineInner, leftLineOuter, 50.0F);
    addFlatRibbon(linesBuilder, rightLineInner, rightLineOuter, 50.0F);
    // Dashes: 3 m painted, 6 m gap, sampled along the centerline every sample.
    float accumulatedMeters = 0.0F;
    for (int index = 0; index < circuit.sampleCount; ++index) {
      const int nextIndex = (index + 1) % circuit.sampleCount;
      const sim::TrackPoint& currentPoint = circuit.centerline[static_cast<std::size_t>(index)];
      const sim::TrackPoint& nextPoint = circuit.centerline[static_cast<std::size_t>(nextIndex)];
      const sim::TrackPoint& currentNormal = circuit.outwardNormals[static_cast<std::size_t>(index)];
      const sim::TrackPoint& nextNormal = circuit.outwardNormals[static_cast<std::size_t>(nextIndex)];
      const float segmentLength =
          static_cast<float>(std::hypot(nextPoint.xMeters - currentPoint.xMeters, nextPoint.zMeters - currentPoint.zMeters));
      const float phase = std::fmod(accumulatedMeters, 9.0F);
      if (phase < 3.0F) {
        const auto vertexOf = [&circuit](const sim::TrackPoint& point, const float heightOffset) {
          return trackPointAt(circuit, point, heightOffset);
        };
        const Point3 firstLeft = vertexOf(offsetPoint(currentPoint, currentNormal, -0.12), 0.045F);
        const Point3 firstRight = vertexOf(offsetPoint(currentPoint, currentNormal, 0.12), 0.045F);
        const Point3 secondLeft = vertexOf(offsetPoint(nextPoint, nextNormal, -0.12), 0.045F);
        const Point3 secondRight = vertexOf(offsetPoint(nextPoint, nextNormal, 0.12), 0.045F);
        const auto toVertex = [](const Point3& point) { return MeshBuilder::Vertex{point[0], point[1], point[2], 0, 1, 0, 0, 0}; };
        addUpwardQuad(linesBuilder, toVertex(firstLeft), toVertex(secondLeft), toVertex(secondRight), toVertex(firstRight));
      }
      accumulatedMeters += segmentLength;
    }
    finishMesh(linesBuilder, lineWhiteInstance);
  }
  // Start line (checker) at sample 0.
  {
    MeshBuilder blackBuilder;
    MeshBuilder whiteBuilder;
    const sim::TrackPoint& startCenter = circuit.centerline.front();
    const sim::TrackPoint& startNormal = circuit.outwardNormals.front();
    const sim::TrackPoint& startTangent = circuit.tangents.front();
    const float halfWidth = static_cast<float>(circuit.halfWidthMeters);
    constexpr int columns = 8;
    constexpr int rows = 2;
    const float cellAcross = (2.0F * halfWidth) / static_cast<float>(columns);
    const float cellAlong = 0.9F;
    for (int row = 0; row < rows; ++row) {
      for (int column = 0; column < columns; ++column) {
        const float acrossStart = -halfWidth + static_cast<float>(column) * cellAcross;
        const float alongStart = (static_cast<float>(row) - 1.0F) * cellAlong;
        const auto cornerPoint = [&circuit, &startCenter, &startNormal, &startTangent](const float acrossMeters, const float alongMeters) {
          const double xMeters = startCenter.xMeters + startNormal.xMeters * acrossMeters + startTangent.xMeters * alongMeters;
          const double zMeters = startCenter.zMeters + startNormal.zMeters * acrossMeters + startTangent.zMeters * alongMeters;
          return trackPointAt(circuit, sim::TrackPoint{xMeters, zMeters}, 0.05F);
        };
        const auto toVertex = [](const Point3& point) { return MeshBuilder::Vertex{point[0], point[1], point[2], 0, 1, 0, 0, 0}; };
        MeshBuilder& targetBuilder = (row + column) % 2 == 0 ? blackBuilder : whiteBuilder;
        addUpwardQuad(targetBuilder, toVertex(cornerPoint(acrossStart, alongStart)),
                      toVertex(cornerPoint(acrossStart + cellAcross, alongStart)),
                      toVertex(cornerPoint(acrossStart + cellAcross, alongStart + cellAlong)),
                      toVertex(cornerPoint(acrossStart, alongStart + cellAlong)));
      }
    }
    finishMesh(blackBuilder, tireBlackInstance);
    finishMesh(whiteBuilder, curbWhiteInstance);
  }
  // Guardrail (outer) and inner wall.
  {
    MeshBuilder guardrailBuilder;
    addVerticalRibbon(guardrailBuilder, circuit, circuit.guardrailLine, 0.55F);
    finishMesh(guardrailBuilder, guardrailInstance);
    MeshBuilder postsBuilder;
    for (int index = 0; index < circuit.sampleCount; index += 4) {
      const sim::TrackPoint& point = circuit.guardrailLine[static_cast<std::size_t>(index)];
      const float groundY = groundHeightOf(circuit, point.xMeters, point.zMeters);
      postsBuilder.addBox(static_cast<float>(point.xMeters), groundY + 0.4F, static_cast<float>(point.zMeters), 0.12F, 0.8F, 0.12F);
    }
    finishMesh(postsBuilder, poleInstance);
    MeshBuilder innerWallBuilder;
    addVerticalRibbon(innerWallBuilder, circuit, circuit.innerKerbEdge, 0.7F);
    finishMesh(innerWallBuilder, concreteInstance);
  }
  // Terrain ground (the circuit grid, draped) and the paved plaza disc at the Pirulito.
  {
    MeshBuilder terrainBuilder;
    const sim::TerrainGrid& terrain = circuit.terrain;
    for (int row = 0; row < terrain.rows - 1; ++row) {
      for (int column = 0; column < terrain.columns - 1; ++column) {
        const auto vertexAt = [&terrain](const int gridRow, const int gridColumn) {
          const double xMeters = terrain.originXMeters + static_cast<double>(gridColumn) * terrain.stepXMeters;
          const double zMeters = terrain.originZMeters + static_cast<double>(gridRow) * terrain.stepZMeters;
          const float height = static_cast<float>(terrain.heightsMeters[static_cast<std::size_t>(gridRow * terrain.columns + gridColumn)]);
          return MeshBuilder::Vertex{
              static_cast<float>(xMeters), height, static_cast<float>(zMeters), 0, 1, 0, static_cast<float>(gridColumn),
              static_cast<float>(gridRow)};
        };
        addUpwardQuad(terrainBuilder, vertexAt(row, column), vertexAt(row, column + 1), vertexAt(row + 1, column + 1),
                      vertexAt(row + 1, column));
      }
    }
    finishMesh(terrainBuilder, grassInstance);
  }
  // Scenery: trees, background buildings, floodlights, grandstand, tire stacks and the obelisk.
  {
    SeededScatter scatter;
    MeshBuilder trunkBuilder;
    MeshBuilder foliageBuilder;
    MeshBuilder foliageLightBuilder;
    MeshBuilder buildingsABuilder;
    MeshBuilder buildingsBBuilder;
    MeshBuilder polesBuilder;
    MeshBuilder lampHeadsBuilder;
    MeshBuilder tiresBlackBuilder;
    MeshBuilder tiresPaintedBuilder;
    MeshBuilder seatsBuilder;
    MeshBuilder stoneBuilder;
    MeshBuilder bronzeBuilder;

    const int sampleCount = circuit.sampleCount;
    // Trees outside the walls, alternating sides.
    for (int index = 6; index < sampleCount; index += 13) {
      const double sideSign = (index / 13) % 2 == 0 ? 1.0 : -1.0;
      const sim::TrackPoint& centerPoint = circuit.centerline[static_cast<std::size_t>(index)];
      const sim::TrackPoint& normal = circuit.outwardNormals[static_cast<std::size_t>(index)];
      const double outwardOffset = sideSign > 0.0
                                       ? circuit.surfaceBands.kerbOuterMeters + circuit.guardrailOffsetMeters + scatter.range(4.0F, 14.0F)
                                       : -(circuit.surfaceBands.kerbOuterMeters + scatter.range(5.0F, 15.0F));
      const sim::TrackPoint treePoint = offsetPoint(centerPoint, normal, outwardOffset);
      const float groundY = groundHeightOf(circuit, treePoint.xMeters, treePoint.zMeters);
      const float treeHeight = scatter.range(3.2F, 5.2F);
      trunkBuilder.addCylinder(static_cast<float>(treePoint.xMeters), groundY, static_cast<float>(treePoint.zMeters), 0.14F,
                               treeHeight * 0.45F, 7);
      MeshBuilder& foliageTarget = scatter.nextUnit() > 0.5F ? foliageBuilder : foliageLightBuilder;
      foliageTarget.addSphere(static_cast<float>(treePoint.xMeters), groundY + treeHeight * 0.72F, static_cast<float>(treePoint.zMeters),
                              scatter.range(1.5F, 2.3F), treeHeight * 0.34F, scatter.range(1.5F, 2.3F), 8, 6);
    }
    // Background building ring.
    for (int buildingIndex = 0; buildingIndex < 26; ++buildingIndex) {
      const float angleRadians = static_cast<float>(buildingIndex) * 2.0F * 3.141592653589793F / 26.0F + scatter.range(-0.06F, 0.06F);
      const float radiusMeters = scatter.range(185.0F, 255.0F);
      const float buildingX = std::cos(angleRadians) * radiusMeters;
      const float buildingZ = std::sin(angleRadians) * radiusMeters;
      const float buildingHeight = scatter.range(12.0F, 34.0F);
      const float groundY = groundHeightOf(circuit, buildingX, buildingZ);
      MeshBuilder& targetBuilder = buildingIndex % 2 == 0 ? buildingsABuilder : buildingsBBuilder;
      targetBuilder.addBox(buildingX, groundY + buildingHeight / 2.0F, buildingZ, scatter.range(16.0F, 28.0F), buildingHeight,
                           scatter.range(12.0F, 20.0F), scatter.range(0.0F, 3.14159F));
    }
    // Floodlights at four samples.
    const std::array<int, 4> floodlightSamples{40, 190, 340, 490};
    for (const int sampleIndex : floodlightSamples) {
      if (sampleIndex >= sampleCount) {
        continue;
      }
      const sim::TrackPoint& centerPoint = circuit.centerline[static_cast<std::size_t>(sampleIndex)];
      const sim::TrackPoint& normal = circuit.outwardNormals[static_cast<std::size_t>(sampleIndex)];
      const sim::TrackPoint polePoint =
          offsetPoint(centerPoint, normal, circuit.surfaceBands.kerbOuterMeters + circuit.guardrailOffsetMeters + 6.0);
      const float groundY = groundHeightOf(circuit, polePoint.xMeters, polePoint.zMeters);
      polesBuilder.addCylinder(static_cast<float>(polePoint.xMeters), groundY, static_cast<float>(polePoint.zMeters), 0.18F, 14.0F, 8);
      lampHeadsBuilder.addBox(static_cast<float>(polePoint.xMeters), groundY + 14.3F, static_cast<float>(polePoint.zMeters), 3.2F, 0.7F,
                              0.5F, static_cast<float>(std::atan2(normal.xMeters, normal.zMeters)));
    }
    // Grandstand outside the outer edge near the start.
    {
      const int standSample = 24;
      const sim::TrackPoint& centerPoint = circuit.centerline[static_cast<std::size_t>(standSample)];
      const sim::TrackPoint& normal = circuit.outwardNormals[static_cast<std::size_t>(standSample)];
      const sim::TrackPoint& tangent = circuit.tangents[static_cast<std::size_t>(standSample)];
      const double standOffset = circuit.surfaceBands.kerbOuterMeters + circuit.guardrailOffsetMeters + 7.0;
      const double standCenterX = centerPoint.xMeters + normal.xMeters * standOffset;
      const double standCenterZ = centerPoint.zMeters + normal.zMeters * standOffset;
      const float headingYaw = static_cast<float>(std::atan2(tangent.xMeters, tangent.zMeters));
      const float groundY = groundHeightOf(circuit, standCenterX, standCenterZ);
      // Stepped seating rows behind a base block.
      for (int row = 0; row < 5; ++row) {
        const float rowOffsetAcross = static_cast<float>(row) * 0.9F;
        const float rowX = static_cast<float>(standCenterX + normal.xMeters * rowOffsetAcross);
        const float rowZ = static_cast<float>(standCenterZ + normal.zMeters * rowOffsetAcross);
        seatsBuilder.addBox(rowX, groundY + 0.8F + static_cast<float>(row) * 0.55F, rowZ, 1.0F, 0.5F, 36.0F, headingYaw);
      }
      seatsBuilder.addBox(static_cast<float>(standCenterX), groundY + 0.35F, static_cast<float>(standCenterZ), 6.0F, 0.7F, 38.0F,
                          headingYaw);
      // Roof on four posts.
      const float roofY = groundY + 6.5F;
      seatsBuilder.addBox(static_cast<float>(standCenterX + normal.xMeters * 2.0), roofY,
                          static_cast<float>(standCenterZ + normal.zMeters * 2.0), 7.0F, 0.18F, 38.0F, headingYaw);
      for (const float alongMeters : {-16.0F, -5.5F, 5.5F, 16.0F}) {
        const float postX = static_cast<float>(standCenterX + normal.xMeters * 2.0 + tangent.xMeters * alongMeters);
        const float postZ = static_cast<float>(standCenterZ + normal.zMeters * 2.0 + tangent.zMeters * alongMeters);
        polesBuilder.addCylinder(postX, groundY, postZ, 0.12F, 6.5F, 8);
      }
    }
    // Tire stacks at the tightest corners (highest tangent change), just inside the inner wall line.
    {
      std::vector<std::pair<double, int>> curvatureBySample;
      for (int index = 0; index < sampleCount; ++index) {
        const sim::TrackPoint& previousTangent = circuit.tangents[static_cast<std::size_t>((index + sampleCount - 1) % sampleCount)];
        const sim::TrackPoint& nextTangent = circuit.tangents[static_cast<std::size_t>((index + 1) % sampleCount)];
        const double turnAmount =
            std::abs(nextTangent.xMeters - previousTangent.xMeters) + std::abs(nextTangent.zMeters - previousTangent.zMeters);
        curvatureBySample.push_back(std::pair<double, int>{turnAmount, index});
      }
      std::sort(curvatureBySample.begin(), curvatureBySample.end(),
                [](const std::pair<double, int>& first, const std::pair<double, int>& second) { return first.first > second.first; });
      std::vector<int> chosenSamples;
      for (const auto& [turnAmount, sampleIndex] : curvatureBySample) {
        if (static_cast<int>(chosenSamples.size()) >= 7) {
          break;
        }
        bool tooClose = false;
        for (const int chosenSample : chosenSamples) {
          if (std::abs(chosenSample - sampleIndex) < 30) {
            tooClose = true;
          }
        }
        if (!tooClose) {
          chosenSamples.push_back(sampleIndex);
        }
      }
      for (const int sampleIndex : chosenSamples) {
        const sim::TrackPoint& centerPoint = circuit.centerline[static_cast<std::size_t>(sampleIndex)];
        const sim::TrackPoint& normal = circuit.outwardNormals[static_cast<std::size_t>(sampleIndex)];
        const double inwardOffset = -(circuit.surfaceBands.kerbOuterMeters + 2.2);
        const sim::TrackPoint stackPoint = offsetPoint(centerPoint, normal, inwardOffset);
        const float groundY = groundHeightOf(circuit, stackPoint.xMeters, stackPoint.zMeters);
        for (int tireIndex = 0; tireIndex < 3; ++tireIndex) {
          MeshBuilder& targetBuilder = tireIndex % 2 == 0 ? tiresBlackBuilder : tiresPaintedBuilder;
          targetBuilder.addCylinder(static_cast<float>(stackPoint.xMeters), groundY + static_cast<float>(tireIndex) * 0.32F,
                                    static_cast<float>(stackPoint.zMeters), 0.38F, 0.3F, 12);
        }
      }
    }
    // The Pirulito obelisk at the origin: stepped base, tapered shaft, bronze pyramid.
    {
      const float plazaY = groundHeightOf(circuit, circuit.pirulitoXMeters, circuit.pirulitoZMeters);
      stoneBuilder.addCylinder(static_cast<float>(circuit.pirulitoXMeters), plazaY - 0.04F, static_cast<float>(circuit.pirulitoZMeters),
                               17.0F, 0.1F, 36);
      stoneBuilder.addBox(static_cast<float>(circuit.pirulitoXMeters), plazaY + 0.4F, static_cast<float>(circuit.pirulitoZMeters), 7.0F,
                          0.8F, 7.0F);
      stoneBuilder.addBox(static_cast<float>(circuit.pirulitoXMeters), plazaY + 1.1F, static_cast<float>(circuit.pirulitoZMeters), 5.0F,
                          0.6F, 5.0F);
      stoneBuilder.addFrustum(static_cast<float>(circuit.pirulitoXMeters), plazaY + 1.4F, static_cast<float>(circuit.pirulitoZMeters),
                              1.35F, 0.65F, 17.0F);
      bronzeBuilder.addFrustum(static_cast<float>(circuit.pirulitoXMeters), plazaY + 18.4F, static_cast<float>(circuit.pirulitoZMeters),
                               0.68F, 0.02F, 1.6F);
    }

    finishMesh(trunkBuilder, trunkInstance);
    finishMesh(foliageBuilder, foliageInstance);
    finishMesh(foliageLightBuilder, foliageLightInstance);
    finishMesh(buildingsABuilder, buildingInstanceA);
    finishMesh(buildingsBBuilder, buildingInstanceB);
    finishMesh(polesBuilder, poleInstance);
    finishMesh(lampHeadsBuilder, lampHeadInstance);
    finishMesh(tiresBlackBuilder, tireBlackInstance);
    finishMesh(tiresPaintedBuilder, tirePaintedInstance);
    finishMesh(seatsBuilder, seatsInstance);
    finishMesh(stoneBuilder, stoneInstance);
    finishMesh(bronzeBuilder, bronzeInstance);
  }
  return resources;
}

} // namespace vehiclecraft::render
