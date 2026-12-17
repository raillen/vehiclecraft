# Relatório — Onda J00, iteração 2

**Base:** `11bf559` (inclui `3d661ec` e `d021dbb`) · **Commit:** único commit local desta entrega (`gauntlet-jogo(J00.2): ...`, contendo código, testes, docs e bases atualizadas; os JSONs de `base/benchmark/` trazem `"commit": "11bf55945e55-dirty"` por terem sido colhidos imediatamente antes do commit, comprovando `D-M6`) · **Implementador:** `gemini-4-hydrogen` (`antigravity_ORI`, substituto temporário por [B-06](../../BLOQUEIOS.md)) · **Data:** 2026-12-17.

**Nota de escopo e retomada (B-03 / B-06 / P9):**
- Portadas e completadas todas as correções válidas do worktree anterior `t3-28f44bc4` (referência somente leitura sobre `612cbe1`) para o `main` pós-`3d661ec` (`11bf559`), resolvendo os 8 arquivos em comum.
- **P9 (física congelada):** nenhuma regra ou fórmula de física (`sim-cade` / `arcade`) nem trajetória visual de câmera foi alterada; todos os 24 casos do aceite `[handling]` permanecem verdes.
- **Mitigação provisória de B-03 até a J05:** `createBenchmarkEngine` (`game/source/app/src/benchmark.cpp:94`) aplica `settings::visualSettingsForPreset(settings::VisualQualityPreset::Performance)` ao `RenderEngine` dentro de `--benchmark`, mantendo `"preset": "padrao"` no JSON (`esquema: 1`) e preservando `defaultVisualSettings()` (`VisualQualityPreset::Qualidade`) no modo interativo e nos testes de `settings`.
- **Explicitação pedida no Critério 11 (`VEREDITO-1.md`):**
  - `vehiclecraft-tests` linka `vehiclecraft-render` apenas para cobrir `computeRenderCounters`, `extractGlbRenderStats`, `RenderEngine::visibleRenderableCount` e `RmlRenderInterface` na suíte `[j00]`, sem alterar a direção de dependências da aplicação (`app → render/session/race/settings/audio/platform`, `session → world → sim`, `render → world/sim/race/settings`).
  - Em `DrivingSession`, a separação entre `cameraPose(..., previewPendingOrbitStep)` (`const`, leitura pura) e `commitCameraFrame` corrige o acoplamento de mutação existente antes da J00 para garantir determinismo das capturas quando o Filament pula quadros, preservando a trajetória visual em todos os modos.

---

## 1. Metas mensuráveis e aceites do `PLANO.md`

