# Estado do gauntlet do jogo
Atualizado: 17/12/2026 · Modelo: Gemini 4 Hydrogen (orquestrador) · Commit: veredito J01.9 (`269e8ba`), J01 estacionada em 9,3

- **Onda atual:** J00 — infraestrutura · Iteração: 2 · Estado: parada por B-06 (rotas DeepSeek esgotadas e todas as 3 contas extra de Hydrogen indisponíveis). A **J01 (pesquisa)** alcançou **9,3** na iteração 9 (critério 2 = **9**, critério 12 = **10**, **0 defeitos**) e está **estacionada** no teto estrutural até a J00 medir a cena completa.
- **Últimas notas:** J00.1 = **6,6** (critérios 10: 6; 11: 8; 12: 7; 1 grave, 9 médios, 18 leves) e auditoria de linha de base = **3,0** (média 5,07; critério 6 = 2). J01.9 = **9,3** (critérios 2: 9; 12: 10; 0 bloqueantes, 0 graves, 0 médios, 0 leves). Ver [VEREDITO-9 da J01](ondas/J01-pesquisa/VEREDITO-9.md) e [VEREDITO-1 da J00](ondas/J00-infraestrutura/VEREDITO-1.md).
- **Próxima ação concreta:**
  1. **J00.2 (PARADA por B-06):** as 3 rotas do DeepSeek esgotaram e todas as 3 instâncias extra de `gemini-4-hydrogen` falharam (`antigravity_ORI` reset ~10h22 BRT, `antigravity_anti_poly` desabilitada por ToS, `antigravity` reset ~12h38 BRT). Ao destravar o implementador, abrir worktree sobre `main`, portar em modo leitura as correções válidas de `t3-28f44bc4`, aplicar `VisualQualityPreset::Performance` ao `--benchmark` (B-03), cumprir limites (`benchmark.cpp` ≤350 linhas, funções ≤40 linhas), rodar `verify.sh`, benchmark limpo, `capture-matrix.py --update-base` e `--compare`, `compare-race-hud.py` e fechar `RELATORIO-2.md` + commit local.
  2. **J01 (ESTACIONADA em 9,3):** sem defeitos próprios (`critério 12 = 10`). Retoma após a J00 medir a cena completa (8 carros distantes + cenário), controlar carga (`load_average`, D-M2), gravar quadros descartados (D-M4), medir pós-B-03 / sem `flushAndWait` (H4) e obter validação humana em GPU/CPU de 2014 (itens 1–3 de `VEREDITO-9.md` › "Para chegar a 10").
  3. Os graves da auditoria (A-G1 a A-G5) estão no [BACKLOG](BACKLOG.md#defeitos-de-linha-de-base-auditoria-j001-16122026) com a onda de destino.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** **J01** (pesquisa, **9,3**, zero defeitos próprios — aguarda J00 medir cena completa, carga/descartes, B-03/H4 e hardware real de 2014) e **J11** (arcade, P9 — aguarda J00–J10).
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (mitigado no plano de integração da J00.2; aguarda confirmação sobre `CAR PHYSICS` e startup), B-05 (conta Claude `claudeAgent_wasdst` renovou às 06h00 BRT; aguarda regra caso volte a cair), B-06 (rotas DeepSeek e todas as 3 contas extra de Hydrogen indisponíveis — aguarda decisão ou reset). Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** indisponível (B-06) — DeepSeek V4.1 Flash 1214 (3 rotas esgotadas) e substituto temporário `gemini-4-hydrogen` em contas extra (`antigravity_ORI` reset ~10h22 BRT, `antigravity_anti_poly` desabilitada ToS, `antigravity` reset ~12h38 BRT). Worktree antigo `t3-28f44bc4` preservado como referência somente leitura.
- **Em execução:** nenhum subagente ativo agora (J01 estacionada em **9,3**; J00.2 parada por B-06).
- **Orçamento proposto (J01.9, nota 9,3 — critério 12 = 10):** regra da §3.0 — todo limite de tempo é p99, por repetição e por cena, passa só com 5 de 5; exceção da §3.1 (`quadro_ms` p99 ≤ 16,7, p95 ≤ 16,0 e p50 ≤ 14,0 ms). Preset baixo com GPU ≤ 14,0 ms na placa-alvo, **`gpu_ms` p99 ≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2 = 1,5217 arredondado para baixo; 1,5–1,52 estoura a regra mas cabe no FP32; 1,52–1,9 só no Time Spy; acima de 2,12 reprova em todo cenário Time Spy e FP32), CPU ≤ 8,5 ms (H2 com fonte secundária PassMark 1,55×–2,15×; adotado 2× → ≤ 4,25 ms no dev), ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

