# ADR-34 — Stack C++ + Filament para o game (substitui o ADR-33)

- **Status:** aceita provisória (15/12/2026). Substitui o [ADR-33](adr-33-stack-rust-gpui.md).
  O template compilou e rodou em Linux/Vulkan e OpenGL offscreen; faltam os
  spikes abaixo e o julgamento em GPU real de Windows/macOS/web.
- **Data:** 15/12/2026
- **Complementa:** ADR-27 (Circuito do Pirulito como modo Dirigir atual), ADR-30 (estilos Arcade/Sim-cade).
- **Revisar se:** o spike OpenGL em janela exigir plataforma própria cara demais, o alvo web (Emscripten) não vingar para a HUD, ou um gatilho de performance mudar a conta entre nativo e web.

## Contexto

O ADR-33 adotou Rust (GPUI + wgpu + Lightyear) para o game separado do
gerador. Ao implementar, dois fatos derrubaram a premissa: (1) o Lightyear
exige `bevy_app`/`bevy_ecs`, o que quebra a regra "sem game engine" do kit —
rede virou dependência de framework de jogo; (2) a segunda parte do projeto
não é só o game: o gerador de veículos também será portado, e portar o
estúdio inteiro pede bibliotecas maduras de geometria em C++ (malha,
subdivisão, booleana), que não têm equivalente Rust no mesmo nível. A
referência de comportamento para a física continua a mesma dos clones
abertos de jogos comerciais (NFSU2 no arcade, GRID/Forza no sim-cade) —
apenas como comportamento observável: esses projetos são GPL-3.0 e o código
deles não entra no nosso código MIT (ver a skill `cpp-game-development`,
referência `physics-parity.md`).

## Decisão

1. **Stack do game** (detalhe completo na skill `cpp-game-development`,
   `references/stack.md`):

   | Peça | Versão | Licença | Papel | Fase |
   |---|---|---|---|---|
   | C++ | 23 | — | linguagem do game e do futuro gerador | agora |
   | Clang + libc++ | 18 | Apache-2.0 com exceção LLVM | compilador e biblioteca padrão (o Filament pré-compilado usa libc++; clang 18 com libstdc++ 13 não tem `std::expected`) | agora |
   | CMake + Ninja | 3.28+ | BSD/Apache-2.0 | build; dependências por FetchContent com URL+SHA256 fixos (todo mundo compila com a mesma libc++ — vcpkg fica para quando houver pacote provado por SO) | agora |
   | Filament (+ gltfio) | 1.82.0 | Apache-2.0 | render Vulkan/OpenGL/Metal/WebGL e leitura de GLB; atrás de wrapper RAII | agora |
   | SDL3 | 3.4.22 | Zlib | janela, entrada, gamepad, hápticos, áudio | agora |
   | RmlUi | 6.3 | MIT | UI com interface de render própria sobre o Filament | agora (HUD na fase própria) |
   | FreeType | sistema | FTL | fontes do RmlUi | agora |
   | nlohmann/json | 3.12.0 | MIT | JSON dos contratos, validado na borda | agora |
   | Catch2 | 3.16.1 | BSL-1.0 | testes do sim (determinismo bit a bit) | agora |
   | Síntese procedural própria | — | MIT (nosso código) | som do motor/pneus/freios portado do TS (ADR-22/32) | fase de áudio |
   | GameNetworkingSockets | 1.6.1 | BSD-3-Clause | transporte do multiplayer; predição/reconciliação próprias | fase de rede |
   | libdatachannel | 0.25.0 | MPL-2.0 | WebRTC **só se** houver multiplayer web | condicional |
   | bitsery | 5.2.5 | MIT | serialização binária versionada da rede | fase de rede |
   | Steamworks SDK | — | proprietária Valve | atrás de `PlatformServices`; **não vendorizado** | fase Steam |
   | Opus | 1.5.2 | licença a confirmar ao adotar | voz na rede | fase de rede |
   | Emscripten | — | MIT | alvo web | fase web |
   | Tracy | — | licença a confirmar ao adotar | profiling medido | contínuo |

2. **Gerador C++ (segunda parte) — adiado pelo [ADR-35](adr-35-geometria-solida-manifold.md) em 15/12/2026:** o gerador segue em TS e usa o Manifold em WASM. O plano abaixo fica guardado. Roadmap próprio em
   [docs/roadmap/gerador-cpp.md](../roadmap/gerador-cpp.md), em paridade
   parte a parte com o gerador TypeScript antes de qualquer ferramenta nova
   de modelagem (glm 1.0.3 em `double`, Manifold 4.0.0 Apache-2.0 para
   malhas fechadas, OpenSubdiv 3.8.0 TOST-1.0, meshoptimizer 1.3 MIT,
   tinygltf 3.1.0 MIT, ruído próprio portado do TS, CLI11 2.7.2,
   stb_image_write — Tracy, Opus, CLI11, glm e stb com **licença a
   confirmar ao adotar**).
3. **Multiplayer**: servidor autoritativo rodando o mesmo núcleo de sim;
   predição/reconciliação/interpolação próprias sobre
   GameNetworkingSockets. Nada de framework de rede que arraste engine.
4. **Steam**: SDK atrás da interface `PlatformServices` (impl real + Stub
   para dev/web/itch). O jogo nunca chama Steam fora dessa fronteira.
5. **Contrato com o gerador**: GLB + JSON de veículo
   (`vehiclecraft.vehicle`, versão 1) + JSON de circuito
   (`vehiclecraft.circuit`, versão 1), versionados dos dois lados. O
   gerador continua sendo a ferramenta; o game consome só o contrato.
