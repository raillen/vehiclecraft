# Estado do gauntlet do jogo
Atualizado: 17/12/2026 · Modelo: Gemini 4 Hydrogen (`antigravity_wasd`, orquestrador) · Commit: integração J00.2 no `main` (`3d33ad2` + docs/base), J01 estacionada em 9,3

- **Onda atual:** J00 — infraestrutura · Iteração: 2 · Estado: entregue, integrada e verificada no `main` (aguardando veredito do **Juiz J00.2**, Opus 5.5 high). A **J01 (pesquisa)** alcançou **9,3** na iteração 9 (critério 2 = **9**, critério 12 = **10**, **0 defeitos**) e está **estacionada** no teto estrutural até a J00 medir a cena completa.
- **Últimas notas:** J00.1 = **6,6** (critérios 10: 6; 11: 8; 12: 7; 1 grave, 9 médios, 18 leves) e auditoria de linha de base = **3,0** (média 5,07; critério 6 = 2). J01.9 = **9,3** (critérios 2: 9; 12: 10; 0 bloqueantes, 0 graves, 0 médios, 0 leves). Ver [VEREDITO-9 da J01](ondas/J01-pesquisa/VEREDITO-9.md) e [VEREDITO-1 da J00](ondas/J00-infraestrutura/VEREDITO-1.md).
- **Próxima ação concreta:**
  1. **J00.2 (em julgamento):** despachar e aguardar **Juiz J00.2 (Opus 5.5 high, instância nova em `claudeAgent_wasdst`)** sobre [RELATORIO-2](ondas/J00-infraestrutura/RELATORIO-2.md), código integrado (`3d33ad2`..`HEAD`), scripts e base recolhida em [base/](base/README.md).
  2. **J01 (ESTACIONADA em 9,3):** sem defeitos próprios (`critério 12 = 10`). Retoma após a J00 medir a cena completa (8 carros distantes + cenário), confirmar/validar pós-B-03/H4 e obter validação humana em GPU/CPU de 2014 (itens 1–3 de `VEREDITO-9.md` › "Para chegar a 10").
  3. Os graves da auditoria (A-G1 a A-G5) estão no [BACKLOG](BACKLOG.md#defeitos-de-linha-de-base-auditoria-j001-16122026) com a onda de destino.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** **J01** (pesquisa, **9,3**, zero defeitos próprios — aguarda J00 medir cena completa, carga/descartes, B-03/H4 e hardware real de 2014) e **J11** (arcade, P9 — aguarda J00–J10).
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (mitigado provisoriamente no `--benchmark` com `Performance`; aguarda confirmação sobre `CAR PHYSICS` e startup), B-05 (conta Claude `claudeAgent_wasdst`), B-06 (rotas do DeepSeek V4.1 Flash 1214 seguem esgotadas; substituto temporário `gemini-4-hydrogen` retomou após reset em `antigravity_ORI` e `antigravity` e entregou a J00.2). Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** substituto temporário `gemini-4-hydrogen` (retomado via `t3/eccb667f` em `antigravity` / `t3/a79daf8a` em `antigravity_ORI`, integrado no `main` em `5965662` + ajuste de determinismo `orbit` em `3d33ad2`); DeepSeek V4.1 Flash 1214 segue esgotado em B-06 caso J00.3/J02 exija implementador.
- **Em execução:** Juiz J00.2 (`claudeAgent_wasdst`, `claude-opus-5-5` high, 1 de 2 vagas).
- **Orçamento proposto (J01.9, nota 9,3 — critério 12 = 10):** regra da §3.0 — todo limite de tempo é p99, por repetição e por cena, passa só com 5 de 5; exceção da §3.1 (`quadro_ms` p99 ≤ 16,7, p95 ≤ 16,0 e p50 ≤ 14,0 ms). Preset baixo com GPU ≤ 14,0 ms na placa-alvo, **`gpu_ms` p99 ≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2 = 1,5217 arredondado para baixo; 1,5–1,52 estoura a regra mas cabe no FP32; 1,52–1,9 só no Time Spy; acima de 2,12 reprova em todo cenário Time Spy e FP32), CPU ≤ 8,5 ms (H2 com fonte secundária PassMark 1,55×–2,15×; adotado 2× → ≤ 4,25 ms no dev), ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

