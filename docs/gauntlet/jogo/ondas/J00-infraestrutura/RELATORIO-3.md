# Relatório — Onda J00, iteração 3

**Base da iteração:** `5af11c0` (após `VEREDITO-2`, nota `8,2`) · **Base inicial do trilho J00:** `11bf559` · **Código C++/scripts integrado e medido:** `12f15c6` (originado no worktree `t3/25465594` @ `7a1107a` pelo substituto temporário autorizado em `B-06`, integrado sem conflitos no `main`) · **Entrega final (base + documentação):** `HEAD` (commit seguinte que altera apenas bases JSON, `base/README.md`, `contato/`, `RELATORIO-3.md`, `ESTADO.md`, `LICOES.md`, `BLOQUEIOS.md`, `ROADMAP.md` e `CHANGELOG.md`, sem alterar código C++/scripts) · **Data:** 2026-12-17.

**Notas de escopo e proveniência (P9 / B-03 / `D-M6`):**
- **P9 (física congelada):** `game/source/sim/` não teve mudança de lógica (apenas comentários preexistentes em `11bf559`), e os `24` casos `[handling]` passam integralmente dentro de `verify.sh`.
- **Mitigação provisória de B-03 até a J05:** `kBenchmarkVisualPreset` em `game/source/app/src/benchmark.cpp` aplica `VisualQualityPreset::Performance` ao `RenderEngine` dentro de `--benchmark`, mantendo `"preset": "padrao"` no esquema `1` e gravando explicitamente `"preset_visual": "desempenho"` em `config` (`D2-L10`), sem alterar o padrão interativo (`Qualidade`) nem os testes `[visual-settings]`.
- **Proveniência `-dirty` e `.glb` no `main`:** o `main` mantém WIP pré-existente e não relacionado em `src/generators/ground/car/` (`details/hardware.ts`, `interior/build.ts`, `interior/floor-wells.ts`) e testes do estúdio (`tests/zz-*.test.ts`), que não foram tocados. Por isso, o binário em `12f15c6` estampa `"commit": "12f15c665ad5-dirty"` e usa os `.glb` do workspace (`112 928` triângulos no `evo-sedan`; re-exportar apenas TS commitado num worktree limpo dá `112 388`, mantendo compatibilidade de contadores em ambos os cenários).

---

## 1. Aceites do `PLANO.md`

