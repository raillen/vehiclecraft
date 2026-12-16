#pragma once

#include <cmath>

// Every transcendental function the simulation uses goes through this header,
// so the implementation can be swapped later without touching the physics.
namespace vehiclecraft::sim {

inline double sineOf(const double value) {
  return std::sin(value);
}
inline double cosineOf(const double value) {
  return std::cos(value);
}
inline double tangentOf(const double value) {
  return std::tan(value);
}
inline double arcTangentOf(const double value) {
  return std::atan(value);
}
inline double arcTangentTwoOf(const double numerator, const double denominator) {
  return std::atan2(numerator, denominator);
}
inline double exponentOf(const double value) {
  return std::exp(value);
}
inline double squareRootOf(const double value) {
  return std::sqrt(value);
}
inline double hypotenuseOf(const double firstLeg, const double secondLeg) {
  return std::hypot(firstLeg, secondLeg);
}
inline double absoluteValueOf(const double value) {
  return std::fabs(value);
}

// shortcut: `value * value` stands for the `** 2` of the TypeScript model; a libm pow would not multiply so exactly.
inline double squaredOf(const double value) {
  return value * value;
}

// Mirrors the semantics of the JavaScript `Math.sign`, including the signed zero.
inline double signOf(const double value) {
  if (value > 0.0) {
    return 1.0;
  }
  if (value < 0.0) {
    return -1.0;
  }
  return std::copysign(0.0, value);
}

inline double clampValue(const double value, const double minimum, const double maximum) {
  return value < minimum ? minimum : (value > maximum ? maximum : value);
}

inline double minimumOf(const double firstValue, const double secondValue) {
  return firstValue < secondValue ? firstValue : secondValue;
}
inline double maximumOf(const double firstValue, const double secondValue) {
  return firstValue > secondValue ? firstValue : secondValue;
}

} // namespace vehiclecraft::sim
