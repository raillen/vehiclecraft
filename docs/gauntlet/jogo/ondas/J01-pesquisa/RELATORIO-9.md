# RELATORIO — J01 Pesquisa, iteração 9

Correção direta dos três defeitos leves (`L1–L3`) do `VEREDITO-8.md` pelo orquestrador, exclusivamente de documentação e registros históricos. Não há código nem medição nova no jogo nesta onda; permanecem os dados históricos da J00.1 e os comandos executados após a última edição. Sem fonte externa nova, sem GPL e sem código copiado.

## 1. Base e HEAD

- Base de início: `44808b0` (`gauntlet-jogo(J01.8): veredito — nota 9,0`).
- Arquivos alterados nesta iteração: `CHANGELOG.md` (`:24-25`), este relatório (`docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-9.md`) e `docs/gauntlet/jogo/ESTADO.md`.
- `RELATORIO-8.md` permanece intacto como registro histórico da iteração 8 (`f0aaeeb`).

## 2. Comandos executados

Conferência exata de renderização em GFM com **`python3 -I` e `markdown_it` 3.0.0** (`MarkdownIt("commonmark").enable("table")`), verificando contagem uniforme de `<td>`/`<th>` por tabela e extraindo os `<code>` do HTML para executá-los sem alteração:

```bash
python3 -I - << 'EOF'
import html, re, subprocess, markdown_it
from markdown_it import MarkdownIt

md = MarkdownIt("commonmark").enable("table")
print("markdown_it:", markdown_it.__version__)

for path in [
    "docs/research/jogo/referencias-visuais.md",
    "docs/research/jogo/ORCAMENTO.md",
    "docs/research/jogo/hardware-2014.md",
    "docs/research/jogo/filament-hardware-fraco.md",
    "docs/research/jogo/tecnicas-orcamento.md",
    "docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-8.md",
    "docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-9.md",
]:
    rendered = md.render(open(path).read())
    tables = re.findall(r"<table>.*?</table>", rendered, flags=re.S)
    mismatches = sum(
        1 for tb in tables
        if len({len(re.findall(r"<t[hd][^>]*>", r)) for r in re.findall(r"<tr>(.*?)</tr>", tb, flags=re.S)}) > 1
    )
    print(f"{path}: tables={len(tables)} html_mismatches={mismatches}")

html_ref = md.render(open("docs/research/jogo/referencias-visuais.md").read())
codes_ref = [html.unescape(c) for c in re.findall(r"<code>(.*?)</code>", html_ref)]
cmd_180 = next(c for c in codes_ref if c.startswith("grep -oE"))
out_180 = subprocess.check_output(cmd_180 + " | wc -l", shell=True, cwd="docs/research/jogo", text=True).strip()
print("HTML <code> :180 =", cmd_180, "=>", out_180)

html_r9 = md.render(open("docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-9.md").read())
codes_r9 = [html.unescape(c) for c in re.findall(r"<code>(.*?)</code>", html_r9)]
for c in codes_r9:
    if (c.startswith("grep -oE ") or c.startswith("grep -nE ")) and c.endswith("| wc -l"):
        out = subprocess.check_output(c, shell=True, text=True).strip()
        print("HTML <code> RELATORIO-9 =", c, "=>", out)
EOF
```

Saídas reais observadas após a última edição:

| Verificação | Comando / Escopo | Saída real |
| --- | --- | --- |
| Renderização HTML de tabelas (`markdown_it` 3.0.0) | script `python3 -I` acima nos 5 arquivos do dossiê + `RELATORIO-8.md` + `RELATORIO-9.md` | `referencias-visuais.md` (`tables=9`), `ORCAMENTO.md` (`21`), `hardware-2014.md` (`7`), `filament-hardware-fraco.md` (`10`), `tecnicas-orcamento.md` (`8`), `RELATORIO-8.md` (`3`), `RELATORIO-9.md` (`3`) — todos com `html_mismatches=0` |
| Comando HTML extraído de `referencias-visuais.md:180` | `grep -oE '[A-Za-z_.-]*\.(h\|cpp):[0-9-]*' ORCAMENTO.md \| sort -u` (rodado em `docs/research/jogo/`) | `23` linhas (`19` Filament em 7 arquivos + `4` do jogo; mais `RELEASE_NOTES.md:1027` = `20` Filament em 8 arquivos) |
| Comandos HTML extraídos desta tabela | `grep -oE '[A-Za-z_.-]*\.(h\|cpp):[0-9-]*' docs/research/jogo/ORCAMENTO.md \| sort -u \| wc -l` e `grep -nE '1,5\|1,9\|1,52\|2,12' docs/research/jogo/*.md \| wc -l` (rodados da raiz) | `23` e `48` |
| Contagens de linhas, `http` e `hipótese` em `docs/research/jogo/*.md` | `wc -l`, `grep -c http`, `grep -c 'hipótese'`, `grep -ic 'hipótese'` | `ORCAMENTO`: 366 / 2 / 68 / 73 · `hardware-2014`: 119 / 10 / 12 / 13 · `referencias-visuais`: 182 / 21 / 12 / 12 · `filament-hardware-fraco`: 226 / 5 / 7 / 7 · `tecnicas-orcamento`: 120 / 13 / 8 / 10 |

## 3. Defeitos do veredito anterior (VEREDITO-8, nota 9,0)

