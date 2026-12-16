#pragma once

#include <expected>
#include <filesystem>
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include "vehiclecraft/platform/platform-services.hpp"
#include "vehiclecraft/render/render-engine.hpp"
#include "vehiclecraft/session/driving-session.hpp"
#include "vehiclecraft/world/circuit-contract.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"

namespace vehiclecraft::app {

enum class GraphicsBackendChoice { Vulkan, OpenGL };
enum class CaptureScreenKind { Menu, Drive, Pause };
// Interactive frame pacing: Low latches input just-in-time before the next vsync (default);
// Vsync is the plain slot-grid pacing (sleep to the next frame slot, then latch).
enum class LatencyModeChoice { Low, Vsync };

struct CommandLineOptions {
  GraphicsBackendChoice backend = GraphicsBackendChoice::Vulkan;
  std::optional<std::string> carIdentifier;
  std::optional<sim::DrivingStyleKind> drivingStyle;
  std::optional<std::filesystem::path> captureFilePath;
  double captureSeconds = 6.0;
  CaptureScreenKind captureScreen = CaptureScreenKind::Drive;
  std::optional<std::pair<int, int>> windowSizePixels;
  bool isRaceHudDemoEnabled = false;
  bool isAutopilotEnabled = false;
  bool isMuted = false;
  bool isInputLatencyMeasurementEnabled = false;
  LatencyModeChoice latencyMode = LatencyModeChoice::Low;
  std::optional<double> quitAfterSeconds;
  bool showHelp = false;
};

// Parses the command line; on error returns the message (in Portuguese) and the caller prints the help.
std::expected<CommandLineOptions, std::string> parseCommandLine(const std::vector<std::string>& arguments);
std::string commandLineHelpText();

// Runs the game: interactive window by default, headless capture/autopilot with the matching flags.
// Returns the process exit code (0 on a clean run).
int runGameApplication(const CommandLineOptions& options);

} // namespace vehiclecraft::app
