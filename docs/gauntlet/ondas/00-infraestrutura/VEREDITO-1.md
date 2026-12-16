# Veredito — Onda 00, iteração 1

Juiz: opus-5.5 (instância nova) · Data: 2026-12-16 · Commit avaliado: 35fecb0+arvore (a Onda 00 ainda não tem commit; julguei só os arquivos da onda: `tools/capture/*.ts`, `scripts/capture-session.mjs`, `scripts/gauntlet-capture.mjs`, `scripts/gauntlet-matrices.mjs`, `tests/capture-*.test.ts` e a seção Ferramentas de `docs/gauntlet/README.md`)

Este veredito tem duas partes:

1. **A onda** (infraestrutura). O PLANO diz que só os critérios 12 e 13 se aplicam. A nota final abaixo é a da onda.
2. **Auditoria de base** (item 6 do PLANO), no fim. É a nota de referência das próximas ondas e **não entra** na nota da onda.

Todas as capturas citadas são minhas, em `captures/juiz-00/` (fora do git). O log das etapas está em `captures/juiz-00/log.txt`.

## Portões

| Portão | Resultado | Evidência |
| --- | --- | --- |
| Testes novos | Passa: 16/16 | `npx tsx --import ./tests/setup-solid-kernel.ts --test tests/capture-*.test.ts` |
| `npx tsc --noEmit` | Passa (exit 0) | Observação: `tools/` e `scripts/` estão fora do `include` do tsconfig. Rodei um tsconfig próprio sobre `tools/capture/*.ts` no scratchpad: também exit 0. |
| `npm run build` | Passa (exit 0, 3,38 s) | Saída do Vite |
| `npm test` completo | 1249 testes: 1246 passam, 3 falham | As 3 falhas são as de física conhecidas e pausadas (2 de drift em `drive-physics`, 1 da âncora do dossiê em `physics-powertrain`). Nenhuma falha nova. Arquitetura e determinismo verdes. `captures/juiz-00/npmtest.txt` |
| Orçamento por LOD | Passa nos presets | `npx tsx scripts/measure.ts`: todos dentro de 80000/20000/10000 (maior LOD 0: hot-hatch 60373) |
| `sentinelas --compare` | Passa: 36/36 ok, 0 acima, diferença **exatamente 0** em todas, 243 s | `captures/juiz-00/sent-compare1/report.json`. As folhas têm os mesmos bytes das do RELATORIO. |
| Mudança plantada do PLANO (`{"base.primaryColor":"#d0021b"}`) | 12/36 acima, exit 1 | `captures/juiz-00/sent-plant-plano/`. Só SUV e picape mudam, porque as paletas nomeadas ignoram `primaryColor`. Reproduz o RELATORIO. A falha está no patch do PLANO, não na métrica. |
| Mudança plantada documentada (`palette=custom` + `primaryColor`) | 36/36 acima, exit 1 | `captures/juiz-00/sent-plant-readme/`. O painel de diferença mostra o vermelho com clareza. |
| `--matrix onda` | Passa: 4/4, 23 s | `captures/juiz-00/onda/` |
| `--matrix global` | Passa: 429/429, 0 erros, 1316 s; 33 folhas de 132 a 293 KB | `captures/juiz-00/global/report.json` |
| `--help` e erro de matriz | Passa | `--help` sai com 0. `--matrix foo` sai com 1 e mensagem clara. |

