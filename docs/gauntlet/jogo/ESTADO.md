# Estado do gauntlet do jogo
Atualizado: 16/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: `2f4bde4` (linha de base do jogo) + docs deste trilho

- **Onda atual:** J00 — infraestrutura · Iteração: 1 · Estado: em andamento (implementador despachado). A J01 (pesquisa) está em fila e roda em paralelo quando houver vaga de subagente.
- **Última nota:** nenhuma; ainda não houve veredito.
- **Próxima ação concreta:**
  1. Receber o `RELATORIO-1.md` da J00 em `ondas/J00-infraestrutura/`.
  2. Conferir a lista de arquivos tocados e fazer o commit local `gauntlet-jogo(J00.1): …` só com eles.
  3. Despachar um juiz Opus 5.5 high **novo** para o VEREDITO-1 da J00, que inclui a auditoria de linha de base dos 12 critérios.
  4. Transformar os defeitos graves da auditoria em itens do BACKLOG.
  5. Despachar o pesquisador da J01 assim que houver vaga.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (concorrência com outras threads). Todos seguindo com o padrão. Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** `opencode` · `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214), variante `high` (B-04 resolvido).

## Desempenho do perfil mínimo

Ainda sem número válido: tudo o que foi medido antes da J00 era build `-O0` e não serve de base. A J00 grava a base em `base/benchmark/`.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado | padrão | OpenGL | 1280×720 | — | — | — | — | — | — | — | — | — |

## Verificar o estado

- `bash game/scripts/verify.sh` (depois da J00: com cppcheck, TSan e escape hatches).
- `cmake --preset release && cmake --build --preset release` e depois
  `game/build-release/vehiclecraft-game --benchmark --backend opengl --feature-level <menor> --window-size 1280x720 --car car.evo-sedan --style arcade --benchmark-out <arquivo>.json`
  (argumentos exatos no README do jogo depois da J00).
- `python3 game/scripts/capture-matrix.py --matrix sentinelas --compare` (depois da J00).