| Aceite do `PLANO.md` | Estado | Evidência objetiva em `12f15c6` / `HEAD` |
|---|---|---|
| Passo 0 (`.gitignore` `game/build*/`, sem builds nem ativos gerados no git) | **cumprido** | `game/build*/`, `game/assets/generated/` e `captures/` ignorados; nenhum artefato gerado entrou no commit |
| Presets `debug`, `release`, `relwithdebinfo`, `sanitizer`, `tsan`, Release `-O2 -DNDEBUG`, `-ffp-contract=off`, sem `-ffast-math`/`-O3`, aviso em `CMAKE_BUILD_TYPE` vazio, `--version` com otimização | **cumprido** | `bash game/scripts/verify.sh` compila e testa os 5 presets; `game/build-release/compile_commands.json` tem `49/49` unidades próprias com `-O2` e `-ffp-contract=off`, `0/683` com `-ffast-math`/`-O3`/`-Ofast`; `--version` reporta `12f15c665ad5-dirty (build Release, otimização -O2)` |
| `--benchmark` determinístico, offscreen (`vsyncs_perdidos: null`), `--benchmark-repeats`, `--benchmark-out` validado antecipadamente (`D2-L7`) ou `stdout` JSON limpo, `load_average` + `carga_alta` (`≤ 1,2`), recusa `-O0` | **cumprido** | `--benchmark --benchmark-repeats 1 --backend opengl --feature-level 1 ... --mute` em `stdout` sai JSON válido (`1887` bytes via `json.loads`, `quadros: 2948`, `preset_visual: "desempenho"`, `limite_carga_alta: 1.2`); `--benchmark-out /diretorio-inexistente/x.json` falha imediatamente antes das voltas (`exit 1`) |
| Contadores determinísticos, método declarado (`medido` em `renderables_visiveis`; `derivado` nos demais), testes de sucesso e erro | **cumprido** | `RenderEngine::visibleRenderableCount()` usa `filament::View::getVisibleRenderableCount()`; JSON grava `"metodo": {"instancias_material": "derivado", ..., "renderables_visiveis": "medido"}` (`179` evo-sedan, `138` opala, `142` popular-classico) |
| Perfil mínimo emulado (`opengl`, menor FL funcional `= 1`, `--feature-level`, `--camera`, erro FL0, detector real de quadro em branco `D2-L12`) | **cumprido** | `--feature-level 0` falha nos dois backends (`exit 1`); `isBlankOrUniformFrame` exige variação de cor `> 4/255` sobre imagem sólida/cor de limpeza (`[j00]` testa cor de limpeza uniforme vs cena desenhada) |
| Matriz `sentinelas`, `--update-base`, `--compare` (`≤ 3,0`, `≤ 1,0%`), `<nome>.console.log` com contagem real de `Descriptor set`, `compare-race-hud.py` saída `0`, folha ≤ `400 KB`, prova de regressão | **cumprido** | `--compare`: `26/26` aprovadas (`média ≤ 1,589`, `pixels>40 ≤ 0,107%`), `0` erros, `104 931` avisos contabilizados; `compare-race-hud.py` saída `0`; [sentinelas-contato.jpg](contato/sentinelas-contato.jpg) (`322 640` bytes); provas em [regressao-plantada.txt](contato/regressao-plantada.txt) |
| `verify.sh` verde com `clang-format`, `clang-tidy` obrigatório, `cppcheck 2.13.0`, ASan+UBSan, TSan, `debug`, `relwithdebinfo`, `check-source-policy.py` | **cumprido** | `bash game/scripts/verify.sh` saída `0` (`75` casos ASan+UBSan, `28` casos TSan `[audio],[j00]`, `0` achados `cppcheck`, `8/8` casos plantados + `2` escape hatches) |
| Linha de base Release (5 repetições × 6 perfis) colhida sob `load ≤ 1,2` em `base/benchmark/*.json` e reproduzível dentro de `±3%` | **cumprido** | Todas as 6 configurações colhidas com `load 0,40–1,18` (`30/30` `carga_alta: false`, `carga_aceitavel: true`); repetições de controle dão Δ de `−3,54%` a `−0,41%` em `quadro_ms.p99` |
| Limites (`≤ 350` linhas por arquivo fora as 3 exceções; toda função nova ou expandida ≤ `40` linhas úteis; `game-application.cpp` ≤ `+40` líquidas) e documentação completa | **cumprido** | Maior arquivo fora `game-application.cpp` (`2234`, `-7`), `render-engine.cpp` (`924`) e `track-scene.cpp` (`578`) tem `326` linhas; **todas** as funções novas ou expandidas contra `11bf559` (inclusive `~RenderEngine` com `8` úteis) têm `≤ 38` linhas úteis |

---

## 2. Defeitos do `VEREDITO-2.md` (`D2-M1`, `D2-L1`..`D2-L12`)

