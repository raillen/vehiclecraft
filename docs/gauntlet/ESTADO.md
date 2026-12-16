# Estado do gauntlet
Atualizado: 16/12/2026 · Modelo: Opus 5.5 (orquestrador) · Commit: 8d6ec03 + árvore sem commit (ver abaixo)

- **Onda atual:** 00 — infraestrutura · Iteração: 1 · Estado: em andamento. A Onda 01 (pesquisa) roda em paralelo, porque não depende da 00.
- **Última nota:** Onda 01 iteração 1 = **5,0** (juiz opus-5.5). Por critério: cobertura 6, profundidade 5, fontes 4, acionabilidade 6, conformidade 9, 12 = 8, 13 = 7. Defeitos: 3 graves, 10 médios, 10 leves ([VEREDITO-1](ondas/01-pesquisa-customizacao/VEREDITO-1.md)). Na iteração 2, o pesquisador corrige D01–D23.
- **Próxima ação concreta:**
  1. Receber o RELATORIO-1 da Onda 00 (ferramentas de captura, zebra e regressão visual) em `ondas/00-infraestrutura/`.
  2. Rodar `npm test` e `npm run build`.
  3. Despachar o juiz da Onda 00, que faz também a auditoria de linha de base dos 13 critérios.
  4. Criar as ondas de base no BACKLOG a partir dos defeitos graves da auditoria.
- **Ondas fechadas:** nenhuma. **Estacionadas:** nenhuma.
- **Bloqueios abertos:** nenhum (ver [BLOQUEIOS](BLOQUEIOS.md)).
- **Verificar o estado:**
  - `npm test`: esperados 1233 testes, 1230 passando e 3 falhas, todas de física. Ela foi pausada a pedido do mantenedor (PEDIDOS › Outros pedidos); a recalibração para 206 kW está documentada no CHANGELOG ("Em andamento"). As falhas são `physics-powertrain.test.ts` (âncora dossie ±15 %) e 2 de drift em `drive-physics.test.ts`.
  - `npm run build`.
  - `node scripts/gauntlet-capture.mjs --matrix sentinelas --compare`, depois que a Onda 00 entregar o script.

## Árvore de trabalho

O commit `8d6ec03` não contém o trabalho de modelagem de 15–16/12, que segue sem commit na árvore:
- grade em colmeia (v23);
- aros fundidos (v24);
- para-choques cavados (v25);
- física pausada.

A árvore também tem mudanças de outras frentes (jogo C++, remoção do `rust-game-kit`). O orquestrador faz commits só com os arquivos de cada iteração.
