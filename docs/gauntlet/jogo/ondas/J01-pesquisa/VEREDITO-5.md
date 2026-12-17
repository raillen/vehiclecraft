# Veredito — Onda J01, iteração 5
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 3aa2e13

Escopo: `git diff 23117aa..3aa2e13 -- docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-5.md`. Mudaram quatro arquivos: `ORCAMENTO.md`, `hardware-2014.md`, `referencias-visuais.md` e o `RELATORIO-5.md` (novo). O dossiê entrou no tronco pelo `3d661ec`, e o `3aa2e13` acertou o relatório, o ESTADO e o BLOQUEIOS. A nota do orquestrador em `RELATORIO-5.md:5` declara o que ele próprio mudou no relatório. Avaliei os 5 arquivos do dossiê inteiros, não só o diff. Também conferi o ESTADO no `3aa2e13` por causa do L7. Não reabri as fontes que os vereditos 1 a 4 já tinham conferido.

## Portões

A entrega da J01 é só documentação. Os outros commits do intervalo são de outras frentes. O `3d661ec` traz código C++ do jogo (`VisualSettings`, HUD e carros com Manifold), e o `d021dbb` é do gauntlet do estúdio. Esse código **não é desta onda**: está registrado no B-03 e será julgado na J00.2. Os portões que medem código ficam fora deste veredito, como nos vereditos 1 a 4.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: a entrega da J01 não tem código | `git diff --stat 23117aa..3aa2e13 -- docs/research/jogo …`: 4 arquivos `.md` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: sem C++ na entrega | — |
| Nenhuma dependência sem ADR | **verde** | a entrega não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Refiz cada número das §2, §3, §4 e §6 do RELATORIO-5 (detalhes em "O que procurei e não encontrei"). Duas imprecisões são de referência, não de número: as linhas `hardware-2014.md:24-25` e `:58` (L1) e a composição atribuída ao `grep` no dossiê (L2) |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Onda de pesquisa: não medi nada no jogo. A tabela repete a linha de base J00.1 que a §15 do `ORCAMENTO.md` confronta (JSON em `docs/gauntlet/jogo/base/benchmark/`, julgada com 6,6 em `ondas/J00-infraestrutura/VEREDITO-1.md`). Recalculei os valores dos JSON com `python3 -I`. RTX 3060, 5 repetições, load average de 5,73 a 8,20. Os tempos **não são reproduzíveis**. Valores em ms: mediana das 5 repetições, e o pior valor depois da barra.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 15,995 | p99: 0,0818/0,0074/2,5115/0,8836 | p99 0,9902 / 1,1346 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,902 (pior das 5) | p99: 0,0781/0,0069/1,2808/0,0919 | p99 0,9247 / 1,5176 | 274 | 98 663 | 15,91 | é a base | — |

