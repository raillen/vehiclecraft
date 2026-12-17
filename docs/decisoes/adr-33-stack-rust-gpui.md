# ADR-33 — Stack Rust + GPUI para o game (padrão de games em Rust)

- **Status:** substituída pelo [ADR-34](adr-34-stack-cpp-filament.md) (15/12/2026). Arquivo mantido como histórico; o kit Rust foi removido do repo. O esqueleto compilou; faltavam os spikes de integração (abaixo) e o julgamento em GPU real.
- **Data:** 15/12/2026
- **Complementa:** ADR-27 (Circuito do Pirulito como modo Dirigir atual), ADR-30 (estilos Arcade/Sim-cade).
- **Revisar se:** o spike GPUI×wgpu exigir cópia de textura por frame cara demais, o alvo WASM do GPUI não vingar para o HUD, ou um gatilho de performance (VR, multiplayer grande, FFB nativo) mudar a conta entre web e nativo.

## Contexto

O mantenedor decidiu separar o game do gerador de carros e adotou, para qualquer
game em Rust (independente do estilo), a combinação GPUI + gpui-kit com
fallbacks OpenGL, sem game engine. A referência de comportamento para a física
vem de clones abertos de jogos comerciais (NFSU2 no arcade, GRID/Forza no
sim-cade) — apenas como comportamento observável: esses projetos são GPL-3.0 e
o código deles não entra no nosso código MIT (ver a skill
`rust-game-development`, referência `physics-parity.md`).

## Decisão

1. **Stack** (detalhe completo na skill `rust-game-development`, `references/stack.md`):
   simulação própria determinística em Rust (`f64`, passo fixo 120 Hz, crate puro);
   render `wgpu` com pipeline próprio; UI **GPUI + gpui-kit** (Apache-2.0) com
   fallback OpenGL (variante Linux do GPUI + backend GL do wgpu) e WebGL na web;
   áudio `cpal` + síntese procedural própria; entrada `gilrs` + teclado/mouse GPUI.
2. **Multiplayer**: Lightyear (predição/reconciliação/interpolação) sobre QUIC
   nativo e WebRTC/WebTransport na web; servidor autoritativo roda o mesmo crate
   de simulação. Serialização `postcard`/`serde`.
3. **Steam**: crate `steamworks` atrás da trait `PlatformServices` (impl real +
   Stub para dev/web/itch). O jogo nunca chama Steam fora dessa fronteira.
4. **Contrato com o gerador**: GLB + receita + resumo de física em JSON,
   versionados por ambos os lados. O gerador (TS) continua sendo a ferramenta;
   o game consome só o contrato.
5. **Kit permanente**: `rust-game-kit/` no repo (template de workspace
   `vc-sim`/`vc-render`/`vc-app`/`vc-server`, agentes
   `rust-game-scaffolder`/`rust-game-implementer`/`rust-game-reviewer` e
   `scripts/verify.sh`) + skill `rust-game-development` em `.agents/skills/`,
   composta por engineering-standards, lang-rust, rust-analyzer-context-indexing,
   clean-code, accessibility, rendering-3d, rendering-2d e architecture-quality.

## Consequências

- **Ganha-se:** performance nativa sem teto do browser, binário único por SO,
  UI GPU com componentes prontos, e um único caminho de código para
  desktop/web/servidor (o sim é o mesmo).
- **Perde-se:** velocidade de iteração da web (builds de minutos no cold start
  do GPUI) e a simplicidade de um deploy estático para o game.
- **Atalho consciente:** o `vc-render` do template nasce como configuração +
  fronteira de erro; a criação de surface e o caminho textura-offscreen →
  elemento GPUI entram pelo spike abaixo, não por premissa.

## Evidência (15/12/2026)

- Template compilado nesta máquina (`/tmp/opencode/kit-check`, cópia do template):
  `cargo test -p game-sim` (3 testes verdes, determinismo incluso),
  `cargo check -p game-render` (wgpu 30), `cargo check -p game-app` (gpui-kit 1.0
  sobre o backend wgpu do GPUI, ~68 s cold) e `cargo check -p game-server`.
- Spikes ainda por rodar: viewport wgpu dentro da janela GPUI (custo da cópia
  offscreen), alvo WASM do GPUI com HUD customizado, `steamworks` com AppID de
  teste, e dois processos trocando poses via Lightyear em loopback.

## Limites conhecidos

- O equilíbrio fino de luz/sombra do jogo atual foi ajustado para a web; no
  render wgpu próprio ele será re-medido (orçamento de frame por crate).
- O SDK do Steamworks não é vendorizado no repo: o build o baixa no CI/dev;
  sem ele, a feature `steam` fica desligada e a impl Stub assume.
