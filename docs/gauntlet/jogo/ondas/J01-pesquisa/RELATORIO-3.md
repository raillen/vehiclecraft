# RELATORIO — J01 Pesquisa, iteração 3

Escrito pelo pesquisador (Sonnet 5.5, subagente), a pedido da thread orquestradora. Não há código nesta onda. Tudo que consta como "medido" abaixo é **leitura de fonte externa**, **aritmética sobre ela** ou **leitura dos JSON da J00.1** (que ainda **não foi julgada**); **nada foi medido por mim no jogo**.

## 1. Base e HEAD

- HEAD no início e no fim desta iteração: `71306af` ("docs(gauntlet-jogo): P9 — física só no sim-cade…"). O veredito avaliado é o `VEREDITO-2.md` (nota 7,6).
- **Uma instância anterior desta mesma iteração foi interrompida pelo limite de uso** e deixou edições parciais, não commitadas, em `ORCAMENTO.md`, `filament-hardware-fraco.md`, `referencias-visuais.md` e `tecnicas-orcamento.md`. Revi cada uma contra a fonte (seção 3). Mantive o que estava certo e corrigi o que não estava (lista abaixo); não reverti nada às cegas.
- **Defeitos que encontrei nas edições da instância interrompida, já corrigidos:** (1) `ORCAMENTO.md` dizia "1,15 a 1,35" para o p99 de `render_submissao` em `opala` e `popular-classico`; o mínimo real é 1,14 (agora "1,14 a 1,35"); (2) a citação `render-counters.hpp:49-52` apontava a linha da declaração de `deriveRenderCounters`; as fórmulas estão em `:48-51` (2 lugares); (3) o "7,05 µs por draw" não dizia que é a mediana de 5 repetições (6,24 a 7,44); (4) a frase sobre o README em `ORCAMENTO.md:25` ainda tinha o erro do N11(a); (5) `google/filament` era citado em três arquivos e não estava no registro de licenças.
- Escrevi só em `docs/research/jogo/` e neste arquivo. **Não fiz commit.** As modificações já presentes no repositório fora dessas pastas (remoção de `rust-game-kit/` e de `.agents/skills/rust-game-development/`, `AGENTS.md`, `ROADMAP.md`, `CHANGELOG.md`, `game/` e outras) **não são minhas** e não foram tocadas.

## 2. Comandos executados (saída real resumida)

