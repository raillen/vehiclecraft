# Veredito — Onda J01, iteração 3
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-16 · Commit avaliado: 8003dd6

Escopo: `git diff 5845416..8003dd6 -- docs/research/jogo docs/gauntlet/jogo`. O intervalo traz cinco commits. Só o `8003dd6` é a entrega da J01.3: os 5 arquivos do dossiê, o `RELATORIO-3.md` e o `ESTADO.md`. O `35fecb0` (CHANGELOG, ROADMAP, cabeçalho do ESTADO) responde ao N11 do VEREDITO-2 e também foi avaliado. O `27859f9` é do trilho do estúdio e ficou de fora; `bc8383e` e `71306af` são registros do orquestrador (B-05, P9). Avaliei o dossiê inteiro (5 arquivos), não só o diff.

## Portões

O `8003dd6` não toca código: `git show --stat 8003dd6 -- game src` sai vazio. As mudanças em `scripts/` do intervalo vêm do `27859f9` (estúdio). Os portões que medem código dariam o mesmo resultado da base. A máquina não está livre (load average 18,98 às 20:32; o juiz da J00.1 roda ao mesmo tempo). Mantenho a decisão dos vereditos 1 e 2.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: onda sem código | `git show --stat 8003dd6 -- game src` vazio |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: sem C++ no diff | — |
| Nenhuma dependência sem ADR | **verde** | o diff não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Reproduzi o §2 do RELATORIO-3. `grep -ci hipótese` dá 7/13/62/9/10 e `grep -c http` dá 5/9/1/18/13, como diz o §6. Recalculei com `python3 -I` todos os números dos 6 JSON (abaixo). As linhas citadas no §3 batem com os arquivos. Única imprecisão: "17 linhas" (L3) |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Onda de pesquisa: nada foi medido por mim no jogo. A tabela abaixo repete os números da linha de base J00.1 que o dossiê cita na §15. Eu os recalculei dos JSON em `docs/gauntlet/jogo/base/benchmark/`. **A J00.1 ainda não foi julgada.** Os contadores são derivados, não do Filament. RTX 3060, 5 repetições, load average 5,73 a 8,20. Medianas das 5 repetições, em ms.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,209 | — | 5,007 | 15,995 | 0,041/0,002/0,093/0,011 | 0,737 p50 / 0,990 p99 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,164 | — | 4,452 | 18,725 | 0,044/0,002/0,084/0,011 | 0,737 / 0,925 (1 repetição 1,518) | 274 | 98 663 | 15,91 | é a base | — |
| alto (evo-sedan arcade) | padrão | Vulkan FL3 | 1920×1080 | 1,390 | — | 5,191 | 10,499 | 0,048/0,002/0,109/0,012 | 0,829 / 0,952 | 356 | 112 388 | 16,28 | é a base | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 8 | A §15 é boa e confere. Ela confronta cada limite do baixo com a J00.1, mostra o que a medição **não** é (cena incompleta, proxy da 3060, `flushAndWait` impede decidir H4, textura sem mips, máquina carregada) e marca tudo como "medido na J00.1, não julgado". Refiz cada número contra os JSON. Batem GPU p50/p99, 1,518, 9,1 e 13,97 ms, CPU por fase, 13 de 20 repetições de `ui` acima de 0,5, draws 46 % a 59 %, triângulos 30 % a 35 %, memória ≈ 4 %, materiais 6,75× a 7,5×, instâncias 2,8× a 3,6×, 7,05 µs por draw (6,24 a 7,44), H4 0,325 ms, 1,125× entre os perfis e 10 de 20 picos acima de 16,7 ms. As faixas da §3.2 agora estão certas, placa por placa (N2). Perde nota por dois motivos. (1) A regra de leitura dos limites não foi fechada (M1, médio). Os limites de CPU não dizem o percentil, o limite de GPU não diz como agregar 5 repetições, e por isso o próprio dossiê se contradiz sobre o que a J00.1 viola. (2) Draws, triângulos, memória e CPU por categoria continuam **hipótese**. Isso é honesto e é teto da evidência, mas o "10 exige" pede limites com fonte | `ORCAMENTO.md:10`, `:86-91`, `:236`, `:255-270`, `:274-277`, `:285-287`; JSON da J00.1 |
| 12 | Documentação e retomada | 8 | O dossiê se retoma sozinho, e o RELATORIO-3 é exato. Conferi todas as linhas citadas e todas as contagens. N2 a N10 foram corrigidos. O N11 foi corrigido no texto e, pelo `35fecb0`, no CHANGELOG (`:7-10`) e no ROADMAP (`:74`). O N1 ficou quase todo resolvido: agora há resoluções por preset do F1 2013, recursos do preset high do GRID Autosport, HD 7850 e 750 Ti com 1 % low e GTX 660 no Dirt: Showdown. O que falta está declarado como "não encontrado", com a lista do que foi buscado. Perde nota por resíduos leves. Uma lacuna ficou velha em `hardware-2014.md` (L1). Os intervalos da §15 usam dois métodos (L2). O relatório tem uma contagem errada (L3). O cabeçalho do ESTADO está desatualizado (L4). O registro de licenças está incompleto (L5) | `referencias-visuais.md:8`, `:43-91`, `:150-155`; `RELATORIO-3.md`; `git show 8003dd6:CHANGELOG.md` |

