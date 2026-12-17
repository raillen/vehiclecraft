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
- **Pergunta:** essa thread deve pausar enquanto uma iteração do gauntlet do jogo roda? E o trabalho de configurações pode ser commitado antes da integração da J00.2?

### B-05 Limite de uso da conta Claude trava os juízes
- **Fato (16/12/2026):** o juiz da J01 (Opus 5.5 high) falhou com "Claude API rate limit reached · You've hit your 5-hour limit · resets 3pm (America/Sao_Paulo)".
- **Efeito:** os vereditos da J00.1 e da J01.1 esperam o reset. O juiz não troca de modelo (README › Papéis), e a iteração seguinte não começa sem veredito, porque o veredito é a lista de trabalho.
- **Ação:** tarefa agendada para 16/12/2026 às 15h10 (horário de Brasília), nesta thread, que despacha os dois juízes.
- **Segunda vez (16/12/2026, ~19h):** o juiz da J00.1 e o pesquisador da J01.3 caíram juntos no limite ("resets 8pm"), sem entregar. Ficaram parciais: capturas do juiz em `ondas/J00-infraestrutura/juiz-1/` e o worktree `/tmp/claude-judge-j00` (commit `d540ea5`, com builds); edições do pesquisador em 4 arquivos de `docs/research/jogo/`. Às 20h14 redespachei um juiz novo (pode reaproveitar o worktree, mas refaz a evidência) e um pesquisador novo, que conclui a partir das edições parciais.
- **Pergunta:** se o limite voltar a travar, prefere esperar o reset ou aprovar outro modelo para o juiz?

### B-06 As três rotas do DeepSeek V4.1 Flash 1214 esgotaram
- **Fato (17/12/2026, ~01h):** `opencode-go/deepseek-v4.1-flash` (limite mensal), `qwen-token-plan/deepseek-v4.1-flash-1214` (cota mensal até 29/12/2026 16h UTC) e `opencode/deepseek-v4.1-flash-free` ("Free usage limit reached") recusam. Não uso `bitllm/…-uncensored` (variante modificada) nem troco de modelo por conta própria.
- **Efeito:** a J00.2 parou no meio. O trabalho está preservado, sem commit, no worktree `/home/raillen/.t3/worktrees/vehicle-craft/t3-28f44bc4-1669d6358fcb768f` (31 arquivos, +1129/−656; sem RELATORIO-2). As alterações em `game/source/sim/` são só comentários de supressão do cppcheck. Nenhuma onda de código anda até o implementador voltar; a pesquisa (J01) segue.
- **Pergunta ao mantenedor:** (a) esperar o reset (a `qwen-token-plan` volta em 29/12); (b) ligar o Extra Usage do OpenCode Go, mantendo o mesmo modelo; ou (c) aprovar outro implementador. Recomendação: (b).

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