| Comando ou consulta | Resultado |
|---|---|
| `python3 -I` sobre os 6 JSON de `docs/gauntlet/jogo/base/benchmark/` (`high_vulkan-fl3_1920x1080_evo-sedan_{arcade,simcade}`, `min_opengl-fl1_1280x720_{evo-sedan_arcade,evo-sedan_simcade,opala_arcade,popular-classico_arcade}`) | Chaves: `agregado, build, carregamento_ms, config, contadores, esquema, repeticoes`; `contadores.metodo = derivado`; commit `a0cd1b4f0bf9`, Release `-O2`, preset `padrao`, 5 repetições cada. GPU p50 0,730–0,748 ms; p99 0,85–1,135 (1 repetição de `opala` = 1,5176); CPU `sim` p50 0,040–0,0435; `render_submissao` p50 0,0843–0,0938; `ui` p99 0,0594–1,0452 (13 de 20 acima de 0,5); draws 274 / 282 / 356; triângulos 95 676–112 388; `textura_mb` 15,907–16,2826; `buffers_mb` 5,6991–6,4217; materiais 54–60; instâncias 134–175; `quadro_ms` máximo acima de 16,7 ms em 10 de 20 repetições (máx. 26,9 em `opala`); `load_average` 5,73–8,20 |
| `python3 -I`: `render_submissao.p99 × 1000 ÷ draw_calls` em `min_opengl-fl1_1280x720_evo-sedan_arcade.json` | `[7,44; 6,24; 7,16; 6,94; 7,05]`; mediana 7,05 µs; mín. 6,24; máx. 7,44 (corrige o texto de `ORCAMENTO.md` §15.1) |
| `sed`/`grep -n` em `render-counters.hpp` | linhas 48–51 = comentário das fórmulas derivadas; linha 52 = declaração de `deriveRenderCounters` |
| `grep -n` e leitura em `ORCAMENTO.md` e `docs/gauntlet/jogo/README.md` | README `:63` = linha "Mínimo" da tabela (a `:64` é a "Integrada"); só aponta para o ORCAMENTO, **sem fonte nenhuma** |
| `gh api repos/<dono>/<nome> --jq '[.full_name,.license.spdx_id,.license.name]'` para os 8 repositórios do §5 | `Gabrick75/fh2-recompiled` GPL-3.0; `bozoslav/crabbyengine` redireciona a `ponkoengine/ponko`, Apache-2.0; `Gondola-Bros-Entertainment/anima` MIT; `brycejmurrin/f1-game` NOASSERTION ("Other"); `sceneview/sceneview` Apache-2.0; `KhronosGroup/glTF` NOASSERTION ("Other"); `cinnabar-mc/cinnabar` NOASSERTION ("Other"); `google/filament` Apache-2.0 |
| `gh api graphql` (`issue(number: 2631) { userContentEdits(first: 10) { nodes { createdAt diff } } }`) em `brycejmurrin/f1-game` | `totalCount` 5. A frase "Monza captures recorded 153–165 draw calls and 255,827–342,723 triangles; Singapore 119–205 calls and 233,043–530,499 triangles" está em 4 revisões (2026-10-17T06:45:37Z, duas delas; 2026-10-19T20:03:57Z; 2026-11-03T09:10:54Z) e **ausente** na de 2026-11-04T16:13:50Z (o corpo atual, 1 079 caracteres, que diz "The original body is in this issue's edit history"). Meu primeiro `jq` imprimiu `edits: []` por erro da expressão, não dos dados; refeito com a consulta crua e Python |
| `curl -A "Mozilla/5.0…"` nas 3 páginas da Notebookcheck (GRID 2, GRID Autosport, F1 2013) | HTTP 200 nas três. GRID 2: "the integrated benchmark cannot measure frame rates below 12.5 fps". GRID Autosport: "at this time, the integrated benchmark is not able to record frame rates below 12.5 fps" e "variations of up to 15 %". F1 2013: "the lowest preset should be avoided at all costs". Linhas da HD 4600 (56,4 / 29,8 / 22,7 / 12,5) e da 750 Ti (191,9 / 152,3 / 144 / 54,1 no GRID 2; 262,4 / 153,6 / 100,1 / 52,6 no Autosport; 50 / 31 / 25 / 13 no F1 2013) conferem com o texto das páginas |
| `curl` Wikipedia `action=raw` ("Radeon HD 7000 series", "Radeon HD 8000 series", "GeForce 600 series", "GeForce 700 series") | lidos; a contradição do Vulkan 1.1 da GCN 1.0 é da própria Wikipedia (o infobox diz 1.2; o corpo exige GCN 2ª geração e Adrenalin 20.1 para o 1.2) |
| `curl` VideoCardz (R470 GA5) e notas da AMD (`RN-RAD-WIN-22-6-1-WIN7`, 18.3.3) | VideoCardz HTTP 200, lida ("August 31, 2021 (R470 GA5)"; segurança até set/2024). Notas 22.6.1 HTTP 200, lidas; lista HD 7000 e HD 8000. Notas 18.3.3 HTTP 200, **sem** texto de Vulkan |
| `curl` / WebFetch em Phoronix, Igor's Lab, OC3D, TechPowerUp, videocardz (WebFetch), techspot | Phoronix, Igor's Lab e OC3D: HTTP 403. TechPowerUp: verificação anti-robô. WebFetch: 402/403. TechSpot (`/review/572-nvidia-geforce-gtx-660/page7.html`): HTTP 403 a `curl` |
| `WebSearch` "GeForce GTX 660 review F1 2012 Dirt Showdown 1920x1080 fps Radeon HD 7850" (1 busca) + `curl` na página 7 da Legit Reviews | Legit Reviews HTTP 200, **lida**: Dirt: Showdown Ultra, EVGA GTX 660 SC 70,6 fps e MSI GTX 660 OC 70,5 fps a 1920×1080 (88,3 / 88,4 a 1280×1024). Resumos de busca de TechSpot ("22 % abaixo da HD 7850 no Showdown"), Techgage, Tom's Hardware, Bit-tech e TweakTown (F1 2012) **não foram lidos** (403 ou não aberto) e **não são usados** |
| `grep -n` e leitura nos headers `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/filament/` | `LightManager.h:392-398` ("ELVSM for a single shadowmap doubles the memory usage of all shadow maps"); `View.h:360/361` e `:370/371` (`UTILS_DEPRECATED` em `setSampleCount`/`getSampleCount`); `View.h:383` (`setAntiAliasing`, **não** obsoleto; doc em `:373-382`); `View.h:398` (`setTemporalAntiAliasingOptions`) |
| `grep -ci hipótese`, `grep -c http`, `wc -l` por arquivo; `grep -rn "EnvMapFrequencyScale\|PR #60\|PR #69" docs/research/jogo` | hipótese / http / linhas: `filament-hardware-fraco.md` 7 / 5 / 226; `hardware-2014.md` 13 / 9 / 117; `ORCAMENTO.md` 62 / 1 / 298; `referencias-visuais.md` 9 / 18 / 155; `tecnicas-orcamento.md` 10 / 13 / 120. A busca por identificadores GPL: **0 ocorrências** |
| `git status --short docs/research/jogo` | 5 arquivos modificados (os da seção 8) |