O ESTADO do `3aa2e13` registra mais uma medição, feita pelo orquestrador **no `main` depois do `3d661ec`**, com load de 1,37 a 1,67: `gpu_ms` p99 de 2,386 ms, as 5 de 5 repetições acima de 1,5 e de 2,12. **Não a reproduzi e ela não pesa nesta nota.** Conferi só que a causa apontada existe no código: `render-engine.cpp:472` aplica `defaultVisualSettings()`. Ela importa aqui por um motivo: o `ORCAMENTO.md` não aponta para ela (L5).

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | Os resíduos de regra do VEREDITO-4 foram corrigidos. **(a)** As faixas 1,5–1,52 / 1,52–1,9 / 1,9–2,12 agora são as mesmas na Resposta curta, na §1.1, na §3.2, na §11, na §14 e na §15.3. O `grep` não acha mais "1,5 a 1,9" como bloco único. **(b)** A §15.1 tem o veredito por cena, com a mediana e o pior valor das 5 repetições, nas 8 linhas de tempo, e inclui as 3 linhas de `quadro_ms`. Recalculei as 32 células dos JSON, e todas conferem. **(c)** O H2 tem uma fonte comparativa aberta (PassMark, por thread). Conferi as 4 notas na página e o pior caso de 2,15×, e os vereditos por cena não mudam em nenhum fator. O teto é estrutural e não é defeito desta iteração: draws, triângulos, memória e CPU por categoria continuam **hipótese**, e H1, H3 e H4 continuam sem medição em placa de 2014. Os defeitos que achei (L1 a L5) são de referência e retomada. Nenhum muda um limite ou um veredito | `ORCAMENTO.md:8-9`, `:32`, `:45`, `:88-92`, `:112-124`, `:227`, `:254-259`, `:285-286`, `:294-301`, `:314-327`, `:343-356`; JSON da J00.1 |
| 12 | Documentação e retomada | 9 | O L7 foi corrigido. O ESTADO do `3aa2e13` tem data de 17/12, os hashes `23117aa` e `3d661ec`, a linha "Implementador" de acordo com o B-06 e a linha "Orçamento proposto" com a regra da §3.0 e as faixas novas. O RELATORIO-5 está exato em números, contagens e linhas do `ORCAMENTO.md`, e a nota do orquestrador (`:5`) diz com clareza quem mudou o quê. O script de recálculo está transcrito no relatório (`:59-84`), e o rodei: a saída bate com a tabela. A nota não é 10 por cinco motivos. Ao inserir `hardware-2014.md:16-17`, a tabela de GPUs desceu duas linhas, mas as referências novas ainda apontam `:25`, que agora é a linha da GTX 750 Ti (L1). A linha do `google/filament` atribui ao `grep` uma composição que ele não produz (L2). O caveat D-M4 ignora o campo `quadros`, que já é evidência indireta (L3). A contagem de "hipótese" mudou de método sem aviso nos arquivos não tocados (L4). E o dossiê não aponta para a regressão que o ESTADO registrou no mesmo commit (L5) | `hardware-2014.md:16`, `:26-27`, `:60`; `referencias-visuais.md:109`, `:115-116`, `:180`; `RELATORIO-5.md:44`, `:118-126`, `:148`; `ESTADO.md` no `3aa2e13`, linhas 2, 13 e 15 |

