#pragma once

#include <cstddef>
#include <optional>
#include <vector>

#include "vehiclecraft/sim/drive-physics.hpp"
#include "vehiclecraft/sim/vehicle-physics.hpp"

namespace vehiclecraft::audio {

// Procedural driving sound (backlog item G4), ported in design from the studio synthesizer in `src/core/audio/`
// (our own MIT code): firing-order exhaust pulses through filters, throttle-shaped loudness, an ignition gate for
// gear changes and the rev limiter, backfire pops on lift-off, and tire slip/rolling voices by surface. Samples
// are generated sample by sample; there are no audio files. This layer knows no SDL and no device: it turns a
// `DriveAudioState` into a mono float buffer deterministically (same state sequence → same samples).

// Surface of the contact patch, mirroring `sim::TrackSurfaceKind` (asphalt, the sidewalk/curb band, grass).
enum class AudioSurfaceKind { Asphalt, Sidewalk, Grass };

// Cylinder count used when the vehicle contract carries none (see the world loader's recipe reading).
inline constexpr int kDefaultEngineCylinderCount = 4;

// Raw per-frame reading the controller smooths into a `DriveAudioState`. Plain values, no sim types.
struct DriveAudioReading {
  double revolutionsPerMinute = 0.0;
  double idleRevolutionsPerMinute = 0.0;
  double redlineRevolutionsPerMinute = 0.0;
  int cylinderCount = kDefaultEngineCylinderCount;
  int gearIndex = 0;
  bool isThrottlePressed = false;
  bool isBrakePressed = false;
  bool isHandbrakeEngaged = false;
  // True while the physics reports its gear-change no-traction window (`shiftTimerSeconds > 0`).
  bool isGearShiftCutActive = false;
  // True in reverse gear (manual box), for the derivation only.
  bool isReverseGearSelected = false;
  double speedMetersPerSecond = 0.0;
  // 0 = clean rolling; toward 1 = the contact patch is sliding (derived in `driveAudioReadingFromState`).
  double slipSeverityFraction = 0.0;
  // 0–1 brake pressure asked of the tire/brake voices (the sim input is binary; 0.85 while pressed).
  double brakePressureFraction = 0.0;
  bool isNitroActive = false;
  bool isAirborne = false;
  AudioSurfaceKind surfaceKind = AudioSurfaceKind::Asphalt;
};

// One block target for the synthesizer, already smoothed/interpreted by `DriveAudioController` and sanitized at
// render time. The synthesizer linearly interpolates numeric fields from the previous block across this one.
struct DriveAudioState {
  double revolutionsPerMinute = 0.0;
  double idleRevolutionsPerMinute = 0.0;
  double redlineRevolutionsPerMinute = 0.0;
  int cylinderCount = kDefaultEngineCylinderCount;
  // 0 (pedal up) to 1 (floored): how much energy each firing carries, after smoothing and the downshift blip.
  double throttleFraction = 0.0;
  // While true the exhaust fades out (gear change or rev limiter) and back in when it ends.
  bool isIgnitionCut = false;
  double speedMetersPerSecond = 0.0;
  double slipSeverityFraction = 0.0;
  double brakePressureFraction = 0.0;
  bool isNitroActive = false;
  AudioSurfaceKind surfaceKind = AudioSurfaceKind::Asphalt;
  // 0–1 master volume (already zero while muted/paused).
  double masterVolumeFraction = 0.0;
};

// Derives a reading from the simulation state, the input of the last step and the car's physics summary (when it
// has one). Slip severity combines grip use past the limit, slip angles past their peak, body sideslip past 8°,
// handbrake, wheelspin and wheel lockup; in the air there is no contact and the severity is zero. When the state
// reports no engine speed (the kinematic fallback car), a documented speed-based estimate stands in.
DriveAudioReading driveAudioReadingFromState(const sim::DriveState& state, const sim::DriveInput& input,
                                             const std::optional<sim::VehiclePhysicsSummary>& physicsSummary,
                                             sim::TrackSurfaceKind surfaceKind, int cylinderCount);

// Turns readings into block states: throttle smoothing (rise 4/s, fall 6/s), a 0.12 s ignition cut on every gear
// change, the rev-limiter cut cycle near the redline, and a throttle blip after a downshift. Deterministic in the
// reading sequence; `deltaSeconds` is the wall-clock span each reading covers.
class DriveAudioController {
public:
  void setMasterVolumeFraction(double volumeFraction) {
    masterVolumeFraction_ = volumeFraction;
  }
  void setMuted(bool isMuted) {
    isMuted_ = isMuted;
  }

