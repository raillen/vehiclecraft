# RELATORIO — J01 Pesquisa, iteração 5

Escrito pelo pesquisador (Sonnet 5.5, subagente), a pedido da thread orquestradora. Não há código nesta onda. Tudo que consta como "medido" abaixo é **leitura de fonte externa aberta nesta iteração**, **aritmética sobre ela** ou **leitura dos JSON da J00.1**. A J00.1 **foi julgada (6,6)**: os contadores são determinísticos e medidos; os tempos **não são reproduzíveis** (load médio 5,9–8,2 na base; p99 do juiz +137 % a +609 % com load 9–22, conforme `ondas/J00-infraestrutura/VEREDITO-1.md`). **Nada foi medido por mim no jogo.**

> **Nota factual do orquestrador (17/12/2026):** antes de encerrar, o pesquisador rodou o comando de conferência final (`toolu_01FQmqkX4zBnXxN3qviYcrvv`) e atingiu o limite de 5 h da conta Claude (01h44 BRT) antes de aplicar os ajustes de contagem/linha que o comando devolveu. Abaixo foram corrigidos apenas esses números factuais já medidos pela saída do comando (`49 → 47`, `:316-326 → :316-325`, `:328 → :329`, `71 para 68 → 66 para 68` no `grep -c`, e a composição exata das 20 citações de `.h:`/`.cpp:`) e registrado o commit `3d661ec` que integrou esta iteração ao tronco. Os arquivos do dossiê em `docs/research/jogo/` não foram alterados pelo orquestrador.

## 1. Base e HEAD

- HEAD no início da pesquisa: `23117aa` ("gauntlet-jogo(J01.4): veredito — nota 8,6"). O veredito avaliado é o `VEREDITO-4.md` (nota 8,6), seção "Para chegar a 10".
- O pesquisador escreveu só em `docs/research/jogo/` e neste arquivo e não fez commit; na sequência, o commit `3d661ec` (17/12/2026 02h54 BRT) integrou ao `main` os quatro arquivos desta iteração junto de outras frentes, e `d021dbb` avançou o gauntlet do estúdio. As modificações presentes no repositório fora de `docs/research/jogo/` e `RELATORIO-5.md` **não são do pesquisador**.
- **Privacidade:** nenhuma busca nem requisição levou dado do usuário ou do projeto. As buscas e as páginas abertas usaram só termos técnicos genéricos (nome de CPU, nome de placa, nome de benchmark).
- O item **L7** do veredito foi corrigido pelo orquestrador, fora do meu escopo; não o contei como meu.

## 2. Comandos executados (saída real resumida)

