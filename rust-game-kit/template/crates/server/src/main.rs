//! Servidor headless mínimo: roda o núcleo de simulação sem render/janela.
//!
//! A rede (Lightyear) entra por cima deste loop; o núcleo é o mesmo do cliente.

use game_sim::{SimInput, SimState, step_simulation};

const FIXED_STEP_SECONDS: f64 = 1.0 / 120.0;
const SMOKE_TEST_STEPS: u32 = 120;

fn main() {
    let mut state = SimState {
        position_meters: [0.0, 0.0],
        heading_radians: 0.0,
        speed_meters_per_second: 0.0,
    };
    for _ in 0..SMOKE_TEST_STEPS {
        state = step_simulation(
            state,
            SimInput {
                longitudinal: 1.0,
                steering: 0.0,
                is_handbrake_engaged: false,
            },
            FIXED_STEP_SECONDS,
        );
    }
    println!(
        "server smoke: speed={:.2} m/s pos=({:.2}, {:.2})",
        state.speed_meters_per_second, state.position_meters[0], state.position_meters[1]
    );
}