Média ponderada: (8×9 + 5×9) ÷ 13 = 9,000 · Teto pior critério: 10 · Teto defeitos: 9,5 (só leves) · Teto portão: 10 · **Nota final: 9,0**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| L1 | leve | `referencias-visuais.md:109`, `:115`, `:116`; `RELATORIO-5.md:44`, `:148` | **As referências de linha a `hardware-2014.md` ficaram velhas.** A iteração 5 inseriu a "Conferência cruzada do R7 265" em `hardware-2014.md:16-17`, e a tabela de GPUs desceu duas linhas: a HD 7850 está em `:26` e o R7 265 em `:27`. Mesmo assim, `referencias-visuais.md:115` ("coincide com `hardware-2014.md:25` (1 024 : 64 : 32)") e `:116` ("O dossiê usa 1 843,2 GFLOPS (`hardware-2014.md:25`)"), escritos nesta iteração, apontam para `:25`, que agora é a linha da **GTX 750 Ti** (640 : 40 : 16). Quem segue a referência lê a placa errada. A `:109`, que é da iteração 4, ficou velha pelo mesmo motivo. No relatório, `:44` cita "`hardware-2014.md:24-25`" (agora `:26-27`) e `:148` cita `:58` (o requisito de Vulkan agora está em `:60`). Já `:104` e `:117`, no mesmo relatório, estão certos | `sed -n '25,27p' hardware-2014.md`; `git show 23117aa:docs/research/jogo/hardware-2014.md \| sed -n '24,25p'` (HD 7850 e R7 265 estavam em `:24-25`) |
| L2 | leve | `referencias-visuais.md:180` (fim da célula) | A célula diz "Conferência de `arquivo:linha` com `grep -n '\.h:\|\.cpp:' ORCAMENTO.md`: 20 citações distintas em 8 arquivos (`Renderer.h`, `RELEASE_NOTES.md`, …)". Esse `grep` dá 20 citações, mas o conjunto é outro: inclui `benchmark-measure.cpp:48-50`, que é do jogo e não do Filament, e **não pega** `RELEASE_NOTES.md:1027`, porque a extensão não é `.h` nem `.cpp`. O total de citações do Filament também dá 20 (19 + 1) em 8 arquivos, mas isso é coincidência. O método declarado não produz o conjunto declarado. O orquestrador corrigiu essa composição no relatório (`RELATORIO-5.md:5`, `:26`), mas não no dossiê | `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md \| sort -u`: 20 entradas, e uma é `benchmark-measure.cpp:48-50` |
| L3 | leve | `ORCAMENTO.md:286` (ressalva D-M4), `:299`, `:348` | O caveat diz que "a J00 não grava quantos foram descartados" e que o "passa" de `quadro_ms` "não prova que nenhum quadro foi perdido". **A J00.1 já tem evidência indireta, e o dossiê não a usa.** A volta termina pelo tempo de simulação (`runBenchmarkLap`, `benchmark-measure.cpp:151`), e cada chamada de `measureFrame` avança a simulação 2 passos, com ou sem `beginFrame()`. Então `quadros` = chamadas − quadros descartados, e o número de chamadas é determinístico. Nos JSON, `quadros` é **idêntico nas 5 repetições de cada cena**: 2948, 2444, 3621 e 7213. **E é idêntico entre OpenGL FL1 e Vulkan FL3** para o mesmo carro e estilo (2948 e 2444). Isso indica que nenhum quadro foi descartado na J00.1, ou um número igual em todo backend e toda repetição, o que é improvável. O efeito "p99 é limite inferior" continua certo como regra para medições futuras. Para a J00.1, a ressalva pode ser fechada como "inferido: 0 descartados", com o método | `python3 -I` sobre `repeticoes[i].quadros` dos 6 JSON; `benchmark-measure.cpp:48-50`, `:67`, `:147-158` |
| L4 | leve | `RELATORIO-5.md:118-126` (§6, tabela de contagens) | O método da coluna "hipótese" mudou sem aviso para todos os arquivos. O RELATORIO-4 dava 71/13/10/7/10 (sem distinguir maiúsculas, conferido no VEREDITO-4). O RELATORIO-5 dá 68/12/12/7/8 com `grep -c` sensível a maiúsculas, e só explica a troca para o `ORCAMENTO.md` (`:126`). Para o `tecnicas-orcamento.md`, marcado "(não tocado)", a coluna passa de 10 para 8, e quem compara as duas iterações vê uma mudança que não aconteceu (`grep -ic` ainda dá 10). Os números do RELATORIO-5 estão certos para o método dele | `grep -c` e `grep -ic 'hipótese'` nos 5 arquivos: 68/73, 12/13, 12/12, 7/7, 8/10 |
| L5 | leve | `ORCAMENTO.md` §15.3 (`:343`), "Lacunas" (`:360`); `ESTADO.md` no `3aa2e13` ("Divergência atual do `main`") | No mesmo commit, o ESTADO registra que o `main` depois do `3d661ec` mede `gpu_ms` p99 de 2,386 ms, as 5 de 5 acima de 1,5 e de 2,12 (B-03). Já o `ORCAMENTO.md`, que as ondas J04 a J07 usam como referência e o juiz usa no passo 5, diz para o mesmo limite "estoura em 1 das 4 cenas", sem ressalva de que o código atual o quebra por padrão. O dossiê está certo sobre a J00.1, que ele data. O defeito é de retomada: falta uma linha que ligue a §15.3 (ou "Lacunas") ao B-03, dizendo que a medição do `main` não foi julgada e que a §15 descreve só a base `a0cd1b4f0bf9`. Cabe ao orquestrador, porque o pesquisador entregou antes dessa medição | `git show 3aa2e13:docs/gauntlet/jogo/ESTADO.md`; `render-engine.cpp:472` |

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 5.

## O que procurei e não encontrei

- **Veredito por cena da §15.1 contra os JSON.** Rodei com `python3 -I` um script próprio, equivalente ao transcrito no RELATORIO-5, sobre os 4 JSON `min_*`. As 32 células (8 linhas × 4 cenas: mínimo, mediana, pior e quantas repetições ficaram acima do limite) batem com `ORCAMENTO.md:318-325` e com `RELATORIO-5.md:90-97`. Exemplos:
  - `gpu_ms`: `opala` 0,9247 / 1,5176, 1 de 5.
  - `render_submissao`: 2,5115 / 2,6495 e 2,3241 / 2,7227, 5 de 5 nas duas.
  - `ui`: 4 + 4 + 1 + 4 = 13 de 20.
  - `quadro_ms` p99, p95 e p50: 0 de 20.
  - `quadro_ms.max`: acima de 16,7 em 10 de 20, pior 26,9022.
  - `gpu_ms` p50: de 0,7301 a 0,7475.
