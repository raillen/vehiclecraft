// HUD de corrida (docs/game/hud-corrida.md): formatação, classificação e intervalos dos rivais de ritmo,
// setor, bandeira, combustível, delta para a melhor volta e modelo térmico dos pneus — tudo puro e
// determinístico, sem relógio nem aleatoriedade.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/race/race-consumables.hpp"
#include "vehiclecraft/race/race-format.hpp"
#include "vehiclecraft/race/race-hud-strings.hpp"
#include "vehiclecraft/race/race-minimap.hpp"
#include "vehiclecraft/race/race-state.hpp"

namespace {

using namespace vehiclecraft;

constexpr double kTestLapLengthMeters = 4000.0;
constexpr double kTestNominalLapSeconds = 80.0;
constexpr std::uint64_t kTestSeed = 20261215ULL;

race::RaceEntrant entrant(const std::string_view name, const double totalDistanceMeters, const bool isPlayer = false) {
  race::RaceEntrant entry;
  entry.isPlayer = isPlayer;
  entry.name = name;
  entry.totalDistanceMeters = totalDistanceMeters;
  return entry;
}

bool containsForbiddenRivalName(const std::string_view name) {
  // Nomes de pilotos reais da imagem de referência: nunca podem entrar nos dados do jogo.
  constexpr std::array<std::string_view, 11> kForbiddenPilotNames = {
      "BUTTON", "WEBBER", "VETTEL", "RAIKKONEN", "HAMILTON", "VERSTAPPEN", "LECLERC", "NORRIS", "PIASTRI", "SAINZ", "ALONSO",
  };
  return std::find(kForbiddenPilotNames.begin(), kForbiddenPilotNames.end(), name) != kForbiddenPilotNames.end();
}

} // namespace

TEST_CASE("o bloco inferior gira acompanhando o yaw do carro em relação à câmera", "[race-hud]") {
  REQUIRE(race::speedClusterRotationDegrees(0.0, 0.0) == 0.0);
  // Carro à esquerda do olhar da câmera gira no sentido anti-horário na tela (graus CSS negativos).
  REQUIRE(race::speedClusterRotationDegrees(0.1, 0.0) == Catch::Approx(-5.72957795).margin(1e-5));
  REQUIRE(race::speedClusterRotationDegrees(0.0, 0.1) == Catch::Approx(5.72957795).margin(1e-5));
  // Cruzar ±π não provoca uma volta quase inteira: o ângulo fica no caminho curto.
  REQUIRE(race::speedClusterRotationDegrees(-3.0, 3.0) == Catch::Approx(-16.2253).margin(0.01));
  REQUIRE(race::speedClusterRotationDegrees(std::nan(""), 0.0) == 0.0);
  REQUIRE(race::speedClusterRotationDegrees(0.0, std::numeric_limits<double>::infinity()) == 0.0);
}

TEST_CASE("a formatação do HUD segue os moldes da referência", "[race-hud]") {
  REQUIRE(race::formatLapTime(94.215) == "1:34.215");
  REQUIRE(race::formatLapTime(0.0) == "0:00.000");
  REQUIRE(race::formatLapTime(61.5) == "1:01.500");
  REQUIRE(race::formatLapTime(-3.0) == "0:00.000");

  REQUIRE(race::formatSignedDelta(-0.285) == "-0.285");
  REQUIRE(race::formatSignedDelta(0.4) == "+0.400");
  REQUIRE(race::formatSignedDelta(0.0) == "+0.000");

  REQUIRE(race::formatRacePosition(3, 20) == "03/20");
  REQUIRE(race::formatRacePosition(12, 20) == "12/20");
  REQUIRE(race::formatRacePosition(1, 7) == "01/7");

  REQUIRE(race::formatGapToCarAhead(1.8) == "(+1.8s)");
  REQUIRE(race::formatGapToCarAhead(0.64) == "(+0.6s)");
  REQUIRE(race::formatGapToCarAhead(0.0) == "(+0.0s)");

  REQUIRE(race::formatFuelPercent(0.42) == "42%");
  REQUIRE(race::formatFuelPercent(1.0) == "100%");
  REQUIRE(race::formatFuelPercent(1.5) == "100%");
  REQUIRE(race::formatSlipPercent(0.018) == "1.8%");
  REQUIRE(race::formatSlipPercent(0.0) == "0.0%");

  REQUIRE(race::formatGearDisplay(5) == "5");
  REQUIRE(race::formatGearDisplay(0) == "N");
  REQUIRE(race::formatGearDisplay(-1) == "R");
}

