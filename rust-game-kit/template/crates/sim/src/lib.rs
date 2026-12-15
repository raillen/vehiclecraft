//! Núcleo de simulação determinístico do kit (ADR-33).
//!
//! Sem IO, sem relógio, sem render: entrada por parâmetro, estado por valor.
//! O modelo de massa pontual abaixo é um ponto de partida deliberadamente
//! simples — a física de verdade (pneus, powertrain, drifts) entra como
//! perfis de parâmetros sobre este passo fixo, com testes de paridade.

#![forbid(unsafe_code)]

/// Aceleração longitudinal máxima do modelo de partida (m/s²).
const MAXIMUM_ACCELERATION_METERS_PER_SECOND_SQUARED: f64 = 6.0;
/// Frenagem máxima do modelo de partida (m/s²).
const MAXIMUM_BRAKING_METERS_PER_SECOND_SQUARED: f64 = 9.0;
/// Taxa de guinada máxima do modelo de partida (rad/s).
const MAXIMUM_YAW_RATE_RADIANS_PER_SECOND: f64 = 0.6;

/// Entrada de direção de um passo, já normalizada por quem lê o dispositivo.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SimInput {
    /// -1 (ré/freio) a 1 (acelerador cheio).
    pub longitudinal: f64,
    /// -1 (direita) a 1 (esquerda).
    pub steering: f64,
    pub is_handbrake_engaged: bool,
}

impl SimInput {
    pub const NEUTRAL: Self = Self {
        longitudinal: 0.0,
        steering: 0.0,
        is_handbrake_engaged: false,
    };
}

/// Estado completo do veículo no núcleo (só o que o passo precisa).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SimState {
    pub position_meters: [f64; 2],
    pub heading_radians: f64,
    pub speed_meters_per_second: f64,
}

/// Um passo fixo da simulação. Pura: mesmo estado+entrada+dt → mesmo próximo estado.
pub fn step_simulation(state: SimState, input: SimInput, dt_seconds: f64) -> SimState {
    let commanded_acceleration = if input.longitudinal >= 0.0 {
        input.longitudinal * MAXIMUM_ACCELERATION_METERS_PER_SECOND_SQUARED
    } else {
        input.longitudinal * MAXIMUM_BRAKING_METERS_PER_SECOND_SQUARED
    };
    let handbrake_factor = if input.is_handbrake_engaged { 0.5 } else { 1.0 };
    let next_speed = (state.speed_meters_per_second
        + commanded_acceleration * handbrake_factor * dt_seconds)
        .max(0.0);
    let yaw_rate = (input.steering * MAXIMUM_YAW_RATE_RADIANS_PER_SECOND * handbrake_factor).clamp(
        -MAXIMUM_YAW_RATE_RADIANS_PER_SECOND,
        MAXIMUM_YAW_RATE_RADIANS_PER_SECOND,
    );
    let next_heading = state.heading_radians + yaw_rate * dt_seconds;
    let distance_meters = next_speed * dt_seconds;
    SimState {
        position_meters: [
            state.position_meters[0] + next_heading.sin() * distance_meters,
            state.position_meters[1] + next_heading.cos() * distance_meters,
        ],
        heading_radians: next_heading,
        speed_meters_per_second: next_speed,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn initial_state() -> SimState {
        SimState {
            position_meters: [0.0, 0.0],
            heading_radians: 0.0,
            speed_meters_per_second: 0.0,
        }
    }

    #[test]
    fn accelerates_forward_in_straight_line() {
        let mut state = initial_state();
        for _ in 0..120 {
            state = step_simulation(
                state,
                SimInput {
                    longitudinal: 1.0,
                    ..SimInput::NEUTRAL
                },
                1.0 / 120.0,
            );
        }
        assert!(
            state.speed_meters_per_second > 5.0,
            "speed={}",
            state.speed_meters_per_second
        );
        assert!(
            state.position_meters[1] > 0.0,
            "z={}",
            state.position_meters[1]
        );
        assert!(
            (state.position_meters[0]).abs() < 1e-9,
            "x={}",
            state.position_meters[0]
        );
    }

    #[test]
    fn is_deterministic_for_same_inputs() {
        let run = || {
            let mut state = initial_state();
            for _ in 0..240 {
                state = step_simulation(
                    state,
                    SimInput {
                        longitudinal: 0.8,
                        steering: 0.4,
                        is_handbrake_engaged: false,
                    },
                    1.0 / 120.0,
                );
            }
            state
        };
        assert_eq!(run(), run());
    }

    #[test]
    fn brake_to_stop_never_goes_negative() {
        let mut state = SimState {
            speed_meters_per_second: 3.0,
            ..initial_state()
        };
        for _ in 0..240 {
            state = step_simulation(
                state,
                SimInput {
                    longitudinal: -1.0,
                    ..SimInput::NEUTRAL
                },
                1.0 / 120.0,
            );
        }
        assert_eq!(state.speed_meters_per_second, 0.0);
    }
}
