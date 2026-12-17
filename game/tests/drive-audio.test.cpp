// Procedural audio (backlog G4): the pure synthesizer's fundamental follows the rpm, the tire squeal grows with
// slip and is silent without it, the master limiter bounds every sample, and the render is deterministic.
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <limits>
#include <numeric>
#include <optional>
#include <vector>

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/audio/drive-audio.hpp"

namespace {

using namespace vehiclecraft;

constexpr double kTestSampleRateHertz = 44100.0;
constexpr std::size_t kBlockSampleCount = 512;

audio::DriveAudioState steadyEngineState(const double revolutionsPerMinute) {
  audio::DriveAudioState state;
  state.revolutionsPerMinute = revolutionsPerMinute;
  state.idleRevolutionsPerMinute = 900.0;
  state.redlineRevolutionsPerMinute = 6500.0;
  state.cylinderCount = 4;
  state.throttleFraction = 1.0;
  state.masterVolumeFraction = 1.0;
  return state;
}

// Renders `sampleCount` samples in fixed-size blocks, so block-size interpolation matches the audio callback.
std::vector<float> renderBlocks(audio::DriveAudioSynthesizer& synthesizer, const audio::DriveAudioState& state,
                                const std::size_t sampleCount) {
  std::vector<float> samples(sampleCount, 0.0F);
  std::vector<float> block(kBlockSampleCount, 0.0F);
  std::size_t renderedCount = 0;
  while (renderedCount < sampleCount) {
    const std::size_t blockCount = std::min(kBlockSampleCount, sampleCount - renderedCount);
    synthesizer.renderSamples(block.data(), blockCount, state);
    std::copy_n(block.begin(), blockCount, samples.begin() + static_cast<std::ptrdiff_t>(renderedCount));
    renderedCount += blockCount;
  }
  return samples;
}

double rootMeanSquareOf(const std::vector<float>& samples) {
  const double sumOfSquares = std::accumulate(samples.begin(), samples.end(), 0.0, [](const double sum, const float sample) {
    const double value = static_cast<double>(sample);
    return sum + value * value;
  });
  return std::sqrt(sumOfSquares / static_cast<double>(samples.size()));
}

double measuredFundamentalHertz(const std::vector<float>& samples) {
  std::size_t upwardCrossings = 0;
  for (std::size_t sampleIndex = 1; sampleIndex < samples.size(); ++sampleIndex) {
    if (samples[sampleIndex - 1] < 0.0F && samples[sampleIndex] >= 0.0F) {
      upwardCrossings += 1;
    }
  }
  const double durationSeconds = static_cast<double>(samples.size()) / kTestSampleRateHertz;
  return static_cast<double>(upwardCrossings) / durationSeconds;
}

} // namespace

TEST_CASE("o áudio procedural acompanha a rotação do motor", "[audio]") {
  constexpr double kWarmUpSeconds = 0.5;
  constexpr double kMeasureSeconds = 1.0;
  for (const double revolutionsPerMinute : {1500.0, 3000.0, 6000.0}) {
    audio::DriveAudioSynthesizer synthesizer(kTestSampleRateHertz, 4);
    const audio::DriveAudioState state = steadyEngineState(revolutionsPerMinute);
    (void)renderBlocks(synthesizer, state, static_cast<std::size_t>(kWarmUpSeconds * kTestSampleRateHertz));
    const std::vector<float> measured = renderBlocks(synthesizer, state, static_cast<std::size_t>(kMeasureSeconds * kTestSampleRateHertz));
    // Four-stroke, four cylinders: firing frequency = rpm/60 · 4/2 (3000 rpm → 100 Hz).
    const double expectedHertz = revolutionsPerMinute / 60.0 * 2.0;
    const double measuredHertz = measuredFundamentalHertz(measured);
    REQUIRE(measuredHertz == Catch::Approx(expectedHertz).epsilon(0.05));
  }
}

TEST_CASE("o chiado cresce com o escorregamento e some sem ele", "[audio]") {
  audio::DriveAudioState rollingState;
  rollingState.speedMetersPerSecond = 25.0;
  rollingState.masterVolumeFraction = 1.0;
  // Engine off (rpm 0) isolates the tire voices, rolling noise included.
  const auto renderWithSlip = [&rollingState](const double slipSeverityFraction) {
    audio::DriveAudioSynthesizer synthesizer(kTestSampleRateHertz, 4);
    audio::DriveAudioState slipState = rollingState;
    slipState.slipSeverityFraction = slipSeverityFraction;
    return rootMeanSquareOf(renderBlocks(synthesizer, slipState, static_cast<std::size_t>(kTestSampleRateHertz)));
  };
  const double withoutSlip = renderWithSlip(0.0);
  const double halfSlip = renderWithSlip(0.5);
  const double fullSlip = renderWithSlip(1.0);
  REQUIRE(halfSlip > withoutSlip);
  REQUIRE(fullSlip > halfSlip);

  // Standing still there is no contact patch to squeal: every sample is exactly zero, slip or not.
  audio::DriveAudioSynthesizer stoppedSynthesizer(kTestSampleRateHertz, 4);
  audio::DriveAudioState stoppedState = rollingState;
  stoppedState.speedMetersPerSecond = 0.0;
  stoppedState.slipSeverityFraction = 1.0;
  const std::vector<float> stoppedSamples =
      renderBlocks(stoppedSynthesizer, stoppedState, static_cast<std::size_t>(0.25 * kTestSampleRateHertz));
  REQUIRE(std::all_of(stoppedSamples.begin(), stoppedSamples.end(), [](const float sample) { return sample == 0.0F; }));
}

