# Veredito — Onda J01, iteração 8
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: f0aaeeb

Escopo: `git diff 6a66b69..f0aaeeb -- docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-8.md docs/gauntlet/jogo/ESTADO.md`. O `git diff --stat 6a66b69..f0aaeeb` tem só 3 arquivos `.md`:

- `referencias-visuais.md`: 1 linha editada no lugar (`:180`).
- `RELATORIO-8.md`: novo, com 55 linhas.
- `ESTADO.md`: 4 linhas mudaram.

Li a linha alterada do dossiê, o RELATORIO-8 inteiro e o diff do ESTADO. Refiz cada número com meus próprios comandos e renderizei os dois arquivos com `marked` 16.4.2 (`gfm: true`).

## Portões

A entrega não tem código. Os portões que medem código ficam fora, como nos vereditos 1 a 7.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: a entrega não tem código | `git diff --stat 6a66b69..f0aaeeb`: 3 arquivos `.md` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: não há C++ na entrega | — |
| Nenhuma dependência sem ADR | **verde** | a entrega não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Todos os números do RELATORIO-8 conferem (23, 48, as 15 contagens do dossiê, `cells=4`, `mismatches 0`). Uma frase é inexata (L1) e uma verificação não diz como foi feita (L2), mas o resultado que elas afirmam é verdadeiro e eu o reproduzi |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Esta onda é de pesquisa, então não medi nada no jogo. Os 6 JSON em `docs/gauntlet/jogo/base/benchmark/` não mudaram nesta entrega, e a tabela é a mesma do VEREDITO-7 (linha de base da J00.1, RTX 3060, load average de 5,73 a 8,20, tempos **não reproduzíveis**). Na hora deste veredito, o load average era 8,78, 4,08 e 2,14, o que não importa porque não houve medição. Valores em ms: mediana das 5 repetições e, depois da barra, o pior valor.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx (pior das 5) | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 17,6527 | igual ao VEREDITO-5 | p99 0,9902 / 1,1346 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,9022 | igual ao VEREDITO-5 | p99 0,9247 / 1,5176 | 274 | 98 663 | 15,91 | é a base | — |

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só a parte "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | Nenhum limite mudou: `ORCAMENTO.md` e `hardware-2014.md` têm o mesmo número de linhas, de `http` e de `hipótese` que no `6a66b69`. O teto continua estrutural e **não é defeito da J01** (cena completa, carga da máquina, H1/H3/H4; itens 4 a 6 abaixo) | `ORCAMENTO.md:360-362`; contagens em `6a66b69` e `f0aaeeb` |
| 12 | Documentação e retomada | 9 | **O L1 do VEREDITO-7 está corrigido.** O comando renderizado em `referencias-visuais.md:180` dá 23, e os do RELATORIO-8 dão 23 e 48. Nenhuma tabela perdeu célula ou texto. A nota não é 10 por **três defeitos leves** de registro. L1: o RELATORIO-8 diz que um comando é "exatamente" outro, e não é. L2: o RELATORIO-8 não diz como fez a "simulação de renderização GFM" e perdeu as seções "medido × hipótese" e "não verificado", que estão no FORMATOS e que os relatórios 1 a 7 tinham. L3 já existia antes: o `CHANGELOG.md` está defasado sobre a J00 e a J01 | `RELATORIO-8.md:17`, `:31`, `:47-49`; `FORMATOS.md` (RELATORIO, itens 2, 6 e 7); `CHANGELOG.md:24-25` |

Média ponderada: (8×9 + 5×9) ÷ 13 = 9,000 · Teto pior critério: 10 · Teto defeitos: 9,5 (só leves) · Teto portão: 10 · **Nota final: 9,0**

