#include "benchmark-report.hpp"

#include <cmath>
#include <cstdio>
#include <fstream>

namespace vehiclecraft::app {
namespace {

using json = nlohmann::json;

json frameSummaryJson(const std::vector<double>& samples) {
  const FrameSummary summary = summarizeFrames(samples);
  return json{{"p50", roundMetric(summary.p50)},
              {"p95", roundMetric(summary.p95)},
              {"p99", roundMetric(summary.p99)},
              {"max", roundMetric(summary.max)},
              {"media", roundMetric(summary.mean)}};
}

json timingJson(const std::vector<double>& samples) {
  const TwoPercentiles summary = summarizeTwo(samples);
  if (!summary.valid) {
    return json{{"p50", nullptr}, {"p99", nullptr}};
  }
  return json{{"p50", roundMetric(summary.p50)}, {"p99", roundMetric(summary.p99)}};
}

std::string backendName(const GraphicsBackendChoice backend) {
  return backend == GraphicsBackendChoice::OpenGL ? "opengl" : "vulkan";
}

std::string styleName(const sim::DrivingStyleKind style) {
  return style == sim::DrivingStyleKind::Simcade ? "simcade" : "arcade";
}

} // namespace

bool isLoadAboveLimit(const LoadAverage loadStart, const LoadAverage loadEnd) {
  return loadStart.oneMinute > kMaximumAcceptableLoadAverage || loadEnd.oneMinute > kMaximumAcceptableLoadAverage;
}

std::expected<void, std::string> validateLapCompletion(const FrameSamples& samples, const double simulatedSeconds) {
  if (!samples.isLapComplete) {
    return std::unexpected("a volta do benchmark não fechou em " + std::to_string(static_cast<int>(kMaximumLapSeconds)) +
                           " s de simulação (volta parcial: " + std::to_string(samples.frameCount) + " quadros, " +
                           std::to_string(simulatedSeconds) + " s simulados)");
  }
  if (samples.frameCount == 0) {
    return std::unexpected("o benchmark não completou nenhuma volta dentro de " + std::to_string(static_cast<int>(kMaximumLapSeconds)) +
                           " s de simulação");
  }
  return {};
}

json countersJson(const render::RenderCounters& counters) {
  const auto method = [](const render::CounterMetric& metric) { return render::counterMethodName(metric.method); };
  const json visibleValue = counters.visibleRenderables.method == render::CounterMethod::Measured
                                ? json(static_cast<int64_t>(std::llround(counters.visibleRenderables.value)))
                                : json(nullptr);
  return json{{"draw_calls", static_cast<uint64_t>(std::llround(counters.drawCalls.value))},
              {"triangulos", static_cast<uint64_t>(std::llround(counters.triangles.value))},
              {"textura_mb", roundMetric(counters.textureMegabytes.value)},
              {"buffers_mb", roundMetric(counters.bufferMegabytes.value)},
              {"passes_sombra", static_cast<uint64_t>(std::llround(counters.shadowPasses.value))},
              {"materiais", static_cast<uint64_t>(std::llround(counters.materials.value))},
              {"instancias_material", static_cast<uint64_t>(std::llround(counters.materialInstances.value))},
              {"renderables_visiveis", visibleValue},
              {"metodo",
               {{"draw_calls", method(counters.drawCalls)},
                {"triangulos", method(counters.triangles)},
                {"textura_mb", method(counters.textureMegabytes)},
                {"buffers_mb", method(counters.bufferMegabytes)},
                {"passes_sombra", method(counters.shadowPasses)},
                {"materiais", method(counters.materials)},
                {"instancias_material", method(counters.materialInstances)},
                {"renderables_visiveis", method(counters.visibleRenderables)}}}};
}

json repetitionJson(const FrameSamples& samples, const LoadAverage loadStart, const LoadAverage loadEnd) {
  const json visibleValue = samples.visibleRenderables >= 0 ? json(samples.visibleRenderables) : json(nullptr);
  return json{{"load_average", {roundMetric(loadStart.oneMinute), roundMetric(loadEnd.oneMinute)}},
              {"carga_alta", isLoadAboveLimit(loadStart, loadEnd)},
              {"quadros", samples.frameCount},
              {"frames_skipped", samples.skippedFrameCount},
              {"renderables_visiveis", visibleValue},
              {"volta_completa", samples.isLapComplete},
              {"quadro_ms", frameSummaryJson(samples.frameMilliseconds)},
              {"cpu_ms",
               {{"sim", timingJson(samples.simMilliseconds)},
                {"sessao", timingJson(samples.sessionMilliseconds)},
                {"render_submissao", timingJson(samples.submitMilliseconds)},
                {"ui", timingJson(samples.uiMilliseconds)}}},
              {"gpu_ms", timingJson(samples.gpuMilliseconds)},
              {"vsyncs_perdidos", nullptr}};
}

json buildBenchmarkJson(const BenchmarkReportMetadata& metadata, const render::RenderCounters& counters,
                        const BenchmarkRepetitionSeries& series) {
  return json{{"esquema", 1},
              {"build", {{"tipo", metadata.build.type}, {"otimizacao", metadata.build.optimization}, {"commit", metadata.build.commit}}},
              {"config",
               {{"carro", metadata.carIdentifier},
                {"estilo", styleName(metadata.style)},
                {"backend", backendName(metadata.backend)},
                {"feature_level", metadata.featureLevel},
                {"resolucao", {metadata.widthPixels, metadata.heightPixels}},
                {"preset", "padrao"},
                {"repeticoes", metadata.repeatCount},
                {"limite_carga_alta", kMaximumAcceptableLoadAverage}}},
              {"carregamento_ms", roundMetric(series.loadingMilliseconds)},
              {"repeticoes", series.repetitions},
              {"contadores", countersJson(counters)},
              {"agregado",
               {{"quadro_ms_p99_mediana_das_repeticoes", roundMetric(series.p99MedianMilliseconds)},
                {"carga_aceitavel", series.isLoadAcceptable}}}};
}

int writeBenchmarkDocument(const std::optional<std::filesystem::path>& outputPath, const json& document) {
  const std::string payload = document.dump(2);
  if (outputPath.has_value()) {
    std::ofstream outputFile(*outputPath);
    if (!outputFile) {
      std::fprintf(stderr, "Benchmark: não foi possível abrir '%s' para escrita.\n", outputPath->string().c_str());
      return 1;
    }
    outputFile << payload << '\n';
    outputFile.flush();
    outputFile.close();
    if (!outputFile) {
      std::fprintf(stderr, "Benchmark: falha ao gravar '%s'.\n", outputPath->string().c_str());
      return 1;
    }
    return 0;
  }
  if (std::printf("%s\n", payload.c_str()) < 0) {
    std::fprintf(stderr, "Benchmark: falha ao escrever o JSON na saída padrão.\n");
    return 1;
  }
  return 0;
}

} // namespace vehiclecraft::app
