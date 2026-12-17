# Veredito — Onda J01, iteração 6
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: a7daccc

Escopo: `git diff 0db8cea..a7daccc -- docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-6.md docs/gauntlet/jogo/ESTADO.md`. Dois commits entram aqui:

- `38fc7e8`: o L5, uma linha nova em `ORCAMENTO.md:361`, escrita pelo orquestrador.
- `a7daccc`: o L1 a L4, com 3 linhas editadas no `ORCAMENTO.md` (`:286`, `:299`, `:348`), 4 no `referencias-visuais.md` (`:109`, `:115`, `:116`, `:180`), o `RELATORIO-6.md` (novo) e o `ESTADO.md`.

O `git diff --stat 0db8cea..a7daccc` só tem esses 4 arquivos `.md`. Li inteiras as linhas alteradas e as vizinhas. Também conferi as referências cruzadas do dossiê todo, depois das últimas edições.

## Portões

A entrega não tem código. Os portões que medem código ficam fora deste veredito, como nos vereditos 1 a 5.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: a entrega não tem código | `git diff --stat 0db8cea..a7daccc`: 4 arquivos `.md` |
| Determinismo bit a bit e 9 aceites | não se aplica | idem |
| Benchmark do perfil mínimo em Release | não se aplica: o `--benchmark` é da J00 | — |
| Capturas da matriz e `compare-race-hud.py` | não se aplica | — |
| lang-cpp: nenhuma construção proibida | não se aplica: sem C++ na entrega | — |
| Nenhuma dependência sem ADR | **verde** | a entrega não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | Refiz todos os números do RELATORIO-6 (veja "O que procurei e não encontrei"). Uma frase da §3 contradiz a tabela ao lado (L3), mas é erro de redação: todo número tem evidência e confere |
| Sem regressão nas sentinelas | não se aplica | — |

Teto de portão: 10.

## Desempenho

