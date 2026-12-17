// J00 thread-safety tests (TSan): lock-free triple-buffer audio mailbox and real SDL audio callback.
#include <atomic>
#include <chrono>
#include <cstdint>
#include <string>
#include <thread>

#include <SDL3/SDL.h>
#include <catch2/catch_test_macros.hpp>

#include "vehiclecraft/audio/sdl-audio-output.hpp"

namespace {

using namespace vehiclecraft;

bool statesMatch(const audio::DriveAudioState& left, const audio::DriveAudioState& right) {
  return left.revolutionsPerMinute == right.revolutionsPerMinute && left.idleRevolutionsPerMinute == right.idleRevolutionsPerMinute &&
         left.redlineRevolutionsPerMinute == right.redlineRevolutionsPerMinute && left.cylinderCount == right.cylinderCount &&
         left.throttleFraction == right.throttleFraction && left.isIgnitionCut == right.isIgnitionCut &&
         left.isNitroActive == right.isNitroActive && left.surfaceKind == right.surfaceKind;
}

} // namespace

TEST_CASE("caixa triple-buffer do áudio entrega snapshots inteiros sem rasgo lógico (TSan)", "[j00][audio]") {
  audio::DriveAudioState stateA;
  stateA.revolutionsPerMinute = 2000.0;
  stateA.idleRevolutionsPerMinute = 800.0;
  stateA.redlineRevolutionsPerMinute = 6000.0;
  stateA.cylinderCount = 4;
  stateA.throttleFraction = 0.25;
  stateA.isNitroActive = false;
  stateA.surfaceKind = audio::AudioSurfaceKind::Asphalt;

  audio::DriveAudioState stateB;
  stateB.revolutionsPerMinute = 5500.0;
  stateB.idleRevolutionsPerMinute = 1100.0;
  stateB.redlineRevolutionsPerMinute = 7500.0;
  stateB.cylinderCount = 6;
  stateB.throttleFraction = 0.90;
  stateB.isNitroActive = true;
  stateB.surfaceKind = audio::AudioSurfaceKind::Grass;

  audio::AudioStateMailbox mailbox(stateA);
  std::atomic<bool> keepRunning{true};
  std::atomic<uint64_t> tornCount{0};
  std::atomic<uint64_t> readCount{0};
  std::thread consumer([&]() {
    while (keepRunning.load(std::memory_order_acquire)) {
      const audio::DriveAudioState snapshot = mailbox.consume();
      if (!statesMatch(snapshot, stateA) && !statesMatch(snapshot, stateB)) {
        tornCount.fetch_add(1, std::memory_order_relaxed);
      }
      readCount.fetch_add(1, std::memory_order_relaxed);
    }
  });
  for (int iteration = 0; iteration < 20000; ++iteration) {
    mailbox.publish((iteration % 2 == 0) ? stateA : stateB);
  }
  keepRunning.store(false, std::memory_order_release);
  consumer.join();
  CHECK(tornCount.load() == 0);
  CHECK(readCount.load() > 0);
}

TEST_CASE("callback real do SDL consome a caixa de áudio entre threads (TSan)", "[j00][audio]") {
  // Driver "dummy": abre um dispositivo real sem hardware para que a thread de áudio do SDL rode.
  SDL_SetHint(SDL_HINT_AUDIO_DRIVER, "dummy");
  SDL_SetHint(SDL_HINT_AUDIO_DUMMY_TIMESCALE, "0.05");
  audio::SdlAudioOutput output(48000.0, 4);
  std::string errorMessage;
  REQUIRE(output.open(errorMessage));
  REQUIRE(output.isOpen());

  audio::DriveAudioState state;
  state.revolutionsPerMinute = 2500.0;
  state.idleRevolutionsPerMinute = 900.0;
  state.redlineRevolutionsPerMinute = 6500.0;
  state.cylinderCount = 4;
  state.throttleFraction = 0.7;
  state.masterVolumeFraction = 1.0;
  state.isNitroActive = true;
  output.publishState(state);

  const auto deadline = std::chrono::steady_clock::now() + std::chrono::seconds(5);
  while (output.renderedSampleFrameCount() == 0 && std::chrono::steady_clock::now() < deadline) {
    std::this_thread::sleep_for(std::chrono::milliseconds(1));
  }
  CHECK(output.renderedSampleFrameCount() > 0);

  for (int iteration = 0; iteration < 5000; ++iteration) {
    state.revolutionsPerMinute = 1500.0 + static_cast<double>(iteration % 100);
    output.publishState(state);
  }
  output.close();
  const audio::DriveAudioState snapshot = output.publishedState();
  CHECK(snapshot.cylinderCount == 4);
  CHECK(snapshot.isNitroActive);
  CHECK(snapshot.revolutionsPerMinute >= 1500.0);
  CHECK(snapshot.revolutionsPerMinute < 1600.0);
  CHECK(output.lastConsumedState().cylinderCount == 4);
}
