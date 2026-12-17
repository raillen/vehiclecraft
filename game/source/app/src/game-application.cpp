#include "game-application.hpp"

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <iterator>
#include <map>
#include <memory>
#include <random>
#include <set>
#include <span>
#include <string>

#include <RmlUi/Core.h>
#include <SDL3/SDL.h>

#include "benchmark.hpp"
#include "vehiclecraft/audio/drive-audio.hpp"
#include "vehiclecraft/audio/sdl-audio-output.hpp"
#include "vehiclecraft/race/race-consumables.hpp"
#include "vehiclecraft/race/race-format.hpp"
#include "vehiclecraft/race/race-hud-strings.hpp"
#include "vehiclecraft/race/race-minimap.hpp"
#include "vehiclecraft/race/race-state.hpp"
#include "vehiclecraft/render/race-hud-elements.hpp"
#include "vehiclecraft/settings/visual-settings.hpp"
#include "vehiclecraft/sim/math-functions.hpp"

namespace vehiclecraft::app {
namespace {

constexpr uint32_t kWindowWidthPixels = 1280;
constexpr uint32_t kWindowHeightPixels = 720;
constexpr double kMaximumAutopilotSeconds = 300.0;
constexpr double kPauseCaptureDriveSeconds = 1.5;
constexpr int kSettleFramesForStillCaptures = 24;
constexpr uint64_t kRaceSeed = 20261215ULL;
constexpr double kMinimapBoxAspect = 210.0 / 131.0;
// Frações da volta usadas na demonstração do HUD (marcadores nos pontos da referência).
constexpr double kDemoPlayerLapFraction = 0.1508;
constexpr double kDemoSectorLapFraction = 0.653;
constexpr std::array<double, 5> kDemoRivalLapFractions = {0.264, 0.585, 0.116, 0.211, 0.264};
constexpr std::array<uint32_t, 4> kMsaaSampleOptions = {0, 2, 4, 8};
constexpr std::array<uint32_t, 5> kAnisotropyOptions = {1, 2, 4, 8, 16};

class SdlSystemInterface final : public Rml::SystemInterface {
public:
  double GetElapsedTime() override {
    return static_cast<double>(SDL_GetTicks()) / 1000.0;
  }
  void SetClipboardText(const Rml::String& text) override {
    SDL_SetClipboardText(text.c_str());
  }
  void GetClipboardText(Rml::String& text) override {
    char* clipboardText = SDL_GetClipboardText();
    if (clipboardText != nullptr) {
      text = clipboardText;
      SDL_free(clipboardText);
    }
  }
  bool LogMessage(const Rml::Log::Type type, const Rml::String& message) override {
    (void)type;
    std::fprintf(stderr, "[RmlUi] %s\n", message.c_str());
    return true;
  }
};

class ElementEventListener final : public Rml::EventListener {
public:
  ElementEventListener(std::string eventType, std::function<void(Rml::Event&)> handler)
      : eventType_(std::move(eventType)), handler_(std::move(handler)) {}
  void ProcessEvent(Rml::Event& event) override {
    if (event.GetType() == eventType_) {
      handler_(event);
    }
  }

private:
  std::string eventType_;
  std::function<void(Rml::Event&)> handler_;
};

uint32_t nextCycledOption(const std::span<const uint32_t> options, const uint32_t current) {
  const auto found = std::find(options.begin(), options.end(), current);
  if (found == options.end() || found + 1 == options.end()) {
    return options.front();
  }
  return *(found + 1);
}

std::string msaaLabel(const uint32_t sampleCount) {
  return sampleCount == 0 ? "desligado" : std::to_string(sampleCount) + "x";
}

bool visualSettingsEqual(const settings::VisualSettings& left, const settings::VisualSettings& right) {
  return left.isFxaaEnabled == right.isFxaaEnabled && left.msaaSamplesScene == right.msaaSamplesScene &&
         left.msaaSamplesUserInterface == right.msaaSamplesUserInterface && left.anisotropyLevel == right.anisotropyLevel &&
         left.isTemporalAntiAliasingEnabled == right.isTemporalAntiAliasingEnabled && left.isBloomEnabled == right.isBloomEnabled &&
         left.isAmbientOcclusionEnabled == right.isAmbientOcclusionEnabled &&
         left.isHighQualityShadowsEnabled == right.isHighQualityShadowsEnabled && left.isMotionBlurEnabled == right.isMotionBlurEnabled &&
         std::abs(left.motionBlurIntensity - right.motionBlurIntensity) < 0.005;
}

std::optional<settings::VisualQualityPreset> detectVisualPreset(const settings::VisualSettings& settings) {
  for (const auto preset :
       {settings::VisualQualityPreset::Quality, settings::VisualQualityPreset::Balanced, settings::VisualQualityPreset::Performance}) {
    if (visualSettingsEqual(settings, settings::visualSettingsForPreset(preset))) {
      return preset;
    }
  }
  return std::nullopt;
}

settings::VisualQualityPreset nextVisualPreset(const settings::VisualSettings& settings) {
  const auto current = detectVisualPreset(settings);
  if (current == settings::VisualQualityPreset::Quality) {
    return settings::VisualQualityPreset::Balanced;
  }
  if (current == settings::VisualQualityPreset::Balanced) {
    return settings::VisualQualityPreset::Performance;
  }
  return settings::VisualQualityPreset::Quality;
}

std::string visualPresetLabel(const settings::VisualSettings& settings) {
  const auto current = detectVisualPreset(settings);
  if (current == settings::VisualQualityPreset::Quality) {
    return "Perfil: Qualidade";
  }
  if (current == settings::VisualQualityPreset::Balanced) {
    return "Perfil: Equilibrado";
  }
  if (current == settings::VisualQualityPreset::Performance) {
    return "Perfil: Desempenho";
  }
  return "Perfil: Personalizado";
}

double vehicleRearExtentMeters(const world::VehicleDefinition& vehicle) {
  const std::size_t lengthAxis =
      (vehicle.forwardAxis == sim::ForwardAxisKind::PositiveX || vehicle.forwardAxis == sim::ForwardAxisKind::NegativeX) ? 0 : 2;
  const double lengthMeters = vehicle.boundsMaximum[lengthAxis] - vehicle.boundsMinimum[lengthAxis];
  return (std::isfinite(lengthMeters) && lengthMeters > 0.0) ? 0.5 * lengthMeters : 2.35;
}

std::filesystem::path executableDirectory() {
  const char* basePath = SDL_GetBasePath();
  if (basePath != nullptr) {
    return std::filesystem::path(basePath);
  }
  return std::filesystem::current_path();
}

bool containsFile(const std::filesystem::path& directoryPath, const std::string& fileName) {
  return std::filesystem::exists(directoryPath / fileName);
}

std::optional<std::filesystem::path> firstExistingDirectory(const std::vector<std::filesystem::path>& candidates,
                                                            const std::string& requiredFile) {
  const auto found = std::ranges::find_if(
      candidates, [&requiredFile](const std::filesystem::path& candidate) { return containsFile(candidate, requiredFile); });
  return found == candidates.end() ? std::nullopt : std::optional<std::filesystem::path>{*found};
}

std::filesystem::path findGeneratedDirectory() {
  std::vector<std::filesystem::path> candidates;
  if (const char* environmentPath = std::getenv("VEHICLECRAFT_GAME_ASSETS")) {
    candidates.emplace_back(environmentPath);
  }
  const std::filesystem::path exeDir = executableDirectory();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  candidates.push_back(exeDir / "assets" / "generated");
  candidates.push_back(exeDir / "assets");
  candidates.push_back(currentDir / "game" / "assets" / "generated");
  candidates.push_back(currentDir / "game" / "build" / "assets" / "generated");
  candidates.push_back(currentDir / "assets" / "generated");
  const auto found =
      std::ranges::find_if(candidates, [](const std::filesystem::path& candidate) { return containsFile(candidate, "circuit.json"); });
  return found == candidates.end() ? exeDir / "assets" / "generated" : *found;
}

std::filesystem::path findDocumentsDirectory() {
  const std::filesystem::path exeDir = executableDirectory();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  const std::vector<std::filesystem::path> candidates{exeDir / "assets" / "documents", currentDir / "game" / "assets" / "documents",
                                                      currentDir / "game" / "build" / "assets" / "documents"};
  return firstExistingDirectory(candidates, "start.rml").value_or(candidates.front());
}

std::filesystem::path findFontsDirectory() {
  const std::filesystem::path exeDir = executableDirectory();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  const std::vector<std::filesystem::path> candidates{exeDir / "assets" / "fonts", currentDir / "game" / "assets" / "fonts",
                                                      currentDir / "game" / "build" / "assets" / "fonts"};
  return firstExistingDirectory(candidates, "Roboto-Medium.ttf").value_or(candidates.front());
}

std::filesystem::path findMaterialsDirectory() {
  const std::filesystem::path exeDir = executableDirectory();
  const std::filesystem::path currentDir = std::filesystem::current_path();
  const std::vector<std::filesystem::path> candidates{exeDir / "materials", currentDir / "game" / "build" / "materials"};
  return firstExistingDirectory(candidates, "lit-textured.filamat").value_or(candidates.front());
}

Rml::Input::KeyIdentifier rmlKeyForScancode(const SDL_Scancode scancode) {
  switch (scancode) {
  case SDL_SCANCODE_RETURN:
  case SDL_SCANCODE_KP_ENTER:
    return Rml::Input::KI_RETURN;
  case SDL_SCANCODE_ESCAPE:
    return Rml::Input::KI_ESCAPE;
  case SDL_SCANCODE_SPACE:
    return Rml::Input::KI_SPACE;
  case SDL_SCANCODE_TAB:
    return Rml::Input::KI_TAB;
  case SDL_SCANCODE_LEFT:
    return Rml::Input::KI_LEFT;
  case SDL_SCANCODE_RIGHT:
    return Rml::Input::KI_RIGHT;
  case SDL_SCANCODE_UP:
    return Rml::Input::KI_UP;
  case SDL_SCANCODE_DOWN:
    return Rml::Input::KI_DOWN;
  case SDL_SCANCODE_LSHIFT:
  case SDL_SCANCODE_RSHIFT:
    return scancode == SDL_SCANCODE_LSHIFT ? Rml::Input::KI_LSHIFT : Rml::Input::KI_RSHIFT;
  default:
    return Rml::Input::KI_UNKNOWN;
  }
}

int rmlMouseButtonIndex(const uint8_t sdlButton) {
  switch (sdlButton) {
  case SDL_BUTTON_LEFT:
    return 0;
  case SDL_BUTTON_RIGHT:
    return 1;
  case SDL_BUTTON_MIDDLE:
    return 2;
  default:
    return 0;
  }
}

enum class ScreenKind { Menu, Drive, Paused, Settings };

// Just-in-time pacing for the interactive loop: estimates the vsync phase from FrameInfo samples
// (median of the last N phases modulo the display period) and keeps the rolling p95 of
// latch→GPU-complete work. The caller wakes at nextVsync − (budget + margin), then latches input
// and submits, so the frame presents at that vsync instead of waiting out a refresh. A missed
// vsync grows the margin; 60 consecutive good frames shrink it slowly. The caller enforces the
// one-frame-in-flight bound with flushAndWait; this tracker only decides when to wake.
struct FramePacingTracker {
  static constexpr std::size_t kPhaseSampleCapacity = 32;
  static constexpr std::size_t kWorkSampleCapacity = 120;
  static constexpr double kInitialMarginMilliseconds = 2.0;
  static constexpr double kMaximumMarginMilliseconds = 6.0;
  static constexpr double kMinimumMarginMilliseconds = 1.0;
  static constexpr double kMissedVsyncMarginIncreaseMilliseconds = 0.5;
  static constexpr double kGoodFrameMarginDecreaseMilliseconds = 0.1;
  static constexpr int kGoodFramesBeforeMarginDecrease = 60;
  static constexpr double kInitialWorkBudgetMilliseconds = 8.0;
  static constexpr std::size_t kMinimumWorkSamplesForBudget = 10;

  [[nodiscard]] bool hasPhaseEstimate() const {
    return phaseSampleCount_ >= 4;
  }
  [[nodiscard]] double marginMilliseconds() const {
    return marginMilliseconds_;
  }
  [[nodiscard]] uint64_t missedVsyncCount() const {
    return missedVsyncCount_;
  }
  [[nodiscard]] double workBudgetMilliseconds() const {
    if (workSampleCount_ < kMinimumWorkSamplesForBudget) {
      return kInitialWorkBudgetMilliseconds;
    }
    return percentileOf(workSamplesMilliseconds_.data(), workSampleCount_, 95.0);
  }
  [[nodiscard]] double phaseErrorMedianMilliseconds() const {
    return percentileOf(phaseErrorSamplesMilliseconds_.data(), phaseErrorSampleCount_, 50.0);
  }
  [[nodiscard]] double phaseErrorMaximumMilliseconds() const {
    return percentileOf(phaseErrorSamplesMilliseconds_.data(), phaseErrorSampleCount_, 100.0);
  }

  void observeLatestTimings(const std::vector<render::FrameTimingSnapshot>& timings, const uint64_t counterNow,
                            const int64_t steadyNowNanoseconds, const uint64_t periodCounters, const double performanceFrequency) {
    const render::FrameTimingSnapshot* latestTiming = nullptr;
    for (const render::FrameTimingSnapshot& timing : timings) {
      if (timing.vsyncNanoseconds >= 0 && (latestTiming == nullptr || timing.beginFrameNanoseconds > latestTiming->beginFrameNanoseconds)) {
        // Escolhe o quadro mais recente com carimbo de vsync; guardar o ponteiro do elemento é direto aqui.
        // cppcheck-suppress useStlAlgorithm
        latestTiming = &timing;
      }
    }
    if (latestTiming != nullptr && (!hasObservedFrameIdentifier_ || latestTiming->frameIdentifier != lastObservedFrameIdentifier_)) {
      hasObservedFrameIdentifier_ = true;
      lastObservedFrameIdentifier_ = latestTiming->frameIdentifier;
      const int64_t counterAtVsync =
          static_cast<int64_t>(counterNow) -
          static_cast<int64_t>(
              std::llround(static_cast<double>(steadyNowNanoseconds - latestTiming->vsyncNanoseconds) * performanceFrequency / 1.0e9));
      const int64_t period = static_cast<int64_t>(periodCounters);
      int64_t phaseCounter = counterAtVsync % period;
      if (phaseCounter < 0) {
        phaseCounter += period;
      }
      lastPhaseSampleCounter_ = phaseCounter;
      phaseSamples_[phaseSampleNextIndex_] = phaseCounter;
      phaseSampleNextIndex_ = (phaseSampleNextIndex_ + 1) % kPhaseSampleCapacity;
      if (phaseSampleCount_ < kPhaseSampleCapacity) {
        phaseSampleCount_ += 1;
      }
      const int64_t medianPhase = medianPhaseCounter(period);
      int64_t errorCounters = phaseCounter >= medianPhase ? phaseCounter - medianPhase : medianPhase - phaseCounter;
      errorCounters = std::min(errorCounters, period - errorCounters);
      phaseErrorSamplesMilliseconds_[phaseErrorNextIndex_] = static_cast<double>(errorCounters) / performanceFrequency * 1000.0;
      phaseErrorNextIndex_ = (phaseErrorNextIndex_ + 1) % kWorkSampleCapacity;
      if (phaseErrorSampleCount_ < kWorkSampleCapacity) {
        phaseErrorSampleCount_ += 1;
      }
    }
    observePendingGpuCompletion(timings, performanceFrequency);
  }

