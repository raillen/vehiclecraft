//! Casca do jogo sobre GPUI + gpui-kit.
//!
//! atalho: janela mínima do kit (padrão do hello-world oficial do gpui-kit);
//! o viewport 3D entra como elemento customizado alimentado pela textura
//! offscreen do `game-render`, pelo spike GPUI×wgpu do `rust-game-kit/README.md`.

extern crate gpui_kit as gpui;

use gpui_kit::component::button::*;
use gpui_kit::component::label::Label;
use gpui_kit::component::*;
use gpui_kit::*;

struct GameShellView;

impl Render for GameShellView {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .v_flex()
            .gap_2()
            .size_full()
            .items_center()
            .justify_center()
            .child(Label::new("VehicleCraft Game — casca do kit"))
            .child(
                Button::new("start-engine")
                    .primary()
                    .icon(IconName::Check)
                    .label("Ligar o motor")
                    .on_click(|_, _, _| println!("motor ligado (spike)")),
            )
    }
}

fn main() {
    // `Assets` agrupa os ícones que os componentes desenham; sem ele, renderizam em branco.
    gpui_kit::application()
        .with_assets(gpui_kit::assets::Assets)
        .run(|cx| {
            gpui_kit::init(cx);
            gpui_kit::open_window(WindowOptions::default(), cx, |_, cx| {
                cx.new(|_| GameShellView)
            })
            .detach_and_log_err(cx);
        });
}