- **Sensibilidade ao H2.** Recalculei cada fator:
  - 3178 ÷ 2044 = 1,5548, ÷ 1715 = 1,8531, ÷ 1479 = 2,1487.
  - Limites: 5,467 / 2,251 / 0,643 / 1,930, depois 4,587 / 1,889 / 0,540 / 1,619, e por fim 3,956 / 1,629 / 0,465 / 1,396.
  - `render_submissao` acima do limite: 7 de 20 com 1,55× (4 + 3, as duas `evo-sedan` ainda estouram) e 10 de 20 nos outros fatores.
  - `ui`: 13 de 20 em todo fator. Na `opala` com 1,55×, 0,6435 > 0,6432 por 0,0003.
  - `sim` e `sessao`: 0 em todo fator.
  - −6,9 % (2 ÷ 2,1487) e +28,6 % (2 ÷ 1,5548).
  - Nenhum veredito por cena muda, como o dossiê diz.
- **PassMark.** Baixei as 4 páginas com `curl` (HTTP 200, User-Agent genérico):
  - Single Thread Rating de 3178, 2044, 1715 e 1479.
  - Amostras 10 801, 3 163 e 2 293. O 5600G mostra 16 893 hoje, contra 16 886 no dossiê: é deriva da base de usuários, e o dossiê data a leitura.
  - 5600G a 3,9/4,4 GHz, 6C/12T. 3570K a 3,4/3,8 GHz, 4C/4T, Q2 2012. 3330 a 3,0/3,2 GHz, Q4 2012. FX-4300 a 3,8/4,0 GHz, "4 (in 2 physical modules)", Q4 2012.
  - L3 de 16 MB e 6 MB.
  - O trimestre da página é "First Seen on Charts", não a data de lançamento. Para estes chips os dois coincidem, então não registrei defeito.
- **Tom's Hardware, R7 265.** Baixei as páginas 1 e 7 (HTTP 200). Todas as citações do L8 e do L9 estão no texto:
  - "the Curaçao GPU (formerly named Pitcairn)", "sports the Radeon HD 7850's same configuration", "Four of Curaçao/Pitcairn's Compute Units are disabled, leaving 16" e "1024 shaders and 64 texture units".
  - A tabela de especificação traz ROPs 32/32, 860 MHz / "Up to 925 MHz", 1200 / 1400 MHz GDDR5, 153,6 / 179,2 GB/s e 130 / 150 W.
  - Também estão "900 MHz base clock rate", "up to 1.89 TFLOPS of FP32", "an overclocked Radeon HD 7850" e "we've managed to overclock the Curaçao/Pitcairn GPU".
  - Na página 7 estão "more platform-bound than anything else" e "never falls below 41 FPS".
  - "Pitcairn Pro" não aparece no Tom's, como o dossiê declara.
  - Contas conferidas: 1 024 × 2 × 0,925 = 1 894,4; 1 024 × 2 × 0,900 = 1 843,2; 179,2 ÷ 153,6 = 1,1667; 52,6 ÷ 47,7 = 1,103.
- **Contagens do RELATORIO-5.**
  - `wc -l` dá 365/119/182/226/120, e `grep -c http` dá 2/10/21/5/13.
  - `grep -c 'hipótese'` dá 68/12/12/7/8. No `ORCAMENTO.md` de `23117aa` dava 66, e o total de ocorrências passou de 70 para 74, com `-ic` de 71 para 73.
  - `grep -n '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md \| wc -l` dá 47.
  - Há 20 citações `.h:`/`.cpp:` distintas no `ORCAMENTO.md`, e 19 delas estão em 7 arquivos do Filament.
- **Linhas citadas no §3 do relatório.** Abri cada uma, e todas estão onde o relatório diz:
  - `ORCAMENTO.md:8`, `:9`, `:32`, `:45`, `:61`, `:71-72`, `:81-92`, `:112-124`, `:227`, `:239`, `:254-258`, `:285`, `:286`, `:294`, `:299-301`, `:314`, `:316-325`, `:327`, `:329`, `:343`, `:344`, `:345-346`, `:348`, `:351`, `:356` e `:361`.
  - `referencias-visuais.md:111`, `:113`, `:118` e `:180`.
  - `hardware-2014.md:16`, `:104` e `:117`.
  - As exceções são as do L1.
