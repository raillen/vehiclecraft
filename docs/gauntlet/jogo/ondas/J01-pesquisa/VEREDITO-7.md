# Veredito — Onda J01, iteração 7
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 973076e

Escopo: `git diff 2a6ac49..973076e -- docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-7.md docs/gauntlet/jogo/ESTADO.md`. O `git diff --stat 2a6ac49..973076e` tem só 4 arquivos `.md`:

- `ORCAMENTO.md`: 1 linha editada no lugar (`:286`).
- `referencias-visuais.md`: 1 linha editada no lugar (`:180`).
- `RELATORIO-7.md`: novo, com 61 linhas.
- `ESTADO.md`: 4 linhas mudaram.

Li inteiras as duas linhas alteradas do dossiê, o RELATORIO-7 e o diff do ESTADO. Refiz cada número com meus próprios comandos.

## Portões

A entrega não tem código. Os portões que medem código ficam fora, como nos vereditos 1 a 6.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: a entrega não tem código | `git diff --stat 2a6ac49..973076e`: 4 arquivos `.md` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: não há C++ na entrega | — |
| Nenhuma dependência sem ADR | **verde** | a entrega não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Refiz todos os números do RELATORIO-7 (veja "O que procurei e não encontrei"), e todos conferem no Markdown bruto. Duas linhas da tabela de comandos (`:28-29`) saem erradas na renderização (L1), mas os números têm evidência e conferem |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Esta onda é de pesquisa, então não medi nada no jogo. A tabela repete a linha de base da J00.1, que a §15 do `ORCAMENTO.md` confronta. Ela é igual à do VEREDITO-6. Os 6 JSON em `docs/gauntlet/jogo/base/benchmark/` não mudaram nesta entrega. Confirmei com `python3 -I` que `repeticoes[i].quadros` vale 2948, 2444, 3621 e 7213, idêntico nas 5 repetições de cada cena. Os JSON foram medidos numa RTX 3060 com load average de 5,73 a 8,20, e os tempos **não são reproduzíveis**. Na hora deste veredito, o load average da máquina era 1,75, 1,39 e 1,10, mas isso não importa aqui porque não houve medição. Os valores estão em ms: a mediana das 5 repetições, e o pior valor depois da barra.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx (pior das 5) | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 17,6527 | igual ao VEREDITO-5 | p99 0,9902 / 1,1346 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,9022 | igual ao VEREDITO-5 | p99 0,9247 / 1,5176 | 274 | 98 663 | 15,91 | é a base | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só a parte "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | Nenhum limite e nenhum veredito por cena mudaram. A ressalva D-M4 agora diz de onde vem o código que ela cita, e conferi isso. O teto continua estrutural e **não é defeito da J01**: draws, triângulos, memória e CPU por categoria continuam hipótese, porque a cena completa não foi medida. H1, H3 e H4 continuam sem placa de 2014, e os descartes de quadro não têm contagem direta | `ORCAMENTO.md:268`, `:286`, `:360-362`; `benchmark-measure.cpp:39-40`, `:48-50`, `:67`, `:151`; `benchmark.cpp:65`; 6 JSON da J00.1 |
| 12 | Documentação e retomada | 9 | Os três defeitos do VEREDITO-6 foram corrigidos no Markdown bruto. O RELATORIO-7 está exato nos números, e o ESTADO está coerente com a entrega. A nota não é 10 por **um defeito leve (L1)**. Dentro das tabelas GFM, a barra invertida antes do pipe some na renderização, e o regex BRE muda de sentido. Assim, o comando de conferência que aparece renderizado em `referencias-visuais.md:180` devolve **0**, e não as 23 entradas que a célula afirma. O mesmo acontece nos dois comandos de `RELATORIO-7.md:28-29` | `referencias-visuais.md:180`; `RELATORIO-7.md:28-29`; renderização com `marked` 16.4.2 (`gfm: true`) |

Média ponderada: (8×9 + 5×9) ÷ 13 = 9,000 · Teto pior critério: 10 · Teto defeitos: 9,5 (só leves) · Teto portão: 10 · **Nota final: 9,0**

Conta pela A.4: mínimo(9,000; 10; 9,5; 10) = 9,000. Truncado a uma casa, dá **9,0**.

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| L1 | leve | `referencias-visuais.md:180` (linha `google/filament` da tabela de licenças, última célula), e pela mesma causa `RELATORIO-7.md:28` e `:29` | **Na renderização GFM, os comandos de conferência perdem a barra invertida do regex e devolvem 0.** O comando que o leitor vê na página renderizada devolve **0** em vez de **23** (`:180` e `RELATORIO-7.md:28`), e **0** em vez de **48** (`RELATORIO-7.md:29`). No Markdown bruto, tudo está certo, e um modelo que lê o arquivo cru retoma sem erro. **Não é regressão desta iteração**: o comando entrou na célula no `a7daccc`, o VEREDITO-6 não o apontou, e a correção que ele prescreveu manteve a forma BRE. O detalhe está em "Detalhe do L1", logo abaixo | `marked` 16.4.2 com `gfm: true`, e os comandos renderizados rodados no shell (abaixo) |

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 1.