TEST_CASE("os rótulos do HUD vêm da tabela de strings", "[race-hud]") {
  REQUIRE(race::kDefaultRaceHudStrings.lapLabel == "LAP");
  REQUIRE(race::kDefaultRaceHudStrings.youLabel == "YOU");
  REQUIRE(race::kDefaultRaceHudStrings.greenFlagLabel == "GREEN FLAG");
  REQUIRE(race::kDefaultRaceHudStrings.sectorLabel == "SECTOR");
  REQUIRE(race::kDefaultRaceHudStrings.fuelLabel == "FUEL");
  REQUIRE(race::kDefaultRaceHudStrings.speedUnitLabel == "KM/H");
  REQUIRE(race::raceFlagLabel(race::RaceFlag::Chequered) == "CHEQUERED FLAG");
  REQUIRE(race::raceFlagCssClass(race::RaceFlag::Yellow) == "flag-yellow");
}

TEST_CASE("o modelo de corrida conta voltas e reconhece a chegada", "[race-hud]") {
  race::RaceModel raceModel;
  REQUIRE(raceModel.totalLaps() == race::kDefaultRaceLapCount);
  REQUIRE(raceModel.currentLap() == 1);
  REQUIRE_FALSE(raceModel.isFinished());

  raceModel.setTotalDistanceMeters(kTestLapLengthMeters * 3.5, kTestLapLengthMeters);
  REQUIRE(raceModel.currentLap() == 4);
  REQUIRE_FALSE(raceModel.isFinished());
  REQUIRE(raceModel.distanceAlongLapMeters() == Catch::Approx(kTestLapLengthMeters * 0.5));

  raceModel.setTotalDistanceMeters(kTestLapLengthMeters * 7.0, kTestLapLengthMeters);
  REQUIRE(raceModel.isFinished());
  REQUIRE(raceModel.currentLap() == 7);

  REQUIRE(race::raceLapNumberForTotalDistance(0.0, kTestLapLengthMeters, 7) == 1);
  REQUIRE(race::isRaceFinishedAtTotalDistance(kTestLapLengthMeters * 7.0 - 1.0, kTestLapLengthMeters, 7) == false);
  REQUIRE(race::isRaceFinishedAtTotalDistance(kTestLapLengthMeters * 7.0, kTestLapLengthMeters, 7));

  race::RaceModel shortRace(3);
  shortRace.setTotalDistanceMeters(kTestLapLengthMeters * 3.0, kTestLapLengthMeters);
  REQUIRE(shortRace.isFinished());
  REQUIRE(shortRace.currentLap() == 3);
}

TEST_CASE("o setor divide a volta em três trechos iguais", "[race-hud]") {
  const double thirdMeters = kTestLapLengthMeters / 3.0;
  REQUIRE(race::sectorOfLapDistance(0.0, kTestLapLengthMeters) == 1);
  REQUIRE(race::sectorOfLapDistance(thirdMeters - 1.0, kTestLapLengthMeters) == 1);
  REQUIRE(race::sectorOfLapDistance(thirdMeters, kTestLapLengthMeters) == 2);
  REQUIRE(race::sectorOfLapDistance(2.0 * thirdMeters, kTestLapLengthMeters) == 3);
  REQUIRE(race::sectorOfLapDistance(kTestLapLengthMeters - 1.0, kTestLapLengthMeters) == 3);
  // A distância total roda: depois da linha, volta ao setor 1.
  REQUIRE(race::sectorOfLapDistance(kTestLapLengthMeters, kTestLapLengthMeters) == 1);
  REQUIRE(race::sectorEndDistanceMeters(0.0, kTestLapLengthMeters) == Catch::Approx(thirdMeters));
  REQUIRE(race::sectorEndDistanceMeters(2.0 * thirdMeters, kTestLapLengthMeters) == Catch::Approx(kTestLapLengthMeters));
  REQUIRE(race::sectorOfLapDistance(100.0, 0.0) == 1);
}