  [[nodiscard]] uint64_t wakeCounterForNextFrame(const uint64_t counterNow, const uint64_t periodCounters,
                                                 const double performanceFrequency, uint64_t& targetVsyncCounterOut) const {
    const double budgetMilliseconds = workBudgetMilliseconds() + marginMilliseconds_;
    const uint64_t budgetCounters = static_cast<uint64_t>(std::llround(budgetMilliseconds / 1000.0 * performanceFrequency));
    const int64_t period = static_cast<int64_t>(periodCounters);
    const int64_t medianPhase = medianPhaseCounter(period);
    const int64_t currentPhase = static_cast<int64_t>(counterNow % periodCounters);
    const int64_t countersToNextVsync = (medianPhase - currentPhase + period) % period;
    uint64_t nextVsyncCounter = counterNow + static_cast<uint64_t>(countersToNextVsync);
    while (nextVsyncCounter < counterNow + budgetCounters) {
      nextVsyncCounter += periodCounters;
    }
    targetVsyncCounterOut = nextVsyncCounter;
    return nextVsyncCounter - budgetCounters;
  }

  void observeSubmittedFrame(const uint64_t targetVsyncCounter, const uint64_t latchCounter, const uint64_t submitReturnCounter,
                             const int64_t latchSteadyNanoseconds) {
    // GPU-completion stamps stay PENDING for several frames on this backend, so pendings queue
    // instead of overwriting each other; the oldest is dropped only if the queue ever fills.
    if (pendingFrameCount_ == pendingFrames_.size()) {
      for (std::size_t index = 1; index < pendingFrameCount_; ++index) {
        pendingFrames_[index - 1] = pendingFrames_[index];
      }
      pendingFrameCount_ -= 1;
    }
    pendingFrames_[pendingFrameCount_] = PendingFrame{targetVsyncCounter, latchCounter, submitReturnCounter, latchSteadyNanoseconds};
    pendingFrameCount_ += 1;
  }

  void observeSkippedFrame() {
    registerMissedVsync();
  }

private:
  static double percentileOf(const double* samples, const std::size_t count, const double percentile) {
    if (count == 0) {
      return -1.0;
    }
    std::array<double, kWorkSampleCapacity> sortedSamples{};
    std::copy(samples, samples + count, sortedSamples.begin());
    std::sort(sortedSamples.begin(), sortedSamples.begin() + static_cast<std::ptrdiff_t>(count));
    std::size_t percentileIndex = 0;
    if (percentile > 0.0) {
      percentileIndex = static_cast<std::size_t>(std::ceil(percentile / 100.0 * static_cast<double>(count))) - 1;
    }
    if (percentileIndex >= count) {
      percentileIndex = count - 1;
    }
    return sortedSamples[percentileIndex];
  }

  // Median of the phase ring, unwrapped around the newest sample so a cluster straddling the
  // modulo boundary still medians correctly.
  [[nodiscard]] int64_t medianPhaseCounter(const int64_t period) const {
    if (phaseSampleCount_ == 0) {
      return 0;
    }
    std::array<int64_t, kPhaseSampleCapacity> unwrappedSamples{};
    for (std::size_t index = 0; index < phaseSampleCount_; ++index) {
      int64_t delta = phaseSamples_[index] - lastPhaseSampleCounter_;
      if (delta > period / 2) {
        delta -= period;
      } else if (delta < -period / 2) {
        delta += period;
      }
      unwrappedSamples[index] = lastPhaseSampleCounter_ + delta;
    }
    std::sort(unwrappedSamples.begin(), unwrappedSamples.begin() + static_cast<std::ptrdiff_t>(phaseSampleCount_));
    const int64_t medianUnwrapped = unwrappedSamples[phaseSampleCount_ / 2];
    int64_t medianPhase = medianUnwrapped % period;
    if (medianPhase < 0) {
      medianPhase += period;
    }
    return medianPhase;
  }

  void observePendingGpuCompletion(const std::vector<render::FrameTimingSnapshot>& timings, const double performanceFrequency) {
    for (std::size_t pendingIndex = 0; pendingIndex < pendingFrameCount_;) {
      const PendingFrame pendingFrame = pendingFrames_[pendingIndex];
      const render::FrameTimingSnapshot* submissionTiming = nullptr;
      for (const render::FrameTimingSnapshot& timing : timings) {
        if (timing.beginFrameNanoseconds >= pendingFrame.latchSteadyNanoseconds &&
            (submissionTiming == nullptr || timing.beginFrameNanoseconds < submissionTiming->beginFrameNanoseconds)) {
          // Escolhe o primeiro quadro posterior ao latch; guardar o ponteiro do elemento é direto aqui.
          // cppcheck-suppress useStlAlgorithm
          submissionTiming = &timing;
        }
      }
      if (submissionTiming == nullptr || submissionTiming->gpuFrameCompleteNanoseconds < 0) {
        pendingIndex += 1;
        continue;
      }
      // Prefer the backend's own endFrame stamp; when it is INVALID on this backend, reconstruct
      // the submission instant from the latch stamp plus the observed latch→submit counter span.
      const int64_t submissionSteadyNanoseconds =
          submissionTiming->endFrameNanoseconds >= 0
              ? submissionTiming->endFrameNanoseconds
              : pendingFrame.latchSteadyNanoseconds +
                    static_cast<int64_t>(std::llround(static_cast<double>(pendingFrame.submitReturnCounter - pendingFrame.latchCounter) *
                                                      1.0e9 / performanceFrequency));
      const int64_t gpuLagNanoseconds = submissionTiming->gpuFrameCompleteNanoseconds - submissionSteadyNanoseconds;
      if (gpuLagNanoseconds < 0) {
        pendingIndex += 1;
        continue;
      }
      const double latchToSubmitMilliseconds =
          static_cast<double>(pendingFrame.submitReturnCounter - pendingFrame.latchCounter) / performanceFrequency * 1000.0;
      workSamplesMilliseconds_[workSampleNextIndex_] = latchToSubmitMilliseconds + static_cast<double>(gpuLagNanoseconds) / 1.0e6;
      workSampleNextIndex_ = (workSampleNextIndex_ + 1) % kWorkSampleCapacity;
      if (workSampleCount_ < kWorkSampleCapacity) {
        workSampleCount_ += 1;
      }
      const uint64_t gpuReadyCounter =
          pendingFrame.submitReturnCounter +
          static_cast<uint64_t>(std::llround(static_cast<double>(gpuLagNanoseconds) * performanceFrequency / 1.0e9));
      if (gpuReadyCounter > pendingFrame.targetVsyncCounter) {
        registerMissedVsync();
      } else {
        goodFrameStreak_ += 1;
        if (goodFrameStreak_ >= kGoodFramesBeforeMarginDecrease) {
          marginMilliseconds_ = std::max(kMinimumMarginMilliseconds, marginMilliseconds_ - kGoodFrameMarginDecreaseMilliseconds);
          goodFrameStreak_ = 0;
        }
      }
      for (std::size_t index = pendingIndex + 1; index < pendingFrameCount_; ++index) {
        pendingFrames_[index - 1] = pendingFrames_[index];
      }
      pendingFrameCount_ -= 1;
      // The next pending frame shifted into this slot; do not advance the index.
    }
  }

  void registerMissedVsync() {
    missedVsyncCount_ += 1;
    marginMilliseconds_ = std::min(kMaximumMarginMilliseconds, marginMilliseconds_ + kMissedVsyncMarginIncreaseMilliseconds);
    goodFrameStreak_ = 0;
  }

  std::array<int64_t, kPhaseSampleCapacity> phaseSamples_{};
  std::size_t phaseSampleCount_ = 0;
  std::size_t phaseSampleNextIndex_ = 0;
  int64_t lastPhaseSampleCounter_ = 0;
  std::array<double, kWorkSampleCapacity> phaseErrorSamplesMilliseconds_{};
  std::size_t phaseErrorSampleCount_ = 0;
  std::size_t phaseErrorNextIndex_ = 0;
  std::array<double, kWorkSampleCapacity> workSamplesMilliseconds_{};
  std::size_t workSampleCount_ = 0;
  std::size_t workSampleNextIndex_ = 0;
  double marginMilliseconds_ = kInitialMarginMilliseconds;
  int goodFrameStreak_ = 0;
  uint64_t missedVsyncCount_ = 0;
  bool hasObservedFrameIdentifier_ = false;
  uint32_t lastObservedFrameIdentifier_ = 0;
  struct PendingFrame {
    uint64_t targetVsyncCounter = 0;
    uint64_t latchCounter = 0;
    uint64_t submitReturnCounter = 0;
    int64_t latchSteadyNanoseconds = 0;
  };
  std::array<PendingFrame, 4> pendingFrames_{};
  std::size_t pendingFrameCount_ = 0;
};

class GameApplication {
public:
  explicit GameApplication(const CommandLineOptions& options) : options_(options) {}

  int run() {
    if (!initializeWindowAndUi()) {
      return 1;
    }
    const int exitCode = isHeadless_ ? runHeadlessLoop() : runInteractiveLoop();
    shutdown();
    return exitCode;
  }

private:
  bool isHeadless() const {
    return options_.captureFilePath.has_value() || options_.isAutopilotEnabled || options_.isBenchmarkEnabled;
  }

  std::vector<race::NormalizedTrackPoint> buildMinimapTrace() const {
    std::vector<race::RaceTrackPoint> points;
    points.reserve(circuit_->centerline.size());
    std::transform(circuit_->centerline.begin(), circuit_->centerline.end(), std::back_inserter(points),
                   [](const sim::TrackPoint& sample) { return race::RaceTrackPoint{sample.xMeters, sample.zMeters}; });
    return race::projectTrackPointsToBox(points, kMinimapBoxAspect);
  }

  bool initializeWindowAndUi() {
    // X11 only: this Filament build creates its Vulkan surface via Xlib (a Wayland wl_surface
    // pointer aborts in vkCreateXlibSurfaceKHR — measured 2026-12-15), so the SDL window must be
    // an X11 window even under Wayland/XWayland sessions.
    SDL_SetHint(SDL_HINT_VIDEO_DRIVER, "x11");
    // Headless stays out of the video subsystem: an initialized X11 video driver makes the OpenGL backend
    // attach to a window drawable instead of a surfaceless context, and offscreen readbacks come back empty.
    const uint32_t sdlInitFlags =
        isHeadless() ? (SDL_INIT_EVENTS | SDL_INIT_GAMEPAD) : (SDL_INIT_VIDEO | SDL_INIT_GAMEPAD | SDL_INIT_EVENTS);
    if (!SDL_Init(sdlInitFlags)) {
      std::fprintf(stderr, "Não foi possível iniciar o SDL: %s\n", SDL_GetError());
      return false;
    }
    generatedDirectory_ = findGeneratedDirectory();
    documentsDirectory_ = findDocumentsDirectory();
    fontsDirectory_ = findFontsDirectory();
    materialsDirectory_ = findMaterialsDirectory();

    auto circuitResult = world::loadCircuitContractFile(generatedDirectory_ / "circuit.json");
    if (!circuitResult) {
      std::fprintf(stderr,
                   "Circuito inválido (%s em %s): %s\nRode `npm run game:assets` para exportar os "
                   "arquivos do jogo.\n",
                   world::contractErrorKindName(circuitResult.error().kind), circuitResult.error().path.c_str(),
                   circuitResult.error().message.c_str());
      return false;
    }
    circuit_ = std::make_shared<const world::CircuitDefinition>(std::move(*circuitResult));
    if (!discoverVehicles()) {
      return false;
    }

    windowWidthPixels_ = options_.windowSizePixels ? options_.windowSizePixels->first : static_cast<int>(kWindowWidthPixels);
    windowHeightPixels_ = options_.windowSizePixels ? options_.windowSizePixels->second : static_cast<int>(kWindowHeightPixels);
    int64_t x11WindowNumber = 0;
    if (!isHeadless()) {
      window_ = SDL_CreateWindow("VehicleCraft — Dirigir", windowWidthPixels_, windowHeightPixels_, SDL_WINDOW_RESIZABLE);
      if (window_ == nullptr) {
        std::fprintf(stderr, "Não foi possível criar a janela: %s\n", SDL_GetError());
        return false;
      }
      const SDL_PropertiesID windowProperties = SDL_GetWindowProperties(window_);
      x11WindowNumber = SDL_GetNumberProperty(windowProperties, SDL_PROP_WINDOW_X11_WINDOW_NUMBER, 0);
      if (x11WindowNumber == 0) {
        std::fprintf(stderr, "A janela SDL não expôs um número de janela X11 (a sessão precisa do driver X11).\n");
        return false;
      }
    }
    if (window_ != nullptr) {
      SDL_GetWindowSize(window_, &windowWidthPixels_, &windowHeightPixels_);
    }
    minimapTrace_ = buildMinimapTrace();
    render::RenderEngineOptions engineOptions;
    engineOptions.backend =
        options_.backend == GraphicsBackendChoice::Vulkan ? render::GraphicsBackendKind::Vulkan : render::GraphicsBackendKind::OpenGL;
    engineOptions.widthPixels = static_cast<uint32_t>(windowWidthPixels_);
    engineOptions.heightPixels = static_cast<uint32_t>(windowHeightPixels_);
    // Headless captures use an offscreen swap chain: a hidden native window may never present, which stalls the frame queue.
    engineOptions.nativeWindowHandle = isHeadless() ? 0 : static_cast<uintptr_t>(x11WindowNumber);
    engineOptions.materialsDirectory = materialsDirectory_;
    engineOptions.featureLevel = options_.featureLevel;
    auto engineResult = render::RenderEngine::create(engineOptions);
    if (!engineResult) {
      std::fprintf(stderr, "Motor gráfico: %s\n", engineResult.error().c_str());
      return false;
    }
    renderEngine_ = std::move(*engineResult);
    renderEngine_->setCircuitScene(*circuit_);
    if (options_.isRaceHudDemoEnabled) {
      renderEngine_->setClearColor(0x16 / 255.0F, 0x19 / 255.0F, 0x1E / 255.0F, 1.0F);
      renderEngine_->setSceneRenderingEnabled(false);
    }
    visualSettingsFilePath_ = settings::defaultVisualSettingsFilePath();
    if (std::error_code existsError; std::filesystem::exists(visualSettingsFilePath_, existsError)) {
      if (auto loadedSettings = settings::loadVisualSettingsFile(visualSettingsFilePath_); loadedSettings) {
        visualSettings_ = *loadedSettings;
      } else {
        std::fprintf(stderr, "Configurações visuais ignoradas: %s\n", loadedSettings.error().c_str());
      }
    }
    renderEngine_->applyVisualSettings(visualSettings_);

    // Initial car/style selection (CLI wins, then the first exported car).
    selectedStyle_ = options_.drivingStyle.value_or(sim::DrivingStyleKind::Arcade);
    selectedCarIndex_ = 0;
    if (options_.carIdentifier.has_value()) {
      bool foundCar = false;
      for (std::size_t index = 0; index < vehicleChoices_.size(); ++index) {
        if (vehicleChoices_[index].identifier == *options_.carIdentifier) {
          selectedCarIndex_ = index;
          foundCar = true;
          break;
        }
      }
      if (!foundCar) {
        std::fprintf(stderr, "Carro `%s` não existe. Disponíveis:", options_.carIdentifier->c_str());
        for (const VehicleChoice& choice : vehicleChoices_) {
          std::fprintf(stderr, " %s", choice.identifier.c_str());
        }
        std::fprintf(stderr, "\n");
        return false;
      }
    }
    if (!createSessionForSelectedCar()) {
      return false;
    }

    systemInterface_ = std::make_unique<SdlSystemInterface>();
    Rml::SetSystemInterface(systemInterface_.get());
    Rml::SetRenderInterface(&renderEngine_->userInterfaceRenderer());
    if (!Rml::Initialise()) {
      std::fprintf(stderr, "Não foi possível iniciar o RmlUi.\n");
      return false;
    }
    isRmlUiInitialized_ = true;
    const std::filesystem::path regularFontPath = fontsDirectory_ / "Roboto-Regular.ttf";
    const std::filesystem::path mediumFontPath = fontsDirectory_ / "Roboto-Medium.ttf";
    // FontWeight aceita qualquer valor entre 1 e 1000; a enumeração só nomeia 400 e 700.
    const auto weightFromNumber = [](const std::uint16_t number) { return static_cast<Rml::Style::FontWeight>(number); };
    if (!Rml::LoadFontFace(regularFontPath.string(), false, weightFromNumber(400)) ||
        !Rml::LoadFontFace(mediumFontPath.string(), false, weightFromNumber(500))) {
      std::fprintf(stderr, "Não foi possível carregar as fontes em %s\n", fontsDirectory_.string().c_str());
      return false;
    }
    render::registerRaceHudElements();
    context_ = Rml::CreateContext("main", Rml::Vector2i{windowWidthPixels_, windowHeightPixels_});
    if (context_ == nullptr) {
      std::fprintf(stderr, "Não foi possível criar o contexto do RmlUi.\n");
      return false;
    }
    context_->SetDensityIndependentPixelRatio(static_cast<float>(windowHeightPixels_) / 1125.0F);
    startDocument_ = context_->LoadDocument((documentsDirectory_ / "start.rml").string());
    hudDocument_ = context_->LoadDocument((documentsDirectory_ / "race-hud.rml").string());
    pauseDocument_ = context_->LoadDocument((documentsDirectory_ / "pause.rml").string());
    settingsDocument_ = context_->LoadDocument((documentsDirectory_ / "settings.rml").string());
    if (startDocument_ == nullptr || hudDocument_ == nullptr || pauseDocument_ == nullptr || settingsDocument_ == nullptr) {
      std::fprintf(stderr, "Não foi possível carregar os documentos em %s\n", documentsDirectory_.string().c_str());
      return false;
    }
    isHeadless_ = isHeadless();
    buildStartScreenButtons();
    attachButtonListeners();
    if (isHeadless_ && options_.captureScreen == CaptureScreenKind::Menu) {
      screenKind_ = ScreenKind::Menu;
    } else if (isHeadless_ && options_.captureScreen == CaptureScreenKind::Settings) {
      screenKind_ = ScreenKind::Settings;
      screenBeforeSettings_ = ScreenKind::Menu;
    } else if (isHeadless_) {
      screenKind_ = ScreenKind::Drive;
    } else {
      screenKind_ = ScreenKind::Menu;
    }
    applyScreenVisibility();
    refreshSettingsControls();
    refreshSelectionStyles();
    platformServices_ = std::make_unique<platform::StubPlatformServices>();
    if (!options_.isMuted) {
      audioOutput_ = std::make_unique<audio::SdlAudioOutput>(44100.0, audio::kDefaultEngineCylinderCount);
      std::string audioErrorMessage;
      if (!audioOutput_->open(audioErrorMessage)) {
        // No audio device (headless/CI) must not stop the game: warn once and drive on in silence.
        std::fprintf(stderr, "Áudio indisponível (%s): o jogo segue sem som. `--mute` dispensa este aviso.\n", audioErrorMessage.c_str());
        audioOutput_.reset();
      }
    }
    return true;
  }

