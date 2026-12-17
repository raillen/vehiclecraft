#include "vehiclecraft/audio/sdl-audio-output.hpp"

#include <algorithm>
#include <array>
#include <cmath>

namespace vehiclecraft::audio {
namespace {

// Chunk rendered per SDL_PutAudioStreamData call, on the audio thread's stack (no allocation there).
constexpr std::size_t kCallbackScratchSampleCount = 1024;

double finiteDoubleOrZero(const double value) {
  return std::isfinite(value) ? value : 0.0;
}

DriveAudioState sanitizeState(const DriveAudioState& state) {
  DriveAudioState sanitized = state;
  sanitized.revolutionsPerMinute = finiteDoubleOrZero(state.revolutionsPerMinute);
  sanitized.idleRevolutionsPerMinute = finiteDoubleOrZero(state.idleRevolutionsPerMinute);
  sanitized.redlineRevolutionsPerMinute = finiteDoubleOrZero(state.redlineRevolutionsPerMinute);
  sanitized.throttleFraction = finiteDoubleOrZero(state.throttleFraction);
  sanitized.speedMetersPerSecond = finiteDoubleOrZero(state.speedMetersPerSecond);
  sanitized.slipSeverityFraction = finiteDoubleOrZero(state.slipSeverityFraction);
  sanitized.brakePressureFraction = finiteDoubleOrZero(state.brakePressureFraction);
  sanitized.masterVolumeFraction = finiteDoubleOrZero(state.masterVolumeFraction);
  return sanitized;
}

DriveAudioState initialMailboxState(const int cylinderCount) {
  DriveAudioState state;
  state.cylinderCount = cylinderCount;
  return state;
}

} // namespace

SdlAudioOutput::SdlAudioOutput(const double sampleRateHertz, const int cylinderCount)
    : synthesizer_(sampleRateHertz, cylinderCount), mailbox_(initialMailboxState(synthesizer_.cylinderCount())),
      lastPublishedState_(initialMailboxState(synthesizer_.cylinderCount())),
      lastConsumedState_(initialMailboxState(synthesizer_.cylinderCount())) {}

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
  const DriveAudioState sanitized = sanitizeState(state);
  lastPublishedState_ = sanitized;
  mailbox_.publish(sanitized);
}

void SdlAudioOutput::renderCurrentlyNeededSamples(SDL_AudioStream* const stream, const int additionalAmount) {
  std::array<float, kCallbackScratchSampleCount> scratchSamples{};
  lastConsumedState_ = mailbox_.consume();
  int remainingBytes = additionalAmount;
  while (remainingBytes > 0) {
    const std::size_t samplesToRender =
        std::min<std::size_t>(static_cast<std::size_t>(remainingBytes) / sizeof(float), scratchSamples.size());
    if (samplesToRender == 0) {
      break;
    }
    synthesizer_.renderSamples(scratchSamples.data(), samplesToRender, lastConsumedState_);
    renderedSampleFrameCount_.fetch_add(samplesToRender, std::memory_order_relaxed);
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
