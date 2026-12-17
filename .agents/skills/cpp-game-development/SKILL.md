---
name: cpp-game-development
description: Padrão de desenvolvimento de games em C++ do mantenedor (independente do estilo do jogo): C++23 com Clang 18 + libc++ 18, Filament com gltfio, SDL3 para janela/entrada, RmlUi sobre Filament, núcleo de simulação determinístico sem engine em 120 Hz, multiplayer e Steam atrás de fronteiras explícitas. Use ao criar, implementar ou revisar qualquer game em C++, ao portar física entre linguagens, e sempre que o trabalho envolver sim/render/UI nativa em C++.
---

# Desenvolvimento de Games em C++ (padrão do mantenedor)

Este é o pacote mestre. Ele **compõe** as skills existentes — não as substitui:

## Skills compostas — quando carregar cada uma

Progressivo: **sempre** = carregar em toda tarefa do kit; **ao tocar X** =
carregar somente quando o trabalho entra naquela camada.

| Skill | Quando | O que ela governa aqui |
|---|---|---|
| `engineering-standards` | sempre | Nomes completos, funções de um propósito, módulos removíveis, determinismo, validação na borda, testes+docs no mesmo trabalho |
| `lang-cpp` | sempre | C++23, RAII, zero `new`/`delete` crus e cast C, erros com `std::expected`, flags `-Wall -Wextra -Wpedantic -Wconversion -Wshadow -Werror`, sanitizers |
| `clang-context-indexing` | sempre | Navegação por símbolos via `compile_commands.json`/clangd em vez de grep às cegas |
| `clean-code` | sempre | Coesão, acoplamento, duplicação, código morto |
| `architecture-quality` | sempre | Direção de dependências (sim não conhece render/UI/rede/plataforma), fronteiras, sem globais ocultos |
| `accessibility` | ao tocar UI | WCAG 2.2 AA na HUD/menus: foco visível, contraste, teclado, nomes acessíveis |
| `rendering-3d` | ao tocar render 3D | Filament: orçamentos de frame/triângulos, LOD, sombras, fixtures visuais |
| `rendering-2d` | ao tocar HUD/2D | HUD RmlUi: batching, atlas, pacing de apresentação |
| `lang-c` | ao tocar fronteira C | SDL3/Filament expõem API C: posse e lifetime só na borda |
| `lang-glsl` | ao tocar shader cru | GLSL só dentro de material Filament customizado, validado no build |
| `performance-native` | ao medir/otimizar | Medição nativa (frame, draw calls); `-ffp-contract=off` sempre |
| `memory-management` | ao tocar posse/buffers | RAII e marcas d'água: engine, janela, buffers e arquivos morrem com o dono |
| `concurrency-quality` | ao tocar threads | Sim fora da thread de render; filas limitadas, cancelamento explícito |
| `error-handling` | sempre | Erros tipados na fronteira (`std::expected`), diagnóstico separado da mensagem ao usuário |
| `testing-quality` | sempre | Pirâmide de testes, determinismo, vetores dourados, flaky = falha |
| `benchmarking` | ao comparar performance | Protocolo repetível de medição antes de concluir qualquer ganho |
| `game-engine-architecture` | sempre | Sem game engine: fronteiras sim/render/plataforma, loop de passo fixo |
| `physics-tuning` | ao tunar física | Parâmetros por comportamento medido (clean-room), nunca por cópia |
| `physics-testing` | ao testar o sim | Skidpad, círculo constante, frenada: faixas de aceite executáveis |
| `physics-collision` | ao tocar colisão | Sólidos e consultas vivem no sim como dados puros |
| `shaders` | ao tocar material Filament | Materiais `.mat` validados pelo `matc` no build |
| `shader-programming` | ao criar efeito | Matemática do efeito testável; nada de speck dependente de GPU sem medida |
| `asset-pipeline` | ao tocar assets | Contrato GLB+JSON versionado (ADR-34); bake e LOD na borda do gerador |
| `input-systems` | ao tocar entrada | Ações nomeadas via SDL3; o sim recebe entrada normalizada, nunca tecla crua |
| `camera-systems` | ao tocar câmera | Follow/look-ahead/deadzone lendo estado por valor, em passo fixo |
| `audio-engineering` | ao tocar áudio | Síntese procedural própria (fase futura); mix medido, sem samples |
| `game-ui-ux` | ao tocar HUD/menus | HUD em RmlUi acessível por teclado; ImGui só como ferramenta de dev |
| `multiplayer-networking` | ao tocar rede | Servidor autoritativo com o mesmo sim; predição/reconciliação próprias |
| `realtime-synchronization` | ao tocar relógio/rede | Acumulador de passo fixo com clamp; rede reconcilia, cliente nunca manda |
| `serialization` | ao tocar dados | JSON nos contratos, binário versionado na rede; entrada validada na borda |
| `steam-publish` | ao tocar Steam | Steam só atrás de `PlatformServices`; SDK nunca vendorizado |
| `supply-chain-security` | ao adicionar dependência | URL+SHA256 fixados no FetchContent; dependência nova só com ADR |