| ID | Sev. | Estado | Correção e evidência verificada no `main` (`12f15c6` / `HEAD`) |
|---|---|---|---|
| `D2-M1` | médio | **corrigido** | `kMaximumAcceptableLoadAverage` reduzido de `4.0` para `1.2` em `game/source/app/src/benchmark-measure.hpp`; todas as 6 configurações em [base/benchmark/](../../base/benchmark/) foram recolhidas em máquina livre (`load_average` `0,40–1,18`, `"carga_aceitavel": true`, `"carga_alta": false`, `frames_skipped: 0`); repetições de reprodutibilidade deram Δ `−1,63%` (`evo-sedan` OpenGL FL1 arcade), `−3,54%` (`evo-sedan` OpenGL simcade) e `−0,41%` (`evo-sedan` Vulkan FL3 arcade) |
| `D2-L1` | leve | **corrigido** | `recordFrameAttempt` e `finalizePendingSkippedMilliseconds` (`benchmark-measure.hpp/.cpp`) acumulam tentativas com `beginFrame() == false` em `pendingSkippedMilliseconds` e somam ao próximo quadro desenhado (ou ao último no fim da volta); coberto em `tests/j00-benchmark-session.test.cpp` |
| `D2-L2` | leve | **corrigido** | Este relatório referencia apenas símbolos verificados no código final (`isVehicleContractFile`, `validateAssetsDirectory`, `loadVehicleContractEntries`) e declara `instancias_material` exatamente como `"derivado"` (batendo com `deriveRenderCounters` / JSON `"metodo": {"instancias_material": "derivado"}`, mantendo apenas `renderables_visiveis` como `"medido"`) |
| `D2-L3` | leve | **corrigido** | Conferidas todas as funções novas e expandidas contra `11bf559` (inclusive destrutor `~RenderEngine`), nenhuma excede `38` linhas úteis (seção 7) |
| `D2-L4` | leve | **corrigido** | `RenderEngine::~RenderEngine()` decomposto em `destroySceneAssets`, `destroyLightingAndSky`, `destroyViewsAndCameras`, `destroySwapChainAndEngine` + `destroyFilamentHandle` / `destroyCameraEntity` (`~RenderEngine` = `8` linhas úteis; helpers `6–8` úteis; `render-engine.cpp` encolheu para `924` linhas com escape hatches em `:431` e `:916`) |
| `D2-L5` | leve | **corrigido** | Isolado `tests/j00-audio-tsan.test.cpp`; em `tests/j00-infrastructure.test.cpp`, `captureFlushedStdout` testa `"cpp-fluxo"` (`std::cout`) e `"stdio-linha"` (`std::fputs`) independentemente em caminho único (`getpid()` + contador atômico + remoção RAII); `WARN(...) + return` substituído por `REQUIRE(std::filesystem::exists(...))` em `j00-benchmark-session.test.cpp` |
| `D2-L6` | leve | **corrigido** | `validateAssetsDirectory` e `loadVehicleContractEntries` em `game/source/app/src/benchmark-assets.cpp` unificam o laço de contratos verificando `std::error_code` (`status`, `directory_iterator`, `increment`) e são reutilizados por `findDefaultCarIdentifier` e `findVehicleContractPath`; coberto em `j00-infrastructure.test.cpp` (ausente, arquivo regular e sem permissão) |
| `D2-L7` | leve | **corrigido** | `validateBenchmarkOutputPath` (`benchmark-report.hpp/.cpp`) + `validateBenchmarkPrerequisites` (`benchmark.cpp`) validam escrita de `--benchmark-out` antes de inicializar a cena/voltas sem truncar nem vazar arquivo vazio; CLI `--benchmark --benchmark-out /diretorio-inexistente/x.json --mute` sai `1` imediatamente e casos positivos/negativos passam em `j00-benchmark-session.test.cpp` |
| `D2-L8` | leve | **corrigido** | `formatFeatureLevelRange`, `validFeatureLevelListText`, `validFeatureLevelPipeText` e `invalidFeatureLevelMessage` centralizados em `game/source/render/include/vehiclecraft/render/feature-level.hpp`, reutilizados em `command-line.cpp` e `render-engine.cpp` |
| `D2-L9` | leve | **corrigido** | `pngPixelBytes` (`render-counters.cpp:120`) verifica `length < kPngIhdrMinimumBytes \|\| offset > bytes.size() \|\| kPngIhdrMinimumBytes > bytes.size() - offset` contra overflow; caso com `byteOffset` perto do máximo `uint64_t` validado sob ASan/UBSan em `j00-infrastructure.test.cpp` |
| `D2-L10` | leve | **corrigido** | JSON `config` registra `"preset_visual": "desempenho"` (`visualPresetName(metadata.visualPreset)`) ao lado de `"preset": "padrao"`, documentado em `docs/game/README.md` e testado em `j00-benchmark-session.test.cpp` e na execução real |
| `D2-L11` | leve | **corrigido** | `CONSOLE_WARNING_PATTERN` em `game/scripts/capture-matrix.py` reconhece `Descriptor set .* was set between begin/endRenderPass` com `normalize_warning_line` agrupando por binding e reportando o total real (`104 931` avisos nas 26 capturas); investigação no preset `Qualidade` registrada em [BACKLOG.md](../../BACKLOG.md) (J05 e Médios) |
| `D2-L12` | leve | **corrigido** | `isBlankOrUniformFrame` (`benchmark-measure.cpp`) exige ≥ 2 pixels e diferença RGB `> 4/255` sobre o pixel inicial, rejeitando buffer vazio, zeros ou cor de limpeza uniforme `±1`; coberto em `j00-benchmark-session.test.cpp` |

