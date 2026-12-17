# RELATORIO — J01 Pesquisa, iteração 4

Escrito pelo pesquisador (Sonnet 5.5, subagente), a pedido da thread orquestradora. Não há código nesta onda. Tudo que consta como "medido" abaixo é **leitura de fonte externa aberta nesta iteração**, **aritmética sobre ela** ou **leitura dos JSON da J00.1**. A J00.1 **foi julgada (6,6)**: os contadores são determinísticos e medidos; os tempos **não são reproduzíveis** (load médio 5,9–8,2 na base; p99 do juiz +137 % a +609 % com load 9–22, conforme `ondas/J00-infraestrutura/VEREDITO-1.md`). **Nada foi medido por mim no jogo.**

## 1. Base e HEAD

- HEAD no início e no fim: `375fe6b` ("docs(gauntlet-jogo): B-06 — três rotas do DeepSeek esgotadas, J00.2 parada no worktree"). O veredito avaliado é o `VEREDITO-3.md` (nota 8,0).
- Escrevi só em `docs/research/jogo/` e neste arquivo. **Não fiz commit.** As modificações já presentes no repositório fora dessas pastas (remoção de `rust-game-kit/` e de `.agents/skills/rust-game-development/`, `AGENTS.md`, `ROADMAP.md`, `CHANGELOG.md`, `game/` e outras) **não são minhas** e não foram tocadas.
- `docs/gauntlet/jogo/ESTADO.md` está fora do meu escopo de escrita. Conferi por `grep`: ele já não contém "17 linhas", "17 limites" nem o hash `5845416`, e diz "Commit: veredito J01.3" e "A J01 (pesquisa) está na iteração 4". L3 (parte do ESTADO) e L4 foram resolvidos pelo orquestrador, não por mim.

## 2. Comandos executados (saída real resumida)

| Comando | Resultado |
| --- | --- |
| `curl -sL -A <User-Agent genérico de navegador>` em `tomshardware.com/reviews/radeon-r7-265-review,3748-2.html` e `-7.html` | HTTP 200; página completa (o `WebFetch` devolvia só navegação). Gráficos do GRID 2 baixados do CDN e lidos com `Read` |
| `curl` na página 9 do Tom's (GTX 650/GTX 660, DiRT Showdown) | HTTP 200; só texto, **nenhum gráfico de fps localizado**; nenhum fps do Tom's usado para o DiRT Showdown |
| Reabertura da p.7 do PC Perspective (GTX 750 Ti, GRID 2) | GRID 2 DX11 Ultra 1080p "essentially tied" com a R7 260X (o extrator deixa ambíguo se é 260X ou 265); **sem número novo** |
| `curl` do PDF `us.download.nvidia.com/Windows/581.80/581.80-win11-win10-release-notes.pdf` + extração de texto + `grep` | HTTP 200; RN-08399-581.80_v01. §2.2 lista OpenGL 4.6, Vulkan 1.4, DirectX 11 e 12 como lista do **driver**; só o OpenCL 3.0 é qualificado por "Maxwell and later"; a Tabela 1 da §6.3 lista a GeForce GTX 750 Ti. As notas **não** dizem que o Vulkan 1.4 vale na GM107 |
| `curl` em cinco nomes de arquivo sob `us.download.nvidia.com/Windows/475.14/` | HTTP 404 nos cinco → notas do 475.14 **não encontradas** |
| `curl` + leitura da nota AMD `RN-RAD-WIN-22-6-1.html` + busca no HTML | HTTP 200; 0 ocorrências de "HD 7", "R7 2" e "Legacy" → a nota **não comprova** o driver para HD 7850/R7 265 |
| `curl` em `docs.mesa3d.org/relnotes/17.0.0.html` | HTTP 200; "Intel Haswell now supports OpenGL 4.2" (i965); a API 4.5 é implementada, a versão relatada "depende do driver" |
| `curl` do `docs/features.txt` do Mesa (gitlab raw, `docs.mesa3d.org/features.html`, espelho GitHub raw) | Página anti-bot / 404 / 404 → **não encontrado** |
| `python3 -I` sobre os 4 `docs/gauntlet/jogo/base/benchmark/min_*.json` (20 repetições) | Faixas e contagens de estouro na seção 4 |
| `grep -ci "hipótese"`, `grep -c http`, `wc -l` nos 5 arquivos de `docs/research/jogo/` | Seção 6 |
| `grep -n "não julgad"` e `grep -c "17 linhas\|17 limites"` nos 5 arquivos e em `ESTADO.md` | 0 ocorrências em todos |
| `git log -1`, `git status --short docs/research/jogo docs/gauntlet/jogo/ondas/J01-pesquisa` | HEAD `375fe6b`; três arquivos de pesquisa modificados + este relatório novo |

