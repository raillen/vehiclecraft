# Stack completa — Rust Game Development (ADR-33)

Decisão registrada em `docs/decisoes/adr-33-stack-rust-gpui.md` do VehicleCraft.
Vale para qualquer game em Rust deste ecossistema, independente do estilo.

## Por camada

| Camada | Escolha | Notas |
|---|---|---|
| Simulação | Crate próprio, `f64`, passo fixo 120 Hz, puro/determinístico | Mesmo código em cliente, servidor e testes; entrada por parâmetro, sem relógio/IO |
| Estilos de direção | Perfis de parâmetros sobre o núcleo (ex.: arcade NFS-like × simcade GRID-like) | Tunados por métricas de comportamento (clean-room), nunca por cópia de código GPL de terceiros |
| Render do mundo | `wgpu` (Vulkan/D3D12/Metal) + pipeline PBR próprio | Sem engine; LOD/culling explícitos; orçamento medido por frame |
| Fallbacks gráficos | Backend GL do `wgpu` + variante OpenGL do GPUI (Linux) / WebGL (web) | O caminho principal é Vulkan/D3D/Metal; GL é a tábua para hardware sem Vulkan |
| Janela/aplicação | GPUI (dona da janela e do loop) | Um processo só: casca GPUI + viewport 3D |
| UI | **GPUI + gpui-kit** (Apache-2.0) | Menus/pausa/garagem com componentes prontos; HUD custom em elementos `Scene` |
| Viewport 3D na UI | Textura wgpu offscreen apresentada como elemento de imagem GPUI | Caminho suportado; passe wgpu livre dentro do frame GPUI não é premissa — validar em spike |
| Áudio | `cpal` + sintetizador procedural próprio | Sem samples; voz de motor/pneus/freios sintetizada |
| Entrada | `gilrs` (gamepad/volante) + teclado/mouse GPUI | Steam Input por cima (glyphs) quando via Steam |
| Assets | crate `gltf` + `image` (+ KTX2/meshopt opcionais) | Consome GLB + JSON de física/receita do gerador |
| Matemática/dados | `glam`, `bytemuck`, `serde` | ECS só se a complexidade provar — arrays/structs primeiro |
| Multiplayer | **Lightyear** (predição, reconciliação, interpolação) | Cliente-servidor autoritativo; lockstep puro evitado (transcendentais variam por plataforma) |
| Transporte | `quinn` (QUIC/UDP nativo), WebRTC/WebTransport (web) | Datagrama p/ estado, stream confiável p/ eventos |
| Serialização de rede | `postcard` + `serde` | Compacto; snapshot de estado a 20–60 Hz |
| Steam | Crate **`steamworks`** atrás da trait `PlatformServices` (+ Stub) | Lobby/matchmaking, Networking (relay/NAT), achievements, stats, leaderboards, Workshop, cloud saves, rich presence, voz |
| Voz | Steam Voice ou Opus (`opus`) | Conforme a impl de plataforma ativa |
| Servidor dedicado | Binário headless do crate de sim | Linux; query A2S via Steamworks quando público |
| Persistência | JSON local + Steam RemoteStorage (via trait) | Saves nunca dentro do sim |
| Observabilidade | `tracing`/`log` | Correlação nas fronteiras (rede, plataforma) |

## Alvos

| Alvo | Como | Notas |
|---|---|---|
| Desktop Win/Linux/Mac | `cargo build --release`, `rust-toolchain.toml` pinado, `Cargo.lock` commitado | Binário único por SO; Steam via `steamcmd` |
| Web | `wasm32-unknown-unknown` (wasm-bindgen/wasm-pack) | Headers COOP/COEP para threads; impl Stub de plataforma; fallback WebGL |
| Servidor | `cargo build -p vc-server` | Sem render/janela |

## Contrato com geradores externos

GLB (malha, pivôs, materiais) + resumo de física/receita em JSON, **versionados**.
Mudança de contrato = bump de versão no exportador e no consumidor no mesmo trabalho.
O gerador não conhece o jogo; o jogo não conhece o gerador — só o contrato.