| Comando | Resultado |
| --- | --- |
| `curl -sL -A <User-Agent genérico de navegador>` em `tomshardware.com/reviews/radeon-r7-265-review,3748.html` (página 1) e `…3748-7.html` (página 7) | HTTP 200; texto completo. O `WebFetch` devolvia só a navegação. Usei só citações curtas |
| `curl` em quatro páginas públicas do PassMark (`cpu.php?cpu=…&id=4325`, `…828`, `…1475`, `…1814`) | HTTP 200. Nota **por thread** (single-thread): Ryzen 5 5600G 3178 (16 886 amostras); i5-3570K 2044 (10 801); i5-3330 1715 (3 161); FX-4300 1479 (2 293) |
| `curl` no CPU-Monkey | HTTP 403: **não aberto, não citado** |
| `curl` no versus.com | HTTP 202, corpo vazio: **não aberto, não citado** |
| `python3 -I <script> docs/gauntlet/jogo/base/benchmark` (**da raiz do repositório**) | Mediana e pior valor das 5 repetições por cena, para as 8 linhas de tempo (seção 4). O script não está no repositório; vai transcrito na seção 4 |
| Aritmética do H2 em `python3` (5600G ÷ cada CPU; limites ÷ fator) | 1,5548×, 1,8531×, 2,1487×; limites 5,467 / 4,587 / 4,25 / 3,956 ms no total (`ORCAMENTO.md` §3.3) |
| `python3` para a razão entre placas do Tom's | 52,6 ÷ 50,1 = 1,050; 50,1 ÷ 47,7 = 1,050; 52,6 ÷ 47,7 = 1,103; 1 024 × 2 × 0,925 = 1,894 TFLOPS; 179,2 ÷ 153,6 = 1,1667 |
| `grep -n "1,5\|1,9\|1,52\|2,12" docs/research/jogo/*.md` (pedido pelo brief, **rodado depois de todas as edições**) | **47** ocorrências (`| wc -l`). Todas as que falam de limite de GPU seguem a §3.0: `ORCAMENTO.md:9`, `:32`, `:61`, `:81-92`, `:227`, `:254-258`, `:294`, `:318`, `:343`, `:348`. As demais são outra grandeza (TFLOPS, GB/s, fps, "1,5 milhão" de triângulos, fatores de CPU 1,55×) |
| `grep -n '\.h:\|\.cpp:' docs/research/jogo/ORCAMENTO.md` | **20** citações distintas de `arquivo:linha`, sendo 19 em 7 arquivos do Filament e 1 do jogo (`benchmark-measure.cpp:48-50`), além de `RELEASE_NOTES.md:1027` (seção 3, L10) |
| `grep -n "H2" docs/research/jogo/*.md`, `grep -n "não pesquisado"` | Nenhum "H2 … sem fonte" sobrou em `ORCAMENTO.md`/`hardware-2014.md`. Resta "hipótese sem fonte" em `tecnicas-orcamento.md:91` (carros como impostor; assunto diferente) |
| `wc -l`, `grep -c hipótese`, `grep -c http` nos 5 arquivos | Seção 6 |
| `git log -1`, `git status --short docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa` | HEAD `23117aa`; três arquivos de pesquisa modificados + este relatório novo |

Não rodei `npm test` nem `npm run build`: não há código nesta onda.

## 3. Defeitos do veredito anterior (VEREDITO-4, nota 8,6)

