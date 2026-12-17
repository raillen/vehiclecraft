# RELATORIO — J01 Pesquisa, iteração 6

Escrito pelo pesquisador (Sonnet 5.5, subagente), a pedido da thread orquestradora. Não há código nesta onda. Nada foi medido por mim no jogo: o que consta como "medido" é **leitura dos JSON da J00.1** (`docs/gauntlet/jogo/base/benchmark/`), **leitura de código** (`benchmark-measure.cpp`, `benchmark.cpp`) ou **saída de comando** rodado nesta iteração. Sem fonte externa nova, sem GPL, sem código copiado.

## 1. Base e HEAD

- HEAD no início: `38fc7e8` ("docs(gauntlet-jogo): J01.6 L5 liga Lacunas do ORCAMENTO.md ao B-03…"), sobre `0db8cea` (veredito da iteração 5, nota 9,0). O trabalho é a lista "Para chegar a 10" do `VEREDITO-5.md`, itens 1 a 4.
- Escrevi só em `docs/research/jogo/ORCAMENTO.md`, `docs/research/jogo/referencias-visuais.md` e neste arquivo. Não fiz commit. O `git status` tem outras modificações em `src/` e arquivos não rastreados: **não são desta iteração**.
- **Privacidade:** nenhuma busca nem requisição externa; só leitura local.

## 2. Defeitos do veredito anterior (VEREDITO-5, nota 9,0)

| ID | Situação | Evidência |
| --- | --- | --- |
| **L1** | **Corrigido** | `grep -rn 'hardware-2014\.md' docs/research/jogo/` achou três referências de linha velhas, todas em `referencias-visuais.md`: `:109`, `:115`, `:116`. Agora citam seção, nome da linha da tabela e número atual: `:109` → `§1, linhas "Radeon HD 7850" e "Radeon R7 265", :26-27` (a conta compara as duas placas); `:115` → `§1, linhas "Radeon HD 7850" e "Radeon R7 265" (:26-27, 1 024 : 64 : 32)`; `:116` → `§1, linha "Radeon R7 265", :27` (1 843,2 GFLOPS). Conferido com `nl -ba hardware-2014.md`: `:26` = Radeon HD 7850, `:27` = Radeon R7 265, `:25` = GTX 750 Ti, `:60` = requisito de Vulkan do Filament 1.82. As outras referências a `hardware-2014.md` no dossiê (`ORCAMENTO.md:18`, `:22`, `:44`, `:45`, `:80`, `:244`, `:248`, `:366`; `filament-hardware-fraco.md:53`; `referencias-visuais.md:25`, `:113`, `:117`, `:179`) citam só a seção (§1, §2, §4) e não têm número de linha: nada a corrigir |
| **L2** | **Corrigido, com um número diferente do pedido** | `referencias-visuais.md:180`, fim da célula `google/filament`: as duas contagens agora estão separadas. (1) O `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md \| sort -u` devolve hoje **23** entradas, não 20: **19** do Filament em **7** arquivos (`Renderer.h`, `LightManager.h`, `Options.h`, `View.h`, `RenderableManager.h`, `OpenGLDriver.cpp`, `IndirectLight.h`) e **4** do jogo (`benchmark-measure.cpp:48-50`, `benchmark-measure.cpp:151`, `benchmark.cpp:65`, `render-engine.cpp:472`); ele **não pega** `RELEASE_NOTES.md`. (2) `RELEASE_NOTES.md:1027` entra à parte (`grep -o 'RELEASE_NOTES\.md:[0-9]*' ORCAMENTO.md` → só `:1027`): **20** citações distintas do Filament em **8** arquivos. **Divergência registrada:** a expectativa era 20 = 19 + 1. As 3 entradas a mais do jogo vieram depois: `render-engine.cpp:472` da linha do B-03 (L5, `38fc7e8`) e `benchmark-measure.cpp:151` e `benchmark.cpp:65` da ressalva D-M4 que escrevi no L3. O texto da célula nomeia as 4 do jogo e diz de onde vieram, e a contagem do Filament (19 em 7 + `RELEASE_NOTES.md`) não mudou |
| **L3** | **Corrigido** | `ORCAMENTO.md:286` (D-M4) ganhou "Evidência indireta pelo campo `quadros`": `runBenchmarkLap` termina a volta pelo tempo de simulação (`benchmark-measure.cpp:151`); `measureFrame` faz 2 `stepOnce` (`:39-40`) antes de `beginFrame()`; `quadros` é `samples.frameCount` (`benchmark.cpp:65`), que só sobe depois de `beginFrame()` aceitar (`:67`); logo `quadros` = chamadas − descartados, e as chamadas são determinísticas. A tabela da seção 4 mostra `quadros` idêntico nas 5 repetições e entre OpenGL FL1 e Vulkan FL3. O texto diz **"inferir: 0 quadros descartados na J00.1"**, marca que é **inferência indireta, não contagem direta**, e mantém "p99 é limite inferior" para medições futuras até a J00 gravar os descartes. `:299` (§15.1) e `:348` (§15.3) remetem a essa inferência. Editei as três linhas no lugar, **sem inserir nem remover linha**: nenhuma linha do `ORCAMENTO.md` se deslocou (conferido na seção 3) |
| **L4** | **Corrigido** | A seção 3 abaixo dá as **duas colunas**, `grep -c` e `grep -ic`, e explica a diferença (10 contra 8 no `tecnicas-orcamento.md` é só maiúscula: o `grep -c` não conta "Hipótese"). O método do RELATORIO-5 (`-c`, sensível a maiúsculas) é o mesmo aqui, então 68/12/12/7/8 não mudou; o do RELATORIO-4 (`-ic`) dá 73/13/12/7/10 |
| **L5** | **Aplicado pelo orquestrador em `38fc7e8`** | `ORCAMENTO.md:361`, bullet "Regressão pós-`3d661ec` no `main` (B-03)" em "Lacunas", logo depois de "Medições" (`:360`). Só conferi que a linha existe e que ela acrescentou 1 linha ao arquivo (365 → 366) e 1 ao `grep` do L2 (`render-engine.cpp:472`). Não editei |

