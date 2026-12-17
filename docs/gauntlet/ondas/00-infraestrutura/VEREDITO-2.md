# Veredito — Onda 00, iteração 2
Juiz: opus-5.5 (instância nova) · Data: 2026-12-17 · Commit avaliado: 3036b23+arvore (a iteração 2 não tem commit; base da iteração `27859f9`. Julguei só os arquivos da onda: `tools/capture/*.ts`, `scripts/capture-session.mjs`, `scripts/gauntlet-capture.mjs`, `scripts/gauntlet-matrices.mjs`, `tests/capture-*.test.ts`, `tsconfig.json`, `docs/gauntlet/README.md`, `docs/gauntlet/BLOQUEIOS.md`, ROADMAP e CHANGELOG)

A onda é infraestrutura. Pelo PLANO, só os critérios 12 e 13 se aplicam. Todas as capturas citadas são minhas, em `captures/juiz-00-2/` (fora do git).

## Portões

| Portão | Resultado | Evidência |
| --- | --- | --- |
| `npx tsc --noEmit` | Passa (exit 0). `tools/capture/*.ts` e os três `.mjs` entram no programa (`--listFiles`). | `captures/juiz-00-2/tsc.txt` |
| `npm run build` | Passa (exit 0) | `captures/juiz-00-2/build.txt` |
| Testes de captura | 31/31 passam (8 suítes) | `npx tsx --import ./tests/setup-solid-kernel.ts --test tests/capture-*.test.ts` → `captures/juiz-00-2/capture-tests.txt` |
| `npm test` completo | 1264 testes: 1261 passam, 3 falham, em 8 min 2 s. As 3 falhas são as de física conhecidas e pausadas: 2 de drift em `drive-physics` e a âncora `dossie` em `physics-powertrain`. Nenhuma falha nova. Arquitetura e determinismo verdes. | `captures/juiz-00-2/npmtest.txt` |
| Normas do AGENTS (`any`, `@ts-ignore`, dependência) | Passa com ressalva: nenhum `any` escrito, nenhum `@ts-ignore`, nenhuma dependência nova. Mas o `allowJs` deixa os parâmetros das funções importadas dos `.mjs` como `any` implícito nos testes (N2). | Sonda temporária em `tests/` (apagada logo depois): `Parameters<typeof applyCommandLinePatch>[0] = 42` e `shotName(Symbol())` compilam. |
| `sentinelas --compare`, 2 rodadas limpas | Passa: 36/36 ok, 0 acima, 0 pixel mudado em todas, 122 s e 131 s | `captures/juiz-00-2/sent-compare1/report.json`, `sent-compare2/report.json` |
| Mudança plantada do PLANO (`palette=custom` + `primaryColor`) | 36/36 acima, exit 1 (7137 a 145999 px) | `captures/juiz-00-2/plant-plano/report.json` |
| `--matrix onda` (PLANO) | 4/4 ok, folha de 85 KB | `captures/juiz-00-2/onda/` |
| Capturas sem erro de console | Passa nas 36 × 6 + 4 + 17 tomadas que rodei | Relatórios acima |
| Afirmações do RELATORIO | Passa com ressalva: os números de O2 batem com os meus ao pixel (espelho 111–1112 px, maçaneta 30–329 px). A frase "apaga o perfil temporário" é falsa (N1); está descrita como mudança de código, e o RELATORIO pôs os perfis que sobraram em "não verificado", então não apliquei o teto de portão. A falsidade conta como defeito. | `captures/juiz-00-2/perfis-sobrando.txt` |

