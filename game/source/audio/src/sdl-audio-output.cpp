#include "vehiclecraft/audio/sdl-audio-output.hpp"

#include <algorithm>
#include <array>
#include <cmath>

namespace vehiclecraft::audio {
namespace {

constexpr unsigned int kIgnitionCutFlag = 1U << 0U;
constexpr unsigned int kNitroActiveFlag = 1U << 1U;
// Chunk rendered per SDL_PutAudioStreamData call, on the audio thread's stack (no allocation there).
constexpr std::size_t kCallbackScratchSampleCount = 1024;

float finiteFloatOrZero(const double value) {
  return std::isfinite(value) ? static_cast<float>(value) : 0.0F;
}

} // namespace

SdlAudioOutput::SdlAudioOutput(const double sampleRateHertz, const int cylinderCount)
    : synthesizer_(sampleRateHertz, cylinderCount), cylinderCount_(synthesizer_.cylinderCount()) {}

SdlAudioOutput::~SdlAudioOutput() {
  close();
}

bool SdlAudioOutput::open(std::string& errorMessage) {
  if (stream_ != nullptr) {
    return true;
  }
  if (!SDL_InitSubSystem(SDL_INIT_AUDIO)) {
    errorMessage = SDL_GetError();
    return false;
  }
  SDL_AudioSpec specification;
  specification.format = SDL_AUDIO_F32;
  specification.channels = 1;
  specification.freq = static_cast<int>(synthesizer_.sampleRateHertz());
  stream_ = SDL_OpenAudioDeviceStream(SDL_AUDIO_DEVICE_DEFAULT_PLAYBACK, &specification, &SdlAudioOutput::audioStreamCallback, this);
  if (stream_ == nullptr) {
    errorMessage = SDL_GetError();
    SDL_QuitSubSystem(SDL_INIT_AUDIO);
    return false;
  }
  if (!SDL_ResumeAudioStreamDevice(stream_)) {
    errorMessage = SDL_GetError();
    SDL_DestroyAudioStream(stream_);
    stream_ = nullptr;
    SDL_QuitSubSystem(SDL_INIT_AUDIO);
    return false;
  }
  return true;
}

void SdlAudioOutput::close() {
  if (stream_ != nullptr) {
    SDL_DestroyAudioStream(stream_);
    stream_ = nullptr;
    SDL_QuitSubSystem(SDL_INIT_AUDIO);
  }
}

void SdlAudioOutput::publishState(const DriveAudioState& state) {
  revolutionsPerMinute_.store(finiteFloatOrZero(state.revolutionsPerMinute), std::memory_order_relaxed);
  idleRevolutionsPerMinute_.store(finiteFloatOrZero(state.idleRevolutionsPerMinute), std::memory_order_relaxed);
  redlineRevolutionsPerMinute_.store(finiteFloatOrZero(state.redlineRevolutionsPerMinute), std::memory_order_relaxed);
  cylinderCount_.store(state.cylinderCount, std::memory_order_relaxed);
  throttleFraction_.store(finiteFloatOrZero(state.throttleFraction), std::memory_order_relaxed);
  speedMetersPerSecond_.store(finiteFloatOrZero(state.speedMetersPerSecond), std::memory_order_relaxed);
  slipSeverityFraction_.store(finiteFloatOrZero(state.slipSeverityFraction), std::memory_order_relaxed);
  brakePressureFraction_.store(finiteFloatOrZero(state.brakePressureFraction), std::memory_order_relaxed);
  masterVolumeFraction_.store(finiteFloatOrZero(state.masterVolumeFraction), std::memory_order_relaxed);
  surfaceKind_.store(static_cast<int>(state.surfaceKind), std::memory_order_relaxed);
  unsigned int flags = 0;
  if (state.isIgnitionCut) {
    flags |= kIgnitionCutFlag;
  }
  if (state.isNitroActive) {
    flags |= kNitroActiveFlag;
  }
  flags_.store(flags, std::memory_order_relaxed);
}

DriveAudioState SdlAudioOutput::loadMailboxState() const {
  DriveAudioState state;
  state.revolutionsPerMinute = revolutionsPerMinute_.load(std::memory_order_relaxed);
  state.idleRevolutionsPerMinute = idleRevolutionsPerMinute_.load(std::memory_order_relaxed);
  state.redlineRevolutionsPerMinute = redlineRevolutionsPerMinute_.load(std::memory_order_relaxed);
  state.cylinderCount = cylinderCount_.load(std::memory_order_relaxed);
  state.throttleFraction = throttleFraction_.load(std::memory_order_relaxed);
  state.speedMetersPerSecond = speedMetersPerSecond_.load(std::memory_order_relaxed);
  state.slipSeverityFraction = slipSeverityFraction_.load(std::memory_order_relaxed);
  state.brakePressureFraction = brakePressureFraction_.load(std::memory_order_relaxed);
  state.masterVolumeFraction = masterVolumeFraction_.load(std::memory_order_relaxed);
  const int surfaceKind = surfaceKind_.load(std::memory_order_relaxed);
  state.surfaceKind =
      surfaceKind == static_cast<int>(AudioSurfaceKind::Sidewalk)
          ? AudioSurfaceKind::Sidewalk
          : (surfaceKind == static_cast<int>(AudioSurfaceKind::Grass) ? AudioSurfaceKind::Grass : AudioSurfaceKind::Asphalt);
  const unsigned int flags = flags_.load(std::memory_order_relaxed);
  state.isIgnitionCut = (flags & kIgnitionCutFlag) != 0U;
  state.isNitroActive = (flags & kNitroActiveFlag) != 0U;
  return state;
}

void SdlAudioOutput::renderCurrentlyNeededSamples(SDL_AudioStream* const stream, const int additionalAmount) {
  std::array<float, kCallbackScratchSampleCount> scratchSamples{};
  const DriveAudioState state = loadMailboxState();
  int remainingBytes = additionalAmount;
  while (remainingBytes > 0) {
    const std::size_t samplesToRender =
        std::min<std::size_t>(static_cast<std::size_t>(remainingBytes) / sizeof(float), scratchSamples.size());
    if (samplesToRender == 0) {
      break;
    }
    synthesizer_.renderSamples(scratchSamples.data(), samplesToRender, state);
    const int bytesToPut = static_cast<int>(samplesToRender * sizeof(float));
    if (!SDL_PutAudioStreamData(stream, scratchSamples.data(), bytesToPut)) {
      break;
    }
    remainingBytes -= bytesToPut;
  }
}

void SDLCALL SdlAudioOutput::audioStreamCallback(void* const userdata, SDL_AudioStream* const stream, const int additionalAmount,
                                                 const int totalAmount) {
  (void)totalAmount;
  if (userdata == nullptr || stream == nullptr || additionalAmount <= 0) {
    return;
  }
  static_cast<SdlAudioOutput*>(userdata)->renderCurrentlyNeededSamples(stream, additionalAmount);
}

} // namespace vehiclecraft::audio