## Estado integrado do `main` pós-J00.2 (`3d33ad2`)

- `bash game/scripts/verify.sh` verde nos 5 presets (ASan+UBSan `68` casos / `233 310` asserções; TSan `[audio],[j00]` `21` casos / `220 628` asserções; `cppcheck 2.13.0` sem supressões estilísticas globais; `clang-tidy` obrigatório; `check-source-policy.py` 8/8 + 2 escape hatches).
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare`: **26/26** dentro dos limites em duas corridas seguidas pós-`3d33ad2` (`média ≤ 1,589 ≤ 3,0`, `pixels>40 ≤ 0,107% ≤ 1,0%`, `0` erros de console) e `compare-race-hud.py` saída `0`.
- Mitigação provisória de B-03 ativa no `--benchmark` (`VisualQualityPreset::Performance`, 1 cascata 1024 px, sem MSAA/AO/Bloom/blur; padrão interativo segue `Qualidade`).
- Tamanhos no `3d33ad2`: todos os arquivos novos ou alterados fora das 3 exceções pré-existentes (`game-application.cpp` `2234` linhas, `render-engine.cpp` `942`, `track-scene.cpp` `578`) têm `≤ 323` linhas (`driving-session.cpp` caiu para `278`).

## Desempenho medido na base candidata J00.2 (`3d33ad2`)

Medianas das 5 repetições em Release `-O2`, RTX 3060, `--benchmark` com `VisualQualityPreset::Performance` (B-03) e `load_average` `0,69–2,33` (`"carga_alta": false`, `"carga_aceitavel": true`, `"volta_completa": true`, `frames_skipped: 0`). Fonte: `docs/gauntlet/jogo/base/benchmark/*.json` e `RELATORIO-2.md`. O fator para a GPU alvo de 2014 permanece **hipótese**.

| Perfil | Preset | Backend | Resolução | Carro × estilo | Quadros | p50 | p95 | p99 | máx pior rep. | CPU ms (sim/ses/ren/UI) | GPU ms p50/p99 | draws | tris | MB tex / buf | visíveis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | evo-sedan × arcade | 2948 | 1,194 | 1,276 | 1,388 | 2,025 | 0,040/0,002/0,093/0,011 | 0,726/0,790 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | evo-sedan × simcade | 2444 | 1,246 | 3,050 | 3,421 | 4,124 | 0,042/0,002/0,098/0,013 | 0,738/0,808 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | opala × arcade | 3621 | 1,289 | 3,164 | 3,438 | 3,974 | 0,040/0,002/0,086/0,015 | 0,747/0,816 | 274 | 99 199 | 15,91 / 5,81 | 138 |
| mínimo emulado | padrão (`Performance`) | OpenGL FL1 | 1280×720 | popular-classico × arcade | 7213 | 1,266 | 4,448 | 5,410 | 6,456 | 0,038/0,002/0,087/0,016 | 0,746/0,824 | 282 | 96 174 | 15,91 / 5,72 | 142 |
| alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | evo-sedan × arcade | 2948 | 1,390 | 1,608 | 2,839 | 5,153 | 0,047/0,002/0,107/0,012 | 0,837/0,962 | 356 | 112 928 | 16,28 / 6,45 | 179 |
| alto | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | evo-sedan × simcade | 2444 | 1,381 | 2,869 | 3,970 | 18,035 | 0,045/0,002/0,107/0,014 | 0,839/0,960 | 356 | 112 928 | 16,28 / 6,45 | 179 |

O FL0 não roda com os materiais atuais (mínimo FL1). `renderables_visiveis` é **medido** por `filament::View::getVisibleRenderableCount()`; os demais contadores são **derivados** com `passes_sombra = 1`.

## Verificar o estado

- `bash game/scripts/verify.sh`
- `./game/build-release/vehiclecraft-game --benchmark --backend opengl --feature-level 1 --window-size 1280x720 --car car.evo-sedan --style arcade --mute`
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare`