### Detalhe do L1

Numa tabela GFM, toda sequência barra-invertida-pipe vira um pipe simples antes do código inline ser lido, inclusive dentro da crase. O pipe do shell (antes de `sort -u`) sai certo. Mas o regex BRE muda de sentido:

```text
bruto:       grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md | sort -u | wc -l   → 23
renderizado: grep -o '[A-Za-z_.-]*\.\(h|cpp\):[0-9-]*' ORCAMENTO.md | sort -u | wc -l    → 0
bruto:       grep -n '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md | wc -l          → 48
renderizado: grep -n '1,5|1,9|1,52|2,12' docs/research/jogo/*.md | wc -l              → 0
```

Em BRE, `\(h|cpp\)` é um grupo que casa o texto literal "h", pipe, "cpp", sem alternância. Por isso o comando renderizado não acha nada.

- Conferi a renderização com o `marked` 16.4.2 (`gfm: true`) nas linhas `:171-180`. Cada linha tem 4 `<td>`, e o `<code>` da célula sai com os pipes sem a barra invertida.
- Testei a forma com barra invertida dupla antes do pipe. No `marked`, ela **quebra** a tabela, porque a célula termina no pipe.
- Já a forma ERE renderiza certo. No bruto, ela é `grep -oE '[A-Za-z_.-]*\.(h` + barra invertida + `|cpp):[0-9-]*'`, e na página sai `grep -oE '[A-Za-z_.-]*\.(h|cpp):[0-9-]*'`. Em ERE, o pipe é alternância, e o comando dá **23**.


## O que procurei e não encontrei

- **L1 do VEREDITO-6 (contagem de células).**
  - Meu script `python3 -I` conta as células de toda tabela, dividindo pelos pipes não escapados. Rodei em `docs/research/jogo/*.md`, `ESTADO.md`, `RELATORIO-6.md` e `RELATORIO-7.md`: `mismatches 0`.
  - Com o `marked` (`gfm: true`), as linhas `:171-180` de `referencias-visuais.md` dão 4 `<td>`/`<th>` cada. O texto "**23** entradas … **19** … **4** do jogo … **20** citações distintas do Filament em **8** arquivos" aparece inteiro no HTML.
  - O texto que sumia voltou. Só sobra o problema do regex (L1 novo).
- **L2 do VEREDITO-6 (proveniência do código).**
  - `git diff d540ea5 HEAD` e `git diff d540ea5 973076e` nos dois arquivos: 0 linhas.
  - `git ls-tree -r --name-only a0cd1b4 game/source/app` lista só `game-application.cpp`, `game-application.hpp` e `main.cpp`.
  - `git log --diff-filter=A`: os dois arquivos entram em `d540ea5` (J00.1, 16/12 15:00).
  - `git merge-base --is-ancestor a0cd1b4 d540ea5` é verdadeiro, então "antecede" está certo.
  - `git rev-parse a0cd1b4f0bf9` dá `a0cd1b4f0bf9004c…`. Os 6 JSON têm `"commit": "a0cd1b4f0bf9"`.
  - D-M6 existe em `ondas/J00-infraestrutura/VEREDITO-1.md:66`, com o texto citado.
  - As linhas de código continuam certas: `benchmark-measure.cpp:39-40` (os dois `stepOnce`), `:48-50` (`if (!renderEngine.beginFrame()) { return; }`), `:67` (`samples.frameCount += 1`) e `:151` (o laço pelo tempo de simulação). Em `benchmark.cpp:65` está `{"quadros", samples.frameCount}`.
  - A edição foi feita no lugar: `ORCAMENTO.md` continua com 366 linhas, e as referências `:286` e `:361` em `docs/` fora dos históricos apontam para o lugar certo.
- **L3 do VEREDITO-6 (frase do RELATORIO-6).**
  - O RELATORIO-7 (§2 e o fim da §3) diz o fato certo.
  - `grep -c 'hipótese'` dá 68/12/12/7/8 e `grep -ic` dá 73/13/12/7/10 (ORCAMENTO/hardware/referencias/filament/tecnicas), iguais em `0db8cea`, `a7daccc` e HEAD.
  - A explicação do "10 → 8" em `tecnicas-orcamento.md` confere: `RELATORIO-4.md:93` registrou 10 (`-ic`) e `RELATORIO-5.md:124` registrou 8 (`-c`).
  - O `RELATORIO-6.md` não foi editado, o que está certo para um registro histórico. O VEREDITO-6 (`:130`) aceitava corrigir "no relatório seguinte".
