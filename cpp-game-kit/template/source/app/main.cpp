#include "render/render-engine.hpp"
#include "sim/simulation.hpp"

#include <SDL3/SDL.h>

#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string_view>

namespace {

constexpr std::uint32_t windowWidthPixels = 640;
constexpr std::uint32_t windowHeightPixels = 480;
// The accumulator never catches up more than this per rendered frame, so a
// long hitch cannot spiral the simulation.
constexpr double maximumAccumulatedSeconds = 0.25;

struct CommandLineOptions {
  long long maximumFrames = 0; // 0 means: run until quit.
  game::render::RenderBackend backend = game::render::RenderBackend::Vulkan;
};

bool parsePositiveInteger(const char* text, long long& value) {
  char* endPointer = nullptr;
  const long long parsed = std::strtoll(text, &endPointer, 10);
  if (parsed < 0 || endPointer == text || *endPointer != '\0') {
    return false;
  }
  value = parsed;
  return true;
}

bool parseOptions(int argumentCount, char** arguments, CommandLineOptions& options) {
  for (int index = 1; index < argumentCount; ++index) {
    const std::string_view argument(arguments[index]);
    if (argument == "--frames" && index + 1 < argumentCount) {
      if (!parsePositiveInteger(arguments[++index], options.maximumFrames)) {
        return false;
      }
    } else if (argument == "--backend" && index + 1 < argumentCount) {
      const std::string_view backendName(arguments[++index]);
      if (backendName == "vulkan") {
        options.backend = game::render::RenderBackend::Vulkan;
      } else if (backendName == "opengl") {
        options.backend = game::render::RenderBackend::OpenGl;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }
  return true;
}

const char* backendName(game::render::RenderBackend backend) {
  return backend == game::render::RenderBackend::Vulkan ? "vulkan" : "opengl";
}

// Runs the frame loop until quit or the frame budget ends. The engine is
// owned by the caller so its destruction order against the window is explicit.
void runFrameLoop(game::render::RenderEngine& renderEngine,
                  long long maximumFrames,
                  long long& renderedFrames,
                  game::simulation::SimulationState& state) {
  const game::simulation::SimulationInput neutralInput;
  double accumulatedSeconds = 0.0;
  std::uint64_t previousTickNanoseconds = SDL_GetTicksNS();
  renderedFrames = 0;
  bool isQuitRequested = false;

  while (!isQuitRequested) {
    SDL_Event event;
    while (SDL_PollEvent(&event)) {
      if (event.type == SDL_EVENT_QUIT ||
          (event.type == SDL_EVENT_KEY_DOWN && event.key.key == SDLK_ESCAPE)) {
        isQuitRequested = true;
      }
    }

    const std::uint64_t currentTickNanoseconds = SDL_GetTicksNS();
    const double elapsedSeconds =
      static_cast<double>(currentTickNanoseconds - previousTickNanoseconds) * 1e-9;
    previousTickNanoseconds = currentTickNanoseconds;
    accumulatedSeconds += elapsedSeconds;
    if (accumulatedSeconds > maximumAccumulatedSeconds) {
      accumulatedSeconds = maximumAccumulatedSeconds;
    }
    while (accumulatedSeconds >= game::simulation::fixedStepSeconds) {
      state =
        game::simulation::stepSimulation(state, neutralInput, game::simulation::fixedStepSeconds);
      accumulatedSeconds -= game::simulation::fixedStepSeconds;
    }

    if (renderEngine.renderFrame()) {
      ++renderedFrames;
    }
    if (maximumFrames > 0 && renderedFrames >= maximumFrames) {
      break;
    }
  }
}

} // namespace

int main(int argc, char** argv) {
  CommandLineOptions options;
  if (!parseOptions(argc, argv, options)) {
    std::fprintf(stderr,
                 "usage: game-app [--frames <count>] "
                 "[--backend vulkan|opengl]\n");
    return 2;
  }

  // The session is Wayland; X11 goes through XWayland and gives Filament the
  // ordinary X11 window handle its Vulkan surface expects.
  SDL_SetHint(SDL_HINT_VIDEO_DRIVER, "x11");
  if (!SDL_Init(SDL_INIT_VIDEO)) {
    std::fprintf(stderr, "SDL init failed: %s\n", SDL_GetError());
    return 1;
  }
  SDL_Window* window = SDL_CreateWindow("game template", windowWidthPixels, windowHeightPixels, 0);
  if (window == nullptr) {
    std::fprintf(stderr, "window creation failed: %s\n", SDL_GetError());
    SDL_Quit();
    return 1;
  }

  void* nativeWindow = nullptr;
  if (options.backend == game::render::RenderBackend::Vulkan) {
    const SDL_PropertiesID windowProperties = SDL_GetWindowProperties(window);
    const std::int64_t x11WindowIdentifier =
      SDL_GetNumberProperty(windowProperties, SDL_PROP_WINDOW_X11_WINDOW_NUMBER, 0);
    // Filament takes the X11 identifier as an opaque native handle; this is
    // the one pointer conversion the platform boundary cannot avoid.
    nativeWindow = reinterpret_cast<void*>(static_cast<std::uintptr_t>(x11WindowIdentifier));
  }
  // OpenGL passes nullptr and renders offscreen: see RenderEngine.

  int exitCode = 0;
  long long renderedFrames = 0;
  game::simulation::SimulationState state;
  {
    auto renderEngine = game::render::RenderEngine::create(
      options.backend, nativeWindow, windowWidthPixels, windowHeightPixels);
    if (!renderEngine.has_value()) {
      std::fprintf(
        stderr, "render engine creation failed (%d)\n", static_cast<int>(renderEngine.error()));
      exitCode = 1;
    } else {
      runFrameLoop(*renderEngine, options.maximumFrames, renderedFrames, state);
    }
    // The engine is destroyed at the end of this scope, before its window.
  }

  if (exitCode == 0) {
    std::printf("game-app: backend=%s frames=%lld speed=%.2f m/s\n",
                backendName(options.backend),
                renderedFrames,
                state.speedMetersPerSecond);
  }
  SDL_DestroyWindow(window);
  SDL_Quit();
  return exitCode;
}
