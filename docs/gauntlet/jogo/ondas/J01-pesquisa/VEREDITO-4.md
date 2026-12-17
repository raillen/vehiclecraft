# Veredito — Onda J01, iteração 4
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 9b8e53e

Escopo: `git diff 3036b23..9b8e53e -- docs/research/jogo docs/gauntlet/jogo`. Seis arquivos mudaram: três do dossiê (`ORCAMENTO.md`, `hardware-2014.md`, `referencias-visuais.md`), o `RELATORIO-4.md`, o `ESTADO.md` e o `BLOQUEIOS.md` (B-06). Avaliei o dossiê inteiro (5 arquivos), não só o diff. Não reabri as fontes que os vereditos 1 a 3 já tinham conferido.

## Portões

O `9b8e53e` não toca código: `git diff --stat 3036b23..9b8e53e` só lista arquivos em `docs/`. Os portões que medem código não se aplicam, como nos vereditos 1 a 3.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: onda sem código | `git diff --stat 3036b23..9b8e53e`: só `docs/` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: sem C++ no diff | — |
| Nenhuma dependência sem ADR | **verde** | o diff não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Recalculei com `python3 -I` cada número das §4 e §6 do RELATORIO-4. Conferi as contagens: "hipótese" dá 71/13/10/7/10, `http` dá 1/9/19/5/13, e as linhas dão 326/117/177/226/120. Todas as linhas citadas no §3 batem (`ORCAMENTO.md:5`, `:53-64`, `:74`, `:97`, `:249`, `:271`, `:294`, `:302`, `:307`, `:319`; `referencias-visuais.md:8`, `:54`, `:93`, `:147-151`, `:175`; `hardware-2014.md:50-53`, `:113`). Uma afirmação é imprecisa: "L4 já resolvido" (ver L7) |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Onda de pesquisa: não medi nada no jogo. A tabela repete os números da linha de base J00.1 que a §15 cita. Eu os recalculei dos JSON em `docs/gauntlet/jogo/base/benchmark/`. A J00.1 foi julgada com 6,6 (`ondas/J00-infraestrutura/VEREDITO-1.md`). Esse veredito diz que os contadores se reproduzem e os tempos não (`:41-42`, `:62`). RTX 3060, 5 repetições, load average de 5,73 a 8,20. Medianas das 5 repetições, em ms.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,209 | — | 5,007 | 15,995 | 0,041/0,002/0,093/0,011 | 0,737 p50 / 0,990 p99 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,164 | — | 4,452 | 18,725 | 0,044/0,002/0,084/0,011 | 0,737 / 0,925 (pior 1,518) | 274 | 98 663 | 15,91 | é a base | — |
| alto (evo-sedan arcade) | padrão | Vulkan FL3 | 1920×1080 | 1,390 | — | 5,191 | 10,499 | 0,048/0,002/0,109/0,012 | 0,829 / 0,952 | 356 | 112 388 | 16,28 | é a base | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | **O M1 foi corrigido.** A §3.0 fecha a regra: p99 para todo limite de tempo, verdito por repetição e por cena (5 de 5), limite de GPU de 1,5 ms arredondado para baixo, e nenhum limite de carga inventado. A §3.2, a §3.3, a Resposta curta e a §15 agora tiram a mesma conclusão sobre o que a J00.1 estoura: 2 limites por contador e 3 por tempo, com a ressalva de carga. Recalculei **todas** as células da §15 contra os 6 JSON, e todas conferem (lista abaixo). A frase "único limite violado" saiu. A nota não é 10 por dois motivos. (1) A regra não chegou a todo o documento: a §11 e a §14 ainda tratam a faixa de 1,5 a 1,9 como um bloco único (L1); a §15 não aplica o verdito por cena a todas as linhas nem informa a mediana e o pior valor das 5 em cada uma (L2); `:307` aponta para as linhas erradas (L3); o `quadro_ms` p99 não está na tabela "cada limite" (L4); e a ressalva D-M4 da J00 sobre o p99 ficou de fora (L5). Nenhum desses resíduos muda um verdito. (2) Draws, triângulos, memória e CPU por categoria continuam **hipótese**. Esse é o teto estrutural: só a medição da cena completa pela J00 o tira | `ORCAMENTO.md:8-11`, `:53-64`, `:81`, `:89`, `:99`, `:277-317`; JSON da J00.1 |
| 12 | Documentação e retomada | 8 | O dossiê se retoma sozinho, e o RELATORIO-4 é exato em números, linhas e contagens. L1, L2, L3, L5 e L6 do VEREDITO-3 foram corrigidos. A fonte nova (Tom's Hardware, GRID 2) tem valores certos, que conferi nos gráficos, e limites de uso bem declarados. A nota não sobe por estes motivos. O cabeçalho do ESTADO ficou velho pela terceira iteração seguida, e o ESTADO tem duas linhas desatualizadas (L7). O relatório diz que L4 foi resolvido, e não foi. A "divergência de chip" da R7 265 aparece como não reconciliada, mas a própria página aberta a resolve (L8). Falta a ressalva da fonte de que o GRID 2 é "platform-bound" (L9). A linha do `google/filament` lista seções incompletas (L10) | `referencias-visuais.md:93-121`; `ESTADO.md:2`, linha "Implementador", linha "Orçamento proposto"; `RELATORIO-4.md` §3 |

Média ponderada: (8×9 + 5×8) ÷ 13 = 8,615 · Teto pior critério: 9 · Teto defeitos: 9,5 (só leves) · Teto portão: 10 · **Nota final: 8,6**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| L1 | leve | `ORCAMENTO.md:213` (§11, item 3), `:241` (§14) contra `:61`, `:89` | **A §11 e a §14 não acompanharam a nova divisão em 1,5 / 1,52 ms.** A §14 diz que `gpu_ms` "entre 1,5 e 1,9" fica "dentro só se valer o Time Spy; reprova o pior caso FP32". Já a §3.2 (`:89`) e a Resposta curta (`:9`) dizem que, de 1,5 a 1,52, o valor "ainda cabe nos 14,0 ms do alvo no Time Spy **e** no FP32". Para o 1,518 da `opala`, as duas seções tiram conclusões opostas sobre o FP32. A §11 tem o mesmo bloco "1,5 a 1,9 só no Time Spy" | leitura; 1,518 × 9,2 = 13,97 ≤ 14,0 |
| L2 | leve | `ORCAMENTO.md:278-281` (§15.1) contra `:60` (§3.0) | **A §15 não aplica a regra da §3.0 a todas as linhas.** A §3.0 julga a cena ("passa só se as 5 repetições…") e manda "reportar sempre a mediana e o pior valor das 5". Só a linha de GPU dá o verdito por cena ("3 das 4 cenas passam"). Pela regra, o `ui` estoura nas **4 de 4** cenas, porque cada uma tem ao menos uma repetição acima de 0,5. O texto só diz "13 de 20 repetições" e nunca chega a esse verdito. O pior valor por cena falta em `render_submissao`, que só traz a faixa (os piores são 2,6495 no arcade e 2,7227 no simcade). Falta também em `ui`, `sim` e `sessao`, que só trazem o pior global | `python3 -I`: `ui.p99` > 0,5 em evo arcade 4/5, simcade 4/5, opala 1/5, popular 4/5 |
| L3 | leve | `ORCAMENTO.md:307` | Diz que materiais e instâncias são "o único estouro de contador; não é o único limite violado (as três linhas abaixo)". Das três linhas abaixo, a de `sim`/`sessao` **passa**. O estouro de GPU fica **acima** (`:306`). O certo seria "a linha acima e as duas abaixo" | leitura de `:306-310` |
| L4 | leve | `ORCAMENTO.md:271-292` (§15.1), `:317` | A tabela se chama "Cada limite do baixo contra a J00.1", mas não tem os três limites da §3.1 (`quadro_ms` p99 ≤ 16,7, p95 ≤ 16,0, p50 ≤ 14,0). O p99 ≤ 16,7 é o critério soberano do projeto. Ele aparece só de passagem na §15.2 ("Picos"). A contagem "16 linhas" está certa para a tabela, mas a tabela não cobre todos os limites. Todos passam (p99 3,99 a 5,35; p95 e p50 bem abaixo), então nenhuma conclusão muda | JSON: `quadro_ms.p99` 3,9861 a 5,3464 |
| L5 | leve | `ORCAMENTO.md:260-269` ("O que a medição é, e o que não é") | A seção cita as ressalvas do juiz da J00 (`VEREDITO-1.md:41-42`, `:62`), mas omite o D-M4: quando `beginFrame()` volta falso, o quadro não entra na amostra, e "um engasgo [...] some do p99". Isso afeta direto a regra "p99 = pior 1 %" da §3.0, porque o p99 da J00.1 pode **subestimar** o pior quadro. O D-M3 (contador é um retrato estático, não renderables visíveis) aparece só implícito ("derivado da cena carregada") | `ondas/J00-infraestrutura/VEREDITO-1.md`, linhas de D-M3 e D-M4 |
| L6 | leve | `ORCAMENTO.md:59` contra `:8`, `:71-72` | A Resposta curta (`:8`) diz que "todo limite de tempo é de p99", e a §3.0 diz que o p50 "é informativo, não é limite". Mas a §3.1 mantém limites de p95 e p50 para `quadro_ms`, e a própria tabela da §3.0 os admite ("Os limites de §3.1 já trazem p99, p95 e p50 próprios"). A exceção existe, mas a Resposta curta não a menciona | leitura |
| L7 | leve | `ESTADO.md:2`, linhas "Implementador" e "Orçamento proposto pela J01.2"; `RELATORIO-4.md` §3 (L4) | **O ESTADO ficou velho pela terceira iteração seguida.** (a) O cabeçalho diz "Atualizado: 16/12/2026 · Commit: veredito J01.3", mas o `9b8e53e` reescreveu o ESTADO para registrar a entrega da J01.4 e o B-06, ambos de 17/12. O FORMATOS também pede um hash. (b) A linha "Implementador" diz que a rota é `opencode/deepseek-v4.1-flash-free`, e o B-06, no mesmo commit, diz que essa rota esgotou. (c) A linha "Orçamento proposto pela J01.2" mantém "1,5–1,9 ms só sob o Time Spy", que contradiz a §3.0 e a §3.2 novas. O RELATORIO-4 diz que o L4 foi "já resolvido", e não foi | `git show 9b8e53e:docs/gauntlet/jogo/ESTADO.md` |
| L8 | leve | `referencias-visuais.md` §1.4 (último item da leitura); `RELATORIO-4.md` §3 (L6) e §7 | Diz que a divergência entre "Curaçao" e "Pitcairn Pro" **não foi reconciliada**. Mas a página 1 que o pesquisador cita a resolve: "the Curaçao GPU (formerly named Pitcairn)". E ainda: "the Radeon R7 265 sports the Radeon HD 7850's same configuration [...] 1024 shaders and 64 texture units", com 32 ROPs, até 925 MHz e GDDR5 a 1 400 MHz. É exatamente o que está em `hardware-2014.md:25`. Não há divergência, só dois nomes para o mesmo chip | `curl` em `tomshardware.com/reviews/radeon-r7-265-review,3748.html` (p. 1), 17/12/2026, HTTP 200 |
| L9 | leve | `referencias-visuais.md` §1.4, "Limites para usar o número" | A página 7 diz que o GRID 2 é "more platform-bound than anything else" (mais limitado pela plataforma, ou seja, pela CPU, do que pela GPU), e foi por isso que o Tom's ligou Ultra, SSAO e 8×MSAA. Essa ressalva falta entre os limites (a) a (e). Ela pesa na leitura "R7 265 ÷ HD 7850 = 1,050, que coincide com a especificação (1,0465)": com a CPU limitando, as razões entre GPUs se comprimem, e os mínimos podem ser da CPU com overclock. O dossiê menciona a CPU com overclock (d), mas não diz que o próprio autor chama o teste de limitado pela plataforma | `curl` na p. 7, mesma data; a frase está logo antes de "never falls below 41 FPS", que o dossiê cita |
| L10 | leve | `referencias-visuais.md:175` | A linha do `google/filament` agora lista onde o `ORCAMENTO.md` usa o Filament: "§3.2 `Renderer.h:92`, §4 `RELEASE_NOTES.md:1027`, §7 `LightManager.h`/`View.h`/`RenderableManager.h`". Faltam `Options.h` (§7 `:167`, §8 `:177-179`), `OpenGLDriver.cpp:1104` (§8 `:178`; é fonte, não cabeçalho, e a linha diz "cabeçalhos 1.82.0, RELEASE_NOTES") e `IndirectLight.h:269`/`View.h` (§10 `:199-205`). A licença (Apache-2.0) está certa e só entraram fatos | `grep -n '\.h:\|\.cpp:' ORCAMENTO.md` |

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 10.

## O que procurei e não encontrei

- **Números da §15 e da tabela do RELATORIO-4 contra os JSON.** Recalculei cada campo das 30 repetições com `python3 -I`. Todos conferem:
  - GPU: p50 de 0,7301 a 0,7475; p99 de 0,8499 a 1,1346 em 19 de 20 repetições, mais o 1,5176 da `opala`. Medianas por cena 0,9902 / 0,9677 / 0,9247 / 0,9472. Piores por cena 1,1346 / 1,0281 / 1,5176 / 0,9902.
  - `render_submissao`: p50 de 0,0833 a 0,0944; p99 de 2,0885 a 2,7227 em `evo-sedan`, com 10 de 10 acima de 1,75. Medianas por cena 2,5115 / 2,3241 / 1,2808 / 1,1707.
  - `ui`: p99 acima de 0,5 em 13 de 20 repetições (4 + 4 + 1 + 4). Medianas 0,8836 / 0,9857 / 0,0919 / 0,7869. Faixas 0,0594 a 0,6435 (`opala`) e 0,0681 a 0,9328 (`popular-classico`).
  - `sim`: p99 de 0,0751 a 0,0872; folga de 1,5 ÷ 0,0872 = 17,2×, contra +609 % = 7,09×. `sessao`: p99 de 0,0046 a 0,0078.
  - Custo por draw: p50 de 0,260 a 0,308 µs; p99 de 7,05 µs (6,24 a 7,44), 6,53 µs (5,87 a 7,65), 4,67 µs e 4,15 µs.
  - Contadores: 274/282/356 draws, 134/138/175 instâncias, 54/54/60 materiais e 95 676 a 112 388 triângulos. Textura de 15,907 a 16,2826 MB (× 4/3 = 21,2 a 21,7) e buffers de 5,6991 a 6,4217 MB. As porcentagens (46 a 59 %, 30 a 35 %, ≈ 4 %) e as razões (6,75 a 7,5×, 2,79 a 3,65×) conferem.
  - H4 e picos: 1,2087 − (0,1473 + 0,7373) = 0,324; 0,8294 ÷ 0,7373 = 1,125; máximo acima de 16,7 ms em 2 + 1 + 4 + 3 = 10 de 20 repetições (pior 26,9022); `quadro_ms` p99 de 3,9861 a 5,3464.
  - Carga: `load_average` de 5,73 a 8,20 nas 30 repetições (e 5,9 a 8,2 nas 20 do mínimo, como diz o RELATORIO).
- **Contas novas.** 14,0 ÷ 9,2 = 1,5217; 1,52 × 9,2 = 13,98; 1,518 × 9,2 = 13,97; 0,99 × 9,2 = 9,1; 50,1 ÷ 47,7 = 1,050; 41 ÷ 36 = 1,139; 1 843,2 ÷ 1 761,3 = 1,0465; 1000 ÷ mínimo = 21,7/23,8/24,4/27,8/28,6/29,4/35,7. Nenhum erro.
- **Coerência da regra.** A regra da §3.0 é aplicada sem contradição na Resposta curta (`:8-11`), na §3.2 (`:81`, `:89`), na §3.3 (`:99`) e no essencial da §15 (`:277-281`, `:306-317`). Os resíduos fora delas estão em L1 a L6.
- **Citações da J00.** `VEREDITO-1.md:41` (contadores reprodutíveis), `:42` (+137 %, mais de 500 %, `gpu_ms` p99 inflado no OpenGL), `:62` (D-M2, +137 % a +609 %) e `:122` (limite de carga sugerido) batem. `RELATORIO-1.md:86` da J00 é a frase sobre a carga.
- **Tom's Hardware, GRID 2.** Baixei as páginas 1, 2 e 7 com `curl` (HTTP 200) e três gráficos do CDN, e abri cada imagem. Os 14 valores de média e mínimo conferem: **eles estão impressos nas barras**, então o "erro de leitura não quantificado" é cautela demais, não um problema. Também conferem a variância de tempo de quadro (R7 265 0,4/0,5/1,0; HD 7850 0,4/0,5/1,0; GTX 660 0,3/0,5/1,1), a frase "never falls below 41 FPS", Ultra, SSAO e 8×MSAA a 1920×1080, i5-2550K a 4,2 GHz, Catalyst 14.1 beta 6 e GeForce 334.67 beta. A curva ao longo do teste confirma a ordem das placas. Achei a resolução do nome do chip (L8) e a ressalva "platform-bound" (L9).
- **NVIDIA 581.80 (PDF).** HTTP 200. "Maxwell and later" qualifica só o OpenCL 3.0, OpenGL 4.6 e Vulkan 1.4 estão na lista do driver, e a "GeForce GTX 750 Ti" está na tabela de produtos. Bate com `hardware-2014.md:51`.
- **Mesa 17.0.0.** HTTP 200. "Intel Haswell now supports OpenGL 4.2" e "implements the OpenGL 4.5 API, but the version reported [...] depends on the particular driver" batem com `hardware-2014.md:53`.
- **NVIDIA 475.14, AMD 22.6.1 e Mesa `features.txt`.** Não refiz: estão declarados como "não encontrado" ou "não comprova", e isso não gera afirmação.
- **GPL e ADR-36.** As linhas novas não citam repositório GPL. O `fh2-recompiled` (GPL-3.0) continua só como comportamento em palavras (`referencias-visuais.md:121`, `:138`, `:168`), sem parâmetro, valor nem código. Não há número de dirigibilidade (`adr-36-fisica-do-jogo-em-cpp.md`).
- **Números sem marcação.** Não achei número novo dado como fato sem fonte. A regra da §3.0 está marcada como "hipótese de projeto, sem fonte externa".

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01. A regra de leitura está fechada, e o orçamento cobre os três presets com o confronto honesto da J00.1. A validação em placa real fica para a J00 e para a validação humana.
- **P2** (gráfico de ponta no orçamento): **atendido**, sem mudança nesta iteração.
- **P5** (retomada por outro modelo): **atendido**, com resíduos leves no ESTADO (L7).
- **P4, P6, P7, P8, P9**: não são objeto desta onda.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-3 | Situação conferida | Evidência |
|---|---|---|
| M1 (médio) | **corrigido**. A §3.0 traz p99, verdito por repetição e cena, limite de 1,5 e nenhum limite de carga. A §3.2, a §3.3, a §15 e a Resposta curta estão alinhadas. Ficaram resíduos fora dessas seções → L1, L2, L3, L6 (leves) | `ORCAMENTO.md:53-64`, `:8-11`, `:306-317` |
| L1 | **corrigido** | `hardware-2014.md:113` |
| L2 | **corrigido**. Há um só método (faixa entre as 20 repetições), e o "por cena" está marcado. Conferi `0,0833–0,0944` e `0,0398–0,0442` | `ORCAMENTO.md:258`; JSON |
| L3 | **corrigido** (16 linhas) | `ORCAMENTO.md:317` |
| L4 | **não corrigido**. O cabeçalho continua velho no commit que entrega a iteração → L7 | `ESTADO.md:2` |
| L5 | **corrigido**, mas a lista de seções ficou incompleta → L10 | `referencias-visuais.md:175` |
| L6 | **corrigido**, e melhor que o pedido: há dado medido da R7 265 (GRID 2), não só o piso por especificação. Novos resíduos → L8, L9 | `referencias-visuais.md:93-121` |
| Critério 2, teto estrutural | **sem mudança**, como esperado. Os limites continuam hipótese até a J00 medir a cena completa | `ORCAMENTO.md:315` |

**Regressões:** nenhuma. Nada que estava certo no VEREDITO-3 ficou errado. L1 e L6 deste veredito vêm da regra nova, que não chegou à §11, à §14 e à Resposta curta. L2 a L5 e L8 a L10 são achados novos: L2 nasce da regra nova, e os outros existiam antes sem registro ou nasceram da fonte nova. L7 repete o L4.

## Para chegar a 10

**O pesquisador pode corrigir sozinho:**

1. **L1.** Na §11 (`:213`) e na §14 (`:241`), separar as faixas "1,5 a 1,52" (estoura a regra, cabe no FP32) e "1,52 a 1,9" (só Time Spy), como estão na §3.2.
2. **L2.** Na §15.1, dar em cada linha de tempo o verdito por cena (por exemplo, "`ui`: estoura nas 4 de 4 cenas") e, por cena, a mediana e o pior valor das 5 repetições, como manda a §3.0.
3. **L3.** Corrigir `:307` para "a linha acima (GPU) e as duas abaixo (`render_submissao`, `ui`)".
4. **L4.** Acrescentar à §15.1 as linhas de `quadro_ms` p99, p95 e p50 da §3.1, com o resultado (todas passam).
5. **L5.** Acrescentar à lista "O que a medição é, e o que não é" o D-M4 (quadros pulados somem do p99, então o p99 pode subestimar o pior quadro) e o D-M3 explícito.
6. **L6.** Na Resposta curta (`:8`), dizer que os limites de `quadro_ms` da §3.1 incluem p95 e p50.
7. **L8.** Trocar "não reconciliado" por "Curaçao é o novo nome do Pitcairn (Tom's p. 1), com a mesma configuração da HD 7850: 1 024 shaders, 64 TMUs, 32 ROPs", e citar a página.
8. **L9.** Acrescentar aos limites da §1.4 o "platform-bound" do próprio Tom's e o efeito dele sobre as razões entre placas.
9. **L10.** Completar a linha do `google/filament` com `Options.h`, `OpenGLDriver.cpp` (fonte, não cabeçalho) e `IndirectLight.h`.
10. **H2 (melhoria de alto valor, não é defeito).** O fator de CPU de 2× está "sem fonte, não pesquisado" há quatro iterações, e ele sustenta todos os limites de CPU no PC de dev. Ele é pesquisável sem a J00: comparar o desempenho por thread da CPU de dev com o de uma CPU de 4 núcleos de 2012 (por exemplo, i5-3570K) numa fonte comparativa aberta.

**O orquestrador pode corrigir:**

11. **L7.** No mesmo commit que entrega a iteração, atualizar o cabeçalho do ESTADO (data e hash), a linha "Implementador" (de acordo com o B-06) e a linha "Orçamento proposto" (faixas da §3.0 e da §3.2, citando a J01.4).

**Depende da J00 (teto estrutural, não é defeito desta iteração):**

12. Medir a **cena completa** (8 carros distantes e cenário) para tirar de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
13. Controlar a carga da máquina (D-M2 da J00: limite de `load_average` e recusa da repetição), para que os estouros de tempo da §15 (`render_submissao`, `ui`, GPU da `opala`) virem confirmação ou ruído. Contar os quadros pulados (D-M4).
14. Medir H4 sem o `flushAndWait` a cada quadro, e medir H3 e H1 numa placa do perfil mínimo (validação humana).

Enquanto os itens 12 a 14 não acontecem, o critério 2 não chega a 10, mesmo com os itens 1 a 11 corrigidos.

## Validações humanas pendentes

- Nenhuma GPU do perfil mínimo está disponível (só a RTX 3060). Todo limite de GPU depende de H1 até haver placa real. Isso não pune a onda: é a validação humana prevista no README, seção 5.
- A pesquisa da Steam de nov/2026 foi conferida pelo VEREDITO-1. Reconferir na data de qualquer decisão de produto.