## Notas por critério

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
| --- | --- | --- | --- | --- |
| 12 | Engenharia e desempenho | 8 | **Corrigido de verdade:** O1 (a vista `interior` abre a porta do motorista nos 11 presets da matriz global e nos 3 estilos); O2 (espelho +10 mm e maçaneta +5 mm reprovam 36/36; duas rodadas limpas dão 0); O6 (`tools/` no `tsc`); O7 (12 testes de CLI e matrizes, com sucesso e erro); O8 (sufixo de hash, base das sentinelas intacta); O9 em parte (SIGINT e SIGTERM matam o Chrome filho, com teste). **Ainda falta:** o perfil temporário sobra a cada sinal (N1); `any` implícito pelo `allowJs` (N2); mudança real de 5 a 10 px passa como "ok" sem aviso, mesmo com ruído 0 (N3); nenhum teste da regra da porta da vista `interior` (N4); O3 sem teste de paridade e o +16 do hot-hatch sem causa medida (O3r). | `captures/juiz-00-2/o1/contato/*`, `plant-*/report.json`, `perfis-sobrando.txt` |
| 13 | Documentação e retomada | 7 | O README do gauntlet ficou bom: `--base`, limite com a calibração medida, nomes com hash, zebra, vista `interior` e a seção página × Node. ROADMAP (F0 marcada) e CHANGELOG têm entrada. A Q1 do BLOQUEIOS tem contexto, opções e recomendação. **Mas:** README e CHANGELOG afirmam que Ctrl+C e SIGTERM apagam o perfil, e o README diz que há teste disso; os dois são falsos (N1). O ESTADO diz "Bloqueios abertos: nenhum" e espera 1249 testes (N7). As folhas versionadas em `contato/` ainda são da iteração 1, com a porta fechada na vista `interior` (N7). | `docs/gauntlet/README.md`, `CHANGELOG.md`, `docs/gauntlet/ESTADO.md`, `docs/gauntlet/ondas/00-infraestrutura/contato/` |

Média ponderada: (8 × 5 + 7 × 3) / 8 = 7,625 · Teto pior critério: 8 · Teto defeitos: 9 (N1 é médio) · **Nota final: 7,6**

## Situação dos defeitos do VEREDITO-1

| ID | Situação | Como conferi |
| --- | --- | --- |
| O1 | **Fechado** | 11 presets em `interior` `realistic-pbr`, hot-hatch nos 3 estilos, sedan em LOD 2 e `open=1`: porta do motorista aberta e banco visível em todos. A `cabin` segue fechada, como documentado. Todos os presets do catálogo têm `door.front.left` (conferi os 29 no Node). |
| O2 | **Fechado**, com resíduo leve (N3) | Espelho +10 mm: 36/36 acima (111–1112 px). Maçaneta +5 mm: 36/36 (30–329 px). Duas rodadas limpas: 0 px. Com maçaneta +2 mm: 33/36 acima, e 3 tomadas da picape mudaram 5, 6 e 10 px e saíram "ok". |
| O3 | **Rebaixado para leve (O3r)** | Confirmei a causa num ponto: `Math.sin(189·0,37)` dá `…665` no Node v26.15.0 e `…664` no Chrome 159. A investigação e a Q1 do BLOQUEIOS bastam para a onda seguir: a base visual é da página, e isso está documentado. Resta: o +16 do hot-hatch sem decomposição, e nada avisa quando a página e o Node divergem. |
| O4 | **Fechado** | ROADMAP F0 marcada; CHANGELOG com entrada da iteração 2. |
| O5 | **Fechado** | README e teste (`--base-dir` recusado). |
| O6 | **Fechado**, com efeito colateral (N2) | `tsc --listFiles` lista `tools/capture/*.ts`. |
| O7 | **Fechado** | `tests/capture-cli.test.ts`: 12 testes, cobrindo erro e sucesso. |
| O8 | **Fechado** | A close-up do PLANO virou `…_closeup_ea0879`. Os nomes das sentinelas não mudaram (o `--compare` achou as 36 bases). |
| O9 | **Parcial** (N1, N5) | Os sinais matam o Chrome. O perfil não é apagado. O zebra a 12° ainda tem moiré nos arcos de roda. |

## Defeitos

