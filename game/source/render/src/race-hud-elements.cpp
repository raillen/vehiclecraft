#include "vehiclecraft/render/race-hud-elements.hpp"

#include <array>
#include <cmath>
#include <vector>

#include <RmlUi/Core/ElementInstancer.h>
#include <RmlUi/Core/Factory.h>
#include <RmlUi/Core/Mesh.h>
#include <RmlUi/Core/RenderManager.h>
#include <RmlUi/Core/Vertex.h>

namespace vehiclecraft::render {
namespace {

// Cores medidas da referência (docs/game/hud-corrida.md), em RGB sem alfa.
constexpr std::array<unsigned char, 3> kTrackLineColorRgb{163, 165, 170};
constexpr std::array<unsigned char, 3> kPlayerMarkerColorRgb{59, 209, 229};
constexpr std::array<unsigned char, 3> kRivalMarkerEdgeColorRgb{22, 25, 30};
constexpr std::array<unsigned char, 3> kStartChevronColorRgb{129, 172, 143};
constexpr std::array<unsigned char, 3> kWingLineColorRgb{110, 220, 235};
constexpr std::array<unsigned char, 3> kWingShiftLightColorRgb{255, 255, 255};
constexpr std::array<unsigned char, 3> kWingNitroColorRgb{70, 140, 255};
constexpr std::array<unsigned char, 3> kWingFillColorRgb{64, 170, 185};

constexpr unsigned char kFullAlpha = 255;
constexpr unsigned char kPlayerHaloAlpha = 64;

Rml::ColourbPremultiplied premultiplied(const std::array<unsigned char, 3>& colorRgb, const unsigned char alpha) {
  return Rml::Colourb(colorRgb[0], colorRgb[1], colorRgb[2], alpha).ToPremultiplied();
}

struct ElementCanvas {
  float widthPixels = 0.0F;
  float heightPixels = 0.0F;
};

float scaledX(const ElementCanvas& canvas, const double normalizedX) {
  return static_cast<float>(normalizedX * static_cast<double>(canvas.widthPixels));
}

float scaledY(const ElementCanvas& canvas, const double normalizedY) {
  return static_cast<float>(normalizedY * static_cast<double>(canvas.heightPixels));
}

int appendVertex(Rml::Mesh& mesh, const Rml::Vector2f& position, const Rml::ColourbPremultiplied& color) {
  Rml::Vertex vertex;
  vertex.position = position;
  vertex.tex_coord = Rml::Vector2f(0.0F, 0.0F);
  vertex.colour = color;
  mesh.vertices.push_back(vertex);
  return static_cast<int>(mesh.vertices.size()) - 1;
}

void appendTriangle(const int firstIndex, const int secondIndex, const int thirdIndex, Rml::Mesh& mesh) {
  mesh.indices.push_back(firstIndex);
  mesh.indices.push_back(secondIndex);
  mesh.indices.push_back(thirdIndex);
}

void appendQuad(const std::array<Rml::Vector2f, 4>& corners, const std::array<Rml::ColourbPremultiplied, 4>& colors, Rml::Mesh& mesh) {
  const int firstIndex = appendVertex(mesh, corners[0], colors[0]);
  const int secondIndex = appendVertex(mesh, corners[1], colors[1]);
  const int thirdIndex = appendVertex(mesh, corners[2], colors[2]);
  const int fourthIndex = appendVertex(mesh, corners[3], colors[3]);
  appendTriangle(firstIndex, secondIndex, thirdIndex, mesh);
  appendTriangle(firstIndex, thirdIndex, fourthIndex, mesh);
}

// Segmento grosso entre dois pontos normalizados; a base dos traços do minimapa e das asas.
void appendThickSegment(const race::NormalizedTrackPoint& firstPoint, const race::NormalizedTrackPoint& secondPoint,
                        const float thicknessPixels, const Rml::ColourbPremultiplied& color, const ElementCanvas& canvas, Rml::Mesh& mesh) {
  const Rml::Vector2f first{scaledX(canvas, firstPoint.x), scaledY(canvas, firstPoint.y)};
  const Rml::Vector2f second{scaledX(canvas, secondPoint.x), scaledY(canvas, secondPoint.y)};
  const float deltaX = second.x - first.x;
  const float deltaY = second.y - first.y;
  const float lengthPixels = std::hypot(deltaX, deltaY);
  if (lengthPixels <= 0.0F) {
    return;
  }
  const float perpendicularX = (-deltaY / lengthPixels) * thicknessPixels * 0.5F;
  const float perpendicularY = (deltaX / lengthPixels) * thicknessPixels * 0.5F;
  const std::array<Rml::Vector2f, 4> corners = {Rml::Vector2f(first.x - perpendicularX, first.y - perpendicularY),
                                                Rml::Vector2f(first.x + perpendicularX, first.y + perpendicularY),
                                                Rml::Vector2f(second.x + perpendicularX, second.y + perpendicularY),
                                                Rml::Vector2f(second.x - perpendicularX, second.y - perpendicularY)};
  const std::array<Rml::ColourbPremultiplied, 4> colors = {color, color, color, color};
  appendQuad(corners, colors, mesh);
}

struct GradientStop {
  double fraction = 0.0;
  unsigned char alpha = 0;
};

// Segmento grosso com alfa variando ao longo do comprimento (pontas das asas apagadas como na referência).
void appendGradientSegment(const race::NormalizedTrackPoint& firstPoint, const race::NormalizedTrackPoint& secondPoint,
                           const float thicknessPixels, const std::array<unsigned char, 3>& colorRgb,
                           const std::vector<GradientStop>& stops, const ElementCanvas& canvas, Rml::Mesh& mesh) {
  const Rml::Vector2f first{scaledX(canvas, firstPoint.x), scaledY(canvas, firstPoint.y)};
  const Rml::Vector2f second{scaledX(canvas, secondPoint.x), scaledY(canvas, secondPoint.y)};
  const float deltaX = second.x - first.x;
  const float deltaY = second.y - first.y;
  const float lengthPixels = std::hypot(deltaX, deltaY);
  if (lengthPixels <= 0.0F || stops.size() < 2) {
    return;
  }
  const float stepX = deltaX / lengthPixels;
  const float stepY = deltaY / lengthPixels;
  const float perpendicularX = -stepY * thicknessPixels * 0.5F;
  const float perpendicularY = stepX * thicknessPixels * 0.5F;
  for (std::size_t stopIndex = 0; stopIndex + 1 < stops.size(); ++stopIndex) {
    const GradientStop& startStop = stops[stopIndex];
    const GradientStop& endStop = stops[stopIndex + 1];
    const float startAlong = static_cast<float>(startStop.fraction) * lengthPixels;
    const float endAlong = static_cast<float>(endStop.fraction) * lengthPixels;
    const Rml::Vector2f startCenter{first.x + stepX * startAlong, first.y + stepY * startAlong};
    const Rml::Vector2f endCenter{first.x + stepX * endAlong, first.y + stepY * endAlong};
    const Rml::ColourbPremultiplied startColor = premultiplied(colorRgb, startStop.alpha);
    const Rml::ColourbPremultiplied endColor = premultiplied(colorRgb, endStop.alpha);
    const std::array<Rml::Vector2f, 4> corners = {Rml::Vector2f(startCenter.x - perpendicularX, startCenter.y - perpendicularY),
                                                  Rml::Vector2f(startCenter.x + perpendicularX, startCenter.y + perpendicularY),
                                                  Rml::Vector2f(endCenter.x + perpendicularX, endCenter.y + perpendicularY),
                                                  Rml::Vector2f(endCenter.x - perpendicularX, endCenter.y - perpendicularY)};
    const std::array<Rml::ColourbPremultiplied, 4> colors = {startColor, startColor, endColor, endColor};
    appendQuad(corners, colors, mesh);
  }
}

void appendDisc(const race::NormalizedTrackPoint& centerPoint, const float radiusPixels, const Rml::ColourbPremultiplied& color,
                const ElementCanvas& canvas, Rml::Mesh& mesh) {
  if (radiusPixels <= 0.0F) {
    return;
  }
  constexpr int kDiscSegmentCount = 20;
  constexpr float kFullTurnRadians = 6.28318530717958647692F;
  const Rml::Vector2f center{scaledX(canvas, centerPoint.x), scaledY(canvas, centerPoint.y)};
  const int centerIndex = appendVertex(mesh, center, color);
  std::array<int, kDiscSegmentCount> perimeterIndices{};
  for (int segmentIndex = 0; segmentIndex < kDiscSegmentCount; ++segmentIndex) {
    const float angleRadians = kFullTurnRadians * static_cast<float>(segmentIndex) / static_cast<float>(kDiscSegmentCount);
    const Rml::Vector2f perimeterPoint{center.x + std::cos(angleRadians) * radiusPixels, center.y + std::sin(angleRadians) * radiusPixels};
    perimeterIndices[static_cast<std::size_t>(segmentIndex)] = appendVertex(mesh, perimeterPoint, color);
  }
  for (int segmentIndex = 0; segmentIndex < kDiscSegmentCount; ++segmentIndex) {
    const int nextIndex = perimeterIndices[static_cast<std::size_t>((segmentIndex + 1) % kDiscSegmentCount)];
    // Sentido invertido em relação ao perímetro: o material da UI descarta faces de trás.
    appendTriangle(centerIndex, nextIndex, perimeterIndices[static_cast<std::size_t>(segmentIndex)], mesh);
  }
}

// Chevron apontando no sentido da tangente, na largada do minimapa.
void appendStartChevron(const RaceMinimapMarker& marker, const float sizePixels, const ElementCanvas& canvas, Rml::Mesh& mesh) {
  const float directionX = std::cos(static_cast<float>(marker.tangentAngleRadians));
  const float directionY = std::sin(static_cast<float>(marker.tangentAngleRadians));
  const float perpendicularX = -directionY;
  const float perpendicularY = directionX;
  const Rml::Vector2f center{scaledX(canvas, marker.point.x), scaledY(canvas, marker.point.y)};
  const auto offsetPoint = [&center, &canvas](const float alongTangent, const float alongPerpendicular, const float directionXValue,
                                              const float directionYValue, const float perpendicularXValue,
                                              const float perpendicularYValue) {
    return race::NormalizedTrackPoint{
        (static_cast<double>(center.x) + static_cast<double>(alongTangent * directionXValue + alongPerpendicular * perpendicularXValue)) /
            static_cast<double>(canvas.widthPixels > 0.0F ? canvas.widthPixels : 1.0F),
        (static_cast<double>(center.y) + static_cast<double>(alongTangent * directionYValue + alongPerpendicular * perpendicularYValue)) /
            static_cast<double>(canvas.heightPixels > 0.0F ? canvas.heightPixels : 1.0F)};
  };
  const race::NormalizedTrackPoint tip = offsetPoint(sizePixels, 0.0F, directionX, directionY, perpendicularX, perpendicularY);
  const race::NormalizedTrackPoint upperArm =
      offsetPoint(-sizePixels * 0.6F, -sizePixels * 0.8F, directionX, directionY, perpendicularX, perpendicularY);
  const race::NormalizedTrackPoint lowerArm =
      offsetPoint(-sizePixels * 0.6F, sizePixels * 0.8F, directionX, directionY, perpendicularX, perpendicularY);
  const float thicknessPixels = sizePixels * 0.38F;
  const Rml::ColourbPremultiplied color = premultiplied(kStartChevronColorRgb, kFullAlpha);
  appendThickSegment(upperArm, tip, thicknessPixels, color, canvas, mesh);
  appendThickSegment(tip, lowerArm, thicknessPixels, color, canvas, mesh);
}

// Traço curto e perpendicular ao traçado na marca de fim de setor.
void appendSectorEndMark(const RaceMinimapMarker& marker, const float lengthPixels, const float thicknessPixels,
                         const ElementCanvas& canvas, Rml::Mesh& mesh) {
  const float directionX = std::cos(static_cast<float>(marker.tangentAngleRadians));
  const float directionY = std::sin(static_cast<float>(marker.tangentAngleRadians));
  const float halfLength = lengthPixels * 0.5F;
  // O traço é perpendicular à tangente: usa a direção girada em torno do centro.
  const race::NormalizedTrackPoint perpendicularFirst{marker.point.x + static_cast<double>(directionY * halfLength / canvas.widthPixels),
                                                      marker.point.y + static_cast<double>(-directionX * halfLength / canvas.heightPixels)};
  const race::NormalizedTrackPoint perpendicularSecond{marker.point.x + static_cast<double>(-directionY * halfLength / canvas.widthPixels),
                                                       marker.point.y + static_cast<double>(directionX * halfLength / canvas.heightPixels)};
  appendThickSegment(perpendicularFirst, perpendicularSecond, thicknessPixels, premultiplied(kPlayerMarkerColorRgb, kFullAlpha), canvas,
                     mesh);
}

Rml::Mesh buildMinimapMesh(const RaceMinimapView& view, const ElementCanvas& canvas) {
  Rml::Mesh mesh;
  if (canvas.widthPixels <= 0.0F || canvas.heightPixels <= 0.0F) {
    return mesh;
  }
  const float scale = canvas.heightPixels / 131.0F;
  const float trackThicknessPixels = std::max(1.5F, 3.5F * scale);
  const Rml::ColourbPremultiplied trackColor = premultiplied(kTrackLineColorRgb, kFullAlpha);
  const std::size_t traceSize = view.normalizedTrace.size();
  for (std::size_t pointIndex = 0; pointIndex < traceSize; ++pointIndex) {
    const race::NormalizedTrackPoint& current = view.normalizedTrace[pointIndex];
    const race::NormalizedTrackPoint& next = view.normalizedTrace[(pointIndex + 1) % traceSize];
    appendThickSegment(current, next, trackThicknessPixels, trackColor, canvas, mesh);
  }

  const float rivalRadiusPixels = std::max(1.5F, 4.5F * scale);
  for (const race::NormalizedTrackPoint& rivalPoint : view.rivalPoints) {
    // Disco branco com borda escura: o disco escuro maior aparece só como o anel externo.
    appendDisc(rivalPoint, rivalRadiusPixels + std::max(1.0F, 1.5F * scale), premultiplied(kRivalMarkerEdgeColorRgb, kFullAlpha), canvas,
               mesh);
    appendDisc(rivalPoint, rivalRadiusPixels, premultiplied(std::array<unsigned char, 3>{255, 255, 255}, kFullAlpha), canvas, mesh);
  }

  if (view.startMarker.has_value()) {
    appendStartChevron(*view.startMarker, std::max(3.0F, 12.0F * scale), canvas, mesh);
  }
  if (view.sectorEndMarker.has_value()) {
    appendSectorEndMark(*view.sectorEndMarker, std::max(4.0F, 18.0F * scale), std::max(1.5F, 4.0F * scale), canvas, mesh);
  }

  if (view.playerPoint.has_value()) {
    const float playerRadiusPixels = std::max(2.0F, 6.0F * scale);
    appendDisc(*view.playerPoint, playerRadiusPixels * 2.1F, premultiplied(kPlayerMarkerColorRgb, kPlayerHaloAlpha), canvas, mesh);
    appendDisc(*view.playerPoint, playerRadiusPixels, premultiplied(kPlayerMarkerColorRgb, kFullAlpha), canvas, mesh);
  }
  return mesh;
}

void appendOneWing(const bool isMirrored, const std::array<unsigned char, 3>& lineColorRgb, const ElementCanvas& canvas, Rml::Mesh& mesh) {
  const auto mirroredX = [isMirrored](const double normalizedX) { return isMirrored ? 1.0 - normalizedX : normalizedX; };
  // Pontos medidos na referência e normalizados para a caixa da asa (x 808–1191, y 976–1040).
  const race::NormalizedTrackPoint mainInner{mirroredX(0.371), 0.609};
  const race::NormalizedTrackPoint mainOuter{mirroredX(0.0), 1.0};
  const race::NormalizedTrackPoint secondaryLow{mirroredX(0.136), 0.766};
  const race::NormalizedTrackPoint secondaryHigh{mirroredX(0.240), 0.141};
  const float mainThicknessPixels = std::max(1.0F, canvas.heightPixels * 0.035F);
  const float secondaryThicknessPixels = std::max(1.0F, canvas.heightPixels * 0.025F);
  // Alfa em gradiente medido da referência: a linha principal nasce em ~0,6 no centro, clareia e apaga na ponta;
  // a secundária apaga para cima (a tinta acima do limiar termina em y 997) e enfraquece na base.
  const std::vector<GradientStop> mainStops = {{0.0, 148}, {0.15, 204}, {0.35, 240}, {0.60, 191}, {0.845, 70}, {1.0, 16}};
  const std::vector<GradientStop> secondaryStops = {{0.0, 140}, {0.35, 184}, {0.65, 115}, {0.72, 70}, {0.85, 30}, {1.0, 8}};
  appendGradientSegment(secondaryLow, secondaryHigh, secondaryThicknessPixels, lineColorRgb, secondaryStops, canvas, mesh);
  appendGradientSegment(mainInner, mainOuter, mainThicknessPixels, lineColorRgb, mainStops, canvas, mesh);

  // Preenchimento em cunha acima da linha principal: faixa entre a linha e uma borda superior deslocada,
  // mais forte perto do centro e some nas duas pontas.
  struct FillStation {
    double fraction = 0.0;
    double topAlpha = 0.0;
    double bottomAlpha = 0.0;
  };
  constexpr std::array<FillStation, 4> fillStations = {{{0.0, 8, 26}, {0.35, 30, 66}, {0.7, 15, 40}, {1.0, 0, 4}}};
  for (std::size_t stationIndex = 0; stationIndex + 1 < fillStations.size(); ++stationIndex) {
    const FillStation& firstStation = fillStations[stationIndex];
    const FillStation& secondStation = fillStations[stationIndex + 1];
    const auto stationPoint = [&](const FillStation& station, const bool isTop) {
      const double alongX = 0.371 * (1.0 - station.fraction);
      const double alongY = 0.609 + (1.0 - 0.609) * station.fraction;
      return race::NormalizedTrackPoint{mirroredX(alongX), isTop ? alongY - 0.34 * (1.0 - 0.35 * station.fraction) : alongY};
    };
    const race::NormalizedTrackPoint firstTop = stationPoint(firstStation, true);
    const race::NormalizedTrackPoint firstBottom = stationPoint(firstStation, false);
    const race::NormalizedTrackPoint secondTop = stationPoint(secondStation, true);
    const race::NormalizedTrackPoint secondBottom = stationPoint(secondStation, false);
    const std::array<Rml::Vector2f, 4> corners = {Rml::Vector2f(scaledX(canvas, firstTop.x), scaledY(canvas, firstTop.y)),
                                                  Rml::Vector2f(scaledX(canvas, firstBottom.x), scaledY(canvas, firstBottom.y)),
                                                  Rml::Vector2f(scaledX(canvas, secondBottom.x), scaledY(canvas, secondBottom.y)),
                                                  Rml::Vector2f(scaledX(canvas, secondTop.x), scaledY(canvas, secondTop.y))};
    const Rml::ColourbPremultiplied firstTopColor = premultiplied(kWingFillColorRgb, static_cast<unsigned char>(firstStation.topAlpha));
    const Rml::ColourbPremultiplied firstBottomColor =
        premultiplied(kWingFillColorRgb, static_cast<unsigned char>(firstStation.bottomAlpha));
    const Rml::ColourbPremultiplied secondTopColor = premultiplied(kWingFillColorRgb, static_cast<unsigned char>(secondStation.topAlpha));
    const Rml::ColourbPremultiplied secondBottomColor =
        premultiplied(kWingFillColorRgb, static_cast<unsigned char>(secondStation.bottomAlpha));
    const std::array<Rml::ColourbPremultiplied, 4> colors = {firstTopColor, firstBottomColor, secondBottomColor, secondTopColor};
    appendQuad(corners, colors, mesh);
  }
}

Rml::Mesh buildSpeedWingsMesh(const SpeedWingsView& view, const ElementCanvas& canvas) {
  Rml::Mesh mesh;
  if (canvas.widthPixels <= 0.0F || canvas.heightPixels <= 0.0F) {
    return mesh;
  }
  std::array<unsigned char, 3> lineColorRgb = kWingLineColorRgb;
  if (view.isNitroActive) {
    lineColorRgb = kWingNitroColorRgb;
  }
  if (view.isShiftLightOn) {
    lineColorRgb = kWingShiftLightColorRgb;
  }
  appendOneWing(false, lineColorRgb, canvas, mesh);
  appendOneWing(true, lineColorRgb, canvas, mesh);
  return mesh;
}

ElementCanvas canvasOf(Rml::Element& element) {
  const Rml::Vector2f elementSize = element.GetBox().GetSize(Rml::BoxArea::Border);
  ElementCanvas canvas;
  canvas.widthPixels = elementSize.x;
  canvas.heightPixels = elementSize.y;
  return canvas;
}

} // namespace

RMLUI_RTTI_Define(RaceMinimapElement)