Não rodei `npm test` nem `npm run build`: não há código nesta onda.

## 3. Defeitos do veredito anterior (VEREDITO-3, nota 8,0)

| ID | Situação | Evidência |
| --- | --- | --- |
| **M1** | **Corrigido** | `ORCAMENTO.md` ganhou a **§3.0** (`:53-64`) "Regra de leitura: percentil e agregação das repetições", com quatro decisões: (1) **p99** (pior 1 %) para todo limite de tempo, marcado como **hipótese de projeto**; (2) **agregação por repetição e por cena**: o limite passa só se **as 5 repetições** ficam ≤ limite, com mediana e pior valor reportados ao lado; (3) **limite de GPU = 1,5 ms** (14,0 ÷ 9,2 = 1,5217, arredondado para baixo); a faixa 1,5–1,52 é tratada à parte, porque estoura a regra mas cabe nos 14,0 ms do alvo; (4) **sem limite numérico de `load_average`** (o `VEREDITO-1.md:122` sugere um; ainda não existe e não inventei). Contadores (draws, triângulos, MB, materiais, instâncias) são determinísticos: sem percentil nem agregação. A **§3.2** (`:74`) foi alinhada (linha do limite e divisão `1,5 a 1,52` / `1,52 a 1,9`); a **§3.3** (`:97`) diz que "soma" é a soma dos limites por fase e que o total é cobrado por `quadro_ms.p99`. A "Resposta curta" (`:5`) e a **§15** (`:249`, `:271` §15.1, `:294` §15.2, `:302` §15.3) foram reescritas e dizem **quais limites estouram de fato**: materiais 54–60 contra 8; instâncias 134–175 contra 48; `render_submissao` p99 de `evo-sedan` > 1,75 ms em 10/10 repetições; `ui` p99 > 0,5 ms em 13/20; GPU p99 de `opala` 1,5176 > 1,5 em 1/20. A frase "único limite violado" não existe mais; a única ocorrência de "único limite" (`:307`) diz que o único estouro **de contador** não é o único limite violado. "Não julgada" removido (0 ocorrências nos 5 arquivos) |
| **L1** | **Corrigido** | `hardware-2014.md:113` (linha de lacunas) reescrita e alinhada a `referencias-visuais.md` §4/§1.4: "respondida em parte, com dado medido nas três placas" (GRID 2 no Tom's: GTX 660 52,6/42,0 fps, R7 265 50,1/41,0, HD 7850 47,7/36,0; média/mínimo lidos de gráfico, não pior 1 %), e diz o que segue não encontrado (fps a 720p nessas placas; pior 1 %) |
| **L2** | **Corrigido** | Método único: toda faixa de tempo no `ORCAMENTO.md` §15 é "faixa entre as 20 repetições" (recalculada por `python3 -I`, seção 4). O RELATORIO-3 §4 trazia "p50 `render_submissao` 0,0843–0,0938" e "sim 0,040–0,0435" sob "intervalos entre repetições"; os valores corretos entre repetições são 0,0833–0,0944 e 0,0398–0,0442 |
| **L3** | **Corrigido** | `ORCAMENTO.md` §15.3 diz **16 linhas** ("a iteração 3 dizia 17"). O `ESTADO.md` já não diz "17 limites" (conferido por `grep`; ajustado pelo orquestrador, fora do meu escopo) |
| **L4** | **Não corrigido por mim (escopo); já resolvido** | O `ESTADO.md` não está entre os arquivos que posso escrever. Conferi: o cabeçalho diz "Commit: veredito J01.3" e o hash `5845416` não aparece mais. Resolvido pelo orquestrador |
| **L5** | **Corrigido** | `referencias-visuais.md:175` (tabela de repositórios): a linha `google/filament` agora inclui `ORCAMENTO.md` na coluna "Onde é usado" (§3.2 `Renderer.h:92`, §4 `RELEASE_NOTES.md:1027`, §7 `LightManager.h`/`View.h`/`RenderableManager.h`). A frase "oito repositórios" segue correta (a tabela tem 8 linhas) |
| **L6** | **Corrigido** | `referencias-visuais.md` ganhou a **§1.4** (`:93`) "GRID 2 no Tom's Hardware: R7 265, GTX 660 e HD 7850 a 1080p (iteração 4)", fonte `tomshardware.com/reviews/radeon-r7-265-review,3748-7.html` (p.7) e `-2.html` (p.2): Ultra, SSAO, 8×MSAA, 1080p. fps lidos de gráfico em imagem (média/mínimo; 1000 ÷ mínimo em ms): R9 270 58,2/46,0; **GTX 660 52,6/42,0**; **R7 265 50,1/41,0**; **HD 7850 47,7/36,0**; R7 260X 44,9/35,0; GTX 650 Ti Boost 44,8/34,0; GTX 650 Ti 35,8/28,0. R7 265 ÷ HD 7850 = 1,050 (média) e 1,139 (mínimo); por especificação 1 843,2 ÷ 1 761,3 = 1,0465. Limites declarados no texto: média/mínimo não é pior 1 %; jogo de 2013; 1080p Ultra 8×MSAA tem 2,25× os pixels de 720p; CPU com overclock (i5-2550K a 4,2 GHz); erro de leitura do gráfico não quantificado. A divergência de nome ("Curaçao-based"/"Pitcairn's Second Lease On Life" do Tom's × Pitcairn Pro em `hardware-2014.md:25`) **não foi reconciliada** e está dita. `:8` (Resposta curta), `:54` ("Não encontrado" atualizado), §4 (`:147-151`, "Parcialmente respondida") e a "Lacunas" do `ORCAMENTO.md` (`:319`) foram atualizados |

### Pistas do brief conferidas abrindo a página

| Pista | Resultado | Onde ficou |
| --- | --- | --- |
| Tom's R7 265 (GRID 2) | Aberta; **números lidos de gráfico** | `referencias-visuais.md` §1.4 |
| Tom's GTX 660 (DiRT Showdown) | Aberta; só texto, sem fps | `referencias-visuais.md` §1.1 (nenhum fps do Tom's usado) |
| PC Perspective GTX 750 Ti | Aberta; sem número novo | `referencias-visuais.md` §1.1 |
| Notebookcheck GRID 2 / Autosport | **Conferido na iteração 3; não reaberto na 4** | `referencias-visuais.md` §1.1 |
| NVIDIA 581.80 | Aberta (PDF); só lista de APIs do driver e a 750 Ti na tabela | `hardware-2014.md:51` |
| NVIDIA 475.14 | **Não encontrada** (404 × 5) | `hardware-2014.md:50` |
| AMD 22.6.1 Legacy | Aberta; **não comprova** HD 7850/R7 265 | `hardware-2014.md:52` |
| Mesa 17.0.0 relnotes | Aberta; Haswell 4.2; 4.5 "depende do driver" | `hardware-2014.md:53` |
| Mesa `docs/features.txt` | **Não encontrado** | `hardware-2014.md:53` |

## 4. Tabela de desempenho

Nenhum número desta tabela foi medido por mim: vêm da leitura dos JSON da J00.1 (`min_*.json`, 4 cenas × 5 repetições, commit `a0cd1b4f0bf9`) com `python3 -I`. Método único: **faixa entre as 20 repetições**. O desempenho de GPU 2014 é o critério soberano do gauntlet, e esta tabela **não o mede**: o PC de dev não é o hardware-alvo e os tempos **não são reproduzíveis** (load 5,9–8,2).

| Métrica (ms) | p50 (faixa entre as 20 repetições) | p99 (faixa entre as 20 repetições) | Limite (hipótese) | Repetições acima do limite |
| --- | --- | --- | --- | --- |
| `render_submissao` (CPU) | 0,0833–0,0944 | 1,1446–2,7227 | p99 ≤ 1,75 | **10 de 20** (todas em `evo-sedan`: 10/10) |
| `sim` (CPU) | 0,0398–0,0442 | 0,0751–0,0872 | p99 ≤ 1,5 | 0 de 20 |
| `ui` (CPU) | 0,0098–0,0119 | 0,0594–1,0452 | p99 ≤ 0,5 | **13 de 20** (arcade 4/5, simcade 4/5, opala 1/5, popular-clássico 4/5) |
| `sessao` (CPU) | 0,0019–0,0021 | 0,0046–0,0078 | p99 ≤ 0,5 | 0 de 20 |
| GPU (na 3060) | 0,7301–0,7475 | 0,8499–1,5176 | p99 ≤ 1,5 | **1 de 20** (`opala`, 1,5176) |
| `quadro_ms` | — | 3,9861–5,3464 (p99); `max` 11,6511–26,9022 | p99 ≤ 16,7 | 0 de 20 no p99; `max` > 16,7 em 10 de 20 (informativo, não é limite) |
| `load_average` (1º valor) | 5,9–8,2 | — | **sem limite** (não inventado) | — |

Por cena, p99 de GPU (mín / mediana / máx): `evo-sedan` arcade 0,9124 / 0,9902 / 1,1346; simcade 0,9257 / 0,9677 / 1,0281; `opala` 0,8499 / 0,9247 / 1,5176; `popular-classico` 0,8980 / 0,9472 / 0,9902. p99 de `render_submissao`: arcade 2,2219–2,6495; simcade 2,0885–2,7227; `opala` 1,1446–1,3499; popular 1,1626–1,2693.

Contadores (determinísticos, sem percentil): `evo-sedan` 356 draws, 175 instâncias, 60 materiais, 112 388 triângulos; `opala` 274 / 134 / 54 / 98 663; `popular-classico` 282 / 138 / 54 / 95 676; `passes_sombra` = 1.

**Leitura honesta:** os estouros de **contador** (materiais e instâncias) são reais e reproduzíveis. Os estouros de **tempo** (`render_submissao`, `ui`, GPU de `opala`) foram medidos com a máquina carregada e **não permitem condenar nem absolver** um limite. Os limites de draws, triângulos, memória (textura e buffers) e de CPU por categoria **continuam hipótese** até a J00 medir a cena completa (8 carros distantes e cenário). A J00.1 mede um carro isolado.

## 5. Capturas

Não se aplica (onda de pesquisa, sem interface). Os gráficos de fps do Tom's Hardware foram baixados e lidos com `Read` no scratchpad da sessão (`/tmp/claude-1001/-home-raillen-Documentos-Projetos-vehicle-craft/2fe94eaa-f3be-44e6-9bce-04ad78886fb5/scratchpad/th/`), **fora do repositório**: são imagens de terceiros, não foram copiadas para o projeto, e a fonte citada nos documentos é a URL.

## 6. Números marcados como medido × hipótese

- **Medido (fonte aberta nesta iteração):** fps do GRID 2 no Tom's (lidos de imagem; ver a ressalva da seção 7); contagens de estouro e faixas da seção 4 (JSON da J00.1); o contrato de APIs do PDF 581.80; a nota do Mesa 17.0.0.
- **Aritmética sobre fonte:** 14,0 ÷ 9,2 = 1,5217; 1,52 × 9,2 = 13,98; R7 265 ÷ HD 7850 = 1,050 (média), 1,139 (mínimo), 1,0465 (especificação); 1080p ÷ 720p = 2,25× pixels.
- **Hipótese de projeto (marcada como tal):** percentil p99 como regra de limite; agregação 5 de 5; limite de GPU 1,5 ms; H1 (fator GPU 6,6×–9,2×); **H2 (fator CPU 2×, sem fonte)**; H3 (5 µs por draw); H4 (pipeline CPU/GPU, que a J00.1 **não decide**, pois `flushAndWait` roda a cada quadro); todos os limites de draws, triângulos, memória, materiais e CPU por categoria.
- **Contagens nos arquivos de `docs/research/jogo/` (agora):**

| Arquivo | Linhas | "hipótese" | `http` |
| --- | --- | --- | --- |
| `ORCAMENTO.md` | 326 | 71 | 1 |
| `hardware-2014.md` | 117 | 13 | 9 |
| `referencias-visuais.md` | 177 | 10 | 19 |
| `filament-hardware-fraco.md` (não tocado) | 226 | 7 | 5 |
| `tecnicas-orcamento.md` (não tocado) | 120 | 10 | 13 |

- **Licenças dos repositórios de código citados:** a tabela de `referencias-visuais.md` §5 segue sem mudança nesta iteração (oito repositórios, com a licença de cada um). Dos GPL (ADR-36, `docs/decisoes/adr-36*`) só entra comportamento em palavras, sem número nem trecho de código. O `google/filament` já constava; só ganhou a referência cruzada ao `ORCAMENTO.md` (L5).

## 7. O que não foi verificado e por quê

- **Notas do NVIDIA 475.14** (R470): cinco nomes de arquivo deram 404. A GTX 660 no R470 segue sustentada só por VideoCardz e pela FAQ da NVIDIA.
- **Mesa `docs/features.txt`:** gitlab bloqueado por anti-bot; `docs.mesa3d.org/features.html` e o espelho do GitHub deram 404. "OpenGL 4.5 em Haswell desde o Mesa 17.0" (Phoronix) fica **divergente e hipótese**; as notas do 17.0.0 dizem Haswell 4.2.
- **AMD 22.6.1 "Legacy" para HD 7850/R7 265:** a nota aberta não cita essas placas. O resumo de busca segue como única fonte do "Legacy" no Windows 10.
- **DiRT Showdown (GTX 660) no Tom's:** só texto; sem fps.
- **PC Perspective:** não distingui a R7 260X da 265 (extrator ambíguo); sem número novo.
- **Notebookcheck (GRID 2/Autosport):** conferido na iteração 3, **não reaberto na 4**. **Steam** (pesquisa de hardware): não reconferido nesta iteração.
- **Valores do Tom's lidos de imagem de gráfico:** o erro de leitura não foi quantificado; média e mínimo não são pior 1 %; jogo de 2013 a 1080p Ultra com 8×MSAA, em CPU com overclock. Servem de razão relativa entre placas, não de fps esperado no nosso jogo a 720p.
- **Divergência de nome da R7 265** ("Curaçao-based" / "Pitcairn's Second Lease On Life" no Tom's × Pitcairn Pro em `hardware-2014.md:25`): citei as duas e **não reconciliei**.
- **H2** (CPU 2×): continua sem fonte. **Requisito de Vulkan do Filament** para o perfil mínimo: não reaberto.
- **Tempos da J00.1 não reproduzíveis:** sem limite numérico de `load_average` (o `VEREDITO-1.md:122` sugere um; não inventei). Qualquer estouro de tempo da seção 4 pode vir da carga da máquina.
- **Limites de draws, triângulos, memória e CPU por categoria:** seguem hipótese até a J00 medir a cena completa (8 carros distantes e cenário).
- **Não executei testes de código:** não há código nesta onda.

## 8. Arquivos tocados nesta iteração

Lista exata (o orquestrador faz o commit só com eles):

- `docs/research/jogo/ORCAMENTO.md`
- `docs/research/jogo/hardware-2014.md`
- `docs/research/jogo/referencias-visuais.md`
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-4.md` (novo)

Não tocados: `docs/research/jogo/filament-hardware-fraco.md`, `docs/research/jogo/tecnicas-orcamento.md`, `docs/gauntlet/jogo/ESTADO.md` e todo o código.
