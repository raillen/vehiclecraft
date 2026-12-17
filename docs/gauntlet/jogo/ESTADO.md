# Estado do gauntlet do jogo
Atualizado: 17/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: veredito J01.4 (sobre `9b8e53e`)

- **Onda atual:** J00 — infraestrutura · Iteração: 2 · Estado: parada por B-06 (implementador indisponível). A J01 (pesquisa) vai para a iteração 5.
- **Últimas notas:** J00.1 = **6,6** (critérios 10: 6; 11: 8; 12: 7; 1 grave, 9 médios, 18 leves) e auditoria de linha de base = **3,0** (média 5,07; critério 6 = 2). J01.4 = **8,6** (critérios 2: 9; 12: 8; 0 médios, 10 leves). Ver [VEREDITO-4 da J01](ondas/J01-pesquisa/VEREDITO-4.md) e [VEREDITO-1 da J00](ondas/J00-infraestrutura/VEREDITO-1.md).
- **Próxima ação concreta:**
  1. **J00.2:** PARADA (B-06). As três rotas do DeepSeek esgotaram; o trabalho parcial está sem commit no worktree `/home/raillen/.t3/worktrees/vehicle-craft/t3-28f44bc4-1669d6358fcb768f`. Ao voltar o implementador, retomar nesse worktree: terminar, rodar os 3 comandos, RELATORIO-2 e commit.
  2. **J01.5:** pesquisador corrige L1–L6 e L8–L10 do VEREDITO-4 e dá fonte ao H2 (fator de CPU de 2×). O L7 (ESTADO) foi corrigido pelo orquestrador no commit do veredito. Depois do veredito da J01.5, se só restar o teto estrutural do critério 2 (itens 12 a 14: cena completa, carga da máquina, placa real), a J01 **estaciona** até a J00 medir a cena completa.
  3. Os graves da auditoria (A-G1 a A-G5) estão no [BACKLOG](BACKLOG.md#defeitos-de-linha-de-base-auditoria-j001-16122026) com a onda de destino.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (concorrência com outras threads), B-06 (as três rotas do DeepSeek esgotaram), B-05 (limite de uso trava os juízes; o reset das 15h destravou, mas pode voltar). Todos seguindo com o padrão. Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** DeepSeek V4.1 Flash 1214 — **indisponível** (B-06): as três rotas (`opencode-go`, `qwen-token-plan` até 29/12, `opencode/deepseek-v4.1-flash-free`) esgotaram. Nenhum despacho de código até a decisão do mantenedor. A J00.2 roda num worktree isolado por causa do trabalho não commitado de outra frente nos mesmos arquivos (B-03).
- **Em execução:** pesquisador J01.5. Implementador indisponível (B-06).
- **Orçamento proposto (J01.4, nota 8,6):** regra da §3.0 — todo limite de tempo é p99, por repetição e por cena, passa só com 5 de 5. Preset baixo com GPU ≤ 14,0 ms na placa-alvo, **`gpu_ms` p99 ≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2 = 1,5217 arredondado para baixo; 1,5–1,52 estoura a regra mas cabe no FP32; 1,52–1,9 só sob o Time Spy), CPU ≤ 8,5 ms, ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

## Desempenho do perfil mínimo

Base da J00.1, julgada em 6,6: **não reproduzível** (colhida com load 5,7–8,2; o juiz mediu p99 +137 % a +609 % com load 9–23). Os contadores repetem; os tempos não servem de base até a J00.2 recolhê-los com a máquina livre. Release `-O2`, RTX 3060, 5 repetições, load average 5,73–8,20 (máquina não livre). Medianas por repetição, em ms. Fonte: `base/benchmark/*.json` e o RELATORIO-1 da J00.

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