Conta pela A.4: mínimo(9,000; 10; 9,5; 10) = 9,000. Truncado a uma casa, dá **9,0**.

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| L1 | leve | `RELATORIO-8.md:17` (nota abaixo da tabela da §2) | **Frase inexata.** O relatório diz que o comando copiado da página em `referencias-visuais.md:180` "é exatamente o do bloco cercado abaixo". Não é. A célula usa `ORCAMENTO.md`, que só funciona dentro de `docs/research/jogo/`. O bloco usa `docs/research/jogo/ORCAMENTO.md`, que funciona na raiz, e acrescenta `\| wc -l`. O regex e o resultado (23) são iguais, mas, rodado da raiz do repositório, o comando da célula dá `grep: ORCAMENTO.md: Arquivo ou diretório inexistente` | Comparei o `<code>` do HTML da `:180` com o `<pre>` do RELATORIO-8 |
| L2 | leve | `RELATORIO-8.md:31` (linha "Células GFM" da tabela da §3) e `:47-49` (§4) | **A verificação central não pode ser refeita a partir do relatório, e faltam duas seções do FORMATOS.** O VEREDITO-7 (`:132`) pediu para renderizar com um parser GFM e rodar o comando renderizado. O relatório diz só "contagem por pipes não escapados + simulação de renderização GFM", sem o comando, o parser ou a versão. O item 2 do FORMATOS pede os comandos executados. A §4 junta desempenho, capturas e limitações, mas não traz o item 6 ("números marcados como medido ou hipótese") nem o item 7 ("o que não foi verificado e por quê"; por exemplo, que `verify.sh` e `--benchmark` não rodaram porque não há código). Os relatórios 1 a 7 tinham essas seções (`RELATORIO-7.md:47-55`) | `grep -n '^## '` em `RELATORIO-1..8.md`: 8, 8, 8, 8, 8, 9, 7 e **5** seções |
| L3 | leve | `CHANGELOG.md:24-25` (entrada "gauntlet do jogo C++ … J00/J01") | **CHANGELOG defasado; não é regressão desta iteração.** A linha "Evidência" cita só os vereditos J01.1 = 6,3 e J01.2 = 7,6, e a linha "Não verificado" diz que "a J00.1 aguarda veredito". O `placar.json` já tem a J00.1 = 6,6, a auditoria = 3,0 e as J01.3 a J01.7. O critério 12 pede o CHANGELOG atualizado. Os vereditos 3 a 7 não apontaram isso | `CHANGELOG.md:24-25`; `docs/gauntlet/jogo/placar.json`; `git log -- CHANGELOG.md` |

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 3.

## O que procurei e não encontrei

- **L1 do VEREDITO-7 (comando renderizado).**
  - Renderizei `referencias-visuais.md` e `RELATORIO-8.md` com `marked` 16.4.2 (`gfm: true`). Em cada tabela, toda linha do HTML tem o mesmo número de `<td>`/`<th>`: 7, 5, 6, 2, 4, 4, 5, 2 e 4 colunas no dossiê, e 3, 3 e 5 no relatório.
  - O HTML da `:180` traz inteiros "devolve 23 entradas", "19 citações em 7 arquivos", "4 do jogo", "não pega RELEASE_NOTES.md" e "20 citações distintas do Filament em 8 arquivos".
  - Extraí do HTML os `<code>` com `grep` e os rodei sem mudar nada. O `<code>` da `:180`, rodado em `docs/research/jogo/`, dá **23**. Os dois do RELATORIO-8 dão **23** e **48**, rodados da raiz.
  - Salvei o `<pre>` do RELATORIO-8 num arquivo e rodei com `bash`: **23** e **48**.
  - As 23 entradas são 19 do Filament em 7 arquivos (Renderer 1, LightManager 3, Options 4, View 8, RenderableManager 1, OpenGLDriver 1, IndirectLight 1) e 4 do jogo, como a célula diz.
  - Testei o lado contrário: copiado do Markdown **bruto**, o comando da célula dá 0, porque `\|` é o escape de pipe da tabela GFM. **Não conto como defeito.** Lido pela especificação GFM, o texto-fonte significa o comando certo. Não existe forma de pôr um pipe numa célula que funcione igual no bruto e no HTML. A forma exata para copiar está no bloco cercado do RELATORIO-8. Esse é o contrário do L1 do VEREDITO-7: lá, o texto-fonte, lido pela especificação, significava um comando errado.
- **Contagem de células no bruto.** Meu script `python3 -I` divide pelos pipes não escapados e ignora blocos cercados. Rodei em `docs/research/jogo/*.md`, `ESTADO.md` e `RELATORIO-8.md`: `mismatches 0`.
- **Contagens do RELATORIO-8.**
  - `wc -l` dá 366/119/182/226/120.
  - `grep -c http` dá 2/10/21/5/13.
  - `grep -c 'hipótese'` dá 68/12/12/7/8, e `grep -ic` dá 73/13/12/7/10.
  - A ordem é ORCAMENTO, hardware, referencias, filament, tecnicas. Tudo é igual ao `6a66b69`.
  - Linhas `:171` e `:172` da tabela de licenças com 4 células: conferem.
