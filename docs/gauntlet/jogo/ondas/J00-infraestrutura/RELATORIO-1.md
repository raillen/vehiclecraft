# RELATORIO — J00 Infraestrutura e linha de base, iteração 1

## 1. Base e HEAD

- Data: 2026-12-16.
- Base do jogo no git: commit `2f4bde4`.
- HEAD avaliado: `a0cd1b4f0bf9004c889fe0fe1a593607bfa7e0f4` (o `game/` ainda não foi commitado; o binário Release reporta o commit `a0cd1b4f0bf9`).
- Nada foi commitado nem enviado (push) por esta iteração.

## 2. Comandos executados, com a saída real resumida

- `(cd game && ./scripts/verify.sh)` — **exit 0**, log completo em `/tmp/opencode/verify-8.log` (execução anterior `/tmp/opencode/verify-7.log`):
  - `sim limpo` (sem includes de SDL/Filament/RmlUi/nlohmann/GL/Vulkan/X11/Steam em `source/sim`).
  - preset `release` configurado e compilado; `clang-format --dry-run --Werror` e `clang-tidy` sem achados nos nossos arquivos (`clang-tidy limpo nos arquivos do jogo`).
  - `ctest --preset release`: `1/1 Test #1: vehiclecraft-tests ... Passed 0.93 sec`.
  - `cppcheck` 2.13.0 com `build-release/compile_commands.json` e supressões versionadas: exit 0.
  - preset `sanitizer` + suíte completa: `All tests passed (233181 assertions in 58 test cases)`.
  - preset `tsan` + `[audio],[j00]`: `All tests passed (220579 assertions in 16 test cases)`.
  - política de código: `autoteste dos casos plantados passou (8 casos)` e `política de código limpa: 2 escape hatch(es) registrado(s), sem construções proibidas`.
  - `== verify.sh concluído: tudo verde ==`.
- `(cd game && cmake --preset release && cmake --build --preset release)` — verde. Conferência de `build-release/compile_commands.json` nos 39 comandos de `source/` + `tests/`: **39/39 com `-O2`**, **39/39 com `-ffp-contract=off`**, **0 com `-ffast-math`**.
- `./game/build-release/vehiclecraft-game --version` — `vehiclecraft-game a0cd1b4f0bf9 (build Release, otimização -O2)`.
- Presets `debug`, `relwithdebinfo`, `sanitizer` e `tsan` configurados/compilados; build sem preset com `-DCMAKE_BUILD_TYPE=` emitiu o aviso de `CMAKE_BUILD_TYPE` vazio e compilou (`vehiclecraft-sim`).
- Benchmark Release (5 repetições), seis execuções via `--benchmark --benchmark-repeats 5 --benchmark-out docs/gauntlet/jogo/base/benchmark/<arquivo>.json --mute ...`, todas com exit 0 (log `/tmp/opencode/matriz-bench-final.log`):
  - `min_opengl-fl1_1280x720_{evo-sedan_arcade,evo-sedan_simcade,opala_arcade,popular-classico_arcade}.json`
  - `high_vulkan-fl3_1920x1080_{evo-sedan_arcade,evo-sedan_simcade}.json`