## Divergência atual do `main` (`d021dbb`, pós-`3d661ec`)

Verificação ao retomar em 17/12/2026 (`3d661ec` integrou `VisualSettings` com `Qualidade` como padrão, `blur-post.mat`, HUD diegético, copas esféricas e carros reconstruídos com Manifold):
- `bash game/scripts/verify.sh`: **verde** (63 casos, 233 261 asserções em ASan+UBSan; 16 casos, 220 579 em TSan).
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare`: `compare-race-hud.py` passa (exit 0), porém **24 de 26** sentinelas divergem da `base/sentinelas/` (`menu` 1,311 %, `pausa_*` 3,20–3,98 %, `direcao_*` 1,08–3,26 %; só `hud-demo` e `direcao_hood_car.opala_simcade` passam).
- `--benchmark` em `main` (`evo-sedan` arcade, OpenGL FL1, 1280×720, Release `-O2`, 5 repetições, load **1,37–1,67**): `gpu_ms` p50 subiu de `0,737` para **`1,718 ms`** e p99 de `0,990` para **`2,386 ms`** (pior `2,468 ms` — **5 de 5** acima de 1,50 ms e do teto 2,12 ms; `quadro_ms` p50 `2,201 ms`, p99 `3,129 ms`). Causa: `RenderEngine::create` aplica `defaultVisualSettings()` (`Qualidade`: MSAA 4×, anisotropia 16×, Bloom, GTAO, 3 cascatas 2048 px com contato, motion blur) por padrão, inclusive no `--benchmark`. Além disso, `renderCounters()` segue reportando `passes_sombra: 1` e `draw_calls: 356` (derivado estático não enxerga as 3 cascatas nem os passes de pós/AO).
- Contagem de linhas em `main` (`d021dbb`): `game-application.cpp` tem **2241** linhas (era 2151) e `render-engine.cpp` tem **879** linhas (era 428).

## Desempenho do perfil mínimo (base J00.1 — anterior a `3d661ec`)

Base da J00.1, julgada em 6,6: **não reproduzível** (colhida com load 5,7–8,2; o juiz mediu p99 +137 % a +609 % com load 9–23). Os contadores repetem; os tempos não servem de base até a J00.2 recolhê-los com a máquina livre (e após tratar a regressão do `defaultVisualSettings()`). Release `-O2`, RTX 3060, 5 repetições, load average 5,73–8,20 (máquina não livre). Medianas por repetição, em ms. Fonte: `base/benchmark/*.json` e o RELATORIO-1 da J00.

| Perfil | Preset | Backend | Resolução | Carro × estilo | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms p50/p99 | draws | tris | MB textura |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado | padrão | OpenGL FL1 | 1280×720 | evo-sedan × arcade | 1,209 | 2,014 | 5,007 | 15,995 | 0,041/0,002/0,093/0,011 | 0,737/0,990 | 356 | 112 388 | 16,3 |
| mínimo emulado | padrão | OpenGL FL1 | 1280×720 | opala × arcade | 1,164 | 1,609 | 4,452 | 18,725 | 0,044/0,002/0,084/0,011 | 0,737/0,925 | 274 | 98 663 | 15,9 |
| alto | padrão | Vulkan FL3 | 1920×1080 | evo-sedan × arcade | 1,390 | 2,805 | 5,191 | 10,499 | 0,048/0,002/0,109/0,012 | 0,829/0,952 | 356 | 112 388 | 16,3 |

O FL0 não roda com os materiais atuais (mínimo FL1). Contadores derivados, não medidos pelo Filament.

## Verificar o estado

- `bash game/scripts/verify.sh` (depois da J00: com cppcheck, TSan e escape hatches).
- `cmake --preset release && cmake --build --preset release` e depois
  `game/build-release/vehiclecraft-game --benchmark --backend opengl --feature-level <menor> --window-size 1280x720 --car car.evo-sedan --style arcade --benchmark-out <arquivo>.json`
  (argumentos exatos no README do jogo depois da J00).
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare` (depois da J00).
