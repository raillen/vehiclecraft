#pragma once

#include <atomic>
#include <string>

#include <SDL3/SDL.h>

#include "vehiclecraft/audio/drive-audio.hpp"

namespace vehiclecraft::audio {

// Thin SDL3 bridge between the pure synthesizer and the playback device. The audio callback runs on SDL's
// thread: it only reads an atomic mailbox (published lock-free by the main thread, never allocated or locked)
// and renders into a fixed stack buffer. Opening is best-effort — without a device the game simply stays silent.
class SdlAudioOutput {
public:
  SdlAudioOutput(double sampleRateHertz, int cylinderCount);
  ~SdlAudioOutput();

  SdlAudioOutput(const SdlAudioOutput&) = delete;
  SdlAudioOutput& operator=(const SdlAudioOutput&) = delete;

  // Opens the default playback device and starts the stream. On failure returns false with a Portuguese message
  // in `errorMessage` and leaves the output closed (the caller warns and keeps playing without sound).
  bool open(std::string& errorMessage);
  void close();
  [[nodiscard]] bool isOpen() const {
    return stream_ != nullptr;
  }

  // Hands the latest block state to the audio thread through the mailbox. Lock-free, allocation-free.
  void publishState(const DriveAudioState& state);
  // Reads the atomic mailbox without touching the device (safe from any thread; used by tests/diagnostics).
  [[nodiscard]] DriveAudioState publishedState() const {
    return loadMailboxState();
  }

private:
  static void SDLCALL audioStreamCallback(void* userdata, SDL_AudioStream* stream, int additionalAmount, int totalAmount);
  void renderCurrentlyNeededSamples(SDL_AudioStream* stream, int additionalAmount);
  DriveAudioState loadMailboxState() const;

  // Declared before the stream so the synthesizer (touched only by the callback) outlives it on destruction;
  // `close()` in the destructor stops the stream before either member dies, belt and braces.
  DriveAudioSynthesizer synthesizer_;
  SDL_AudioStream* stream_ = nullptr;

  std::atomic<float> revolutionsPerMinute_{0.0F};
  std::atomic<float> idleRevolutionsPerMinute_{0.0F};
  std::atomic<float> redlineRevolutionsPerMinute_{0.0F};
  std::atomic<int> cylinderCount_{kDefaultEngineCylinderCount};
  std::atomic<float> throttleFraction_{0.0F};
  std::atomic<float> speedMetersPerSecond_{0.0F};
  std::atomic<float> slipSeverityFraction_{0.0F};
  std::atomic<float> brakePressureFraction_{0.0F};
  std::atomic<float> masterVolumeFraction_{0.0F};
  std::atomic<int> surfaceKind_{0};
  // Bit 0: ignition cut. Bit 1: nitro active.
  std::atomic<unsigned int> flags_{0};
};

} // namespace vehiclecraft::audio
