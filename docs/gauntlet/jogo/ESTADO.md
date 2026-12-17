# Estado do gauntlet do jogo
Atualizado: 17/12/2026 · Modelo: Gemini 4 Hydrogen (`antigravity_wasd`, orquestrador) · Commit: J00.3 integrada e medida no `main` (`12f15c6` + bases/relatório) e J01 estacionada em 9,3

- **Onda atual:** J00 — infraestrutura · Iteração: 3 · Estado: **entregue, integrada e verificada no `main`** (aguardando veredito do **Juiz J00.3**, `Opus 5.5 high`). A **J01 (pesquisa)** alcançou **9,3** na iteração 9 (critério 2 = **9**, critério 12 = **10**, **0 defeitos**) e está **estacionada** até a J00 medir a cena completa.
- **Últimas notas:** **J00.2 = 8,2** (critérios 10: 8; 11: 9; 12: 8; `0` bloqueantes, `0` graves, `1` médio `D2-M1`, `12` leves `D2-L1..L12`) — antes J00.1 = `6,6` e auditoria de linha de base = `3,0`. **J01.9 = 9,3** (critérios 2: 9; 12: 10; `0` defeitos). Ver [VEREDITO-2 da J00](ondas/J00-infraestrutura/VEREDITO-2.md) e [VEREDITO-9 da J01](ondas/J01-pesquisa/VEREDITO-9.md).
- **Próxima ação concreta:**
  1. **J00.3 (em julgamento):** despachar e aguardar **Juiz J00.3 (Opus 5.5 high, instância nova em `claudeAgent_wasdst`)** sobre [RELATORIO-3](ondas/J00-infraestrutura/RELATORIO-3.md), código integrado (`5af11c0`..`HEAD`), base recolhida com `load 0,40–1,18` (`≤ 1,2`) e verificação de reprodutibilidade.
  2. **J01 (ESTACIONADA em 9,3):** sem defeitos próprios (`critério 12 = 10`). Retoma após a J00 fechar e medir a cena completa.
  3. Os graves da auditoria (A-G1 a A-G5) estão no [BACKLOG](BACKLOG.md#defeitos-de-linha-de-base-auditoria-j001-16122026) com a onda de destino.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** **J01** (pesquisa, **9,3**, zero defeitos próprios — aguarda J00 medir cena completa, carga/descartes, B-03/H4 e hardware real de 2014) e **J11** (arcade, P9 — aguarda J00–J10).
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (mitigado provisoriamente no `--benchmark` com `Performance`; aguarda confirmação sobre `CAR PHYSICS` e startup), B-05 (conta Claude `claudeAgent_wasdst`), B-06 (rotas do DeepSeek V4.1 Flash 1214 seguem esgotadas; substituto temporário `gemini-4-hydrogen` retomou após reset em `antigravity_ORI` e `antigravity` e entregou J00.2 e J00.3). Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** substituto temporário `gemini-4-hydrogen` (`antigravity_ORI`, worktree `t3/25465594` @ `7a1107a` integrado ao `main` em `12f15c6`, completado pela coleta em máquina livre no `main`; DeepSeek V4.1 Flash 1214 segue esgotado em B-06).
- **Em execução:** Juiz J00.3 (`claudeAgent_wasdst`, `claude-opus-5-5` high, 1 de 2 vagas).
- **Orçamento proposto (J01.9, nota 9,3 — critério 12 = 10):** regra da §3.0 — todo limite de tempo é p99, por repetição e por cena, passa só com 5 de 5; exceção da §3.1 (`quadro_ms` p99 ≤ 16,7, p95 ≤ 16,0 e p50 ≤ 14,0 ms). Preset baixo com GPU ≤ 14,0 ms na placa-alvo, **`gpu_ms` p99 ≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2 = 1,5217 arredondado para baixo; 1,5–1,52 estoura a regra mas cabe no FP32; 1,52–1,9 só no Time Spy; acima de 2,12 reprova em todo cenário Time Spy e FP32), CPU ≤ 8,5 ms (H2 com fonte secundária PassMark 1,55×–2,15×; adotado 2× → ≤ 4,25 ms no dev), ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

