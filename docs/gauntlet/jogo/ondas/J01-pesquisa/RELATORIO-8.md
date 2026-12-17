# RELATORIO — J01 Pesquisa, iteração 8

Correção direta do último defeito leve (`L1`) do `VEREDITO-7.md` pelo orquestrador, conforme recomendado em `VEREDITO-7.md:142`. Não há código nem medição nova no jogo nesta onda; permanecem os dados da J00.1 e os comandos executados após a última edição. Sem fonte externa nova, sem GPL e sem código copiado.

## 1. Base e escopo

- Base de início: `6a66b69` (`gauntlet-jogo(J01.7): veredito — nota 9,0`).
- Arquivos alterados nesta iteração: `docs/research/jogo/referencias-visuais.md` (`:180`), este relatório (`docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-8.md`) e `docs/gauntlet/jogo/ESTADO.md`.
- `RELATORIO-7.md` permanece intacto como registro histórico; o esclarecimento pedido em `VEREDITO-7.md:132` fica na seção 2 e na seção 3 abaixo.

## 2. Defeito do veredito anterior (VEREDITO-7, nota 9,0)

| ID | Situação | Evidência |
| --- | --- | --- |
| **L1** | **Corrigido** | Em `referencias-visuais.md:180` (última célula da linha `google/filament`), o comando BRE foi trocado pela forma ERE prescrita em `VEREDITO-7.md:132`: `grep -oE '[A-Za-z_.-]*\.(h\|cpp):[0-9-]*' ORCAMENTO.md \| sort -u`. Na renderização GFM (onde cada `\|` vira pipe simples), o comando exibido em HTML devolve **23** entradas (forma exata para copiar sem escape de tabela no bloco cercado da seção 3). Os comandos BRE de `RELATORIO-7.md:28` e `:29` só funcionavam no Markdown bruto (na renderização GFM devolviam `0` por causa de `\|` em BRE); na tabela da seção 3 e no bloco cercado abaixo estão as formas ERE testadas exatamente como renderizam em GFM (`23` e `48`). |

Nota sobre a célula da tabela acima: na notação GFM de tabela, `\|` sempre perde a barra invertida ao renderizar, então o comando que o leitor copia da página HTML em `referencias-visuais.md:180` é exatamente o do bloco cercado abaixo (`-oE`, **23**).

## 3. Comandos executados (após a última edição)

Comandos ERE exatos (copiáveis direto de bloco cercado, sem necessidade de escape de tabela):

```bash
grep -oE '[A-Za-z_.-]*\.(h|cpp):[0-9-]*' docs/research/jogo/ORCAMENTO.md | sort -u | wc -l
grep -nE '1,5|1,9|1,52|2,12' docs/research/jogo/*.md | wc -l
```

Tabela com a forma renderizável em GFM e os resultados reais rodados após a última edição:

| Verificação | Comando na forma renderizada em GFM | Saída real |
| --- | --- | --- |
| Contagem L2 (`ORCAMENTO.md`) | `grep -oE '[A-Za-z_.-]*\.(h\|cpp):[0-9-]*' docs/research/jogo/ORCAMENTO.md \| sort -u \| wc -l` | `23` (`19` Filament em 7 arquivos + `4` do jogo; mais `RELEASE_NOTES.md:1027` = `20` Filament em 8 arquivos) |
| Faixas em `docs/research/jogo/*.md` | `grep -nE '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md \| wc -l` | `48` |
| Células GFM em todas as tabelas (`docs/research/jogo/*.md`, `ESTADO.md`, `RELATORIO-8.md`) | contagem por pipes não escapados + simulação de renderização GFM das células alteradas | `cells=4` em `referencias-visuais.md:171`, `:172`, `:180`; `table_mismatches=0` |
| Linhas, `http`, `hipótese` (`-c` / `-ic`) em `docs/research/jogo/*.md` | `wc -l`, `grep -c http`, `grep -c 'hipótese'`, `grep -ic 'hipótese'` | tabela abaixo |

Contagens nos 5 arquivos do dossiê (verificadas com `wc -l`, `grep -c` e `grep -ic` após a última edição):

| Arquivo | Linhas | `http` | `grep -c 'hipótese'` (minúscula) | `grep -ic 'hipótese'` (sem distinguir maiúsculas) |
| --- | --- | --- | --- | --- |
| `ORCAMENTO.md` | 366 | 2 | 68 | 73 |
| `hardware-2014.md` | 119 | 10 | 12 | 13 |
| `referencias-visuais.md` | 182 | 21 | 12 | 12 |
| `filament-hardware-fraco.md` | 226 | 5 | 7 | 7 |
| `tecnicas-orcamento.md` | 120 | 13 | 8 | 10 |

## 4. Desempenho, capturas e limitações estruturais

Sem medição nova nem alteração de limites (`ORCAMENTO.md` e `hardware-2014.md` não foram tocados). Permanece apenas o teto estrutural externo à J01 apontado em `VEREDITO-7.md:136-138` (cena completa na J00, controle de carga + contagem direta de descartes, H4 sem `flushAndWait` por quadro, H1 e H3 em hardware real de 2014).

## 5. Arquivos tocados nesta iteração

- `docs/research/jogo/referencias-visuais.md` (`:180`, 1 linha editada no lugar)
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-8.md` (novo)
- `docs/gauntlet/jogo/ESTADO.md` (atualizado para J01.8 em julgamento)