| Aceite do `PLANO.md` | Estado | Evidência |
|---|---|---|
| Presets `debug`, `release`, `relwithdebinfo`, `sanitizer`, `tsan` configuram/compilam; Release = `-O2 -DNDEBUG` + `-ffp-contract=off`, sem `-ffast-math`/`-O3`; configure sem `CMAKE_BUILD_TYPE` avisa | **cumprido** | `bash game/scripts/verify.sh` compila e testa todos os 5 presets; `game/build-release/compile_commands.json` verificado: 48/48 unidades próprias (`source/` + `tests/`) com `-O2` e `-ffp-contract=off`, 0/682 entradas com `-ffast-math`, `-Ofast` ou `-O3`; `game/CMakeLists.txt` emite aviso quando `CMAKE_BUILD_TYPE` está vazio |
| `bash game/scripts/verify.sh` verde com `cppcheck`, `TSan`, `clang-tidy` e política de escape hatches | **cumprido** | `bash game/scripts/verify.sh` saiu com código `0` após todas as edições: `sim` limpo, `clang-format --dry-run --Werror`, `clang-tidy` obrigatório limpo, `ctest` release (1/1), `cppcheck 2.13.0` (0 achados), `sanitizer` (ASan+UBSan: `233310 assertions in 68 test cases`), `tsan` `[audio],[j00]` (`220628 assertions in 21 test cases`), `debug` (`ctest` 1/1), `relwithdebinfo` (`ctest` 1/1) e `check-source-policy.py` (`8` autotestes + `2` escape hatches) |
| Benchmark determinístico em quadros e contadores; `--benchmark-repeats`, `--benchmark-out` e JSON puro em `stdout`; recusa build sem otimização | **cumprido** | 2 execuções consecutivas OpenGL FL1 720p sem `--benchmark-out`: `stdout` parseado por `python3 -c "json.loads(...)"` (1857 e 1858 B de JSON puro), `quadros = 2948` idênticos, `contadores` idênticos (`draw_calls = 356`, `renderables_visiveis = 179`, `triangulos = 112928`); `build-debug/vehiclecraft-game --benchmark --mute` saiu `1` em português |
| Contadores de render determinísticos (incluindo visíveis, cascatas de sombra, método `medido`/`derivado` e testes de sucesso/erro) | **cumprido** | `RenderEngine::visibleRenderableCount()` via `Scene::forEach` declara `"renderables_visiveis": "medido"` (`179` no evo-sedan, `138` no opala, `142` no popular); `passes_sombra` usa `shadowCascadeCount`; testes em `game/tests/j00-infrastructure.test.cpp` e `game/tests/j00-benchmark-session.test.cpp` |
| Perfil mínimo emulado (OpenGL + menor FL funcional + `--feature-level` + `--camera` + erro FL0 + detecção de quadro em branco) | **cumprido** | `--backend opengl --feature-level 1` funciona; `--feature-level 0` sai `1` com `"o feature level 0 não é suportado pelos materiais do jogo (mínimo 1); use --feature-level 1"`; benchmark valida quadros não vazios no warm-up |
| Matriz `sentinelas` (26 capturas Vulkan), `--update-base`, `--compare` com folha de contato ≤ 400 KB, zero erros de console, `compare-race-hud.py` saída 0 e prova de detecção de regressão plantada | **cumprido** | `--update-base` e `--compare`: 26/26 OK (`média ≤ 1,402`, `pixels>40 ≤ 0,064%`), 0 linhas de erro de console, `compare-race-hud.py` saída `0`, folha [sentinelas-contato.jpg](contato/sentinelas-contato.jpg) (`322 771` bytes ≤ 400 KB); planta magenta em cópia transitória deu saída `1` (`média = 12,297`, `8,339% > 40`) |
| Nenhum arquivo novo/alterado (fora as 3 exceções pré-existentes) acima de 350 linhas; nenhuma função nova/expandida acima de 40 linhas úteis; `game-application.cpp` ≤ ~40 linhas líquidas | **cumprido** | Conferido abaixo na §6: maior arquivo fora exceções tem `323` linhas (`j00-infrastructure.test.cpp`; `driving-session.cpp` caiu de `434` para `277` com extração de `driving-session-camera.cpp` e `-autopilot.cpp`); maior função tocada tem `38` linhas úteis (`commandLineHelpText`); `game-application.cpp` perdeu `7` linhas líquidas (`+16/-23`) |
| Linha de base Release (5 repetições × 6 perfis) gravada em `docs/gauntlet/jogo/base/benchmark/` com máquina livre | **cumprido** | Todos os 6 JSONs em [base/benchmark/](../../base/benchmark/) têm `carga_aceitavel: true` (load `1,49–2,09` < `4,0`), `volta_completa: true` e `frames_skipped: 0` |
| Testes novos de sucesso e erro para cada argumento/comportamento novo | **cumprido** | `tests/j00-infrastructure.test.cpp` + `tests/j00-benchmark-session.test.cpp` (68 casos no ASan+UBSan, `[audio],[j00]` com 21 casos e `220 628` asserções no TSan) |
| Documentação atualizada (`docs/game/README.md`, `base/README.md`, ADR-34, `ESTADO.md`, `LICOES.md`, `CHANGELOG.md`, `ROADMAP.md`, `RELATORIO-2.md`) | **cumprido** | ADR-34 já contém a Emenda J00; `docs/game/README.md`, `base/README.md`, `ESTADO.md`, `LICOES.md`, `CHANGELOG.md`, `ROADMAP.md` e `RELATORIO-2.md` atualizados e entregues neste commit |

---

## 2. Defeitos do `VEREDITO-1.md` (1 grave + 9 médios + 18 leves = 28)