## Estado integrado do `main` pós-J00.3 (`12f15c6`)

- `bash game/scripts/verify.sh` verde nos 5 presets (ASan+UBSan `75` casos / `233 370` asserções; TSan `[audio],[j00]` `28` casos / `220 688` asserções; `cppcheck 2.13.0` sem supressões globais; `clang-tidy` obrigatório; `check-source-policy.py` 8/8 + 2 escape hatches em `render-engine.cpp:431` e `:916`).
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare`: **26/26** dentro dos limites (`média ≤ 1,589 ≤ 3,0`, `pixels>40 ≤ 0,107% ≤ 1,0%`, `0` erros, `104 931` avisos totais contabilizados com `Descriptor set`) e `compare-race-hud.py` saída `0`.
- Mitigação provisória de B-03 ativa no `--benchmark` (`VisualQualityPreset::Performance`, gravado em `"preset_visual": "desempenho"` no JSON `config`; padrão interativo segue `Qualidade`).
- Tamanhos em `12f15c6`: todos os arquivos novos ou alterados fora das 3 exceções pré-existentes (`game-application.cpp` `2234` linhas, `render-engine.cpp` `924`, `track-scene.cpp` `578`) têm `≤ 326` linhas (`~RenderEngine()` decomposto para `8` linhas úteis).

## Desempenho medido na base candidata J00.3 (`12f15c6`)

Medianas das 5 repetições em Release `-O2`, RTX 3060, `--benchmark` com `VisualQualityPreset::Performance` (`"preset_visual": "desempenho"`, B-03) e `load_average` `0,40–1,18` (`limite_carga_alta = 1.2`, `"carga_alta": false`, `"carga_aceitavel": true`, `"volta_completa": true`, `frames_skipped: 0` em 30/30). Fonte: `docs/gauntlet/jogo/base/benchmark/*.json` e `RELATORIO-3.md`. O fator para a GPU alvo de 2014 permanece **hipótese**.

| Perfil | Preset (`visual`) | Backend | Resolução | Carro × estilo | Quadros | p50 | p95 | p99 | máx pior rep. | CPU ms (sim/ses/ren/UI) | GPU ms p50/p99 | draws | tris | MB tex / buf | visíveis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | evo-sedan × arcade | 2948 | 1,207 | 1,364 | 1,508 | 2,824 | 0,041/0,002/0,093/0,011 | 0,728/0,802 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | evo-sedan × simcade | 2444 | 1,205 | 1,372 | 1,513 | 9,968 | 0,042/0,002/0,096/0,012 | 0,726/0,801 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | opala × arcade | 3621 | 1,161 | 1,299 | 1,424 | 3,270 | 0,040/0,002/0,085/0,011 | 0,728/0,803 | 274 | 99 199 | 15,91 / 5,81 | 138 |
| mínimo emulado | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | popular-classico × arcade | 7213 | 1,168 | 1,305 | 1,412 | 2,281 | 0,038/0,002/0,085/0,012 | 0,733/0,810 | 282 | 96 174 | 15,91 / 5,72 | 142 |
| alto | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | evo-sedan × arcade | 2948 | 1,391 | 1,603 | 1,835 | 4,440 | 0,049/0,002/0,110/0,012 | 0,826/0,951 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| alto | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | evo-sedan × simcade | 2444 | 1,404 | 1,601 | 1,785 | 3,762 | 0,050/0,002/0,112/0,013 | 0,829/0,945 | 356 | 112 928 | 16,28 / 6,45 | 179 |

O FL0 não roda com os materiais atuais (mínimo FL1). `renderables_visiveis` é **medido** por `filament::View::getVisibleRenderableCount()`; os demais contadores são **derivados** com `passes_sombra = 1`.

## Verificar o estado

- `bash game/scripts/verify.sh`
- `./game/build-release/vehiclecraft-game --benchmark --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade --mute`
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare`