## 3. Comandos executados (saída real, rodados **depois da última edição**)

| Comando | Resultado |
| --- | --- |
| `nl -ba hardware-2014.md` (linhas 25-27, 60) | `:25` GTX 750 Ti · `:26` Radeon HD 7850 · `:27` Radeon R7 265 · `:60` requisito de Vulkan do Filament 1.82 |
| `grep -rn 'hardware-2014\.md' docs/research/jogo/` | 16 linhas; só `referencias-visuais.md:109`, `:115`, `:116` tinham número de linha (agora `:26-27`, `:26-27`, `:27`) |
| `python3 -I` sobre `repeticoes[].quadros` dos 6 JSON | tabela da seção 4: `len(set(quadros)) == 1` em **6 de 6** arquivos |
| `sed -n` / `nl -ba benchmark-measure.cpp` | `:39-40` dois `stepOnce`; `:48-50` `if (!renderEngine.beginFrame()) { return; }`; `:67` `samples.frameCount += 1;`; `:147-158` `runBenchmarkLap`, laço em `:151`. `benchmark.cpp:65`: `{"quadros", samples.frameCount}` |
| `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md \| sort -u \| wc -l` | **23** (19 Filament + 4 jogo) |
| `grep -o 'RELEASE_NOTES\.md:[0-9]*' ORCAMENTO.md \| sort -u` | `RELEASE_NOTES.md:1027` |
| `grep -n '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md \| wc -l` | **48** (eram 47 na iteração 5; a diferença é a linha do B-03, `ORCAMENTO.md:361`, que cita 1,5 ms e 2,12 ms) |
| `wc -l docs/research/jogo/*.md` | `filament-hardware-fraco.md` 226 · `hardware-2014.md` 119 · `ORCAMENTO.md` **366** · `referencias-visuais.md` 182 · `tecnicas-orcamento.md` 120 |

Contagens nos 5 arquivos de `docs/research/jogo/` (saídas de `wc -l`, `grep -c http`, `grep -c 'hipótese'` e `grep -ic 'hipótese'`):

| Arquivo | Linhas | `http` | "hipótese" `grep -c` (linhas, maiúsculas contam) | "hipótese" `grep -ic` (linhas, sem distinguir maiúsculas) |
| --- | --- | --- | --- | --- |
| `ORCAMENTO.md` | 366 | 2 | 68 | 73 |
| `hardware-2014.md` | 119 | 10 | 12 | 13 |
| `referencias-visuais.md` | 182 | 21 | 12 | 12 |
| `filament-hardware-fraco.md` (não tocado) | 226 | 5 | 7 | 7 |
| `tecnicas-orcamento.md` (não tocado) | 120 | 13 | **8** | **10** |

Por que há duas colunas (L4): `grep -c 'hipótese'` só conta o "h" minúsculo; `grep -ic` também conta "Hipótese" no começo de frase ou de célula. O `tecnicas-orcamento.md` não foi tocado e tem 8 linhas com minúscula e 10 com as duas formas; o RELATORIO-4 usava `-ic` (10) e o RELATORIO-5 passou a `-c` (8) sem avisar. Para comparar iterações, usar a mesma coluna: **o RELATORIO-5 e este relatório usam a primeira (`-c`)**; o RELATORIO-4, a segunda. Nesta iteração só as `-c` e `-ic` do `ORCAMENTO.md` não mudaram em relação ao RELATORIO-5 (68 e 73); as linhas "hipótese" das três edições da iteração 6 não acrescentaram nem tiraram ocorrência de "hipótese" (as três linhas do L3 citam "inferido" e "inferência", não "hipótese").

