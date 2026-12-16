#include <chrono>
#include <cstdio>
#include <string>
#include <vector>

#include "build-info.hpp"
#include "game-application.hpp"

int main(int argc, char** argv) {
  const auto processStart = std::chrono::steady_clock::now();
  try {
    std::vector<std::string> arguments;
    for (int argumentIndex = 1; argumentIndex < argc; ++argumentIndex) {
      arguments.emplace_back(argv[argumentIndex]);
    }
    auto optionsResult = vehiclecraft::app::parseCommandLine(arguments);
    if (!optionsResult.has_value()) {
      std::fprintf(stderr, "%s\n", optionsResult.error().c_str());
      std::fprintf(stderr, "%s", vehiclecraft::app::commandLineHelpText().c_str());
      return 2;
    }
    if (optionsResult->showVersion) {
      std::printf("%s\n", vehiclecraft::app::versionText().c_str());
      return 0;
    }
    if (optionsResult->showHelp) {
      std::printf("%s", vehiclecraft::app::commandLineHelpText().c_str());
      return 0;
    }
    return vehiclecraft::app::runGameApplication(*optionsResult, processStart);
  } catch (const std::exception& exception) {
    std::fprintf(stderr, "Erro inesperado: %s\n", exception.what());
    return 1;
  } catch (...) {
    std::fprintf(stderr, "Erro inesperado desconhecido.\n");
    return 1;
  }
}