- **Citações de linha.** `VEREDITO-7.md:132` é o item 1, `:136-138` são os itens 2 a 4 e `:142` é a recomendação, como o RELATORIO-8 cita.
- **Arquivos tocados.** A lista da §5 é igual ao `git diff --stat`. O `RELATORIO-7.md` não mudou (`git diff --stat` vazio).
- **ESTADO.** A linha 2 cita `6a66b69` como veredito da J01.7, o que está certo (no ESTADO anterior estava o hash da entrega, `973076e`). "Onda atual", "Próxima ação" e "Em execução" descrevem a J01.8 em julgamento. "Estacionadas: nenhuma" continua certo, porque este veredito ainda acha defeito próprio. O ROADMAP (`:112`) já descreve a iteração 8.
- **Regressões no conteúdo.** A linha `:180` só trocou `grep -o` por `grep -oE` e tirou duas barras invertidas do regex. O resto da célula é idêntico ao `6a66b69`.
- **GPL e ADR-36.** Não há fonte nova nem código copiado.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01, sem mudança de limite. A validação em placa real é da J00 e da validação humana.
- **P2** (gráfico de ponta dentro do orçamento): **atendido**, sem mudança.
- **P5** (retomada por outro modelo): **atendido**. Os três leves não impedem a retomada, mas tiram o 10 do critério 12.
- **P4, P6, P7, P8 e P9** não são objeto desta onda.

As quatro metas do PLANO continuam cumpridas.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-7 | Situação conferida | Evidência |
|---|---|---|
| L1 | **corrigido** | `marked` 16.4.2; comandos renderizados rodados: 23, 23 e 48; bloco cercado: 23 e 48 |
| Critério 2, teto estrutural | **sem mudança**, como esperado | `ORCAMENTO.md:360-362` |

**Regressões:** nenhuma. O L1 e o L2 são novos, mas estão no RELATORIO-8, que também é novo. O L3 já existia e os vereditos anteriores não o apontaram.

## Para chegar a 10

**Defeitos da própria J01 (o orquestrador corrige sozinho, sem medir nada, num `RELATORIO-9.md`; o `RELATORIO-8.md` fica como registro histórico):**

1. **L1.** No RELATORIO-9, corrigir a frase: o comando da `:180` tem o mesmo regex e o mesmo resultado que o bloco cercado, mas roda dentro de `docs/research/jogo/`. O bloco roda da raiz e conta com `wc -l`.
2. **L2.** Escrever o RELATORIO-9 com os 8 itens do FORMATOS. Pôr na §3 o comando exato da conferência de renderização: o parser, a versão, e como os `<code>` foram extraídos do HTML e rodados. Incluir as seções "Números marcados como medido × hipótese" e "O que não foi verificado e por quê", como no `RELATORIO-7.md:47-55`.
3. **L3.** Atualizar `CHANGELOG.md:24-25`. Na "Evidência", pôr os vereditos da J01 até o último (J01.1 = 6,3 … J01.8 = 9,0) e a J00.1 = 6,6. Na "Não verificado", trocar "A J00.1 aguarda veredito" pelo estado real.

**Teto estrutural, de fora da J01 (depende da J00 e da validação humana; não é defeito da J01):**

4. Medir a **cena completa** (8 carros a distância e cenário), para tirar de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
5. Controlar a carga da máquina (D-M2 da J00) e gravar os quadros descartados (D-M4).
6. Medir o H4 sem `flushAndWait` a cada quadro. Medir o H1 e o H3 numa placa do perfil mínimo (validação humana). Medir a GPU de novo depois de resolver o B-03.

**Conta.** Com os itens 1 a 3 corrigidos, o critério 12 pode ir a 10. O critério 2 fica em 9 por causa dos itens 4 a 6. A nota máxima da J01 sem a J00 é (8×9 + 5×10) ÷ 13 = 9,385, ou seja, **9,3**.

**A J01 ainda não tem zero defeitos próprios.** Restam três, todos leves e só de documentação. Os três se corrigem sem medir nada. O próximo juiz confere só o RELATORIO-9 e o CHANGELOG. Sem defeito próprio, a J01 pode estacionar no teto estrutural de 9,3.

## Validações humanas pendentes

- Não há nenhuma GPU do perfil mínimo disponível, só a RTX 3060. Todo limite de GPU depende do H1 até haver placa real (README, seção 5).
- Não há nenhuma CPU de 4 núcleos de 2012 disponível. O H2 tem fonte sintética (PassMark).
- A pesquisa de hardware da Steam deve ser conferida de novo na data de qualquer decisão de produto.