Esta onda é de pesquisa, então não medi nada no jogo. A tabela repete a linha de base da J00.1, que a §15 do `ORCAMENTO.md` confronta. Recalculei os valores dos JSON em `docs/gauntlet/jogo/base/benchmark/` com `python3 -I`. A medição foi numa RTX 3060, com 5 repetições e load average de 5,9 a 8,2, e os tempos **não são reproduzíveis**. Os valores estão em ms: a mediana das 5 repetições, e o pior valor depois da barra.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx (pior das 5) | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo-sedan arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 17,6527 | igual ao VEREDITO-5 | p99 0,9902 / 1,1346 | 356 | 112 388 | 16,28 | é a base | — |
| mínimo emulado (opala arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,9022 | igual ao VEREDITO-5 | p99 0,9247 / 1,5176 | 274 | 98 663 | 15,91 | é a base | — |

O ESTADO registra outra medição, feita no `main` (`d021dbb`) depois do `3d661ec`: `gpu_ms` p99 de 2,386 ms. Não a reproduzi e ela não pesa nesta nota. Agora o dossiê aponta para ela (`ORCAMENTO.md:361`).

## Notas por critério

O PLANO limita a avaliação ao critério **2** (só a parte "limites com fonte") e ao **12**. Os pesos renormalizados são 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 9 | Nenhum limite e nenhum veredito por cena mudaram. A ressalva D-M4 ficou mais forte: ela agora infere, pelo campo `quadros`, que a J00.1 descartou 0 quadros. Conferi a inferência no código e nos 6 JSON, e ela está rotulada corretamente como "inferência indireta, não contagem direta". A linha do B-03 (`:361`) delimita a §15 à base `a0cd1b4f0bf9`. O teto continua estrutural e **não é defeito da J01**: draws, triângulos, memória e CPU por categoria continuam hipótese, porque a cena completa não foi medida. H1, H3 e H4 continuam sem placa de 2014, e os descartes não têm contagem direta | `ORCAMENTO.md:268`, `:286`, `:299`, `:348`, `:360-362`; `benchmark-measure.cpp:39-40`, `:48-50`, `:67`, `:151`; `benchmark.cpp:65`; 6 JSON da J00.1 |
| 12 | Documentação e retomada | 9 | Os cinco defeitos do VEREDITO-5 foram corrigidos. O RELATORIO-6 é exato em números e linhas, e registra em vez de esconder a divergência "23 e não 20" do L2. O ESTADO está coerente com a entrega. A nota não é 10 por três defeitos leves novos. **(L1)** A própria correção do L2 quebrou a tabela em Markdown: com GFM, o texto novo some da renderização. **(L2)** A inferência nova se apoia em linhas de código do HEAD, sem dizer o commit, e o commit que a §15 dá como fonte não tem esses arquivos. **(L3)** Uma frase do RELATORIO-6 contradiz a tabela ao lado | `referencias-visuais.md:171-172`, `:180`; `ORCAMENTO.md:268`, `:286`; `RELATORIO-6.md:18`, `:36-44` |

Média ponderada: (8×9 + 5×9) ÷ 13 = 9,000 · Teto pior critério: 10 · Teto defeitos: 9,5 (só leves) · Teto portão: 10 · **Nota final: 9,0**

Conta pela A.4: mínimo(9,000; 10; 9,5; 10) = 9,000, e truncado a uma casa dá **9,0**.

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| L1 | leve | `referencias-visuais.md:180` (linha `google/filament` da tabela de licenças, última célula) | **A correção do L2 quebra a tabela GFM, e o texto novo some da renderização.** O comando foi escrito dentro da célula como `` `grep -o '…\(h\|cpp\)…' ORCAMENTO.md \| sort -u` `` (aqui escapado), e o `\|` antes de `sort -u` **não está escapado**. Em tabela GFM, a divisão em células acontece antes do código inline, então esse pipe abre uma 5.ª célula. O cabeçalho (`:171`) tem 4 colunas, e a célula a mais é descartada. Na renderização, a célula termina em "(1) `grep -o '[A-Za-z_.-]*.(h\|cpp):[0-9-]*' ORCAMENTO.md", com a crase aberta e os `*` virando itálico. Some todo o resto: "sort -u devolve **23** entradas: **19** … **4** do jogo …; (2) `RELEASE_NOTES.md:1027` … **20** citações distintas do Filament em **8** arquivos". No Markdown bruto, o conteúdo está certo. É a única linha com contagem de células errada nos 5 arquivos do dossiê, no RELATORIO-6 e no ESTADO. A versão anterior da célula só tinha `\|` escapado, então o defeito nasceu nesta iteração | Script `python3 -I` que divide pelos pipes não escapados: `referencias-visuais.md:180 cells=5 header=4`, e nenhuma outra linha nos 7 arquivos. Renderizado com `marked` (`gfm: true`): 4 `<td>`, o texto "<strong>23</strong>" não aparece no HTML e a última célula termina em `ORCAMENTO.md` |
| L2 | leve | `ORCAMENTO.md:286` (ressalva D-M4, "Evidência indireta pelo campo `quadros`"), com `:268` | **A inferência nova se apoia em código sem dizer o commit, e o commit-fonte da §15 não tem esse código.** A §15 diz que os números vêm do commit `a0cd1b4f0bf9` (`:268`). A inferência cita `benchmark-measure.cpp:151`, `:39-40` e `:67`, e `benchmark.cpp:65`, todos no HEAD. Mas `git ls-tree a0cd1b4 game/source/app` não tem `benchmark-measure.cpp` nem `benchmark.cpp`: os dois entram no `d540ea5`. A J00 já registrou isso como D-M6 (`ondas/J00-infraestrutura/VEREDITO-1.md:66`): o código medido não estava commitado. Conferi que `git diff d540ea5 HEAD` é vazio para os dois arquivos, então **a inferência está certa**. O defeito é de retomada: quem segue a fonte da §15 com `git show a0cd1b4f0bf9:game/source/app/src/benchmark-measure.cpp` não acha o arquivo. E os números de linha do HEAD podem andar (foi assim que nasceu o L1 do VEREDITO-5) | `git ls-tree -r --name-only a0cd1b4 game/source/app`: só `game-application.*` e `main.cpp`. `git log --diff-filter=A` nos dois arquivos: `d540ea5`. `git diff --stat d540ea5 HEAD` nos dois: vazio |
| L3 | leve | `RELATORIO-6.md:44` | **A frase contradiz a tabela ao lado e a `:18`.** A frase é: "Nesta iteração **só** as `-c` e `-ic` do `ORCAMENTO.md` não mudaram em relação ao RELATORIO-5 (68 e 73)". O "só" diz que as contagens dos outros arquivos mudaram, e isso é falso. Nenhuma contagem de "hipótese" mudou em arquivo nenhum: `-c` dá 68/12/12/7/8, como no RELATORIO-5, e `-ic` dá 73/13/12/7/10, como eu medi no VEREDITO-5. A `:18` do mesmo relatório diz que "68/12/12/7/8 não mudou". Os números estão certos; a frase está errada | `grep -c` e `grep -ic 'hipótese'` nos 5 arquivos, HEAD contra `0db8cea`: iguais |

Contagem: bloqueante 0 · grave 0 · médio 0 · leve 3.

## O que procurei e não encontrei

- **L1 do VEREDITO-5 (referências a `hardware-2014.md`).**
  - `grep -n 'hardware-2014\.md' docs/research/jogo/*.md` dá 16 linhas: `filament-hardware-fraco.md:53`; `ORCAMENTO.md:18`, `:22`, `:44`, `:45`, `:80`, `:244`, `:248` e `:366`; e `referencias-visuais.md:25`, `:109`, `:113`, `:115`, `:116`, `:117` e `:179`. É exatamente a lista do RELATORIO-6.
  - Só `:109`, `:115` e `:116` têm número de linha, agora `:26-27`, `:26-27` e `:27`.
  - Com `nl -ba`: a `:25` é a GTX 750 Ti, a `:26` a HD 7850, a `:27` o R7 265 (1 843,2 GFLOPS, 900 MHz de base) e a `:60` o requisito de Vulkan.
  - O nome da linha da tabela, citado junto com o número, protege a referência se a tabela andar de novo.
- **L2 do VEREDITO-5 (contagens de `arquivo:linha`).**
  - O `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md | sort -u` dá **23** entradas. São 19 do Filament: IndirectLight 1, LightManager 3, OpenGLDriver 1, Options 4, RenderableManager 1, Renderer 1 e View 8, em 7 arquivos. As outras 4 são do jogo: `benchmark-measure.cpp:48-50` e `:151`, `benchmark.cpp:65` e `render-engine.cpp:472`.
  - Com `RELEASE_NOTES.md:1027`, a única entrada do outro `grep`, ficam 20 citações do Filament em 8 arquivos.
  - No `0db8cea`, o mesmo `grep` dava **20**. Isso confirma que as 3 entradas a mais vieram depois, como o relatório diz.
  - O conteúdo está certo. O defeito é só de renderização (L1 acima).
- **L3 do VEREDITO-5 (inferência pelo campo `quadros`).**
  - `benchmark-measure.cpp:39-40` são os dois `stepOnce`, que vêm antes do `beginFrame()` em `:48-50`.
  - Em `:67` está `samples.frameCount += 1`, que só roda depois de todos os `push_back`.
  - Em `:151`, o laço termina por `lastLapTimeSeconds()` ou por `simulationTimeSeconds() <= kMaximumLapSeconds`, ou seja, pelo tempo de simulação.
  - `benchmark.cpp:65` é `{"quadros", samples.frameCount}`.
  - Nos 6 JSON, `quadros` vale 2948×5, 2948×5, 2444×5, 2444×5, 3621×5 e 7213×5, e `len(set)==1` nos 6.
  - O par OpenGL 1280×720 e Vulkan 1920×1080 bate no mesmo carro e estilo.
  - O texto deixa explícito o único caso em que a inferência falharia (o mesmo número de descartes em toda repetição e todo backend). Também mantém "p99 é limite inferior" para medições futuras. `:299` e `:348` remetem à inferência sem exagerar ("na J00.1 … e só nela").
- **L4 do VEREDITO-5 (colunas `-c` e `-ic`).**
  - A tabela do RELATORIO-6 dá 68/12/12/7/8 e 73/13/12/7/10, e as duas colunas conferem.
  - A explicação da diferença de maiúsculas está certa: no `tecnicas-orcamento.md`, há 2 linhas com "Hipótese" maiúsculo.
  - A frase da `:44` está errada (L3 acima).
- **L5 do VEREDITO-5 (B-03).**
  - A `ORCAMENTO.md:361` está em "Lacunas", logo depois de "Medições" (`:360`).
  - Os números 2,386 e 2,468 ms, "5 de 5" e o teto de 2,12 estão em `ESTADO.md:22`.
  - `render-engine.cpp:472` é `renderEngine->applyVisualSettings(settings::defaultVisualSettings());`, dentro de `RenderEngine::create` (`:337`).
  - `defaultVisualSettings()` devolve `VisualSettings{}` (`visual-settings.cpp:74-76`).
  - A seção do ESTADO que a linha cita ("Divergência atual do `main`") existe (`ESTADO.md:17`), e o B-03 existe (`BLOQUEIOS.md:16`).
- **Contagens do RELATORIO-6.**
  - `wc -l` dá 366/119/182/226/120.
  - `grep -c http` dá 2/10/21/5/13.
  - O `grep -n '1,5\|1,9\|1,52\|2,12' … | wc -l` dá 48 no HEAD e 47 no `0db8cea`. A diferença é a linha `:361`.
- **Linhas deslocadas.** O L5 inseriu 1 linha em `:361`. Procurei `ORCAMENTO.md:NN` em `docs/` fora dos vereditos e relatórios antigos, que são históricos, e só achei citações no RELATORIO-6. Todas apontam para a linha certa: `:286`, `:299`, `:348` e `:361`.
- **Tabelas.** Fiz a contagem de células de todas as tabelas dos 5 arquivos do dossiê, do RELATORIO-6 e do ESTADO. Só a `referencias-visuais.md:180` está errada (L1).
- **Valores da J00.1.** Recalculei os valores da tabela de desempenho com `python3 -I`, e eles batem com o VEREDITO-5.
- **ESTADO.** A linha 2 cita `0db8cea` e "sobre `38fc7e8`". A "Próxima ação" diz o que fazer depois deste veredito. "Em execução" diz que o juiz ocupa 1 das 2 vagas.
- **GPL e ADR-36.** Não há fonte nova e nem código copiado.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido** no escopo da J01, sem mudança de limite nesta iteração. A validação em placa real é da J00 e da validação humana.
- **P2** (gráfico de ponta dentro do orçamento): **atendido**, sem mudança.
- **P5** (retomada por outro modelo): **atendido**, com os resíduos leves L1 a L3.
- **P4, P6, P7, P8 e P9** não são objeto desta onda.

As quatro metas do PLANO continuam cumpridas: os 5 arquivos existem, todo número tem fonte ou está marcado como hipótese, os três presets estão cobertos e não há conteúdo GPL.

## Regressões em relação ao veredito anterior

| Defeito do VEREDITO-5 | Situação conferida | Evidência |
|---|---|---|
| L1 | **corrigido** | `referencias-visuais.md:109`, `:115`, `:116`; `hardware-2014.md:25-27` |
| L2 | **corrigido no conteúdo** (23 = 19 + 4; 20 do Filament em 8 arquivos). **A forma quebrou a tabela** → L1 novo | `referencias-visuais.md:180`; `grep` no HEAD e no `0db8cea` |
| L3 | **corrigido**: inferência com método, rotulada como indireta. A falta do commit do código → L2 novo | `ORCAMENTO.md:286`, `:299`, `:348`; código; JSON |
| L4 | **corrigido**: duas colunas e a explicação. Uma frase errada → L3 novo | `RELATORIO-6.md:36-44` |
| L5 | **corrigido** pelo orquestrador no `38fc7e8` | `ORCAMENTO.md:361`; `ESTADO.md:17-22` |
| Critério 2, teto estrutural | **sem mudança**, como esperado | `ORCAMENTO.md:360-362` |

**Regressões:** a do L1. A tabela de licenças renderizava inteira no `0db8cea` e agora perde a última célula da linha `google/filament`. Todo o resto que estava certo no VEREDITO-5 continua certo. O L2 é um achado novo, que a inferência nova tornou relevante. O L3 nasceu da própria correção do L4.

## Para chegar a 10

**Defeitos da própria J01 (o pesquisador corrige sozinho, sem medir nada):**

1. **L1.** Em `referencias-visuais.md:180`, escapar o pipe do comando: `` `grep -o '…\(h\|cpp\)…' ORCAMENTO.md \| sort -u` ``. Depois, conferir que toda linha da tabela tem 4 células, por exemplo com o script de contagem de células deste veredito ou renderizando com um parser GFM.
2. **L2.** Na ressalva D-M4 (`ORCAMENTO.md:286`), dizer de onde vem o código: os arquivos foram lidos no HEAD, são idênticos aos do `d540ea5` (`git diff d540ea5 HEAD` vazio para os dois), e o commit `a0cd1b4f0bf9` dos JSON não contém esses arquivos (D-M6 da J00). Uma frase basta.
3. **L3.** Em `RELATORIO-6.md:44`, ou no relatório seguinte, trocar a frase pelo fato: nenhuma contagem de "hipótese" mudou em arquivo nenhum, nas duas colunas.

**Teto estrutural, de fora da J01 (depende da J00 e da validação humana; não é defeito desta iteração):**

4. Medir a **cena completa** (8 carros a distância e cenário), para tirar de "hipótese" os limites de draws, triângulos, memória e CPU por categoria.
5. Controlar a carga da máquina (D-M2 da J00), para os estouros de tempo da §15 virarem confirmação ou ruído. Gravar os quadros descartados (D-M4), para trocar a inferência por contagem direta.
6. Medir o H4 sem `flushAndWait` a cada quadro. Medir o H1 e o H3 numa placa do perfil mínimo, o que é validação humana. Medir a GPU de novo depois de resolver o B-03.

**Conta.** Com os itens 1 a 3 corrigidos, o critério 12 pode ir a 10. O critério 2 fica em 9 por causa dos itens 4 a 6. A nota máxima da J01 sem a J00 é (8×9 + 5×10) ÷ 13 = 9,385, ou seja, **9,3**.

**A J01 ainda não está sem defeitos próprios.** Os três que restam são leves e pequenos (itens 1 a 3). Por isso recomendo **mais uma iteração curta**, antes de estacionar a onda no teto estrutural. Outra opção é o orquestrador aplicar as três correções e o próximo juiz conferir só elas.

## Validações humanas pendentes

- Não há nenhuma GPU do perfil mínimo disponível, só a RTX 3060. Todo limite de GPU depende do H1 até haver placa real. Isso é a validação humana prevista no README, seção 5, e não pune a onda.
- Não há nenhuma CPU de 4 núcleos de 2012 disponível. O H2 tem fonte sintética (PassMark). O IPC do `render_submissao` numa CPU do alvo depende de máquina real.
- A pesquisa de hardware da Steam deve ser conferida de novo na data de qualquer decisão de produto.