## Notas por critério (onda)

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
| --- | --- | --- | --- | --- |
| 12 | Engenharia | 6 | **O que funciona:** a matriz roda, é determinística (ruído 0 em duas execuções), as folhas ficam dentro do limite, o zebra funciona e o código de saída reflete erro. A métrica é pura e testada. **O que falta:** (a) a vista `interior` nunca abre a porta (O1), então 33 tomadas da matriz global não servem ao critério 9; (b) o limite da métrica não foi calibrado contra o ruído medido, que é 0, e deixa passar mudanças geométricas reais (O2); (c) a página gera geometria diferente do Node em 2 de 6 sentinelas, sem investigação (O3); (d) a CLI e `gauntlet-matrices.mjs` não têm testes, e `tools/` fica fora do typecheck do portão. | `tools/capture/capture.ts:45`, `captures/juiz-00/global/*_interior_*.jpg`, `captures/juiz-00/sent-plant-mirror10/report.json`, `sent-plant-handle5/report.json` |
| 13 | Documentação | 6 | A seção Ferramentas do README do gauntlet é útil: comandos, limites, zebra e o patch que de fato detecta. O RELATORIO é honesto sobre o que não investigou. Mas o README documenta `--base <pasta>`, quando `--base` é a URL do servidor e a pasta da base é fixa (O5). ROADMAP e CHANGELOG não registram a onda, e o AGENTS exige isso no mesmo trabalho (O4). | `docs/gauntlet/README.md` (Ferramentas), `scripts/gauntlet-capture.mjs`, `ROADMAP.md` (F0 "Regressão visual automatizada" ainda desmarcada), `CHANGELOG.md` |

Média ponderada: 6,0 · Teto pior critério: 7 · Teto defeitos: 7 (O1 é grave) · **Nota final: 6,0**

## Defeitos (onda)

| ID | Severidade | Local | Descrição | Evidência | Correção esperada |
| --- | --- | --- | --- | --- | --- |
| O1 | Grave | `tools/capture/capture.ts:43-45`, `openPanels` | Com `open=0`, `openOnly` vale `'0'`, não `null`. Aí `openPanels` pula todo pivô (`pivot.id !== openOnly`). A vista `interior`, que devia olhar pela porta do motorista aberta, mostra a porta **fechada** vista de fora. As 33 tomadas `interior` da matriz global ficam inúteis. O defeito já existia no HEAD, mas a onda adotou essa vista como obrigatória (PLANO, linha 26) sem conferir. | `captures/juiz-00/global/base_interior_realistic-pbr.jpg` e as demais `*_interior_*` | `openOnly = open ? (openParam === '1' ? null : openParam) : null`, ou a vista `interior` abrir explicitamente a porta do motorista. Mais um teste que confirme que a vista `interior` mostra a cabine. |
| O2 | Médio | `tools/capture/image-difference.ts` (limites de 0,2 % e média 0,5) | O ruído medido é 0, mas o limite deixa passar mudanças reais. Retrovisor +10 mm: 36/36 tomadas mudaram, máximo 0,185 %, todas "ok". Maçaneta +5 mm: 36/36 mudaram, máximo 0,055 %, todas "ok". O resumo diz "0 acima": um juiz que leia só o resumo não vê que o carro mudou. Isso importa já na Onda 02 (retrovisores). | `captures/juiz-00/sent-plant-mirror10/report.json`, `sent-plant-handle5/report.json` | Calibrar o limite pelo ruído medido (por exemplo, qualquer pixel mudado quando o ruído é 0), ou contar à parte as tomadas "mudou abaixo do limite" no resumo e gerar painel de diferença para elas. |
| O3 | Médio | Página de captura × Node | Contagem de triângulos diferente entre a página e o Node: hot-hatch 60389 × 60373 (+16), elétrico-urbano stylized-hq 43795 × 43840 (−45). Nos outros 4 presets é igual. O RELATORIO registrou e não investigou. A base aprovada pode não ser o que os testes geram. | `captures/juiz-00/sent-compare1/report.json` × `scripts/measure.ts` | Achar a causa (caminho de geração, estilo aplicado, Manifold no navegador) e pôr um teste de paridade de triângulos por preset. |
| O4 | Médio | `ROADMAP.md`, `CHANGELOG.md` | A onda entrega a regressão visual, mas F0 "Regressão visual automatizada" segue desmarcada e o CHANGELOG não tem entrada. | `ROADMAP.md`, `CHANGELOG.md` | Atualizar os dois com os comandos e resultados medidos. |
| O5 | Leve | `docs/gauntlet/README.md` (Ferramentas) | Documenta `[--base <pasta>]`. No script, `--base` é a URL do dev server (padrão `http://127.0.0.1:3020`), e a pasta da base é fixa em `docs/gauntlet/base/<rótulo>/`. | `scripts/gauntlet-capture.mjs` | Corrigir o texto, ou separar `--server` de `--base-dir`. |
| O6 | Leve | `tsconfig.json` | `tools/` e `scripts/` ficam fora do `include`: `capture.ts`, `capture-tools.ts` e `zebra.ts` não são checados pelo portão `tsc`. Hoje compilam (conferi à parte). | tsconfig do scratchpad, exit 0 | Incluir `tools/` num tsconfig checado pelo `npm test` ou pelo build. |
| O7 | Leve | `scripts/gauntlet-matrices.mjs`, `scripts/gauntlet-capture.mjs` | Sem testes de sucesso e de erro: parse do bloco `gauntlet-matrix`, chaves inválidas, código de saída. | `tests/` só cobre diferença e folha | Testes curtos de `parseWaveMatrix` e das matrizes nomeadas (contagens 36 e 429). |
| O8 | Leve | `gauntlet-capture.mjs` (nome da tomada) | O nome não inclui `eye`/`at` nem `patch`: duas tomadas que só diferem nisso colidem e dão erro. | Código de `shotName` | Acrescentar um sufixo curto (hash) quando houver `eye`/`at`/`patch`. |
| O9 | Leve | Zebra; interrupção | Moiré denso em curvatura alta (lanternas, bordas). Interrupção com Ctrl+C e `kill` não testada (o RELATORIO admite). | `captures/juiz-00/onda/car.hot-hatch_three-quarter_realistic-pbr_zebra.jpg` | Listras mais largas, ou supersample só no zebra. Testar SIGINT com o Chrome filho. |

