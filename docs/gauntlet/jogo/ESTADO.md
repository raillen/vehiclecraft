# Estado do gauntlet do jogo
Atualizado: 16/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: `5845416` (veredito J01.2)

- **Onda atual:** J00 — infraestrutura · Iteração: 1 · Estado: em julgamento. A J01 (pesquisa) roda em paralelo, na iteração 2.
- **Última nota:** J01.2 = **7,6** (critério 2: 8; critério 12: 7; 0 graves, 1 médio, 10 leves; era 6,3). Ver [VEREDITO-2](ondas/J01-pesquisa/VEREDITO-2.md). A J00.1 ainda não tem veredito.
- **Próxima ação concreta:**
  1. **J00.1:** juiz Opus 5.5 high despachado sobre o commit `d540ea5` (diff `c5912fd..d540ea5`), com a auditoria de linha de base nos 12 critérios.
  2. **J01.3:** dossiê entregue (RELATORIO-3: N2–N11 corrigidos, N1 e item 12 em parte; §15 do ORCAMENTO confronta 17 limites com a J00.1 — materiais 54–60 contra ≤ 8 e instâncias 134–175 contra ≤ 48 estouram); juiz novo despachado.
  3. Ao receber cada resultado: commit, ESTADO, LICOES; defeitos graves da auditoria viram itens do BACKLOG; nota abaixo de 10 → nova iteração com o veredito como lista de trabalho.
- **Escopo da física (P9, 16/12/2026):** por ordem do mantenedor, J08–J10 mexem só no sim-cade, em todos os carros. O arcade fica congelado como não-regressão até a onda J11, que só começa com J00–J10 fechadas. Todo despacho de implementador repete essa regra.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** B-01 (perfil de hardware), B-02 (confirmador), B-03 (concorrência com outras threads), B-05 (limite de uso trava os juízes; o reset das 15h destravou, mas pode voltar). Todos seguindo com o padrão. Ver [BLOQUEIOS](BLOQUEIOS.md).
- **Implementador:** DeepSeek V4.1 Flash 1214, variante `high`, pela rota `opencode` · `qwen-token-plan/deepseek-v4.1-flash-1214`. A rota `opencode-go/deepseek-v4.1-flash` atingiu o limite mensal em 16/12 (B-04).
- **Em execução:** juiz J00.1 (Opus 5.5 high, nova instância) e juiz J01.3 (Opus 5.5 high). Limite de 2 ocupado. As instâncias anteriores caíram no limite de uso (B-05).
- **Orçamento proposto pela J01.2 (nota 7,6; contas conferidas pelo juiz):** preset baixo com GPU ≤ 14,0 ms na placa-alvo, **≤ 1,5 ms na RTX 3060** (14,0 ÷ 9,2, pior caso; 1,5–1,9 ms só sob o Time Spy), CPU ≤ 8,5 ms, ≤ 600 draws, ≤ 324 mil triângulos, ≤ 512 MB, 1 cascata de sombra a 1024, FXAA, ≤ 8 materiais. Nenhum carro atual cabe nele. Ver `docs/research/jogo/ORCAMENTO.md`.

## Desempenho do perfil mínimo

Base da J00.1, **ainda não julgada**. Release `-O2`, RTX 3060, 5 repetições, load average 5,73–8,20 (máquina não livre). Medianas por repetição, em ms. Fonte: `base/benchmark/*.json` e o RELATORIO-1 da J00.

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
