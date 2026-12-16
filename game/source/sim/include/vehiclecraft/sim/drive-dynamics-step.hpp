#pragma once

#include <optional>

#include "vehiclecraft/sim/drive-dynamics.hpp"

namespace vehiclecraft::sim {

// One integration step of the driving dynamics: automatic gearbox, axle and wheel loads, traction, brakes,
// a progressive tire with a friction ellipse per wheel, anti-lock brakes, traction control and a bicycle yaw.
DynamicsStepResult stepDriveDynamics(const DriveDynamics& dynamics, const DynamicsControls& controls, const DynamicsMotion& motion,
                                     double dtSeconds, const std::optional<DynamicsSurface>& surface = std::nullopt);

} // namespace vehiclecraft::sim