6. **Kit permanente**: `cpp-game-kit/` no repo (template
   `game-simulation`/`game-render`/`game-platform`/`game-app`/`game-server`,
   agentes `cpp-game-scaffolder`/`cpp-game-implementer`/`cpp-game-reviewer`
   e `scripts/verify.sh`) + skill `cpp-game-development` em
   `.agents/skills/`, composta pelas skills da tabela em
   `.agents/skills/cpp-game-development/SKILL.md`.

## Regras vinculantes

- `-ffp-contract=off` em todos os alvos (medido aqui: com FMA ligada, a
  mesma expressão que devia dar 0 deu `0x1p-54`); nunca `-ffast-math`.
- Passo fixo de 120 Hz em `double`; o núcleo de sim é isolado (sem SDL,
  Filament, RmlUi, JSON, rede nem Steam nos includes — o `verify.sh` barra).
- RAII em toda fronteira, erros tipados com `std::expected`, sem
  `new`/`delete` crus nem cast C.

## Alternativas rejeitadas

- **Rust + GPUI + wgpu + Lightyear (ADR-33):** Lightyear arrasta
  `bevy_app`/`bevy_ecs` (engine disfarçada); geometria madura para portar o
  estúdio não existe no ecossistema Rust no mesmo nível.
- **bgfx:** pede um renderizador PBR próprio por cima; o Filament já traz
  PBR, gltfio e iluminação prontos e provados com o GLB real do estúdio.
- **Dear ImGui como UI do jogador:** aparência e acessibilidade erradas
  para HUD/menu de jogador; ImGui segue permitido como ferramenta de
  desenvolvimento interna.
- **FastNoise2:** resultados não bit-idênticos entre níveis SIMD — quebra o
  determinismo; o ruído do gerador será porte próprio do TS.
- **V-HACD:** arquivado; se um dia precisar de decomposição convexa, CoACD.
- **Módulos libigl GPL/AGPL:** incompatíveis com o MIT do projeto.
- **Game engines (Godot, Unreal, O3DE):** quebram a regra "sem engine" e o
  controle fino do contrato/determinismo.

## Consequências

- **Ganha-se:** um único ecossistema C++ para game **e** gerador (mesma
  toolchain, mesmas bibliotecas de geometria), render PBR pronto com
  `gltfio` provado no GLB real, e rede sem engine arrastada.
- **Perde-se:** a simplicidade de um deploy web estático no curto prazo
  (web é fase futura via Emscripten) e a memória-gerenciada do Rust —
  segurança passa a depender de RAII + sanitizers + análise estática,
  todos no `verify.sh`.
- **Atalho consciente:** o `game-app` do template apresenta em Vulkan na
  janela e renderiza OpenGL offscreen. O caminho OpenGL-em-janela entra
  pelo spike abaixo, não por premissa.

## Evidência (15/12/2026)

- Na máquina Linux do mantenedor (NVIDIA RTX 3060): o GLB real do estúdio
  (`car.evo-sedan`, 5,4 MB, 58 materiais) foi carregado com `gltfio` e
  renderizado offscreen em Vulkan e OpenGL; SDL3, RmlUi, JSON e Catch2
  compilaram e linkaram juntos com esta toolchain (Clang 18 + libc++ 18).
- O GLB em janela Vulkan (SDL3 com dica X11, identificador X11 como handle
  nativo) apresentou frames com o código do template; o mesmo código em
  OpenGL falhou em janela com `BadMatch` do GLX (XWayland) e passou a
  renderizar offscreen — comportamento **medido**, registrado como spike.
- Windows, macOS e web: **não verificados**.

## Limites conhecidos e spikes

1. **OpenGL em janela** (GLX×XWayland `BadMatch`). Caminhos: superfície
   Wayland do SDL3 com EGL, ou plataforma EGL própria do Filament.
2. **Windows/macOS:** build provado por SO com Filament pré-compilado.
3. **Web:** Emscripten + HUD RmlUi, quando a fase web chegar.
4. **Steam:** SDK com AppID de teste (480) — overlay, conquistas, lobby.
5. **Rede:** dois processos trocando poses (predição/reconciliação próprias)
   em loopback.
6. O equilíbrio fino de luz/sombra do jogo atual foi ajustado para a web;
   no Filament ele será re-medido (orçamento de frame por alvo).

## Emenda J00 — Ferramentas de verificação (16/12/2026)

O `game/scripts/verify.sh` passou a rodar, além de clang-format/clang-tidy (Clang 18, Apache-2.0 WITH LLVM-exception), duas ferramentas externas de verificação — não linkadas ao jogo, usadas só no portão:

| Ferramenta | Versão | Licença | Uso no `verify.sh` |
|---|---|---|---|
| cppcheck (`/usr/bin/cppcheck`) | 2.13.0-2ubuntu3 | GPL-3.0+ | análise estática de `game/source` e `game/tests` via `build-release/compile_commands.json`, com supressões estilísticas motivadas em `game/scripts/cppcheck-suppressions.txt` |
| ThreadSanitizer (`libclang_rt.tsan`, runtime do Clang) | Clang/libclang-rt-18 18.1.3-1ubuntu1 | Apache-2.0 WITH LLVM-exception | execução do binário de testes do preset `tsan` sobre `[audio],[j00]` (thread do áudio + mailbox atômico) |

O cppcheck é GPL-3.0+, mas roda como processo externo e não é distribuído nem linkado com o jogo (o jogo continua MIT); por isso não contamina a licença do artefato. O runtime TSan é compilado pelo próprio Clang 18 da toolchain. Nenhuma dependência nova entra no binário do jogo por esta emenda.