| ID | Situação | Evidência |
| --- | --- | --- |
| **L1** | **Corrigido** | A divisão "1,5 a 1,52" / "1,52 a 1,9" da §3.2 (`ORCAMENTO.md:88-92`) agora vale em todo lugar que cita a faixa: **Resposta curta** (`:9`), **§1.1** (`:32`: "≤ 1,5", sem "1,52 como limite"), **§3.0** (`:61`), **§11 item 3** (`:227`: "1,5 a 1,52 estoura o limite adotado, mas ainda cabe nos 14,0 ms…"), **§14** (`:254-258`, uma linha por faixa) e **§15.3** (`:343`). O `grep` pedido (seção 2) foi rodado depois da última edição e cada ocorrência de limite de GPU foi lida. Uma divergência de arredondamento achada na conferência (`13,97` na `:294` × `13,96` na `:318`/`:343`) foi unificada em `1,5176 × 9,2 = 13,96` |
| **L2** | **Corrigido** | `ORCAMENTO.md:314` ("Veredito por cena (iteração 5, L2 e L4)") e a tabela `:316-325` (resumo em `:327`): **todas as linhas de tempo** da §15.1 (`gpu_ms`, `sim`, `sessao`, `render_submissao`, `ui`, `quadro_ms` p99, p95, p50) têm, por cena, **mediana / pior valor das 5 repetições, repetições acima do limite e veredito**, mais a coluna "Cenas que estouram". Recalculado dos JSON da J00.1 com `python3 -I` (seção 4). A frase "Como recalcular" fica em `:329` |
| **L3** | **Corrigido** | `ORCAMENTO.md:344` (§15.3, linha "Materiais ≤ 8, instâncias ≤ 48") diz "há também **a linha acima (GPU) e as duas abaixo (`render_submissao`, `ui`)**". Conferido: `:343` é a linha da GPU; `:345-346` são `render_submissao` e `ui` |
| **L4** | **Corrigido** | `ORCAMENTO.md:299-301`: três linhas novas na §15.1 — `quadro_ms` p99 (≤ 16,7), **p95 (≤ 16,0)** e **p50 (≤ 14,0)**; a tabela principal ficou com 19 linhas de dados. Faixas: p99 3,99–5,35; p95 1,56–2,24; p50 1,16–1,21; 0 de 20 acima em cada uma. Os limites p95 e p50 são **hipótese de projeto** (só o p99 vem do README); isso está dito nas linhas, na **§3.1** (`:71-72`) e em `:348` (§15.3, folgas 3,1× / 7,1× / 11,5×) |
| **L5** | **Corrigido** | `ORCAMENTO.md:285` (D-M3) e `:286` (D-M4) na lista "O que a medição é, e o que não é" da §15, com a fonte `ondas/J00-infraestrutura/VEREDITO-1.md:63-64`. **D-M3:** os contadores são um retrato estático da cena, não os "renderables visíveis". **D-M4:** `measureFrame` avança a simulação 2 passos e **descarta o quadro** quando `beginFrame()` o recusa, então quadro sem `beginFrame()` não entra na amostra (`game/source/app/src/benchmark-measure.cpp:48-50`, lido, não executado). Uma redação anterior minha ligava isso a `vsyncs_perdidos`; reli o código e **corrigi**: nenhum campo do JSON conta os quadros descartados, e `vsyncs_perdidos` é `null` e mede outra coisa |
| **L6** | **Corrigido** | `ORCAMENTO.md:8` (Resposta curta): "Os limites de `quadro_ms` da §3.1 são **três**: p99 ≤ 16,7 ms (README), **p95 ≤ 16,0 ms** e **p50 ≤ 14,0 ms**. Os dois últimos são hipótese de projeto…" |
| **L7** | **Não é meu** | Corrigido pelo orquestrador (fora do meu escopo de escrita) |
| **L8** | **Corrigido** | `referencias-visuais.md:113`, o ponto "Divergência de nome, **reconciliada na iteração 5 (L8)**", com quatro itens, todos de citações exatas da página 1 do Tom's (`…radeon-r7-265-review,3748.html`; URL acrescentada à linha de fonte da §1.4): (1) **mesmo silício** — "the Curaçao GPU (formerly named Pitcairn)", "Curaçao/Pitcairn", título "Pitcairn's Second Lease On Life"; (2) **configuração da HD 7850** — "sports the Radeon HD 7850's same configuration", "Four of Curaçao/Pitcairn's Compute Units are disabled, leaving 16" (16 CUs, 1 024 shaders, 64 TMUs, 32 ROPs, 256 bits); (3) **clocks e memória** — R7 265 "up to 925 MHz" (base 900), GDDR5 a 1 400 MHz, 179,2 GB/s, 150 W contra HD 7850 860 MHz, 1 200 MHz, 153,6 GB/s, 130 W; "an overclocked Radeon HD 7850"; "up to 1.89 TFLOPS of FP32" (1 024 × 2 × 0,925 = 1,894; base: 1 843,2 GFLOPS; banda 179,2 ÷ 153,6 = 1,1667); (4) **"Pitcairn Pro" é o rótulo do nosso dossiê** (`hardware-2014.md:24-25`, Wikipedia), **não** está no Tom's e **não foi reverificado**. Retirei uma frase minha sem fonte ("a AMD renomeou a linha em 2014"). `hardware-2014.md:16` tem o mesmo cruzamento (tabela `:24-25` conferida contra a página 1; sem mudança nos números) |
| **L9** | **Corrigido** | `referencias-visuais.md:111` (limite **(f)** de "Limites para usar o número") e `:118` ("Efeito prático"): citação da página 7 do Tom's — "[GRID 2] is a good-looking game, we know it to be more platform-bound than anything else. As a result, we're able to crank up the title's Ultra preset, enable soft ambient occlusion, and turn on 8x MSAA" (CPU i5-2550K a 4,2 GHz). **Efeito nas razões:** R7 265 ÷ HD 7850 = 1,050, GTX 660 ÷ R7 265 = 1,050, GTX 660 ÷ HD 7850 = 52,6 ÷ 47,7 = 1,103 são **piso** (limite inferior) da diferença real de GPU, porque tempo de CPU/plataforma compartilhado comprime a razão. O Tom's **não publica** a fatia de CPU; a compressão **não está dimensionada** e está marcada como hipótese qualitativa |
| **L10** | **Corrigido** | `referencias-visuais.md:180`, linha `google/filament` da §5: agora lista **cabeçalhos 1.82.0, `RELEASE_NOTES.md` e um arquivo de código-fonte (`OpenGLDriver.cpp`)**, e as citações por documento — `ORCAMENTO.md` §3.2 `Renderer.h:92`, §4 `RELEASE_NOTES.md:1027`, §7 `LightManager.h`, `Options.h:750-752`, `View.h:667-671`, `RenderableManager.h:406-410`, §8 `View.h:383`, `Options.h:729`, `Options.h:73-77`, `Options.h:100-101`, `OpenGLDriver.cpp:1104`, §10 `IndirectLight.h:269`, `View.h` — além de `filament-hardware-fraco.md`, `tecnicas-orcamento.md` e `referencias-visuais.md` §3. Licença **Apache-2.0**. Do `OpenGLDriver.cpp` entra só o **fato em palavras** (o backend GL 4.1 usa caminho próprio para texturas multisample; comentário em `:1104-1105`, lido por `filament-hardware-fraco.md` §8), sem copiar código. Conferido com `grep -n '\.h:\|\.cpp:' ORCAMENTO.md`: 20 ocorrências distintas (19 em 7 arquivos do Filament — `Renderer.h`, `LightManager.h`, `Options.h`, `View.h`, `RenderableManager.h`, `OpenGLDriver.cpp`, `IndirectLight.h` — mais `benchmark-measure.cpp:48-50` do jogo; `RELEASE_NOTES.md:1027` completa os 8 arquivos do Filament em `referencias-visuais.md:180`) |
| **H2** | **Corrigido em parte (fonte secundária; sem medição)** | `ORCAMENTO.md:45` (tabela de hipóteses), **§3.3 `:112-124`** (tabela e "Pior caso confrontado"), `:239`, `:351` e `:361`; `hardware-2014.md:104` e `:117`. **Fonte:** PassMark, nota **por thread** — 5600G 3178 contra i5-3570K 2044 (**1,5548×**), i5-3330 1715 (**1,8531×**), FX-4300 1479 (**2,1487×**). O 2× adotado cai **dentro** da faixa 1,55×–2,15×. Limites de dev no total: 5,467 / 4,587 / **4,25** / 3,956 ms; por fase no 2×: sim 1,5, sessão 0,5, render 1,75, UI 0,5. **Pior caso (2,15×)** confrontado: **nenhum veredito por cena muda**; a única borda é `ui` da `opala` no extremo indulgente (1,55×: limite 0,643 contra pior valor 0,6435, que o ultrapassa por 0,0003 ms). **O que a fonte não é:** nota sintética de uma thread, **não medida no nosso jogo**; o chip real do perfil mínimo e o número de núcleos usado seguem desconhecidos. O H2 **continua hipótese**, agora com faixa e fonte |