  bool discoverVehicles() {
    std::error_code directoryError;
    for (const std::filesystem::directory_entry& entry : std::filesystem::directory_iterator(generatedDirectory_, directoryError)) {
      const std::string fileName = entry.path().filename().string();
      if (entry.path().extension() != ".json" || fileName.size() < 13 || fileName.substr(fileName.size() - 13) != ".vehicle.json") {
        continue;
      }
      auto vehicleResult = world::loadVehicleContractFile(entry.path());
      if (!vehicleResult) {
        std::fprintf(stderr, "Veículo inválido em %s (%s em %s): %s\n", entry.path().string().c_str(),
                     world::contractErrorKindName(vehicleResult.error().kind), vehicleResult.error().path.c_str(),
                     vehicleResult.error().message.c_str());
        return false;
      }
      vehicleChoices_.push_back(VehicleChoice{vehicleResult->identifier, vehicleResult->displayName, entry.path()});
    }
    std::sort(vehicleChoices_.begin(), vehicleChoices_.end(),
              [](const VehicleChoice& first, const VehicleChoice& second) { return first.identifier < second.identifier; });
    if (vehicleChoices_.empty()) {
      std::fprintf(stderr, "Nenhum carro exportado em %s. Rode `npm run game:assets`.\n", generatedDirectory_.string().c_str());
      return false;
    }
    return true;
  }

  bool createSessionForSelectedCar() {
    const VehicleChoice& choice = vehicleChoices_[selectedCarIndex_];
    auto vehicleResult = world::loadVehicleContractFile(choice.contractFilePath);
    if (!vehicleResult) {
      std::fprintf(stderr, "Veículo inválido: %s\n", vehicleResult.error().message.c_str());
      return false;
    }
    const std::filesystem::path glbPath = generatedDirectory_ / vehicleResult->glbFileName;
    auto loadResult = renderEngine_->loadCarFromGlbFile(glbPath);
    if (!loadResult) {
      std::fprintf(stderr, "Não foi possível carregar o carro %s: %s\n", choice.identifier.c_str(), loadResult.error().c_str());
      return false;
    }
    auto vehicleDefinition = std::make_unique<world::VehicleDefinition>(std::move(*vehicleResult));
    session_ = std::make_unique<session::DrivingSession>(std::move(vehicleDefinition), circuit_, selectedStyle_);
    cameraMode_ = options_.cameraMode.value_or(sim::CameraMode::Chase);
    return true;
  }

  void buildStartScreenButtons() {
    Rml::Element* optionsElement = startDocument_->GetElementById("car-options");
    if (optionsElement == nullptr) {
      return;
    }
    std::string buttonsRml;
    for (std::size_t index = 0; index < vehicleChoices_.size(); ++index) {
      buttonsRml +=
          "<button id=\"car-" + std::to_string(index) + "\" class=\"car-option\">" + vehicleChoices_[index].displayName + "</button>";
    }
    optionsElement->SetInnerRML(buttonsRml);
  }

  void attachElementListener(const char* elementId, Rml::ElementDocument* document, const char* eventType,
                             std::function<void(Rml::Event&)> handler) {
    Rml::Element* element = document->GetElementById(elementId);
    if (element != nullptr) {
      eventListeners_.push_back(std::make_unique<ElementEventListener>(eventType, std::move(handler)));
      element->AddEventListener(eventType, eventListeners_.back().get());
    }
  }

  void attachButtonListener(const char* elementId, Rml::ElementDocument* document) {
    attachElementListener(elementId, document, "click", [this](Rml::Event& event) { onButtonClicked(event.GetCurrentElement()->GetId()); });
  }

  void attachButtonListeners() {
    for (std::size_t index = 0; index < vehicleChoices_.size(); ++index) {
      attachButtonListener(("car-" + std::to_string(index)).c_str(), startDocument_);
    }
    attachButtonListener("style-arcade", startDocument_);
    attachButtonListener("style-simcade", startDocument_);
    attachButtonListener("drive-start", startDocument_);
    attachButtonListener("menu-settings", startDocument_);
    attachButtonListener("app-quit", startDocument_);
    attachButtonListener("pause-resume", pauseDocument_);
    attachButtonListener("pause-restart", pauseDocument_);
    attachButtonListener("pause-gearbox-mode", pauseDocument_);
    attachButtonListener("pause-traction-control", pauseDocument_);
    attachButtonListener("pause-stability-control", pauseDocument_);
    attachButtonListener("pause-antilock-braking", pauseDocument_);
    attachButtonListener("pause-settings", pauseDocument_);
    attachButtonListener("pause-change-car", pauseDocument_);
    attachButtonListener("pause-quit", pauseDocument_);
    attachButtonListener("settings-preset", settingsDocument_);
    attachButtonListener("settings-fxaa", settingsDocument_);
    attachButtonListener("settings-msaa-3d", settingsDocument_);
    attachButtonListener("settings-msaa-ui", settingsDocument_);
    attachButtonListener("settings-anisotropy", settingsDocument_);
    attachButtonListener("settings-taa", settingsDocument_);
    attachButtonListener("settings-bloom", settingsDocument_);
    attachButtonListener("settings-ao", settingsDocument_);
    attachButtonListener("settings-shadows", settingsDocument_);
    attachButtonListener("settings-motion-blur", settingsDocument_);
    attachButtonListener("settings-back", settingsDocument_);
    attachElementListener("settings-motion-blur-intensity", settingsDocument_, "change", [this](Rml::Event& event) {
      visualSettings_.motionBlurIntensity = static_cast<double>(event.GetParameter<float>("value", 0.0F)) / 100.0;
      applyVisualSettingsChange();
    });
  }

  void onButtonClicked(const std::string& elementId) {
    if (elementId.rfind("car-", 0) == 0) {
      const int newIndex = std::stoi(elementId.substr(4));
      if (newIndex != static_cast<int>(selectedCarIndex_)) {
        selectedCarIndex_ = static_cast<std::size_t>(newIndex);
        if (!createSessionForSelectedCar()) {
          std::fprintf(stderr, "Não foi possível trocar o carro.\n");
        }
        hudIdentityStale_ = true;
      }
      refreshSelectionStyles();
      return;
    }
    if (elementId == "style-arcade") {
      selectedStyle_ = sim::DrivingStyleKind::Arcade;
      if (session_ != nullptr) {
        session_->setDrivingStyle(selectedStyle_);
      }
      refreshSelectionStyles();
    } else if (elementId == "style-simcade") {
      selectedStyle_ = sim::DrivingStyleKind::Simcade;
      if (session_ != nullptr) {
        session_->setDrivingStyle(selectedStyle_);
      }
      refreshSelectionStyles();
    } else if (elementId == "drive-start") {
      startDriving();
    } else if (elementId == "app-quit" || elementId == "pause-quit") {
      shouldQuit_ = true;
    } else if (elementId == "pause-resume") {
      resumeDriving();
    } else if (elementId == "pause-gearbox-mode" || elementId == "pause-traction-control" || elementId == "pause-stability-control" ||
               elementId == "pause-antilock-braking") {
      if (session_ != nullptr) {
        sim::DrivingAssists assists = session_->drivingAssists();
        if (elementId == "pause-gearbox-mode") {
          assists.isManualGearboxEnabled = !assists.isManualGearboxEnabled;
        } else if (elementId == "pause-traction-control") {
          assists.isTractionControlEnabled = !assists.isTractionControlEnabled;
        } else if (elementId == "pause-stability-control") {
          assists.isStabilityControlEnabled = !assists.isStabilityControlEnabled;
        } else {
          assists.isAntilockBrakingEnabled = !assists.isAntilockBrakingEnabled;
        }
        session_->setDrivingAssists(assists);
      }
      refreshPauseAssistButtons();
    } else if (elementId == "pause-restart") {
      if (session_ != nullptr) {
        session_->resetToStart();
      }
      resumeDriving();
    } else if (elementId == "pause-change-car") {
      screenKind_ = ScreenKind::Menu;
      applyScreenVisibility();
      focusElement(startDocument_, "drive-start");
    } else if (elementId == "menu-settings" || elementId == "pause-settings") {
      openSettingsScreen();
    } else if (elementId == "settings-back") {
      closeSettingsScreen();
    } else if (elementId == "settings-preset") {
      visualSettings_ = settings::visualSettingsForPreset(nextVisualPreset(visualSettings_));
      applyVisualSettingsChange();
    } else if (elementId == "settings-fxaa") {
      visualSettings_.isFxaaEnabled = !visualSettings_.isFxaaEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-taa") {
      visualSettings_.isTemporalAntiAliasingEnabled = !visualSettings_.isTemporalAntiAliasingEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-bloom") {
      visualSettings_.isBloomEnabled = !visualSettings_.isBloomEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-ao") {
      visualSettings_.isAmbientOcclusionEnabled = !visualSettings_.isAmbientOcclusionEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-shadows") {
      visualSettings_.isHighQualityShadowsEnabled = !visualSettings_.isHighQualityShadowsEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-motion-blur") {
      visualSettings_.isMotionBlurEnabled = !visualSettings_.isMotionBlurEnabled;
      applyVisualSettingsChange();
    } else if (elementId == "settings-msaa-3d") {
      visualSettings_.msaaSamplesScene = nextCycledOption(kMsaaSampleOptions, visualSettings_.msaaSamplesScene);
      applyVisualSettingsChange();
    } else if (elementId == "settings-msaa-ui") {
      visualSettings_.msaaSamplesUserInterface = nextCycledOption(kMsaaSampleOptions, visualSettings_.msaaSamplesUserInterface);
      applyVisualSettingsChange();
    } else if (elementId == "settings-anisotropy") {
      visualSettings_.anisotropyLevel = nextCycledOption(kAnisotropyOptions, visualSettings_.anisotropyLevel);
      applyVisualSettingsChange();
    }
  }

  void openSettingsScreen() {
    if (screenKind_ == ScreenKind::Settings) {
      return;
    }
    screenBeforeSettings_ = screenKind_;
    screenKind_ = ScreenKind::Settings;
    applyScreenVisibility();
    refreshSettingsControls();
    focusElement(settingsDocument_, "settings-back");
  }

  void closeSettingsScreen() {
    if (screenKind_ != ScreenKind::Settings) {
      return;
    }
    if (screenBeforeSettings_ == ScreenKind::Paused) {
      pauseDriving();
      return;
    }
    screenKind_ = ScreenKind::Menu;
    applyScreenVisibility();
    focusElement(startDocument_, "drive-start");
  }