| ID | Estado | Evidência |
|---|---|---|
| `D-G1` | **corrigido** | `extractGlbRenderStats` **19** linhas úteis (antes 86); `buildBenchmarkDocument` **38** e `buildBenchmarkJson` **20** (antes 47); `loadBenchmarkScene` **26** (antes 42); `parseCommandLine` **22** com tabelas `kFlagOptions`/`kValueOptions` (antes 206); `RenderEngine::create` **33** com helpers `createFilamentEngine`/`createSwapChain`/`createViews`/`createCameras`/`createLightingAndSky`/`createUserInterfaceAndBlur` ≤ 21 linhas (antes 126); `benchmark.cpp` **244** linhas (JSON extraído para `benchmark-report.cpp` 143 linhas); `driving-session.cpp` **277** linhas (`-autopilot.cpp` 119, `-camera.cpp` 99) |
| `D-M1` | **corrigido** | `flushStandardOutput()` em `game/source/app/src/benchmark.cpp:219-222` descarrega `std::fflush(stdout)` e `std::cout.flush()` antes do `dup2` restaurar `STDOUT_FILENO`; testado em 2 execuções OpenGL FL1 sem `--benchmark-out` com `json.loads` limpo em `stdout` e em `tests/j00-benchmark-session.test.cpp` |
| `D-M2` | **corrigido** | `benchmark-measure.hpp` fixa `kMaximumAcceptableLoadAverage = 4.0`; `benchmark.cpp` grava `carga_alta`, `config.limite_carga_alta`, `agregado.carga_aceitavel` e emite aviso em `stderr` quando load > 4.0; toda a base nova em `base/benchmark/` foi colhida com load `1,49–2,09` (`carga_aceitavel: true`) |
| `D-M3` | **corrigido** | `RenderEngine::visibleRenderableCount()` (`render-engine.cpp:814-839`) mede renderables ativos (`layerMask != 0`) via `Scene::forEach`; `render-counters.cpp` usa `shadowCascadeCount` real (`passes_sombra = 1` em `Performance`) e registra `"renderables_visiveis": "medido"`; testado em `tests/j00-infrastructure.test.cpp` |
| `D-M4` | **corrigido** | `benchmark-measure.cpp:37-45` (`recordBenchmarkFrameSample`) e `benchmark-measure.cpp` acumulam `pendingElapsedMilliseconds` nos quadros em que `beginFrame()` retorna falso, incrementam `frames_skipped` e imputam o tempo acumulado ao quadro desenhado seguinte (não perdem engasgos do p99/máx) |
| `D-M5` | **corrigido** | `benchmark-measure.cpp` define `validateLapCompletion`; se a volta atingir 300 s sem fechar, `isLapComplete` sai falso e `runRepetitions` retorna erro em português com código de saída diferente de `0`; testado com caso parcial e completo em `tests/j00-benchmark-session.test.cpp` |
| `D-M6` | **corrigido** | `game/cmake/update-git-commit.cmake` + alvo `vehiclecraft-git-info` em `game/CMakeLists.txt` checam `git status --porcelain` em tempo de build e acrescentam `-dirty` quando há modificações; comprovado pelo `--version` (`11bf55945e55-dirty`) e JSONs da base pré-commit |
| `D-M7` | **corrigido** | `game/scripts/capture-matrix.py` salva `<nome>.console.log` para cada uma das 26 capturas, falha se houver erro no console (`CONSOLE_ERROR_PATTERN`) e imprime resumo de avisos; `track-scene.cpp` vincula sempre `albedoMap` em `makeLitInstance`, zerando os 18 avisos `LitTextured` (restam apenas avisos dos materiais `base_lit_opaque_nocc` de `gltfio` nos carros; 0 linhas de erro nas 26 capturas) |
| `D-M8` | **corrigido** | `docs/gauntlet/jogo/ESTADO.md`, `LICOES.md`, `CHANGELOG.md` e `ROADMAP.md` atualizados e incluídos no mesmo commit da entrega J00.2 |
| `D-M9` | **corrigido** | Nenhuma evidência aponta para `/tmp`; folha de contato e log de comparação do HUD gravados permanentemente em `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/` (`sentinelas-contato.jpg` e `compare-race-hud.log`) e base JSON em `docs/gauntlet/jogo/base/benchmark/` |
| `D-L1` | **corrigido** | Constantes nomeadas em `render-counters.cpp` para tipos de componentes (`5120..5126`), escalares e header GLB |
| `D-L2` | **corrigido** | `isVehicleContractFile` unificada com `ends_with(".vehicle.json")` em `game/source/app/src/benchmark-assets.cpp:24-26` |
| `D-L3` | **corrigido** | Validação única em `game/source/render/include/vehiclecraft/render/feature-level.hpp` (`kMinimumFeatureLevel`/`kMaximumFeatureLevel`, `validateFeatureLevelRange`), usada por `command-line.cpp` e `render-engine.cpp` |
| `D-L4` | **corrigido** | Dimensões do céu (`render-engine.cpp`) e textura de asfalto (`track-scene.cpp`) nomeadas; `countDistinctMaterialInstances` em `car-model.cpp` conta instâncias reais via `RenderableManager` |
| `D-L5` | **corrigido** | `writeBenchmarkDocument` (`benchmark-report.cpp:119-141`) verifica abertura, chama `outputFile.flush(); outputFile.close(); if (!outputFile)` e checa retorno `< 0` do `std::printf` |
| `D-L6` | **corrigido** | `readIndex` / `readIndexField` e leituras protegidas dentro de `try/catch` em `render-counters.cpp` (sem `.at(...).get<>()` descoberto); testado com JSON de tipos inválidos em `tests/j00-infrastructure.test.cpp` |
| `D-L7` | **corrigido** | `appendGpuSample` (`benchmark-measure.cpp`) deduplica amostras usando `std::optional<uint32_t> lastGpuFrameIdentifier` |
| `D-L8` | **corrigido** | `import shutil` sem uso removido em `game/scripts/capture-matrix.py`; adicionados `--game-binary` e `VEHICLECRAFT_GAME_BINARY` |
| `D-L9` | **corrigido** | `MAX_MEAN_DIFF` reduzido para `3.0` em `game/scripts/capture-matrix.py`, `docs/game/README.md` e `docs/gauntlet/jogo/base/README.md`; todas as 26 capturas reais passaram com `média ≤ 1,402` |
| `D-L10` | **corrigido** | `game/scripts/verify.sh` exige `run-clang-tidy` (falha se ausente) e compila + testa `debug` e `relwithdebinfo` |
| `D-L11` | **corrigido** | `AudioStateMailbox` em `sdl-audio-output.hpp/.cpp` reescrito como SPSC lock-free com buffer triplo (`acquire`/`release`), eliminando rasgo lógico entre campos; teste em `tests/j00-infrastructure.test.cpp` valida snapshots inteiros no TSan + callback SDL real com driver `dummy` |
| `D-L12` | **corrigido** | `game/scripts/check-source-policy.py` isolou o caso plantado `anotação órfã isolada` (removendo o `reinterpret_cast` extra) e afirma fragmentos exatos em todos os 8 casos |
| `D-L13` | **corrigido** | `game/CMakeLists.txt` extrai a última flag real `-O*` de `CMAKE_CXX_FLAGS` + variante em `VEHICLECRAFT_BUILD_OPTIMIZATION` para `build-info.hpp` |
| `D-L14` | **corrigido** | `game/scripts/cppcheck-suppressions.txt` removeu todas as supressões globais (`useStlAlgorithm`, `passedByValue`, `constParameterReference`), convertendo loops para STL (`std::ranges::find_if`, `std::transform`, `std::accumulate`, `std::copy`) e mantendo apenas `unknownMacro` em RmlUi e 2 linhas exatas (`drive-physics.cpp:235`, `race-hud.test.cpp:80`) |
| `D-L15` | **corrigido** | Mensagens acentuadas (`está vazio`, `não podem`) em `game/CMakeLists.txt` |
| `D-L16` | **corrigido** | Seção `Arquitetura` de `docs/game/README.md` atualizada com `app → render/session/race/settings/audio/platform` e `render → world/sim/race/settings` |
| `D-L17` | **corrigido** | `render-engine.cpp` (`loadCheckedMaterials`) carrega `lit-textured.filamat` uma única vez, valida o FL suportado e compartilha a instância com `TrackScene` |
| `D-L18` | **corrigido** | `DrivingSession::cameraPose` agora é `const` puro (`previewPendingOrbitStep`); a mutação da câmera fica explícita em `DrivingSession::commitCameraFrame` (testado em `tests/j00-benchmark-session.test.cpp`) |

