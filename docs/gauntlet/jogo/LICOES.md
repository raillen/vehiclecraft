# Lições do gauntlet do jogo

O que funcionou, o que falhou e por quê. Uma entrada por lição, com data e onda.

## 16/12/2026 — Passo 0

- **`game/` e `cpp-game-kit/` estavam fora do git.** O `.gitignore` listava `game/build/`, `game/build-audio/` etc. um a um, e `build-l3` escapou. Trocado por `game/build*/` genérico (e `game/**/__pycache__/`). Lição: ignorar por padrão, não por lista.
- **Medidas antigas eram de `-O0`.** O build nunca teve `CMAKE_BUILD_TYPE`. Lição: todo número de desempenho traz o tipo de build junto; sem isso, não vale.

## 16/12/2026 — J00.1 e J01.1

- **A rota do modelo também acaba.** O DeepSeek pela rota `opencode-go` bateu o limite mensal no primeiro despacho; a rota `qwen-token-plan` é o mesmo modelo. Lição: registrar as rotas de reserva do mesmo modelo antes de começar (B-04).
- **O juiz também acaba.** O Opus 5.5 high caiu no limite de 5 h no primeiro veredito. Lição: não despachar juiz e pesquisador Claude ao mesmo tempo que outras sessões Claude pesadas; agendar a retomada no reset em vez de trocar de modelo (B-05).
- **O implementador corrigiu defeitos de base que achou no caminho** (teste do HUD com valor esperado errado, câmera do menu avançando em quadro pulado). Isso entra no RELATORIO como "defeito encontrado e tratado", e o juiz decide se a correção é legítima.
- **`*.log` é ignorado no repo.** Evidência em `.log` dentro do dossiê precisa de `git add -f`, ou de extensão `.txt`.
- **Pesquisa erra mais na aritmética do que nas fontes.** O pior defeito da J01.1 (D1) foi um limite derivado de uma faixa que o próprio dossiê contradizia. Lição: na pesquisa, pedir que cada limite derivado mostre a conta e a confronte com o pior caso da tabela.
- **Pesquisador também precisa da regra GPL.** A J01.1 trouxe uma constante de um projeto GPL-3.0 achada em busca (D7). Lição: o despacho do pesquisador repete que, de projeto GPL, só entra comportamento em palavras, e que a licença de cada fonte de código deve ser checada.
- **Aceite medível não relatado vira grave.** A J00.1 ignorou "funções novas ≤ 40 linhas úteis" sem dizer nada no RELATORIO, e isso sozinho limitou a nota a 7. Lição: o despacho pede que o RELATORIO liste cada aceite do PLANO com "cumprido (evidência)" ou "não cumprido (motivo)".
- **Benchmark determinístico em quadros não é determinístico em tempo.** Contadores e quadros se repetiram nas 15 execuções, mas o p99 variou mais de 500 % com a carga da máquina. A base de tempo só vale colhida com load baixo, registrado e verificado pelo próprio benchmark.
- **Regra nova só fecha o defeito quando chega a todo documento.** A §3.0 da J01.4 corrigiu o M1, mas a §11 e a §14 citavam o número sem citar a regra e ficaram com a faixa antiga (L1). Lição: ao declarar uma regra, o despacho pede um `grep` de cada número que ela governa no dossiê inteiro.
- **O ESTADO envelhece no commit do pesquisador.** Três iterações seguidas o juiz achou o cabeçalho velho. Lição: o orquestrador atualiza cabeçalho, rota do implementador e resumo do orçamento no próprio commit da entrega, antes de despachar o juiz.
