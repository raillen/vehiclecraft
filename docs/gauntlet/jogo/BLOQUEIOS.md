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
- **Pergunta:** essa thread deve pausar enquanto uma iteração do gauntlet do jogo roda?

### B-05 Limite de uso da conta Claude trava os juízes
- **Fato (16/12/2026):** o juiz da J01 (Opus 5.5 high) falhou com "Claude API rate limit reached · You've hit your 5-hour limit · resets 3pm (America/Sao_Paulo)".
- **Efeito:** os vereditos da J00.1 e da J01.1 esperam o reset. O juiz não troca de modelo (README › Papéis), e a iteração seguinte não começa sem veredito, porque o veredito é a lista de trabalho.
- **Ação:** tarefa agendada para 16/12/2026 às 15h10 (horário de Brasília), nesta thread, que despacha os dois juízes.
- **Segunda vez (16/12/2026, ~19h):** o juiz da J00.1 e o pesquisador da J01.3 caíram juntos no limite ("resets 8pm"), sem entregar. Ficaram parciais: capturas do juiz em `ondas/J00-infraestrutura/juiz-1/` e o worktree `/tmp/claude-judge-j00` (commit `d540ea5`, com builds); edições do pesquisador em 4 arquivos de `docs/research/jogo/`. Às 20h14 redespachei um juiz novo (pode reaproveitar o worktree, mas refaz a evidência) e um pesquisador novo, que conclui a partir das edições parciais.
- **Pergunta:** se o limite voltar a travar, prefere esperar o reset ou aprovar outro modelo para o juiz?

## Resolvidos

### B-04 Identificador do DeepSeek V4.1 Flash 1214 — resolvido em 16/12/2026
- `orchestrator_capabilities` (busca "deepseek") lista o provedor `opencode` com `opencode-go/deepseek-v4.1-flash`, rótulo "DeepSeek V4.1 Flash 1214" (favorito, variantes `low|high|max`). Também existe `qwen-token-plan/deepseek-v4.1-flash-1214` com o mesmo rótulo.
- **Decisão:** implementador em `opencode-go/deepseek-v4.1-flash`, variante `high`. A rota `qwen-token-plan` é o mesmo modelo e serve de reserva.
- **16/12/2026, J00.1:** a rota `opencode-go` falhou com "OpenCode Go monthly usage limit reached". O implementador foi redespachado pela rota `qwen-token-plan/deepseek-v4.1-flash-1214` (variante `high`), que é o mesmo modelo. A rota `opencode-go` volta quando o limite renovar ou o mantenedor ligar o Extra Usage.

## Validações humanas pendentes

Não contam contra a nota e não travam o ciclo, mas aparecem em todo ENCERRAMENTO.

- Desempenho em GPU real do perfil mínimo (GTX 660/750 Ti, HD 7850/R7 265) e da integrada (HD 4600). Os números deste trilho vêm de uma RTX 3060 com perfil emulado.
- Sensação ao volante em GPU real e com controle físico.
- Timbre do áudio procedural (o agente não ouve).