---

## 3. Comandos executados após a última edição e saídas resumidas

1. **Verificação completa:** `bash game/scripts/verify.sh` → **saída 0** (`2m51s`):
   - `sim` sem dependências proibidas: limpo.
   - `release`: compilado com `-Werror` + `clang-format --dry-run --Werror` + `clang-tidy` obrigatório limpo + `ctest` `1/1 Passed (0.94 sec)`.
   - `cppcheck 2.13.0`: `0` achados com `cppcheck-suppressions.txt` sem supressões globais.
   - `sanitizer` (ASan+UBSan): `All tests passed (233310 assertions in 68 test cases)`.
   - `tsan` (`[audio],[j00]`): `All tests passed (220628 assertions in 21 test cases)`.
   - `debug`: compilado + `ctest` `1/1 Passed (4.89 sec)`.
   - `relwithdebinfo`: compilado + `ctest` `1/1 Passed (0.94 sec)`.
   - `check-source-policy.py`: autoteste `8/8` (`anotação órfã isolada` isolada) + política limpa (`2` escape hatches em `.prumo/escape-hatches.json` para `render-engine.cpp` linhas `440` e `922`).
2. **Flags de compilação (`game/build-release/compile_commands.json`):** `682` entradas totais (`48` próprias em `source/` e `tests/`); `0` com `-ffast-math` ou `-Ofast`; `48/48` próprias com `-O2` e `-ffp-contract=off` (sem `-O3`).
3. **JSON puro em `stdout` no OpenGL + determinismo + erros de borda:**
   - `./game/build-release/vehiclecraft-game --version` → `vehiclecraft-game 11bf55945e55-dirty (build Release, otimização -O2)`.
   - 2 execuções de `./game/build-release/vehiclecraft-game --benchmark --benchmark-repeats 1 --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade --mute` (sem `--benchmark-out`): ambas produziram `stdout` JSON válido (`1857` e `1858` bytes via `json.loads`), `"commit": "11bf55945e55-dirty"`, `quadros = 2948`, `frames_skipped = 0`, `renderables_visiveis = 179`, `draw_calls = 356` idênticos entre si (e avisos apenas em `stderr`).
   - `./game/build-debug/vehiclecraft-game --benchmark --mute` → saída `1`: `Benchmark: o benchmark exige um build otimizado (atual: Debug, otimização -O0). Use cmake --preset release && cmake --build --preset release`.
   - `./game/build-release/vehiclecraft-game --backend opengl --feature-level 0 --mute --capture-seconds 1` → saída `1`: `Motor gráfico: o feature level 0 não é suportado pelos materiais do jogo (mínimo 1); use --feature-level 1`.