- **D-M3 e D-M4.** `VEREDITO-1.md:63-64` da J00 são, de fato, as linhas de D-M3 e D-M4. Em `benchmark-measure.cpp:48-50`, `if (!renderEngine.beginFrame()) { return; }` vem depois de `stepOnce` e antes dos `push_back` (`:61-65`). Os campos do JSON por repetição são `cpu_ms`, `gpu_ms`, `load_average`, `quadro_ms`, `quadros` e `vsyncs_perdidos`. Nenhum deles conta descartes diretamente, então a frase do dossiê é verdadeira ao pé da letra. O que falta é a inferência do L3.
- **Resíduos da regra antiga.** O `grep` por "1,5 a 1,9", "1,5–1,9", "único limite", "não reconciliad" e "sem fonte, não pesquisado" em `docs/research/jogo`, no ESTADO, no README do trilho e em `docs/game` não acha nada. A única ocorrência de "único" é a frase corrigida de `:344`.
- **Coerência das faixas.** A §11 (`:227`) e a §14 (`:254-259`) repetem a §3.2 (`:88-93`) com os mesmos números: 13,98, 2,03, 2,12 e 6,1. O "13,96" (1,5176 × 9,2 = 13,962) aparece igual em `:294`, `:318` e `:343`.
- **GPL e ADR-36.** Nenhuma fonte GPL nova. O PassMark e o Tom's entram só como números e citações curtas, com URL. O `OpenGLDriver.cpp` (Apache-2.0) é usado só como fato em palavras.
- **Números sem marcação.** Não achei número novo dado como fato sem fonte. Os p95 ≤ 16,0 e p50 ≤ 14,0 estão marcados como "hipótese de projeto" em `:8`, `:71-72`, `:300`, `:301` e `:348`. O H2 está como "fonte secundária, não medida no jogo" em todo lugar.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01. O orçamento tem regra, faixas, três presets e o confronto honesto com a J00.1. O H2 agora tem uma faixa com fonte. A validação em placa real é da J00 e da validação humana.
- **P2** (gráfico de ponta no orçamento): **atendido**, sem mudança nesta iteração.
- **P5** (retomada por outro modelo): **atendido**, com os resíduos leves L1, L2, L4 e L5.
- **P4, P6, P7, P8, P9**: não são objeto desta onda.

Metas do PLANO: os 5 arquivos existem e respondem às perguntas. Todos os números novos têm fonte ou estão marcados como hipótese. O `ORCAMENTO.md` cobre os três presets e todas as linhas. Não há código nem constante GPL.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-4 | Situação conferida | Evidência |
|---|---|---|
| L1 | **corrigido** | `ORCAMENTO.md:9`, `:32`, `:227`, `:254-259`, `:343` |
| L2 | **corrigido**: veredito por cena com mediana e pior valor nas 8 linhas de tempo | `ORCAMENTO.md:294-301`, `:314-327`; JSON |
| L3 | **corrigido**: "a linha acima (GPU) e as duas abaixo" | `ORCAMENTO.md:343-346` |
| L4 | **corrigido**: 3 linhas de `quadro_ms`, com p95 e p50 marcados como hipótese | `ORCAMENTO.md:299-301`, `:348`, `:356` (19 linhas) |
| L5 | **corrigido**: D-M3 e D-M4 explícitos, com a linha do código. Ficou a inferência que falta → L3 | `ORCAMENTO.md:285-286` |
| L6 | **corrigido** | `ORCAMENTO.md:8` |
| L7 | **corrigido** pelo orquestrador no `3aa2e13` | `ESTADO.md` linhas 2, 13 e 15 |
| L8 | **corrigido**, com citações exatas. As referências `:25` ficaram velhas → L1 | `referencias-visuais.md:113-118`; Tom's p. 1 |
| L9 | **corrigido**: o limite (f), com o efeito de piso sobre as razões | `referencias-visuais.md:111`; Tom's p. 7 |
| L10 | **corrigido** na lista de arquivos. A frase de conferência atribui ao `grep` o conjunto errado → L2 | `referencias-visuais.md:180` |
| H2 | **feito como foi pedido**: fonte comparativa aberta, faixa, pior caso confrontado e a ressalva "não medido no jogo" | `ORCAMENTO.md:45`, `:112-124`, `:239`, `:351`, `:361`; `hardware-2014.md:104`, `:117` |
| Critério 2, teto estrutural | **sem mudança**, como esperado | `ORCAMENTO.md:354` |