**Sobre a mudança plantada do PLANO:** o patch do PLANO não tem efeito em paletas nomeadas, então 12/36 é o resultado certo da métrica. O implementador documentou um patch que detecta 36/36, e eu reproduzi as duas contagens. Não conto isso contra a onda. Mas a meta "todas acima" do PLANO congelado só fecha com o patch corrigido: **o mantenedor precisa ajustar o PLANO** (o juiz não edita).

## O que procurei e não encontrei

- Erro de console ou tomada com erro nas 429 + 36 + 4 tomadas: nenhum.
- Folha acima de 400 KB: nenhuma (máximo 293 KB).
- Ruído entre execuções: nenhum (0 pixel diferente em 36/36).
- `any` ou `@ts-ignore` nos arquivos novos: nenhum.
- Arquivo acima de 350 linhas (CLEAN_CODE): nenhum (o maior tem 335).
- Dependência nova: nenhuma.

## Pedidos do mantenedor: atendidos / faltando

- **Atendidos:** matriz em CLI com sentinelas, global e onda; folhas de contato rotuladas ≤ 400 KB; zebra; `--compare`/`--approve` com base versionada; métrica pura e testada; carga do Manifold na página; falha explícita com código ≠ 0.
- **Faltando ou parcial:** a vista `interior` não mostra o interior (O1). "Com a mudança plantada, todas acima" só vale com o patch corrigido (ver acima).

## Regressões em relação ao veredito anterior

Primeiro veredito desta onda: não se aplica.

## Para chegar a 10

1. Corrigir O1 e conferir uma folha `interior` com a porta aberta.
2. Calibrar o limite da métrica (O2), provando com retrovisor +10 mm e maçaneta +5 mm detectados, sem falso positivo em `--compare` repetido.
3. Explicar e fechar a diferença página × Node (O3), com teste de paridade.
4. ROADMAP e CHANGELOG (O4), o README de `--base` (O5), `tools/` no typecheck (O6) e testes da CLI e das matrizes (O7).
5. Itens leves O8 e O9.

## Validações humanas pendentes

- Ruído da captura em GPU real (só medi SwiftShader).
- Se as estrias escuras na lateral da picape e as "veias" na pintura do hot-hatch são reflexo do estúdio ou defeito de textura/normal (SwiftShader pode afetar).
- Experiência do estúdio (critério 11, na auditoria abaixo): não abri a UI interativa. Nesta sessão só rodei capturas, uma por vez.