| ID | Situação | Evidência |
| --- | --- | --- |
| **L1** | **Corrigido** | Frase exata em relação ao `RELATORIO-8.md:17`: o comando renderizado em `referencias-visuais.md:180` usa **o mesmo regex ERE e obtém o mesmo resultado (`23`)** que o bloco cercado, porém referencia `ORCAMENTO.md` relativo (roda dentro de `docs/research/jogo/`), enquanto os comandos abaixo rodam da raiz do repositório com `docs/research/jogo/ORCAMENTO.md` e `\| wc -l` no final. Conferido no script da §2 (`cwd="docs/research/jogo"` vs raiz) |
| **L2** | **Corrigido** | Este relatório segue todas as **8 seções** de `docs/gauntlet/jogo/FORMATOS.md:40-49`, explicita na §2 o comando exato em `python3 -I` com `markdown_it` 3.0.0 (`MarkdownIt("commonmark").enable("table")`), a extração dos `<code>` do HTML e sua execução, e inclui integralmente as seções 6 (`Números marcados como medido × hipótese`) e 7 (`O que não foi verificado e por quê`) |
| **L3** | **Corrigido** | `CHANGELOG.md:24-25` atualizado: a linha "Evidência" agora lista os vereditos de `docs/gauntlet/jogo/placar.json` (**J00.1 = 6,6**, auditoria = 3,0, **J01.1 = 6,3** até **J01.8 = 9,0**) e explicita que os tempos da J00.1 não foram reproduzíveis sob `load_average` 5,7–8,2; a linha "Não verificado" removeu "A J00.1 aguarda veredito" e registra o estado atual real (J00.2 parada por B-06; J01 fechando ajustes documentais para estacionar em 9,3) |

## 4. Tabela de desempenho

Não houve medição nova nesta iteração de pesquisa (`ORCAMENTO.md` e os 6 JSON em `docs/gauntlet/jogo/base/benchmark/` não mudaram). Permanece a linha de base histórica da J00.1 (`VEREDITO-1.md`, RTX 3060, 5 repetições, `load_average` 5,73–8,20, tempos **não reproduzíveis**; mediana / pior valor por cena em `ORCAMENTO.md` §15.1):

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx (pior das 5) | CPU ms p99 (sim/sessão/render/UI) | GPU ms p99 | draws | tris | MB textura |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mínimo emulado (`evo-sedan` arcade) | padrão | OpenGL FL1 | 1280×720 | 1,2087 | 2,0138 | 5,0069 / 5,3464 | 17,6527 | 0,0818 / 0,0074 / 2,5115 / 0,8836 | 0,9902 / 1,1346 | 356 | 112 388 | 16,28 |
| mínimo emulado (`opala` arcade) | padrão | OpenGL FL1 | 1280×720 | 1,1639 | 1,6086 | 4,4520 / 4,7159 | 26,9022 | 0,0781 / 0,0069 / 1,2808 / 0,0919 | 0,9247 / 1,5176 | 274 | 98 663 | 15,91 |

Nota sobre o `main` pós-`3d661ec`: registrado em `ORCAMENTO.md:361` e `ESTADO.md:17-22` (`gpu_ms` p99 = `2,386 ms` sem julgamento, B-03).

## 5. Capturas

Não se aplica (onda de pesquisa documental, sem alteração gráfica ou geração de imagens no jogo).

## 6. Números marcados como medido × hipótese

- **Medido (verificação documental nesta iteração):** saída de `markdown_it` 3.0.0 (`html_mismatches=0`), execução dos comandos `<code>` extraídos do HTML (`23` e `48`) e contagens `wc -l` / `grep -c` / `grep -ic` sobre `docs/research/jogo/*.md`.
- **Medido na J00.1 (contadores reproduzíveis; tempos não reproduzíveis):** tabela da §4 e `quadros` idênticos (`2948`, `2444`, `3621`, `7213`) descritos em `ORCAMENTO.md` §15.
- **Inferido (indireto):** `0 quadros descartados na J00.1` em `ORCAMENTO.md:286`, `:299` e `:348`.
- **Hipótese de projeto:** limites de draws (`≤ 600`), triângulos (`≤ 324 000`), memória (`≤ 512 MB`), CPU por categoria (`sim/sessao/render_submissao/ui`), `quadro_ms` `p95 ≤ 16,0` e `p50 ≤ 14,0 ms`, `gpu_ms ≤ 1,5 ms`, e razões `H1–H4` (tendo H2 fonte secundária sintética no PassMark).

## 7. O que não foi verificado e por quê

- **`bash game/scripts/verify.sh` e `--benchmark` em Release:** não executados porque a iteração altera apenas arquivos `.md` (`CHANGELOG.md`, `ESTADO.md` e este relatório); nenhum arquivo C++ ou ativo do jogo foi tocado.
- **Parser `marked` (Node):** não há pacote `marked` instalado neste ambiente; usada a renderização GFM de tabelas equivalente de `markdown_it` 3.0.0 instalado localmente.
- **Teto estrutural externo à J01 (itens 4–6 de `VEREDITO-8.md`):** medição de cena completa (8 carros + cenário), controle de carga da máquina (D-M2) e contagem direta de quadros descartados (D-M4), `H4` sem `flushAndWait` por quadro, medição de `main` pós-B-03 e validação humana em GPU e CPU reais de 2014 (`H1`/`H3`). Dependem da J00 e de hardware físico, fora do escopo da J01.

## 8. Arquivos tocados nesta iteração

- `CHANGELOG.md` (`:24-25`)
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-9.md` (novo)
- `docs/gauntlet/jogo/ESTADO.md` (atualizado para J01.9 em julgamento)