- **Contagens do RELATORIO-7.**
  - `wc -l` dá 226/119/366/182/120.
  - `grep -c http` dá 5/10/2/21/13, na ordem do glob.
  - O `grep -o … | sort -u | wc -l` bruto dá 23, e o `grep -n '1,5\|…' | wc -l` dá 48.
  - As citações `VEREDITO-6.md:140` (a opção de o orquestrador aplicar as correções) e `:130` (o L3) apontam para as linhas certas.
- **Arquivos tocados.** A lista do RELATORIO-7 §7 é igual ao `git diff --stat`.
- **ESTADO.** A linha 2 cita `2a6ac49` e "entrega J01.7". A "Próxima ação" diz o que fazer depois deste veredito. "Em execução" diz que o juiz ocupa 1 das 2 vagas. "Estacionadas: nenhuma" continua certo até haver um veredito sem defeito próprio.
- **Regressões no conteúdo.** As duas linhas editadas só ganharam texto. Os limites, os vereditos por cena e as contagens de `hipótese` e de `http` são iguais aos do `2a6ac49`.
- **GPL e ADR-36.** Não há fonte nova e nem código copiado.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01, sem mudança de limite. A validação em placa real é da J00 e da validação humana.
- **P2** (gráfico de ponta dentro do orçamento): **atendido**, sem mudança.
- **P5** (retomada por outro modelo): **atendido**. Sobra o L1, que só afeta a leitura renderizada.
- **P4, P6, P7, P8 e P9** não são objeto desta onda.

As quatro metas do PLANO continuam cumpridas: os 5 arquivos existem, todo número tem fonte ou está marcado como hipótese, os três presets estão cobertos e não há conteúdo GPL.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-6 | Situação conferida | Evidência |
|---|---|---|
| L1 | **corrigido**: 4 células, e o texto volta a renderizar | `cells.py` com 0 diferenças; `marked` com 4 `<td>` e "23" no HTML |
| L2 | **corrigido** | `ORCAMENTO.md:286`; `git diff d540ea5`, `git ls-tree a0cd1b4`, `merge-base` |
| L3 | **corrigido** no RELATORIO-7 | `RELATORIO-7.md` §2 e fim da §3; `grep -c` e `-ic` em 3 commits |
| Critério 2, teto estrutural | **sem mudança**, como esperado | `ORCAMENTO.md:360-362` |

**Regressões:** nenhuma. O L1 deste veredito já existia no `a7daccc` e o VEREDITO-6 não o apontou.

## Para chegar a 10

**Defeito da própria J01 (o orquestrador corrige sozinho, sem medir nada):**

1. **L1.** Em `referencias-visuais.md:180`, trocar o regex BRE por ERE. O texto bruto fica `` `grep -oE '[A-Za-z_.-]*\.(h\|cpp):[0-9-]*' ORCAMENTO.md \| sort -u` ``, que renderiza `grep -oE '…\.(h|cpp):…' ORCAMENTO.md | sort -u` e dá 23. Não usar `\\|`, porque ele quebra a tabela. No relatório seguinte, registrar que os comandos de `RELATORIO-7.md:28-29` só funcionam no bruto. A forma renderizada que funciona é a ERE: `grep -oE …(h\|cpp)…` e `grep -nE '1,5\|1,9\|1,52\|2,12'` (este dá 48). Para conferir, renderizar a tabela com um parser GFM e **rodar o comando que aparece renderizado**. Contar as células não basta.

**Teto estrutural, de fora da J01 (depende da J00 e da validação humana; não é defeito da J01):**

2. Medir a **cena completa** (8 carros a distância e cenário), para tirar de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
3. Controlar a carga da máquina (D-M2 da J00), para os estouros de tempo da §15 virarem confirmação ou ruído. Gravar os quadros descartados (D-M4), para trocar a inferência por contagem direta.
4. Medir o H4 sem `flushAndWait` a cada quadro. Medir o H1 e o H3 numa placa do perfil mínimo, o que é validação humana. Medir a GPU de novo depois de resolver o B-03.

**Conta.** Com o item 1 corrigido, o critério 12 pode ir a 10. O critério 2 fica em 9 por causa dos itens 2 a 4. A nota máxima da J01 sem a J00 é (8×9 + 5×10) ÷ 13 = 9,385, ou seja, **9,3**.

**A J01 ainda não tem zero defeitos próprios.** Resta um, leve, que se corrige numa linha. Recomendo que o orquestrador aplique o item 1 e que o próximo juiz confira só ele: renderizar a linha e rodar o comando renderizado. Sem defeito próprio, a J01 pode estacionar no teto estrutural de 9,3.

## Validações humanas pendentes

- Não há nenhuma GPU do perfil mínimo disponível, só a RTX 3060. Todo limite de GPU depende do H1 até haver placa real. Isso é a validação humana prevista no README, seção 5, e não pune a onda.
- Não há nenhuma CPU de 4 núcleos de 2012 disponível. O H2 tem fonte sintética (PassMark). O IPC do `render_submissao` numa CPU do alvo depende de máquina real.
- A pesquisa de hardware da Steam deve ser conferida de novo na data de qualquer decisão de produto.
