#pragma once

#include <optional>
#include <vector>

#include <RmlUi/Core/Element.h>
#include <RmlUi/Core/Geometry.h>

#include "vehiclecraft/race/race-minimap.hpp"

namespace vehiclecraft::render {

// Marcador sobre o traçado do minimapa, já em coordenadas normalizadas da caixa, com a tangente do traçado.
struct RaceMinimapMarker {
  race::NormalizedTrackPoint point;
  double tangentAngleRadians = 0.0;
};

// Vista completa do minimapa, montada por quem alimenta o HUD a cada quadro (fase B).
struct RaceMinimapView {
  std::vector<race::NormalizedTrackPoint> normalizedTrace;
  std::vector<race::NormalizedTrackPoint> rivalPoints;
  std::optional<race::NormalizedTrackPoint> playerPoint;
  std::optional<RaceMinimapMarker> startMarker;
  std::optional<RaceMinimapMarker> sectorEndMarker;
};

// Elemento `<race-minimap>` do HUD de corrida: traçado, rivais, jogador, largada e fim de setor
// desenhados com geometria própria sobre a interface de renderização. Nunca usa imagem recortada.
class RaceMinimapElement final : public Rml::Element {
public:
  RMLUI_RTTI_DeclareWithParent(RaceMinimapElement, Rml::Element)

      explicit RaceMinimapElement(const Rml::String& tag);

  void setView(RaceMinimapView view);

protected:
  void OnRender() override;
  void OnResize() override;

private:
  RaceMinimapView view_;
  Rml::Geometry geometry_;
  bool isGeometryDirty_ = true;
};

// Vista das asas do velocímetro: a luz de troca pisca a linha principal em branco e o nitro a tinge de azul elétrico.
struct SpeedWingsView {
  bool isShiftLightOn = false;
  bool isNitroActive = false;
};

// Elemento `<speed-wings>` do HUD de corrida: as duas asas espelhadas sob a marcha, em geometria própria.
class SpeedWingsElement final : public Rml::Element {
public:
  RMLUI_RTTI_DeclareWithParent(SpeedWingsElement, Rml::Element)

      explicit SpeedWingsElement(const Rml::String& tag);

  void setView(SpeedWingsView view);

protected:
  void OnRender() override;
  void OnResize() override;

private:
  SpeedWingsView view_;
  Rml::Geometry geometry_;
  bool isGeometryDirty_ = true;
};

// Registra `<race-minimap>` e `<speed-wings>` na fábrica do RmlUi. Os instanciadores vivem até o fim do
// processo (a fábrica não tem desregistro), então chame uma vez, antes de carregar o documento do HUD.
void registerRaceHudElements();

} // namespace vehiclecraft::render