## 4. Tabela de desempenho (recalculada com `python3 -I`)

Nenhum número desta tabela foi medido por mim: vêm da leitura dos JSON da J00.1 (`min_*.json`, 4 cenas × 5 repetições, commit `a0cd1b4f0bf9`, Release `-O2`). O critério soberano do gauntlet, o desempenho em GPU de 2014, **não é medido aqui**: o PC de dev (Ryzen 5 5600G, RTX 3060) não é o hardware-alvo e os tempos **não são reproduzíveis** (load 5,9–8,2).

**Como recalcular** (da raiz do repositório; o script abaixo é o que usei, mas **não está no repositório**):

```text
python3 -I recompute.py docs/gauntlet/jogo/base/benchmark
```

```python
import json, os, statistics, sys
pasta = sys.argv[1]
cenas = {
    "evo-sedan arcade":  "min_opengl-fl1_1280x720_evo-sedan_arcade.json",
    "evo-sedan simcade": "min_opengl-fl1_1280x720_evo-sedan_simcade.json",
    "opala arcade":      "min_opengl-fl1_1280x720_opala_arcade.json",
    "popular-classico":  "min_opengl-fl1_1280x720_popular-classico_arcade.json",
}
linhas = [  # (rótulo, extrator por repetição, limite)
    ("gpu_ms p99", lambda r: r["gpu_ms"]["p99"], 1.5),
    ("sim p99", lambda r: r["cpu_ms"]["sim"]["p99"], 1.5),
    ("sessao p99", lambda r: r["cpu_ms"]["sessao"]["p99"], 0.5),
    ("render_submissao p99", lambda r: r["cpu_ms"]["render_submissao"]["p99"], 1.75),
    ("ui p99", lambda r: r["cpu_ms"]["ui"]["p99"], 0.5),
    ("quadro_ms p99", lambda r: r["quadro_ms"]["p99"], 16.7),
    ("quadro_ms p95", lambda r: r["quadro_ms"]["p95"], 16.0),
    ("quadro_ms p50", lambda r: r["quadro_ms"]["p50"], 14.0),
]
dados = {n: json.load(open(os.path.join(pasta, f)))["repeticoes"] for n, f in cenas.items()}
for rotulo, extrair, limite in linhas:
    for nome, reps in dados.items():
        v = [extrair(r) for r in reps]
        acima = sum(x > limite for x in v)
        print(rotulo, nome, min(v), statistics.median(v), max(v), f"{acima}/5", "ESTOURA" if acima else "passa")
```

