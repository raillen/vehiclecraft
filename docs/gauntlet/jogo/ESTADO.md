# Estado do gauntlet do jogo
Atualizado: 17/12/2026 · Modelo: Gemini 4 Hydrogen (orquestrador) · Commit: veredito J01.4 (`23117aa`) + entrega J01.5 em `3d661ec` (sobre `d021dbb`)

- **Onda atual:** J00 — infraestrutura · Iteração: 2 · Estado: em andamento (retomada com substituto temporário `gemini-4-hydrogen` via `antigravity_ORI`, por ordem do mantenedor em B-06). A J01 (pesquisa) entregou a iteração 5 (`RELATORIO-5.md`) e aguarda o juiz (B-05: reset da conta Claude às 06h00 BRT; tarefa agendada para 06h05 BRT).
- **Últimas notas:** J00.1 = **6,6** (critérios 10: 6; 11: 8; 12: 7; 1 grave, 9 médios, 18 leves) e auditoria de linha de base = **3,0** (média 5,07; critério 6 = 2). J01.4 = **8,6** (critérios 2: 9; 12: 8; 0 médios, 10 leves). Ver [VEREDITO-4 da J01](ondas/J01-pesquisa/VEREDITO-4.md) e [VEREDITO-1 da J00](ondas/J00-infraestrutura/VEREDITO-1.md).
- **Próxima ação concreta:**
  1. **J01.5 (às 06h05 BRT):** despachar **Juiz J01.5 (Opus 5.5 high, instância nova)** sobre `docs/research/jogo/` e `RELATORIO-5.md` (`git diff 23117aa..HEAD -- docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-5.md`). Depois do veredito, se só restar o teto estrutural do critério 2 (itens 12 a 14: cena completa, carga da máquina, placa real), a J01 **estaciona** até a J00 medir a cena completa.
  2. **J00.2 (em execução via `antigravity_ORI`, worktree sobre `main`):** portar os avanços já prontos do worktree `t3-28f44bc4` (referência somente leitura sobre `612cbe1`) para um worktree novo sobre o `main` atual (`3d661ec` + correções J01.5), resolver os 8 arquivos em comum (B-03), aplicar `VisualQualityPreset::Performance` ao `--benchmark` (mantendo `"preset": "padrao"` até a J05), quebrar funções >40 linhas e `benchmark.cpp` ≤350 linhas, rodar `verify.sh`, benchmark limpo, `capture-matrix.py --update-base` e `--compare`, `compare-race-hud.py` e fechar `RELATORIO-2.md` + commit local.
  3. Os graves da auditoria (A-G1 a A-G5) estão no [BACKLOG](BACKLOG.md#defeitos-de-linha-de-base-auditoria-j001-16122026) com a onda de destino.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (mitigado provisoriamente no `--benchmark`; aguarda confirmação do mantenedor sobre `CAR PHYSICS` e startup), B-05 (conta Claude `claudeAgent_wasdst` em limite de 5 h até 06h00 BRT; tarefa agendada para 06h05 BRT). B-06 mitigado temporariamente (`gemini-4-hydrogen` extra em `antigravity_ORI`). Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** `gemini-4-hydrogen` (`thought_level: xhigh`, instância extra `antigravity_ORI`) — **substituto temporário** do DeepSeek V4.1 Flash 1214 (três rotas esgotadas em B-06), por decisão do mantenedor em 17/12/2026 05h18 BRT. Worktree antigo `t3-28f44bc4` preservado como referência somente leitura.
- **Em execução:** Implementador J00.2 (`antigravity_ORI`, worktree isolado sobre o `main`, 1 de 2 vagas; 1 vaga reservada ao Juiz J01.5). Juiz J01.5 agendado para 06h05 BRT (após reset Claude).
- **Orçamento proposto (J01.4/J01.5, nota J01.4 = 8,6):** regra da §3.0 — todo limite de tempo é p99, por repetição e por cena, passa só com 5 de 5; exceção da §3.1 (`quadro_ms` p99 ≤ 16,7, p95 ≤ 16,0 e p50 ≤ 14,0 ms). Preset baixo com GPU ≤ 14,0 ms na placa-alvo, **`gpu_ms` p99 ≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2 = 1,5217 arredondado para baixo; 1,5–1,52 estoura a regra mas cabe no FP32; 1,52–1,9 só no Time Spy; acima de 2,12 reprova em todo cenário Time Spy e FP32), CPU ≤ 8,5 ms (H2 com fonte secundária PassMark 1,55×–2,15×; adotado 2× → ≤ 4,25 ms no dev), ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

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
