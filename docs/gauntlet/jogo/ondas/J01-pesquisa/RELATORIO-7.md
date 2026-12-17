# RELATORIO — J01 Pesquisa, iteração 7

Aplicação direta dos três ajustes leves (`L1–L3`) do `VEREDITO-6.md` pelo orquestrador, conforme explicitamente autorizado em `VEREDITO-6.md:140`. Não há código nesta onda e nada foi medido no jogo; os números reproduzidos continuam vindos da leitura dos JSON da J00.1 (`docs/gauntlet/jogo/base/benchmark/`) e de comandos rodados após a última edição. Sem fonte externa nova, sem GPL, sem código copiado.

## 1. Base e HEAD

- Base de início desta iteração: `2a6ac49` (`gauntlet-jogo(J01.6): veredito — nota 9,0`).
- Escopo editado para o próximo veredito: `docs/research/jogo/referencias-visuais.md` (`:180`), `docs/research/jogo/ORCAMENTO.md` (`:286`), `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-7.md` (este arquivo) e `docs/gauntlet/jogo/ESTADO.md`.
- O `RELATORIO-6.md` permanece intacto como registro histórico da iteração 6 (`a7daccc`); o item `L3` é respondido aqui em seção dedicada ("ou no relatório seguinte", conforme `VEREDITO-6.md:130`).

## 2. Defeitos do veredito anterior (VEREDITO-6, nota 9,0)

| ID | Situação | Evidência |
| --- | --- | --- |
| **L1** | **Corrigido** | `referencias-visuais.md:180` (última célula da linha `google/filament`): substituído o pipe sem escape antes de `sort -u` por `\| sort -u`. Conferido com o script de contagem de células por pipes não escapados (`referencias-visuais.md:171`, `:172` e `:180` todas com `cells=4`, `table_mismatches=0` nas 5 tabelas do dossiê + `ESTADO.md` + este relatório) |
| **L2** | **Corrigido** | `ORCAMENTO.md:286` (ressalva D-M4, editada no lugar sem deslocar linhas): acrescentada a proveniência exata do código citado (`benchmark-measure.cpp` e `benchmark.cpp` lidos no HEAD e idênticos ao commit `d540ea5` da J00.1 — `git diff d540ea5 HEAD` vazio para os dois arquivos; explicitado que o commit `a0cd1b4f0bf9` dos JSON antecede `d540ea5` e não continha esses dois arquivos, D-M6 da J00). Contagens de `arquivo:linha` e de `hipótese` em `ORCAMENTO.md` inalteradas (`23` entradas no `grep` de `.h`/`.cpp`; `68`/`73` em `hipótese`) |
| **L3** | **Corrigido** | Em `RELATORIO-6.md:44`, a frase com "só" estava incorreta. **Fato verificado após a última edição:** nenhuma contagem de `hipótese` mudou em nenhum dos 5 arquivos do dossiê nas duas colunas (`grep -c` continua `68 / 12 / 12 / 7 / 8`; `grep -ic` continua `73 / 13 / 12 / 7 / 10`) em relação ao `RELATORIO-5.md` e ao `VEREDITO-5.md` (`0db8cea` → `a7daccc` → HEAD) |

## 3. Comandos executados (após a última edição)