| ID | Severidade | Local | Descrição | Evidência | Correção esperada |
| --- | --- | --- | --- | --- | --- |
| N1 | Médio | `scripts/capture-session.mjs` (`killChromeOnExit`); `docs/gauntlet/README.md` ("Ctrl+C / SIGTERM"); `CHANGELOG.md`; RELATORIO-2 §1 e §4 | O `rmSync` roda logo depois de `chrome.kill()`, que só manda o sinal. O Chrome ainda está escrevendo e recria o perfil, que sobra em `/tmp/vc-capture-*`. README e CHANGELOG dizem que o perfil é apagado, e o README diz que há teste. O teste só confere que o Chrome morre. O RELATORIO §4 atribui os perfis que sobraram a "execuções anteriores, não deste trabalho": cada rodada do próprio teste de sinal deixa 2. | Com `/tmp` limpo: 0 perfis antes e 2 depois de `npx tsx --test tests/capture-session-signal.test.ts` (repeti duas vezes; `captures/juiz-00-2/perfis-sobrando.txt`). O comentário `shortcut:` no código já admite a sobra. | Esperar o `exit` do Chrome (ou `SIGKILL` + `rmSync` com `maxRetries`, como faz o `close()`) antes de sair, e acrescentar ao teste a asserção de que o perfil não existe mais. Ou então corrigir o README e o CHANGELOG para dizer que o perfil sobra. |
| N2 | Leve | `tsconfig.json` (`allowJs`); `tests/capture-cli.test.ts` | Sem `checkJs`, os parâmetros das funções exportadas dos `.mjs` viram `any` implícito. O teste passa `unknown[]` para `applyCommandLinePatch` sem checagem, e um `42` também compilaria. Fura o `strict` que o AGENTS.md exige. O RELATORIO admite. | Sonda temporária: `const x: Parameters<typeof applyCommandLinePatch>[0] = 42` compila | Tipos em JSDoc com `// @ts-check` nos dois `.mjs`, um `.d.ts` ao lado, ou converter para `.ts` rodado com `tsx`. |
| N3 | Leve | `tools/capture/image-difference.ts`; `summarize` em `gauntlet-capture.mjs` | Com ruído medido 0, todo pixel mudado é mudança real. O limite de 12 px deixa passar maçaneta +2 mm em 3 tomadas (5, 6 e 10 px), e o resumo diz "ok 3", sem contar "mudou abaixo do limite". O VEREDITO-1 pediu um limite pelo ruído ou essa contagem à parte; veio só a calibração. | `captures/juiz-00-2/plant-handle2/report.json` | Contar `mudouAbaixoDoLimite` no resumo, com painel de diferença, ou derrubar o limite para o ruído medido, mantendo a nota no README sobre outra máquina. |
| N4 | Leve | `tools/capture/capture.ts:44-47` | Não há teste da regra "`interior` abre `door.front.left`; `open=<pivô>` abre só o pivô; `cabin` fechada", pedido na correção de O1. A regra é uma expressão dentro da página. | `tests/` não cobre `openOnly` | Extrair a escolha dos pivôs para uma função pura em `tools/capture/` e testar os quatro casos. |
| N5 | Leve | `tools/capture/zebra.ts` (`STRIPE_DEGREES = 12`) | O moiré caiu, mas continua nos arcos de roda e nas bordas do para-lama (sedan `side`, hot-hatch `three-quarter`). As portas do sedan e o capô do hot-hatch ficam com uma ou duas faixas, então leem pouca continuidade em superfície quase plana. O RELATORIO admite a troca. | `captures/juiz-00-2/onda/sedan-familiar_side_realistic-pbr_zebra.jpg`, `hot-hatch_three-quarter_realistic-pbr_zebra.jpg` | Supersample (renderizar em 2× e reduzir) só no zebra, para voltar a faixas mais estreitas sem moiré. |
| N6 | Leve | `tests/capture-session-signal.test.ts:22` | O comentário diz "read from /proc so no extra tool is needed", mas a função chama `pgrep`. | Código | Ler `/proc/<pid>/task/*/children` ou corrigir o comentário. |
| N7 | Leve | `docs/gauntlet/ESTADO.md`; `docs/gauntlet/ondas/00-infraestrutura/contato/`; README (O3) | O ESTADO diz "Bloqueios abertos: nenhum" (existe a Q1) e espera 1249 testes (são 1264); corrigir isso é do orquestrador. As 33 folhas versionadas em `contato/` são da iteração 1 e mostram a vista `interior` com a porta fechada, e a matriz `global` não rodou de novo. O README cita `Math.sin(69.93)`, mas o valor medido é o de `189·0,37 = 69,92999…`: `Math.sin(69.93)` literal dá `…763` no Node. | Arquivos citados; `node -e 'Math.sin(69.93)'` | Atualizar o ESTADO, rodar a `global` com `--contact-dir` para regravar `contato/` e corrigir o exemplo. |
| O3r | Leve | Página × Node | O +16 do hot-hatch (60389 na página, 60373 no Node; reproduzi o 60389) não foi decomposto. Nenhum mecanismo avisa quando a página diverge do Node. A decisão de fundo está na Q1, com o mantenedor. | `captures/juiz-00-2/sent-compare1/report.json` | Decompor o hot-hatch por peça como foi feito com o elétrico, e gravar no `report.json` a contagem do Node ao lado da da página, com aviso quando divergirem. |

