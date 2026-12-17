#include "command-line.hpp"

#include <algorithm>
#include <array>
#include <exception>
#include <string>
#include <string_view>

#include "vehiclecraft/render/feature-level.hpp"

namespace vehiclecraft::app {
namespace {

using Options = CommandLineOptions;

std::expected<int, std::string> parseInteger(const std::string& text) {
  try {
    std::size_t parsedCharacters = 0;
    const int value = std::stoi(text, &parsedCharacters);
    if (parsedCharacters != text.size()) {
      return std::unexpected(std::string("inteiro inválido"));
    }
    return value;
  } catch (const std::exception&) {
    return std::unexpected(std::string("inteiro inválido"));
  }
}

std::expected<double, std::string> parseNumber(const std::string& text) {
  try {
    std::size_t parsedCharacters = 0;
    const double value = std::stod(text, &parsedCharacters);
    if (parsedCharacters != text.size()) {
      return std::unexpected(std::string("número inválido"));
    }
    return value;
  } catch (const std::exception&) {
    return std::unexpected(std::string("número inválido"));
  }
}

template <typename Value> struct Choice {
  std::string_view name;
  Value value;
};

template <typename Value, std::size_t Count>
std::optional<Value> chooseValue(const std::string& text, const std::array<Choice<Value>, Count>& choices) {
  const auto found = std::ranges::find_if(choices, [&text](const Choice<Value>& choice) { return choice.name == text; });
  return found == choices.end() ? std::nullopt : std::optional<Value>{found->value};
}

std::expected<std::pair<int, int>, std::string> parseWindowSize(const std::string& text) {
  const std::size_t separator = text.find('x');
  if (separator == std::string::npos || separator == 0 || separator + 1 >= text.size()) {
    return std::unexpected(std::string("formato inválido"));
  }
  const auto width = parseInteger(text.substr(0, separator));
  const auto height = parseInteger(text.substr(separator + 1));
  if (!width || !height || *width <= 0 || *height <= 0) {
    return std::unexpected(std::string("formato inválido"));
  }
  return std::pair<int, int>{*width, *height};
}

std::expected<void, std::string> applyBenchmarkRepeats(Options& options, const std::string& value) {
  const auto parsed = parseInteger(value);
  if (!parsed || *parsed <= 0) {
    return std::unexpected("`--benchmark-repeats` precisa ser um inteiro maior que zero");
  }
  options.benchmarkRepeats = *parsed;
  return {};
}

std::expected<void, std::string> applyBenchmarkOut(Options& options, const std::string& value) {
  options.benchmarkOutputPath = std::filesystem::path(value);
  return {};
}

std::expected<void, std::string> applyCapture(Options& options, const std::string& value) {
  options.captureFilePath = std::filesystem::path(value);
  return {};
}

std::expected<void, std::string> applyFeatureLevel(Options& options, const std::string& value) {
  const auto parsed = parseInteger(value);
  if (!parsed) {
    return std::unexpected(render::invalidFeatureLevelMessage(value));
  }
  if (const auto range = render::validateFeatureLevelRange(*parsed); !range) {
    return std::unexpected(range.error());
  }
  options.featureLevel = *parsed;
  return {};
}

std::expected<void, std::string> applyCamera(Options& options, const std::string& value) {
  static constexpr std::array<Choice<sim::CameraMode>, 3> kChoices{{
      {"chase", sim::CameraMode::Chase},
      {"hood", sim::CameraMode::Hood},
      {"orbit", sim::CameraMode::Orbit},
  }};
  const auto chosen = chooseValue(value, kChoices);
  if (!chosen) {
    return std::unexpected("câmera `" + value + "` não existe. Use chase, hood ou orbit");
  }
  options.cameraMode = chosen;
  return {};
}

std::expected<void, std::string> applyBackend(Options& options, const std::string& value) {
  static constexpr std::array<Choice<GraphicsBackendChoice>, 2> kChoices{{
      {"vulkan", GraphicsBackendChoice::Vulkan},
      {"opengl", GraphicsBackendChoice::OpenGL},
  }};
  const auto chosen = chooseValue(value, kChoices);
  if (!chosen) {
    return std::unexpected("backend `" + value + "` não existe. Use vulkan ou opengl");
  }
  options.backend = *chosen;
  return {};
}

std::expected<void, std::string> applyCar(Options& options, const std::string& value) {
  options.carIdentifier = value;
  return {};
}

std::expected<void, std::string> applyStyle(Options& options, const std::string& value) {
  static constexpr std::array<Choice<sim::DrivingStyleKind>, 2> kChoices{{
      {"arcade", sim::DrivingStyleKind::Arcade},
      {"simcade", sim::DrivingStyleKind::Simcade},
  }};
  const auto chosen = chooseValue(value, kChoices);
  if (!chosen) {
    return std::unexpected("estilo `" + value + "` não existe. Use arcade ou simcade");
  }
  options.drivingStyle = chosen;
  return {};
}

std::expected<void, std::string> applyQuitAfterSeconds(Options& options, const std::string& value) {
  const auto parsed = parseNumber(value);
  if (!parsed) {
    return std::unexpected("`--quit-after-seconds` precisa ser um número de segundos");
  }
  if (!(*parsed > 0.0)) {
    return std::unexpected("`--quit-after-seconds` precisa ser maior que zero");
  }
  options.quitAfterSeconds = *parsed;
  return {};
}

std::expected<void, std::string> applyWindowSize(Options& options, const std::string& value) {
  const auto parsed = parseWindowSize(value);
  if (!parsed) {
    return std::unexpected("`--window-size` precisa ser LARGURAxALTURA com dois inteiros positivos, ex.: 2000x1125");
  }
  options.windowSizePixels = *parsed;
  return {};
}

std::expected<void, std::string> applyLatencyMode(Options& options, const std::string& value) {
  static constexpr std::array<Choice<LatencyModeChoice>, 2> kChoices{{
      {"low", LatencyModeChoice::Low},
      {"vsync", LatencyModeChoice::Vsync},
  }};
  const auto chosen = chooseValue(value, kChoices);
  if (!chosen) {
    return std::unexpected("modo de latência `" + value + "` não existe. Use low ou vsync");
  }
  options.latencyMode = *chosen;
  return {};
}

std::expected<void, std::string> applyCaptureSeconds(Options& options, const std::string& value) {
  const auto parsed = parseNumber(value);
  if (!parsed) {
    return std::unexpected("`--capture-seconds` precisa ser um número de segundos");
  }
  if (!(*parsed > 0.0)) {
    return std::unexpected("`--capture-seconds` precisa ser maior que zero");
  }
  options.captureSeconds = *parsed;
  return {};
}

std::expected<void, std::string> applyCaptureScreen(Options& options, const std::string& value) {
  static constexpr std::array<Choice<CaptureScreenKind>, 4> kChoices{{
      {"menu", CaptureScreenKind::Menu},
      {"drive", CaptureScreenKind::Drive},
      {"pause", CaptureScreenKind::Pause},
      {"settings", CaptureScreenKind::Settings},
  }};
  const auto chosen = chooseValue(value, kChoices);
  if (!chosen) {
    return std::unexpected("tela de captura `" + value + "` não existe. Use menu, drive, pause ou settings");
  }
  options.captureScreen = *chosen;
  return {};
}

struct FlagOption {
  std::string_view name;
  bool Options::*member;
};

struct ValueOption {
  std::string_view name;
  std::expected<void, std::string> (*apply)(Options&, const std::string&);
};

constexpr std::array<FlagOption, 8> kFlagOptions{{
    {"--help", &Options::showHelp},
    {"-h", &Options::showHelp},
    {"--version", &Options::showVersion},
    {"--benchmark", &Options::isBenchmarkEnabled},
    {"--autopilot", &Options::isAutopilotEnabled},
    {"--mute", &Options::isMuted},
    {"--hud-demo", &Options::isRaceHudDemoEnabled},
    {"--measure-input-latency", &Options::isInputLatencyMeasurementEnabled},
}};

constexpr std::array<ValueOption, 13> kValueOptions{{
    {"--benchmark-repeats", applyBenchmarkRepeats},
    {"--benchmark-out", applyBenchmarkOut},
    {"--feature-level", applyFeatureLevel},
    {"--camera", applyCamera},
    {"--backend", applyBackend},
    {"--car", applyCar},
    {"--style", applyStyle},
    {"--quit-after-seconds", applyQuitAfterSeconds},
    {"--window-size", applyWindowSize},
    {"--latency-mode", applyLatencyMode},
    {"--capture", applyCapture},
    {"--capture-seconds", applyCaptureSeconds},
    {"--capture-screen", applyCaptureScreen},
}};

const FlagOption* findFlag(const std::string& argument) {
  const auto found = std::ranges::find_if(kFlagOptions, [&argument](const FlagOption& option) { return option.name == argument; });
  return found == kFlagOptions.end() ? nullptr : &*found;
}

const ValueOption* findValueOption(const std::string& argument) {
  const auto found = std::ranges::find_if(kValueOptions, [&argument](const ValueOption& option) { return option.name == argument; });
  return found == kValueOptions.end() ? nullptr : &*found;
}

} // namespace

std::expected<CommandLineOptions, std::string> parseCommandLine(const std::vector<std::string>& arguments) {
  CommandLineOptions options;
  for (std::size_t index = 0; index < arguments.size(); ++index) {
    const std::string& argument = arguments[index];
    if (const FlagOption* flag = findFlag(argument)) {
      options.*(flag->member) = true;
      continue;
    }
    const ValueOption* option = findValueOption(argument);
    if (option == nullptr) {
      return std::unexpected("opção desconhecida `" + argument + "`");
    }
    if (index + 1 >= arguments.size()) {
      return std::unexpected("a opção " + std::string(option->name) + " precisa de um valor");
    }
    auto applied = option->apply(options, arguments[++index]);
    if (!applied) {
      return std::unexpected(applied.error());
    }
  }
  return options;
}

std::string commandLineHelpText() {
  return "VehicleCraft — Dirigir (jogo nativo C++)\n"
         "\n"
         "Uso: vehiclecraft-game [opções]\n"
         "\n"
         "  --help                     mostra esta ajuda\n"
         "  --version                  mostra tipo de build, otimização e commit\n"
         "  --feature-level " +
         render::validFeatureLevelPipeText() +
         "    nível de recursos do Filament (erro se o backend não suportar)\n"
         "  --camera chase|hood|orbit  câmera inicial (padrão: chase)\n"
         "  --benchmark                roda uma volta completa no piloto automático com passo fixo e\n"
         "                             emite o JSON de desempenho (modo sem janela; exige build otimizado)\n"
         "  --benchmark-repeats <n>    repetições do benchmark (padrão: 5)\n"
         "  --benchmark-out <arq.json> grava o JSON do benchmark no arquivo (padrão: stdout)\n"
         "  --backend vulkan|opengl    backend gráfico (padrão: vulkan)\n"
         "  --car <id>                 carro inicial (padrão: o primeiro exportado)\n"
         "  --style arcade|simcade     estilo de direção (padrão: arcade)\n"
         "  --autopilot                o piloto automático dirige sozinho; sem --capture,\n"
         "                             roda até completar uma volta e sai\n"
         "  --capture <arquivo.png>    salva uma imagem ao fim da simulação (modo sem janela)\n"
         "  --capture-seconds <n>      segundos de simulação antes da captura (padrão: 6)\n"
         "  --capture-screen menu|drive|pause|settings\n"
         "                             tela capturada (padrão: drive)\n"
         "  --window-size <L>x<A>      tamanho inicial da janela/captura (padrão: 1280x720)\n"
         "  --hud-demo                 demonstração do HUD de corrida: fundo liso e valores da referência\n"
         "  --mute                     desliga o som procedural do motor, dos pneus e do nitro\n"
         "  --quit-after-seconds <n>   fecha a janela interativa após n segundos (teste)\n"
         "  --latency-mode low|vsync   ritmo do laço interativo: low = latch just-in-time antes do\n"
         "                             vsync (padrão); vsync = slot fixo por quadro\n"
         "  --measure-input-latency    mede a latência tecla→apresentação com 100 teclas sintéticas\n"
         "                             (SDL_PushEvent, fases aleatórias, máx. 25 s); imprime min/mediana/p95/máx\n"
         "\n"
         "Controles: W/↑ acelera, S/↓ freia e dá ré, A/D ou ←/→ viram, Espaço freio de mão,\n"
         "N ou Shift esquerdo é o nitro (arcade), E/Q sobem e descem marcha no câmbio manual (sim-cade),\n"
         "R reinicia na largada, C troca a câmera, T mostra a telemetria de pneus/nitro/temperatura,\n"
         "Esc pausa (lá ficam os toggles de assistência). Gamepad também funciona.\n"
         "A tela inicial exige os arquivos exportados: rode `npm run game:assets` na raiz do "
         "repositório.\n";
}

} // namespace vehiclecraft::app
