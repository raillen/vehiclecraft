# Veredito — Onda J01, iteração 9
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 269e8ba

Escopo: `git diff 44808b0..269e8ba -- CHANGELOG.md docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-9.md docs/gauntlet/jogo/ESTADO.md`. O `git diff --stat 44808b0..269e8ba` tem só 3 arquivos `.md`:

- `CHANGELOG.md`: 2 linhas trocadas (`:24-25`).
- `RELATORIO-9.md`: novo, com 104 linhas.
- `ESTADO.md`: 4 linhas trocadas.

Li o RELATORIO-9 inteiro, o diff do CHANGELOG e o do ESTADO. Rodei o script da §2 do RELATORIO-9 tal como está, sem mudar nada. Depois rodei uma segunda conferência com outro parser (`marked` 16.4.2, `gfm: true`) e um contador de células no Markdown bruto escrito por mim.

## Portões

A entrega não tem código. Os portões que medem código ficam fora, como nos vereditos 1 a 8.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: a entrega não tem código | `git diff --stat 44808b0..269e8ba`: 3 arquivos `.md` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: não há C++ na entrega | — |
| Nenhuma dependência sem ADR | **verde** | a entrega não adiciona dependência; o `markdown_it` só foi usado para conferir, fora do projeto |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Refiz cada número do RELATORIO-9 com meus comandos e todos batem. Ver "O que procurei e não encontrei" |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Esta onda é de pesquisa, então não medi nada no jogo. Os 6 JSON em `docs/gauntlet/jogo/base/benchmark/` não mudaram nesta entrega. A tabela é a mesma do VEREDITO-8: linha de base da J00.1, RTX 3060, load average de 5,73 a 8,20 e tempos **não reproduzíveis**. Na hora deste veredito o load average era 3,90, 3,10 e 2,17, o que não importa porque não houve medição. Os valores estão em ms. Antes da barra vem a mediana das 5 repetições e depois dela o pior valor. Conferi o `máx` nos JSON: o pior das 5 repetições é 17,6527 no `evo-sedan` e 26,9022 na `opala`.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx (pior das 5) | CPU ms p99 (sim/sessão/render/UI) | GPU ms p99 | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 17,6527 | 0,0818 / 0,0074 / 2,5115 / 0,8836 | 0,9902 / 1,1346 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,9022 | 0,0781 / 0,0069 / 1,2808 / 0,0919 | 0,9247 / 1,5176 | 274 | 98 663 | 15,91 | é a base | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só a parte "limites com fonte") e ao **12** (`PLANO.md:67-69`). Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | Nenhum limite mudou. `git diff --stat 44808b0..269e8ba -- docs/research` está vazio. As contagens de `ORCAMENTO.md`, `hardware-2014.md`, `referencias-visuais.md`, `filament-hardware-fraco.md` e `tecnicas-orcamento.md` são as mesmas do `f0aaeeb`. O teto de 9 é estrutural e **não é defeito da J01**: falta medir a cena completa, controlar a carga da máquina e medir H1, H3 e H4 (itens 1 a 3 de "Para chegar a 10") | `ORCAMENTO.md:360-362`; contagens refeitas por mim |
| 12 | Documentação e retomada | 10 | **Os três leves do VEREDITO-8 estão corrigidos e não achei defeito novo.** L1: a frase nova é a que o VEREDITO-8 pediu. L2: o relatório tem as 8 seções do FORMATOS, e o script da §2, rodado sem mudanças, dá exatamente as saídas que o relatório declara. Um segundo parser dá o mesmo resultado. L3: o CHANGELOG bate com o `placar.json` em hashes, notas e estado. O ESTADO está coerente e o ROADMAP já descreve a iteração 9. Um modelo novo retoma a J01 só pelos documentos | `RELATORIO-9.md:68-70`; `CHANGELOG.md:24-25`; `placar.json`; `ESTADO.md:2-6`; `ROADMAP.md:112` |

Média ponderada: (8×9 + 5×10) ÷ 13 = 122 ÷ 13 = 9,3846 · Teto pior critério: 9 + 1 = 10 · Teto defeitos: 10 (nenhum) · Teto portão: 10 · **Nota final: 9,3**

Conta pela A.4: mínimo(9,3846; 10; 10; 10) = 9,3846. Truncado a uma casa, dá **9,3**.

## Defeitos

Nenhum.

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 0.

## O que procurei e não encontrei