TEST_CASE("a síntese não produz NaN, infinito nem pico acima do limitador", "[audio]") {
  audio::DriveAudioSynthesizer synthesizer(kTestSampleRateHertz, 6);
  audio::DriveAudioState extremeState = steadyEngineState(7000.0);
  extremeState.cylinderCount = 6;
  extremeState.speedMetersPerSecond = 60.0;
  extremeState.slipSeverityFraction = 1.0;
  extremeState.brakePressureFraction = 1.0;
  extremeState.isNitroActive = true;
  const std::vector<float> extremeSamples = renderBlocks(synthesizer, extremeState, static_cast<std::size_t>(2.0 * kTestSampleRateHertz));
  for (const float sample : extremeSamples) {
    REQUIRE(std::isfinite(sample));
    REQUIRE(std::fabs(sample) <= 1.0F);
  }

  // Garbage in (a NaN state crossing the thread boundary) must still render finite, bounded samples.
  audio::DriveAudioSynthesizer garbageSynthesizer(kTestSampleRateHertz, 4);
  audio::DriveAudioState garbageState = steadyEngineState(std::numeric_limits<double>::quiet_NaN());
  garbageState.throttleFraction = std::numeric_limits<double>::infinity();
  garbageState.speedMetersPerSecond = -5.0;
  garbageState.slipSeverityFraction = 42.0;
  garbageState.masterVolumeFraction = 9.0;
  const std::vector<float> garbageSamples =
      renderBlocks(garbageSynthesizer, garbageState, static_cast<std::size_t>(0.5 * kTestSampleRateHertz));
  for (const float sample : garbageSamples) {
    REQUIRE(std::isfinite(sample));
    REQUIRE(std::fabs(sample) <= 1.0F);
  }
}

TEST_CASE("a síntese é determinística", "[audio]") {
  const audio::DriveAudioState state = steadyEngineState(4200.0);
  audio::DriveAudioSynthesizer firstSynthesizer(kTestSampleRateHertz, 4);
  audio::DriveAudioSynthesizer secondSynthesizer(kTestSampleRateHertz, 4);
  const std::vector<float> firstSamples = renderBlocks(firstSynthesizer, state, static_cast<std::size_t>(kTestSampleRateHertz));
  const std::vector<float> secondSamples = renderBlocks(secondSynthesizer, state, static_cast<std::size_t>(kTestSampleRateHertz));
  REQUIRE(firstSamples == secondSamples);
}

TEST_CASE("o controlador corta na troca de marcha e no limitador", "[audio]") {
  audio::DriveAudioController controller;
  controller.setMasterVolumeFraction(1.0);
  audio::DriveAudioReading reading;
  reading.revolutionsPerMinute = 3000.0;
  reading.redlineRevolutionsPerMinute = 6500.0;
  reading.isThrottlePressed = true;
  reading.gearIndex = 1;

  // Throttle approaches 1 over repeated updates.
  audio::DriveAudioState state;
  for (int updateIndex = 0; updateIndex < 30; ++updateIndex) {
    state = controller.update(reading, 1.0 / 60.0);
  }
  REQUIRE(state.throttleFraction > 0.9);
  REQUIRE_FALSE(state.isIgnitionCut);

  // A gear change opens a short ignition cut, then it closes again.
  reading.gearIndex = 2;
  state = controller.update(reading, 1.0 / 60.0);
  REQUIRE(state.isIgnitionCut);
  for (int updateIndex = 0; updateIndex < 30; ++updateIndex) {
    state = controller.update(reading, 1.0 / 60.0);
  }
  REQUIRE_FALSE(state.isIgnitionCut);

  // At the redline with the pedal down the limiter cuts in cycles.
  reading.revolutionsPerMinute = 6500.0;
  bool sawLimiterCut = false;
  for (int updateIndex = 0; updateIndex < 60; ++updateIndex) {
    if (controller.update(reading, 1.0 / 60.0).isIgnitionCut) {
      sawLimiterCut = true;
    }
  }
  REQUIRE(sawLimiterCut);
}

TEST_CASE("a leitura deriva do estado de direção", "[audio]") {
  sim::DriveState state;
  state.engineRevolutionsPerMinute = 3000.0;
  state.gripUtilization = 2.0;
  const sim::DriveInput input;
  const audio::DriveAudioReading reading = audio::driveAudioReadingFromState(state, input, std::nullopt, sim::TrackSurfaceKind::Asphalt, 0);
  REQUIRE(reading.revolutionsPerMinute == 3000.0);
  REQUIRE(reading.slipSeverityFraction > 0.5);
  REQUIRE(reading.cylinderCount == audio::kDefaultEngineCylinderCount);

  // The kinematic fallback reports no engine speed; the estimate still gives the car a voice at speed.
  sim::DriveState fallbackState;
  fallbackState.velocityZMetersPerSecond = 25.0;
  const audio::DriveAudioReading fallbackReading =
      audio::driveAudioReadingFromState(fallbackState, input, std::nullopt, sim::TrackSurfaceKind::Grass, 6);
  REQUIRE(fallbackReading.revolutionsPerMinute > 900.0);
  REQUIRE(fallbackReading.surfaceKind == audio::AudioSurfaceKind::Grass);
  REQUIRE(fallbackReading.cylinderCount == 6);
}
