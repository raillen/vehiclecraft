# Bloqueios e validações humanas — trilho do jogo

Perguntas ao mantenedor que pausam **só** o trabalho que depende delas. O ciclo segue com o padrão indicado. Quando houver resposta, registre a data e a decisão e mova a entrada para "Resolvidos".

## Abertos (seguindo com o padrão)

### B-01 Perfil de hardware alvo
- **Contexto:** a meta de desempenho depende do hardware de referência de dez/2014.
- **Padrão em uso:** a tabela de [README › Perfil de hardware alvo](README.md#perfil-de-hardware-alvo) (GTX 660/750 Ti 2 GB ou HD 7850/R7 265 2 GB, 720p60 no preset baixo, pior 1% ≤ 16,7 ms).
- **Pergunta:** confirma esse perfil, ou o alvo é outro (por exemplo, integrada Intel HD 4600 como mínimo)?

### B-02 Juiz confirmador
- **Padrão em uso:** Sonnet 5.5 xhigh (modelo diferente do juiz Opus 5.5 high).
- **Pergunta:** confirma, ou prefere outro modelo?

### B-03 Concorrência com o gauntlet do estúdio e outras threads
- **Padrão em uso:** o limite de 2 subagentes simultâneos é dividido entre os dois trilhos. Este trilho pode rodar numa thread própria.
- **Fato de 16/12/2026 14:49:** a thread "CAR PHYSICS" tinha um subagente DeepSeek rodando na mesma árvore ("Alinhamento diegético do HUD ao carro"). Ele não é deste trilho nem do gauntlet do estúdio, então não conta no limite; mas pode editar `game/` ao mesmo tempo. Mitigação: o implementador usa diretórios de build próprios dos presets, não reverte mudanças que não fez e lista os arquivos que tocou; o orquestrador faz o commit só com eles.
- **Fato de 16/12/2026 20h40:** a árvore tem ~1050 linhas não commitadas de outra frente (menu de configurações: `game/source/settings/`, `settings.rml`, `blur-post.mat`, e mudanças em `command-line.cpp`, `render-engine.cpp`, `track-scene.cpp`, `game-application.cpp`), justamente nos arquivos que a J00.2 precisa refatorar. Mitigação: a J00.2 roda num worktree isolado a partir do HEAD; na integração, o conflito com esse trabalho não commitado fica para o mantenedor resolver ou commitar antes.
- **Fato de 17/12/2026 02h54 (`3d661ec`):** o trabalho de configurações visuais, HUD diegético, copas esféricas e os GLBs reconstruídos com Manifold foi **commitado no `main`** (`3d661ec`), junto com os arquivos da J01.5. O worktree da J00.2 (`t3-28f44bc4`, sobre `612cbe1`) conflita com o `main` em 8 arquivos (`game/CMakeLists.txt`, `command-line.cpp`, `game-application.cpp`, `render-engine.hpp/.cpp`, `track-scene.hpp/.cpp`, `.prumo/escape-hatches.json`). Além disso, `RenderEngine::create` passou a aplicar `defaultVisualSettings()` (`Qualidade`: MSAA 4×, anisotropia 16×, Bloom, GTAO, 3 cascatas 2048 px, motion blur) por padrão: no `main` (`d021dbb`, load 1,37–1,67), `gpu_ms` p99 no mínimo emulado (OpenGL FL1, 720p) subiu para **2,386 ms** (pior 2,468 ms — **5/5 acima do teto de 1,50 ms e até de 2,12 ms** do Time Spy) e 24 de 26 sentinelas divergem da `base/sentinelas/`.
- **Mitigação provisória aplicada (17/12/2026 05h18):** a J00.2 reabre num worktree novo a partir do `main` atual (trazendo em modo leitura as correções já prontas de `t3-28f44bc4`) e aplica `VisualQualityPreset::Performance` ao `--benchmark` (mantendo `"preset": "padrao"` até a J05), preservando o critério soberano do perfil mínimo sem reverter o trabalho de configurações visuais.
- **Pergunta:** a thread "CAR PHYSICS" deve pausar enquanto o gauntlet do jogo roda? E para integrar ao `main`, confirma manter `--benchmark` em modo `Performance` (sem efeitos caros) até a onda J05 definir os presets, para cumprir o critério soberano do perfil mínimo?

### B-05 Limite de uso da conta Claude trava os juízes
- **Fato (16/12/2026):** o juiz da J01 (Opus 5.5 high) falhou com "Claude API rate limit reached · You've hit your 5-hour limit · resets 3pm (America/Sao_Paulo)".
- **Efeito:** os vereditos da J00.1 e da J01.1 esperam o reset. O juiz não troca de modelo (README › Papéis), e a iteração seguinte não começa sem veredito, porque o veredito é a lista de trabalho.
- **Ação:** tarefa agendada para 16/12/2026 às 15h10 (horário de Brasília), nesta thread, que despacha os dois juízes.
- **Segunda vez (16/12/2026, ~19h):** o juiz da J00.1 e o pesquisador da J01.3 caíram juntos no limite ("resets 8pm"), sem entregar. Ficaram parciais: capturas do juiz em `ondas/J00-infraestrutura/juiz-1/` e o worktree `/tmp/claude-judge-j00` (commit `d540ea5`, com builds); edições do pesquisador em 4 arquivos de `docs/research/jogo/`. Às 20h14 redespachei um juiz novo (pode reaproveitar o worktree, mas refaz a evidência) e um pesquisador novo, que conclui a partir das edições parciais.
- **Terceira vez (17/12/2026, 01h44 BRT):** o pesquisador da J01.5 (Sonnet 5.5) e a sessão anterior deste orquestrador caíram juntos no limite de 5 h ("resets 6am America/Sao_Paulo" = `09:00 UTC`). O pesquisador já havia gravado `docs/research/jogo/` e `RELATORIO-5.md` (commitados em `3d661ec`), faltando apenas ajustar 4 contagens/linhas da conferência final (corrigidas pelo orquestrador com nota factual no relatório). A thread orquestradora foi retomada em Gemini 4 Hydrogen (XHigh); `claudeAgent_wasdst` é a única instância Claude habilitada em `orchestrator_capabilities`, então o **Juiz J01.5 (Opus 5.5 high)** aguarda o reset das 06h00 BRT com tarefa agendada para 06h05 BRT (`2026-12-17T09:05:00.000Z`).
- **Pergunta:** se o limite voltar a travar, prefere esperar o reset ou aprovar outro modelo para o juiz?

### B-06 DeepSeek V4.1 Flash 1214 e contas extra de Hydrogen indisponíveis (parado)
- **Fato 1 (17/12/2026, ~01h — DeepSeek):** `opencode-go/deepseek-v4.1-flash` (limite mensal), `qwen-token-plan/deepseek-v4.1-flash-1214` (cota mensal até 29/12/2026 16h UTC) e `opencode/deepseek-v4.1-flash-free` ("Free usage limit reached") recusam.
- **Decisão do mantenedor (17/12/2026 05h18 BRT):** *"utilize algum modelo hydrogen extra que tiver disponivel para substituir o depseek v4.1 falsh 1214 por enquanto"*.
- **Fato 2 (17/12/2026 05h22–05h24 BRT — contas extra de Hydrogen):** todas as 3 instâncias extra de `gemini-4-hydrogen` em `orchestrator_capabilities` falharam ao iniciar a J00.2:
  - `antigravity_ORI` (`Anti_ORI`): `"Individual quota reached"` (`Resets in 4h59m31s`, ~10h22 BRT);
  - `antigravity_anti_poly` (`Anti_POLY`): `"This service has been disabled in this account for violation of Terms of Service"`;
  - `antigravity` (`Anti_AIPO`): `"Individual quota reached"` (`Resets in 7h13m28s`, ~12h38 BRT).
  Não disparei na instância do próprio orquestrador (`antigravity_wasd`) sem autorização explícita (não é conta extra e pode consumir a cota usada às 06h05 BRT para despachar o Juiz J01.5), nem troquei de modelo por conta própria.
- **Efeito na J00.2:** nenhuma onda de código avança até nova decisão ou reset. O trabalho parcial anterior segue intacto como referência somente leitura em `/home/raillen/.t3/worktrees/vehicle-craft/t3-28f44bc4-1669d6358fcb768f` (`612cbe1`, 31 arquivos, sem RELATORIO-2). O Juiz J01.5 (06h05 BRT) não depende do implementador e segue agendado.
- **Pergunta ao mantenedor:** (a) aguardar o reset da `antigravity_ORI` (~10h22 BRT); (b) ligar o Extra Usage do OpenCode Go para voltar ao DeepSeek V4.1 Flash 1214; (c) autorizar o uso da própria conta `antigravity_wasd` para o implementador (ciente do risco na cota do orquestrador); ou (d) escolher outro provedor ativo em `orchestrator_capabilities` (ex.: `cursor/grok-4.7`).

## Resolvidos

### B-04 Identificador do DeepSeek V4.1 Flash 1214 — resolvido em 16/12/2026
- `orchestrator_capabilities` (busca "deepseek") lista o provedor `opencode` com `opencode-go/deepseek-v4.1-flash`, rótulo "DeepSeek V4.1 Flash 1214" (favorito, variantes `low|high|max`). Também existe `qwen-token-plan/deepseek-v4.1-flash-1214` com o mesmo rótulo.
- **Decisão:** implementador em `opencode-go/deepseek-v4.1-flash`, variante `high`. A rota `qwen-token-plan` é o mesmo modelo e serve de reserva.
- **16/12/2026, J00.1:** a rota `opencode-go` falhou com "OpenCode Go monthly usage limit reached". O implementador foi redespachado pela rota `qwen-token-plan/deepseek-v4.1-flash-1214` (variante `high`), que é o mesmo modelo. A rota `opencode-go` volta quando o limite renovar ou o mantenedor ligar o Extra Usage.
- **16/12/2026, J00.2:** a rota `qwen-token-plan` também esgotou ("token-plan 1-month quota has been exhausted", volta em 29/12/2026 16h UTC), sem tocar em arquivos. Redespachado pela terceira rota do mesmo modelo, `opencode/deepseek-v4.1-flash-free` (rótulo "DeepSeek V4.1 Flash 1214 Free", variante `high`). Não uso `bitllm/…-uncensored` (variante modificada, não é o mesmo modelo) nem `opencode-go/…-fast` (mesma cota esgotada). Se a rota gratuita também cair, a J00 estaciona até o mantenedor decidir.

## Validações humanas pendentes

Não contam contra a nota e não travam o ciclo, mas aparecem em todo ENCERRAMENTO.

- Desempenho em GPU real do perfil mínimo (GTX 660/750 Ti, HD 7850/R7 265) e da integrada (HD 4600). Os números deste trilho vêm de uma RTX 3060 com perfil emulado.
- Sensação ao volante em GPU real e com controle físico.
- Timbre do áudio procedural (o agente não ouve).