Regra da §3.0: o campo é o p99 de **cada repetição**; a cena passa só se **as 5** ficam ≤ limite. Mínimo / **mediana** / **pior** das 5 repetições por cena:

| Linha (limite) | `evo-sedan` arcade | `evo-sedan` simcade | `opala` arcade | `popular-classico` arcade | Cenas que estouram |
| --- | --- | --- | --- | --- | --- |
| `gpu_ms` p99 (≤ 1,5) | 0,9124 / 0,9902 / 1,1346 · 0/5 | 0,9257 / 0,9677 / 1,0281 · 0/5 | 0,8499 / 0,9247 / **1,5176** · **1/5** | 0,8980 / 0,9472 / 0,9902 · 0/5 | **1 de 4** (`opala`) |
| `sim` p99 (≤ 1,5) | 0,0808 / 0,0818 / 0,0827 · 0/5 | 0,0833 / 0,0863 / 0,0872 · 0/5 | 0,0771 / 0,0781 / 0,0794 · 0/5 | 0,0751 / 0,0752 / 0,0757 · 0/5 | 0 de 4 |
| `sessao` p99 (≤ 0,5) | 0,0070 / 0,0074 / 0,0078 · 0/5 | 0,0046 / 0,0052 / 0,0063 · 0/5 | 0,0069 / 0,0069 / 0,0073 · 0/5 | 0,0055 / 0,0060 / 0,0065 · 0/5 | 0 de 4 |
| `render_submissao` p99 (≤ 1,75) | 2,2219 / 2,5115 / 2,6495 · **5/5** | 2,0885 / 2,3241 / 2,7227 · **5/5** | 1,1446 / 1,2808 / 1,3499 · 0/5 | 1,1626 / 1,1707 / 1,2693 · 0/5 | **2 de 4** (10 de 20) |
| `ui` p99 (≤ 0,5) | 0,3257 / 0,8836 / 0,9986 · **4/5** | 0,4392 / 0,9857 / 1,0452 · **4/5** | 0,0594 / 0,0919 / 0,6435 · **1/5** | 0,0681 / 0,7869 / 0,9328 · **4/5** | **4 de 4** (13 de 20) |
| `quadro_ms` p99 (≤ 16,7) | 4,9136 / 5,0069 / 5,3464 · 0/5 | 4,5255 / 4,9940 / 5,2697 · 0/5 | 3,9906 / 4,4520 / 4,7159 · 0/5 | 3,9861 / 4,3118 / 4,4726 · 0/5 | 0 de 4 |
| `quadro_ms` p95 (≤ 16,0) | 1,9630 / 2,0138 / 2,0614 · 0/5 | 1,9309 / 1,9855 / 2,2436 · 0/5 | 1,5572 / 1,6086 / 1,6590 · 0/5 | 1,6104 / 1,6380 / 1,6562 · 0/5 | 0 de 4 |
| `quadro_ms` p50 (≤ 14,0) | 1,2046 / 1,2087 / 1,2149 · 0/5 | 1,1980 / 1,2012 / 1,2069 · 0/5 | 1,1612 / 1,1639 / 1,1672 · 0/5 | 1,1726 / 1,1771 / 1,1800 · 0/5 | 0 de 4 |