- **L1: a frase sobre o comando da `:180`.**
  - O texto está em `RELATORIO-9.md:68`. Ele diz que o comando renderizado da `:180` tem "o mesmo regex ERE" e "o mesmo resultado (`23`)" que o bloco cercado. Diz também que o comando da `:180` usa `ORCAMENTO.md` relativo e roda dentro de `docs/research/jogo/`. Já os comandos da raiz usam `docs/research/jogo/ORCAMENTO.md` e terminam com `| wc -l`.
  - É o que o item 1 de "Para chegar a 10" do VEREDITO-8 pediu, quase palavra por palavra.
  - A frase abre com "Frase exata em relação ao `RELATORIO-8.md:17`". Por isso, "o bloco cercado" e "os comandos abaixo" se referem ao bloco `bash` da §3 do RELATORIO-8, que de fato fica abaixo da `:17` e tem os dois comandos da raiz com `| wc -l`. Lida nesse quadro, a frase é exata. **Não conto como defeito.**
  - Conferi o lado do HTML. O `<code>` da `:180`, extraído do HTML, dá **23** rodado em `docs/research/jogo/` e **0** rodado da raiz, com `grep: ORCAMENTO.md: Arquivo ou diretório inexistente`. É exatamente a diferença que a frase descreve.
- **L2: as 8 seções do FORMATOS.** `grep -n '^## '` no RELATORIO-9 dá 8 seções, na ordem de `FORMATOS.md:40-49`: base e HEAD, comandos, defeitos, desempenho, capturas, medido × hipótese, não verificado e arquivos tocados.
- **L2: o script da §2, rodado tal como está.** Extraí o bloco `bash` do RELATORIO-9 com `awk` (37 linhas) e rodei da raiz com `bash`, que terminou com código 0. Saída:
  - `markdown_it: 3.0.0`;
  - `tables=9/21/7/10/8/3/3`, todas com `html_mismatches=0`;
  - `<code>` da `:180` ⇒ **23**;
  - os dois `<code>` da tabela do RELATORIO-9 ⇒ **23** e **48**.

  É idêntica à tabela da §2.
- **L2: a mesma conferência com um segundo parser.**
  - Renderizei com `marked` 16.4.2 (`gfm: true`) o `referencias-visuais.md`, o RELATORIO-9, o `CHANGELOG.md` e o `ESTADO.md`. Nenhuma tabela tem linhas com número diferente de células.
  - Extraí os `<code>` do HTML do `marked` e os rodei sem mudar nada. O da `:180` dá **23** em `docs/research/jogo/`. Os dois da raiz dão **23** e **48**.
- **Limite da conferência por HTML (registro, não defeito).**
  - Testei uma tabela com uma linha de 3 células e outra de 1 célula debaixo de um cabeçalho de 2. O `markdown_it` corta a célula a mais e completa a que falta. O `marked` faz o mesmo, porque segue a especificação GFM.
  - Por isso `html_mismatches=0` sai verdadeiro por construção e não detecta célula perdida no texto-fonte. O RELATORIO-9 só afirma que a contagem é uniforme, o que é verdade. Ele não diz que nenhuma célula se perdeu.
  - Para cobrir esse buraco, rodei meu contador de pipes não escapados no Markdown bruto, ignorando blocos cercados. Rodei em `docs/research/jogo/*.md`, `RELATORIO-9.md`, `ESTADO.md` e `CHANGELOG.md`: **0 linhas** com contagem diferente da do cabeçalho.
- **L2: a factualidade, linha a linha.**
  - **Contagens.** `wc -l` dá 366/119/182/226/120, `grep -c http` dá 2/10/21/5/13, `grep -c 'hipótese'` dá 68/12/12/7/8 e `grep -ic` dá 73/13/12/7/10. Todas batem com a §2.
  - **As 23 entradas.** `grep -oE … | sort -u` separado por arquivo dá View.h 8, Options.h 4, LightManager.h 3 e 1 cada para Renderer.h, RenderableManager.h, OpenGLDriver.cpp e IndirectLight.h. São 19 em 7 arquivos. Somam-se 4 do jogo: benchmark-measure.cpp 2, benchmark.cpp 1 e render-engine.cpp 1. `RELEASE_NOTES.md:1027` está em `ORCAMENTO.md:143`, o que dá 20 citações em 8 arquivos.
  - **Tabela da §4.** Os valores de CPU p99 estão em `ORCAMENTO.md:319-322`: sim 0,0818 e 0,0781, sessão 0,0074 e 0,0069, render 2,5115 e 1,2808, UI 0,8836 e 0,0919. Os de GPU estão em `:318`, e os de p95 e p50 em `:324-325`. O `máx` está nos JSON da base, e o load de 5,73 a 8,20 em `ORCAMENTO.md:283` e em `VEREDITO-1.md:62` da J00.
  - **Nota sobre o B-03.** `ORCAMENTO.md:361` e `ESTADO.md:17-22` trazem `gpu_ms` p99 = 2,386.
  - **§6.** Os `quadros` 2948, 2444, 3621 e 7213 e a inferência de 0 descartados estão em `ORCAMENTO.md:286`. As linhas `:299` e `:348` repetem a inferência. Os limites listados como hipótese estão marcados assim no dossiê (`ORCAMENTO.md:8`, `:11`).
  - **§1 e §8.** As duas seções batem com o `git diff --stat`.
