# Veredito — Onda J01, iteração 2
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-16 · Commit avaliado: b7aca74

Escopo: `git diff be2279e..b7aca74 -- docs/research/jogo docs/gauntlet/jogo`. Isso dá os 5 arquivos do dossiê, o `RELATORIO-2.md`, o `ESTADO.md` e uma linha do `README.md` do jogo. O intervalo também traz o commit `1cb09b7` (trilho do estúdio, `docs/research/customizacao/` e `docs/gauntlet/` raiz). Esse commit não é desta onda e ficou de fora. Avaliei o dossiê inteiro (5 arquivos), não só o diff.

## Portões

O diff não toca código. `git diff --stat be2279e..b7aca74 -- game/ src/ scripts/ package.json package-lock.json` sai vazio. Os portões que medem código dariam o mesmo resultado da base. A árvore de trabalho tem mudanças de outras threads sem commit e load average de 16,91 às 15:26. Rodar os portões agora mediria outra coisa. Mantenho a decisão do VEREDITO-1.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: onda sem código | diff vazio em `game/` (comando acima) |
| Determinismo bit a bit e 9 aceites | não se aplica: onda sem código | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | `ORCAMENTO.md:232` |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: sem C++ no diff | — |
| Nenhuma dependência sem ADR | **verde** | o diff não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Reproduzi `grep -ci hipótese` (7/13/50/7/10) e `grep -c http` (5/8/1/13/13): batem com o RELATORIO-2 §6. `grep "2,3 ms"` dá só `ORCAMENTO.md:8` e `:79`, como diz o §2. `grep EnvMapFrequencyScale\|de 1 a 6\|PR #60\|PR #69` não acha nada. As licenças via `gh api` batem. As linhas citadas no §3 batem com os arquivos |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Não se aplica: onda de pesquisa. Nada foi medido no jogo, e o dossiê não apresenta nenhum número de quadro como medido (`filament-hardware-fraco.md:190`, `ORCAMENTO.md:10`, `:232`).

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | — | — | — | — | — | — | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 8 | O defeito grave saiu. O limite do baixo na 3060 agora vem do pior caso do próprio dossiê (14,0 ÷ 9,2 = 1,52 → ≤ 1,5 ms). Cada faixa mostra a conta, e o erro anterior ficou registrado. Refiz todas as contas: limites 1,52/1,92/2,03/2,12/3,04/3,84/6,09; draws 595/850/2 550 e somas 544/830/2 450; triângulos 324 mil/600 mil/1,5 mi; sombras 4/32/48/192 MiB; alvos de render 7,37/3,69/16,6/8,3 MB; 1080p 2,25× e 0,67 ms. Tudo fecha. O atlas e o VSM agora têm a justificativa certa. Perde nota por três motivos. (1) Os rótulos da tabela de leitura de §3.2 estão imprecisos (N2), no sentido conservador. (2) Uma frase de §1.1 está errada (N3). (3) A maior parte dos limites de draws, triângulos e memória continua **hipótese**. Isso está marcado e é honesto, mas o "10 exige" pede limites com fonte. | `ORCAMENTO.md:8`, `:62-79`, `:101-111`, `:119-126`, `:150-152`; `hardware-2014.md:90-99` |
| 12 | Documentação e retomada | 7 | O dossiê continua retomável. O RELATORIO-2 é exato: conferi cada linha citada e as contagens. As correções de D1, D3, D5 a D13 foram feitas e ficaram registradas no texto. Perde nota por três motivos. (1) A pergunta §4 do PLANO segue respondida só em parte (N1, médio). (2) Há resíduos de D4 e D14 (N4, N11). (3) Achei defeitos leves de fonte e reprodutibilidade que o VEREDITO-1 não tinha apontado (N6 a N10). O CHANGELOG e o ROADMAP não registram a J01. | `referencias-visuais.md:28-48`; `RELATORIO-2.md`; `git show b7aca74:CHANGELOG.md` |

