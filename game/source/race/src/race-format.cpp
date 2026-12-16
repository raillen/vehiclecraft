#include "vehiclecraft/race/race-format.hpp"

#include <cmath>

namespace vehiclecraft::race {
namespace {

constexpr long long kMillisecondsPerSecond = 1000;
constexpr long long kMillisecondsPerMinute = 60 * kMillisecondsPerSecond;
constexpr long long kTenthsPerWhole = 10;

double finiteOrZero(const double value) {
  return std::isfinite(value) ? value : 0.0;
}

long long millisecondsOf(const double seconds) {
  const double clampedSeconds = seconds > 0.0 ? finiteOrZero(seconds) : 0.0;
  return std::llround(clampedSeconds * static_cast<double>(kMillisecondsPerSecond));
}

// Três dígitos com zeros à esquerda, para a parte fracionária dos tempos.
std::string fractionalMillisecondsText(const long long millisecondsWithinSecond) {
  std::string text = std::to_string(millisecondsWithinSecond);
  while (text.size() < 3) {
    text.insert(text.begin(), '0');
  }
  return text;
}

} // namespace

std::string formatLapTime(const double seconds) {
  const long long totalMilliseconds = millisecondsOf(seconds);
  const long long minutes = totalMilliseconds / kMillisecondsPerMinute;
  const long long millisecondsWithinMinute = totalMilliseconds % kMillisecondsPerMinute;
  const long long wholeSeconds = millisecondsWithinMinute / kMillisecondsPerSecond;
  const long long millisecondsWithinSecond = millisecondsWithinMinute % kMillisecondsPerSecond;

  std::string secondsText = std::to_string(wholeSeconds);
  if (secondsText.size() < 2) {
    secondsText.insert(secondsText.begin(), '0');
  }
  return std::to_string(minutes) + ":" + secondsText + "." + fractionalMillisecondsText(millisecondsWithinSecond);
}

std::string formatSignedDelta(const double seconds) {
  const double finiteSeconds = finiteOrZero(seconds);
  const long long roundedMilliseconds = std::llround(finiteSeconds * static_cast<double>(kMillisecondsPerSecond));
  const bool isNegative = roundedMilliseconds < 0;
  const long long absoluteMilliseconds = isNegative ? -roundedMilliseconds : roundedMilliseconds;
  const long long wholeSeconds = absoluteMilliseconds / kMillisecondsPerSecond;
  const long long millisecondsWithinSecond = absoluteMilliseconds % kMillisecondsPerSecond;
  return std::string(isNegative ? "-" : "+") + std::to_string(wholeSeconds) + "." + fractionalMillisecondsText(millisecondsWithinSecond);
}

std::string formatRacePosition(const int position, const int totalEntrants) {
  const int clampedPosition = position > 0 ? position : 0;
  const int clampedTotal = totalEntrants > 0 ? totalEntrants : 0;
  std::string positionText = std::to_string(clampedPosition);
  if (positionText.size() < 2) {
    positionText.insert(positionText.begin(), '0');
  }
  return positionText + "/" + std::to_string(clampedTotal);
}

std::string formatGapToCarAhead(const double seconds) {
  const double clampedSeconds = seconds > 0.0 ? finiteOrZero(seconds) : 0.0;
  const long long roundedTenths = std::llround(clampedSeconds * static_cast<double>(kTenthsPerWhole));
  const long long wholeSeconds = roundedTenths / kTenthsPerWhole;
  const long long tenthsOfSecond = roundedTenths % kTenthsPerWhole;
  return "(+" + std::to_string(wholeSeconds) + "." + std::to_string(tenthsOfSecond) + "s)";
}

std::string formatFuelPercent(const double fractionRemaining) {
  double clampedFraction = finiteOrZero(fractionRemaining);
  if (clampedFraction < 0.0) {
    clampedFraction = 0.0;
  }
  if (clampedFraction > 1.0) {
    clampedFraction = 1.0;
  }
  const long long percent = std::llround(clampedFraction * 100.0);
  return std::to_string(percent) + "%";
}

std::string formatSlipPercent(const double slipFraction) {
  const double clampedFraction = slipFraction > 0.0 ? finiteOrZero(slipFraction) : 0.0;
  // Décimos de porcentagem: fração × 100 (porcentagem) × 10 (primeira casa).
  const long long roundedTenths = std::llround(clampedFraction * 1000.0);
  const long long wholePercent = roundedTenths / kTenthsPerWhole;
  const long long tenthsOfPercent = roundedTenths % kTenthsPerWhole;
  return std::to_string(wholePercent) + "." + std::to_string(tenthsOfPercent) + "%";
}

std::string formatGearDisplay(const int displayedGear) {
  if (displayedGear < 0) {
    return "R";
  }
  if (displayedGear == 0) {
    return "N";
  }
  return std::to_string(displayedGear);
}

double speedClusterRotationDegrees(const double carHeadingRadians, const double cameraViewYawRadians) {
  if (!std::isfinite(carHeadingRadians) || !std::isfinite(cameraViewYawRadians)) {
    return 0.0;
  }
  const double differenceRadians = std::atan2(std::sin(carHeadingRadians - cameraViewYawRadians),
                                              std::cos(carHeadingRadians - cameraViewYawRadians));
  // O eixo X da tela cresce para a direita: o carro girando no sentido anti-horário na tela
  // é uma rotação negativa em CSS, por isso o sinal é invertido.
  return -differenceRadians * 180.0 / 3.14159265358979323846;
}

} // namespace vehiclecraft::race