- **§7: o `marked` (registro, não defeito).**
  - O relatório diz que "não há pacote `marked` instalado neste ambiente". No sentido de pacote que se resolve a partir do repositório ou do global, isso confere. Não existe `node_modules/marked` no projeto e `npm ls -g marked` volta vazio.
  - Há, porém, cópias dentro do `node_modules` de **outros** projetos da máquina. Uma delas é a 16.4.2 que usei aqui, por caminho absoluto e só para leitura.
  - Não conto como defeito: a afirmação se refere ao ambiente do projeto, e o `markdown_it` dá o mesmo resultado.
- **L3: o CHANGELOG contra o `placar.json`.**
  - Os hashes `d540ea5` (J00.1), `203e4b1`, `b7aca74`, `8003dd6`, `9b8e53e`, `3aa2e13`, `a7daccc`, `973076e` e `f0aaeeb` (J01.1 a J01.8) são os campos `commit` do placar, na mesma ordem.
  - As notas também batem: J00.1 = 6,6, auditoria = 3,0, e J01 = 6,3 · 7,6 · 8,0 · 8,6 · 9,0 · 9,0 · 9,0 · 9,0.
  - O p99 de 5,007 ms é a mediana 5,0069 do `evo-sedan`.
  - "A J00.1 aguarda veredito" saiu. Agora a linha diz que a J00.2 está parada pelo B-06, o mesmo que `ESTADO.md:4`, e que a J01 fecha a iteração 9 para estacionar em 9,3. As duas coisas eram verdade no `269e8ba`.
- **ESTADO.**
  - A linha 2 cita `44808b0` como o veredito da J01.8 e diz "+ entrega J01.9", o que está certo.
  - "Onda atual", "Próxima ação" e "Em execução" descrevem a J01.9 em julgamento.
  - "Estacionadas: nenhuma" continua certo até este veredito. Mudar isso é a próxima ação do orquestrador, não falta desta entrega.
  - O resto do arquivo não mudou.
- **ROADMAP.** A linha `ROADMAP.md:112` (commit `44808b0`) já descreve a iteração 9 e o teto de 9,3.
- **Regressões no dossiê.** `git diff --stat 44808b0..269e8ba -- docs/research` está vazio. O `RELATORIO-8.md` não mudou.
- **GPL e ADR-36.** Não há fonte nova nem código copiado.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01, sem mudança de limite. A validação em placa real é da J00 e da validação humana.
- **P2** (gráfico de ponta dentro do orçamento): **atendido**, sem mudança.
- **P5** (retomada por outro modelo): **atendido**, agora sem defeito de registro.
- **P4, P6, P7, P8 e P9** não são objeto desta onda.

As metas do PLANO continuam cumpridas.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-8 | Situação conferida | Evidência |
|---|---|---|
| L1 | **corrigido** | `RELATORIO-9.md:68`; o `<code>` da `:180` dá 23 em `docs/research/jogo/` e 0 na raiz |
| L2 | **corrigido** | 8 seções; o script da §2 rodado sem mudanças reproduz `html_mismatches=0`, 23 e 48; o `marked` 16.4.2 confirma |
| L3 | **corrigido** | `CHANGELOG.md:24-25` contra o `placar.json`: hashes, notas e estado conferem |
| Critério 2, teto estrutural | **sem mudança**, como esperado | `ORCAMENTO.md:360-362` |

**Regressões:** nenhuma.

## Para chegar a 10

**Defeitos da própria J01:** nenhum. **A J01 está com zero defeitos próprios** e pode estacionar no teto estrutural de **9,3** até a J00 medir a cena completa. Ao estacionar, atualize `ESTADO.md` ("Estacionadas"), `BACKLOG.md`, `ROADMAP.md:112` e a linha "Não verificado" do `CHANGELOG.md`, como já prevê a próxima ação do ESTADO.

**Teto estrutural, de fora da J01.** Depende da J00 e da validação humana. Não é defeito da J01, mas segura o critério 2 em 9:

1. Medir a **cena completa**, com 8 carros a distância e o cenário. Isso tira de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
2. Controlar a carga da máquina (D-M2 da J00) e gravar os quadros descartados (D-M4).
3. Medir o H4 sem `flushAndWait` a cada quadro. Medir o H1 e o H3 numa placa do perfil mínimo (validação humana). Medir a GPU de novo depois de resolver o B-03 (`ORCAMENTO.md:361`).

**Para os relatórios futuros (não é defeito):** uma conferência de tabela feita no HTML não detecta célula perdida, porque o parser GFM corrige o número de células sozinho. Junte a ela a contagem de pipes no Markdown bruto, como fizeram os vereditos 8 e 9.

**Conta.** O critério 12 já está em 10. O critério 2 só passa de 9 com os itens 1 a 3. Com o critério 2 em 10, a J01 chegaria a (8×10 + 5×10) ÷ 13 = 10.

## Validações humanas pendentes

- Não há nenhuma GPU do perfil mínimo disponível, só a RTX 3060. Todo limite de GPU depende do H1 até haver placa real (README, seção 5).
- Não há nenhuma CPU de 4 núcleos de 2012 disponível. O H2 tem fonte sintética (PassMark).
- A pesquisa de hardware da Steam deve ser conferida de novo na data de qualquer decisão de produto.