Média ponderada: (8×8 + 5×8) ÷ 13 = 8,00 · Teto pior critério: 9 · Teto defeitos: 9 (há médio) · Teto portão: 10 · **Nota final: 8,0**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| M1 | médio | `ORCAMENTO.md:86-91` (§3.3), `:64-67` (§3.2), `:10`, `:285` contra `:258-259`, `:287` | **A regra de leitura dos limites não foi fechada, e a §15 se contradiz por isso.** (a) Os limites de CPU por fase não dizem o percentil (p50 ou p99). O próprio texto nota a falta três vezes ("Falta declarar o percentil", `:256`, `:259`, `:287`) e não a resolve. Declarar isso cabe ao pesquisador, e nenhuma medição é necessária: o critério do perfil é "pior 1 %", e o PLANO pede "ms de CPU por fase […] para 16,7 ms". (b) Por causa disso, a Resposta curta (`:10`) e a §15.3 (`:285`) dizem que materiais e instâncias são "o único limite que a J00.1 mostra violado". Mas `:258` mostra o p99 de `render_submissao` de `evo-sedan` acima do limite de dev nas 10 repetições (2,09 a 2,72 contra 1,75). E `:259` mostra o p99 de `ui` acima de 0,5 em 13 de 20 repetições. (c) O limite de GPU é p99, mas não diz se vale por repetição ou para a mediana das 5. Uma repetição de `opala` dá 1,518. Isso **excede** o limite adotado de ≤ 1,5, embora fique abaixo do exato 1,52. O texto chama isso de "encosta" (`:255`, `:284`), e a tabela de leitura de §3.2 (`:75`) põe esse valor na faixa "reprova no pior caso FP32". A conta (1,518 × 9,2 = 13,97 < 14,0) diz que passa. Um leitor do `placar` não sabe se a J00.1 passa ou não no limite de GPU | `min_opengl-fl1_1280x720_*.json`: `render_submissao.p99` de `evo-sedan` 2,0885 a 2,7227; `ui.p99` > 0,5 em 13 de 20; `opala` `gpu_ms.p99` = 1,5176 |
| L1 | leve | `hardware-2014.md:113` | A lacuna ainda diz "**Não encontrado** para GTX 660, HD 7850 e R7 265". A iteração 3 achou HD 7850 (GamersNexus, `referencias-visuais.md` §1.2) e GTX 660 (Dirt: Showdown, §1.1). `referencias-visuais.md:129` e `ORCAMENTO.md:297` já estão certos, e a linha de `hardware-2014.md` não foi alinhada | leitura dos três arquivos |
| L2 | leve | `ORCAMENTO.md:236` contra `:256`, `:258`, `:259`; `RELATORIO-3.md` §4 | A linha 236 diz "Intervalos = menor e maior valor entre as 5 repetições". Algumas células da §15.1 usam outro método sem dizer. A linha 256 usa a mediana por cena e declara isso. Mas o p50 de `render_submissao` "0,084 a 0,094" (`:258`) é a faixa das medianas por cena: entre as repetições, a faixa é 0,0833 a 0,0944. O RELATORIO-3 §4 repete o "0,0843–0,0938" e o "sim 0,040–0,0435" sob o mesmo cabeçalho "menor e maior valor entre as repetições". A diferença é de milésimos e não muda conclusão nenhuma, mas a regra declarada não vale para essas células | `python3 -I` sobre os JSON: `rs50` mín. 0,0833 (`opala`), máx. 0,0944 (`evo-sedan` simcade) |
| L3 | leve | `RELATORIO-3.md` §3, linha do item 12; `ESTADO.md:8` | O texto diz "§15.1 `:249-270` com 17 linhas, uma por limite", e o ESTADO repete "17 limites". A tabela tem **16** linhas de dados (`ORCAMENTO.md:255-270`) | `sed -n 255,270p ORCAMENTO.md \| grep -c '^\|'` = 16 |
| L4 | leve | `ESTADO.md:2` em `8003dd6` | O cabeçalho diz "Commit: `5845416` (veredito J01.2)". O próprio `8003dd6` editou o ESTADO para registrar a J01.3, mas não mudou o cabeçalho. É o mesmo tipo de resíduo do N11(b) | `git show 8003dd6:docs/gauntlet/jogo/ESTADO.md \| head -2` |
| L5 | leve | `referencias-visuais.md:153` | A linha de `google/filament` lista como uso só `filament-hardware-fraco.md` e `tecnicas-orcamento.md`. O `ORCAMENTO.md` também cita headers e RELEASE_NOTES do Filament (`:64`, `:112`, `:148-153`, `:160-162`, `:182-188`). A licença está certa (Apache-2.0), e nada além de fatos entrou | leitura |
| L6 | leve | `referencias-visuais.md:8`, `:54`, `:129`; `ORCAMENTO.md:297` | "R7 265: **não encontrado**" ignora um dado que o próprio dossiê tem. A R7 265 é Pitcairn Pro com 1 024 shaders, como a HD 7850, e tem clock e banda maiores (`hardware-2014.md:25`). Os números da HD 7850 no GRID Autosport (§1.2) servem de **piso por especificação**, desde que marcados como hipótese. A lacuna está declarada como "não encontrado", então não há afirmação sem fonte; falta só usar o dado | `hardware-2014.md:25` (R7 265: 1 024 : 64 : 32, 179,2 GB/s) |

