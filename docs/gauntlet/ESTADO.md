# Estado do gauntlet

> Vai retomar com outro agente? Leia primeiro [RETOMADA.md](RETOMADA.md).
Atualizado: 16/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: 8d6ec03 + árvore sem commit (ver abaixo)

- **Onda atual:** 00 — infraestrutura · Iteração: 3 · Estado: aberta (corrigir N1–N7 e O3r do VEREDITO-2). A Onda 01 (pesquisa) segue em paralelo, na iteração 3.
- **Últimas notas:**
  - Onda 01 iteração 2 = **7,0** (juiz opus-5.5): cobertura 7, profundidade 7, fontes 6, acionabilidade 7, conformidade 9, 12 = 8, 13 = 8. Abertos: D26 grave (largura × altura do vidro do retrovisor trocadas no catálogo — afeta a Onda 02), D24, D25, D27, D28 médios, D29–D34 leves ([VEREDITO-2](ondas/01-pesquisa-customizacao/VEREDITO-2.md)).
  - Onda 00 iteração 2 = **7,6** (juiz opus-5.5): critério 12 = 8, 13 = 7. O1, O2, O4–O8 fechados; O9 parcial. Abertos: N1 médio (perfil temporário sobra em `/tmp` no Ctrl+C/SIGTERM) e N2–N7, O3r leves ([VEREDITO-2](ondas/00-infraestrutura/VEREDITO-2.md)).
  - Onda 00 iteração 1 = **6,0** (juiz opus-5.5): critério 12 = 6, 13 = 6. Defeitos: O1 grave (vista `interior` com porta fechada), O2–O4 médios (limite da métrica não calibrado, geometria da página ≠ Node, ROADMAP/CHANGELOG), O5–O9 leves ([VEREDITO-1](ondas/00-infraestrutura/VEREDITO-1.md)).
  - Auditoria de base (referência, fora da nota) = **4,0**; pior critério: interior (3). Os defeitos graves viraram as ondas B1–B4 no [BACKLOG](BACKLOG.md).
  - Onda 01 iteração 1 = **5,0** (juiz opus-5.5). Por critério: cobertura 6, profundidade 5, fontes 4, acionabilidade 6, conformidade 9, 12 = 8, 13 = 7. Defeitos: 3 graves, 10 médios, 10 leves ([VEREDITO-1](ondas/01-pesquisa-customizacao/VEREDITO-1.md)).
- **Próxima ação concreta:**
  1. Onda 00 it. 3: o implementador corrige N1–N7 e O3r do VEREDITO-2, regrava as folhas de `contato/` (a vista `interior` agora abre a porta) e escreve o RELATORIO-3. Depois, juiz novo.
  2. Onda 01 it. 3: o pesquisador corrige D24–D34 (D26 primeiro: bloqueia a Onda 02) e escreve o RELATORIO-3. Depois, juiz novo.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** Q1 (trigonometria Node × Chrome), que não trava nenhuma onda; o ciclo segue com a opção 1 (ver [BLOQUEIOS](BLOQUEIOS.md)).
- **Verificar o estado:**
  - `npm test`: esperados 1264 testes, 1261 passando e 3 falhas, todas de física. Ela foi pausada a pedido do mantenedor (PEDIDOS › Outros pedidos); a recalibração para 206 kW está documentada no CHANGELOG ("Em andamento"). As falhas são `physics-powertrain.test.ts` (âncora dossie ±15 %) e 2 de drift em `drive-physics.test.ts`.
  - `npm run build`.
  - `node scripts/gauntlet-capture.mjs --matrix sentinelas --compare` (base em `docs/gauntlet/base/sentinelas/`).

## Árvore de trabalho

O commit `8d6ec03` não contém o trabalho de modelagem de 15–16/12, que segue sem commit na árvore:
- grade em colmeia (v23);
- aros fundidos (v24);
- para-choques cavados (v25);
- física pausada.

A árvore também tem mudanças de outras frentes (jogo C++, remoção do `rust-game-kit`). O orquestrador faz commits só com os arquivos de cada iteração.