**Regressões:** nenhuma. Nada que estava certo no VEREDITO-4 ficou errado. O L1 nasceu da própria inserção desta iteração. O L2 é um resíduo da correção do L10. L3, L4 e L5 são achados novos: o L4 nasceu da troca de método, e o L5 da medição do orquestrador no mesmo commit.

## Para chegar a 10

**Da própria J01, o pesquisador corrige sozinho:**

1. **L1.** Trocar `hardware-2014.md:25` por `:27` (R7 265) em `referencias-visuais.md:109`, `:115` e `:116`. Na `:115`, que fala da HD 7850, citar `:26-27`. No relatório da próxima iteração, usar a numeração atual (`:26-27`, `:60`).
2. **L2.** Na `referencias-visuais.md:180`, separar as duas contagens. O `grep '\.h:\|\.cpp:'` dá 20 citações, 19 do Filament em 7 arquivos e mais `benchmark-measure.cpp`. O `RELEASE_NOTES.md:1027` entra à parte. São 20 citações do Filament em 8 arquivos.
3. **L3.** Na ressalva D-M4 (`ORCAMENTO.md:286`), acrescentar a inferência pelo campo `quadros`, com o método: ele é idêntico nas 5 repetições e entre OpenGL e Vulkan, e a volta termina pelo tempo de simulação. A J00.1 provavelmente não descartou quadros. Isso é inferência, não contagem. Ajustar `:299` e `:348` de acordo.
4. **L4.** Na tabela de contagens do relatório, dizer que o método mudou para todos os arquivos, ou dar as duas colunas (`-c` e `-ic`).

**O orquestrador corrige:**

5. **L5.** Pôr uma linha na §15.3 ou em "Lacunas" do `ORCAMENTO.md` que aponte para o B-03 e a seção "Divergência atual do `main`" do ESTADO. A linha deve dizer que a §15 descreve só a base `a0cd1b4f0bf9`, e que o `main` depois do `3d661ec` foi medido (sem julgamento) acima do limite de GPU, porque `defaultVisualSettings()` liga `Qualidade` por padrão.

**Depende da J00 (teto estrutural, não é defeito desta iteração):**

6. Medir a **cena completa** (8 carros distantes e cenário) para tirar de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
7. Controlar a carga da máquina (D-M2 da J00: um limite de `load_average` e a recusa da repetição que o passar), para os estouros de tempo da §15 virarem confirmação ou ruído. Gravar os quadros descartados (D-M4), para fechar o L3 com uma contagem direta.
8. Medir H4 sem `flushAndWait` a cada quadro. Medir H1 e H3 numa placa do perfil mínimo, o que é validação humana. Medir de novo a GPU depois de resolver o B-03.

Os itens 1 a 5 são pequenos. Com eles corrigidos, o critério 12 pode chegar a 10, mas o critério 2 continua em 9 por causa dos itens 6 a 8. O teto da J01 sem a J00 fica em (8×9 + 5×10) ÷ 13 = 9,38, ou seja, **9,3**. Depois desses itens, a J01 só tem o teto estrutural, e faz sentido **estacioná-la** até a J00 medir a cena completa, como o ESTADO já prevê.

## Validações humanas pendentes

- Nenhuma GPU do perfil mínimo está disponível (só a RTX 3060). Todo limite de GPU depende de H1 até haver placa real. Isso não pune a onda: é a validação humana prevista no README, seção 5.
- Nenhuma CPU de 4 núcleos de 2012 está disponível. O H2 tem fonte sintética (PassMark), mas o IPC do `render_submissao` numa CPU do alvo depende de máquina real.
- A pesquisa da Steam de nov/2026 foi conferida pelo VEREDITO-1. Ela deve ser conferida de novo na data de qualquer decisão de produto.