TEST_CASE("a bandeira segue a precedência chegada, incidente, última volta", "[race-hud]") {
  race::RaceFlagConditions conditions;
  conditions.currentLap = 4;
  conditions.totalLaps = 7;
  REQUIRE(race::raceFlagFor(conditions) == race::RaceFlag::Green);

  conditions.isPlayerOffTrackOrRecovering = true;
  REQUIRE(race::raceFlagFor(conditions) == race::RaceFlag::Yellow);

  conditions.isPlayerOffTrackOrRecovering = false;
  conditions.currentLap = 7;
  REQUIRE(race::raceFlagFor(conditions) == race::RaceFlag::White);

  // Incidente na última volta é amarelo, não branco.
  conditions.isPlayerOffTrackOrRecovering = true;
  REQUIRE(race::raceFlagFor(conditions) == race::RaceFlag::Yellow);

  conditions.isRaceFinished = true;
  REQUIRE(race::raceFlagFor(conditions) == race::RaceFlag::Chequered);
}

TEST_CASE("os rivais de ritmo são determinísticos e fictícios", "[race-hud]") {
  const std::array<race::PaceRival, race::kPaceRivalCount> firstRivals = race::createPaceRivals(kTestSeed);
  const std::array<race::PaceRival, race::kPaceRivalCount> secondRivals = race::createPaceRivals(kTestSeed);
  REQUIRE(firstRivals.size() == 19);

  std::vector<std::string> names;
  for (std::size_t rivalIndex = 0; rivalIndex < firstRivals.size(); ++rivalIndex) {
    const race::PaceRival& rival = firstRivals[rivalIndex];
    const race::PaceRival& sameRivalAgain = secondRivals[rivalIndex];
    REQUIRE(rival.name == sameRivalAgain.name);
    REQUIRE(rival.paceFactor == Catch::Approx(sameRivalAgain.paceFactor));
    REQUIRE(rival.startOffsetMeters == Catch::Approx(sameRivalAgain.startOffsetMeters));
    REQUIRE(rival.name.size() > 2);
    REQUIRE_FALSE(containsForbiddenRivalName(rival.name));
    REQUIRE(rival.paceFactor >= 0.965);
    REQUIRE(rival.paceFactor <= 1.041);
    names.emplace_back(rival.name);
  }
  std::sort(names.begin(), names.end());
  REQUIRE(std::adjacent_find(names.begin(), names.end()) == names.end());

  // Outra semente, outro grid: pelo menos um fator muda.
  const std::array<race::PaceRival, race::kPaceRivalCount> otherSeedRivals = race::createPaceRivals(kTestSeed + 1);
  bool anyFactorChanged = false;
  for (std::size_t rivalIndex = 0; rivalIndex < firstRivals.size(); ++rivalIndex) {
    anyFactorChanged = anyFactorChanged || firstRivals[rivalIndex].paceFactor != otherSeedRivals[rivalIndex].paceFactor;
  }
  REQUIRE(anyFactorChanged);

  // A distância cresce com o tempo e o rival mais rápido fica à frente do mais lento.
  race::PaceRival fastRival;
  fastRival.name = "SERRA";
  fastRival.paceFactor = 0.97;
  fastRival.rivalIndex = 0;
  race::PaceRival slowRival;
  slowRival.name = "PRADO";
  slowRival.paceFactor = 1.03;
  slowRival.rivalIndex = 1;
  const double fastDistance = race::paceRivalTotalDistanceMeters(fastRival, 160.0, kTestNominalLapSeconds, kTestLapLengthMeters, kTestSeed);
  const double slowDistance = race::paceRivalTotalDistanceMeters(slowRival, 160.0, kTestNominalLapSeconds, kTestLapLengthMeters, kTestSeed);
  REQUIRE(fastDistance > slowDistance);
  REQUIRE(fastDistance > kTestLapLengthMeters);
  REQUIRE(race::paceRivalTotalDistanceMeters(fastRival, 0.0, kTestNominalLapSeconds, kTestLapLengthMeters, kTestSeed) ==
          Catch::Approx(fastRival.startOffsetMeters));

  // A variação entre voltas é pequena: cada volta fica dentro de ±0,5 % do ritmo nominal do rival.
  const double baseLapTime = kTestNominalLapSeconds * fastRival.paceFactor;
  for (int lapIndex = 0; lapIndex < 10; ++lapIndex) {
    const double lapTime = race::paceRivalLapTimeSeconds(fastRival, lapIndex, kTestNominalLapSeconds, kTestSeed);
    REQUIRE(std::fabs(lapTime / baseLapTime - 1.0) <= 0.006);
  }
}