---

# Auditoria de base

Estado atual do carro nos 13 critérios. É a nota de referência para "sem regressão" das próximas ondas. Fontes: as 33 folhas em `docs/gauntlet/ondas/00-infraestrutura/contato/`; minha matriz global (`captures/juiz-00/global/`); sentinelas e zebra; `scripts/measure.ts`; e uma varredura minha de **500 receitas aleatórias × 3 LODs × 3 estilos** (4500 gerações, 381 s): `captures/juiz-00/random500.json`, `random500log.txt`.

## Notas por critério (base)

| # | Critério | Peso | Nota | Justificativa | Evidência |
| --- | --- | --- | --- | --- | --- |
| 1 | Silhueta e proporção | 10 | 4 | Nas vistas `front` e `back` de quase todos os presets, a estufa é quase tão larga quanto a carroceria, com pilares quase verticais e sem tumblehome: leitura de caixa ou van. O nariz do hot-hatch é bulboso, "sabonete". Avisos de proporção em mini-clássico, ka-clássico, peugeot-206 e mini-moderno. | Folhas `global_*` (front/back), `global_hot-hatch_folha1.jpg` |
| 2 | Superfícies e continuidade | 12 | 4 | O zebra da lateral do sedan mostra descontinuidades triangulares na parte baixa das portas e quebras no para-lama traseiro. O capô do hot-hatch tem coroa ondulada, de manchas largas e irregulares. Longe de classe A. | `captures/juiz-00/onda/*zebra*.jpg` |
| 3 | Encaixe e montagem | 10 | 5 | Aerofólio do hot-hatch flutuando em hastes. Lábio dianteiro do tuner mais largo que a carroceria. Vidro traseiro recuado como "quadro" (SUV, perua, hot-hatch, tuner). Placa preta no teto do elétrico parece uma tampa. Motor do capô aberto é uma caixa branca. | Folhas de sentinelas e global (rear-three-quarter, pose aberta) |
| 4 | Fidelidade às referências | 10 | 4 | Retrovisores-bloco "de brinquedo" em todos os presets (pedido 4.1 do PEDIDOS). Fusca não lê como Fusca; tuner-rx7 não lê como RX-7; SUV lê como perua baixa; picape tem altura de sedã. | Folhas `global_fusca_*`, `global_tuner-rx7_*`, `global_suv-urbano_*`, `global_picape-cabine-dupla_*` |
| 5 | Materiais | 10 | 5 | Pintura e vidro leem bem no realistic-pbr. Mas há linhas finas tipo veias ou rachaduras na pintura em close (traseira do hot-hatch, coluna C do SUV), reflexo ruidoso no cromado traseiro do cupê e estrias escuras na lateral da picape (validação humana). | `captures/juiz-00/onda/car.hot-hatch_rear-three-quarter_*` (close) |
| 6 | Coerência entre estilos | 7 | 5 | stylized-hq e realistic-pbr são coerentes. No retro-ps1: linhas brancas na porta do hot-hatch (em todos os LODs) e retângulo branco com traços pretos na traseira do Fusca. | Folhas `global_*` coluna retro-ps1 |
| 7 | Proceduralidade e robustez | 8 | 6 | 500 receitas aleatórias: 0 exceções. Mas: 1 erro `GEOM_WINDING_MISMATCH` (seed `juiz-316`, LOD 0, retro-ps1, `parts.lights.taillamp.bezel`, 4 faces invertidas); 9 receitas estouram o orçamento de LOD 1 em realistic-pbr (20031 a 21157 > 20000; seeds juiz-73, 84, 115, 201, 203, 240, 256, 407, 428). Avisos frequentes: choque suspensão × caixa de roda 1503, proporção altura/pneu 1575, entre-eixos 819. O teste do repo cobre só 30 receitas. | `captures/juiz-00/random500log.txt` |
| 8 | Personalização | 8 | 5 | Há muitos parâmetros finos (retrovisor e maçaneta em mm, conferidos no Node: a geometria muda). Mas a grade hexagonal com emblema se repete em muitos presets: as variantes ficam pouco distintas. | Folhas front de vários presets; `scratchpad/mirrordiag.mts` |
| 9 | Interior e cabine | 6 | 3 | Painel chapado sem quadro de instrumentos; bancos-bloco vistos pelo vidro (sedan, cupê); o elétrico tem alavanca de câmbio manual igual à da combustão. A vista `interior` não pôde ser avaliada (O1). | Folhas `*_cabin_*`; `captures/juiz-00/global/*_interior_*` |
| 10 | Mecânica e pivôs | 5 | 5 | Pivôs abrem nas poses abertas sem erro. Mas o motor sob o capô é placeholder e o capô dianteiro do Fusca abre sobre uma caixa preta. | Folhas de pose aberta |
| 11 | Experiência do estúdio | 6 | 5 (provisória) | Não abri a UI interativa nesta sessão (uma sessão de navegador por vez, ocupada pelas capturas). A nota repete o estado do ROADMAP e precisa de validação. | — |
| 12 | Engenharia | 5 | 7 | `tsc`, build e 1246/1249 testes verdes. Determinismo verde. Orçamentos respeitados nos presets. Os pontos fracos são os da onda (O1 a O3) e as 3 falhas de física pausadas. | Portões acima |
| 13 | Documentação | 3 | 6 | O ROADMAP lista com honestidade as pendências conhecidas. Faltam as entradas da Onda 00, e há o erro de `--base` no README. | `ROADMAP.md`, `docs/gauntlet/README.md` |