## A stack (resumo; completa em `references/stack.md`)

- **Simulação**: biblioteca própria, `double`, passo fixo (120 Hz), pura e determinística — o mesmo código roda em cliente, servidor dedicado e testes. Física portada de referência por **comportamento** (clean-room), nunca por cópia de código GPL.
- **Render**: **Filament** (com `gltfio` para GLB) atrás de um wrapper RAII com erro tipado; Vulkan apresenta na janela, OpenGL renderiza offscreen até o spike GLX×XWayland fechar.
- **Janela/entrada**: **SDL3** (dica X11 nesta sessão Wayland): janela, teclado, gamepad/volante, hápticos.
- **UI**: **RmlUi** com interface de render própria sobre o Filament (fase do HUD); teclado é caminho obrigatório.
- **Rede**: servidor autoritativo rodando o mesmo sim; predição/reconciliação próprias sobre GameNetworkingSockets (fase futura, ADR-34).
- **Steam**: SDK atrás da interface `PlatformServices` (impl real + Stub para dev/web/itch). O jogo nunca chama Steam fora dessa fronteira.
- **Áudio**: síntese procedural própria portada do TypeScript (ADR-22/ADR-32), fase futura; sem samples.
- **Contrato com o gerador**: GLB + JSON de veículo (`vehiclecraft.vehicle` v1) + JSON de circuito (`vehiclecraft.circuit` v1), versionados dos dois lados (ADR-34).

## Regras não-negociáveis

1. **Sem game engine.** Nada de Godot/Unreal/O3DE como motor. Biblioteca fina (Filament, SDL3, RmlUi) é bem-vinda; framework de jogo, não.
2. **O núcleo de sim não conhece plataforma.** Nada de janela, GPU, rede, Steam ou relógio dentro de `game-simulation` — efeitos entram por parâmetro, saída é estado puro. O `verify.sh` barra includes de SDL/Filament/RmlUi/JSON/rede/Steam no sim.
3. **Determinismo é contrato.** Mesma entrada → mesmo estado, bit a bit. Passo fixo de 120 Hz em `double`, `-ffp-contract=off`, nunca `-ffast-math`, sem aleatoriedade sem seed derivada, sem ordem de `unordered_map` observável no caminho de lockstep.
4. **Steam nunca vaza para o núcleo.** `PlatformServices` é a única fronteira; o resto do jogo roda com a impl Stub em testes e na web.
5. **Integração não provada é spike primeiro.** OpenGL em janela, áudio, rede, Steam e web entram por spike com evidência, não por premissa (ver `cpp-game-kit/README.md`).
6. **Verificar antes de dizer pronto** (skill `engineering-standards` §11): `scripts/verify.sh` do kit — formato, build estrito, clang-tidy, testes, ASan+UBSan; registrar saída real.

## Fluxo de trabalho

1. Ler este arquivo + a referência do alvo que você vai tocar (`references/module-layout.md`).
2. Mudanças no sim: teste de paridade/comportamento **antes** do código (vetores dourados contra a referência).
3. Mudanças de render: fixture visual + orçamento (triângulos/draw calls/tempo de frame medidos, não estimados).
4. Mudanças de UI: checklist de acessibilidade (`checks/cpp-game-checklist.md`).
5. Fechar com o template de evidência (`templates/verify-report.md`) preenchido no relatório ao mantenedor.

## Template e agentes

O esqueleto compilável mora em `cpp-game-kit/template/` (alvos `game-simulation`, `game-render`, `game-platform`, `game-app`, `game-server`) e os agentes `cpp-game-scaffolder`, `cpp-game-implementer`, `cpp-game-reviewer` em `cpp-game-kit/agents/` — são o caminho padrão para projeto novo em C++ neste ecossistema, qualquer que seja o estilo do jogo.