  DriveAudioState update(const DriveAudioReading& reading, double deltaSeconds);

private:
  double followThrottle(bool isPressed, double deltaSeconds);
  bool isLimiterCutting(const DriveAudioReading& reading, double deltaSeconds);

  double masterVolumeFraction_ = 0.8;
  bool isMuted_ = false;
  double throttleFraction_ = 0.0;
  double gearChangeCutRemainingSeconds_ = 0.0;
  double limiterClockSeconds_ = 0.0;
  double downshiftBlipRemainingSeconds_ = 0.0;
  int previousGearIndex_ = 0;
  bool hasPreviousGearIndex_ = false;
};

// Sample-by-sample synthesizer. Firing frequency is `rpm/60 · cylinders/2` (four-stroke); each firing opens an
// exhaust pulse shaped over its firing interval, the pulses sum through a collector low-pass whose cutoff follows
// the throttle, a DC blocker makes the train bipolar, and a soft limiter bounds the master mix to [-1, 1].
class DriveAudioSynthesizer {
public:
  DriveAudioSynthesizer(double sampleRateHertz, int cylinderCount, unsigned long long noiseSeed = 0x5EED1234ULL);

  // Renders `sampleCount` mono samples into `outputSamples` (no allocation, no locking; safe for an audio thread
  // as long as only one thread calls it). Non-finite or out-of-range state fields are sanitized on entry.
  void renderSamples(float* outputSamples, std::size_t sampleCount, const DriveAudioState& targetState);

  [[nodiscard]] double sampleRateHertz() const {
    return sampleRateHertz_;
  }
  [[nodiscard]] int cylinderCount() const {
    return cylinderCount_;
  }

private:
  // First-order low-pass (`alpha = dt/(rc+dt)`); also the DC blocker when fed `input - output`.
  struct OnePoleLowPassFilter {
    double alpha = 1.0;
    double state = 0.0;
    void setCutoff(double cutoffHertz, double sampleRateHertz);
    double process(double inputSample);
  };
  // RBJ constant-peak-gain band-pass biquad at a fixed centre; one exhaust/tire mode each.
  struct BandPassFilter {
    double feedForwardCoefficient = 0.0;
    double feedbackCoefficient1 = 0.0;
    double feedbackCoefficient2 = 0.0;
    double previousInput1 = 0.0;
    double previousInput2 = 0.0;
    double previousOutput1 = 0.0;
    double previousOutput2 = 0.0;
    void configure(double centerHertz, double qualityFactor, double sampleRateHertz);
    double process(double inputSample);
  };

  double renderSample(const DriveAudioState& interpolatedState);
  double nextNoiseSample();
  double exhaustPressureOf(const DriveAudioState& state);
  double tireAndBrakeSignalOf(const DriveAudioState& state);
  double backfireSignalOf(const DriveAudioState& state);
  void updateCylinderCount(int requestedCylinderCount);

  double sampleRateHertz_;
  int cylinderCount_;
  unsigned long long noiseState_;
  // Per-cylinder firing energy bias (±5%), precomputed for the largest supported layout so a mid-stream change of
  // cylinder count never allocates or reseeds.
  std::vector<double> cylinderBiases_;
  int nextCylinderIndex_ = 0;
  double degreesSinceFiring_ = 0.0;
  double currentFiringEnergy_ = 0.0;
  double tonePhaseTurns_ = 0.0;
  double ignitionGate_ = 1.0;
  double smoothedThrottleFraction_ = 0.0;
  double nitroLevel_ = 0.0;
  DriveAudioState previousState_;
  bool hasPreviousState_ = false;
  OnePoleLowPassFilter exhaustLowPassFilter_;
  OnePoleLowPassFilter dcBlockerFilter_;
  OnePoleLowPassFilter roadLowPassFilter_;
  OnePoleLowPassFilter squealWobbleFilter_;
  BandPassFilter slipBandPassFilter_;
  BandPassFilter brakeBandPassFilter_;
  BandPassFilter nitroBandPassFilter_;
  double squealPhaseRadians_ = 0.0;
  // Backfire pool (unburned fuel) behind exhaust pops on lift-off and after cuts.
  double exhaustFuelPool_ = 0.0;
  double recentLoad_ = 0.0;
  double popLevel_ = 0.0;
  double popAgeSeconds_ = 1.0;
  double popCooldownSeconds_ = 0.0;
  bool wasIgnitionCut_ = false;
  double previousThrottleFraction_ = 0.0;
};

} // namespace vehiclecraft::audio