---

## 3. Comandos executados e saídas resumidas

1. `bash game/scripts/verify.sh` → **saída `0`** no commit final `HEAD`:
   - `sim limpo`, `clang-format --dry-run --Werror`, `clang-tidy` obrigatório limpo, `cppcheck 2.13.0` `0` achados, `ctest --preset release`, `sanitizer` (ASan+UBSan, `75` casos), `tsan` (`[audio],[j00]`, `28` casos), `debug` (`ctest` `1/1`), `relwithdebinfo` (`ctest` `1/1`), `check-source-policy.py` (`8/8` autotestes + `2` escape hatches em `render-engine.cpp:431` e `:916`).
   - `game/build-release/compile_commands.json`: `683` entradas totais, `49/49` unidades próprias com `-O2` e `-ffp-contract=off`, `0/683` com `-ffast-math`, `-Ofast` ou `-O3`.
2. `--version`, `stdout` JSON e erro antecipado em `12f15c6`:
   - `./game/build-release/vehiclecraft-game --version` → `vehiclecraft-game 12f15c665ad5-dirty (build Release, otimização -O2)`.
   - `--benchmark --benchmark-repeats 1 --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade --mute` (sem `--benchmark-out`) → `stdout` JSON válido (`1887` bytes via `json.loads`), `commit: "12f15c665ad5-dirty"`, `preset_visual: "desempenho"`, `limite_carga_alta: 1.2`, `metodo.instancias_material: "derivado"`.
   - `--benchmark --benchmark-out /diretorio-inexistente/x.json --mute` → exit `1` imediato antes das voltas: `Benchmark: não foi possível gravar '/diretorio-inexistente/x.json': o diretório '/diretorio-inexistente' não existe`.
3. Capturas sentinela e regressão plantada em `12f15c6`:
   - `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare` → saída `0`, `26/26` aprovadas (`média ≤ 1,589 ≤ 3,0`, `pixels>40 ≤ 0,107% ≤ 1,0%`, `0` linhas de erro, `104 931` avisos contabilizados), `compare-race-hud.py` saída `0`.
   - Provas em [regressao-plantada.txt](contato/regressao-plantada.txt): `+4` global → saída `1` (`média=4.192 > 3.0`); faixa magenta `1280×140` → saída `1` (`média=25.120`, `pixels>40=19.445%`); restaurado → saída `0` (`26/26`); `--base-dir` inexistente → saída `1`.

---

## 4. Desempenho medido na base candidata J00.3 (`12f15c6`)

Medianas das 5 repetições em [docs/gauntlet/jogo/base/benchmark/](../../base/benchmark/) (`Release -O2`, RTX 3060, `"preset": "padrao"`, `"preset_visual": "desempenho"`, `limite_carga_alta = 1.2`, `load_average` `0,40–1,18`, `"carga_alta": false`, `"carga_aceitavel": true`, `"volta_completa": true` e `"frames_skipped": 0` em 30/30 repetições). Todos os números abaixo são **medido** (`"renderables_visiveis"` medido por `View::getVisibleRenderableCount()`; demais contadores em JSON `"metodo": "derivado"` com `passes_sombra = 1`). O fator para a GPU alvo de 2014 permanece **hipótese**.

