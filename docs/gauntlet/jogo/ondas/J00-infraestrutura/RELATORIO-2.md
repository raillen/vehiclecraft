# Relatório — Onda J00, iteração 2

**Base inicial do trilho:** `11bf559` (que já inclui `3d661ec`: configurações visuais persistentes, `blur-post.mat`, HUD diegético, copas esféricas e carros reconstruídos com Manifold; sobreposto no `main` por `4cf0f9f` com J01 estacionada em `9,3` e `run.sh`) · **Código C++/CMake integrado e medido:** `3d33ad2` (composto pela integração `5965662` + ajuste de determinismo da câmera `orbit` em `3d33ad2`) · **Entrega final (base + documentação):** `HEAD` (commit seguinte que não altera nenhuma linha de código C++/scripts) · **Implementador:** substituto temporário `gemini-4-hydrogen` (`antigravity` / `t3/eccb667f` selecionado após comparação com `antigravity_ORI` / `t3/a79daf8a`, ambos retomados após reset de cota em [BLOQUEIOS › B-06](../../BLOQUEIOS.md#b-06-rotas-do-deepseek-v41-flash-1214-esgotadas-substituto-temporário-hydrogen-em-vigor)), integrado e finalizado pelo orquestrador no `main` · **Data:** 2026-12-17.

**Notas de escopo e proveniência (P9 / B-03 / B-06 / `D-M6` / Critério 11):**
- **P9 (física congelada):** nenhuma regra ou fórmula de física (`sim-cade` / `arcade`) nem trajetória visual esperada de câmera foi alterada; todos os 24 casos `[handling]` permanecem verdes dentro do `verify.sh`.
- **Mitigação provisória de B-03 até a J05:** `createBenchmarkEngine` (`game/source/app/src/benchmark.cpp`) aplica `settings::visualSettingsForPreset(settings::VisualQualityPreset::Performance)` ao `RenderEngine` dentro de `--benchmark` (FXAA, sem MSAA/TAA/Bloom/GTAO/motion blur, 1 cascata de sombra a `1024 px`, anisotropia `1×`), mantendo `"preset": "padrao"` no esquema JSON `1` e preservando `defaultVisualSettings()` (`VisualQualityPreset::Qualidade`) no modo interativo e nos testes `[visual-settings]`.
- **Proveniência `-dirty` e ativos gerados no `main`:** o `main` possui modificações WIP pré-existentes e fora do escopo do jogo C++ em `src/generators/ground/car/` (`details/hardware.ts`, `interior/build.ts`, `interior/floor-wells.ts`) e testes de estúdio em `tests/`. Por isso:
  1. os builds sobre o commit `3d33ad2` estampam `"commit": "3d33ad23e5f2-dirty"` (mecanismo `game/cmake/update-git-commit.cmake` em tempo de build detectando a árvore de trabalho não limpa);
  2. os `.glb` já exportados em `game/assets/generated/` no workspace `main` possuem `112 928` triângulos (`evo-sedan`), `99 199` (`opala`) e `96 174` (`popular-classico`). Numa árvore limpa reexportando apenas o TS commitado (`npm run game:assets` sem os WIPs de `src/generators/ground/car/`), `car.evo-sedan.glb` volta a `112 388` triângulos.
- **Explicitação pedida no Critério 11 (`VEREDITO-1.md`):**
  - `vehiclecraft-tests` linka `vehiclecraft-render` para cobrir `deriveRenderCounters`, `extractGlbRenderStats`, `RenderEngine::visibleRenderableCount` e `RmlRenderInterface` na suíte `[j00]`, mantendo inalterada a direção de dependências em produção (`app → render/session/race/settings/audio/platform`, `session → world → sim`, `render → world/sim/race/settings`, `sim` sem dependências proibidas verificado no `verify.sh`).
  - Em `DrivingSession`, `cameraPose(..., previewPendingOrbitStep) const` é leitura pura sem mutação (não altera estado em quadros pulados); na direção (`DrivingSession::stepOnce`), `orbitAngleRadians_` avança no passo fixo da simulação (`1/120 s`), enquanto no menu sem clock de simulação (`commitCameraFrame(..., advanceOrbit = isMenuOrbit)`), o avanço só ocorre quando `beginFrame()` aceita o quadro. Isso corrige o acoplamento de `D-L18` e preserva o determinismo das capturas `direcao_orbit_car.*` e `menu` mesmo quando o Vulkan pula quadros de aquecimento (`3d33ad2`).

---

## 1. Aceites do `PLANO.md`

| Aceite do `PLANO.md` | Estado | Evidência objetiva no `3d33ad2` |
|---|---|---|
| Passo 0 (`.gitignore` `game/build*/`, sem artefatos gerados nem builds no git) | **cumprido** | `game/build*/`, `game/assets/generated/` e `captures/` ignorados; entrega contém apenas código, scripts, bases e documentação versionados |
| `CMakePresets.json` com 5 presets (`debug`, `release`, `relwithdebinfo`, `sanitizer`, `tsan`), Release `-O2 -DNDEBUG`, `-ffp-contract=off`, sem `-ffast-math`/`-O3`, aviso em `CMAKE_BUILD_TYPE` vazio, `--version` com otimização real | **cumprido** | Todos os 5 presets configuram, compilam e passam testes em `bash game/scripts/verify.sh`; `game/build-release/compile_commands.json` verificado: `48/48` unidades próprias (`source/` + `tests/`) com `-O2` e `-ffp-contract=off`, `0/682` com `-ffast-math`/`-Ofast`/`-O3`; configure com `-DCMAKE_BUILD_TYPE=` emitiu `CMake Warning at CMakeLists.txt:27 (message): CMAKE_BUILD_TYPE está vazio...`; `--version` reporta `Release -O2`, `RelWithDebInfo -O2` e `Debug -O0` |
| Modo `--benchmark` determinístico, offscreen (`vsyncs_perdidos: null`), `--benchmark-repeats`, `--benchmark-out` ou `stdout` JSON limpo, `carregamento_ms`, `load_average` + `carga_alta`, recusa `-O0`, erros em português | **cumprido** | Duas execuções OpenGL FL1 720p sem `--benchmark-out`: `stdout` validado por `json.loads` (`1853` e `1858` bytes de JSON puro, zero vazamento em `stdout`), `quadros = 2948`, `renderables_visiveis = 179` e `contadores` idênticos; `build-debug/vehiclecraft-game --benchmark --mute` saiu `1` em português |
| Contadores de render determinísticos (`renderables_visiveis` medido, cascatas ativas de sombra, método `medido`/`derivado` e testes de sucesso/erro) | **cumprido** | `RenderEngine::visibleRenderableCount()` via `filament::View::getVisibleRenderableCount()` registra `"renderables_visiveis": "medido"` (`179`, `138`, `142`); `passes_sombra` consulta `LightManager::getShadowOptions(sunInstance).shadowCascades` (`1` em `Performance`); coberto em `[j00]` |
| Perfil mínimo emulado (`--backend opengl --feature-level 0\|1\|2\|3`, `--camera chase\|hood\|orbit`, erro FL0, detecção de quadro em branco) | **cumprido** | `--feature-level 0` falha nos dois backends (exit `1`, pede `--feature-level 1`, `stdout` vazio); menor nível funcional medido = `1`; warm-up OpenGL FL1 validado com `frames_skipped: 0` |
| Matriz `sentinelas` (`capture-matrix.py`), `--update-base`, `--compare` com teto documentado, `<nome>.console.log`, `compare-race-hud.py` saída `0`, folha ≤ `400 KB`, prova de regressão | **cumprido** | `--update-base` e duas passadas seguidas `--compare` em `3d33ad2` aprovaram `26/26` (`média ≤ 1,589 ≤ 3,0`, `pixels>40 ≤ 0,107% ≤ 1,0%`, `0` linhas de erro de console), `compare-race-hud.py` saída `0` (`13/13` caixas, `9/9` cores `ΔE ≤ 2,675`), [sentinelas-contato.jpg](contato/sentinelas-contato.jpg) (`322 645` bytes) e provas em [regressao-plantada.txt](contato/regressao-plantada.txt) |
| `verify.sh` com `clang-format`, `clang-tidy` obrigatório, `cppcheck`, ASan+UBSan, TSan (`[audio],[j00]`), `debug`, `relwithdebinfo`, `.prumo/escape-hatches.json` e `check-source-policy.py` | **cumprido** | `bash game/scripts/verify.sh` saída `0`: `233 312` asserções / `68` casos (ASan+UBSan), `220 630` asserções / `21` casos (TSan cobrindo `AudioStateMailbox` triple-buffer e callback real do SDL), `cppcheck 2.13.0` sem supressões globais, `8` casos plantados + `2` escape hatches |
| Linha de base Release (5 repetições × 6 perfis) gravada em `docs/gauntlet/jogo/base/benchmark/` com carga controlada | **cumprido** | Os 6 JSONs em [base/benchmark/](../../base/benchmark/) gravados em `3d33ad23e5f2-dirty` com `load_average` `0,69–2,33`, `carga_aceitavel: true`, `volta_completa: true` e `frames_skipped: 0` |
| Documentação atualizada (`docs/game/README.md`, ADR-34, `base/README.md`, `ESTADO.md`, `LICOES.md`, `BLOQUEIOS.md`, `ROADMAP.md`, `CHANGELOG.md`, `RELATORIO-2.md`) | **cumprido** | ADR-34 já contém a Emenda J00; todos os documentos de retomada, base e relatório atualizados sem referências efêmeras em `/tmp/` |
| Nenhum arquivo novo/alterado fora das 3 exceções pré-existentes > `350` linhas; funções novas/expandidas ≤ `40` linhas úteis; `game-application.cpp` ≤ `+40` linhas líquidas | **cumprido** | Maior arquivo fora `game-application.cpp` (`2234`, `-7`), `render-engine.cpp` (`942`) e `track-scene.cpp` (`578`) tem `323` linhas (`driving-session.cpp` caiu de `434` para `278`); funções novas/expandidas têm `≤ 38` linhas úteis (`commandLineHelpText` `36`, `buildBenchmarkDocument` `38`, `updateMotionBlurVector` `38` após extrair `normalizeVector3`) |

---

## 2. Defeitos do `VEREDITO-1.md` (`D-G1`, `D-M1`..`D-M9`, `D-L1`..`D-L18`)

| ID | Severidade | Estado | Como foi corrigido e evidência |
|---|---|---|---|
| `D-G1` | grave | **corrigido** | `extractGlbRenderStats` (`19` úteis), `buildBenchmarkDocument` (`38`), `buildBenchmarkJson` (`20`), `loadBenchmarkScene` (`26`), `parseCommandLine` com tabelas `kFlagOptions`/`kValueOptions` (`22`; `commandLineHelpText` `36`), `RenderEngine::create` (`33`, com 7 helpers ≤ `22` + `normalizeVector3` mantendo `updateMotionBlurVector` em `38` úteis). `benchmark.cpp` (`244` L) extraiu `benchmark-report.{hpp,cpp}` (`43`/`143` L); `driving-session.cpp` (`278` L, era `434`) extraiu `-autopilot.cpp` (`119` L) e `-camera.cpp` (`102` L) |
| `D-M1` | médio | **corrigido** | `flushStandardOutput()` (`std::fflush(stdout); std::cout.flush();`) em `game/source/app/src/benchmark.cpp` antes de restaurar `dup2(savedStdout, STDOUT_FILENO)`; testado no OpenGL FL1 sem `--benchmark-out` (`json.loads` em `stdout` puro) e em `j00-benchmark-session.test.cpp` |
| `D-M2` | médio | **corrigido** | `benchmark-measure.hpp` fixa `kMaximumAcceptableLoadAverage = 4.0`; JSON registra `limite_carga_alta`, `carga_alta` por repetição, `agregado.carga_aceitavel` e aviso em `stderr` quando > `4.0`; toda a base nova em `base/benchmark/*.json` foi colhida com load `0,69–2,33` (`carga_aceitavel: true`) |
| `D-M3` | médio | **corrigido** | `RenderEngine::visibleRenderableCount()` chama `filament::View::getVisibleRenderableCount()` (`render-engine.cpp:819`), gravado em `"renderables_visiveis"` nas repetições e nos contadores com `"metodo": {"renderables_visiveis": "medido"}`; `passes_sombra` lê `shadowCascades` do `LightManager` no `sunEntity_` |
| `D-M4` | médio | **corrigido** | `benchmark-measure.cpp::measureFrame` mede `simMilliseconds` e `sessionMilliseconds` antes do `beginFrame()`, e quando `beginFrame()` retorna falso registra o tempo de parede da tentativa via `recordFrame(..., false, samples)` incrementando `"frames_skipped"` em vez de descartar engasgos |
| `D-M5` | médio | **corrigido** | `validateLapCompletion` (`benchmark-report.cpp`) retorna erro explícito (`"volta parcial: <N> quadros, <t> s simulados"`) quando `!samples.isLapComplete`, e cada repetição grava `"volta_completa"`; coberto em `j00-benchmark-session.test.cpp` |
| `D-M6` | médio | **corrigido** | `game/cmake/update-git-commit.cmake` + alvo `vehiclecraft-git-info` em `game/CMakeLists.txt` rodam em **tempo de build** e anexam `-dirty` a `kGeneratedGitCommit` via `git status --porcelain`; comprovado em `--version` e em `"commit": "3d33ad23e5f2-dirty"` |
| `D-M7` | médio | **corrigido** | `capture-matrix.py` grava `<nome>.console.log` nas 26 capturas, falha em erro de console (`CONSOLE_ERROR_PATTERN`) e resume avisos; `track-scene.cpp::makeLitInstance` vincula `albedoMap` (`texture != nullptr ? texture : resources.asphaltTexture`) em todas as instâncias da pista (restam apenas avisos dos slots de clearCoat de `gltfio` nos carros, `0` linhas de erro nas 26 capturas) |
| `D-M8` | médio | **corrigido** | `docs/game/README.md`, `base/README.md`, `ESTADO.md`, `LICOES.md`, `BLOQUEIOS.md`, `ROADMAP.md` e `CHANGELOG.md` atualizados no fechamento da J00.2 no `main` |
| `D-M9` | médio | **corrigido** | Evidência permanente em `docs/gauntlet/jogo/base/`, `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/{sentinelas-contato.jpg,compare-race-hud.log,regressao-plantada.txt}`, sem caminhos `/tmp/` e com commits exatos `3d33ad2` / `HEAD` declarados |
| `D-L1` | leve | **corrigido** | Constantes nomeadas glTF e PNG em `render-counters.cpp` (`kGltfComponentByte`..`kGltfComponentFloat`, `kGlbMagic`, `kGlbJsonChunkType`, `kGlbBinaryChunkType`, offsets e `kPngIhdrMinimumBytes`) |
| `D-L2` | leve | **corrigido** | `isVehicleContractFile` / `listVehicleContractPaths` unificados com `ends_with(".vehicle.json")` em `game/source/app/src/benchmark-assets.cpp` |
| `D-L3` | leve | **corrigido** | Fonte única em `game/source/render/include/vehiclecraft/render/feature-level.hpp` (`kMinimumFeatureLevel`, `kMaximumFeatureLevel`, `validateFeatureLevelRange`), usada por `command-line.cpp` e `render-engine.cpp` |
| `D-L4` | leve | **corrigido** | Constantes `kSkyCubemapFaceSizePixels`, `kSkyCubemapFaceCount`, `kTrackAsphaltTextureSizePixels` e `kRgbaBytesPerPixel` em `render-counters.hpp`; `CarModel::materialInstanceCount()` deduplica os `MaterialInstance*` reais via `RenderableManager` (`instancias_material` = `78` medido no `evo-sedan`: `19` pista + `59` distintos do carro) |
| `D-L5` | leve | **corrigido** | `writeBenchmarkDocument` (`benchmark-report.cpp`) valida abertura, `flush()`, `close()` e `!outputFile`, e verifica retorno negativo de `std::printf` |
| `D-L6` | leve | **corrigido** | `readIndex` / `readIndexField` / `readCountField` em `render-counters.cpp` validam tipos antes de ler, e toda `accumulateMeshStats` corre dentro de `try/catch (const std::exception&)` em `extractGlbRenderStats`; coberto em `j00-infrastructure.test.cpp` |
| `D-L7` | leve | **corrigido** | `appendGpuSample` (`benchmark-measure.cpp`) deduplica amostras com `std::optional<uint32_t> lastGpuFrameIdentifier` |
| `D-L8` | leve | **corrigido** | `import shutil` não utilizado removido de `capture-matrix.py`; adicionados `--game-binary` e `VEHICLECRAFT_GAME_BINARY` |
| `D-L9` | leve | **corrigido** | `MAX_MEAN_DIFF` reduzido para `3.0` em `capture-matrix.py`, `docs/game/README.md` e `base/README.md`; o desvio global `+4` agora reprova (`média=4.192`, saída `1`), enquanto capturas limpas passam (`26/26`, `média ≤ 1,589`) |
| `D-L10` | leve | **corrigido** | `verify.sh` exige `run-clang-tidy` (falha se ausente, verificando `warning\|error:`), e configura, compila e testa `debug` e `relwithdebinfo` além de `release`, `sanitizer` e `tsan` |
| `D-L11` | leve | **corrigido** | `AudioStateMailbox` em `sdl-audio-output.hpp/.cpp` reescrito como triple-buffer SPSC lock-free (`acquire`/`release`), eliminando rasgo lógico entre campos; testado no TSan com `20 000` publicações concorrentes e callback real do SDL (`SDL_AUDIO_DRIVER=dummy`) |
| `D-L12` | leve | **corrigido** | `check-source-policy.py` isolou `anotação órfã isolada` (sem `reinterpret_cast` junto) e verifica fragmentos exatos em todos os 8 casos do `--self-test` |
| `D-L13` | leve | **corrigido** | `game/CMakeLists.txt` extrai via `REGEX MATCHALL` a última flag `-O*` real de `CMAKE_CXX_FLAGS` + `CMAKE_CXX_FLAGS_<TIPO>` |
| `D-L14` | leve | **corrigido** | `game/scripts/cppcheck-suppressions.txt` sem supressões globais (`useStlAlgorithm`/`passedByValue`/`constParameterReference` removidas); loops convertidos para STL nos arquivos tocados, mantendo apenas `unknownMacro:source/render/src/race-hud-elements.cpp` e 2 linhas pontuais (`drive-physics.cpp:235`, `race-hud.test.cpp:80`) com justificativa |
| `D-L15` | leve | **corrigido** | Mensagens acentuadas em `game/CMakeLists.txt` (`não podem`, `está vazio`, `executável`) |
| `D-L16` | leve | **corrigido** | Seção `Arquitetura` de `docs/game/README.md` atualizada com `app → render/session/race/settings/audio/platform` e `render → world/sim/race/settings` |
| `D-L17` | leve | **corrigido** | `RenderEngine::loadCheckedMaterials` carrega `lit-textured.filamat` uma única vez e compartilha `*litMaterial_` com `buildTrackScene` |
| `D-L18` | leve | **corrigido** | `DrivingSession::cameraPose` é `const` puro; `commitCameraFrame` só grava estado de câmera após `beginFrame()` verdadeiro, e na direção `orbit` avança no passo fixo da simulação (`stepOnce`) para manter determinismo de captura apesar de quadros pulados (`3d33ad2`) |

---

## 3. Comandos executados em `3d33ad2` e saídas resumidas

1. `bash game/scripts/verify.sh` → **saída `0`**:
   - `sim` sem dependências proibidas: `sim limpo`.
   - `release`: compilado com `-Werror` (`compile_commands.json` com `682` entradas, `48/48` próprias em `-O2 -ffp-contract=off`, `0` `-ffast-math`/`-O3`/`-Ofast`); `clang-format --dry-run --Werror` OK; `clang-tidy` obrigatório limpo; `ctest --preset release` `1/1 Passed (0.87 sec)`.
   - `cppcheck (2.13.0)`: `0` achados com `cppcheck-suppressions.txt` sem supressões globais.
   - `sanitizer` (ASan+UBSan): `All tests passed (233312 assertions in 68 test cases)`.
   - `tsan` (`[audio],[j00]`): `All tests passed (220630 assertions in 21 test cases)`.
   - `debug`: compilado + `ctest` `1/1 Passed (4.77 sec)`; `relwithdebinfo`: compilado + `ctest` `1/1 Passed (1.17 sec)`.
   - `check-source-policy.py`: autoteste `8/8` (`anotação órfã isolada` isolada) + política limpa (`2` escape hatches em `.prumo/escape-hatches.json` para `render-engine.cpp` linhas `449` e `934`).
2. `cmake -S game -B <dir-temporário> -G Ninja -DCMAKE_TOOLCHAIN_FILE="$(pwd)/cpp-game-kit/toolchain/clang-libcxx.cmake" -DCMAKE_BUILD_TYPE=` → **saída `0`**, emitiu `CMake Warning at CMakeLists.txt:27 (message): CMAKE_BUILD_TYPE está vazio: configure com um preset (por exemplo --preset release) ou defina -DCMAKE_BUILD_TYPE.`.
3. `--version` e JSON puro em `stdout` no OpenGL FL1 (`3d33ad2`):
   - `./game/build-release/vehiclecraft-game --version` → `vehiclecraft-game 3d33ad23e5f2-dirty (build Release, otimização -O2)`.
   - Duas execuções seguidas de `--benchmark --benchmark-repeats 1 --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade --mute` (sem `--benchmark-out`): `stdout` JSON válido (`1853` e `1858` bytes via `json.loads`), `"commit": "3d33ad23e5f2-dirty"`, `quadros = 2948`, `renderables_visiveis = 179`, `triangulos = 112928`, `draw_calls = 356` idênticos.
   - Caminhos de erro validados anteriormente sobre a mesma base de código (`5965662`, sem mudança nesses módulos em `3d33ad2`): Debug `--benchmark --mute` → exit `1`; `--feature-level 0` (OpenGL/Vulkan) → exit `1`; `--feature-level 9` / `--camera bogus` / `--window-size 0x720` / `--capture-screen garagem` → exit `2`; `--car car.xpto` → exit `1` em português.
4. Sentinelas e provas de regressão após `3d33ad2`:
   - `python3 game/scripts/capture-matrix.py --matrix sentinelas --update-base` → saída `0`, 26 JPEGs em `docs/gauntlet/jogo/base/sentinelas/`.
   - Duas execuções consecutivas de `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare` → **saída `0`** em ambas (`26/26` aprovadas; na segunda corrida, pior média `1,589 ≤ 3,0` em `direcao_orbit_car.popular-classico_simcade` e pior `pixels>40` `0,107% ≤ 1,0%` em `direcao_hood_car.evo-sedan_simcade`; `0` erros de console, `1039` avisos de sampler não vinculado em `base_lit_opaque_nocc` de `gltfio`, `0` em `LitTextured`/`UiUnlit`).
   - `python3 game/scripts/compare-race-hud.py` sobre `hud-demo.png` → saída `0` (`APROVADO`, `13/13` caixas `±3 px`, `9/9` cores `ΔE ≤ 2,675`, registrado em [compare-race-hud.log](contato/compare-race-hud.log)).
   - Provas em [regressao-plantada.txt](contato/regressao-plantada.txt): `+4` global → saída `1` (`média=4.192 > 3.0`); faixa magenta `1280×140` → saída `1` (`média=25.120`, `pixels>40=19.445%`); cópia limpa restaurada com `--game-binary` → saída `0` (`26` aprovadas); `--base-dir docs/gauntlet/jogo/base/inexistente` → saída `1`.

---

## 4. Desempenho medido na base candidata J00.2 (`3d33ad2`)

Medianas das 5 repetições em `docs/gauntlet/jogo/base/benchmark/*.json` (`Release -O2`, RTX 3060, mitigação provisória `VisualQualityPreset::Performance` para B-03 mantendo `"preset": "padrao"`, `load_average` `0,69–2,33`, `"carga_alta": false`, `"carga_aceitavel": true`, `"volta_completa": true` e `"frames_skipped": 0` em todas as 30 repetições). Todos os números abaixo são **medido** (`"renderables_visiveis"` medido por `View::getVisibleRenderableCount()`; demais contadores com `"metodo": "derivado"` e `passes_sombra = 1`). O fator para a GPU alvo de 2014 permanece **hipótese** (ORCAMENTO da J01).

| Perfil | Preset (`--benchmark`) | Backend | Resolução | Carro × estilo | Quadros (med.) | p50 (med.) | p95 (med.) | p99 (med.) | máx pior rep. (med.) | CPU p50 sim/ses/ren/UI (ms) | GPU p50/p99 (med.) | draws | tris | text. / bufs (MB) | mat / inst | visíveis (med.) | Carreg. (ms) | Load (1 min) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `evo-sedan` × arcade | 2948 | 1,194 | 1,276 | 1,388 | 2,025 | 0,040/0,002/0,093/0,011 | 0,726 / 0,790 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 267,21 | 0,69–0,76 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `evo-sedan` × simcade | 2444 | 1,246 | 3,050 | 3,421 | 4,124 | 0,042/0,002/0,098/0,013 | 0,738 / 0,808 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 258,68 | 1,48–1,62 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `opala` × arcade | 3621 | 1,289 | 3,164 | 3,438 | 3,974 | 0,040/0,002/0,086/0,015 | 0,747 / 0,816 | 274 | 99 199 | 15,9070 / 5,8104 | 54 / 72 | 138 | 242,45 | 1,44–1,72 |
| Mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | `popular-classico` × arcade | 7213 | 1,266 | 4,448 | 5,410 | 6,456 | 0,038/0,002/0,087/0,016 | 0,746 / 0,824 | 282 | 96 174 | 15,9070 / 5,7196 | 54 / 72 | 142 | 242,03 | 1,72–2,32 |
| Alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × arcade | 2948 | 1,390 | 1,608 | 2,839 | 5,153 | 0,047/0,002/0,107/0,012 | 0,837 / 0,962 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 331,65 | 1,83–2,17 |
| Alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × simcade | 2444 | 1,381 | 2,869 | 3,970 | 18,035 | 0,045/0,002/0,107/0,014 | 0,839 / 0,960 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 308,24 | 1,92–2,33 |

---

## 5. Capturas permanentes

- Base visual candidata (26 JPEGs, Vulkan 1280×720 + `hud-demo.jpg` 2000×1125): [docs/gauntlet/jogo/base/sentinelas/](../../base/sentinelas/).
- Capturas PNG originais da última corrida `--compare` (fora do git): `captures/jogo/sentinelas/20261217-143647/` — `26` capturas + `26` `.console.log` com `0` erros de console.
- Folha de contato JPEG (`322 645` bytes ≤ `400 KB`): [sentinelas-contato.jpg](contato/sentinelas-contato.jpg).
- Relatório `compare-race-hud.py` (saída `0`, `13/13` caixas, `9/9` cores `ΔE ≤ 2,675`): [compare-race-hud.log](contato/compare-race-hud.log).
- Provas de regressão plantada e ausência de base: [regressao-plantada.txt](contato/regressao-plantada.txt).

---

## 6. Medido vs. hipótese e o que não foi verificado

- **Medido:** todos os tempos, contadores e `load_average` da §4; `233 312` asserções / `68` casos (ASan+UBSan), `220 630` asserções / `21` casos (TSan `[audio],[j00]`), `ctest` release (`0,87 s`), debug (`4,77 s`), relwithdebinfo (`1,17 s`); `26/26` sentinelas aprovadas em duas passadas seguidas após `3d33ad2` (`média ≤ 1,589`, `pixels>40 ≤ 0,107%`); `compare-race-hud.py` `13/13` caixas e `9/9` cores (`ΔE ≤ 2,675`); regressão `+4` (`4,192 > 3,0`) e faixa magenta (`25,120`, `19,445%`).
- **Hipótese:** equivalência de desempenho entre OpenGL FL1 720p na RTX 3060 e a GPU alvo de dez/2014 (B-01 / `ORCAMENTO.md` da J01: `gpu_ms` p99 ≤ `1,5 ms` na 3060 vs ≤ `14,0–16,7 ms` na placa-alvo).
- **O que não foi verificado e por quê:**
  1. Hardware real de 2014 (GPU e CPU de 4 núcleos) e sessão gráfica interativa com teclado/gamepad físicos (ambiente headless sem hardware antigo; pendência humana em B-01 / `BLOQUEIOS.md`).
  2. Quadro em branco real no warm-up OpenGL e volta > `300 s` em runtime durante a coleta (todas as 30 repetições renderizaram sem skips; os caminhos de rejeição estão cobertos em `tests/j00-benchmark-session.test.cpp`).
  3. Estúdio TS / Vite (`npm test`, `npm run build`): fora do escopo desta entrega C++; ao rodar na árvore `main`, ambos falham apenas em WIPs pré-existentes e não tocados de `src/generators/ground/car/` (`golden`/`fitment`/`physics-powertrain`) e `tests/zz-liner.test.ts`.

---

## 7. Arquivos tocados e contagem de linhas (`11bf559..3d33ad2` + docs em `HEAD`)

Resumo do diff de código/scripts/README do jogo (`11bf559..3d33ad2`, `game/`, `.prumo/` e `docs/game/`): **`42 files changed, 2006 insertions(+), 1111 deletions(-)`**. Fora das 3 exceções pré-existentes (`game-application.cpp` `2234`, `render-engine.cpp` `942`, `track-scene.cpp` `578`), o maior arquivo C++/teste alterado ou novo tem **`323` linhas** (`≤ 350`) e toda função nova/expandida tem **`≤ 38` linhas úteis** (`≤ 40`).

- **Build e C++ (`game/`):**
  - `game/CMakeLists.txt` (`247`), `game/cmake/update-git-commit.cmake` (`28`, novo)
  - `game/source/app/src/`: `benchmark.hpp` (`18`), `benchmark.cpp` (`244`), `benchmark-assets.hpp` (`16`), `benchmark-assets.cpp` (`110`), `benchmark-measure.hpp` (`69`), `benchmark-measure.cpp` (`185`), `benchmark-report.hpp` (`43`, novo), `benchmark-report.cpp` (`143`, novo), `build-info.hpp` (`63`), `command-line.cpp` (`311`), `game-application.cpp` (`2234`, `-7` líquidas)
  - `game/source/audio/`: `include/vehiclecraft/audio/sdl-audio-output.hpp` (`96`), `src/sdl-audio-output.cpp` (`118`)
  - `game/source/race/src/race-format.cpp` (`322`)
  - `game/source/render/`: `include/vehiclecraft/render/feature-level.hpp` (`20`, novo), `car-model.hpp` (`77`), `render-counters.hpp` (`78`), `render-engine.hpp` (`193`), `track-scene.hpp` (`46`), `src/car-model.cpp` (`244`), `mesh-builder.hpp` (`86`), `render-counters.cpp` (`316`), `render-engine.cpp` (`942`), `track-scene.cpp` (`578`)
  - `game/source/session/`: `include/vehiclecraft/session/driving-session.hpp` (`138`), `src/driving-session.cpp` (`278`, era `434`), `driving-session-autopilot.cpp` (`119`, novo), `driving-session-camera.cpp` (`102`, novo)
  - `game/source/settings/src/visual-settings.cpp` (`228`), `game/source/sim/src/{body-attitude.cpp (110), chase-camera.cpp (93)}`
  - `game/tests/`: `drive-audio.test.cpp` (`205`), `j00-infrastructure.test.cpp` (`323`), `j00-benchmark-session.test.cpp` (`109`, novo)
- **Scripts e política:** `.prumo/escape-hatches.json` (`21`), `game/scripts/{capture-matrix.py (257), check-source-policy.py (243), cppcheck-suppressions.txt (13), verify.sh (121)}`
- **Bases, contato e docs (`HEAD`):** `docs/game/README.md` (`234`), `docs/gauntlet/jogo/base/README.md` (`28`), `docs/gauntlet/jogo/base/benchmark/*.json` (`6`), `docs/gauntlet/jogo/base/sentinelas/*.jpg` (`26`), `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/{sentinelas-contato.jpg,compare-race-hud.log,regressao-plantada.txt}`, `docs/gauntlet/jogo/ondas/J00-infraestrutura/RELATORIO-2.md`, `docs/gauntlet/jogo/{ESTADO.md,LICOES.md,BLOQUEIOS.md}`, `ROADMAP.md`, `CHANGELOG.md`.