  void applyVisualSettingsChange() {
    visualSettings_ = settings::sanitizedVisualSettings(visualSettings_);
    if (renderEngine_ != nullptr) {
      renderEngine_->applyVisualSettings(visualSettings_);
    }
    if (const auto saved = settings::saveVisualSettingsFile(visualSettingsFilePath_, visualSettings_); !saved) {
      std::fprintf(stderr, "Não foi possível salvar as configurações visuais: %s\n", saved.error().c_str());
    }
    refreshSettingsControls();
  }

  void refreshSettingsControls() {
    if (settingsDocument_ == nullptr) {
      return;
    }
    const auto setButton = [this](const char* elementId, const std::string& text, const bool isSelected) {
      if (Rml::Element* element = settingsDocument_->GetElementById(elementId)) {
        element->SetInnerRML(text);
        element->SetClass("selected", isSelected);
      }
    };
    const auto setText = [this](const char* elementId, const std::string& text) {
      if (Rml::Element* element = settingsDocument_->GetElementById(elementId)) {
        element->SetInnerRML(text);
      }
    };
    setButton("settings-preset", visualPresetLabel(visualSettings_), detectVisualPreset(visualSettings_).has_value());
    setButton("settings-fxaa", visualSettings_.isFxaaEnabled ? "FXAA: ligado" : "FXAA: desligado", visualSettings_.isFxaaEnabled);
    setButton("settings-taa", visualSettings_.isTemporalAntiAliasingEnabled ? "TAA: ligado" : "TAA: desligado",
              visualSettings_.isTemporalAntiAliasingEnabled);
    setButton("settings-msaa-3d", "MSAA 3D: " + msaaLabel(visualSettings_.msaaSamplesScene), visualSettings_.msaaSamplesScene > 0);
    setButton("settings-msaa-ui", "MSAA UI: " + msaaLabel(visualSettings_.msaaSamplesUserInterface),
              visualSettings_.msaaSamplesUserInterface > 0);
    setButton("settings-anisotropy", "Anisotropia: " + std::to_string(visualSettings_.anisotropyLevel) + "x",
              visualSettings_.anisotropyLevel > 1);
    setButton("settings-bloom", visualSettings_.isBloomEnabled ? "Bloom: ligado" : "Bloom: desligado", visualSettings_.isBloomEnabled);
    setButton("settings-ao", visualSettings_.isAmbientOcclusionEnabled ? "Oclusão ambiente: ligado" : "Oclusão ambiente: desligado",
              visualSettings_.isAmbientOcclusionEnabled);
    setButton("settings-shadows", visualSettings_.isHighQualityShadowsEnabled ? "Sombras: altas" : "Sombras: básicas",
              visualSettings_.isHighQualityShadowsEnabled);
    setButton("settings-motion-blur", visualSettings_.isMotionBlurEnabled ? "Motion blur: ligado" : "Motion blur: desligado",
              visualSettings_.isMotionBlurEnabled);
    const int intensityPercent = static_cast<int>(std::lround(visualSettings_.motionBlurIntensity * 100.0));
    setText("settings-motion-blur-intensity-label", "Intensidade do blur: " + std::to_string(intensityPercent) + "%");
    if (Rml::Element* slider = settingsDocument_->GetElementById("settings-motion-blur-intensity")) {
      slider->SetAttribute("value", std::to_string(intensityPercent));
    }
  }

  void refreshSelectionStyles() {
    for (std::size_t index = 0; index < vehicleChoices_.size(); ++index) {
      if (Rml::Element* element = startDocument_->GetElementById(("car-" + std::to_string(index)).c_str())) {
        element->SetClass("selected", index == selectedCarIndex_);
      }
    }
    if (Rml::Element* arcadeButton = startDocument_->GetElementById("style-arcade")) {
      arcadeButton->SetClass("selected", selectedStyle_ == sim::DrivingStyleKind::Arcade);
    }
    if (Rml::Element* simcadeButton = startDocument_->GetElementById("style-simcade")) {
      simcadeButton->SetClass("selected", selectedStyle_ == sim::DrivingStyleKind::Simcade);
    }
  }

  void focusElement(Rml::ElementDocument* document, const char* elementId) {
    if (Rml::Element* element = document->GetElementById(elementId)) {
      element->Focus();
    }
  }

  void startDriving() {
    if (session_ == nullptr) {
      return;
    }
    session_->resetToStart();
    refreshHudIdentityTexts();
    screenKind_ = ScreenKind::Drive;
    applyScreenVisibility();
  }

  void resumeDriving() {
    screenKind_ = ScreenKind::Drive;
    applyScreenVisibility();
  }

  void pauseDriving() {
    screenKind_ = ScreenKind::Paused;
    applyScreenVisibility();
    refreshPauseAssistButtons();
    focusElement(pauseDocument_, "pause-resume");
  }

  // The assist toggles of the pause menu (semi-sim only): the label says the state and the selected class marks it on.
  void refreshPauseAssistButtons() {
    if (pauseDocument_ == nullptr) {
      return;
    }
    const sim::DrivingAssists assists = session_ != nullptr ? session_->drivingAssists() : sim::DrivingAssists{};
    const auto setToggle = [this](const char* elementId, const bool isOn, const std::string& onText, const std::string& offText) {
      if (Rml::Element* element = pauseDocument_->GetElementById(elementId)) {
        element->SetInnerRML(isOn ? onText : offText);
        element->SetClass("selected", isOn);
      }
    };
    setToggle("pause-gearbox-mode", assists.isManualGearboxEnabled, "Câmbio: manual (E/Q)", "Câmbio: automático");
    setToggle("pause-traction-control", assists.isTractionControlEnabled, "Controle de tração: ligado", "Controle de tração: desligado");
    setToggle("pause-stability-control", assists.isStabilityControlEnabled, "Controle de estabilidade: ligado",
              "Controle de estabilidade: desligado");
    setToggle("pause-antilock-braking", assists.isAntilockBrakingEnabled, "Freio assistido (ABS): ligado",
              "Freio assistido (ABS): desligado");
  }

  void applyScreenVisibility() {
    if (startDocument_ != nullptr) {
      if (screenKind_ == ScreenKind::Menu) {
        startDocument_->Show();
      } else {
        startDocument_->Hide();
      }
    }
    if (hudDocument_ != nullptr) {
      if (screenKind_ == ScreenKind::Drive || screenKind_ == ScreenKind::Paused) {
        hudDocument_->Show();
      } else {
        hudDocument_->Hide();
      }
    }
    if (pauseDocument_ != nullptr) {
      if (screenKind_ == ScreenKind::Paused) {
        pauseDocument_->Show();
      } else {
        pauseDocument_->Hide();
      }
    }
    if (settingsDocument_ != nullptr) {
      if (screenKind_ == ScreenKind::Settings) {
        settingsDocument_->Show();
      } else {
        settingsDocument_->Hide();
      }
    }
    if (renderEngine_ != nullptr) {
      renderEngine_->setMotionBlurScreenAllowed(screenKind_ == ScreenKind::Drive);
    }
  }

  sim::DriveInput keyboardDriveInput() const {
    sim::DriveInput input;
    input.isThrottlePressed = pressedScancodes_.count(SDL_SCANCODE_W) > 0 || pressedScancodes_.count(SDL_SCANCODE_UP) > 0;
    input.isBrakePressed = pressedScancodes_.count(SDL_SCANCODE_S) > 0 || pressedScancodes_.count(SDL_SCANCODE_DOWN) > 0;
    input.isLeftPressed = pressedScancodes_.count(SDL_SCANCODE_A) > 0 || pressedScancodes_.count(SDL_SCANCODE_LEFT) > 0;
    input.isRightPressed = pressedScancodes_.count(SDL_SCANCODE_D) > 0 || pressedScancodes_.count(SDL_SCANCODE_RIGHT) > 0;
    input.isHandbrakeEngaged = pressedScancodes_.count(SDL_SCANCODE_SPACE) > 0;
    input.isNitroPressed = pressedScancodes_.count(SDL_SCANCODE_N) > 0 || pressedScancodes_.count(SDL_SCANCODE_LSHIFT) > 0;
    input.isShiftUpPressed = pressedScancodes_.count(SDL_SCANCODE_E) > 0;
    input.isShiftDownPressed = pressedScancodes_.count(SDL_SCANCODE_Q) > 0;
    return input;
  }