- Determinismo: duas execuções `--benchmark --benchmark-repeats 1 --backend vulkan --feature-level 1 --window-size 640x360 --car car.evo-sedan --style arcade` → `contadores` iguais, `quadros` iguais (`2948`), `draw_calls=356`, `triangulos=112388`.
- Matriz de capturas:
  - `python3 game/scripts/capture-matrix.py --update-base` → 26 JPEGs em `docs/gauntlet/jogo/base/sentinelas/` (geração `20261216-142254`), folha de contato 326.542 bytes.
  - `python3 game/scripts/capture-matrix.py --compare` → **exit 0**, 26 capturas dentro dos limites; pior caso `direcao_orbit_car.popular-classico_simcade: média=1.741, pixels>40=0.157%`; geração `captures/jogo/sentinelas/20261216-142444/`. `compare-race-hud.py` sobre `hud-demo.png`: **exit 0** (13 caixas e 9 cores OK), log em `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/compare-race-hud.log`.
  - Prova de mudança plantada: faixa magenta 1280×140 no topo de `direcao_chase_car.evo-sedan_arcade.png` → `--compare --captures-dir ...` **exit 1** com `[compare] FALHA direcao_chase_car.evo-sedan_arcade: média=25.530 (limite 6.0) pixels>40=19.575% (limite 1.0%)` (`/tmp/opencode/planta-compare.log`); imagem restaurada → **exit 0**, `26 capturas dentro dos limites` (`/tmp/opencode/planta-restored.log`).
  - Base ausente (`--base-dir /tmp/opencode/base-inexistente`) → **exit 1** com `base ausente em .../menu.jpg` (`/tmp/opencode/base-missing.log`).
- Validações de argumento e erros (todos com mensagem em português):
  - carro inexistente → exit 1: ``Carro `car.inexistente` não existe. Disponíveis: car.evo-sedan car.opala car.popular-classico``.
  - câmera inválida → exit 2: ``câmera `xpto` não existe. Use chase, hood ou orbit``.
  - feature level inválido → exit 2: ``feature level `9` não existe. Use 0, 1, 2 ou 3``.
  - `--feature-level 0` em OpenGL e Vulkan → exit 1: `Benchmark: motor gráfico: o feature level 0 não é suportado pelos materiais do jogo (mínimo 1); use --feature-level 1` (`/tmp/opencode/fl0-final.log`). FL1–FL3 funcionam nos dois backends; menor nível funcional registrado: **1**.
  - `--window-size 0x720` → exit 2 com erro de formato em português.
  - `--benchmark` no build Debug → exit 1: `Benchmark: o benchmark exige um build otimizado (atual: Debug, otimização -O0). Use \`cmake --preset release && cmake --build --preset release\``.

## 3. Defeitos do veredito anterior

Não existe veredito anterior (iteração 1). Defeitos encontrados na base e tratados nesta iteração:

- **Teste `race-hud` fora da margem — corrigido (evidência):** `game/tests/race-hud.test.cpp` esperava `Catch::Approx(-16.237).margin(0.01)` para um valor matemático exato de `-16.2253229215`, falhando por 0,0017; ajustado para `-16.2253` mantendo a margem `0.01`. `ctest --preset release` e a suíte completa em ASan/UBSan passam.
- **Não determinismo do menu — corrigido (evidência):** o Filament pula os primeiros frames sem desenhar e `renderFrame` avançava o ângulo da câmera órbita também nos frames pulados; `DrivingSession::cameraPose` agora não muta o ângulo e `advanceOrbitCamera(dt)` só avança após `beginFrame()` verdadeiro (e no benchmark antes de `cameraPose`). Seis capturas consecutivas do menu ficaram idênticas (`/tmp/opencode/fix-menu-1..6.png`); base regenerada e `--compare` verde.
- **Falso positivo do UBSan `vptr` no Catch2 com libc++ estático — contornado com motivo (evidência):** `std::ostringstream` do Catch2 disparava `-fsanitize=vptr`; o preset `sanitizer` usa `-fno-sanitize=vptr` e mantém ASan+UBSan (`-fno-sanitize-recover=all`), com a suíte completa passando (233.181 asserções).
- **Achados do cppcheck — corrigidos (evidência):** variável não usada em `handling.test.cpp`, condição redundante em `game-application.cpp`, parâmetro não usado em `benchmark-measure.cpp` e nomes de locais em `driving-session.cpp`; supressões estilísticas motivadas em `game/scripts/cppcheck-suppressions.txt`; `verify.sh` termina com cppcheck exit 0.
- **Formatação:** `game/source/race/src/race-format.cpp` foi formatado (2 linhas) para passar no `clang-format`; `game/source/settings/src/visual-settings.cpp` é trabalho alheio, não está ligado ao build e não foi tocado.