TEST_CASE("a classificação ordena e calcula o intervalo para o carro à frente", "[race-hud]") {
  // Ritmo médio nominal: 4000 m em 80 s = 50 m/s; 90 m de distância viram 1,8 s de intervalo.
  const std::vector<race::RaceEntrant> entrants = {
      entrant("SERRA", 9980.0),
      entrant("YOU", 10000.0, true),
      entrant("PRADO", 10030.0),
      entrant("ALMEIDA", 10120.0),
  };
  const race::RaceClassification classification = race::classifyRaceEntrants(entrants, kTestLapLengthMeters, kTestNominalLapSeconds);
  REQUIRE(classification.entrants.size() == 4);
  REQUIRE(classification.entrants[0].name == "ALMEIDA");
  REQUIRE(classification.entrants[0].position == 1);
  REQUIRE_FALSE(classification.entrants[0].gapToCarAheadSeconds.has_value());
  REQUIRE(classification.entrants[1].name == "PRADO");
  REQUIRE(classification.entrants[1].gapToCarAheadSeconds.value() == Catch::Approx(90.0 / 50.0));
  REQUIRE(classification.playerPosition == 3);
  REQUIRE(classification.playerGapToCarAheadSeconds.value() == Catch::Approx(30.0 / 50.0));
  REQUIRE(classification.entrants[3].name == "SERRA");
  REQUIRE(classification.entrants[3].gapToCarAheadSeconds.value() == Catch::Approx(20.0 / 50.0));

  // Empate de distância: o desempate por nome é determinístico.
  const race::RaceClassification tied =
      race::classifyRaceEntrants({entrant("SERRA", 5000.0), entrant("ALMEIDA", 5000.0)}, kTestLapLengthMeters, kTestNominalLapSeconds);
  REQUIRE(tied.entrants[0].name == "ALMEIDA");
  REQUIRE(tied.playerPosition == 0);
}

TEST_CASE("os entrantes juntam o jogador aos rivais no instante dado", "[race-hud]") {
  const std::array<race::PaceRival, race::kPaceRivalCount> rivals = race::createPaceRivals(kTestSeed);
  const std::vector<race::RaceEntrant> entrants =
      race::raceEntrantsAtElapsedTime(5000.0, rivals, 100.0, kTestNominalLapSeconds, kTestLapLengthMeters, kTestSeed);
  REQUIRE(entrants.size() == 20);
  int playerCount = 0;
  for (const race::RaceEntrant& entry : entrants) {
    if (entry.isPlayer) {
      ++playerCount;
      REQUIRE(entry.name == race::kDefaultRaceHudStrings.youLabel);
      REQUIRE(entry.totalDistanceMeters == Catch::Approx(5000.0));
    }
    REQUIRE_FALSE(containsForbiddenRivalName(entry.name));
  }
  REQUIRE(playerCount == 1);
  const race::RaceClassification classification = race::classifyRaceEntrants(entrants, kTestLapLengthMeters, kTestNominalLapSeconds);
  REQUIRE(classification.entrants.size() == 20);
  REQUIRE(classification.playerPosition >= 1);
  REQUIRE(classification.playerPosition <= 20);
}