**Referências cruzadas depois da última edição:** nenhuma linha do `ORCAMENTO.md` se deslocou (`:286`, `:299`, `:348` e `:361` continuam sendo D-M4, `quadro_ms` p99 da §15.1, `quadro_ms` da §15.3 e o bullet do B-03; `:360` e `:362` seguem "Medições" e "H2"). Nenhum arquivo do dossiê cita linha do `ORCAMENTO.md` (`grep` por `ORCAMENTO.md:NN` em `docs/research/` não achou nada). As linhas de `referencias-visuais.md` (`:109`, `:115`, `:116`, `:180`) e de `hardware-2014.md` (`:26-27`, `:60`) citadas neste relatório foram conferidas com `sed -n` e `nl -ba` depois da última edição.

## 4. Evidência do campo `quadros` (L3)

Os JSON da J00.1 (`repeticoes[i].quadros`, 5 repetições por arquivo, lido com `python3 -I`):

| Arquivo | `quadros` nas 5 repetições | Idêntico nas 5 |
| --- | --- | --- |
| `min_opengl-fl1_1280x720_evo-sedan_arcade.json` | 2948 × 5 | sim |
| `high_vulkan-fl3_1920x1080_evo-sedan_arcade.json` | 2948 × 5 | sim |
| `min_opengl-fl1_1280x720_evo-sedan_simcade.json` | 2444 × 5 | sim |
| `high_vulkan-fl3_1920x1080_evo-sedan_simcade.json` | 2444 × 5 | sim |
| `min_opengl-fl1_1280x720_opala_arcade.json` | 3621 × 5 | sim |
| `min_opengl-fl1_1280x720_popular-classico_arcade.json` | 7213 × 5 | sim |

Os dois Vulkan são de outra resolução (1920×1080), mesmo carro e estilo: o valor igual ao do OpenGL 1280×720 reforça que o número de quadros vem do tempo de simulação e não do desempenho do backend. Limite do argumento: se todo backend e toda repetição descartassem **exatamente o mesmo número** de quadros, o campo igual não revelaria isso. O dossiê marca como "inferência indireta", e não como contagem.

## 5. Tabela de desempenho

Sem medição nova e sem mudança: os valores por cena, as medianas e os piores valores continuam os do RELATORIO-5 §4 (JSON da J00.1, RTX 3060, load 5,9–8,2, **não reproduzíveis**). O critério soberano (GPU de 2014) segue sem medição, hipótese H1.

## 6. Capturas

Não se aplica (onda de pesquisa, sem interface).

## 7. Números marcados como medido × hipótese

- **Medido (leitura nesta iteração):** `quadros` dos 6 JSON; linhas de `benchmark-measure.cpp` e `benchmark.cpp`; linhas de `hardware-2014.md`; contagens da seção 3.
- **Inferido (indireto):** "0 quadros descartados na J00.1" (`ORCAMENTO.md:286`, `:299`, `:348`). **Não é contagem direta.**
- **Hipótese de projeto (sem mudança):** p99 como regra, agregação 5 de 5, limite de GPU 1,5 ms, p95 ≤ 16,0 e p50 ≤ 14,0 de `quadro_ms`, H1, H2 (com faixa de fonte secundária), H3, H4, todos os limites de draws, triângulos, memória, materiais e CPU por categoria.

## 8. O que não foi verificado e por quê

- **Descartes de quadro continuam sem contagem direta.** Só a J00 pode gravá-los; até lá o p99 é limite inferior em medições futuras.
- **Nada novo foi medido no jogo.** Tempos da J00.1 não reproduzíveis; a medição do `main` pós-`3d661ec` (B-03) não foi reproduzida nem julgada por mim.
- **Itens estruturais do VEREDITO-5 (6 a 8) ficam para a J00:** cena completa, controle de `load_average`, H4 sem `flushAndWait` por quadro, H1 e H3 numa placa do perfil mínimo.
- **Requisito de Vulkan do Filament** para o perfil mínimo: continua não pesquisado (`hardware-2014.md:60`).
- **Divergência de contagem do L2:** o `grep` dá 23 e não 20 (seção 2, L2); registrei em vez de ajustar o texto à expectativa.
- **Não executei testes de código:** não há código nesta onda.

## 9. Arquivos tocados nesta iteração

Lista exata (o orquestrador faz o commit só com eles):

- `docs/research/jogo/ORCAMENTO.md` (`:286`, `:299`, `:348`; 3 linhas editadas no lugar)
- `docs/research/jogo/referencias-visuais.md` (`:109`, `:115`, `:116`, `:180`)
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-6.md` (novo)

Não tocados: `hardware-2014.md`, `filament-hardware-fraco.md`, `tecnicas-orcamento.md`, `ESTADO.md`, `BACKLOG.md`, `placar.json`, `RELATORIO-5.md`, `VEREDITO-5.md` e todo o código. Os arquivos modificados em `src/` e os não rastreados que aparecem no `git status` **não são desta iteração**.