4. **Matriz visual e regressão plantada:**
   - `python3 game/scripts/capture-matrix.py --matrix sentinelas --update-base` → saída `0`, 26 JPEGs em `docs/gauntlet/jogo/base/sentinelas/`, 0 linhas de erro de console (1039 avisos de `base_lit_opaque_nocc` vindos de `gltfio`; 0 avisos de `LitTextured`/`UiUnlit`).
   - `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare` → saída `0`, `26/26` dentro dos limites (`MAX_MEAN_DIFF = 3.0`, `MAX_OUTLIER_FRACTION = 1%`; pior média `1,402` em `direcao_orbit_car.popular-classico_simcade`, pior `pixels>40` `0,064%` em `direcao_hood_car.opala_simcade`), `compare-race-hud.py` saída `0`.
   - Teste de regressão plantada em cópia transitória (bloco magenta em `direcao_chase_car.evo-sedan_arcade.png`): `--compare` retornou código `1` (`FALHA direcao_chase_car.evo-sedan_arcade: média=12.297 (limite 3.0) pixels>40=8.339% (limite 1.0%)`); cópia transitória removida após o teste.

---

## 4. Desempenho medido na base candidata (Release `-O2`, 5 repetições, máquina livre)

Todos os tempos abaixo são **medidos** na RTX 3060 (em `docs/gauntlet/jogo/base/benchmark/*.json`, com mitigação provisória `VisualQualityPreset::Performance` para B-03 até a J05, `"preset": "padrao"`, `load_average` entre `1,49` e `2,09`, `carga_aceitavel: true`, `volta_completa: true` e `frames_skipped: 0`). O fator de equivalência para a GPU de 2014 (`gpu_ms` p99 ≤ 1,50 ms na RTX 3060, definido no `ORCAMENTO.md` da J01) permanece **hipótese**. `renderables_visiveis` é **medido** (`Scene::forEach`); os demais contadores de cena são **derivados** com `passes_sombra = 1`.

