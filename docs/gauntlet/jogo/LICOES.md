# Lições do gauntlet do jogo

O que funcionou, o que falhou e por quê. Uma entrada por lição, com data e onda.

## 16/12/2026 — Passo 0

- **`game/` e `cpp-game-kit/` estavam fora do git.** O `.gitignore` listava `game/build/`, `game/build-audio/` etc. um a um, e `build-l3` escapou. Trocado por `game/build*/` genérico (e `game/**/__pycache__/`). Lição: ignorar por padrão, não por lista.
- **Medidas antigas eram de `-O0`.** O build nunca teve `CMAKE_BUILD_TYPE`. Lição: todo número de desempenho traz o tipo de build junto; sem isso, não vale.