Contagem: 0 bloqueantes, 0 graves, 1 médio, 7 leves.

## O que procurei e não encontrei

- Ruído entre rodadas: nenhum. 0 pixel diferente em 36/36, nas duas rodadas.
- Tomada com erro ou erro de console: nenhuma, em 6 × 36 + 4 + 17 tomadas.
- Folha acima de 400 KB: nenhuma. O máximo foi 124 KB.
- Regressão na base das sentinelas: nenhuma. Os nomes não mudaram e `docs/gauntlet/base/` não foi regravada.
- Preset sem `door.front.left`: nenhum, nos 29.
- Arquivo acima de 350 linhas: nenhum. O maior é `gauntlet-capture.mjs`, com 339.
- `any` escrito, `@ts-ignore` ou dependência nova: nenhum.
- Chrome meu deixado aberto: nenhum. Não mexi no Chrome `vc-drive-*` nem no outro headless que já estava aberto.

## Pedidos do mantenedor: atendidos / faltando

- **Atendidos:** matriz em CLI (sentinelas, global e onda); folhas rotuladas ≤ 400 KB; zebra; `--compare`/`--approve` com base versionada; métrica pura e testada, agora calibrada; mudança plantada do PLANO detectada em 36/36; vista `interior` mostrando a cabine; falha explícita com código ≠ 0.
- **Faltando:** nada bloqueante.

## Regressões em relação ao veredito anterior

- Nenhuma regressão funcional. A base das sentinelas segue idêntica.
- Efeitos novos introduzidos pela iteração: o `allowJs` (N2) e as afirmações falsas sobre o perfil (N1).
- A troca da zebra para 12° é um compromisso, não uma regressão (N5).

## Para chegar a 10

1. N1: apagar o perfil de verdade depois do sinal e testar isso, ou corrigir README e CHANGELOG.
2. N2: tipar os `.mjs` (JSDoc com `@ts-check`, `.d.ts` ou `.ts`) para os testes não receberem `any`.
3. N3: contar à parte as tomadas que mudaram abaixo do limite, ou baixar o limite para o ruído medido.
4. N4: teste da regra de pivôs da vista `interior`.
5. N5: zebra com supersample e faixas mais estreitas, sem moiré.
6. N6: corrigir o comentário do teste de sinal.
7. N7: ESTADO atualizado (Q1, 1264 testes), `global` rodada de novo com as folhas de `contato/` regravadas, e o exemplo de `Math.sin` corrigido.
8. O3r: decompor o +16 do hot-hatch e avisar no relatório quando a página e o Node divergirem.

## Não verificado por mim

- A matriz `global` (429 tomadas) não rodou nesta sessão: o dev server da porta 3020 caiu no meio do trabalho, sem ação minha (`captures/juiz-00-2/global.log`). A mudança da vista `interior` foi conferida na minha matriz `o1` (17 tomadas).
- A interrupção de uma execução real de `gauntlet-capture.mjs` com Ctrl+C. Conferi só o teste de sinal, que usa a mesma sessão.

## Validações humanas pendentes

- O ruído da captura em GPU real e em outro Chrome. Com o limite de 12 px, o ruído pode deixar de ser 0 e reprovar sem mudança real; o README manda medir de novo.
- A legibilidade do zebra a 12° para a análise de superfícies das próximas ondas.
