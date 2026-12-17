#include "vehiclecraft/race/race-format.hpp"

#include <algorithm>
#include <cmath>
#include <cstddef>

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

namespace {

constexpr double kDegreesToRadians = 3.14159265358979323846 / 180.0;
// Retângulo do bloco inferior em dp de design (race-hud.rcss: asas 808..1192, topo 974dp,
// texto da velocidade até ~1074dp) e a origem de transformação declarada em CSS.
constexpr double kClusterDesignLeft = 808.0;
constexpr double kClusterDesignRight = 1192.0;
constexpr double kClusterDesignTop = 974.0;
constexpr double kClusterDesignBottom = 1074.0;
constexpr double kClusterTransformOriginX = 1000.0;
constexpr double kClusterTransformOriginY = 1022.0;
constexpr double kDesignHeight = 1125.0;
// Retângulo apoiado no chão atrás do carro, em metros: com folga limpa depois do para-choque traseiro.
constexpr double kQuadClearanceBehindBumperMeters = 0.92;
constexpr double kQuadGroundElevationMeters = 0.03;
constexpr double kQuadHalfWidthMeters = 1.12;
constexpr double kQuadHalfDepthMeters = 0.54;
constexpr double kMinimumCornerDepthMeters = 0.1;

using Vector3 = std::array<double, 3>;
using Matrix3 = std::array<std::array<double, 3>, 3>;
using Matrix4 = std::array<std::array<double, 4>, 4>;

bool isFiniteVector(const Vector3& vector) {
  return std::isfinite(vector[0]) && std::isfinite(vector[1]) && std::isfinite(vector[2]);
}

double dotProduct(const Vector3& first, const Vector3& second) {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

Vector3 crossProduct(const Vector3& first, const Vector3& second) {
  return {first[1] * second[2] - first[2] * second[1], first[2] * second[0] - first[0] * second[2],
          first[0] * second[1] - first[1] * second[0]};
}

bool normalizeInPlace(Vector3& vector) {
  const double length = std::sqrt(dotProduct(vector, vector));
  if (!std::isfinite(length) || !(length > 1e-9)) {
    return false;
  }
  std::transform(vector.begin(), vector.end(), vector.begin(), [length](const double component) { return component / length; });
  return true;
}

Matrix3 multiplyMatrix3(const Matrix3& left, const Matrix3& right) {
  Matrix3 product{};
  for (std::size_t row = 0; row < 3; ++row) {
    for (std::size_t column = 0; column < 3; ++column) {
      double sum = 0.0;
      for (std::size_t inner = 0; inner < 3; ++inner) {
        sum += left[row][inner] * right[inner][column];
      }
      product[row][column] = sum;
    }
  }
  return product;
}

Matrix4 multiplyMatrix4(const Matrix4& left, const Matrix4& right) {
  Matrix4 product{};
  for (std::size_t row = 0; row < 4; ++row) {
    for (std::size_t column = 0; column < 4; ++column) {
      double sum = 0.0;
      for (std::size_t inner = 0; inner < 4; ++inner) {
        sum += left[row][inner] * right[inner][column];
      }
      product[row][column] = sum;
    }
  }
  return product;
}

Matrix4 identityMatrix4() {
  Matrix4 identity{};
  for (std::size_t axis = 0; axis < 4; ++axis) {
    identity[axis][axis] = 1.0;
  }
  return identity;
}

Matrix4 translationMatrix4(const double x, const double y) {
  Matrix4 translation = identityMatrix4();
  translation[0][3] = x;
  translation[1][3] = y;
  return translation;
}

Matrix4 scaleMatrix4(const double x, const double y) {
  Matrix4 scale = identityMatrix4();
  scale[0][0] = x;
  scale[1][1] = y;
  return scale;
}

} // namespace

std::optional<std::array<double, 16>> speedClusterGroundMatrix3d(const SpeedClusterCameraPose& camera, const SpeedClusterGroundAnchor& car,
                                                                 const double aspectRatio, const double densityRatio) {
  if (!isFiniteVector(camera.positionMeters) || !isFiniteVector(camera.targetMeters) || !std::isfinite(camera.fieldOfViewDegrees) ||
      !(camera.fieldOfViewDegrees > 1.0) || !(camera.fieldOfViewDegrees < 179.0) || !std::isfinite(aspectRatio) || !(aspectRatio > 1e-6) ||
      !std::isfinite(densityRatio) || !(densityRatio > 1e-6) || !std::isfinite(car.xMeters) || !std::isfinite(car.zMeters) ||
      !std::isfinite(car.groundHeightMeters) || !std::isfinite(car.headingRadians) || !std::isfinite(car.rearExtentMeters) ||
      car.rearExtentMeters < 0.0) {
    return std::nullopt;
  }

  Vector3 forward{camera.targetMeters[0] - camera.positionMeters[0], camera.targetMeters[1] - camera.positionMeters[1],
                  camera.targetMeters[2] - camera.positionMeters[2]};
  if (!normalizeInPlace(forward)) {
    return std::nullopt;
  }
  const Vector3 worldUp{0.0, 1.0, 0.0};
  Vector3 cameraRight = crossProduct(forward, worldUp);
  if (!normalizeInPlace(cameraRight)) {
    return std::nullopt;
  }
  const Vector3 cameraUp = crossProduct(cameraRight, forward);

  const double tanHalfFov = std::tan(camera.fieldOfViewDegrees * kDegreesToRadians * 0.5);
  if (!std::isfinite(tanHalfFov) || !(tanHalfFov > 1e-9)) {
    return std::nullopt;
  }

  const Vector3 carForward{std::sin(car.headingRadians), 0.0, std::cos(car.headingRadians)};
  // Mesmo eixo direito do lookAt do Filament: cross(forward, up); o texto não espelha.
  const Vector3 groundRight = crossProduct(carForward, worldUp);
  const double quadCenterDistanceMeters = car.rearExtentMeters + kQuadClearanceBehindBumperMeters;
  const Vector3 quadCenter{car.xMeters - carForward[0] * quadCenterDistanceMeters, car.groundHeightMeters + kQuadGroundElevationMeters,
                           car.zMeters - carForward[2] * quadCenterDistanceMeters};
  const Vector3 relativeCenter{quadCenter[0] - camera.positionMeters[0], quadCenter[1] - camera.positionMeters[1],
                               quadCenter[2] - camera.positionMeters[2]};

  const double designWidth = kDesignHeight * aspectRatio;
  const double perspectiveScale = kDesignHeight / tanHalfFov;

  // Homografia de (u, v) no plano do chão (u ao longo do eixo direito do carro, v para a frente
  // do carro) para as coordenadas de design da tela; w é a profundidade na câmera.
  const auto projectedX = [&](const Vector3& direction) {
    return 0.5 * perspectiveScale * dotProduct(direction, cameraRight) + 0.5 * designWidth * dotProduct(direction, forward);
  };
  const auto projectedY = [&](const Vector3& direction) {
    return 0.5 * kDesignHeight * dotProduct(direction, forward) - 0.5 * perspectiveScale * dotProduct(direction, cameraUp);
  };
  const Matrix3 screenFromGroundUv = {{
      {projectedX(groundRight), projectedX(carForward),
       0.5 * perspectiveScale * dotProduct(relativeCenter, cameraRight) + 0.5 * designWidth * dotProduct(relativeCenter, forward)},
      {projectedY(groundRight), projectedY(carForward),
       0.5 * kDesignHeight * dotProduct(relativeCenter, forward) - 0.5 * perspectiveScale * dotProduct(relativeCenter, cameraUp)},
      {dotProduct(groundRight, forward), dotProduct(carForward, forward), dotProduct(relativeCenter, forward)},
  }};

  const double designCenterX = 0.5 * (kClusterDesignLeft + kClusterDesignRight);
  const double designCenterY = 0.5 * (kClusterDesignTop + kClusterDesignBottom);
  const double designHalfWidth = 0.5 * (kClusterDesignRight - kClusterDesignLeft);
  const double designHalfHeight = 0.5 * (kClusterDesignBottom - kClusterDesignTop);
  const double groundPerDesignX = kQuadHalfWidthMeters / designHalfWidth;
  // O topo do design (y menor) fica mais longe da câmera e mais perto do carro (v positivo).
  const double groundPerDesignY = -kQuadHalfDepthMeters / designHalfHeight;
  const Matrix3 groundUvFromDesign = {{
      {groundPerDesignX, 0.0, -groundPerDesignX * designCenterX},
      {0.0, groundPerDesignY, -groundPerDesignY * designCenterY},
      {0.0, 0.0, 1.0},
  }};
  const Matrix3 screenFromDesign = multiplyMatrix3(screenFromGroundUv, groundUvFromDesign);

  const std::array<std::array<double, 2>, 4> designCorners = {{{kClusterDesignLeft, kClusterDesignTop},
                                                               {kClusterDesignRight, kClusterDesignTop},
                                                               {kClusterDesignRight, kClusterDesignBottom},
                                                               {kClusterDesignLeft, kClusterDesignBottom}}};
  for (const auto& corner : designCorners) {
    const double depth = screenFromDesign[2][0] * corner[0] + screenFromDesign[2][1] * corner[1] + screenFromDesign[2][2];
    if (!std::isfinite(depth) || depth <= kMinimumCornerDepthMeters) {
      return std::nullopt;
    }
  }

  // Homografia 2D em design estendida para 4x4: o vetor de entrada é (x, y, 0, 1), a
  // translação homogênea fica na coluna w de x/y e a profundidade (divisor w) na quarta linha,
  // que é a linha de perspectiva do CSS `matrix3d`.
  Matrix4 screenFromDesign4{};
  for (std::size_t row = 0; row < 2; ++row) {
    screenFromDesign4[row][0] = screenFromDesign[row][0];
    screenFromDesign4[row][1] = screenFromDesign[row][1];
    screenFromDesign4[row][3] = screenFromDesign[row][2];
  }
  screenFromDesign4[3][0] = screenFromDesign[2][0];
  screenFromDesign4[3][1] = screenFromDesign[2][1];
  screenFromDesign4[3][3] = screenFromDesign[2][2];

  // O RmlUi aplica T(origem) * M * T(-origem) em pixels de layout e depois divide por w;
  // queremos S * H * S^-1 em pixels, então M = T(-origem) * S * H * S^-1 * T(origem).
  const double originPixelX = kClusterTransformOriginX * densityRatio;
  const double originPixelY = kClusterTransformOriginY * densityRatio;
  const Matrix4 positiveOriginShift = translationMatrix4(originPixelX, originPixelY);
  const Matrix4 negativeOriginShift = translationMatrix4(-originPixelX, -originPixelY);
  const Matrix4 designToPixels = scaleMatrix4(densityRatio, densityRatio);
  const Matrix4 pixelsToDesign = scaleMatrix4(1.0 / densityRatio, 1.0 / densityRatio);
  const Matrix4 cssMatrix = multiplyMatrix4(
      negativeOriginShift,
      multiplyMatrix4(designToPixels, multiplyMatrix4(screenFromDesign4, multiplyMatrix4(pixelsToDesign, positiveOriginShift))));

  std::array<double, 16> columnMajor{};
  for (std::size_t column = 0; column < 4; ++column) {
    for (std::size_t row = 0; row < 4; ++row) {
      const double value = cssMatrix[row][column];
      if (!std::isfinite(value)) {
        return std::nullopt;
      }
      columnMajor[column * 4 + row] = value;
    }
  }
  return columnMajor;
}

} // namespace vehiclecraft::race