TEST_CASE("o combustível consome proporcional a acelerador e giro", "[race-hud]") {
  REQUIRE(race::fuelConsumptionFractionPerSecond(0.0, 6000.0, 6500.0) == Catch::Approx(0.0));
  REQUIRE(race::fuelConsumptionFractionPerSecond(1.0, 0.0, 6500.0) == Catch::Approx(0.0));
  const double fullRate = race::fuelConsumptionFractionPerSecond(1.0, 6500.0, 6500.0);
  REQUIRE(fullRate == Catch::Approx(race::kMaximumFuelFractionPerSecond));
  REQUIRE(race::fuelConsumptionFractionPerSecond(0.5, 6500.0, 6500.0) == Catch::Approx(fullRate * 0.5));
  REQUIRE(race::fuelConsumptionFractionPerSecond(1.0, 3250.0, 6500.0) == Catch::Approx(fullRate * 0.5));

  race::FuelTankModel tank;
  REQUIRE(tank.fractionRemaining() == Catch::Approx(1.0));
  for (int stepIndex = 0; stepIndex < 120; ++stepIndex) {
    tank.consume(1.0, 6000.0, 6500.0, 1.0 / 120.0);
  }
  // Um segundo a fundo drena exatamente a taxa correspondente.
  REQUIRE(tank.fractionRemaining() == Catch::Approx(1.0 - race::fuelConsumptionFractionPerSecond(1.0, 6000.0, 6500.0)));
  tank.consume(1.0, 6500.0, 6500.0, 100000.0);
  REQUIRE(tank.fractionRemaining() == Catch::Approx(0.0));
  REQUIRE(tank.percentRemaining() == Catch::Approx(0.0));
}

TEST_CASE("o delta compara com a melhor volta na mesma distância", "[race-hud]") {
  race::BestLapDeltaTracker tracker;
  // Sem melhor volta, o delta fica oculto.
  tracker.recordSample(100.0, 2.0);
  REQUIRE_FALSE(tracker.deltaSeconds(100.0, 2.0).has_value());

  // Volta de referência: 40 m/s constantes, amostras a cada 25 m.
  for (int sampleIndex = 0; sampleIndex <= 40; ++sampleIndex) {
    const double distanceMeters = static_cast<double>(sampleIndex) * 25.0;
    tracker.recordSample(distanceMeters, distanceMeters / 40.0);
  }
  tracker.completeLap(25.0);
  REQUIRE(tracker.bestLapTimeSeconds().value() == Catch::Approx(25.0));
  REQUIRE(tracker.hasReferenceSamples());

  // Mesma distância, 0,285 s à frente do melhor tempo: delta negativo, como na referência.
  tracker.recordSample(500.0, 500.0 / 40.0 - 0.285);
  REQUIRE(tracker.deltaSeconds(500.0, 500.0 / 40.0 - 0.285).value() == Catch::Approx(-0.285));

  // Interpola entre amostras da melhor volta.
  REQUIRE(tracker.deltaSeconds(512.5, 512.5 / 40.0).value() == Catch::Approx(0.0));

  // Uma volta mais lenta não vira a referência.
  tracker.recordSample(1000.0, 30.0);
  tracker.completeLap(30.0);
  REQUIRE(tracker.bestLapTimeSeconds().value() == Catch::Approx(25.0));
}

TEST_CASE("o modelo térmico aquece com o escorregamento e esfria com o ar", "[race-hud]") {
  REQUIRE(race::tireTemperatureBand(50.0) == race::TireTemperatureBand::Cold);
  REQUIRE(race::tireTemperatureBand(85.0) == race::TireTemperatureBand::Operating);
  REQUIRE(race::tireTemperatureBand(120.0) == race::TireTemperatureBand::Hot);

  race::TireThermalModel thermalModel(25.0);
  REQUIRE_FALSE(thermalModel.areAllTiresInOperatingWindow());

  // Só o dianteiro esquerdo patina: só ele esquenta.
  race::TireThermalInput slidingInput;
  slidingInput.slipSeverityFractionByTire = {1.0, 0.0, 0.0, 0.0};
  slidingInput.speedMetersPerSecond = 0.0;
  slidingInput.ambientTemperatureCelsius = 25.0;
  for (int stepIndex = 0; stepIndex < 120; ++stepIndex) {
    thermalModel.advance(slidingInput, 1.0 / 120.0);
  }
  REQUIRE(thermalModel.temperatureCelsius(race::TirePosition::FrontLeft) > 35.0);
  REQUIRE(thermalModel.temperatureCelsius(race::TirePosition::FrontRight) == Catch::Approx(25.0));

  // Patinando os quatro a 20 m/s por 10 s, os pneus entram na janela de operação.
  race::TireThermalModel warmedModel(25.0);
  race::TireThermalInput rollingInput;
  rollingInput.slipSeverityFractionByTire = {0.8, 0.8, 0.8, 0.8};
  rollingInput.speedMetersPerSecond = 20.0;
  rollingInput.ambientTemperatureCelsius = 25.0;
  for (int stepIndex = 0; stepIndex < 1200; ++stepIndex) {
    warmedModel.advance(rollingInput, 1.0 / 120.0);
  }
  REQUIRE(warmedModel.areAllTiresInOperatingWindow());

  // Sem escorregamento e em velocidade, esfria de volta para perto do ambiente.
  race::TireThermalInput coastingInput;
  coastingInput.slipSeverityFractionByTire = {0.0, 0.0, 0.0, 0.0};
  coastingInput.speedMetersPerSecond = 30.0;
  coastingInput.ambientTemperatureCelsius = 25.0;
  for (int stepIndex = 0; stepIndex < 120 * 60; ++stepIndex) {
    warmedModel.advance(coastingInput, 1.0 / 120.0);
  }
  REQUIRE(warmedModel.temperatureCelsius(race::TirePosition::FrontLeft) < 35.0);

  // A temperatura nunca passa do teto do modelo.
  race::TireThermalModel overheatedModel(25.0);
  for (int stepIndex = 0; stepIndex < 1200; ++stepIndex) {
    overheatedModel.advance(slidingInput, 1.0 / 120.0);
  }
  REQUIRE(overheatedModel.temperatureCelsius(race::TirePosition::FrontLeft) <= race::kTireMaximumCelsius);
}