| Perfil | Preset | Backend | Resolução | Carro × estilo | Quadros | p50 (ms) | p95 (ms) | p99 (ms) | máx pior rep. (ms) | CPU p50 sim/ses/ren/UI (ms) | GPU p50/p99 (ms) | draws | tris | text. (MB) | bufs (MB) | visíveis | mat / inst | Carreg. (ms) | Load (1 min) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `evo-sedan` × arcade | 2948 | 1,204 | 1,375 | 1,619 | 3,887 | 0,040/0,002/0,093/0,010 | 0,732 / 0,806 | 356 | 112 928 | 16,28 | 6,45 | 179 | 60 / 78 | 267,86 | 1,66–1,85 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `evo-sedan` × simcade | 2444 | 1,203 | 1,344 | 1,535 | 2,555 | 0,042/0,002/0,096/0,012 | 0,726 / 0,796 | 356 | 112 928 | 16,28 | 6,45 | 179 | 60 / 78 | 232,91 | 1,61–1,75 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `opala` × arcade | 3621 | 1,152 | 1,331 | 1,579 | 9,154 | 0,040/0,002/0,084/0,013 | 0,727 / 0,800 | 274 | 99 199 | 15,91 | 5,81 | 138 | 54 / 72 | 237,82 | 1,63–2,09 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `popular-classico` × arcade | 7213 | 1,165 | 1,274 | 1,488 | 6,771 | 0,038/0,002/0,086/0,012 | 0,727 / 0,803 | 282 | 96 174 | 15,91 | 5,72 | 142 | 54 / 72 | 481,97 | 1,61–2,09 |
| Alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × arcade | 2948 | 1,371 | 1,580 | 1,921 | 11,598 | 0,047/0,002/0,109/0,013 | 0,827 / 0,951 | 356 | 112 928 | 16,28 | 6,45 | 179 | 60 / 78 | 303,43 | 1,49–1,67 |
| Alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × simcade | 2444 | 1,400 | 1,794 | 2,354 | 4,884 | 0,049/0,003/0,111/0,013 | 0,832 / 0,949 | 356 | 112 928 | 16,28 | 6,45 | 179 | 60 / 78 | 358,00 | 1,49–1,99 |

---

## 5. Evidências permanentes no repositório e o que não foi verificado

- **Evidências visuais e HUD:** [sentinelas-contato.jpg](contato/sentinelas-contato.jpg) (`322 771` bytes, inspecionada visualmente junto com `menu.jpg`, `hud-demo.jpg`, `direcao_chase_car.evo-sedan_arcade.jpg` e `direcao_hood_car.opala_arcade.jpg`), [compare-race-hud.log](contato/compare-race-hud.log) (`2587` bytes, `APROVADO`, saída `0`) e 26 JPEGs em [base/sentinelas/](../../base/sentinelas/).
- **Evidências de benchmark:** 6 JSONs em [base/benchmark/](../../base/benchmark/).
- **O que não foi verificado:**
  1. Execução em GPU física de 2014 (hardware ausente — razão contra RTX 3060 segue hipótese até validação humana ou de hardware-alvo).
  2. Sessão interativa com teclado/gamepad físicos em janela X11/Wayland (ambiente automatizado headless).

---

## 6. Arquivos tocados e contagem de linhas (`11bf559..HEAD`)

