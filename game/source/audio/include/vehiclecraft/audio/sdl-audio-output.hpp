#pragma once

#include <array>
#include <atomic>
#include <cstdint>
#include <string>

#include <SDL3/SDL.h>

#include "vehiclecraft/audio/drive-audio.hpp"

namespace vehiclecraft::audio {

// Lock-free, allocation-free triple-buffer mailbox for single-producer/single-consumer audio state handoff.
// Guarantees coherent snapshots with zero logical tearing across fields.
class AudioStateMailbox {
public:
  explicit AudioStateMailbox(const DriveAudioState& initialState = {}) {
    slots_.fill(initialState);
  }

  void publish(const DriveAudioState& state) {
    slots_[writeSlot_] = state;
    const uint8_t packed = static_cast<uint8_t>((writeSlot_ << 1U) | 1U);
    const uint8_t previous = sharedSlotAndDirty_.exchange(packed, std::memory_order_acq_rel);
    writeSlot_ = static_cast<std::size_t>(previous >> 1U);
  }

  DriveAudioState consume() {
    const uint8_t current = sharedSlotAndDirty_.load(std::memory_order_acquire);
    if ((current & 1U) != 0U) {
      const uint8_t nextShared = static_cast<uint8_t>(readSlot_ << 1U);
      const uint8_t latest = sharedSlotAndDirty_.exchange(nextShared, std::memory_order_acq_rel);
      readSlot_ = static_cast<std::size_t>(latest >> 1U);
    }
    return slots_[readSlot_];
  }

private:
  std::array<DriveAudioState, 3> slots_{};
  std::size_t writeSlot_ = 0;
  std::size_t readSlot_ = 1;
  // Bit 0: dirty flag; upper bits: slot index owned by the handoff slot (starts at 2, clean).
  std::atomic<uint8_t> sharedSlotAndDirty_{static_cast<uint8_t>(2U << 1U)};
};

// Thin SDL3 bridge between the pure synthesizer and the playback device. The audio callback runs on SDL's
// thread: it reads whole coherent snapshots from the triple-buffer mailbox (never allocated or locked)
// and renders into a fixed stack buffer. Opening is best-effort — without a device the game stays silent.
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

  // Hands the latest coherent block state to the audio thread through the triple-buffer mailbox.
  void publishState(const DriveAudioState& state);
  // Returns the latest state published on the producer thread (call from producer thread or after close()).
  [[nodiscard]] const DriveAudioState& publishedState() const {
    return lastPublishedState_;
  }
  // Returns the latest snapshot consumed by the audio thread (call only when closed, after thread join).
  [[nodiscard]] const DriveAudioState& lastConsumedState() const {
    return lastConsumedState_;
  }
  // Sample frames rendered by the audio callback so far. Proves the real SDL callback ran and consumed
  // the mailbox (tests use it instead of asserting on a private thread).
  [[nodiscard]] uint64_t renderedSampleFrameCount() const {
    return renderedSampleFrameCount_.load(std::memory_order_relaxed);
  }

private:
  static void SDLCALL audioStreamCallback(void* userdata, SDL_AudioStream* stream, int additionalAmount, int totalAmount);
  void renderCurrentlyNeededSamples(SDL_AudioStream* stream, int additionalAmount);

  // Declared before the stream so the synthesizer (touched only by the callback) outlives it on destruction;
  // `close()` in the destructor stops the stream before either member dies, belt and braces.
  DriveAudioSynthesizer synthesizer_;
  SDL_AudioStream* stream_ = nullptr;
  AudioStateMailbox mailbox_;
  DriveAudioState lastPublishedState_;
  DriveAudioState lastConsumedState_;
  std::atomic<uint64_t> renderedSampleFrameCount_{0};
};

} // namespace vehiclecraft::audio