Informativos, sem limite: `gpu_ms` p50 0,7301–0,7475; `load_average[0]` 5,9–8,2; `quadro_ms.max` 11,6511–26,9022 (acima de 16,7 em 10 de 20).

Folga no pior valor: 16,7 ÷ 5,3464 = 3,12 (p99); 16,0 ÷ 2,2436 = 7,13 (p95); 14,0 ÷ 1,2149 = 11,52 (p50); 0,5 ÷ 0,0078 = 64,1 (`sessao`); 1,5 ÷ 0,0872 = 17,2 (`sim`).

**Sensibilidade ao H2** (limites ÷ fator, faixa 1,55×–2,15×): nenhum veredito por cena muda; o único caso na borda é `ui` da `opala`, no extremo indulgente (1,55×).

**Leitura honesta:** `ui` estoura nas 4 de 4 cenas, `render_submissao` em 2 de 4, `gpu_ms` em 1 de 4 (`opala`, 1,5176; cabe nos 14,0 ms: 1,5176 × 9,2 = 13,96). `sim`, `sessao` e as três linhas de `quadro_ms` passam em 4 de 4. Como a máquina estava carregada e os tempos não são reproduzíveis, **os estouros de tempo não permitem condenar nem absolver** um limite; só os de contador (materiais 54–60 contra 8; instâncias 134–175 contra 48) são reproduzíveis.

## 5. Capturas

Não se aplica (onda de pesquisa, sem interface). As páginas do Tom's e do PassMark foram baixadas para o scratchpad da sessão (`/tmp/claude-1001/-home-raillen-Documentos-Projetos-vehicle-craft/7020d5af-02e1-427e-bdfb-db6030fe9735/scratchpad/`), **fora do repositório**: são conteúdo de terceiros, não foram copiados para o projeto, e a fonte citada nos documentos é a URL.

## 6. Números marcados como medido × hipótese

- **Medido (fonte aberta nesta iteração):** páginas 1 e 7 do review do R7 265 no Tom's Hardware (© Future; só citações curtas); notas por thread do PassMark nas quatro CPUs; contagens e faixas da seção 4 (JSON da J00.1).
- **Aritmética sobre fonte:** 5600G ÷ i5-3570K = 3178 ÷ 2044 = 1,5548; ÷ i5-3330 = 1,8531; ÷ FX-4300 = 2,1487; 14,0 ÷ 9,2 = 1,5217; 1,5176 × 9,2 = 13,96; 1,52 × 9,2 = 13,98; R7 265 ÷ HD 7850 = 1,050; GTX 660 ÷ HD 7850 = 1,103.
- **Hipótese de projeto (marcada como tal):** p99 como regra de limite; agregação 5 de 5; limite de GPU 1,5 ms; limites p95 ≤ 16,0 e p50 ≤ 14,0 de `quadro_ms`; H1 (fator GPU 6,6×–9,2×); **H2 (fator CPU 2×, agora com faixa de fonte secundária, 1,55×–2,15×, sem medição no jogo)**; H3 (5 µs por draw); H4 (pipeline CPU/GPU, que a J00.1 **não decide**); a compressão das razões do GRID 2 por tempo de CPU (qualitativa, sem tamanho); todos os limites de draws, triângulos, memória, materiais e CPU por categoria.
- **Contagens nos arquivos de `docs/research/jogo/` (agora):**