`git diff 11bf559 --shortstat`: `74 files changed, 2151 insertions(+), 1678 deletions(-)` (além dos arquivos novos listados abaixo). Todo arquivo novo ou alterado fora das 3 exceções pré-existentes (`game-application.cpp`, `render-engine.cpp`, `track-scene.cpp`) tem `≤ 323` linhas (`≤ 350`).

- **Código C++ e build:**
  - `game/CMakeLists.txt` (247 L), `game/cmake/update-git-commit.cmake` (28 L, novo)
  - `game/source/app/src/benchmark.hpp` (18 L), `benchmark.cpp` (244 L), `benchmark-assets.hpp` (16 L), `benchmark-assets.cpp` (110 L), `benchmark-measure.hpp` (69 L), `benchmark-measure.cpp` (185 L), `benchmark-report.hpp` (43 L, novo), `benchmark-report.cpp` (143 L, novo), `build-info.hpp` (63 L), `command-line.cpp` (311 L), `game-application.cpp` (2234 L, `-7` L líquidas: `+16/-23`)
  - `game/source/render/include/vehiclecraft/render/feature-level.hpp` (20 L, novo), `car-model.hpp` (77 L), `render-counters.hpp` (78 L), `render-engine.hpp` (193 L), `track-scene.hpp` (46 L)
  - `game/source/render/src/car-model.cpp` (244 L), `mesh-builder.hpp` (86 L), `render-counters.cpp` (316 L), `render-engine.cpp` (930 L, exceção), `track-scene.cpp` (578 L, exceção)
  - `game/source/session/include/vehiclecraft/session/driving-session.hpp` (138 L), `game/source/session/src/driving-session.cpp` (277 L), `driving-session-autopilot.cpp` (119 L, novo), `driving-session-camera.cpp` (99 L, novo)
  - `game/source/audio/include/vehiclecraft/audio/sdl-audio-output.hpp` (96 L), `game/source/audio/src/sdl-audio-output.cpp` (118 L)
  - `game/source/race/src/race-format.cpp` (322 L), `game/source/settings/src/visual-settings.cpp` (228 L), `game/source/sim/src/body-attitude.cpp` (110 L), `game/source/sim/src/chase-camera.cpp` (93 L)
- **Testes:** `game/tests/drive-audio.test.cpp` (205 L), `game/tests/j00-infrastructure.test.cpp` (323 L), `game/tests/j00-benchmark-session.test.cpp` (101 L, novo)
- **Scripts e política:** `game/scripts/capture-matrix.py` (257 L), `game/scripts/check-source-policy.py` (243 L), `game/scripts/cppcheck-suppressions.txt` (13 L), `game/scripts/verify.sh` (121 L), `.prumo/escape-hatches.json` (21 L)
- **Funções novas/expandidas vs. `11bf559` (todas `≤ 40` linhas úteis):** `commandLineHelpText` (38), `buildBenchmarkDocument` (38), `parseCommandLine` (22), `RenderEngine::create` (33), `RenderEngine::visibleRenderableCount` (25), `SdlAudioOutput::~SdlAudioOutput` (27), `extractGlbRenderStats` (19), `accumulateMeshStats` (24), `componentCountOf` (21), `deriveRenderCounters` (20), `parseGlbJson` (20), `loadBenchmarkScene` (26), `buildBenchmarkJson` (20), `writeBenchmarkDocument` (23), `runRepetitions` (28), `createBenchmarkEngine` (19), `capture-matrix.py::main` (35), `policy_self_test_cases` (34).
- **Documentação e bases:** `docs/game/README.md` (234 L), `ROADMAP.md` (167 L), `CHANGELOG.md` (1213 L), `docs/gauntlet/jogo/ESTADO.md` (35 L), `docs/gauntlet/jogo/LICOES.md` (34 L), `docs/gauntlet/jogo/base/README.md` (28 L), `docs/gauntlet/jogo/base/benchmark/*.json` (6 × 253 L), `docs/gauntlet/jogo/base/sentinelas/*.jpg` (26 arquivos), `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/{sentinelas-contato.jpg,compare-race-hud.log}`, `docs/gauntlet/jogo/ondas/J00-infraestrutura/RELATORIO-2.md` (este arquivo).