  sim::DriveInput gamepadDriveInput() {
    sim::DriveInput input = sim::kNoDriveInput;
    if (gamepad_ == nullptr) {
      return input;
    }
    const float steerAxis = static_cast<float>(SDL_GetGamepadAxis(gamepad_, SDL_GAMEPAD_AXIS_LEFTX)) / 32767.0F;
    input.isLeftPressed = steerAxis < -0.35F || SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_LEFT);
    input.isRightPressed = steerAxis > 0.35F || SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_RIGHT);
    input.isThrottlePressed = SDL_GetGamepadAxis(gamepad_, SDL_GAMEPAD_AXIS_RIGHT_TRIGGER) > 8000;
    input.isBrakePressed =
        SDL_GetGamepadAxis(gamepad_, SDL_GAMEPAD_AXIS_LEFT_TRIGGER) > 8000 || SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_DOWN);
    input.isHandbrakeEngaged = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_WEST);
    input.isNitroPressed = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_SOUTH);
    input.isShiftUpPressed = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_RIGHT_SHOULDER);
    input.isShiftDownPressed = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_LEFT_SHOULDER);
    pollGamepadMenuEdges();
    return input;
  }

  // In menus, dpad/stick presses move the RmlUi focus and the south button activates it.
  void pollGamepadMenuEdges() {
    if (gamepad_ == nullptr || screenKind_ == ScreenKind::Drive) {
      return;
    }
    const bool leftNow = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_LEFT);
    const bool rightNow = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_RIGHT);
    const bool upNow = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_UP);
    const bool downNow = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_DPAD_DOWN);
    const bool southNow = SDL_GetGamepadButton(gamepad_, SDL_GAMEPAD_BUTTON_SOUTH);
    const auto sendKeyEdge = [this](const bool isPressedNow, bool& wasPressed, const Rml::Input::KeyIdentifier keyIdentifier) {
      if (isPressedNow && !wasPressed) {
        context_->ProcessKeyDown(keyIdentifier, 0);
      } else if (!isPressedNow && wasPressed) {
        context_->ProcessKeyUp(keyIdentifier, 0);
      }
      wasPressed = isPressedNow;
    };
    sendKeyEdge(leftNow, gamepadLeftWasPressed_, Rml::Input::KI_LEFT);
    sendKeyEdge(rightNow, gamepadRightWasPressed_, Rml::Input::KI_RIGHT);
    sendKeyEdge(upNow, gamepadUpWasPressed_, Rml::Input::KI_UP);
    sendKeyEdge(downNow, gamepadDownWasPressed_, Rml::Input::KI_DOWN);
    sendKeyEdge(southNow, gamepadSouthWasPressed_, Rml::Input::KI_RETURN);
  }

  bool pollGamepadButtonEdge(SDL_GamepadButton button, bool& wasPressed) {
    const bool isPressedNow = gamepad_ != nullptr && SDL_GetGamepadButton(gamepad_, button);
    const bool wasEdge = isPressedNow && !wasPressed;
    wasPressed = isPressedNow;
    return wasEdge;
  }

  void cycleCameraMode() {
    switch (cameraMode_) {
    case sim::CameraMode::Chase:
      cameraMode_ = sim::CameraMode::Hood;
      break;
    case sim::CameraMode::Hood:
      cameraMode_ = sim::CameraMode::Orbit;
      break;
    case sim::CameraMode::Orbit:
      cameraMode_ = sim::CameraMode::Chase;
      break;
    }
  }

  void handleKeyDown(const SDL_Scancode scancode) {
    pressedScancodes_.insert(scancode);
    if (context_ != nullptr) {
      const Rml::Input::KeyIdentifier rmlKey = rmlKeyForScancode(scancode);
      if (rmlKey != Rml::Input::KI_UNKNOWN) {
        context_->ProcessKeyDown(rmlKey, 0);
      }
    }
    if (scancode == SDL_SCANCODE_ESCAPE) {
      if (screenKind_ == ScreenKind::Drive) {
        pauseDriving();
      } else if (screenKind_ == ScreenKind::Paused) {
        resumeDriving();
      } else if (screenKind_ == ScreenKind::Settings) {
        closeSettingsScreen();
      } else {
        shouldQuit_ = true;
      }
    } else if (scancode == SDL_SCANCODE_R && (screenKind_ == ScreenKind::Drive || screenKind_ == ScreenKind::Paused)) {
      if (session_ != nullptr) {
        session_->resetToStart();
      }
    } else if (scancode == SDL_SCANCODE_C && screenKind_ == ScreenKind::Drive) {
      cycleCameraMode();
    } else if (scancode == SDL_SCANCODE_T && screenKind_ == ScreenKind::Drive) {
      isTelemetryVisible_ = !isTelemetryVisible_;
    }
  }

  void handleKeyUp(const SDL_Scancode scancode) {
    pressedScancodes_.erase(scancode);
    if (context_ != nullptr) {
      const Rml::Input::KeyIdentifier rmlKey = rmlKeyForScancode(scancode);
      if (rmlKey != Rml::Input::KI_UNKNOWN) {
        context_->ProcessKeyUp(rmlKey, 0);
      }
    }
  }

  void processEvents() {
    SDL_Event event;
    while (SDL_PollEvent(&event)) {
      switch (event.type) {
      case SDL_EVENT_QUIT:
        shouldQuit_ = true;
        break;
      case SDL_EVENT_KEY_DOWN:
        if (!event.key.repeat) {
          handleKeyDown(event.key.scancode);
        }
        break;
      case SDL_EVENT_KEY_UP:
        handleKeyUp(event.key.scancode);
        break;
      case SDL_EVENT_MOUSE_MOTION: {
        if (context_ != nullptr) {
          context_->ProcessMouseMove(static_cast<int>(event.motion.x), static_cast<int>(event.motion.y), 0);
        }
        if (screenKind_ == ScreenKind::Drive && (event.motion.state & SDL_BUTTON_RMASK) != 0 && session_ != nullptr) {
          sim::ChaseLook look = session_->cameraLook();
          look.yawRadians -= static_cast<double>(event.motion.xrel) * 0.004;
          look.pitchRadians = std::clamp(look.pitchRadians + static_cast<double>(event.motion.yrel) * 0.003, -0.5, 0.8);
          look.isDragging = true;
          session_->setCameraLook(look);
        }
        break;
      }
      case SDL_EVENT_MOUSE_BUTTON_DOWN:
        if (context_ != nullptr) {
          context_->ProcessMouseButtonDown(rmlMouseButtonIndex(event.button.button), 0);
        }
        break;
      case SDL_EVENT_MOUSE_BUTTON_UP:
        if (context_ != nullptr) {
          context_->ProcessMouseButtonUp(rmlMouseButtonIndex(event.button.button), 0);
        }
        if (event.button.button == SDL_BUTTON_RIGHT && session_ != nullptr) {
          sim::ChaseLook look = session_->cameraLook();
          look.isDragging = false;
          session_->setCameraLook(look);
        }
        break;
      case SDL_EVENT_MOUSE_WHEEL:
        if (context_ != nullptr) {
          context_->ProcessMouseWheel(event.wheel.y, 0);
        }
        break;
      case SDL_EVENT_GAMEPAD_ADDED:
        if (gamepad_ == nullptr) {
          gamepad_ = SDL_OpenGamepad(event.gdevice.which);
        }
        break;
      case SDL_EVENT_GAMEPAD_REMOVED:
        if (gamepad_ != nullptr && SDL_GetGamepadID(gamepad_) == event.gdevice.which) {
          SDL_CloseGamepad(gamepad_);
          gamepad_ = nullptr;
        }
        break;
      case SDL_EVENT_WINDOW_RESIZED: {
        const uint32_t newWidth = static_cast<uint32_t>(event.window.data1);
        const uint32_t newHeight = static_cast<uint32_t>(event.window.data2);
        if (newWidth > 0 && newHeight > 0 && renderEngine_ != nullptr) {
          windowWidthPixels_ = static_cast<int>(newWidth);
          windowHeightPixels_ = static_cast<int>(newHeight);
          renderEngine_->resize(newWidth, newHeight);
          if (context_ != nullptr) {
            context_->SetDimensions(Rml::Vector2i{windowWidthPixels_, windowHeightPixels_});
            context_->SetDensityIndependentPixelRatio(static_cast<float>(newHeight) / 1125.0F);
          }
        }
        break;
      }
      default:
        break;
      }
    }
  }

  // Hands the current driving state to the audio thread (atomics only, so this never blocks the frame). Outside
  // the Drive screen the controller is muted — menu and pause are silent — and `--mute` mutes everywhere.
  void publishDriveAudioState(const double deltaSeconds) {
    if (audioOutput_ == nullptr || !audioOutput_->isOpen() || session_ == nullptr) {
      return;
    }
    audioController_.setMuted(screenKind_ != ScreenKind::Drive || options_.isMuted);
    const sim::TrackSurface surface = circuit_->surfaceSampler()(session_->state().xMeters, session_->state().zMeters);
    const audio::DriveAudioReading reading =
        audio::driveAudioReadingFromState(session_->state(), lastDriveInput_, session_->vehicle().physicsSummary, surface.kind,
                                          session_->vehicle().engineCylinderCount.value_or(audio::kDefaultEngineCylinderCount));
    audioOutput_->publishState(audioController_.update(reading, deltaSeconds));
  }

  static render::RaceMinimapMarker minimapMarkerAt(const std::vector<race::NormalizedTrackPoint>& trace, const double lapFraction) {
    render::RaceMinimapMarker marker;
    marker.point = race::normalizedPointAtLapFraction(trace, lapFraction, marker.tangentAngleRadians);
    return marker;
  }

  void updateMinimap(render::RaceMinimapView view) {
    if (auto* minimap = rmlui_dynamic_cast<render::RaceMinimapElement*>(hudDocument_->GetElementById("hud-race-minimap"))) {
      minimap->setView(std::move(view));
    }
  }

  void setClassificationEntry(const char* entryPrefix, const int position, const race::RaceClassification& classification,
                              const double playerDistanceMeters, const double lapLengthMeters) {
    const std::string entryId = std::string(entryPrefix) + "-entry";
    Rml::Element* entryElement = hudDocument_->GetElementById(entryId);
    const bool hasEntry = position >= 1 && static_cast<std::size_t>(position) <= classification.entrants.size();
    if (entryElement != nullptr) {
      entryElement->SetClass("is-hidden", !hasEntry);
    }
    if (!hasEntry) {
      return;
    }
    const race::ClassifiedEntrant& entrant = classification.entrants[static_cast<std::size_t>(position - 1)];
    setHudText((std::string(entryPrefix) + "-index").c_str(), std::to_string(position) + ".");
    setHudText((std::string(entryPrefix) + "-name").c_str(), std::string(entrant.name));
    const std::optional<double> gapSeconds = race::gapSecondsForDistanceBehind(std::abs(entrant.totalDistanceMeters - playerDistanceMeters),
                                                                               lapLengthMeters, race::kDefaultNominalLapTimeSeconds);
    setHudText((std::string(entryPrefix) + "-gap").c_str(), gapSeconds.has_value() ? race::formatGapToCarAhead(*gapSeconds) : "");
  }

  void updateLiveHud(const sim::DriveState& state, const sim::DriveTelemetryView& telemetryView, const double redline,
                     render::RaceMinimapView& minimapView) {
    const double lapLengthMeters = circuit_->lengthMeters;
    const double elapsedSeconds = session_->simulationTimeSeconds();
    const double deltaSeconds = std::max(0.0, elapsedSeconds - lastHudSimulationSeconds_);
    lastHudSimulationSeconds_ = elapsedSeconds;

    const int lapDistanceIndex = circuit_->nearestSampleIndex(state.xMeters, state.zMeters);
    const double distanceAlongLapMeters =
        circuit_->sampleCount > 0 ? lapLengthMeters * static_cast<double>(lapDistanceIndex) / static_cast<double>(circuit_->sampleCount)
                                  : 0.0;
    const double totalDistanceMeters = static_cast<double>(session_->lapNumber() - 1) * lapLengthMeters + distanceAlongLapMeters;
    raceModel_.setTotalDistanceMeters(totalDistanceMeters, lapLengthMeters);

    const double rpm = state.engineRevolutionsPerMinute > 0.0 ? state.engineRevolutionsPerMinute : redline;
    const double effectiveRedline = redline > 0.0 ? redline : race::kFallbackRedlineRevolutionsPerMinute;
    fuelTank_.consume(lastDriveInput_.isThrottlePressed ? 1.0 : 0.0, rpm, effectiveRedline, deltaSeconds);

    race::TireThermalInput thermalInput;
    const double slipSeverity = telemetryView.gripBand == sim::GripUtilizationBand::Sliding ? 1.0
                                : telemetryView.gripBand == sim::GripUtilizationBand::Limit ? 0.3
                                                                                            : 0.05;
    thermalInput.slipSeverityFractionByTire.fill(slipSeverity);
    thermalInput.speedMetersPerSecond = std::abs(sim::forwardSpeedOf(state));
    tireThermalModel_.advance(thermalInput, deltaSeconds);

    if (session_->lapNumber() != lastHudLapNumber_) {
      if (session_->lastLapTimeSeconds().has_value()) {
        deltaTracker_.completeLap(*session_->lastLapTimeSeconds());
      }
      lastHudLapNumber_ = session_->lapNumber();
    }
    deltaTracker_.recordSample(distanceAlongLapMeters, session_->currentLapTimeSeconds());

    const int totalEntrants = race::kPaceRivalCount + 1;
    const std::vector<race::RaceEntrant> entrants = race::raceEntrantsAtElapsedTime(
        totalDistanceMeters, paceRivals_, elapsedSeconds, race::kDefaultNominalLapTimeSeconds, lapLengthMeters, kRaceSeed);
    const race::RaceClassification classification =
        race::classifyRaceEntrants(entrants, lapLengthMeters, race::kDefaultNominalLapTimeSeconds);
    const int playerPosition = std::max(1, classification.playerPosition);

    const int playerPositionForDisplay = classification.playerPosition > 0 ? classification.playerPosition : 1;
    setHudText("hud-race-position", (playerPositionForDisplay < 10 ? "0" : "") + std::to_string(playerPositionForDisplay));
    setHudText("hud-race-total", "/" + std::to_string(totalEntrants));
    setHudText("hud-race-lap-current", std::to_string(raceModel_.currentLap()));
    setHudText("hud-race-lap-total", "/" + std::to_string(raceModel_.totalLaps()));

    setClassificationEntry("hud-ahead-first", playerPosition - 2, classification, totalDistanceMeters, lapLengthMeters);
    setClassificationEntry("hud-ahead-second", playerPosition - 1, classification, totalDistanceMeters, lapLengthMeters);
    setHudText("hud-player-index", std::to_string(playerPosition) + ".");
    setHudText("hud-player-name", std::string(race::kDefaultRaceHudStrings.youLabel));
    setClassificationEntry("hud-behind-first", playerPosition + 1, classification, totalDistanceMeters, lapLengthMeters);
    setClassificationEntry("hud-behind-second", playerPosition + 2, classification, totalDistanceMeters, lapLengthMeters);

    const int sector = race::sectorOfLapDistance(distanceAlongLapMeters, lapLengthMeters);
    const sim::TrackSurface surface = circuit_->surfaceAtPoint(state.xMeters, state.zMeters);
    race::RaceFlagConditions flagConditions;
    flagConditions.currentLap = raceModel_.currentLap();
    flagConditions.totalLaps = raceModel_.totalLaps();
    flagConditions.isRaceFinished = raceModel_.isFinished();
    flagConditions.isPlayerOffTrackOrRecovering = surface.kind != sim::TrackSurfaceKind::Asphalt || state.isAirborne;
    const race::RaceFlag flag = race::raceFlagFor(flagConditions);
    if (Rml::Element* flagBlock = hudDocument_->GetElementById("hud-race-flag-block")) {
      const std::string_view flagClass = race::raceFlagCssClass(flag);
      for (const std::string_view candidate : {"flag-green", "flag-yellow", "flag-white", "flag-chequered"}) {
        flagBlock->SetClass(std::string(candidate), candidate == flagClass);
      }
    }
    setHudText("hud-race-flag-label", std::string(race::raceFlagLabel(flag)));
    setHudText("hud-race-sector-number", std::to_string(sector));

    setHudText("hud-race-lap-time", race::formatLapTime(session_->currentLapTimeSeconds()));
    if (Rml::Element* deltaElement = hudDocument_->GetElementById("hud-race-delta")) {
      const std::optional<double> currentDelta = deltaTracker_.deltaSeconds(distanceAlongLapMeters, session_->currentLapTimeSeconds());
      deltaElement->SetClass("is-hidden", !currentDelta.has_value());
      deltaElement->SetClass("delta-negative", currentDelta.has_value() && *currentDelta < 0.0);
      deltaElement->SetClass("delta-positive", currentDelta.has_value() && *currentDelta >= 0.0);
      if (currentDelta.has_value()) {
        setHudText("hud-race-delta", race::formatSignedDelta(*currentDelta));
      }
    }

    const int displayedGear = state.isReverseGearSelected ? -1 : state.gearIndex + 1;
    setHudText("hud-race-gear", race::formatGearDisplay(displayedGear));
    setHudText("hud-race-speed-value", std::to_string(static_cast<int>(std::round(std::abs(sim::forwardSpeedOf(state)) * 3.6))));
    setHudText("hud-race-fuel-value", race::formatFuelPercent(fuelTank_.fractionRemaining()));
    setHudText("hud-race-slip-value", race::formatSlipPercent(std::abs(telemetryView.sideslipDegrees) / 100.0));

    struct TelemetryTextSlot {
      const char* elementId;
      std::size_t tireIndex;
    };
    constexpr std::array<TelemetryTextSlot, race::kTireCount> kTireSlots = {
        TelemetryTextSlot{"hud-tire-front-left-temperature", 0}, TelemetryTextSlot{"hud-tire-front-right-temperature", 1},
        TelemetryTextSlot{"hud-tire-rear-left-temperature", 2}, TelemetryTextSlot{"hud-tire-rear-right-temperature", 3}};
    const std::array<double, race::kTireCount>& temperatures = tireThermalModel_.temperaturesCelsius();
    for (const TelemetryTextSlot& slot : kTireSlots) {
      const double temperatureCelsius = temperatures[slot.tireIndex];
      setHudText(slot.elementId, std::to_string(static_cast<int>(std::round(temperatureCelsius))) + "°C");
      if (Rml::Element* element = hudDocument_->GetElementById(slot.elementId)) {
        const race::TireTemperatureBand band = race::tireTemperatureBand(temperatureCelsius);
        element->SetClass("tire-cold", band == race::TireTemperatureBand::Cold);
        element->SetClass("tire-operating", band == race::TireTemperatureBand::Operating);
        element->SetClass("tire-hot", band == race::TireTemperatureBand::Hot);
      }
    }
    const bool allTiresOperating = tireThermalModel_.areAllTiresInOperatingWindow();
    const bool hasHotTire = std::any_of(temperatures.begin(), temperatures.end(), [](const double temperatureCelsius) {
      return race::tireTemperatureBand(temperatureCelsius) == race::TireTemperatureBand::Hot;
    });
    setHudText("hud-tires-state-label", std::string(allTiresOperating ? race::kDefaultRaceHudStrings.tiresOkLabel
                                                                      : (hasHotTire ? race::kDefaultRaceHudStrings.tiresHotLabel
                                                                                    : race::kDefaultRaceHudStrings.tiresColdLabel)));
    setHudText("hud-nitro-label", std::string(race::kDefaultRaceHudStrings.nitroLabel));
    setHudText("hud-nitro-value", race::formatFuelPercent(state.nitroFraction));
    setHudText("hud-temperature-label", std::string(race::kDefaultRaceHudStrings.temperatureLabel));
    const double rpmShare = effectiveRedline > 0.0 ? std::clamp(rpm / effectiveRedline, 0.0, 1.0) : 0.0;
    setHudText("hud-engine-temperature-value", std::to_string(static_cast<int>(std::round(80.0 + 15.0 * rpmShare))) + "°C");

    minimapView.normalizedTrace = minimapTrace_;
    minimapView.startMarker = minimapMarkerAt(minimapTrace_, 0.0);
    minimapView.sectorEndMarker = minimapMarkerAt(minimapTrace_, race::sectorEndLapFraction(sector));
    double discardedTangent = 0.0;
    minimapView.playerPoint = race::normalizedPointAtLapFraction(
        minimapTrace_, race::lapFractionForTotalDistance(totalDistanceMeters, lapLengthMeters), discardedTangent);
    minimapView.rivalPoints.clear();
    for (const race::ClassifiedEntrant& entrant : classification.entrants) {
      if (entrant.isPlayer) {
        continue;
      }
      minimapView.rivalPoints.push_back(race::normalizedPointAtLapFraction(
          minimapTrace_, race::lapFractionForTotalDistance(entrant.totalDistanceMeters, lapLengthMeters), discardedTangent));
    }
  }

  void updateHud() {
    if (session_ == nullptr || hudDocument_ == nullptr) {
      return;
    }
    const sim::DriveState& state = session_->state();
    double effectiveRedlineRevolutionsPerMinute = 0.0;
    if (const auto& physicsSummary = session_->vehicle().physicsSummary; physicsSummary.has_value()) {
      effectiveRedlineRevolutionsPerMinute =
          physicsSummary->redlineRevolutionsPerMinute * (state.isNitroActive ? sim::kNitroRedlineFactor : 1.0);
    }
    const sim::DriveTelemetryView telemetryView = sim::driveTelemetryViewOf(state, effectiveRedlineRevolutionsPerMinute);
    if (Rml::Element* telemetryPanel = hudDocument_->GetElementById("hud-race-telemetry-panel")) {
      telemetryPanel->SetClass("is-hidden", !isTelemetryVisible_);
    }
    if (auto* wings = rmlui_dynamic_cast<render::SpeedWingsElement*>(hudDocument_->GetElementById("hud-speed-wings"))) {
      wings->setView(render::SpeedWingsView{telemetryView.isShiftLightOn, state.isNitroActive});
    }
    render::RaceMinimapView minimapView;
    if (options_.isRaceHudDemoEnabled) {
      minimapView.normalizedTrace = minimapTrace_;
      minimapView.startMarker = minimapMarkerAt(minimapTrace_, 0.0);
      minimapView.sectorEndMarker = minimapMarkerAt(minimapTrace_, kDemoSectorLapFraction);
      double discardedTangent = 0.0;
      minimapView.playerPoint = race::normalizedPointAtLapFraction(minimapTrace_, kDemoPlayerLapFraction, discardedTangent);
      for (const double rivalFraction : kDemoRivalLapFractions) {
        minimapView.rivalPoints.push_back(race::normalizedPointAtLapFraction(minimapTrace_, rivalFraction, discardedTangent));
      }
    } else {
      updateLiveHud(state, telemetryView, effectiveRedlineRevolutionsPerMinute, minimapView);
    }
    updateMinimap(std::move(minimapView));
  }

  // Projeta o bloco inferior no chão atrás do carro com a câmera real, como um holograma deitado no
  // asfalto; sem projeção válida (câmera no capô, degenerada) o bloco volta ao layout achatado.
  void updateSpeedClusterGroundProjection(const sim::CarPose& carPose, const sim::CameraPose& cameraPose) {
    if (options_.isRaceHudDemoEnabled || hudDocument_ == nullptr) {
      return;
    }
    Rml::Element* cluster = hudDocument_->GetElementById("hud-race-speed-cluster");
    if (cluster == nullptr) {
      return;
    }
    const race::SpeedClusterCameraPose projectionCamera{cameraPose.positionMeters, cameraPose.targetMeters, cameraPose.fieldOfViewDegrees};
    const race::SpeedClusterGroundAnchor groundAnchor{carPose.xMeters, carPose.zMeters, carPose.groundHeightMeters, carPose.headingRadians,
                                                      vehicleRearExtentMeters(session_->vehicle())};
    const double aspectRatio = static_cast<double>(windowWidthPixels_) / static_cast<double>(windowHeightPixels_);
    const double densityRatio = static_cast<double>(windowHeightPixels_) / 1125.0;
    const std::optional<std::array<double, 16>> projectedMatrix =
        race::speedClusterGroundMatrix3d(projectionCamera, groundAnchor, aspectRatio, densityRatio);
    constexpr std::array<double, 16> kIdentityMatrix = {1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0};
    const std::array<double, 16> targetMatrix = projectedMatrix.value_or(kIdentityMatrix);
    bool isUnchanged = hasSpeedClusterMatrix_;
    for (std::size_t index = 0; index < targetMatrix.size() && isUnchanged; ++index) {
      isUnchanged = std::abs(targetMatrix[index] - lastSpeedClusterMatrix_[index]) < 1e-4;
    }
    if (isUnchanged) {
      return;
    }
    hasSpeedClusterMatrix_ = true;
    lastSpeedClusterMatrix_ = targetMatrix;
    std::string transformText = "matrix3d(";
    for (std::size_t index = 0; index < targetMatrix.size(); ++index) {
      std::array<char, 32> numberText{};
      std::snprintf(numberText.data(), numberText.size(), index == 0 ? "%.6f" : ",%.6f", targetMatrix[index]);
      transformText += numberText.data();
    }
    transformText += ")";
    cluster->SetProperty("transform", transformText);
  }

  void setHudText(const char* elementId, const std::string& text) {
    const auto cached = hudTextCache_.find(elementId);
    if (cached != hudTextCache_.end() && cached->second == text) {
      return;
    }
    hudTextCache_[elementId] = text;
    if (Rml::Element* element = hudDocument_->GetElementById(elementId)) {
      element->SetInnerRML(text);
    }
  }

  void refreshHudIdentityTexts() {
    hudTextCache_.clear();
    fuelTank_ = race::FuelTankModel{};
    deltaTracker_ = race::BestLapDeltaTracker{};
    tireThermalModel_ = race::TireThermalModel{};
    lastHudSimulationSeconds_ = 0.0;
    lastHudLapNumber_ = 1;
  }

  // Returns false when Filament's frame pacing skipped this frame (GPU behind); the caller must
  // not call endFrame() in that case.
  bool renderFrame(const double frameDeltaSeconds) {
    if (session_ == nullptr || renderEngine_ == nullptr) {
      return false;
    }
    const double interpolation = session_->interpolationFraction();
    const sim::CarPose pose = session_->carPose(interpolation);
    renderEngine_->applyCarPose(pose, session_->vehicle());
    // Why: the menu has no simulation clock, so the orbit must advance only on frames actually drawn
    // (Filament skips startup frames) or captures differ with the number of skipped frames.
    const bool isMenuOrbit =
        screenKind_ == ScreenKind::Menu || (screenKind_ == ScreenKind::Settings && screenBeforeSettings_ == ScreenKind::Menu);
    const sim::CameraMode activeCameraMode = isMenuOrbit ? sim::CameraMode::Orbit : cameraMode_;
    const sim::CameraPose cameraPose = session_->cameraPose(activeCameraMode, frameDeltaSeconds, interpolation, false);
    renderEngine_->setCamera(cameraPose);
    if (screenKind_ == ScreenKind::Drive && hudDocument_ != nullptr) {
      updateSpeedClusterGroundProjection(pose, cameraPose);
    }
    // HUD layout update belongs with the pre-frame assembly, before beginFrame opens the frame.
    if (context_ != nullptr) {
      context_->Update();
    }
    if (!renderEngine_->beginFrame()) {
      return false;
    }
    session_->commitCameraFrame(activeCameraMode, frameDeltaSeconds, interpolation, isMenuOrbit);
    renderEngine_->renderScene();
    if (context_ != nullptr) {
      context_->Render();
      renderEngine_->renderUserInterface();
    }
    return true;
  }

  // Synthetic key event for the latency measurement mode: the XWayland session does not deliver
  // physical keys to this window, so the measurement injects its own through the SDL event queue.
  void pushSyntheticThrottleKeyEvent(const bool isKeyDown) {
    SDL_Event syntheticEvent{};
    syntheticEvent.type = isKeyDown ? SDL_EVENT_KEY_DOWN : SDL_EVENT_KEY_UP;
    syntheticEvent.key.scancode = SDL_SCANCODE_W;
    syntheticEvent.key.down = isKeyDown;
    syntheticEvent.key.repeat = false;
    syntheticEvent.key.windowID = window_ != nullptr ? SDL_GetWindowID(window_) : 0;
    syntheticEvent.common.timestamp = SDL_GetTicksNS();
    SDL_PushEvent(&syntheticEvent);
  }

  int runInteractiveLoop() {
    struct InputLatencyMeasurement {
      double pushElapsedSeconds = 0.0;
      uint64_t pushPerformanceCounter = 0;
      int64_t pushSteadyNanoseconds = 0;
      int64_t inputSteadyNanoseconds = 0;
      double inputLatencyMilliseconds = -1.0;
      double submittedLatencyMilliseconds = -1.0;
      double gpuCompleteLatencyMilliseconds = -1.0;
      double flushLatencyMilliseconds = -1.0;
      double gpuFrameCompleteOffsetNanoseconds = -1.0;
      int64_t frameVsyncNanoseconds = -1;
      int64_t gpuFrameCompleteNanoseconds = -1;
      bool hasObservedInput = false;
      bool hasObservedSubmission = false;
      bool hasObservedGpuCompletion = false;
      bool hasObservedFlush = false;
    };
    constexpr double kMeasurementWarmupSeconds = 2.0;
    constexpr double kMeasurementMinimumSpacingSeconds = 0.08;
    constexpr double kMeasurementMaximumSpacingSeconds = 0.16;
    constexpr double kMeasurementKeyHoldSeconds = 0.05;
    constexpr double kMeasurementDurationCapSeconds = 25.0;
    constexpr std::size_t kTargetMeasurementCount = 100;
    constexpr uint64_t kMeasurementSeed = 20261215ULL;
    constexpr double kGpuCompletionWaitTimeoutSeconds = 3.0;
    // Matches the per-call clamp inside the session accumulator; see the chunked advance below.
    constexpr double kSessionAdvanceChunkSeconds = 0.25;
    const bool isMeasuringInputLatency = options_.isInputLatencyMeasurementEnabled;
    if (isMeasuringInputLatency) {
      startDriving();
    }
    std::vector<InputLatencyMeasurement> measurements;
    double nextInjectionElapsedSeconds = kMeasurementWarmupSeconds;
    double keyReleaseElapsedSeconds = -1.0;
    bool isThrottleKeyHeldByMeasurement = false;
    const auto steadyNanosecondsNow = []() -> int64_t {
      return std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now().time_since_epoch()).count();
    };
    const auto millisecondsBetweenCounters = [](const uint64_t startCounter, const uint64_t endCounter) {
      return static_cast<double>(endCounter - startCounter) / static_cast<double>(SDL_GetPerformanceFrequency()) * 1000.0;
    };
    const auto activeMeasurementOrNull = [&measurements]() -> InputLatencyMeasurement* {
      return measurements.empty() ? nullptr : &measurements.back();
    };
    // Fixed-seed spacing spreads the synthetic events over random phases of the frame slot grid.
    std::mt19937_64 measurementRandomGenerator(kMeasurementSeed);
    std::uniform_real_distribution<double> measurementSpacingDistribution(kMeasurementMinimumSpacingSeconds,
                                                                          kMeasurementMaximumSpacingSeconds);
    // Display period from SDL (slot schedule and presentation estimate need it); 60 Hz is only the
    // fallback when the display reports no refresh rate.
    double framePeriodSeconds = 1.0 / 60.0;
    float displayRefreshRateHertz = 0.0F;
    if (window_ != nullptr) {
      if (const SDL_DisplayID displayIdentifier = SDL_GetDisplayForWindow(window_); displayIdentifier != 0) {
        if (const SDL_DisplayMode* displayMode = SDL_GetCurrentDisplayMode(displayIdentifier); displayMode != nullptr) {
          displayRefreshRateHertz = displayMode->refresh_rate;
        }
      }
    }
    if (displayRefreshRateHertz > 0.0F) {
      framePeriodSeconds = 1.0 / static_cast<double>(displayRefreshRateHertz);
    }
    const uint64_t framePeriodCounters =
        static_cast<uint64_t>(std::llround(framePeriodSeconds * static_cast<double>(SDL_GetPerformanceFrequency())));
    uint64_t nextFrameSlotCounter = 0;
    bool hasFrameInFlight = false;
    FramePacingTracker framePacingTracker;
    const bool isLowLatencyMode = options_.latencyMode == LatencyModeChoice::Low;
    const double performanceFrequency = static_cast<double>(SDL_GetPerformanceFrequency());
    const auto sleepUntilCounter = [&performanceFrequency](const uint64_t wakeCounter) {
      while (true) {
        const uint64_t counterNow = SDL_GetPerformanceCounter();
        if (counterNow >= wakeCounter) {
          break;
        }
        const double remainingNanoseconds = static_cast<double>(wakeCounter - counterNow) / performanceFrequency * 1.0e9;
        if (remainingNanoseconds > 1.0e6) {
          SDL_DelayPrecise(static_cast<uint64_t>(remainingNanoseconds - 1.0e6));
        }
        // Spin only the last ~1 ms; the loop head re-reads the performance counter.
      }
    };
    uint64_t previousCounter = SDL_GetPerformanceCounter();
    double interactiveElapsedSeconds = 0.0;
    double totalFrameSeconds = 0.0;
    double worstFrameSeconds = 0.0;
    int frameCount = 0;
    while (!shouldQuit_) {
      // Sleep FIRST, before latching input. Low mode wakes just-in-time: one work budget (rolling
      // p95 of latch→GPU-complete plus the adaptive margin) before the target vsync, so the frame
      // latched below presents at that vsync. Until the phase estimate exists, low mode uses the
      // same slot grid as vsync mode.
      uint64_t targetVsyncCounter = 0;
      uint64_t nowCounter = SDL_GetPerformanceCounter();
      if (isLowLatencyMode && framePacingTracker.hasPhaseEstimate()) {
        const uint64_t wakeCounter =
            framePacingTracker.wakeCounterForNextFrame(nowCounter, framePeriodCounters, performanceFrequency, targetVsyncCounter);
        sleepUntilCounter(wakeCounter);
        nowCounter = SDL_GetPerformanceCounter();
      } else {
        // Slot pacing: sleep before latching input, so a key event lands in the frame that is about
        // to simulate and submit instead of waiting out a post-submit sleep. The slot grid is
        // wall-clock based; falling a full period behind resyncs it instead of bursting catch-ups.
        if (nextFrameSlotCounter == 0) {
          nextFrameSlotCounter = nowCounter + framePeriodCounters;
        }
        if (nowCounter < nextFrameSlotCounter) {
          SDL_DelayNS(nextFrameSlotCounter - nowCounter);
          nowCounter = SDL_GetPerformanceCounter();
        } else if (nowCounter > nextFrameSlotCounter + framePeriodCounters) {
          nextFrameSlotCounter = nowCounter;
        }
        targetVsyncCounter = nextFrameSlotCounter;
        nextFrameSlotCounter += framePeriodCounters;
      }
      const double frameDeltaSeconds =
          static_cast<double>(nowCounter - previousCounter) / static_cast<double>(SDL_GetPerformanceFrequency());
      previousCounter = nowCounter;
      interactiveElapsedSeconds += frameDeltaSeconds;
      if (options_.quitAfterSeconds.has_value() && interactiveElapsedSeconds >= *options_.quitAfterSeconds) {
        break;
      }
      if (isMeasuringInputLatency && (interactiveElapsedSeconds >= kMeasurementDurationCapSeconds ||
                                      (measurements.size() >= kTargetMeasurementCount && measurements.back().hasObservedFlush))) {
        break;
      }
      // One frame in flight: the previous submitted frame must finish on the GPU before this frame
      // latches input or submits, so at most one frame ever waits for presentation.
      if (hasFrameInFlight) {
        renderEngine_->flushAndWait();
        hasFrameInFlight = false;
        if (InputLatencyMeasurement* activeMeasurement = activeMeasurementOrNull();
            activeMeasurement != nullptr && activeMeasurement->hasObservedSubmission && !activeMeasurement->hasObservedFlush) {
          activeMeasurement->flushLatencyMilliseconds =
              millisecondsBetweenCounters(activeMeasurement->pushPerformanceCounter, SDL_GetPerformanceCounter());
          activeMeasurement->hasObservedFlush = true;
        }
      }
      if (isLowLatencyMode) {
        framePacingTracker.observeLatestTimings(renderEngine_->recentFrameTimings(16), SDL_GetPerformanceCounter(), steadyNanosecondsNow(),
                                                framePeriodCounters, performanceFrequency);
      }
      if (isMeasuringInputLatency) {
        const InputLatencyMeasurement* activeMeasurement = activeMeasurementOrNull();
        const bool isActiveMeasurementPending =
            activeMeasurement != nullptr && !activeMeasurement->hasObservedFlush &&
            interactiveElapsedSeconds < activeMeasurement->pushElapsedSeconds + kGpuCompletionWaitTimeoutSeconds;
        if (isThrottleKeyHeldByMeasurement && interactiveElapsedSeconds >= keyReleaseElapsedSeconds) {
          pushSyntheticThrottleKeyEvent(false);
          isThrottleKeyHeldByMeasurement = false;
        }
        if (!isActiveMeasurementPending && interactiveElapsedSeconds >= nextInjectionElapsedSeconds &&
            pressedScancodes_.count(SDL_SCANCODE_W) == 0) {
          // Arrival-time simulation: this check runs once per slot, so the first check at/after the
          // scheduled arrival stands in for a key pressed at that scheduled instant and latched at
          // this slot — the wait to the latch is the uniform phase wait a real key would see. The
          // backdating is clamped to one slot so a blocked protocol cannot fabricate long waits.
          double scheduledElapsedSeconds = nextInjectionElapsedSeconds;
          if (scheduledElapsedSeconds < interactiveElapsedSeconds - framePeriodSeconds) {
            scheduledElapsedSeconds = interactiveElapsedSeconds - framePeriodSeconds;
          }
          const double backdateSeconds = std::max(0.0, interactiveElapsedSeconds - scheduledElapsedSeconds);
          pushSyntheticThrottleKeyEvent(true);
          isThrottleKeyHeldByMeasurement = true;
          keyReleaseElapsedSeconds = interactiveElapsedSeconds + kMeasurementKeyHoldSeconds;
          nextInjectionElapsedSeconds = scheduledElapsedSeconds + measurementSpacingDistribution(measurementRandomGenerator);
          InputLatencyMeasurement measurement;
          measurement.pushElapsedSeconds = scheduledElapsedSeconds;
          measurement.pushPerformanceCounter =
              SDL_GetPerformanceCounter() -
              static_cast<uint64_t>(std::llround(backdateSeconds * static_cast<double>(SDL_GetPerformanceFrequency())));
          measurement.pushSteadyNanoseconds = steadyNanosecondsNow() - static_cast<int64_t>(std::llround(backdateSeconds * 1.0e9));
          measurements.push_back(measurement);
        }
      }
      // Late latch: drain every pending SDL event immediately before simulating this frame. The
      // latch instant opens the frame's work budget (latch→submit→GPU completion).
      const uint64_t latchCounter = SDL_GetPerformanceCounter();
      const int64_t latchSteadyNanoseconds = steadyNanosecondsNow();
      processEvents();
      if (session_ != nullptr) {
        if (screenKind_ == ScreenKind::Drive) {
          sim::DriveInput input = keyboardDriveInput();
          const sim::DriveInput padInput = gamepadDriveInput();
          input.isThrottlePressed = input.isThrottlePressed || padInput.isThrottlePressed;
          input.isBrakePressed = input.isBrakePressed || padInput.isBrakePressed;
          input.isLeftPressed = input.isLeftPressed || padInput.isLeftPressed;
          input.isRightPressed = input.isRightPressed || padInput.isRightPressed;
          input.isHandbrakeEngaged = input.isHandbrakeEngaged || padInput.isHandbrakeEngaged;
          input.isNitroPressed = input.isNitroPressed || padInput.isNitroPressed;
          input.isShiftUpPressed = input.isShiftUpPressed || padInput.isShiftUpPressed;
          input.isShiftDownPressed = input.isShiftDownPressed || padInput.isShiftDownPressed;
          if (pollGamepadButtonEdge(SDL_GAMEPAD_BUTTON_NORTH, gamepadYWasPressed_)) {
            cycleCameraMode();
          }
          if (pollGamepadButtonEdge(SDL_GAMEPAD_BUTTON_START, gamepadStartWasPressed_)) {
            pauseDriving();
          }
          if (InputLatencyMeasurement* activeMeasurement = activeMeasurementOrNull();
              activeMeasurement != nullptr && !activeMeasurement->hasObservedInput && input.isThrottlePressed) {
            activeMeasurement->inputLatencyMilliseconds =
                millisecondsBetweenCounters(activeMeasurement->pushPerformanceCounter, SDL_GetPerformanceCounter());
            activeMeasurement->inputSteadyNanoseconds = steadyNanosecondsNow();
            activeMeasurement->hasObservedInput = true;
          }
          // Why: session advance clamps each call to 250 ms; after a hitch the discarded surplus
          // would leave simulation time permanently behind wall time (slow motion forever).
          // Consume the elapsed time in chunks at or under the clamp instead of dropping it.
          lastDriveInput_ = input;
          double unconsumedSeconds = frameDeltaSeconds;
          while (unconsumedSeconds > 0.0) {
            const double chunkSeconds = std::min(unconsumedSeconds, kSessionAdvanceChunkSeconds);
            session_->advance(input, chunkSeconds);
            unconsumedSeconds -= chunkSeconds;
          }
          updateHud();
        } else if (screenKind_ == ScreenKind::Paused) {
          (void)gamepadDriveInput();
          if (pollGamepadButtonEdge(SDL_GAMEPAD_BUTTON_START, gamepadStartWasPressed_)) {
            resumeDriving();
          }
        } else {
          (void)gamepadDriveInput();
        }
        if (screenKind_ != ScreenKind::Menu && hudIdentityStale_) {
          refreshHudIdentityTexts();
          hudIdentityStale_ = false;
        }
        publishDriveAudioState(frameDeltaSeconds);
      }
      const bool wasFrameDrawn = renderFrame(frameDeltaSeconds);
      if (wasFrameDrawn) {
        renderEngine_->endFrame();
        hasFrameInFlight = true;
        if (isLowLatencyMode) {
          // Complete the previous frame's work sample before overwriting its pending slot; the
          // history entry is freshest right after a submission (same point the measurement uses).
          framePacingTracker.observeLatestTimings(renderEngine_->recentFrameTimings(16), SDL_GetPerformanceCounter(),
                                                  steadyNanosecondsNow(), framePeriodCounters, performanceFrequency);
          framePacingTracker.observeSubmittedFrame(targetVsyncCounter, latchCounter, SDL_GetPerformanceCounter(), latchSteadyNanoseconds);
        }
        if (InputLatencyMeasurement* activeMeasurement = activeMeasurementOrNull(); activeMeasurement != nullptr) {
          if (activeMeasurement->hasObservedInput && !activeMeasurement->hasObservedSubmission) {
            activeMeasurement->submittedLatencyMilliseconds =
                millisecondsBetweenCounters(activeMeasurement->pushPerformanceCounter, SDL_GetPerformanceCounter());
            activeMeasurement->hasObservedSubmission = true;
          }
          if (activeMeasurement->hasObservedSubmission &&
              (activeMeasurement->frameVsyncNanoseconds < 0 || activeMeasurement->gpuFrameCompleteNanoseconds < 0) &&
              interactiveElapsedSeconds < activeMeasurement->pushElapsedSeconds + kGpuCompletionWaitTimeoutSeconds) {
            // Capture this frame's vsync anchor and GPU-completion time for the report. The frame
            // rendered for this injection is the earliest history entry begun at or after the input
            // observation; later entries belong to later frames and must not stand in for it. The
            // chosen entry is re-read while its GPU completion is still PENDING.
            const int64_t injectionFrameEarliestBeginNanoseconds =
                activeMeasurement->hasObservedInput ? activeMeasurement->inputSteadyNanoseconds : activeMeasurement->pushSteadyNanoseconds;
            int64_t injectionFrameBeginNanoseconds = -1;
            int64_t injectionFrameVsyncNanoseconds = -1;
            int64_t injectionFrameGpuCompleteNanoseconds = -1;
            for (const render::FrameTimingSnapshot& timing : renderEngine_->recentFrameTimings(16)) {
              if (timing.beginFrameNanoseconds >= injectionFrameEarliestBeginNanoseconds &&
                  (injectionFrameBeginNanoseconds < 0 || timing.beginFrameNanoseconds < injectionFrameBeginNanoseconds)) {
                injectionFrameBeginNanoseconds = timing.beginFrameNanoseconds;
                injectionFrameVsyncNanoseconds = timing.vsyncNanoseconds;
                injectionFrameGpuCompleteNanoseconds = timing.gpuFrameCompleteNanoseconds;
              }
            }
            if (injectionFrameVsyncNanoseconds >= 0) {
              activeMeasurement->frameVsyncNanoseconds = injectionFrameVsyncNanoseconds;
            }
            if (injectionFrameGpuCompleteNanoseconds >= 0) {
              activeMeasurement->gpuFrameCompleteNanoseconds = injectionFrameGpuCompleteNanoseconds;
              activeMeasurement->gpuFrameCompleteOffsetNanoseconds =
                  static_cast<double>(injectionFrameGpuCompleteNanoseconds - activeMeasurement->pushSteadyNanoseconds);
              activeMeasurement->gpuCompleteLatencyMilliseconds = activeMeasurement->gpuFrameCompleteOffsetNanoseconds / 1.0e6;
              activeMeasurement->hasObservedGpuCompletion = true;
            }
          }
        }
        const double frameSeconds =
            static_cast<double>(SDL_GetPerformanceCounter() - nowCounter) / static_cast<double>(SDL_GetPerformanceFrequency());
        totalFrameSeconds += frameSeconds;
        worstFrameSeconds = std::max(worstFrameSeconds, frameSeconds);
        frameCount += 1;
      } else {
        // Pacing skipped this frame and nothing is in flight (the previous frame was flushed at
        // the top of this iteration), so the next iteration's wake is the retry pacing. A skipped
        // frame by definition missed its vsync target.
        if (isLowLatencyMode) {
          framePacingTracker.observeSkippedFrame();
        }
      }
    }
    if (frameCount > 0) {
      std::printf("Tempo médio de quadro: %.2f ms · pior quadro: %.2f ms (%d quadros)\n",
                  totalFrameSeconds / static_cast<double>(frameCount) * 1000.0, worstFrameSeconds * 1000.0, frameCount);
    }
    if (isMeasuringInputLatency) {
      const auto formatLatency = [](const double milliseconds) {
        if (milliseconds < 0.0) {
          return std::string("indisponível");
        }
        char buffer[32];
        std::snprintf(buffer, sizeof(buffer), "%.2f ms", milliseconds);
        return std::string(buffer);
      };
      // Presentation estimate: FrameInfo GPU completion plus the wait to the next vsync grid point
      // anchored on this frame's vsync. This backend reports displayPresent/displayPresentInterval
      // as INVALID (-1), so no direct present timestamp exists; the estimate says so explicitly
      // instead of inventing a measurement. The flush-return stage (next slot) is the observable
      // upper bound on GPU completion from the application side.
      const double assumedPeriodNanoseconds = framePeriodSeconds * 1.0e9;
      std::vector<double> presentEstimateMilliseconds(measurements.size(), -1.0);
      std::vector<double> inputLatencies;
      std::vector<double> submittedLatencies;
      std::vector<double> gpuCompleteLatencies;
      std::vector<double> flushLatencies;
      std::vector<double> presentEstimates;
      std::vector<double> presentFromLatchEstimates;
      for (std::size_t index = 0; index < measurements.size(); ++index) {
        const InputLatencyMeasurement& measurement = measurements[index];
        if (measurement.gpuFrameCompleteOffsetNanoseconds >= 0.0 && measurement.frameVsyncNanoseconds >= 0) {
          const double gpuDoneSteadyNanoseconds =
              static_cast<double>(measurement.pushSteadyNanoseconds) + measurement.gpuFrameCompleteOffsetNanoseconds;
          double phaseNanoseconds =
              std::fmod(gpuDoneSteadyNanoseconds - static_cast<double>(measurement.frameVsyncNanoseconds), assumedPeriodNanoseconds);
          if (phaseNanoseconds < 0.0) {
            phaseNanoseconds += assumedPeriodNanoseconds;
          }
          presentEstimateMilliseconds[index] =
              (measurement.gpuFrameCompleteOffsetNanoseconds + (assumedPeriodNanoseconds - phaseNanoseconds)) / 1.0e6;
          presentEstimates.push_back(presentEstimateMilliseconds[index]);
          if (measurement.inputLatencyMilliseconds >= 0.0) {
            presentFromLatchEstimates.push_back(presentEstimateMilliseconds[index] - measurement.inputLatencyMilliseconds);
          }
        }
        if (measurement.inputLatencyMilliseconds >= 0.0) {
          inputLatencies.push_back(measurement.inputLatencyMilliseconds);
        }
        if (measurement.submittedLatencyMilliseconds >= 0.0) {
          submittedLatencies.push_back(measurement.submittedLatencyMilliseconds);
        }
        if (measurement.gpuCompleteLatencyMilliseconds >= 0.0) {
          gpuCompleteLatencies.push_back(measurement.gpuCompleteLatencyMilliseconds);
        }
        if (measurement.flushLatencyMilliseconds >= 0.0) {
          flushLatencies.push_back(measurement.flushLatencyMilliseconds);
        }
      }
      for (std::size_t index = 0; index < measurements.size(); ++index) {
        const InputLatencyMeasurement& measurement = measurements[index];
        const double latchToPresentMilliseconds = (presentEstimateMilliseconds[index] >= 0.0 && measurement.inputLatencyMilliseconds >= 0.0)
                                                      ? presentEstimateMilliseconds[index] - measurement.inputLatencyMilliseconds
                                                      : -1.0;
        std::printf("Latência %zu: poll %s · submissão %s · conclusão GPU %s · flush %s · latch→apresentação %s · tecla→apresentação %s\n",
                    index + 1, formatLatency(measurement.inputLatencyMilliseconds).c_str(),
                    formatLatency(measurement.submittedLatencyMilliseconds).c_str(),
                    formatLatency(measurement.gpuCompleteLatencyMilliseconds).c_str(),
                    formatLatency(measurement.flushLatencyMilliseconds).c_str(), formatLatency(latchToPresentMilliseconds).c_str(),
                    formatLatency(presentEstimateMilliseconds[index]).c_str());
      }
      const auto percentileLatency = [](std::vector<double> values, const double percentile) {
        if (values.empty()) {
          return -1.0;
        }
        std::sort(values.begin(), values.end());
        std::size_t rankIndex = 0;
        if (percentile > 0.0) {
          rankIndex = static_cast<std::size_t>(std::ceil(percentile / 100.0 * static_cast<double>(values.size()))) - 1;
        }
        if (rankIndex >= values.size()) {
          rankIndex = values.size() - 1;
        }
        return values[rankIndex];
      };
      const auto printLatencyStatistics = [&percentileLatency, &formatLatency](const char* label, const std::vector<double>& values) {
        if (values.empty()) {
          std::printf("%s: indisponível\n", label);
          return;
        }
        std::printf("%s: min %s · mediana %s · p95 %s · máx %s (%zu medições)\n", label,
                    formatLatency(percentileLatency(values, 0.0)).c_str(), formatLatency(percentileLatency(values, 50.0)).c_str(),
                    formatLatency(percentileLatency(values, 95.0)).c_str(), formatLatency(percentileLatency(values, 100.0)).c_str(),
                    values.size());
      };
      printLatencyStatistics("Latência até o poll (late latch)", inputLatencies);
      printLatencyStatistics("Latência até a submissão (retorno do endFrame)", submittedLatencies);
      printLatencyStatistics("Latência até a conclusão GPU (FrameInfo)", gpuCompleteLatencies);
      printLatencyStatistics("Latência até o retorno do flush (slot seguinte)", flushLatencies);
      printLatencyStatistics("Latência latch→apresentação (estimativa: conclusão GPU + espera do vsync)", presentFromLatchEstimates);
      printLatencyStatistics("Latência tecla→apresentação (estimativa: conclusão GPU + espera do vsync)", presentEstimates);
      std::printf("Modo de latência: %s · margem %.2f ms · orçamento p95 de trabalho %.2f ms · vsyncs perdidos: %llu\n",
                  isLowLatencyMode ? "low (just-in-time)" : "vsync (slot)", framePacingTracker.marginMilliseconds(),
                  framePacingTracker.workBudgetMilliseconds(), static_cast<unsigned long long>(framePacingTracker.missedVsyncCount()));
      std::printf("Fase do vsync: erro mediano %s · erro máx %s\n",
                  formatLatency(framePacingTracker.phaseErrorMedianMilliseconds()).c_str(),
                  formatLatency(framePacingTracker.phaseErrorMaximumMilliseconds()).c_str());
      std::printf("Período do slot: %.3f ms (refresh SDL %.1f Hz%s); eventos sintéticos: %zu\n", framePeriodSeconds * 1000.0,
                  static_cast<double>(displayRefreshRateHertz), displayRefreshRateHertz > 0.0F ? "" : ", assumido 60 Hz",
                  measurements.size());
      std::printf("Quadros submetidos: %d · beginFrame falso (pulados pelo pacing): %llu\n", frameCount,
                  static_cast<unsigned long long>(renderEngine_->frameSkipCount()));
      if (const std::vector<render::FrameTimingSnapshot> timings = renderEngine_->recentFrameTimings(1); !timings.empty()) {
        const render::FrameTimingSnapshot& latestTiming = timings.front();
        std::printf("Amostra FrameInfo (frame %u): begin %lld · vsync %lld · conclusão GPU %lld · apresentação %lld · intervalo %lld ns\n",
                    latestTiming.frameIdentifier, static_cast<long long>(latestTiming.beginFrameNanoseconds),
                    static_cast<long long>(latestTiming.vsyncNanoseconds), static_cast<long long>(latestTiming.gpuFrameCompleteNanoseconds),
                    static_cast<long long>(latestTiming.displayPresentNanoseconds),
                    static_cast<long long>(latestTiming.displayPresentIntervalNanoseconds));
      }
      double loadAverage[3] = {0.0, 0.0, 0.0};
      if (getloadavg(loadAverage, 3) == 3) {
        std::printf("Carga da máquina (1/5/15 min): %.2f / %.2f / %.2f\n", loadAverage[0], loadAverage[1], loadAverage[2]);
      }
    }
    return 0;
  }

  bool saveCapturePng(const std::vector<uint8_t>& rgbaPixels) {
    SDL_Surface* surface = SDL_CreateSurface(windowWidthPixels_, windowHeightPixels_, SDL_PIXELFORMAT_RGBA32);
    if (surface == nullptr) {
      std::fprintf(stderr, "Não foi possível criar a superfície de captura: %s\n", SDL_GetError());
      return false;
    }
    for (int row = 0; row < windowHeightPixels_; ++row) {
      uint8_t* targetRow =
          static_cast<uint8_t*>(surface->pixels) + static_cast<std::size_t>(row) * static_cast<std::size_t>(surface->pitch);
      const uint8_t* sourceRow = rgbaPixels.data() + static_cast<std::size_t>(row) * static_cast<std::size_t>(windowWidthPixels_) * 4;
      std::copy_n(sourceRow, static_cast<std::size_t>(windowWidthPixels_) * 4, targetRow);
    }
    const bool saved = SDL_SavePNG(surface, options_.captureFilePath->string().c_str());
    SDL_DestroySurface(surface);
    if (!saved) {
      std::fprintf(stderr, "Não foi possível salvar a captura: %s\n", SDL_GetError());
    }
    return saved;
  }

  int runHeadlessLoop() {
    const bool isCaptureMode = options_.captureFilePath.has_value();
    const bool isLapRun = options_.isAutopilotEnabled && !isCaptureMode;
    if (isCaptureMode && options_.captureScreen == CaptureScreenKind::Menu) {
      screenKind_ = ScreenKind::Menu;
      applyScreenVisibility();
    }
    refreshHudIdentityTexts();
    hudIdentityStale_ = false;
    // Why: headless captures and lap runs use a fixed simulation step so identical arguments
    // produce identical frames, independent of wall-clock jitter between rendered frames.
    constexpr double kHeadlessSimulationStepSeconds = 1.0 / 60.0;
    double totalFrameSeconds = 0.0;
    double worstFrameSeconds = 0.0;
    int frameCount = 0;
    int settleFrames = 0;
    bool captureSaved = false;
    bool lapCompleted = false;
    while (!shouldQuit_) {
      const uint64_t frameStartCounter = SDL_GetPerformanceCounter();
      const double frameDeltaSeconds = kHeadlessSimulationStepSeconds;
      if (screenKind_ == ScreenKind::Drive && session_ != nullptr) {
        const sim::DriveInput input = options_.isAutopilotEnabled ? session_->autopilotInput() : sim::kNoDriveInput;
        lastDriveInput_ = input;
        session_->advance(input, frameDeltaSeconds);
        updateHud();
        if (session_->lastLapTimeSeconds().has_value()) {
          lapCompleted = true;
        }
      }
      publishDriveAudioState(frameDeltaSeconds);
      if (isCaptureMode && options_.captureScreen == CaptureScreenKind::Pause && screenKind_ == ScreenKind::Drive && session_ != nullptr &&
          session_->simulationTimeSeconds() >= kPauseCaptureDriveSeconds) {
        screenKind_ = ScreenKind::Paused;
        applyScreenVisibility();
        settleFrames = 0;
      }
      const bool wasFrameDrawn = renderFrame(frameDeltaSeconds);
      bool shouldCaptureNow = false;
      if (isCaptureMode) {
        if (options_.captureScreen == CaptureScreenKind::Drive) {
          if (options_.isRaceHudDemoEnabled && wasFrameDrawn) {
            settleFrames += 1;
          }
          shouldCaptureNow =
              wasFrameDrawn && session_ != nullptr &&
              (options_.isRaceHudDemoEnabled ? settleFrames >= 6 : session_->simulationTimeSeconds() >= options_.captureSeconds);
        } else {
          if (wasFrameDrawn) {
            settleFrames += 1;
          }
          // Why: a pause capture must wait for the pause itself (triggered at kPauseCaptureDriveSeconds),
          // not fire after the settle count while still driving.
          const bool pauseReady = options_.captureScreen != CaptureScreenKind::Pause || screenKind_ == ScreenKind::Paused;
          shouldCaptureNow = wasFrameDrawn && pauseReady && settleFrames >= kSettleFramesForStillCaptures;
        }
      }
      if (shouldCaptureNow) {
        // Retry while the readback comes back empty (dropped frames can blank one readback).
        std::vector<uint8_t> pixels = renderEngine_->endFrameAndReadPixelsRgba();
        bool capturedPixels = std::any_of(pixels.begin(), pixels.end(), [](const uint8_t byte) { return byte != 0; });
        for (int attempt = 0; attempt < 12 && !capturedPixels; ++attempt) {
          if (!renderFrame(frameDeltaSeconds)) {
            continue;
          }
          pixels = renderEngine_->endFrameAndReadPixelsRgba();
          capturedPixels = std::any_of(pixels.begin(), pixels.end(), [](const uint8_t byte) { return byte != 0; });
        }
        captureSaved = saveCapturePng(pixels);
        break;
      }
      if (wasFrameDrawn) {
        renderEngine_->endFrame();
      }
      const uint64_t frameEndCounter = SDL_GetPerformanceCounter();
      const double frameSeconds =
          static_cast<double>(frameEndCounter - frameStartCounter) / static_cast<double>(SDL_GetPerformanceFrequency());
      if (wasFrameDrawn) {
        totalFrameSeconds += frameSeconds;
        worstFrameSeconds = std::max(worstFrameSeconds, frameSeconds);
        frameCount += 1;
      }
      // Pace the hidden-window loop: submitting unbounded frames overflows the driver queue and starves readbacks.
      if (frameSeconds < kHeadlessSimulationStepSeconds) {
        SDL_DelayNS(
            static_cast<uint64_t>((kHeadlessSimulationStepSeconds - frameSeconds) * static_cast<double>(SDL_GetPerformanceFrequency())));
      }
      if (isLapRun && session_ != nullptr && (lapCompleted || session_->simulationTimeSeconds() > kMaximumAutopilotSeconds)) {
        break;
      }
    }
    const double averageFrameMilliseconds = frameCount > 0 ? totalFrameSeconds / static_cast<double>(frameCount) * 1000.0 : 0.0;
    std::printf("Tempo médio de quadro: %.2f ms · pior quadro: %.2f ms (%d quadros)\n", averageFrameMilliseconds,
                worstFrameSeconds * 1000.0, frameCount);
    if (isCaptureMode) {
      if (captureSaved) {
        std::printf("Captura salva em %s\n", options_.captureFilePath->string().c_str());
      }
      return captureSaved ? 0 : 1;
    }
    if (isLapRun && session_ != nullptr) {
      if (session_->lastLapTimeSeconds().has_value()) {
        std::printf("Volta completa do piloto automático: %s\n", race::formatLapTime(*session_->lastLapTimeSeconds()).c_str());
        std::printf("Melhor volta: %s\n", race::formatLapTime(session_->bestLapTimeSeconds().value_or(0.0)).c_str());
        return 0;
      }
      std::printf("O piloto automático não completou uma volta em %.0f s de simulação.\n", kMaximumAutopilotSeconds);
      return 1;
    }
    return 0;
  }

  void shutdown() {
    audioOutput_.reset();
    if (gamepad_ != nullptr) {
      SDL_CloseGamepad(gamepad_);
      gamepad_ = nullptr;
    }
    if (isRmlUiInitialized_) {
      if (settingsDocument_ != nullptr) {
        settingsDocument_->Close();
      }
      if (pauseDocument_ != nullptr) {
        pauseDocument_->Close();
      }
      if (hudDocument_ != nullptr) {
        hudDocument_->Close();
      }
      if (startDocument_ != nullptr) {
        startDocument_->Close();
      }
      settingsDocument_ = nullptr;
      pauseDocument_ = nullptr;
      hudDocument_ = nullptr;
      startDocument_ = nullptr;
      context_ = nullptr;
      Rml::Shutdown();
      isRmlUiInitialized_ = false;
    }
    session_.reset();
    renderEngine_.reset();
    platformServices_.reset();
    if (window_ != nullptr) {
      SDL_DestroyWindow(window_);
      window_ = nullptr;
    }
    systemInterface_.reset();
    SDL_Quit();
  }

  struct VehicleChoice {
    std::string identifier;
    std::string displayName;
    std::filesystem::path contractFilePath;
  };

  CommandLineOptions options_;
  bool isHeadless_ = false;
  bool shouldQuit_ = false;
  bool isRmlUiInitialized_ = false;
  bool hudIdentityStale_ = true;
  bool isTelemetryVisible_ = false;
  int windowWidthPixels_ = static_cast<int>(kWindowWidthPixels);
  int windowHeightPixels_ = static_cast<int>(kWindowHeightPixels);

  SDL_Window* window_ = nullptr;
  SDL_Gamepad* gamepad_ = nullptr;
  std::filesystem::path generatedDirectory_;
  std::filesystem::path documentsDirectory_;
  std::filesystem::path fontsDirectory_;
  std::filesystem::path materialsDirectory_;
  std::filesystem::path visualSettingsFilePath_;
  settings::VisualSettings visualSettings_;
  std::shared_ptr<const world::CircuitDefinition> circuit_;
  std::vector<VehicleChoice> vehicleChoices_;
  std::size_t selectedCarIndex_ = 0;
  sim::DrivingStyleKind selectedStyle_ = sim::DrivingStyleKind::Arcade;
  std::unique_ptr<session::DrivingSession> session_;
  std::unique_ptr<audio::SdlAudioOutput> audioOutput_;
  audio::DriveAudioController audioController_;
  sim::DriveInput lastDriveInput_;
  std::unique_ptr<render::RenderEngine> renderEngine_;
  std::unique_ptr<platform::PlatformServices> platformServices_;
  std::unique_ptr<SdlSystemInterface> systemInterface_;
  Rml::Context* context_ = nullptr;
  Rml::ElementDocument* startDocument_ = nullptr;
  Rml::ElementDocument* hudDocument_ = nullptr;
  Rml::ElementDocument* pauseDocument_ = nullptr;
  Rml::ElementDocument* settingsDocument_ = nullptr;
  std::vector<std::unique_ptr<ElementEventListener>> eventListeners_;
  std::set<SDL_Scancode> pressedScancodes_;
  std::map<std::string, std::string> hudTextCache_;
  std::vector<race::NormalizedTrackPoint> minimapTrace_;
  std::array<race::PaceRival, race::kPaceRivalCount> paceRivals_ = race::createPaceRivals(kRaceSeed);
  race::FuelTankModel fuelTank_;
  race::BestLapDeltaTracker deltaTracker_;
  race::TireThermalModel tireThermalModel_;
  race::RaceModel raceModel_;
  double lastHudSimulationSeconds_ = 0.0;
  int lastHudLapNumber_ = 1;
  std::array<double, 16> lastSpeedClusterMatrix_{};
  bool hasSpeedClusterMatrix_ = false;
  ScreenKind screenKind_ = ScreenKind::Menu;
  ScreenKind screenBeforeSettings_ = ScreenKind::Menu;
  sim::CameraMode cameraMode_ = sim::CameraMode::Chase;
  bool gamepadLeftWasPressed_ = false;
  bool gamepadRightWasPressed_ = false;
  bool gamepadUpWasPressed_ = false;
  bool gamepadDownWasPressed_ = false;
  bool gamepadSouthWasPressed_ = false;
  bool gamepadYWasPressed_ = false;
  bool gamepadStartWasPressed_ = false;
};

} // namespace

int runGameApplication(const CommandLineOptions& options, std::chrono::steady_clock::time_point processStart) {
  if (options.isBenchmarkEnabled) {
    return runBenchmark(options, processStart);
  }
  GameApplication application(options);
  return application.run();
}

} // namespace vehiclecraft::app