Média ponderada: (8×8 + 5×7) ÷ 13 = 7,62 · Teto pior critério: 8 · Teto defeitos: 9 (há médio) · Teto portão: 10 · **Nota final: 7,6**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| N1 | médio | `referencias-visuais.md:28-48`, `:50-57`, `:86-87` (PLANO §4; resíduo de D2) | O PLANO pede **resolução, fps e recursos gráficos** dos jogos de corrida que rodavam no perfil mínimo. Agora há fps da 750 Ti e da HD 4600 no GRID 2 e no GRID Autosport, e da HD 4600 no F1 2013. Os números conferem. Seguem sem resposta três coisas. (a) GTX 660, HD 7850 e R7 265: "não encontrado", com as fontes buscadas listadas. (b) A resolução por preset do F1 2013. (c) Os **recursos gráficos** (sombras, reflexos, AO, pós) dos jogos que têm fps medido. A §2 só descreve jogos de console (Forza 4, FH2, GT5), que não rodam no perfil. A meta "responde a todas as perguntas" segue parcial. | PLANO §4; WebFetch das duas páginas da Notebookcheck em 16/12/2026 |
| N2 | leve | `ORCAMENTO.md:68`, `:75`, `:76`, `:8`, `:195`, `:224` | Os rótulos da tabela de leitura de §3.2 estão imprecisos. Todos erram no sentido conservador, sem risco de aprovar um orçamento estourado. (a) A linha 68 chama o 1,9 ms (GTX 660, 7,3×) de "o mais favorável das três placas", mas 7,3× é o fator **menos** favorável do Time Spy; o mais favorável é 6,6× → 2,12 ms. (b) "Acima de 1,9 reprova nos cenários medidos (Time Spy e FP32)" é falso entre 1,9 e 2,03 ms (750 Ti no Time Spy, 6,9×) e entre 1,9 e 2,12 ms (HD 7850, 6,6×), que a própria linha 68 lista. A mesma célula ainda diz "reprova" e "inconclusivo" ao mesmo tempo. (c) A linha 75 diz que, entre 1,5 e 1,9, o pior caso fica "acima de 14,0 e de 16,7 ms". Só passa de 16,7 com `m` > 1,82 (16,7 ÷ 9,2). | aritmética: 14,0 ÷ 6,9 = 2,03; 14,0 ÷ 6,6 = 2,12; 16,7 ÷ 9,2 = 1,815 |
| N3 | leve | `ORCAMENTO.md:35` | "O conteúdo do baixo teria de custar no máximo 1/2,25 (≈ 44 %) [...] que é o que o médio [...] já recebe por definição." Está errado. O médio tem GPU 2× e 2,25× de pixels. O conteúdo dele, medido a 720p, cabe em 3,0 ÷ 2,25 = 1,33 ms, ≈ 89 % do baixo, não 44 %. | aritmética sobre `ORCAMENTO.md:67` |
| N4 | leve | `hardware-2014.md:9` contra `:52` (resíduo de D4) | A Resposta curta afirma "GCN 1.0 no Windows até [Vulkan] 1.1" como fato, mas a tabela declara a questão "não resolvida". A contradição declarada (1.1 × 1.2) também não é a da fonte. O corpo da Wikipedia resolve o 1.2: ele exige GCN de 2ª geração e Adrenalin 20.1. A contradição real fica no 1.1: "Vulkan 1.1 is supported for all with GCN" contra "Vulkan 1.1 requires actual 2nd Gen. of GCN or higher (here only HD 7790)". A Wikipedia não cita o "Adrenalin 18.3.3". | WebFetch de <https://en.wikipedia.org/wiki/Radeon_HD_7000_series> em 16/12/2026 |
| N5 | leve | `hardware-2014.md:110`; `ORCAMENTO.md:136`, `:212` | O texto diz que "a variante de 1 GB estoura o orçamento de 512 MB" e que "não cabe nestes 512 MB com sobra". 512 MB cabem em 1 GB. Falta a conta que sustenta a frase (reserva do sistema e do driver, alvos fora do `textura_mb`). Está marcado como hipótese, mas a frase não fecha. | leitura |
| N6 | leve | `tecnicas-orcamento.md:103` | Os números de Monza (153–165 draws; 255 827–342 723 triângulos) existem, mas só no **histórico de edição** da issue #2631, nas versões de 17/10 a 03/11/2026. O corpo atual, reescrito em 04/11/2026, e os comentários não os trazem. Quem abrir a URL citada não encontra os números. | `gh api graphql … userContentEdits` (achei a frase "The initial Monza captures recorded 153–165 draw calls and 255,827–342,723 triangles"); `gh api …/issues/2631` (corpo atual sem os números) |
| N7 | leve | `referencias-visuais.md:37`, `:41` | O 12,5 fps da HD 4600 no ultra é marcado como "pode ser piso, **hipótese**" (Autosport) ou dado como medido (GRID 2). As duas páginas da Notebookcheck dizem que o benchmark interno não registra menos de 12,5 fps. O valor é piso **com fonte**, nos dois jogos. Os outros números conferem com a linha de mediana do banco de dados (HD 4600: 89,65/32,3/17,2, n = 3–4). | WebFetch das páginas 94039 e 120113 |
| N8 | leve | `filament-hardware-fraco.md:89`, `:66` | (a) `setAntiAliasing` aparece como "(obsoleto)", mas `View.h:373-383` não o marca assim. O obsoleto é o `setSampleCount` (`View.h:358`, `:370`). (b) `vsm.elvsm`: o texto diz "dobra a memória do mapa (doc, 400-407)", mas a doc está em `LightManager.h:392-395` e diz que dobra a memória de **todos** os mapas de sombra. A §2.3 já diz isso certo. | headers 1.82.0 |
| N9 | leve | `hardware-2014.md:50-53` | Há fontes sem URL: VideoCardz (R470 GA5), Phoronix e Tom's Hardware (fim do suporte a Maxwell), igorslab, notícia do TechPowerUp, "segurança até out/2028 (uma fonte)" sem nome, e "Vulkan 1.3 listado" da 750 Ti sem a fonte. É reprodutibilidade. | leitura |
| N10 | leve | `referencias-visuais.md:3`, `:94-103` | A linha 3 diz que a licença de cada fonte de código consultada está na §5. Faltam três: `sceneview/sceneview` (Apache-2.0; `filament-hardware-fraco.md:208`, `tecnicas-orcamento.md:33`), `cinnabar-mc/cinnabar` (NOASSERTION; `hardware-2014.md:53`) e a issue `KhronosGroup/glTF#1278`. Nenhuma é GPL, e só entraram fatos. | `gh api repos/<dono>/<nome> --jq .license.spdx_id` |
| N11 | leve | `ORCAMENTO.md:237`; `RELATORIO-2.md` §3 D14 e §7; `ESTADO.md:2`; CHANGELOG e ROADMAP | (a) O ORCAMENTO diz que o README "não foi editado" e fala das "fontes sem URL que ele cita". O `b7aca74` editou o `README.md:63` (link para o ORCAMENTO), e essa linha não cita fonte nenhuma. O resíduo de D14 atribuído ao README não existe, e a frase ficou falsa. (b) O cabeçalho do ESTADO ainda diz "Commit: veredito J01.1". (c) Nem o CHANGELOG nem o ROADMAP registram a J01, no `b7aca74` e na árvore atual. O critério 12 e o AGENTS.md pedem esse registro. | `git diff be2279e..b7aca74 -- docs/gauntlet/jogo/README.md`; `git show b7aca74:CHANGELOG.md \| grep -i J01` (vazio) |

