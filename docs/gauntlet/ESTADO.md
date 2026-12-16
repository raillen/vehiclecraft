# Estado do gauntlet
Atualizado: 16/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: 8d6ec03 + árvore sem commit (ver abaixo)

- **Onda atual:** 00 — infraestrutura · Iteração: 2 · Estado: em andamento. A Onda 01 (pesquisa) segue em paralelo, na iteração 2.
- **Últimas notas:**
  - Onda 00 iteração 1 = **6,0** (juiz opus-5.5): critério 12 = 6, 13 = 6. Defeitos: O1 grave (vista `interior` com porta fechada), O2–O4 médios (limite da métrica não calibrado, geometria da página ≠ Node, ROADMAP/CHANGELOG), O5–O9 leves ([VEREDITO-1](ondas/00-infraestrutura/VEREDITO-1.md)).
  - Auditoria de base (referência, fora da nota) = **4,0**; pior critério: interior (3). Os defeitos graves viraram as ondas B1–B4 no [BACKLOG](BACKLOG.md).
  - Onda 01 iteração 1 = **5,0** (juiz opus-5.5). Por critério: cobertura 6, profundidade 5, fontes 4, acionabilidade 6, conformidade 9, 12 = 8, 13 = 7. Defeitos: 3 graves, 10 médios, 10 leves ([VEREDITO-1](ondas/01-pesquisa-customizacao/VEREDITO-1.md)).
- **Próxima ação concreta:**
  1. Onda 00 it. 2: o implementador corrige O1–O9 e escreve o RELATORIO-2.
  2. Onda 01 it. 2: o pesquisador corrige D01–D23 e escreve o RELATORIO-2.
  3. Um juiz novo para cada RELATORIO-2.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** nenhum (ver [BLOQUEIOS](BLOQUEIOS.md)).
- **Verificar o estado:**
  - `npm test`: esperados 1249 testes, 1246 passando e 3 falhas, todas de física. Ela foi pausada a pedido do mantenedor (PEDIDOS › Outros pedidos); a recalibração para 206 kW está documentada no CHANGELOG ("Em andamento"). As falhas são `physics-powertrain.test.ts` (âncora dossie ±15 %) e 2 de drift em `drive-physics.test.ts`.
  - `npm run build`.
  - `node scripts/gauntlet-capture.mjs --matrix sentinelas --compare` (base em `docs/gauntlet/base/sentinelas/`).

## Árvore de trabalho

O commit `8d6ec03` não contém o trabalho de modelagem de 15–16/12, que segue sem commit na árvore:
- grade em colmeia (v23);
- aros fundidos (v24);
- para-choques cavados (v25);
- física pausada.

A árvore também tem mudanças de outras frentes (jogo C++, remoção do `rust-game-kit`). O orquestrador faz commits só com os arquivos de cada iteração.
