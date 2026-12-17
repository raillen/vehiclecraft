# Stack completa — C++ Game Development (ADR-34)

Decisão registrada em `docs/decisoes/adr-34-stack-cpp-filament.md` do VehicleCraft.
Vale para qualquer game em C++ deste ecossistema, independente do estilo.

## Por camada

| Camada | Escolha | Notas |
|---|---|---|
| Simulação | Biblioteca própria, `double`, passo fixo 120 Hz, pura/determinística | Mesmo código em cliente, servidor e testes; entrada por parâmetro, sem relógio/IO |
| Estilos de direção | Perfis de parâmetros sobre o núcleo (ex.: arcade × sim-cade) | Tunados por métricas de comportamento (clean-room), nunca por cópia de código GPL de terceiros |
| Render do mundo | **Filament 1.82.0** (Vulkan/OpenGL/Metal/WebGL) atrás de wrapper RAII | `gltfio` carrega o GLB do contrato; LOD/culling explícitos; orçamento medido |
| Fallbacks gráficos | OpenGL do Filament como segunda opção | No template, OpenGL renderiza offscreen (GLX×XWayland falha com BadMatch — spike aberto); Metal/WebGL são fases futuras |
| Janela/aplicação | **SDL3 3.4.22** (dona da janela e do loop de eventos) | Dica `x11` nesta sessão Wayland; Vulkan recebe o identificador X11 como handle nativo |
| UI | **RmlUi 6.3** com interface de render própria sobre o Filament | Menus/pausa/garagem; HUD acessível por teclado (skill `accessibility`) |
| Viewport 3D na UI | Filament apresenta na janela SDL; RmlUi desenha por cima no mesmo frame | A interface de render do RmlUi é o spike do HUD, não premissa |
| Áudio | Síntese procedural própria portada do TypeScript (ADR-22/ADR-32) | Sem samples; fase própria do roadmap, com Opus 1.5.2 só se houver voz/rede |
| Entrada | SDL3 (teclado, mouse, gamepad/volante, hápticos) | Ações nomeadas; o sim recebe entrada normalizada. Steam Input por cima quando via Steam |
| Assets | `gltfio` (Filament) + GLB; JSON com **nlohmann/json 3.12.0** | Consome GLB + `vehiclecraft.vehicle` v1 + `vehiclecraft.circuit` v1 do gerador |
| Matemática/dados | Tipos próprios em `double` no sim; `glm` 1.0.3 (double) só no gerador futuro | ECS só se a complexidade provar — arrays/structs primeiro |
| Testes | **Catch2 3.16.1** | Determinismo bit a bit e valores conferidos à mão no núcleo |
| Multiplayer | Servidor autoritativo com o mesmo sim; predição/reconciliação/interpolação **próprias** | Transporte GameNetworkingSockets 1.6.1 (fase futura); libdatachannel só se houver multiplayer web |
| Serialização de rede | bitsery 5.2.5 sobre snapshot versionado (fase futura) | Compacto; snapshot antigo é rejeitado com erro claro |
| Steam | SDK atrás da interface `PlatformServices` (+ Stub) | Lobby/matchmaking, Networking, achievements, stats, Workshop, cloud saves, rich presence |
| Voz | Opus 1.5.2 (fase de rede) | Conforme a impl de plataforma ativa |
| Servidor dedicado | Binário headless `game-server` (só o sim) | Linux; query de servidor via Steamworks quando público |
| Persistência | Arquivos locais versionados + Steam RemoteStorage (via trait) | Saves nunca dentro do sim |
| Observabilidade | Log estruturado nas fronteiras (rede, plataforma) | Correlação por sessão nos erros de borda |
| Profiling | Tracy (licença a confirmar ao adotar) | Fase de otimização medida |

## Alvos

| Alvo | Como | Notas |
|---|---|---|
| Desktop Linux | CMake preset `clang-libcxx` (Clang 18 + libc++ 18 + Ninja) | Único alvo verificado até agora (15/12/2026) |
| Desktop Windows/macOS | Mesma toolchain Clang, build do Filament pré-compilado por SO | Não verificado — spike por SO |
| Web | Emscripten (fase futura) | Impl Stub de plataforma; fallback WebGL do Filament |
| Servidor | `game-server` headless | Sem render/janela; linka só o sim |

## Contrato com geradores externos

GLB (malha, pivôs, materiais) + JSON de veículo (`vehiclecraft.vehicle`, versão 1)
+ JSON de circuito (`vehiclecraft.circuit`, versão 1), **versionados**.
Mudança de contrato = bump de versão no exportador e no consumidor no mesmo trabalho.
O gerador não conhece o jogo; o jogo não conhece o gerador — só o contrato.
Detalhe em `asset-contract.md`.