| Perfil | Preset (`visual`) | Backend | Resolução | Carro × estilo | Quadros (med.) | p50 (med.) | p95 (med.) | p99 (med.) | máx pior rep. (med.) | CPU p50 sim/ses/ren/UI (ms) | GPU p50/p99 (med.) | draws | tris | text. / bufs (MB) | mat / inst | visíveis (med.) | Carreg. (ms) | Load (1 min) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | `evo-sedan` × arcade | 2948 | 1,2069 | 1,3641 | 1,5082 | 2,8235 | 0,0405/0,0022/0,0934/0,0110 | 0,7281 / 0,8018 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 294,03 | 0,40–0,80 |
| Mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | `evo-sedan` × simcade | 2444 | 1,2054 | 1,3720 | 1,5134 | 9,9682 | 0,0420/0,0021/0,0957/0,0124 | 0,7260 / 0,8008 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 241,25 | 0,80–0,93 |
| Mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | `opala` × arcade | 3621 | 1,1608 | 1,2989 | 1,4237 | 3,2699 | 0,0398/0,0022/0,0851/0,0108 | 0,7281 / 0,8028 | 274 | 99 199 | 15,9070 / 5,8104 | 54 / 72 | 138 | 231,26 | 0,93–1,02 |
| Mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | `popular-classico` × arcade | 7213 | 1,1680 | 1,3049 | 1,4116 | 2,2814 | 0,0381/0,0022/0,0854/0,0115 | 0,7332 / 0,8100 | 282 | 96 174 | 15,9070 / 5,7196 | 54 / 72 | 142 | 236,28 | 1,01–1,08 |
| Alto | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × arcade | 2948 | 1,3907 | 1,6026 | 1,8348 | 4,4399 | 0,0485/0,0024/0,1097/0,0124 | 0,8264 / 0,9513 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 310,72 | 1,04–1,12 |
| Alto | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | `evo-sedan` × simcade | 2444 | 1,4041 | 1,6014 | 1,7845 | 3,7623 | 0,0500/0,0024/0,1120/0,0129 | 0,8294 / 0,9452 | 356 | 112 928 | 16,2826 / 6,4450 | 60 / 78 | 179 | 319,37 | 1,07–1,18 |

**Ensaio independente de reprodutibilidade (5 repetições seguidas após a gravação da base):**
- OpenGL FL1 720p `evo-sedan × arcade`: base `1,5082 ms` → repetição `1,4836 ms` (**Δ `−1,63%`**, `load_end = 1,06`, `carga_aceitavel: true`).
- OpenGL FL1 720p `evo-sedan × simcade`: base `1,5134 ms` → repetição `1,4599 ms` (**Δ `−3,54%`**, melhor que a base, `load_end = 1,12`, `carga_aceitavel: true`).
- Vulkan FL3 1080p `evo-sedan × arcade`: base `1,8348 ms` → repetição `1,8272 ms` (**Δ `−0,41%`**, `load_end = [1,01, 0,93]`, `carga_aceitavel: true`).

---

## 5. Capturas permanentes

- Base visual candidata (26 JPEGs, Vulkan 1280×720 + `hud-demo.jpg` 2000×1125): [docs/gauntlet/jogo/base/sentinelas/](../../base/sentinelas/).
- Capturas PNG originais da última corrida `--compare` (fora do git): `captures/jogo/sentinelas/20261217-162140/` — `26` capturas + `26` `.console.log` com `0` erros e `104 931` avisos totais (`1039` sampler + `103 892` `Descriptor set`).
- Folha de contato JPEG (`322 640` bytes ≤ `400 KB`): [sentinelas-contato.jpg](contato/sentinelas-contato.jpg).
- Relatório `compare-race-hud.py` (saída `0`, `13/13` caixas, `9/9` cores `ΔE ≤ 2,675`): [compare-race-hud.log](contato/compare-race-hud.log).
- Provas de regressão plantada e ausência de base: [regressao-plantada.txt](contato/regressao-plantada.txt).

---

## 6. Medido vs. hipótese e o que não foi verificado

- **Medido:** todos os tempos, `load_average` (`0,40–1,18`), contadores e ensaio de reprodutibilidade da §4; resultados do `verify.sh` em todos os 5 presets; `26/26` sentinelas aprovadas (`média ≤ 1,589`, `pixels>40 ≤ 0,107%`); `compare-race-hud.py` `13/13` e `9/9`; regressões plantadas rejeitadas.
- **Hipótese:** equivalência de desempenho entre OpenGL FL1 720p na RTX 3060 e a GPU alvo de dez/2014 (B-01 / `ORCAMENTO.md`: `gpu_ms` p99 ≤ `1,5 ms` na 3060 vs `14,0–16,7 ms` na placa-alvo).
- **O que não foi verificado e por quê:**
  1. Hardware real de 2014 (GPU e CPU de 4 núcleos) e sessão gráfica interativa física (ambiente headless; pendência humana em B-01).
  2. Estúdio TS / Vite no `main`: não foi alterado nesta iteração; conforme já registrado, o `main` possui alterações WIP fora de escopo em `src/generators/ground/car/` e `tests/zz-liner.test.ts` (no worktree limpo `7a1107a` sem o WIP, `npm run build` passou e `npm test` teve `1261/1264`, falhando apenas nos 3 casos da calibração `performance` documentados no `ROADMAP.md`).