## 3. Defeitos do veredito anterior

| ID | Situação | Evidência |
|---|---|---|
| N1 | **corrigido em parte** | **Feito:** resolução por preset do F1 2013 (`referencias-visuais.md:43-46`, cabeçalhos da tabela da Notebookcheck); recursos e opções do GRID 2 / GRID Autosport (§1.3, `:78-91`: lista de opções, capturas do menu no preset alto, ordem de custo do port Linux da Feral, divergência registrada com o GamersNexus em `:91`); **HD 7850 de 1 GB** e 750 Ti no GRID Autosport a 1080p (`:58`, §1.2); **GTX 660** num jogo de corrida, o **Dirt: Showdown** (`:56`, Legit Reviews; com os cinco limites que impedem usá-lo como piso). **Não corrigido (motivo):** (a) **lista de recursos por preset** do GRID 2 e do GRID Autosport: **não encontrada** (`:78`; nenhuma fonte lida a traz); (b) fps de **R7 265** e de **GTX 660 em jogo do nosso perfil**: não encontrado (`:54`, com as onze fontes buscadas listadas, mais Legit Reviews e a busca de 2012 desta iteração); (c) fps da HD 7850 fora do GRID Autosport: não encontrado; (d) GPUCheck: 403, número de resumo de busca **não usado** |
| N2 | **corrigido** | `ORCAMENTO.md:68` ("idem, **Time Spy**, placa mais fraca (GTX 660, 7,3×: o **menos** favorável das três; 750 Ti até 2,03 e HD 7850 até 2,12)"); `:75` ("acima de 16,7 ms só a partir de `m` = 1,82, pois 16,7 ÷ 9,2 = 1,815"); `:76` (faixa 1,9 a 2,12: "reprova na GTX 660 (7,3×; Time Spy) e no FP32; passa na 750 Ti até 2,03 e na HD 7850 até 2,12"); alinhados `:8`, `:196` (§11 item 3) e `:225` (§14) |
| N3 | **corrigido** | `ORCAMENTO.md:35`: o médio, medido a 720p, cabe em ≈ 89 % do conteúdo do baixo (2 ÷ 2,25 = 0,89; 3,0 ÷ 2,25 = **1,33 ms**). O corte de ≈ 44 % só vale para o 1080p60 do próprio mínimo, sem a GPU extra do médio |
| N4 | **corrigido** | `hardware-2014.md:9`: a frase afirmativa "GCN 1.0 até 1.1" virou "o teto é **1.0 ou 1.1, não resolvido**"; descreve a contradição real (a Wikipedia se contradiz sobre o 1.1; o infobox diz 1.2; o corpo exige GCN de 2ª geração para o 1.2); `:52` (linha da HD 7850 / R7 265) com o mesmo texto, as notas da AMD 22.6.1 e a exclusão do 1.2 pelo corpo dos artigos |
| N5 | **corrigido** | `hardware-2014.md:110`: a variante de 1 GB "**comporta** o orçamento de 512 MB … com folga **não estimada**"; alinhado em `ORCAMENTO.md:137` e `:213` ("na de 1 GB os 512 MB cabem e sobram 512 MB, mas a reserva de desktop e driver não foi estimada"). A frase "estoura" saiu |
| N6 | **corrigido** | `tecnicas-orcamento.md:103`: cita as revisões de 17/10/2026 (06:45:37Z), 19/10/2026 e 03/11/2026 do histórico da issue #2631, explica que o corpo atual (04/11/2026) não traz os números e dá o caminho (`userContentEdits`). Refeito e conferido nesta iteração (seção 2) |
| N7 | **corrigido** | `referencias-visuais.md:38`, `:42` e `:48` ("**Piso de 12,5 fps (N7, resolvido).**"): o 12,5 fps da HD 4600 no ultra é **piso com fonte** nos dois jogos (frases acima, conferidas por `curl`), e a página do F1 2013 não declara piso. Os demais números conferem com as páginas (seção 2) |
| N8 | **corrigido** | `filament-hardware-fraco.md:89` (`setAntiAliasing` em `View.h:383`, **não** obsoleto; o obsoleto é `setSampleCount`, `View.h:360-371`); `:66` (`vsm.elvsm` → `LightManager.h:392-398`, "dobra a memória de **todos** os mapas de sombra"). Linhas conferidas nos headers 1.82.0 |
| N9 | **corrigido** | `hardware-2014.md:50` (GTX 660: URL do suporte da NVIDIA, VideoCardz lida e Wikipedia), `:51` (750 Ti: segurança até out/2028 rebaixada a "via resumo de busca, **não confirmado em página aberta**"; Phoronix, Igor's Lab e OC3D deram 403; **"Vulkan 1.3 listado" removido**: o que há é "Maxwell = Vulkan 1.4 pela arquitetura (Wikipedia)", versão exata na GM107 = hipótese), `:52` (AMD, notas 22.6.1), `:53` (Intel/cinnabar). Tom's Hardware: **não encontrado** (1 busca) |
| N10 | **corrigido** | `referencias-visuais.md:150-153` (§5): linhas de `sceneview/sceneview` (Apache-2.0), `KhronosGroup/glTF` (NOASSERTION), `cinnabar-mc/cinnabar` (NOASSERTION) **e `google/filament` (Apache-2.0, acrescentada por faltar)**; `:155` registra o comando e a data (16/12/2026). Licenças conferidas por `gh api` (seção 2). Nenhuma é GPL nas quatro; `fh2-recompiled` é GPL-3.0 e só entra comportamento em palavras |
| N11 | **corrigido** (a); (b) e (c) **feitos pelo orquestrador no commit `35fecb0`** | (a) `ORCAMENTO.md:25` (§1.1: o README `:63` "desde o commit `b7aca74`, aponta para este documento em vez de trazer números") e `:298` (Lacunas: "**não cita fontes**, então não sobra resíduo de fonte sem URL nele"). O resíduo de D14 atribuído ao README **não existe**. (b) cabeçalho do ESTADO e (c) CHANGELOG/ROADMAP: **não toquei**, pois a thread já os fez no `35fecb0` ("J00/J01 no CHANGELOG e no ROADMAP, cabeçalho do ESTADO (N11 do VEREDITO-2)") |
| 12 (teto estrutural do critério 2) | **corrigido em parte** | `ORCAMENTO.md` §15 "Confronto do preset baixo com a J00.1" (`:232-289`; §15.1 `:249-270` com 17 linhas, uma por limite; §15.2 `:272-278` o que a J00.1 **não** responde; §15.3 `:280-289` o que mudou) e Lacunas (`:291-298`). Todo número carrega "medido na J00.1, não julgado; contadores derivados, não do Filament" (`:236`). **Resultado por limite:** GPU, CPU, draws, triângulos e memória dentro do limite na cena parcial; **materiais (54–60 contra ≤ 8) e instâncias (134–175 contra ≤ 48) violam o limite**; programas GLSL e AA sem contador; sombras (1 luz) não confirma "1 cascata a 1024". **Não corrigido (motivo):** os limites **continuam hipóteses** porque a cena da J00.1 não é a cena completa (sem 8 carros distantes, cenário nem corrida), a GPU é uma 3060 emulando o mínimo (H1 **segue hipótese**), H2 e H4 não são decididas (`flushAndWait` a cada quadro) e a J00.1 não foi julgada. Isso é teto da evidência, não do texto |

## 4. Tabela de desempenho

**Medido na J00.1, não julgado; contadores derivados, não do Filament.** Perfil mínimo emulado: RTX 3060, OpenGL FL1, 1280×720; 5 repetições por cena; cena = pista + 1 carro; `load_average` 5,73–8,20. Intervalos = menor e maior valor entre as repetições. A razão 3060 → placas de 2014 **é hipótese (H1)**; nenhuma linha abaixo mede GPU de 2014. Detalhe e leitura em `ORCAMENTO.md` §15.1.

| Item | Limite do baixo | Equivalente | J00.1 (mínimo OpenGL FL1 720p) | Situação |
|---|---|---|---|---|
| GPU `gpu_ms` p50 / p99 | ≤ 1,5 ms na 3060 (14,0 ÷ 9,2 = 1,52) | ≤ 14,0 ms no alvo | p50 0,730–0,748; p99 0,85–1,135; **1 repetição de `opala` = 1,518** | dentro, folga ≈ 35 % no p99 típico; **hipótese H1 mantida**; cena incompleta |
| CPU `sim` p50 | ≤ 3,0 ms no alvo; ≤ 1,5 no dev | ÷ H2 (sem fonte) | 0,040–0,0435 | dentro por 2 ordens de grandeza; percentil do limite não declarado em §3.3 |
| CPU `render_submissao` p50 / p99 | ≤ 3,5 no alvo; ≤ 1,75 no dev | ÷ H2 | p50 0,0843–0,0938; p99 2,09–2,72 em `evo-sedan`, 1,14–1,35 em `opala` e `popular-classico` | p50 dentro; **p99 de `evo-sedan` excede** o equivalente de dev |
| CPU `ui` p50 / p99 | ≤ 1,0 no alvo; ≤ 0,5 no dev | ÷ H2 | p50 0,010–0,011; p99 0,0594–1,0452 (13 de 20 acima de 0,5) | p50 dentro; p99 excede em parte das repetições |
| Draw calls | ≤ 600 | — | 274 (`opala`) / 282 (`popular-classico`) / 356 (`evo-sedan`), **com a passada de sombra** | 46 % a 59 % do limite; sem os 8 carros distantes |
| `render_submissao` ÷ draw (H3) | 5 µs (faixa 0,38–10) | — | p50 0,262–0,308 µs; p99 de `evo-sedan` arcade 7,05 µs (mediana; 6,24–7,44) | H3 ganha um ponto **de dev**; **não confirma nem derruba** |
| Triângulos | ≤ 324 000 | — | 95 676–112 388 | 30 % a 35 %; sem sombra e sem separar pista de carro |
| `textura_mb` / `buffers_mb` / soma | ≤ 384 / ≤ 128 / ≤ 512 | — | 15,907–16,283 / 5,699–6,422 / 21,6–22,7 | ≈ 4 % do limite; **sem mips**, **não mede VRAM** |
| Materiais / instâncias | ≤ 8 / ≤ 48 | — | **54–60 / 134–175** | **excede 6,8×–7,5× e 2,8×–3,6×**: único limite violado |
| Sombras | 1 cascata a 1024 | — | `passes_sombra` = 1 (conta luzes, não cascatas) | **não confirma**; hipótese |
| `quadro_ms` máximo | pior 1 % ≤ 16,7 ms | — | máximo acima de 16,7 ms em 10 de 20 repetições (até 26,9 ms em `opala`); p99 4,0–5,3 ms | picos sem causa identificada (carga da máquina é hipótese da J00) |
| Folga do quadro (H4) | — | — | `quadro_ms` p50 1,209 vs. soma CPU+GPU 0,884: ≈ 0,32 ms | **H4 não decidida** (`flushAndWait` por quadro) |
| Meta estendida 1080p60 | ≤ 14,0 ms | ≤ 1,5 ms a 1080p; conteúdo ≤ 0,67 ms a 720p | GPU p50 0,829 ms (Vulkan FL3, 1080p) × 0,737 ms (OpenGL FL1, 720p) = 1,125× para 2,25× os pixels | backend e feature level mudaram junto: **não é medição limpa**; premissa "100 % por pixel" fica como limite superior conservador |

## 5. Capturas

Não se aplica (onda de pesquisa; sem imagem gerada por mim). Os números do GamersNexus em `referencias-visuais.md` §1.2 foram **lidos de gráficos em imagem**, não de texto; isso está dito no arquivo.

## 6. Números marcados como medido × hipótese

- **Medido na J00.1, não julgado (contadores derivados, não do Filament):** tudo da seção 4 que vem dos 6 JSON. Recalculei cada valor com `python3 -I` (seção 2). O PC de dev é uma máquina compartilhada (`load_average` 5,73–8,20).
- **Lido de fonte externa (não medido por mim):** Time Spy do TopCPU (3060 8 754; 750 Ti 1 276; GTX 660 1 194; HD 7850), fps da Notebookcheck (750 Ti e HD 4600), GamersNexus (HD 7850 e 750 Ti), Legit Reviews (GTX 660, Dirt: Showdown), VRAM da 750 Ti e níveis de OpenGL/Vulkan da Wikipedia, notas de driver da AMD e da NVIDIA, VideoCardz, linhas dos headers do Filament 1.82.0, contadores de Monza (histórico da issue #2631).
- **Aritmética própria:** razões da H1 (14,0 ÷ 9,2 = 1,52; 14,0 ÷ 7,3 = 1,92; 14,0 ÷ 6,9 = 2,03; 14,0 ÷ 6,6 = 2,12; 16,7 ÷ 9,2 = 1,815), 2 073 600 ÷ 921 600 = 2,25, 3,0 ÷ 2,25 = 1,33 e 2 ÷ 2,25 = 0,89, o 7,05 µs por draw, as razões de excesso de materiais.
- **Hipótese (não confirmada por nada desta iteração):** **H1** (3060 é 6,6× a 9,2× mais rápida que as placas de 2014; o limite usa o pior caso 9,2×; a J00.1 usa uma 3060 emulando o mínimo, **não** uma placa de 2014); **H2** (CPU de dev 2× mais rápida que a de 2012; **sem fonte**); **H3** (5 µs por draw); **H4** (CPU e GPU em pipeline; a J00.1 **não consegue decidir**); versão exata do Vulkan do Maxwell na GM107; teto de Vulkan da GCN 1.0 no Windows (1.0 ou 1.1); data de segurança da 750 Ti (out/2028, via resumo de busca); custo do ubershader, do pós-processamento e do clearcoat em GPU fraca; qual variante (1, 2 ou 4 GB) da 750 Ti o usuário tem; variante da HD 4600 do Notebookcheck.
- Contagem de "hipótese" por arquivo (`grep -ci`): `filament-hardware-fraco.md` 7, `hardware-2014.md` 13, `ORCAMENTO.md` 62, `referencias-visuais.md` 9, `tecnicas-orcamento.md` 10. Linhas com URL (`grep -c http`): 5, 9, 1, 18 e 13. O `ORCAMENTO.md` remete às fontes dos outros quatro arquivos.

## 7. O que não foi verificado e por quê

- **fps de R7 265 em qualquer jogo de corrida; de GTX 660 em jogo do nosso perfil; de HD 7850 fora do GRID Autosport.** Buscado em Notebookcheck, PC Perspective, Tom's Hardware, PC Gamer, GPUCheck (403), PassMark, TechPowerUp, TechSpot, Guru3D, Hardware Canucks, GamersNexus e (esta iteração) Legit Reviews. **Não encontrado.** O Dirt: Showdown (Legit Reviews) é o único ponto da GTX 660, de placa com overclock de fábrica, preset Ultra, GI ligada ou desligada não identificada.
- **Lista de recursos ligados por preset no GRID 2 e no GRID Autosport.** Nenhuma fonte lida a traz. Só há a lista de opções, a ordem de custo do port Linux da Feral e as capturas do menu no preset alto.
- **F1 2012.** Uma página de resumo de busca (TweakTown) cita desempenho "forte" sem fps; **não aberta**. Nenhum número usado.
- **Resumo de busca da TechSpot** ("GTX 660 22 % abaixo da HD 7850 no Showdown"): a página deu 403; **não usado**.
- **Vulkan da GCN 1.0 no Windows** (1.0 ou 1.1): a Wikipedia se contradiz e as notas da AMD não trazem Vulkan; sem segunda fonte.
- **Versão exata do Vulkan da 750 Ti (GM107)** e a **data de fim de segurança** (out/2028): Phoronix, Igor's Lab e OC3D deram 403; só resumo de busca.
- **Requisito mínimo de versão Vulkan do backend do Filament 1.82**: continua "não pesquisado" (`hardware-2014.md:58`).
- **H2** (CPU de dev 2× a de 2012): não pesquisado; segue sem fonte.
- **Valores do Steam** (§3 de `hardware-2014.md`) e **faixa exata das famílias "GT600 series" e "HD7000 series"**: não reconferidos nesta iteração.
- **Definição de "1% Time Low" do FRAFS** (GamersNexus): não verificada.
- **Se o preset `padrao` aplica os limites do baixo** (1 cascata a 1024, FXAA, atlas): não verificado; os contadores descrevem a cena carregada, qualquer que seja o preset (`ORCAMENTO.md` §15).
- **A causa dos ≈ 0,32 ms de folga em `quadro_ms`** e dos picos acima de 16,7 ms: sem causa identificada; hipótese da J00 é a carga da máquina.
- **A J00.1 não foi julgada.** Todo o §15 do ORCAMENTO e a seção 4 acima mudam de valor se o juiz reprovar a medição.
- **Riscos que sobram:** (1) **H1** decide o limite de ≤ 1,5 ms; se a razão real em jogo for outra, o limite muda, e só medição em placa de 2014 (ou em fonte com fps de jogo de corrida nessas placas) fecha isso. (2) O único limite que a J00.1 mostra **violado** (materiais e instâncias) vem de uma cena menor que a final; é um problema de conteúdo (atlas por carro), não de fórmula.

## 8. Arquivos tocados nesta iteração

- `docs/research/jogo/ORCAMENTO.md`
- `docs/research/jogo/hardware-2014.md`
- `docs/research/jogo/filament-hardware-fraco.md`
- `docs/research/jogo/referencias-visuais.md`
- `docs/research/jogo/tecnicas-orcamento.md`
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-3.md` (este arquivo, novo)

(`filament-hardware-fraco.md` e `tecnicas-orcamento.md` foram editados pela instância interrompida; revi e conferi as duas contra a fonte, sem novas edições minhas nelas.)