| Arquivo | Linhas | "hipótese" | `http` |
| --- | --- | --- | --- |
| `ORCAMENTO.md` | 365 | 68 | 2 |
| `hardware-2014.md` | 119 | 12 | 10 |
| `referencias-visuais.md` | 182 | 12 | 21 |
| `filament-hardware-fraco.md` (não tocado) | 226 | 7 | 5 |
| `tecnicas-orcamento.md` (não tocado) | 120 | 8 | 13 |

  A variação de "hipótese" em `ORCAMENTO.md` (`grep -c "hipótese"`, sensível a maiúsculas: de **66** em `23117aa` para **68**; `grep -ic`: de **71** para **73**; ocorrências totais case-sensitive: de **70** para **74**) vem de H2/§3.0 trocarem "hipótese sem fonte" por texto com a faixa e a fonte enquanto L4/L5/L6 acrescentaram `"hipótese de projeto"` aos limites p95/p50 de `quadro_ms` (`:8`, `:71-72`, `:300`, `:301`, `:348`); não há remoção de ressalva.

- **Fontes novas e licença:**

| Fonte | Uso | Licença / direitos |
| --- | --- | --- |
| Tom's Hardware, review do R7 265, páginas 1 e 7 | L8, L9 (citações curtas e números) | © Future; só citação curta com URL, nenhuma imagem copiada |
| PassMark, páginas públicas de CPU (4325, 828, 1475, 1814) | H2 (quatro números) | Sem licença declarada na página; só os **números** foram citados, com URL |
| `google/filament` (cabeçalhos, `RELEASE_NOTES.md`, `OpenGLDriver.cpp`) | L10 (referência cruzada; nenhuma fonte nova) | **Apache-2.0**; só o fato em palavras, nenhum código copiado |

  Nenhum projeto GPL foi consultado nesta iteração (ADR-36).

## 7. O que não foi verificado e por quê

- **H2 não foi medido no jogo.** A nota do PassMark é sintética, de uma thread; não diz o IPC do nosso `render_submissao`, nem quantos núcleos o jogo usa, nem qual é o chip real do perfil mínimo. O 2× fica **hipótese com faixa**.
- **CPU-Monkey** (HTTP 403) e **versus.com** (HTTP 202 vazio): não abertos, não citados. Valores de Cinebench R23 (i5-3570K ≈ 731 contra 5600G ≈ 1 421–1 504, cerca de 1,94×–2,06×) vistos **só em resumo de busca**: não entram em nenhum dossiê.
- **Nenhum hardware de 2012 foi medido** e **nenhuma GTX 750 Ti real** foi medida; H1 segue sem medição.
- **D-M3 e D-M4 são leitura de código**, não execução: o comportamento de `benchmark-measure.cpp:48-50` não foi reproduzido.
- **"Pitcairn Pro"** (rótulo do dossiê, vindo da Wikipedia) **não foi reverificado**: o Tom's chama o chip de Curaçao/Pitcairn e não usa "Pro". A conferência cruzada de L8 cobre a **configuração** (CUs, shaders, TMUs, ROPs, clocks, banda), não o rótulo.
- **A compressão das razões do GRID 2** pelo limite de plataforma (L9) **não foi dimensionada**: o Tom's não publica a fatia de CPU. Por isso as razões são "piso", não valor esperado.
- **fps do Tom's lidos de gráfico em imagem** na iteração 4 (média e mínimo, não pior 1 %): o erro de leitura segue sem quantificar; as razões são relativas entre placas, não fps esperado a 720p no nosso jogo.
- **Tempos da J00.1 não reproduzíveis** (load 5,9–8,2): sem limite numérico de `load_average` (não inventei). Qualquer estouro de tempo da seção 4 pode vir da carga da máquina.
- **Requisito de Vulkan do Filament** para o perfil mínimo: não pesquisado (`hardware-2014.md:58`).
- **Limites de draws, triângulos, memória e CPU por categoria** seguem hipótese até a J00 medir a cena completa (8 carros distantes e cenário).
- **Não executei testes de código:** não há código nesta onda.

## 8. Arquivos tocados nesta iteração

Lista exata (o orquestrador faz o commit só com eles):

- `docs/research/jogo/ORCAMENTO.md`
- `docs/research/jogo/hardware-2014.md`
- `docs/research/jogo/referencias-visuais.md`
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-5.md` (novo)

Não tocados: `docs/research/jogo/filament-hardware-fraco.md`, `docs/research/jogo/tecnicas-orcamento.md`, `docs/gauntlet/jogo/ESTADO.md`, `placar.json`, os vereditos e todo o código.
