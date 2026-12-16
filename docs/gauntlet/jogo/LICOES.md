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