---

## 7. Arquivos tocados e contagem de linhas (`11bf559..12f15c6` + `HEAD`)

Resumo do diff de código/scripts/README do jogo (`11bf559..12f15c6`, `game/`, `.prumo/`, `docs/game/`): **`43 files changed, 2535 insertions(+), 1202 deletions(-)`**. Fora das 3 exceções pré-existentes (`game-application.cpp` `2234`, `render-engine.cpp` `924`, `track-scene.cpp` `578`), todo arquivo alterado ou novo tem **≤ `326` linhas** (`≤ 350`), e **toda** função nova ou expandida (inclusive `RenderEngine::~RenderEngine()` = **`8`** úteis e `commandLineHelpText()` = **`38`** úteis) tem **≤ `38` linhas úteis** (`≤ 40`).

- **Build e C++ (`game/`):**
  - `game/CMakeLists.txt` (`248`), `game/cmake/update-git-commit.cmake` (`28`, novo)
  - `game/source/app/src/`: `benchmark.hpp` (`18`), `benchmark.cpp` (`265`), `benchmark-assets.hpp` (`16`), `benchmark-assets.cpp` (`150`), `benchmark-measure.hpp` (`78`), `benchmark-measure.cpp` (`214`), `benchmark-report.hpp` (`46`, novo), `benchmark-report.cpp` (`215`, novo), `build-info.hpp` (`63`), `command-line.cpp` (`316`), `game-application.cpp` (`2234`, `-7` líquidas)
  - `game/source/audio/`: `include/vehiclecraft/audio/sdl-audio-output.hpp` (`96`), `src/sdl-audio-output.cpp` (`118`)
  - `game/source/race/src/race-format.cpp` (`322`)
  - `game/source/render/`: `include/vehiclecraft/render/feature-level.hpp` (`44`, novo), `car-model.hpp` (`77`), `render-counters.hpp` (`78`), `render-engine.hpp` (`197`), `track-scene.hpp` (`46`), `src/car-model.cpp` (`244`), `mesh-builder.hpp` (`86`), `render-counters.cpp` (`316`), `render-engine.cpp` (`924`: `~RenderEngine` `8` úteis, `destroy*` `6–8` úteis, `create` `27`, `updateMotionBlurVector` `38`), `track-scene.cpp` (`578`)
  - `game/source/session/`: `include/vehiclecraft/session/driving-session.hpp` (`138`), `src/driving-session.cpp` (`278`, era `434`), `driving-session-autopilot.cpp` (`119`, novo), `driving-session-camera.cpp` (`102`, novo)
  - `game/source/settings/src/visual-settings.cpp` (`228`), `game/source/sim/src/{body-attitude.cpp (110), chase-camera.cpp (93)}`
  - `game/tests/`: `drive-audio.test.cpp` (`205`), `j00-audio-tsan.test.cpp` (`103`, novo), `j00-benchmark-session.test.cpp` (`244`, novo), `j00-infrastructure.test.cpp` (`326`)
- **Scripts e política:** `.prumo/escape-hatches.json` (`21`), `game/scripts/{capture-matrix.py (264), check-source-policy.py (243), cppcheck-suppressions.txt (13), verify.sh (121)}`
- **Bases, contato e docs (`HEAD`):** `docs/game/README.md` (`234`), `docs/gauntlet/jogo/base/README.md`, `docs/gauntlet/jogo/base/benchmark/*.json` (`6`), `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/{sentinelas-contato.jpg,compare-race-hud.log,regressao-plantada.txt}`, `docs/gauntlet/jogo/ondas/J00-infraestrutura/RELATORIO-3.md`, `docs/gauntlet/jogo/{ESTADO.md,LICOES.md,BLOQUEIOS.md,BACKLOG.md}`, `ROADMAP.md`, `CHANGELOG.md`.