    RMLUI_RTTI_Define(SpeedWingsElement)

        RaceMinimapElement::RaceMinimapElement(const Rml::String& tag)
    : Rml::Element(tag) {}

void RaceMinimapElement::setView(RaceMinimapView view) {
  view_ = std::move(view);
  isGeometryDirty_ = true;
}

void RaceMinimapElement::OnRender() {
  if (isGeometryDirty_) {
    Rml::RenderManager* renderManager = GetRenderManager();
    if (renderManager != nullptr) {
      Rml::Mesh mesh = geometry_.Release(Rml::Geometry::ReleaseMode::ClearMesh);
      mesh = buildMinimapMesh(view_, canvasOf(*this));
      geometry_ = renderManager->MakeGeometry(std::move(mesh));
      isGeometryDirty_ = false;
    }
  }
  if (geometry_) {
    geometry_.Render(GetAbsoluteOffset(Rml::BoxArea::Border));
  }
}

void RaceMinimapElement::OnResize() {
  isGeometryDirty_ = true;
}

SpeedWingsElement::SpeedWingsElement(const Rml::String& tag) : Rml::Element(tag) {}

void SpeedWingsElement::setView(SpeedWingsView view) {
  view_ = view;
  isGeometryDirty_ = true;
}

void SpeedWingsElement::OnRender() {
  if (isGeometryDirty_) {
    Rml::RenderManager* renderManager = GetRenderManager();
    if (renderManager != nullptr) {
      Rml::Mesh mesh = geometry_.Release(Rml::Geometry::ReleaseMode::ClearMesh);
      mesh = buildSpeedWingsMesh(view_, canvasOf(*this));
      geometry_ = renderManager->MakeGeometry(std::move(mesh));
      isGeometryDirty_ = false;
    }
  }
  if (geometry_) {
    geometry_.Render(GetAbsoluteOffset(Rml::BoxArea::Border));
  }
}

void SpeedWingsElement::OnResize() {
  isGeometryDirty_ = true;
}

void registerRaceHudElements() {
  static bool isRegistered = false;
  if (isRegistered) {
    return;
  }
  isRegistered = true;
  static Rml::ElementInstancerGeneric<RaceMinimapElement> minimapInstancer;
  static Rml::ElementInstancerGeneric<SpeedWingsElement> speedWingsInstancer;
  Rml::Factory::RegisterElementInstancer("race-minimap", &minimapInstancer);
  Rml::Factory::RegisterElementInstancer("speed-wings", &speedWingsInstancer);
}

} // namespace vehiclecraft::render