TEST_CASE("o minimapa projeta o traçado preservando o aspecto e gira para caber", "[race-hud]") {
  const std::vector<race::RaceTrackPoint> squareTrack = {
      {0.0, 0.0},
      {100.0, 0.0},
      {100.0, 100.0},
      {0.0, 100.0},
  };
  const std::vector<race::NormalizedTrackPoint> squareProjection = race::projectTrackPointsToBox(squareTrack, 1.0);
  REQUIRE(squareProjection.size() == 4);
  for (const race::NormalizedTrackPoint& point : squareProjection) {
    REQUIRE(point.x >= 0.0);
    REQUIRE(point.x <= 1.0);
    REQUIRE(point.y >= 0.0);
    REQUIRE(point.y <= 1.0);
  }
  // Quadrado projetado numa caixa quadrada continua quadrado.
  REQUIRE(squareProjection[1].x - squareProjection[0].x == Catch::Approx(std::fabs(squareProjection[2].y - squareProjection[1].y)));

  // Pista alta e estreita numa caixa larga gira até o retângulo envolvente ter o aspecto da caixa:
  // o segmento ocupa a largura e a altura inteiras na escala uniforme (aspecto em pixels = 1,6).
  const std::vector<race::RaceTrackPoint> tallTrack = {
      {0.0, 0.0},
      {10.0, 100.0},
  };
  const std::vector<race::NormalizedTrackPoint> tallProjection = race::projectTrackPointsToBox(tallTrack, 1.6);
  const double wideProjectionWidth = std::fabs(tallProjection[1].x - tallProjection[0].x);
  const double wideProjectionHeight = std::fabs(tallProjection[1].y - tallProjection[0].y);
  REQUIRE(wideProjectionWidth == Catch::Approx(1.0).margin(1e-2));
  REQUIRE(wideProjectionHeight == Catch::Approx(1.0).margin(1e-2));
  REQUIRE(wideProjectionWidth * 1.6 / wideProjectionHeight == Catch::Approx(1.6).margin(1e-2));

  // Fração da volta roda e a tangente acompanha o traçado.
  REQUIRE(race::lapFractionForTotalDistance(-100.0, 400.0) == Catch::Approx(0.75));
  REQUIRE(race::lapFractionForTotalDistance(500.0, 400.0) == Catch::Approx(0.25));
  double tangentAngleRadians = 0.0;
  const race::NormalizedTrackPoint quarterPoint = race::normalizedPointAtLapFraction(squareProjection, 0.25, tangentAngleRadians);
  REQUIRE(quarterPoint.x == Catch::Approx(squareProjection[1].x));
  REQUIRE(quarterPoint.y == Catch::Approx(squareProjection[1].y));
  REQUIRE(race::sectorEndLapFraction(2) == Catch::Approx(2.0 / 3.0));
  REQUIRE(race::sectorEndLapFraction(9) == Catch::Approx(1.0));
}