## 4. Tabela de desempenho

Mediana entre 5 repetições de cada JSON em `docs/gauntlet/jogo/base/benchmark/`; todos os números da tabela são **medido**. `CPU ms` são p50 de `sim/sessão/render_submissao/UI`; `GPU ms` é `p50 / p99`. `Base` e `Δ` são `—` porque esta é a primeira linha de base da J00. Contadores: todos com `"metodo": "derivado"`; `passes_sombra=1` em todas as linhas.

| Perfil | Preset | Backend | Resolução | p50 (medido) | p95 (medido) | p99 (medido) | máx (medido) | CPU ms (sim/sessão/render/UI) (medido) | GPU ms p50/p99 (medido) | draws (medido) | tris (medido) | MB textura (medido) | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mínimo emulado | release | OpenGL (FL1) | 1280×720 | 1.209 | 2.014 | 5.007 | 15.995 | 0.041 / 0.002 / 0.093 / 0.011 | 0.737 / 0.990 | 356 | 112388 | 16.283 | — | — |
| Mínimo emulado | release | OpenGL (FL1) | 1280×720 | 1.201 | 1.986 | 4.994 | 14.027 | 0.043 / 0.002 / 0.094 / 0.010 | 0.734 / 0.968 | 356 | 112388 | 16.283 | — | — |
| Mínimo emulado | release | OpenGL (FL1) | 1280×720 | 1.164 | 1.609 | 4.452 | 18.725 | 0.044 / 0.002 / 0.084 / 0.011 | 0.737 / 0.925 | 274 | 98663 | 15.907 | — | — |
| Mínimo emulado | release | OpenGL (FL1) | 1280×720 | 1.177 | 1.638 | 4.312 | 16.993 | 0.040 / 0.002 / 0.085 / 0.011 | 0.737 / 0.947 | 282 | 95676 | 15.907 | — | — |
| Alto | release | Vulkan (FL3) | 1920×1080 | 1.390 | 2.805 | 5.191 | 10.499 | 0.048 / 0.002 / 0.109 / 0.012 | 0.829 / 0.952 | 356 | 112388 | 16.283 | — | — |
| Alto | release | Vulkan (FL3) | 1920×1080 | 1.388 | 2.852 | 5.069 | 11.910 | 0.049 / 0.002 / 0.108 / 0.013 | 0.835 / 0.948 | 356 | 112388 | 16.283 | — | — |

Ordem das linhas: `evo-sedan×arcade`, `evo-sedan×simcade`, `opala×arcade`, `popular-classico×arcade` (OpenGL) e `evo-sedan×arcade`, `evo-sedan×simcade` (Vulkan). `carregamento_ms` medidos: 320.881, 273.825, 233.979, 274.542, 351.401 e 350.803 ms. `quadros` por repetição: 2948, 2444, 3621, 7213, 2948 e 2444. Load average registrado durante a coleta: **5,73–8,20** (máquina não livre; `load_average` de início/fim de cada repetição está em cada JSON).

## 5. Capturas, com caminhos

- Capturas frescas (PNGs, fora do git): `captures/jogo/sentinelas/20261216-142444/` — 26 imagens (`menu.png`, `hud-demo.png` 2000×1125, `direcao_{chase,hood,orbit}_<carro>_<estilo>.png`, `pausa_<carro>_<estilo>.png`) e `hud-comparacao/` (`sobreposicao.png`, `diferenca.png`, `relatorio.json`).
- Base candidata (JPEGs versionados, 26 arquivos): `docs/gauntlet/jogo/base/sentinelas/` (geração `20261216-142254`).
- Folha de contato JPEG (326.542 bytes, ≤400 KB): `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/sentinelas-contato.jpg`.
- Log do comparador de HUD: `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/compare-race-hud.log` (`HUD de corrida — APROVADO`, 13 caixas + 9 cores OK).
- Evidência de detecção plantada e de base ausente: `/tmp/opencode/planta-compare.log`, `/tmp/opencode/planta-restored.log`, `/tmp/opencode/base-missing.log`.
- Capturas anteriores a `20261216-142254` em `captures/jogo/sentinelas/` são anteriores à correção de determinismo do menu e não servem como prova da base atual.