Contagem: bloqueante 0 · grave 0 · médio 1 · leve 6.

## O que procurei e não encontrei

- **Contas da §3.2 e da §1.1.** Refiz todas: 14,0 ÷ 9,2/7,3/6,9/6,6 = 1,52/1,92/2,03/2,12; 16,7 ÷ 9,2 = 1,815; faixas no alvo 10,95–13,87/13,8–17,5, 13,87–15,5/17,5–19,5, 15,5–44,5/19,5–56,1; 3,0 ÷ 2,25 = 1,33 e 2 ÷ 2,25 = 0,89 (N3 certo); 0,67 ÷ 1,5 = 0,44. Sem erro.
- **§15 contra os JSON.** Recalculei, com `python3 -I`, cada campo das 30 repetições. Conferem: GPU p50 0,7301–0,7475; p99 0,8499–1,1346 sem o 1,5176; medianas por cena 0,9247–0,9902; `sim` p99 ≤ 0,0872; `sessao` p99 ≤ 0,0078; `render_submissao` p99 2,0885–2,7227 (`evo-sedan`) e 1,1446–1,3499 (outros); `ui` p99 0,0594–1,0452; draws 274/282/356; triângulos 95 676–112 388; textura 15,907–16,2826; buffers 5,6991–6,4217; materiais 54–60; instâncias 134–175; 7,44/6,24/7,16/6,94/7,05 µs por draw (mediana 7,05); `quadro_ms` p50 1,2087 contra 0,1473 + 0,7373 = 0,8846 (Δ 0,324); 0,8294 ÷ 0,7373 = 1,125; máximo acima de 16,7 em 2 + 1 + 4 + 3 = 10 de 20 repetições (máx. 26,9022); p99 3,99–5,35; `load_average` 5,73–8,20; Release `-O2`, commit `a0cd1b4f0bf9`, preset `padrao`. A J00.1 está marcada como não julgada em `ORCAMENTO.md:10`, `:236` e `:293`, e o juiz dela ainda trabalha (`ondas/J00-infraestrutura/juiz-1/` sem commit, `placar.json` sem linha da J00).
- **Citações de código e docs.** `render-counters.hpp:48-51` são as fórmulas (52 é a declaração), como diz o RELATORIO. `docs/game/README.md:46-95` é a seção do benchmark. `RELATORIO-1.md:86` da J00 é a frase sobre a carga da máquina. `docs/gauntlet/jogo/README.md:63` só aponta para o ORCAMENTO e não cita fonte.
- **Headers do Filament 1.82.0.** `LightManager.h:394` ("doubles the memory usage of all shadow maps"), `:392-398`, `:240` (`mapSize = 1024`), `:251` (`shadowCascades = 1`); `View.h:360` e `:370` (`UTILS_DEPRECATED` em `setSampleCount`/`getSampleCount`), `:383` (`setAntiAliasing` sem marca), `:374` ("Enabled by default"). N8 confere.
- **URLs novas abertas por mim** (`curl`, 16/12/2026, HTTP 200 em todas):
  - **Legit Reviews p. 7:** 70,6/70,5 fps, 88,3/88,4 fps, o "1920×1024" da EVGA, "with and without" GI e o "massive performance penalties" conferem.
  - **GamersNexus:** baixei os dois gráficos (`grid-autosport-bench-high.jpg` e `-ultra.jpg`) e os abri. Os números da 750 Ti, da HD 7850 1 GB e da R7 250X conferem um a um. Também conferem i5-3570K a 4,4 GHz, 340.43 beta, AMD 14.7, três execuções, FRAPS/FRAFS e a definição do "max". Os ms (13,2/14,1/20,0/26,3/27,0/40,0) e as razões 0,91/0,97/1,045 conferem.
  - **Feral ReadMe:** "listed below in order of performance improvement (largest improvement first)" sustenta a leitura de ordem de custo. A lista de 26 itens, com Vehicle Reflections em 23º e 16×/8×/desligado, confere.
  - **Notas da AMD 22.6.1 Win7:** "AMD Radeon HD 7000, and HD 8000 Series" confere, e a página não tem texto de Vulkan.
  - **VideoCardz:** "August 31, 2021 (R470 GA5)" e "through September 2024" conferem.
  - **Notebookcheck GRID Autosport:** "not able to record frame rates below 12.5 fps", "variations of up to 15 %", 5 presets e CMAA conferem, assim como a linha "GeForce GTX 750 Ti, 3770K Desktop-PC 52.6 … 100.1 … 153.6 … 262.4".
  - **Notebookcheck F1 2013:** "avoided at all costs" e os cabeçalhos de resolução por preset conferem.