| Comando | Resultado |
| --- | --- |
| Checagem de células GFM em todas as tabelas (`docs/research/jogo/*.md`, `ESTADO.md`, `RELATORIO-7.md`) | `referencias-visuais.md:171`, `:172`, `:180` todos com `cells= 4`; `table_mismatches= 0` |
| `git diff d540ea5 HEAD -- game/source/app/src/benchmark-measure.cpp game/source/app/src/benchmark.cpp \| wc -l` | `0` (arquivos inalterados desde `d540ea5`, onde entraram na J00.1; ausentes em `a0cd1b4`) |
| `wc -l docs/research/jogo/*.md` | `filament-hardware-fraco.md` 226 · `hardware-2014.md` 119 · `ORCAMENTO.md` 366 · `referencias-visuais.md` 182 · `tecnicas-orcamento.md` 120 |
| `grep -c 'http' docs/research/jogo/*.md` | `5 / 10 / 2 / 21 / 13` (ordem do glob `filament / hardware / ORCAMENTO / referencias / tecnicas`; tabela abaixo por nome) |
| `grep -c 'hipótese'` e `grep -ic 'hipótese'` em `docs/research/jogo/*.md` | `-c`: `7 / 12 / 68 / 12 / 8` · `-ic`: `7 / 13 / 73 / 12 / 10` (mesma ordem do glob; igual à tabela abaixo por nome) |
| `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' docs/research/jogo/ORCAMENTO.md \| sort -u \| wc -l` | `23` (`19` do Filament em `7` arquivos + `4` do jogo; `RELEASE_NOTES.md:1027` à parte = `20` do Filament em `8` arquivos) |
| `grep -n '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md \| wc -l` | `48` (inalterado em relação ao `RELATORIO-6.md`) |

Contagens completas dos 5 arquivos de `docs/research/jogo/`:

| Arquivo | Linhas | `http` | `grep -c 'hipótese'` (minúscula) | `grep -ic 'hipótese'` (sem distinguir maiúsculas) |
| --- | --- | --- | --- | --- |
| `ORCAMENTO.md` | 366 | 2 | 68 | 73 |
| `hardware-2014.md` | 119 | 10 | 12 | 13 |
| `referencias-visuais.md` | 182 | 21 | 12 | 12 |
| `filament-hardware-fraco.md` | 226 | 5 | 7 | 7 |
| `tecnicas-orcamento.md` | 120 | 13 | 8 | 10 |

**Fato explícito (L3):** em ambas as colunas (`grep -c` e `grep -ic`), nenhuma contagem de `hipótese` mudou em nenhum dos 5 arquivos em relação ao `RELATORIO-5.md` / `VEREDITO-5.md` (o aparente `10 → 8` em `tecnicas-orcamento.md` entre as iterações 4 e 5 decorria apenas da troca entre `-ic` e `-c`).

## 4. Tabela de desempenho e capturas

Não há medição nova nem código gráfico nesta onda; permanece a linha de base histórica da J00.1 descrita em `ORCAMENTO.md` §15 (JSON da J00.1, RTX 3060, `load_average` 5,73–8,20, **não reproduzível**) e o apontamento para a divergência do `main` pós-`3d661ec` em `ORCAMENTO.md:361` e `ESTADO.md:17-22`.

## 5. Números marcados como medido × hipótese

Sem mudança de limites: draws, triângulos, memória, CPU por categoria e H1–H4 permanecem marcados como hipótese ou fonte secundária até a medição da cena completa na J00 e validação humana em GPU/CPU reais de 2014. A inferência `0 quadros descartados na J00.1` em `ORCAMENTO.md:286`, `:299` e `:348` segue rotulada como inferência indireta válida apenas para a J00.1.

## 6. O que não foi verificado e por quê

- Contagens diretas de `beginFrame()` descartados, cena completa (8 carros distantes + cenário), controle de carga da máquina, H4 sem `flushAndWait` por quadro e medições reais em hardware de 2014 (itens estruturais 4–6 do `VEREDITO-6.md`, fora do escopo da J01).
- Testes C++ (`verify.sh`) e `--benchmark`: sem alteração em código ou ativos do jogo.

## 7. Arquivos tocados nesta iteração

- `docs/research/jogo/referencias-visuais.md` (`:180`, 1 linha editada no lugar)
- `docs/research/jogo/ORCAMENTO.md` (`:286`, 1 linha editada no lugar)
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-7.md` (novo)
- `docs/gauntlet/jogo/ESTADO.md` (atualizado para J01.7 em julgamento)