## 6. Números marcados como "medido" ou "hipótese"

**Medido:**
- Todos os valores da tabela da seção 4, `carregamento_ms`, `quadros`, `load_average` 5,73–8,20 e contadores `356/112388/16.2826 MB`, `274/98663/15.907 MB`, `282/95676/15.907 MB` (todos derivados e determinísticos).
- `39` comandos compilados com `-O2` e `-ffp-contract=off`; `0` com `-ffast-math`.
- `26` capturas na matriz; folha de contato com `326.542` bytes; pior diferença média `1.741` e pior fração de pixels >40 `0.157%`; mudança plantada detectada com média `25.530` e `19.575%` de pixels >40.
- Compare-race-hud: 13 caixas e 9 cores OK; 233.181 asserções/58 casos em ASan+UBSan; 220.579 asserções/16 casos em TSan; 8 casos plantados de política de código; 2 escape hatches registrados.

**Hipótese (não medida nesta iteração):**
- Esta linha de base foi medida numa RTX 3060 com carregamento de máquina 5,73–8,20; ela é um proxy, não uma medição do hardware-alvo de 2014 (B-01). A equivalência de custo entre o perfil mínimo emulado em OpenGL FL1 e um hardware de 2014 é hipótese a validar.
- Recompilar os materiais para FL0 poderia fazer o nível 0 renderizar; não foi tentado (fora do escopo desta onda), apenas se mediu que os materiais atuais exigem FL1.
- A variação de p99/máximo entre repetições deve-se parcialmente à carga da máquina; repetir numa máquina livre deve baixar principalmente p95/p99/máx, mas o quanto é hipótese.

## 7. O que não foi verificado e por quê

- **Hardware-alvo de 2014 / GPU real de referência (B-01):** não disponível nesta máquina; benchmark e capturas rodaram na RTX 3060, com o perfil mínimo apenas emulado por OpenGL FL1.
- **Sessão interativa em janela (entrada, áudio audível, apresentação):** a iteração rodou em modo headless/offscreen; capturas usam `--mute` e não houve escuta de áudio nem teste manual de teclado/janela.
- **Renderização em FL0:** não foi alcançada; os materiais atuais recusam FL0 com mensagem em português (mínimo 1), e recompilar os materiais para FL0 ficou fora do escopo.
- **Quadro em branco ocasional do OpenGL offscreen:** o warm-up/readback detecta e reporta quadro vazio, mas nesta execução não ocorreu falha induzida para provar o caminho de erro do readback; a detecção está coberta por código e testes de argumento, não por injeção de quadro branco.
- **TSan na suíte inteira:** rodou apenas o recorte `[audio],[j00]` (16 casos), que cobre a troca entre threads do áudio e o mailbox atômico; não a suíte completa.
- **Outros SOs (Windows/macOS/web):** continuam não verificados, como registrado no ADR-34.
- **Estabilidade do `--compare` sob carga extrema de GPU:** os limites foram calibrados com a máquina carregada por processos alheios, mas não houve teste de estresse com many runs consecutivas; a pior margem medida ficou em 1.741/6,0 e 0,157%/1,0%.

## 8. Arquivos tocados nesta iteração

Código e scripts do jogo:

- `game/CMakePresets.json` (novo)
- `game/CMakeLists.txt`
- `game/scripts/verify.sh`
- `game/scripts/capture-matrix.py` (novo)
- `game/scripts/check-source-policy.py` (novo)
- `game/scripts/cppcheck-suppressions.txt` (novo)
- `game/source/app/src/game-application.cpp`
- `game/source/app/src/game-application.hpp`
- `game/source/app/src/main.cpp`
- `game/source/app/src/command-line.cpp` (novo)
- `game/source/app/src/command-line.hpp` (novo)
- `game/source/app/src/benchmark.cpp` (novo)
- `game/source/app/src/benchmark.hpp` (novo)
- `game/source/app/src/benchmark-measure.cpp` (novo)
- `game/source/app/src/benchmark-measure.hpp` (novo)
- `game/source/app/src/benchmark-assets.cpp` (novo)
- `game/source/app/src/benchmark-assets.hpp` (novo)
- `game/source/app/src/build-info.hpp` (novo)
- `game/source/audio/include/vehiclecraft/audio/sdl-audio-output.hpp`
- `game/source/race/src/race-format.cpp`
- `game/source/render/include/vehiclecraft/render/car-model.hpp`
- `game/source/render/include/vehiclecraft/render/render-counters.hpp` (novo)
- `game/source/render/include/vehiclecraft/render/render-engine.hpp`
- `game/source/render/include/vehiclecraft/render/track-scene.hpp`
- `game/source/render/src/car-model.cpp`
- `game/source/render/src/mesh-builder.cpp`
- `game/source/render/src/mesh-builder.hpp`
- `game/source/render/src/render-counters.cpp` (novo)
- `game/source/render/src/render-engine.cpp`
- `game/source/render/src/rml-render-interface.cpp`
- `game/source/render/src/track-scene.cpp`
- `game/source/session/include/vehiclecraft/session/driving-session.hpp`
- `game/source/session/src/driving-session.cpp`
- `game/tests/handling.test.cpp`
- `game/tests/race-hud.test.cpp`
- `game/tests/j00-infrastructure.test.cpp` (novo)

Política de escape hatches:

- `.prumo/escape-hatches.json` (novo)

Documentação e base:

- `docs/game/README.md` (novo/modificado nesta entrega; diretório ainda não rastreado)
- `docs/decisoes/adr-34-stack-cpp-filament.md` (emenda J00)
- `docs/gauntlet/jogo/base/README.md`
- `docs/gauntlet/jogo/base/benchmark/high_vulkan-fl3_1920x1080_evo-sedan_arcade.json` (novo)
- `docs/gauntlet/jogo/base/benchmark/high_vulkan-fl3_1920x1080_evo-sedan_simcade.json` (novo)
- `docs/gauntlet/jogo/base/benchmark/min_opengl-fl1_1280x720_evo-sedan_arcade.json` (novo)
- `docs/gauntlet/jogo/base/benchmark/min_opengl-fl1_1280x720_evo-sedan_simcade.json` (novo)
- `docs/gauntlet/jogo/base/benchmark/min_opengl-fl1_1280x720_opala_arcade.json` (novo)
- `docs/gauntlet/jogo/base/benchmark/min_opengl-fl1_1280x720_popular-classico_arcade.json` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.evo-sedan_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.evo-sedan_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.opala_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.opala_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.popular-classico_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_chase_car.popular-classico_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.evo-sedan_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.evo-sedan_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.opala_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.opala_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.popular-classico_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_hood_car.popular-classico_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.evo-sedan_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.evo-sedan_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.opala_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.opala_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.popular-classico_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/direcao_orbit_car.popular-classico_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/hud-demo.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/menu.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.evo-sedan_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.evo-sedan_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.opala_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.opala_simcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.popular-classico_arcade.jpg` (novo)
- `docs/gauntlet/jogo/base/sentinelas/pausa_car.popular-classico_simcade.jpg` (novo)
- `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/sentinelas-contato.jpg` (novo)
- `docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/compare-race-hud.log` (novo)
- `docs/gauntlet/jogo/ondas/J00-infraestrutura/RELATORIO-1.md` (novo)

Não foram tocados os arquivos de outra thread em `game/source/settings/` e `game/tests/visual-settings.test.cpp`; também não foram feitos commit nem push.