- **Issue #2631 (N6).** Não refiz o `gh api graphql`; o VEREDITO-2 já tinha achado os números no histórico, e o texto novo descreve o caminho certo.
- **GPL e ADR-36.** As linhas novas do diff citam só `brycejmurrin/f1-game`, `KhronosGroup/glTF` e `sceneview/sceneview`, todas não GPL. `fh2-recompiled` (GPL-3.0) continua só como comportamento em palavras (`referencias-visuais.md:99`, `:116`, `:146`), sem nome de parâmetro nem valor. Não há código, tabela nem constante de projeto GPL, e nenhum número de dirigibilidade (`adr-36-fisica-do-jogo-em-cpp.md`, linhas 21 e 48).
- **Números sem marcação.** Não achei número novo dado como fato sem fonte. A leitura do preset "high" pela captura sem legenda está marcada como inferência (`referencias-visuais.md:85`). O 1 % Time Low do FRAFS como pior 1 % está marcado como hipótese (`:73`, `:132`). A igualdade de presets entre Notebookcheck e GamersNexus também está marcada como hipótese (`:75`).

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01. O orçamento cobre os três presets, a regra do proxy é coerente com o pior caso, e agora há uma comparação honesta com a primeira medição. Falta fechar a regra de leitura (M1). A validação em placa real segue com a J00 e com a validação humana.
- **P2** (gráfico de ponta no orçamento): **atendido**. As técnicas estão mapeadas para recursos do Filament. Agora há também os recursos de um preset real de época (GRID Autosport high) com fps em duas placas do perfil.
- **P5** (retomada por outro modelo): **atendido**, com resíduos leves (L1 a L4).
- **P4, P6, P7, P8, P9**: não são objeto desta onda.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-2 | Situação conferida | Evidência |
|---|---|---|
| N1 (médio) | **corrigido no essencial**. Foram feitos F1 2013 por preset, recursos do GRID Autosport high e max, HD 7850 e 750 Ti com 1 % low, e GTX 660 no Dirt: Showdown com os limites declarados. O que sobra está declarado como "não encontrado" (lista por preset, R7 265) → L6, leve | `referencias-visuais.md:8`, `:43-91`; gráficos do GamersNexus; Legit Reviews |
| N2 | **corrigido** | `ORCAMENTO.md:8`, `:68`, `:75`, `:76`, `:196`, `:225` |
| N3 | **corrigido** | `ORCAMENTO.md:35` |
| N4 | **corrigido** | `hardware-2014.md:9`, `:52` |
| N5 | **corrigido** | `hardware-2014.md:110`; `ORCAMENTO.md:137`, `:213` |
| N6 | **corrigido** | `tecnicas-orcamento.md:103` |
| N7 | **corrigido** | `referencias-visuais.md:38`, `:42`, `:48`; Notebookcheck |
| N8 | **corrigido** | `filament-hardware-fraco.md:66`, `:89`; headers |
| N9 | **corrigido**. As fontes sem página aberta agora estão rebaixadas a "só resumo de busca" | `hardware-2014.md:50-53` |
| N10 | **corrigido**. O `google/filament` também foi registrado, com uso incompleto → L5 | `referencias-visuais.md:150-155` |
| N11 | **corrigido** (a) no texto; (b) e (c) no `35fecb0`. O cabeçalho do ESTADO voltou a ficar velho no `8003dd6` → L4 | `ORCAMENTO.md:25`, `:298`; `CHANGELOG.md:7-10`; `ROADMAP.md:74` |
| Item 12 (teto estrutural) | **em parte**. A §15 confronta os limites com a J00.1. Os limites continuam hipótese, porque a cena é incompleta e o proxy é a 3060. O texto novo trouxe M1 | `ORCAMENTO.md:232-289` |