Contagem: bloqueante 0 · grave 0 · médio 1 · leve 10.

## O que procurei e não encontrei

- **Contas do ORCAMENTO.** Refiz todas (lista no critério 2). Também conferi: H3 move o teto de 297 a 7 829 draws; CPU 8,5 ÷ 2 = 4,25; 16,7 ÷ 8,5 = 1,96×; 8,5 + 14,0 − 16,7 = 5,8; HD 4600 = 1 276 ÷ 195 = 6,5× abaixo da 750 Ti; 9 carros × 21 MiB ≈ 190 MB = 49 % de 384; carros 1,19× a 1,60× o limite. Sem erro além de N2 e N3.
- **H1.** Time Spy 8 754 ÷ 1 334/1 276/1 194/195 = 6,56/6,86/7,33/44,9. FP32 12 740 ÷ 1 388,8/1 881,6/1 761,3/1 843,2 = 9,17/6,77/7,23/6,91. GFLOPS 640×2×1,085 = 1 388,8 e 640×2×1,02 = 1 305,6. Tudo confere. A reescrita de H1 (1/6 era otimista) está certa.
- **Headers do Filament 1.82.0.** Conferi linha a linha `Renderer.h:92`, `LightManager.h:240`, `:251`, `:276`, `:392-400`, `Options.h:73-77`, `:80-105`, `:142`, `:206`, `:404`, `:440`, `:539`, `:569`, `:684`, `:729-733`, `:750-752`, `View.h:301`, `:323`, `:345-347`, `:374`, `:383`, `:398`, `:412`, `:456-458`, `:461`, `:485`, `:498`, `:512`, `:526`, `:554`, `:583`, `:605`, `:667-671`, `:675`, `RenderableManager.h:406-412`, `:417`, `:627`, `:653`, `IndirectLight.h:269`, `Engine.h:435`, `:839` e `:949`. Tudo certo, exceto N8. As correções de D6, D8 e D9 conferem.
- **RELEASE_NOTES v1.82.0** (baixado com `gh api … ?ref=v1.82.0`, 2 051 linhas). Linha 1021 = "## v1.23.2"; linha 1027 = "Merge identical backend `RenderPrimitives` together"; `variantFilter: [vsm]` na seção v1.82.0 (linha 13); instanciação automática em v1.25.1 (`:990-992`). Confere.
- **`matinfo`.** 36 shaders Metal no arquivo (#0 a #35), 18 por perfil. A correção de D10 confere.
- **URLs abertas.** Notebookcheck GRID 2 e GRID Autosport: os números da 750 Ti e da mediana da HD 4600 conferem (só N7). Gentoo Wiki: "OpenGL 4.6 requires media-libs/mesa 20.0.0 or higher" confere. Wikipedia Radeon HD 7000: infobox de OpenGL e nota do Geeks3D conferem (N4 só sobre o Vulkan). Intel 18369: `win64_15.40.5171.exe`, 5/2/2021, lista sem a HD 4600 confere. PR anima #190: 24,2 M de índices e 21 ms contra 48 K e 1,0 ms; M2, MoltenVK 1.4.1, Debug; outra medição em 4K. Confere. PR crabbyengine #100: o mesmo padrão nas passadas de profundidade, principal e sombra confere.
- **GPL e ADR-36.** `fh2-recompiled` é GPL-3.0 e agora aparece só como comportamento em palavras (`referencias-visuais.md:56`, `:73`, `:100`), sem nome de parâmetro nem valor. Não há código, tabela nem constante de projeto GPL. Não há números de dirigibilidade nem dos projetos do ADR-36 (`adr-36-fisica-do-jogo-em-cpp.md:21`, `:40`). As outras licenças são Apache-2.0, MIT e NOASSERTION, e delas só entraram fatos.
- **Números sem marcação.** Não achei número novo apresentado como fato sem fonte. H2, H3, H4, o formato do texel e os limites por categoria estão marcados como hipótese.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** para o escopo da J01. O orçamento existe para os três presets, e a regra do proxy de GPU agora é coerente com o pior caso do dossiê. A validação em placa real segue com a J00 e com a validação humana.
- **P2** (gráfico de ponta no orçamento): **atendido em parte**. As técnicas e o mapeamento para recursos do Filament estão feitos. Faltam os recursos gráficos e os fps nas outras placas do perfil (N1).
- **P5** (retomada por outro modelo): atendido para o dossiê, com resíduos leves (N11).
- **P4, P6, P7, P8**: não são objeto desta onda.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-1 | Situação conferida | Evidência |
|---|---|---|
| D1 (grave) | **corrigido**. Resta imprecisão de rótulo, conservadora (N2) | `ORCAMENTO.md:8`, `:67`, `:74`, `:79`, `:195`, `:222` |
| D2 | **em parte** → N1 (médio) | `referencias-visuais.md` §1.1 |
| D3 | **corrigido** | `hardware-2014.md:8`, `:90-99`; `ORCAMENTO.md:43` |
| D4 | **em parte**: VRAM, OpenGL da GCN 1.0 e ramo Intel resolvidos; o Vulkan sobra → N4 | `hardware-2014.md:23`, `:52-53` |
| D5 | **corrigido** | `ORCAMENTO.md:111`; RELEASE_NOTES `:1027` |
| D6 | **corrigido** | `filament-hardware-fraco.md:73`; `ORCAMENTO.md:152`; `View.h:667-671` |
| D7 | **corrigido** | `grep` sem ocorrência; `referencias-visuais.md:56`, `:73`, `:100` |
| D8, D9 | **corrigidos** | `View.h:345-347`, `:456-458`, `:323`; `LightManager.h:276` |
| D10 | **corrigido** | `matinfo` |
| D11 | **corrigido** (595 → 600 declarado; médio com 10 carros = 830) | `ORCAMENTO.md:101-109` |
| D12 | **corrigido** (192 MiB) | `ORCAMENTO.md:150` |
| D13 | **corrigido** | `referencias-visuais.md:7`, `:24-26` |
| D14 | **corrigido** (URLs, licenças, orçamento do 1080p60). O resíduo citado sobre o README não existe → N11 | `tecnicas-orcamento.md:63`, `:86`, `:103`; `ORCAMENTO.md:23-37` |

**Regressões:** nenhuma. Nada que estava certo no VEREDITO-1 ficou errado. N6 a N10 já existiam em `203e4b1` e não tinham sido apontados. N2, N3 e N11(a) nasceram do texto novo, mas não pioram o que existia: N2 erra no sentido conservador e substitui um erro grave.

## Para chegar a 10

1. **N1.** Para pelo menos o GRID 2 e o GRID Autosport, descrever em palavras, com fonte, os recursos gráficos (sombras, reflexos, AO, pós, MSAA) de cada preset medido. Registrar a resolução por preset do F1 2013. Para a GTX 660 e a HD 7850, buscar fps em outra fonte (análises de lançamento de 2012 com GRID, Dirt Showdown ou F1 2012) ou declarar cada célula como "não encontrado", com a lista do que foi buscado (já feito em parte).
2. **N2.** Reescrever os rótulos de §3.2. A linha 68 deve dizer "Time Spy, placa mais fraca (GTX 660)". A faixa de 1,9 a 2,12 deve ficar como "reprova na GTX 660; passa na 750 Ti até 2,03 e na HD 7850 até 2,12 pelo Time Spy". A linha 75 deve dizer que só passa de 16,7 ms acima de 1,82. Alinhar `:8`, `:195` e `:224`.
3. **N3.** Corrigir `ORCAMENTO.md:35`: o médio cabe em ≈ 89 % do conteúdo do baixo (3,0 ÷ 2,25 = 1,33 ms a 720p), não em 44 %.
4. **N4.** Na Resposta curta, marcar o Vulkan da GCN 1.0 no Windows como não resolvido (1.0 ou 1.1). Corrigir a descrição da contradição: o 1.2 exige GCN 2 pelo próprio corpo do artigo.
5. **N5.** Dar a conta da variante de 1 GB (reserva do SO e do driver, alvos, sombras) ou trocar a frase por "cabe, com folga não estimada".
6. **N6.** Citar a revisão da issue #2631 que contém os números (edição de 17/10/2026, no histórico) ou outra fonte permanente.
7. **N7.** Tratar o 12,5 fps da HD 4600 como piso com fonte nos dois jogos ("< 12,5", segundo a Notebookcheck).
8. **N8.** Tirar "(obsoleto)" do `setAntiAliasing`. Corrigir a linha do `elvsm` para `LightManager.h:392-395` ("todos os mapas").
9. **N9.** Dar URL às fontes de `hardware-2014.md:50-53` ou rebaixá-las a "via resumo de busca".
10. **N10.** Completar o registro de licenças com `sceneview/sceneview`, `cinnabar-mc/cinnabar` e `KhronosGroup/glTF`.
11. **N11.** Corrigir `ORCAMENTO.md:237` e o §7 do relatório da próxima iteração (o README foi editado e não cita fontes). Atualizar o cabeçalho do ESTADO. Registrar a J01 (dossiê e orçamento) no CHANGELOG e o estado da onda no ROADMAP.
12. **Critério 2, teto estrutural.** Os limites de draws, triângulos, memória e CPU por categoria só deixam de ser hipótese com a medição da J00 ou com fonte externa. Isso não é defeito desta iteração, mas impede o 10 no critério 2 enquanto não houver medição.

## Validações humanas pendentes

- Nenhuma GPU do perfil mínimo está disponível (só a RTX 3060). Todo limite de GPU depende de H1 até haver placa real. Não pune a onda; é a validação humana prevista no README, seção 5.
- A pesquisa da Steam de nov/2026 (750 Ti 0,16 %, HD 4600 0,16 %) foi conferida pelo VEREDITO-1. Reconferir na data de qualquer decisão de produto.
