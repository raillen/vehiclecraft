# VehicleCraft — jogo nativo C++ (`game/`)

Jogo de direção em C++23 sem motor de jogo: simulação determinística própria (passo fixo de 120 Hz em `double`; desde o [ADR-36](../decisoes/adr-36-fisica-do-jogo-em-cpp.md) o C++ é a fonte da verdade da física do jogo — o modo Dirigir do estúdio TS ficou congelado, e a dirigibilidade segue a [especificação de dirigibilidade](handling-spec.md)), Filament para renderizar os GLBs exportados pelo estúdio, SDL3 para janela/entrada e RmlUi (interface própria sobre Filament) para menu e HUD. O som do motor, dos pneus e do nitro é síntese procedural em tempo real (seção [Áudio procedural](#áudio-procedural)), sem nenhum arquivo de áudio.

## Como rodar

Pré-requisitos já preparados pelo kit: toolchain em `cpp-game-kit/toolchain/` (Clang 18 + libc++ e pacote Filament 1.82.0 no cache do usuário, sem sudo).

```bash
# 1. Exportar carros e circuito do estúdio para game/assets/generated/ (a partir da raiz do repo)
npm run game:assets

# 2. Configurar e compilar (dentro de game/) — presets: debug, release, relwithdebinfo, sanitizer, tsan
cd game
cmake --preset release
cmake --build --preset release -j 12

# 3. Jogar (de volta à raiz do repo, ou use game/build-release/vehiclecraft-game)
cd ..
./game/build-release/vehiclecraft-game
# Saber qual build está rodando (tipo, otimização e commit)
./game/build-release/vehiclecraft-game --version
```

Os presets ficam em `game/CMakePresets.json` (Ninja + toolchain `cpp-game-kit/toolchain/clang-libcxx.cmake`, `binaryDir=game/build-<preset>`); por isso os comandos `cmake --preset …` / `ctest --preset …` rodam a partir de `game/`. `ctest --preset release` fica em `game/build-release`. O preset `release` usa `-O2 -DNDEBUG`; todos os presets herdam `-ffp-contract=off` da toolchain e nunca usam `-ffast-math`. Um build sem preset continua funcionando (`cmake -S game -B game/build`), mas configure sem `CMAKE_BUILD_TYPE` emite aviso no CMake.

Modos sem janela (evidência e automação):

```bash
# Captura uma imagem após 4 s de simulação com o piloto automático (dirigindo)
./game/build/vehiclecraft-game --backend vulkan --car car.evo-sedan --style arcade --autopilot --capture /tmp/dirigindo.png --capture-seconds 4

# Outras telas: --capture-screen menu|drive|pause|settings  ·  backend: --backend vulkan|opengl
# HUD de corrida (2000×1125) em modo demonstração, com os valores da referência
./game/build/vehiclecraft-game --window-size 2000x1125 --hud-demo --capture /tmp/hud.png --mute
# Comparador contra a referência (13 caixas ±3 px e 9 cores ΔE < 5); código 0 quando tudo passa
python3 game/scripts/compare-race-hud.py /tmp/hud.png --out-dir /tmp/hud-compare
# Volta completa com o piloto automático (imprime o tempo, sai com código 0)
./game/build/vehiclecraft-game --autopilot
# Ajuda completa em português
./game/build/vehiclecraft-game --help
```

Alternativa para o passo 1: a variável de ambiente `VEHICLECRAFT_GAME_ASSETS` pode apontar para outra pasta com `circuit.json` e os `<carro>.vehicle.json`/`.glb`.

## Benchmark determinístico (`--benchmark`)

```bash
./game/build-release/vehiclecraft-game --benchmark --benchmark-repeats 5 \
  --benchmark-out docs/gauntlet/jogo/base/benchmark/min_opengl-fl1_1280x720_evo-sedan_arcade.json \
  --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade
# sem --benchmark-out, o JSON vai para a saída padrão (o log de inicialização do Filament vai para stderr)
```

- Roda uma volta completa no piloto automático em modo headless (swapchain offscreen, sem vsync: `vsyncs_perdidos: null`), com passo fixo de 1/60 s (2 passos de 120 Hz por quadro; limite explícito de 300 s — volta incompleta falha com código diferente de 0) — mesmos argumentos dão os mesmos `quadros` e `contadores`.
- **Mitigação provisória de B-03 até a J05:** `--benchmark` aplica internamente `VisualQualityPreset::Performance` ao `RenderEngine` (mantendo `"preset": "padrao"` no esquema `1` e gravando `"preset_visual": "desempenho"` em `config`, enquanto o modo interativo preserva `VisualQualityPreset::Qualidade` como padrão), para não inflar o perfil mínimo antes da entrega dos presets na J05.
- `--benchmark-repeats N` (padrão 5) repete a volta; cada repetição grava `/proc/loadavg` no início e no fim (`load_average: [inicio_1min, fim_1min]`), marca `carga_alta: true` se qualquer leitura ultrapassar `limite_carga_alta` (`1.2`, emitindo aviso em `stderr`) e consolida `agregado.carga_aceitavel`.
- `quadro_ms` vai do latch do quadro até a conclusão do `flushAndWait` (inclui GPU; tentativas em que `beginFrame()` retorna falso acumulam o tempo gasto em `pendingSkippedMilliseconds` e somam-se ao próximo quadro desenhado, contando como engasgo com total de pulos em `frames_skipped`). `cpu_ms` tem `sim`, `sessao`, `render_submissao` e `ui` (p50/p99). `gpu_ms` vem do `FrameInfo.gpuFrameDuration` do Filament 1.82 (p50/p99); se o backend não fornecer, sai `null`.
- `carregamento_ms` mede do início do processo até o primeiro quadro submetido da primeira volta. O `build` (`tipo`, `otimizacao`, `commit` com sufixo `-dirty` quando há alterações locais) acompanha o JSON; o benchmark recusa rodar em build sem otimização (`Debug`/`-O0`), com mensagem em português e código diferente de 0. Quando `--benchmark-out` é informado, a escrita no caminho de saída é validada antes das voltas (sem truncar arquivos existentes nem criar arquivo vazio em erro). Erros de argumento ou falha ao gravar o JSON também saem em português com código diferente de 0.
- O warm-up faz readback síncrono e verifica que o quadro não está vazio nem uniforme na cor de limpeza (`isBlankOrUniformFrame`, até 12 tentativas); se o backend offscreen (OpenGL às vezes) devolver quadro vazio ou sólido sem cena, o benchmark reporta o erro em vez de medir pixels vazios. O redirecionamento temporário de `stdout` → `stderr` durante a inicialização descarrega ambos os fluxos (`fflush`/`std::cout.flush`) antes de restaurar `stdout`, mantendo o JSON sem `--benchmark-out` limpo.

Esquema JSON (`"esquema": 1`):

```json
{
  "esquema": 1,
  "build": {"tipo": "Release", "otimizacao": "-O2", "commit": "<hash ou desconhecido>"},
  "config": {"carro": "car.evo-sedan", "estilo": "arcade", "backend": "opengl", "feature_level": 1,
             "resolucao": [1280, 720], "preset": "padrao", "preset_visual": "desempenho", "repeticoes": 5, "limite_carga_alta": 1.2},
  "carregamento_ms": 0.0,
  "repeticoes": [
    {"load_average": [0.0, 0.0], "carga_alta": false, "volta_completa": true,
     "quadros": 0, "frames_skipped": 0, "renderables_visiveis": 0,
     "quadro_ms": {"p50": 0, "p95": 0, "p99": 0, "max": 0, "media": 0},
     "cpu_ms": {"sim": {"p50": 0, "p99": 0}, "sessao": {}, "render_submissao": {}, "ui": {}},
     "gpu_ms": {"p50": null, "p99": null},
     "vsyncs_perdidos": null}
  ],
  "contadores": {"draw_calls": 0, "triangulos": 0, "textura_mb": 0, "buffers_mb": 0,
                 "passes_sombra": 0, "renderables_visiveis": 0, "materiais": 0, "instancias_material": 0,
                 "metodo": {"draw_calls": "derivado", "renderables_visiveis": "medido", "...": "derivado"}},
  "agregado": {"quadro_ms_p99_mediana_das_repeticoes": 0, "carga_aceitavel": true}
}
```

### Contadores de render e métodos

O Filament 1.82 não expõe na API pública um contador de draw calls/triângulos/texturas (headers conferidos em `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/filament/Renderer.h`, `filament/Engine.h`, `filament/View.h` e `backend/DriverEnums.h`). A contagem de renderables visíveis na view é medida diretamente por `filament::View::getVisibleRenderableCount()` (`"metodo": {"renderables_visiveis": "medido"}`), e os demais contadores são **derivados** dos ativos e da configuração de sombras (`"derivado"`):

| Contador | Origem |
|---|---|
| `draw_calls` | primitivas dos renderables visíveis × (1 + `passes_sombra`) |
| `triangulos` | índices/3 do cenário da pista + malhas do carro |
| `textura_mb` | bytes das imagens carregadas (inclui cubemap do céu 6×64×64×4) / 1048576 |
| `buffers_mb` | bytes de vértices + índices da pista e do carro / 1048576 |
| `passes_sombra` | `shadowCascadeCount` das luzes direcionais com sombra (1 em `Desempenho`, 3 em `Qualidade`) |
| `renderables_visiveis` | contagem direta de renderables visíveis na view via `filament::View::getVisibleRenderableCount()` (`medido`) |
| `materiais` | materiais da pista + materiais do carro |
| `instancias_material` | instâncias de material distintas da pista + carro (`CarModel::materialInstanceCount()`, método `derivado`) |

Os valores são determinísticos e há teste de cena conhecida (`tests/j00-infrastructure.test.cpp`) e de entrada inválida (resolução zero, carro inexistente, feature level inexistente/câmera inexistente — todos com mensagem em português e código ≠ 0).

### Perfil mínimo emulado, `--feature-level` e `--camera`

```bash
./game/build-release/vehiclecraft-game --feature-level 1 --camera hood --backend opengl --autopilot --capture /tmp/capô.png --capture-seconds 4
```

- `--feature-level 0|1|2|3` seleciona o `FeatureLevel` do Filament. Nível fora de 0–3 ou não suportado pelo backend sai em português com código ≠ 0. **Menor nível funcional medido: 1** (OpenGL e Vulkan); FL1, FL2 e FL3 renderizam. **FL0 quebra** porque os materiais atuais (`lit-textured.filamat`, `ui-unlit.filamat`) foram compilados exigindo FL1 — a mensagem pede `--feature-level 1`; recompilar os materiais para FL0 fica fora desta onda. A captura de evidência do erro FL0 está no [RELATORIO-1](../gauntlet/jogo/ondas/J00-infraestrutura/RELATORIO-1.md).
- `--camera chase|hood|orbit` escolhe a câmera inicial (padrão `chase`); valor inválido sai em português com código ≠ 0.

## Matriz de capturas (`capture-matrix.py`)

```bash
python3 game/scripts/capture-matrix.py                 # captura a matriz sentinelas e gera a folha de contato
python3 game/scripts/capture-matrix.py --compare       # captura e compara com docs/gauntlet/jogo/base/sentinelas/
python3 game/scripts/capture-matrix.py --update-base   # grava a base candidata (JPEG) em docs/gauntlet/jogo/base/sentinelas/
python3 game/scripts/capture-matrix.py --compare --captures-dir captures/jogo/sentinelas/<data-hora>  # compara sem recapturar
python3 game/scripts/capture-matrix.py --game-binary game/build-release/vehiclecraft-game  # aponta para binário alternativo (ou VEHICLECRAFT_GAME_BINARY)
```

A matriz `sentinelas` usa Vulkan e 1280×720: menu (uma vez), os três carros × dois estilos × direção a 4 s de piloto automático nas câmeras chase/hood/orbit e pausa, e `--hud-demo` uma vez a 2000×1125. A saída fica em `captures/jogo/sentinelas/<data-hora>/` (fora do git), com `<nome>.console.log` por captura e uma folha de contato `contato.jpg` de até 400 KB. O script falha se qualquer captura sair com código ≠ 0 ou emitir linha de erro no console, conta e resume avisos de shader/render no relatório (incluindo `sampler parameters not set` e `Descriptor set ... was set between begin/endRenderPass` normalizados por handle), e ao final roda `compare-race-hud.py` sobre `hud-demo.png` (falhando se reprovar).

A comparação contra a base (JPEG em `docs/gauntlet/jogo/base/sentinelas/`) reprova (código 1) quando: **diferença média absoluta por canal > 3,0** (0–255) **ou** a **fração de pixels com diferença máxima de canal > 40/255 passa de 1%**. Os limites absorvem compressão JPEG/serrilhado sem esconder mudança visível de carro, câmera, HUD ou céu. Base ausente também sai com código 1. `--update-base` grava a base candidata; ela só vira base aprovada quando o veredito da J00 não apontar defeito nela. Detalhes e limiares em [docs/gauntlet/jogo/base/README.md](../gauntlet/jogo/base/README.md).

## Diagnóstico de latência de entrada

O laço interativo mede a cadeia tecla → apresentação com eventos sintéticos (a sessão XWayland não entrega teclas físicas ao jogo):

```bash
./game/build/vehiclecraft-game --backend vulkan --measure-input-latency
```

O modo injeta 100 eventos de tecla `W` via `SDL_PushEvent` em fases aleatórias do quadro (espaçamento 80–160 ms, semente fixa, máx. 25 s), entra dirigindo sozinho e imprime, por evento e em min/mediana/p95/máx: **poll** (late latch dos eventos SDL imediatamente antes dos passos da simulação), **submissão** (retorno do `endFrame`), **conclusão GPU** (`FrameInfo.gpuFrameComplete`), **flush** (retorno do `flushAndWait` no slot seguinte) e **apresentação**. Como este backend Vulkan/X11 reporta `displayPresent`/`displayPresentInterval` como inválidos (-1) no `FrameInfo` e o callback de conclusão do Filament 1.82 só existe no Metal, a apresentação é **estimada**: conclusão GPU + espera até o próximo ponto da grade de vsync ancorada no `vsync` do quadro (período do refresh SDL, 60 Hz nesta máquina). O relatório imprime a carga da máquina, os quadros pulados pelo pacing e uma amostra crua do `FrameInfo` para conferir essas premissas.

O ritmo do laço (janela) tem dois modos (`--latency-mode low|vsync`, padrão `low`):

- **`low` (just-in-time):** estima a fase do vsync pela mediana das últimas 32 amostras do `FrameInfo` (módulo o período do refresh SDL; erro mediano medido de 0,4–1,5 ms) e o orçamento de trabalho pelo p95 móvel dos últimos 120 quadros (latch → submissão → conclusão GPU). O laço dorme até `próximo_vsync − (orçamento + margem)` — `SDL_DelayPrecise` até ~1 ms do alvo e spin só no último ms — e só então faz `flushAndWait` do quadro anterior (no máximo 1 em voo), o late latch de todos os eventos SDL, os passos de 120 Hz com a entrada do mesmo quadro, interpola a pose renderizada pela fração do passo pendente, monta câmera/HUD e submete. Se um quadro perder o vsync alvo, a margem sobe 0,5 ms (teto 6 ms); 60 quadros bons a reduzem em 0,1 ms (piso 1 ms). O relatório da medição imprime margem, orçamento, vsyncs perdidos e o erro da fase.
- **`vsync`:** dorme até o slot fixo do quadro **antes** de ler a entrada e segue o mesmo restante do pipeline (flush, late latch, sim, câmera/HUD, submissão).

Nos dois modos, se o pacing do Filament mandar pular (`beginFrame` falso), o quadro não é desenhado nem submetido (a entrada continua sendo lida a cada volta). O swapchain da janela **não** usa `CONFIG_READABLE` (só o offscreen de captura lê de volta) e o `FrameRateOptions.interval` fica explícito em 1. O Filament 1.82 não expõe modo de apresentação (FIFO/MAILBOX) na API pública nem no `Engine::Config` — headers conferidos; o swapchain observado tem 4 imagens. O driver SDL Wayland nativo **não** roda neste build do Filament (só Xlib: `vkCreateXlibSurfaceKHR error=-1`, medido em 15/12/2026); exige rebuild do Filament com plataforma Wayland.

Com o latch atrasado (`low`), a espera de apresentação sai da conta: tecla→apresentação ≈ fase até o latch (≤16,7 ms a 60 Hz, mediana ~8 ms) + latch→apresentação (≈ trabalho + margem, ~10 ms com a máquina livre), então **mediana ~15 ms e máximo ≤30 ms são alcançáveis a 60 Hz FIFO** com orçamento apertado — o limite de ~33 ms valia para o latch no início do slot. Medições de 15/12/2026, todas com a máquina **carregada** por processos alheios (Chrome headless SwiftShader etc., load 10–19 conforme a passada; repetir com a máquina livre): antes das correções, poll travado em 16,7 ms (teto manual de 60 Hz pós-submissão) e `beginFrame` falso ignorado (9–108 em ~600 quadros submetidos mesmo assim); modo `vsync` — poll uniforme [0, 16,7] ms (mediana 7,4–10,3 ms), tecla→apresentação estimada com mediana 24,8–31,0 ms; modo `low` — tecla→apresentação mediana 26,3 ms (load 13,5) contra 31,0 ms do `vsync` medido em seguida (load 18,8), latch→apresentação 17,5 ms, vsyncs perdidos 113/812 (orçamento p95 aprendido de 22,7 ms sob carga, contra ~8 ms esperados com a máquina livre). A carga infla principalmente o p95/máximo: à mesma configuração, load ~10 → p95 33 ms/máx 34 ms; load ~19 → p95 52 ms/máx 86 ms.

## Verificação

```bash
bash game/scripts/verify.sh   # clang-format, ban do sim, preset release -Werror, clang-tidy, ctest, cppcheck, ASan+UBSan, TSan, escape hatches
```

O `verify.sh` usa os presets `release` (build `-Werror` e `ctest`), `sanitizer` (ASan+UBSan sobre `vehiclecraft-tests`), `tsan` (ThreadSanitizer sobre `[audio],[j00]`, cobrindo a troca de thread do áudio e o mailbox lock-free SPSC com buffer triplo) e também configura, compila e testa os presets `debug` e `relwithdebinfo`. Roda `run-clang-tidy` de forma obrigatória (falha se o script não existir) e **cppcheck** (`--project=build-release/compile_commands.json`, filtrado para `source/` e `tests/`) com `game/scripts/cppcheck-suppressions.txt` versionado — apenas entradas específicas por arquivo/linha (sem supressões globais); achado novo nos nossos arquivos derruba o script. O passo de política de código (`game/scripts/check-source-policy.py`) confere `.prumo/escape-hatches.json`: falha em anotação sem registro, registro sem anotação, `reinterpret_cast` fora de linha anotada e construções proibidas (`goto`, `new`/`delete` crus, `#define` de constante), e roda um autoteste com casos plantados em arquivo temporário (incluindo anotação órfã isolada). Versões e licenças das ferramentas de verificação (cppcheck 2.13.0 GPL-3.0+, runtime TSan do Clang 18 Apache-2.0 WITH LLVM-exception) estão na emenda ao [ADR-34](../decisoes/adr-34-stack-cpp-filament.md).

Os testes de contrato e o de piloto automático leem os assets exportados: rode `npm run game:assets` antes do `ctest` numa árvore limpa.

## Controles

| Ação | Teclado | Gamepad |
|---|---|---|
| Acelerar | `W` / `↑` | gatilho direito |
| Frear / ré | `S` / `↓` (parado, dá ré) | gatilho esquerdo |
| Virar | `A` `D` / `←` `→` | stick esquerdo / D-pad |
| Freio de mão | `Espaço` | botão X (oeste) |
| Nitro (arcade) | `N` / `Shift` esquerdo | botão A (sul) |
| Subir / descer marcha (câmbio manual, sim-cade) | `E` / `Q` | RB / LB |
| Reiniciar na largada | `R` | — |
| Telemetria de pneus/nitro/temperatura (oculta por padrão) | `T` | — |
| Câmera (perseguição → capô → órbita) | `C` | botão Y (norte) |
| Pausar / continuar | `Esc` | Start |
| Olhar livre na perseguição | arrastar com o botão direito do mouse | — |

No menu de pausa ficam os toggles do sim-cade: câmbio automático/manual e as assistências TCS, ESC e ABS (ligadas por padrão; desligar adiciona o comportamento cru da ficha de dirigibilidade). No arcade as assistências ficam sempre ligadas e a garrafa de nitro aparece no HUD.

Na tela inicial, configurações e menu de pausa, `Tab`/setas movem o foco (visível) e `Enter`/`Espaço` ativam; no gamepad, o D-pad move e o botão de baixo (sul) ativa. Na tela `Configurações` ficam os perfis rápidos (`Qualidade`, `Equilibrado`, `Desempenho`) e ajustes persistidos em `visual-settings.json` (`$XDG_CONFIG_HOME/vehiclecraft/` ou `~/.config/vehiclecraft/`): FXAA, MSAA 3D, MSAA UI, TAA, anisotropia, Bloom, oclusão ambiente (GTAO), sombras em cascata, Motion blur (radial periférico em alta velocidade + pan angular na direção, desligado em menus/pausa) e intensidade do blur. No menu, `Esc` sai do jogo.

## Arquitetura

```
game/source/sim        núcleo determinístico em double, 120 Hz, só biblioteca padrão
                       (física própria do jogo C++ — ADR-36; Dirigir do TS congelado)
game/source/world      leitura/validação dos contratos JSON → tipos do domínio
game/source/session    sessão de direção: acumulador de passo fixo, pose, voltas, câmeras, piloto automático
game/source/race       dados puros do HUD de corrida: classificação/rivais de ritmo, combustível, delta, térmica, minimapa, formatação e projeção no chão
game/source/settings   configurações visuais persistentes: perfis Qualidade/Equilibrado/Desempenho, leitura/gravação JSON e sanitização
game/source/render     Filament (cena, GLB via gltfio, materiais .mat compilados com matc), RmlUi sobre Filament e elementos do HUD
game/source/platform   PlatformServices (interface) + Stub — nenhuma SDK de Steam nesta versão
game/source/audio      áudio procedural: síntese pura e determinística (motor/pneus/nitro) + ponte fina SDL3
game/source/app        main + SDL (janela, entrada) + documentos RmlUi (composição)
game/tests             Catch2: aceite de dirigibilidade (9 cenários da ficha), determinismo bit a bit, validação de contratos
game/assets            documentos .rml/.rcss, materiais .mat, fonte Roboto (Apache-2.0, ver Roboto-License.txt)
```

Dependências, sempre nesta direção: `app → render/session/race/settings/audio/platform`, `session → world → sim`, `render → world/sim/race/settings`. O `sim` não conhece janela, GPU, relógio, arquivos, JSON ou rede — o `verify.sh` barra includes proibidos lá dentro.

## Contrato com o estúdio (v1)

O estúdio exporta (via `npm run game:assets`, ver `src/export/game-contract.ts`):

- `<preset>.glb` — o carro (`src/export/glb.ts`), para `car.evo-sedan`, `car.popular-classico` e `car.opala`.
- `<preset>.vehicle.json` — `{"contract":"vehiclecraft.vehicle","version":1, id, displayName, glbFileName, recipe, physics, bounds, pivots, axes, groundContacts, ...}`. O `physics` é o `metadata.physics` versionado do ativo.
- `circuit.json` — `{"contract":"vehiclecraft.circuit","version":1, ...}` com linha de centro, tangentes, normais, bordas, zebras, guarda-corpo, muros, largada, terreno e lombadas de `src/model/play/circuit.ts` + `TRACK_TERRAIN`/`TRACK_BUMPS`, e as faixas de superfície por distância ao eixo (asfalto/zebra/grama com fatores de atrito e rolamento).

O jogo valida nome do contrato, versão, tipos, números finitos e faixas na borda (`std::expected` com erro tipado e caminho em português); JSON inválido nunca vira estado parcial.

## Física do jogo (ADR-36)

A física é do C++: os dois estilos rodam o mesmo modelo dinâmico (`DriveDynamics`), com o arcade somando direção suavizada por média móvel da entrada, rampa de aderência traseira do freio de mão, assistente de drift e nitro, e o sim-cade somando relaxação do pneu, sensibilidade à carga, teto de yaw, câmbio manual (com limitador e ré) e assists desligáveis com comportamento cru. O arcade tem relaxação de pneu mais curta (0,30 m), sensibilidade à carga e queda ao deslizar com ganhos reduzidos, e a caixa automática usa histerese de rpm/tempo mínimo na marcha para não caçar entre a 1ª e a 2ª perto do redline (lotes L1–L3 do [backlog](backlog-fisica-jogabilidade.md); valores finais na [especificação](handling-spec.md)). O piloto automático (`--autopilot`) controla a velocidade por curvatura à frente (perfil de frenagem), então os tempos de volta medem o carro, não um freio errado; o HUD de corrida (`race-hud.rml`/`race-hud.rcss`, especificação em [hud-corrida.md](hud-corrida.md)) mostra posição/volta, classificação de 19 rivais de ritmo fictícios, bandeira/setor, tempo e delta da melhor volta, marcha, velocidade, combustível, escorregamento, asas com luz de troca/nitro, minimapa do circuito real e telemetria opcional (`T`) alimentada por `driveTelemetryViewOf` (deriva, aderência, ABS/TCS/ESC, temperaturas de pneu, nitro). A tabela de tempos/acertos de cada entrega está no CHANGELOG. Carro sem resumo físico utilizável cai para o modelo cinemático antigo, só nos dois estilos (com Ackermann, nitro, rampa do freio de mão e estado de drift no arcade). Os dois estilos têm física vertical (lote L3 do backlog): o carro segue o terreno em contato com `vv` limitado a 1,5 m/s, solta-se em voo balístico sobre quedas maiores que 0,2 m ou cristas de lombada (no ar só arrasto e yaw amortecido, 4,0/s abaixo de 0,5 rad/s e 0,8/s acima), pousa com restituição de 0,12 para impactos acima de 1,5 m/s (`landingImpulseMetersPerSecond` no estado) e a altura visual da carroceria passa por um filtro de 2ª ordem (`ω = 9,0 rad/s, ζ = 1,0`); a pose renderizada interpola entre os passos fixos de 120 Hz. O comportamento completo está na [especificação de dirigibilidade](handling-spec.md), com os 9 testes de aceite em `game/tests/handling.test.cpp`, os testes de voo/fallback/interpolação e determinismo bit a bit nos dois estilos. O teste de paridade dourada com o TypeScript foi removido junto com o golden (ADR-36).

## Áudio procedural

O som é gerado amostra a amostra, sem arquivos e sem dependência nova (o áudio do SDL3 já é dependência do jogo):

- **Motor:** pulsos de escape na ordem de disparo — cada ignição abre um pulso sobre o intervalo de disparo (`720°/cilindros`), a fundamental é `rpm/60 · cilindros/2` (quatro tempos; 3000 rpm com 4 cilindros = 100 Hz). O trem de pulsos passa por um passa-baixa de coletor cujo corte segue o acelerador, um tom senoidal na fundamental soma corpo, um bloqueador de CC torna o trem bipolar e um limitador suave (`tanh` + corte em ±1) fecha a mistura. O **gate de ignição** apaga o escape durante o corte de troca (janela de 0,12 s a cada troca, ou o `shiftTimer` da física) e no ciclo do limitador perto do redline; uma redução ganha um **blip** de acelerador de ~0,14 s; combustível acumulado no corte e ao tirar o pé em giro alto estoura como **estalo de escape**.
- **Cilindros:** o loader do contrato lê `powertrain.engineLayout` da receita exportada (`i4` → 4, `i6` → 6; campo aditivo `engineCylinderCount` do `VehicleDefinition`) e troca a contagem no sintetizador pela caixa atômica, sem tocar na thread de áudio. Sem receita legível, o padrão documentado é **4 cilindros**.
- **Pneus e freios:** ruído de rolamento filtrado que cresce com a velocidade, chiado de escorregamento (tom ~950–1450 Hz com wobble + ruído em faixa) proporcional à severidade derivada do estado — uso de aderência acima de 0,85, ângulos de escorregamento além do pico de 9°, deriva lateral além de 8°, freio de mão, patinagem (burnout) e travamento sem ABS — atenuado por superfície (asfalto ×1, calçada ×1,1 no chiado, grama ×0,3 e abafada), ruído de freio sob pressão e uma camada de "sopro" de nitro enquanto ativo. No ar não há contato: o chiado zera.
- **Arquitetura:** `game/source/audio/` separa a síntese pura (`DriveAudioSynthesizer` + `DriveAudioController`, sem SDL, sem dispositivo, determinística: mesma sequência de estados → mesmo buffer) da ponte fina `SdlAudioOutput` (stream de playback do SDL3, 44,1 kHz mono float). O laço principal publica o snapshot do estado em um mailbox SPSC lock-free com buffer triplo (`AudioStateMailbox`), garantindo que o callback da thread de áudio leia sempre um conjunto coerente (`throttle`, marcha, rpm, nitro etc.) sem mistura entre quadros, sem bloquear, sem alocar e sem lock. Menu e pausa são mudos (volume mestre 0,8 na direção), e `--mute` nem abre o dispositivo.
- **Sem dispositivo:** se o SDL não abre áudio (headless/CI), o jogo imprime um aviso em português e segue sem som; `--mute` dispensa o aviso.

```bash
./game/build/vehiclecraft-game --mute                                   # sem som (nem abre o dispositivo)
./game/build/vehiclecraft-game --autopilot --capture /tmp/x.png         # headless: com som se houver dispositivo, mudo se não houver
(cd game/build && ./vehiclecraft-tests "[audio]")                       # fundamental × rpm, chiado × escorregamento, limitador, determinismo
```

**Limitações:** a escuta/julgamento do timbre é do mantenedor (o agente não ouve o resultado; em 15/12/2026 só foram medidos fundamental, níveis e pico). A abertura do escape é fixa (0,5) — não há campo do contrato para ela. Cascalho não existe nas superfícies do circuito (asfalto/zebra/grama), então não há o crunch de pedrisco do estúdio. Carros elétricos/híbridos ainda usam a voz de combustão. O carro do fallback cinemático (sem `engineRevolutionsPerMinute` no estado) ganha uma estimativa de rpm pela velocidade (900 rpm → 92% do redline a 50 m/s), porque o HUD também não tem rpm dele.

## Limites conhecidos

- A garrafa de nitro só drena com o acelerador apertado. A física vertical não foi julgada ao volante em GPU real; o circuito exportado não tem quedas maiores que a tolerância de 0,2 m, então o voo só é exercitado nos testes com terreno sintético.
- Áudio: timbre ainda não julgado pelo mantenedor (ver [Áudio procedural](#áudio-procedural)); elétrico/híbrido soam como combustão.
- Sem rede/servidor dedicado e sem Steam (só o Stub de `platform/`).
- A superfície por faixa do circuito (asfalto/zebra/grama) substitui o `surfaceAt` da cidade usado pela viewport web; os fatores são os mesmos de `track.ts`.
- A lombada do circuito exportado é vazia (como na web); o dourado injeta uma lombada sintética na largada para exercitar o código.
- Céu/IBL procedurais gerados em C++ (gradiente + brilho do sol) em vez do KTX do pacote Filament, cujos valores renderizavam ruído colorido nos dois backends.
- A captura OpenGL headless ocasionalmente devolve quadros em branco neste driver; repetir a execução resolve (o modo Vulkan é estável). O `--benchmark` detecta quadro em branco no warm-up e reporta erro em vez de medir.