**Regressões:** nenhuma. Nada que estava certo no VEREDITO-2 ficou errado. M1, L2 e L3 nasceram do texto novo (§15 e RELATORIO-3). L1 é uma lacuna antiga que o texto novo deixou desatualizada. L4 repete um resíduo que o `35fecb0` tinha corrigido; não é regressão de conteúdo, porque o cabeçalho continua apontando para o último veredito.

## Para chegar a 10

1. **M1.** Em §3.3, declarar o percentil de cada limite de CPU (proposta: p99, coerente com "pior 1 %"; marcar como hipótese de projeto). Em §3.2, declarar como o `gpu_ms` p99 de 5 repetições é lido: por repetição, pela mediana (o JSON já traz `agregado.quadro_ms_p99_mediana_das_repeticoes`) ou pelo pior. Dizer se o limite é 1,5 ou 1,52, e alinhar a linha `:75` da tabela de leitura. Com essa regra, reescrever a §15 (`:255`, `:258`, `:259`, `:284-287`) e a Resposta curta (`:10`), para que digam a mesma coisa sobre o que a J00.1 viola.
2. **L1.** Alinhar `hardware-2014.md:113` com `referencias-visuais.md:129`: HD 7850 no GRID Autosport (§1.2) e GTX 660 no Dirt: Showdown (§1.1). Só a R7 265 fica sem dado.
3. **L2.** Na §15.1 e na tabela do relatório, usar um método só (faixa entre repetições) ou marcar cada célula que usa mediana por cena (`:258` p50: 0,083 a 0,094 entre repetições).
4. **L3.** Corrigir "17 linhas" e "17 limites" para 16, no RELATORIO da próxima iteração e no ESTADO.
5. **L4.** Atualizar o cabeçalho do ESTADO no mesmo commit que entrega a iteração.
6. **L5.** Acrescentar `ORCAMENTO.md` à coluna "Onde é usado" da linha `google/filament`.
7. **L6.** Usar a HD 7850 (§1.2) como piso por especificação da R7 265, com a conta de `hardware-2014.md:25` e marcado como hipótese, ou dizer por que não serve.
8. **Critério 2, teto estrutural** (não é defeito desta iteração). Os limites de draws, triângulos, memória e CPU por categoria só deixam de ser hipótese com a cena completa medida (8 carros distantes, cenário) e com a J00.1 julgada. Isso impede o 10 no critério 2 até a J00 entregar a medição. Se o juiz da J00.1 reprovar a medição, a §15 precisa ser refeita.

## Validações humanas pendentes

- Nenhuma GPU do perfil mínimo está disponível (só a RTX 3060). Todo limite de GPU depende de H1 até haver placa real. Isso não pune a onda: é a validação humana prevista no README, seção 5.
- O veredito da J00.1 (outro juiz) decide se os números da §15 valem. Enquanto este veredito era escrito, o juiz da J00.1 acrescentou ao `placar.json` um veredito (6,6) e uma auditoria (3,0). No `8003dd6` a J00.1 ainda não tinha veredito, e o dossiê estava certo ao dizer "não julgada". A próxima iteração deve reconferir a §15 contra o `VEREDITO-1` da J00.
- A pesquisa da Steam de nov/2026 foi conferida pelo VEREDITO-1. Reconferir na data de qualquer decisão de produto.