Média ponderada: 4,77 · Teto pior critério: 4 (critério 9 = 3) · Teto defeitos: 7 · **Nota de base: 4,0**

## Defeitos de base

Os graves viram candidatos a "ondas de base".

| ID | Severidade | Local | Descrição | Evidência | Correção esperada |
| --- | --- | --- | --- | --- | --- |
| B1 | Grave | Estufa, todos os presets, vistas front/back | Estufa sem tumblehome, quase tão larga quanto a carroceria, pilares quase verticais. Leitura de caixa ou van. | Folhas `global_*` front/back | Estreitar a estufa no teto (tumblehome por blueprint), inclinar os pilares e curvar o vidro lateral. Conferir contra a foto de referência de cada preset. |
| B2 | Grave | Retrovisores, todos os presets | Bloco em haste fina, "de brinquedo" (pedido 4.1 do PEDIDOS). | Folhas three-quarter; close-ups | Remodelar a carcaça (gota, base na janela ou na porta) e criar variantes distintas. É a Onda 02. |
| B3 | Grave | Cabine, todos os presets | Painel chapado sem quadro de instrumentos; bancos-bloco visíveis pelo vidro na vista principal; o elétrico usa alavanca de câmbio manual. | Folhas `*_cabin_*`, three-quarter do sedan e do cupê | Anatomia de painel (quadro, saídas de ar, console), bancos com encosto e assento modelados, seletor elétrico diferente. Depende de O1 para conferir. |
| B4 | Grave | Fidelidade: fusca, tuner-rx7, suv-urbano, picape-cabine-dupla | O Fusca não lê como Fusca (frente com grade e placa, traseira chapada). O tuner não lembra RX-7. O SUV parece perua baixa. A picape tem altura de sedã. O Fusca já é conhecido como "Em calibração". | Folhas `global_fusca_*`, `global_tuner-rx7_*`, `global_suv-urbano_*`, `global_picape-cabine-dupla_*` | Blueprint por preset com medidas de referência citadas (altura, vão livre, capô, pop-up do RX-7, para-lamas do Fusca). |
| B5 | Grave | Superfícies: sedan lateral, capô do hot-hatch | Zebra mostra facetas triangulares e dobras nas portas baixas e no para-lama traseiro do sedan, e coroa ondulada no capô do hot-hatch. | `captures/juiz-00/onda/*zebra*.jpg` | Suavizar a malha da lataria (normais contínuas, subdivisão ou sweep com mais seções) até as listras do zebra correrem contínuas. |
| B6 | Grave | Vidro traseiro: SUV, perua, hot-hatch, tuner | Vidro recuado como "quadro" ou "concha" emoldurada, visível na rear-three-quarter (vista principal das sentinelas). | Sentinelas rear-three-quarter | Vidro rente à superfície, com moldura fina e curvatura que acompanha a tampa. |
| B7 | Grave | hot-hatch three-quarter | Nariz bulboso ("sabonete") e aerofólio flutuando em hastes: leitura de brinquedo na vista principal. | `global_hot-hatch_folha1.jpg` | Frente com plano de capô e arestas definidas; aerofólio apoiado na tampa ou com suportes de verdade. |
| B8 | Médio | Pose aberta: hot-hatch, sedan, base, picape, fusca | Motor é uma caixa branca de placeholder; o capô do Fusca abre sobre uma caixa preta. | Folhas de pose aberta | Bloco de motor mínimo com tampa, coletor e reservatórios, ou cobertura plástica crível. |
| B9 | Médio | retro-ps1: hot-hatch, fusca | Linhas brancas na porta do hot-hatch (todos os LODs) e retângulo branco com traços pretos na traseira do Fusca. | Folhas, coluna retro-ps1 | Achar a origem (atlas ou UV do estilo) e corrigir. |
| B10 | Médio | Pintura em close: hot-hatch traseiro, coluna C do SUV | Linhas finas tipo veias ou rachaduras. | Close-up da matriz `onda` | Conferir o normal map ou o bake da pintura (validação humana em GPU real). |
| B11 | Médio | Robustez aleatória | 1 `GEOM_WINDING_MISMATCH` (juiz-316, LOD 0, retro-ps1, bezel da lanterna) e 9 receitas acima de 20000 triângulos em LOD 1 realistic-pbr. | `captures/juiz-00/random500log.txt` | Corrigir o winding do bezel. Limitar a densidade do LOD 1 ou subir o orçamento por ADR. Ampliar o teste de receitas aleatórias. |
| B12 | Médio | Grade dianteira, vários presets | Mesma grade hexagonal com emblema em muitos presets: pouca distinção. | Folhas front | Variar a grade por preset e por estilo de época. |
| B13 | Médio | eletrico-urbano | Placa preta no teto sobressai como uma tampa. | Folhas `global_eletrico-urbano_*` | Integrar como teto de vidro ou painel rente. |
| B14 | Médio | tuner-rx7, conversível | Lábio dianteiro mais largo que a carroceria; moldura do para-brisa do conversível fina e pouco crível. | Folhas do tuner e do conversível | Prender o lábio dentro da largura do para-choque; engrossar a moldura com perfil de coluna A. |
| B15 | Médio | Sedan (porta-malas), hot-hatch LOD 2 | Tampa do porta-malas parece uma caixa; roda poligonal no LOD 2. | Folhas do sedan e do hot-hatch LOD 2 | Tampa com curvatura e vinco; mais lados no aro em LOD 2, dentro do orçamento. |
| B16 | Leve | Cupê (cromado traseiro), picape (lateral) | Reflexo ruidoso no cromado; estrias escuras na pintura (talvez reflexo do estúdio). | Folhas do cupê e da picape | Validação humana; depois ajustar a rugosidade ou o mapa. |
| B17 | Leve | Diagnósticos de presets | Avisos de proporção (mini-clássico, ka-clássico, peugeot-206, mini-moderno) e de CD (fórmula 1, pioneiro-1900). O retro-ps1 tem exceção declarada. | `scratchpad/presetdiag.mts` | Calibrar ou declarar a exceção em cada preset. |

Contagem: 0 bloqueantes, 7 graves (B1 a B7), 8 médios (B8 a B15), 2 leves (B16, B17).

### Ondas de base sugeridas (dos graves)

1. Estufa e tumblehome (B1, B6): afeta todos os presets e a vista principal.
2. Retrovisores (B2): já é a Onda 02.
3. Superfícies classe A com zebra (B5, B7).
4. Cabine (B3), depois de O1.
5. Fidelidade por preset (B4).
