#include "command-line.hpp"

#include <exception>
#include <string>
#include <vector>

namespace vehiclecraft::app {

std::expected<CommandLineOptions, std::string> parseCommandLine(const std::vector<std::string>& arguments) {
  CommandLineOptions options;
  for (std::size_t index = 0; index < arguments.size(); ++index) {
    const std::string& argument = arguments[index];
    const auto requireValue = [&arguments, index](const char* flagName) -> std::expected<std::string, std::string> {
      if (index + 1 >= arguments.size()) {
        return std::unexpected(std::string("a opção ") + flagName + " precisa de um valor");
      }
      return arguments[index + 1];
    };
    if (argument == "--help" || argument == "-h") {
      options.showHelp = true;
    } else if (argument == "--version") {
      options.showVersion = true;
    } else if (argument == "--benchmark") {
      options.isBenchmarkEnabled = true;
    } else if (argument == "--benchmark-repeats") {
      auto valueResult = requireValue("--benchmark-repeats");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      try {
        std::size_t parsedCharacters = 0;
        options.benchmarkRepeats = std::stoi(*valueResult, &parsedCharacters);
        if (parsedCharacters != valueResult->size() || options.benchmarkRepeats <= 0) {
          return std::unexpected("`--benchmark-repeats` precisa ser um inteiro maior que zero");
        }
      } catch (const std::exception&) {
        return std::unexpected("`--benchmark-repeats` precisa ser um inteiro maior que zero");
      }
    } else if (argument == "--benchmark-out") {
      auto valueResult = requireValue("--benchmark-out");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      options.benchmarkOutputPath = std::filesystem::path(*valueResult);
    } else if (argument == "--feature-level") {
      auto valueResult = requireValue("--feature-level");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      int level = -1;
      try {
        std::size_t parsedCharacters = 0;
        level = std::stoi(*valueResult, &parsedCharacters);
        if (parsedCharacters != valueResult->size() || level < 0 || level > 3) {
          level = -1;
        }
      } catch (const std::exception&) {
        level = -1;
      }
      if (level < 0) {
        return std::unexpected("feature level `" + *valueResult + "` não existe. Use 0, 1, 2 ou 3");
      }
      options.featureLevel = level;
    } else if (argument == "--camera") {
      auto valueResult = requireValue("--camera");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      if (*valueResult == "chase") {
        options.cameraMode = sim::CameraMode::Chase;
      } else if (*valueResult == "hood") {
        options.cameraMode = sim::CameraMode::Hood;
      } else if (*valueResult == "orbit") {
        options.cameraMode = sim::CameraMode::Orbit;
      } else {
        return std::unexpected("câmera `" + *valueResult + "` não existe. Use chase, hood ou orbit");
      }
    } else if (argument == "--backend") {
      auto valueResult = requireValue("--backend");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      if (*valueResult == "vulkan") {
        options.backend = GraphicsBackendChoice::Vulkan;
      } else if (*valueResult == "opengl") {
        options.backend = GraphicsBackendChoice::OpenGL;
      } else {
        return std::unexpected("backend `" + *valueResult + "` não existe. Use vulkan ou opengl");
      }
    } else if (argument == "--car") {
      auto valueResult = requireValue("--car");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      options.carIdentifier = *valueResult;
    } else if (argument == "--style") {
      auto valueResult = requireValue("--style");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      if (*valueResult == "arcade") {
        options.drivingStyle = sim::DrivingStyleKind::Arcade;
      } else if (*valueResult == "simcade") {
        options.drivingStyle = sim::DrivingStyleKind::Simcade;
      } else {
        return std::unexpected("estilo `" + *valueResult + "` não existe. Use arcade ou simcade");
      }
    } else if (argument == "--quit-after-seconds") {
      auto valueResult = requireValue("--quit-after-seconds");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      try {
        options.quitAfterSeconds = std::stod(*valueResult);
      } catch (const std::exception&) {
        return std::unexpected("`--quit-after-seconds` precisa ser um número de segundos");
      }
      if (!(options.quitAfterSeconds.value_or(0.0) > 0.0)) {
        return std::unexpected("`--quit-after-seconds` precisa ser maior que zero");
      }
    } else if (argument == "--autopilot") {
      options.isAutopilotEnabled = true;
    } else if (argument == "--mute") {
      options.isMuted = true;
    } else if (argument == "--hud-demo") {
      options.isRaceHudDemoEnabled = true;
    } else if (argument == "--window-size") {
      auto valueResult = requireValue("--window-size");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      const std::size_t separator = valueResult->find('x');
      bool isValid = separator != std::string::npos && separator > 0 && separator + 1 < valueResult->size();
      int width = 0;
      int height = 0;
      if (isValid) {
        try {
          std::size_t parsedCharacters = 0;
          width = std::stoi(valueResult->substr(0, separator), &parsedCharacters);
          isValid = parsedCharacters == separator;
          height = std::stoi(valueResult->substr(separator + 1), &parsedCharacters);
          isValid = isValid && parsedCharacters == valueResult->size() - separator - 1;
        } catch (const std::exception&) {
          isValid = false;
        }
      }
      if (!isValid || width <= 0 || height <= 0) {
        return std::unexpected("`--window-size` precisa ser LARGURAxALTURA com dois inteiros positivos, ex.: 2000x1125");
      }
      options.windowSizePixels = std::make_pair(width, height);
    } else if (argument == "--measure-input-latency") {
      options.isInputLatencyMeasurementEnabled = true;
    } else if (argument == "--latency-mode") {
      auto valueResult = requireValue("--latency-mode");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      if (*valueResult == "low") {
        options.latencyMode = LatencyModeChoice::Low;
      } else if (*valueResult == "vsync") {
        options.latencyMode = LatencyModeChoice::Vsync;
      } else {
        return std::unexpected("modo de latência `" + *valueResult + "` não existe. Use low ou vsync");
      }
    } else if (argument == "--capture") {
      auto valueResult = requireValue("--capture");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      options.captureFilePath = std::filesystem::path(*valueResult);
    } else if (argument == "--capture-seconds") {
      auto valueResult = requireValue("--capture-seconds");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      try {
        options.captureSeconds = std::stod(*valueResult);
      } catch (const std::exception&) {
        return std::unexpected("`--capture-seconds` precisa ser um número de segundos");
      }
      if (!(options.captureSeconds > 0.0)) {
        return std::unexpected("`--capture-seconds` precisa ser maior que zero");
      }
    } else if (argument == "--capture-screen") {
      auto valueResult = requireValue("--capture-screen");
      if (!valueResult) {
        return std::unexpected(valueResult.error());
      }
      index += 1;
      if (*valueResult == "menu") {
        options.captureScreen = CaptureScreenKind::Menu;
      } else if (*valueResult == "drive") {
        options.captureScreen = CaptureScreenKind::Drive;
      } else if (*valueResult == "pause") {
        options.captureScreen = CaptureScreenKind::Pause;
      } else if (*valueResult == "settings") {
        options.captureScreen = CaptureScreenKind::Settings;
      } else {
        return std::unexpected("tela de captura `" + *valueResult + "` não existe. Use menu, drive, pause ou settings");
      }
    } else {
      return std::unexpected("opção desconhecida `" + argument + "`");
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
         "  --feature-level 0|1|2|3    nível de recursos do Filament (erro se o backend não suportar)\n"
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
