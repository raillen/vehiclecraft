# Orçamento final por preset (J01 · §5)

Onda J01 · 16/12/2026 · Pesquisador. Cada linha traz **valor**, **origem** (dossiê, header ou "hipótese") e o **campo da J00** que mede. Número sem fonte é **hipótese**. Regra GPL (ADR-36): nenhuma constante, identificador ou valor de projeto GPL entrou aqui; relato de projeto GPL aparece só descrito em palavras, com a licença registrada (`referencias-visuais.md` §5). Iteração 2 (16/12/2026): §3.2 recalculada com o pior caso do dossiê (D1/D3). Iteração 3 (16/12/2026): faixas da §3.2 separadas por placa (N2), 1 GB de VRAM sem estouro afirmado (N5), §15 confronta o preset baixo com a J00.1 (item 12).

## Resposta curta

- **Preset baixo** (GTX 750 Ti / HD 7850 a 1280×720, 60 fps): GPU ≤ **14,0 ms no alvo**, CPU ≤ **8,5 ms** (sim 3,0 + sessão 1,0 + render 3,5 + UI 1,0), ≤ **600 draw calls** (595 calculados, arredondados; §4), ≤ **324 mil triângulos** na passada de cor, ≤ **512 MB** de textura e buffers, **1 cascata de sombra a 1024**, **FXAA**, ≤ **8 `Material`** únicos.
- **Limite de GPU na RTX 3060 para o baixo: ≤ 1,5 ms** (14,0 ÷ 9,2 = 1,52; pior caso FP32 da 750 Ti). Passa em todo cenário do dossiê. Entre 1,5 e 1,9 ms (14,0 ÷ 7,3 = 1,92) só passa se valer o Time Spy. De 1,9 a 2,12 ms reprova na GTX 660 (7,3×), mas passa na 750 Ti até 2,03 ms (6,9×) e na HD 7850 até 2,12 ms (6,6×), sempre pelo Time Spy. Acima de 2,12 ms reprova em todo cenário Time Spy e FP32 do dossiê. Acima de 6,1 ms (14,0 ÷ 2,3) reprova até no cenário mais indulgente. O **2,3 ms da versão anterior estava errado**: 2,3 × 7,3 = 16,8 ms e 2,3 × 9,2 = 21,2 ms no alvo, ambos acima de 14,0 (§3.2).
- Os carros atuais **não cabem** no baixo: 47 a 64 mil triângulos contra 40 mil para o carro do jogador; 115 a 156 draws por passada contra 20; 53 a 59 materiais por carro contra 48 no total.
- **Nenhum limite aqui está confirmado pelo jogo.** Todo número de CPU e GPU deriva de quatro hipóteses (H1 a H4, seção 2). Existe uma primeira medição, a J00.1 (RTX 3060 emulando o mínimo, pista + 1 carro, **não julgada**), confrontada limite a limite na §15: ela mostra **materiais (54 a 60) e instâncias (134 a 175) acima dos limites do baixo**, GPU p99 típico de 0,92 a 0,99 ms contra o limite de 1,5, e **não decide H4**. Não há medição em GPU de 2014.
- O que **tem fonte**: especificações das GPUs, razões de desempenho, limites do GL 4.1, padrões do Filament, 18 variantes GLSL do `lit-textured` e as contagens de ativos dos carros. Tudo isso está nos quatro dossiês irmãos.

## 1. Definição dos presets

| Preset | Definição | Origem |
|---|---|---|
| Baixo | GTX 660 ou 750 Ti 2 GB, HD 7850 ou R7 265 2 GB; CPU de 4 núcleos de ~2012; 8 GB de RAM; 1280×720 a 60 fps; pior 1% dos quadros ≤ 16,7 ms | `docs/gauntlet/jogo/README.md` (perfil mínimo); `hardware-2014.md` §1 |
| Médio | GPU de **≈ 2× o perfil mínimo**, 1920×1080 a 60 fps, resolução dinâmica permitida | **hipótese de definição**: o README define só baixo e alto |
| Alto | GPU atual em Vulkan, ≥ 1920×1080, 60 fps | README (perfil alto); o fps do alto é **hipótese** |

O pior caso do baixo é a **750 Ti** (`hardware-2014.md` §1). O orçamento é calculado para ela.

### 1.1 Meta estendida: 1080p60 no perfil mínimo (D14)

O README (`docs/gauntlet/jogo/README.md:63`) cita "1080p60 como meta estendida" do perfil mínimo e, desde o commit `b7aca74`, aponta para este documento em vez de trazer números. Orçamento derivado aqui, todo **hipótese**:

| Passo | Conta | Resultado |
|---|---|---|
| Pixels de 1920×1080 contra 1280×720 | 2 073 600 ÷ 921 600 | **2,25×** |
| Limite de `gpu_ms` no alvo | igual ao do baixo (16,7 − ~2,7 de folga) | ≤ 14,0 ms |
| Limite equivalente na 3060 **medido a 1080p** | igual a §3.2: 14,0 ÷ 9,2 = 1,52 (FP32) e 14,0 ÷ 7,3 = 1,92 (Time Spy) | **≤ 1,5 ms** (≤ 1,9 só no Time Spy) |
| Conteúdo que cabe no 1080p, medido a 720p | 1,5 ÷ 2,25, se 100 % do custo for por pixel | **≤ 0,67 ms** a 720p na 3060. O conteúdo que o baixo permite (≤ 1,5 ms a 720p) custaria 1,5 × 2,25 = 3,4 ms a 1080p, acima do limite. A parte que não é por pixel (geometria, sombra) não escala e deixa o corte ainda maior |
| Orçamento de CPU, draws, triângulos, memória | **iguais ao baixo** (não dependem da resolução); alvos de render a 1080p: RGBA16F 16,6 MB + profundidade 8,3 MB (§6) | sem mudança |

Leitura: o conteúdo do baixo, medido a 720p, teria de custar **no máximo ≈ 0,44 (1 ÷ 2,25)** do que custa hoje para fechar 1080p60 no mesmo orçamento de GPU. O médio (GPU ≈ 2× o mínimo, 1080p; 2,25× os pixels) recebe, por definição, só 2× de GPU para 2,25× de pixels, então cabe o conteúdo do baixo a **≈ 89 % (2 ÷ 2,25 = 0,89)**: a 720p o médio aceita 3,0 ÷ 2,25 = **1,33 ms** (§3.2, limite do médio na 3060) contra os 1,5 ms do baixo. O corte de ≈ 44 % vale para quem fecha 1080p60 **sem** o GPU extra do médio, e esse é o caso da meta estendida no perfil mínimo. Por isso é **meta estendida**: na prática, 1080p60 no perfil mínimo exige resolução dinâmica (§8) abaixo de 1080p na maior parte do tempo. O orçamento de cena do 1080p no perfil mínimo **não recebe linhas próprias**: ele usa as do baixo e as do médio, e a decisão de qual resolução cada GPU fecha é da J00/J05 com placa real.

Dado de contexto, não de decisão: um jogo de corrida de 2013 (GRID Autosport) roda a **100,1 fps** a 1920×1080 "High" e a **52,6 fps** a 1920×1080 "Ultra 4×MSAA" na GTX 750 Ti (média do banco de dados do Notebookcheck, <https://www.notebookcheck.net/GRID-Autosport-Benchmarked.120113.0.html>). Ele não é este jogo e a média não é pior 1 %.

## 2. Hipóteses-base

| # | Hipótese | Valor usado | Faixa ou fonte | O que a J00 faz |
|---|---|---|---|---|
| H1 | Fator de GPU: RTX 3060 ÷ perfil mínimo | **6,6× a 9,2×**; o limite usa o pior caso, **9,2×** (750 Ti, FP32) | Time Spy 6,6× (HD 7850), 6,9× (750 Ti), 7,3× (GTX 660); FP32 6,8× a 9,2×; fontes secundárias de jogo 2,3× a 4,1× (resumos de busca, só teto indulgente); `hardware-2014.md` §4. O antigo 1/6 (6×) era **otimista** | mede `gpu_ms` na 3060 e compara com os limites equivalentes de §3.2 |
| H2 | Fator de CPU: CPU de dev ÷ CPU de 2012, por thread | **2×** | **sem fonte, não pesquisado** (`hardware-2014.md` §4, §5) | mede `cpu_ms` por fase e divide o limite por H2 |
| H3 | Custo de CPU por draw call no perfil mínimo | **5 µs** | faixa 0,38 µs (NVIDIA, SIGGRAPH 2013) a 10 µs (fontes fracas); `tecnicas-orcamento.md` §1 | divide `cpu_ms.render_submissao` por `draw_calls` |
| H4 | CPU e GPU trabalham em pipeline (o tempo do quadro é o maior dos dois, não a soma) | **sim** | **sem fonte para o jogo**; é o comportamento de qualquer motor com fila de comandos, mas não foi medido aqui | compara `quadro_ms` com `max(cpu, gpu)` e com `cpu + gpu` |

Se H4 falhar, o baixo precisa de CPU + GPU ≤ 16,7 ms. O orçamento atual (8,5 + 14,0 = 22,5 ms) estouraria em 5,8 ms. A J00 decide isso primeiro.

## 3. Tempo

### 3.1 Quadro

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `quadro_ms` p99 | ≤ 16,7 | ≤ 16,7 | ≤ 16,7 | README (pior 1% ≤ 16,7 ms) | `quadro_ms.p99` |
| `quadro_ms` p95 | ≤ 16,0 | ≤ 16,0 | ≤ 16,0 | hipótese | `quadro_ms.p95` |
| `quadro_ms` p50 | ≤ 14,0 | ≤ 14,0 | ≤ 14,0 | hipótese (folga de ~2,7 ms) | `quadro_ms.p50` |

### 3.2 GPU

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `gpu_ms` p99 no hardware-alvo | ≤ 14,0 | ≤ 14,0 | ≤ 10,0 | 16,7 − ~2,7 de folga = hipótese; alto: alocação de projeto = hipótese | `gpu_ms.p99` (Filament `FrameInfo`, `Renderer.h:92`) |
| Fator de escala (3060 ÷ alvo), cenário **Time Spy** | 6,6 a 7,3 | 3,3 a 3,65 | 1 | baixo: H1, Time Spy das três placas medidas; médio = baixo ÷ 2 (hipótese de definição); alto: GPU atual ≈ 3060 (hipótese) | — |
| Fator de escala, **pior caso FP32** (750 Ti) | 9,2 | 4,6 | 1 | H1: 12 740 ÷ 1 388,8 (`hardware-2014.md` §4); médio = ÷ 2 | — |
| `gpu_ms` p99 equivalente na RTX 3060, **pior caso FP32** (limite adotado) | **≤ 1,5** | **≤ 3,0** | **≤ 10,0** | 14,0 ÷ 9,2 = 1,52; 14,0 ÷ 4,6 = 3,04 | `gpu_ms.p99` medido na máquina de dev |
| idem, **Time Spy**, placa mais fraca (GTX 660, 7,3×: o **menos** favorável das três; 750 Ti até 2,03 e HD 7850 até 2,12) | ≤ 1,9 | ≤ 3,8 | ≤ 10,0 | 14,0 ÷ 7,3 = 1,92 (GTX 660); 14,0 ÷ 6,9 = 2,03 (750 Ti); 14,0 ÷ 6,6 = 2,12 (HD 7850); médio: 14,0 ÷ 3,65 = 3,84 | idem |

**Como ler o valor medido `m` (ms na 3060) contra o baixo.** Cada linha mostra o tempo que a mesma carga teria no alvo (`m × fator`) e o confronta com 14,0 ms:

| `m` na 3060 | No alvo (× 7,3 / × 9,2) | Resultado |
|---|---|---|
| ≤ 1,5 | ≤ 10,95 / ≤ 13,8 | **passa** em todo cenário do dossiê |
| 1,5 a 1,9 | 10,95–13,87 / 13,8–17,5 | passa no Time Spy e **reprova no pior caso FP32** da 750 Ti (acima de 14,0 ms; acima de 16,7 ms só a partir de `m` = 1,82, pois 16,7 ÷ 9,2 = 1,815) |
| 1,9 a 2,12 | 13,87–15,5 / 17,5–19,5 | **reprova na GTX 660** (7,3×; Time Spy) e no FP32; **passa na 750 Ti até 2,03 ms** (6,9×) e **na HD 7850 até 2,12 ms** (6,6×) pelo Time Spy |
| 2,12 a 6,1 | 15,5–44,5 / 19,5–56,1 | **reprova** em todo cenário Time Spy e FP32 do dossiê; só passaria se o fator real fosse ≤ 14,0 ÷ `m`, abaixo de 6,6× e chegando a 2,3× em 6,1 ms (fonte secundária, resumo de busca). Fica **em aberto** até medir em placa real |
| > 6,1 | > 44,5 / > 56,1 | **reprova** até com o fator mais indulgente (2,3×) |

**Erro da versão anterior (corrigido).** Ela dizia que "≤ 2,3 ms na 3060 passa em qualquer cenário de H1". Falso: 2,3 × 7,3 = **16,8 ms** (GTX 660 no Time Spy) e 2,3 × 9,2 = **21,2 ms** (750 Ti, FP32) no alvo, ambos acima de 14,0 ms e o segundo acima de 16,7 ms. O 2,3 vinha de dividir por 6, e 6× é menor que todo fator das placas do perfil (6,6× a 9,2×).

### 3.3 CPU por fase (no hardware-alvo)

| Fase | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `sim` (2 passos de 120 Hz) | ≤ 3,0 | ≤ 3,0 | ≤ 3,0 | hipótese; passo fixo de 120 Hz vem de ADR-34 | `cpu_ms.sim` |
| `sessao` | ≤ 1,0 | ≤ 1,0 | ≤ 1,0 | hipótese | `cpu_ms.sessao` |
| `render_submissao` | ≤ 3,5 | ≤ 5,0 | ≤ 6,0 | hipótese (H3) | `cpu_ms.render_submissao` |
| `ui` (RmlUi) | ≤ 1,0 | ≤ 1,0 | ≤ 1,0 | hipótese | `cpu_ms.ui` |
| **Soma** | **≤ 8,5** | **≤ 10,0** | **≤ 11,0** | soma das linhas | soma dos quatro campos |
| **Equivalente no PC de dev** (÷ H2 = 2) | **≤ 4,25** | **≤ 5,0** | **≤ 5,5** | derivado de H2 (hipótese) | os mesmos campos medidos na máquina de dev |

A soma de 8,5 ms deixa **~2× de folga** sobre os 16,7 ms. Essa folga cobre o erro de H2, que não foi pesquisado. No alto o CPU é mais rápido, então a mesma soma é mais fácil de cumprir (hipótese).

## 4. Draw calls

Fórmula: `draw_calls_max = floor(0,85 × render_submissao_ms ÷ µs_por_draw)`. O 0,85 reserva 15% do tempo de submissão para o resto do render (hipótese). O contador `draw_calls` da J00 soma **cor e sombra**.

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| µs por draw (H3) | 5 | 5 | 2 | H3; alto = CPU mais rápida e Vulkan (hipótese) | `cpu_ms.render_submissao` ÷ `draw_calls` |
| **Total** `draw_calls` | **≤ 600** | **≤ 850** | **≤ 2 500** | fórmula: 0,85 × 3,5 ms ÷ 5 µs = **595**; 0,85 × 5,0 ÷ 5 µs = **850**; 0,85 × 6,0 ÷ 2 µs = **2 550**. **Arredondamento declarado:** baixo 595 → 600 (+0,8 %); alto 2 550 → 2 500 (−2 %, para baixo); médio exato. Ambos dentro do erro de H3 (0,38 a 10 µs) | `draw_calls` |
| Carro do jogador, por passada | ≤ 20 | ≤ 40 | ≤ 160 | baixo: atlas, `tecnicas-orcamento.md` §2 (hipótese); alto: bate com os 115–156 atuais | `draw_calls` filtrado pelo carro (marcar na J00) |
| Carros a distância, cada | ≤ 3 | ≤ 6 | ≤ 20 | hipótese | idem |
| Pista + cenário | ≤ 300 | ≤ 450 | ≤ 1 200 | hipótese | `draw_calls` por categoria |
| Passada de sombra | ≤ 150 | ≤ 220 | ≤ 750 | hipótese | `draw_calls` na passada de sombra |
| Extras (UI 3D, partículas, céu) | ≤ 50 | ≤ 60 | ≤ 100 | hipótese | `draw_calls` restante |
| Soma das linhas acima (carros a distância como em §5: 8 no baixo, 10 no médio, 12 no alto) | 544 | 830 | 2 450 | baixo 20 + 8×3 + 300 + 150 + 50; médio 40 + 10×6 + 450 + 220 + 60; alto 160 + 12×20 + 1 200 + 750 + 100 | — |

A soma de cada preset fica abaixo do total (544 ≤ 600; 830 ≤ 850; 2 450 ≤ 2 500). A versão anterior somava o médio com 8 carros (818) e a §5 usava 10; agora as duas usam 10.

Por que o baixo usa atlas: em GL 4.1 não existem multi-draw indirect nem SSBO (exigem GL 4.3). O Filament funde **primitivas idênticas** (mesmo estado de pipeline e mesmos buffers, não apenas o mesmo `Material`): `RELEASE_NOTES.md:1027`, seção v1.23.2, tag v1.82.0, "Merge identical backend `RenderPrimitives` together". Primitivas de malhas diferentes não são fundidas pelo Filament, então o ganho vem de **o jogo** unir geometria e materiais por atlas (`tecnicas-orcamento.md` §1 e §2; `filament-hardware-fraco.md` §6).

## 5. Triângulos

Contagem na **passada de cor** (`triangulos` da J00). A sombra repete só os que projetam sombra.

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| **Total visível** | **≤ 324 000** | **≤ 600 000** | **≤ 1 500 000** | soma das linhas abaixo | `triangulos` |
| Carro do jogador | ≤ 40 000 | ≤ 60 000 | ≤ 150 000 | hipótese | `triangulos` por categoria |
| Carros a distância, cada | ≤ 8 000 | ≤ 12 000 | ≤ 30 000 | hipótese | idem |
| Número de carros a distância | 8 | 10 | 12 | hipótese | contagem de instâncias |
| Subtotal dos carros a distância | 64 000 | 120 000 | 360 000 | linha anterior × número | — |
| Pista | ≤ 120 000 | ≤ 200 000 | ≤ 500 000 | hipótese | `triangulos` por categoria |
| Cenário | ≤ 100 000 | ≤ 220 000 | ≤ 490 000 | hipótese | idem |
| Passada de sombra | ≤ 108 000 | ≤ 200 000 | ≤ 500 000 | ≤ 1/3 do total no baixo; ≈ 1/3 nos outros = **hipótese** | `triangulos` na passada de sombra |

Os carros atuais têm **47 487 a 64 199** triângulos (`filament-hardware-fraco.md` §7.1), de **1,2× a 1,6×** o limite do jogador no baixo. Pedem LOD mais baixo ou rede mais leve. Polígonos não limitam o visual no médio e no alto (memória do projeto), mas o baixo é o piso jogável.

## 6. Memória

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `textura_mb` | ≤ 384 | ≤ 768 | ≤ 1 536 | hipótese | `textura_mb` |
| `buffers_mb` | ≤ 128 | ≤ 256 | ≤ 512 | hipótese | `buffers_mb` |
| **Total de recursos de GPU** | **≤ 512** | **≤ 1 024** | **≤ 2 048** | soma; a placa-alvo é a de **2 GB** (a 750 Ti existe em 1, 2 e 4 GB, Wikipedia "GeForce 700 series"; a de 1 GB comporta os 512 MB e deixa 1 024 − 512 = 512 MB para desktop, driver, buffer de apresentação e alvos de render; os alvos a 720p somam só ≈ 11,1 MB, mas a reserva do sistema e do driver **não foi medida nem tem fonte**, então a folga na de 1 GB é **não estimada**); a HD 4600 divide a RAM do sistema | soma dos dois |
| Atlas por carro | ≤ 8 MB | ≤ 16 MB | livre | hipótese | `textura_mb` por categoria |
| Alvos de render (720p RGBA16F + depth) | 7,4 + 3,7 MB | (1080p) ≈ 16,6 + 8,3 MB | idem ou maior | aritmética: 1280×720×8 B e ×4 B; 1920×1080×8 B e ×4 B | contados dentro de `textura_mb` (verificar) |

Hoje cada carro pesa **≈ 20,8 a 21,3 MB** de textura com mips (`filament-hardware-fraco.md` §7.1). Nove carros diferentes somam **≈ 190 MB**, metade do orçamento de textura do baixo.

## 7. Sombras

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `passes_sombra` | 1 | 2 | 3 | uma por cascata = hipótese | `passes_sombra` |
| Cascatas | 1 | 2 | 3 | baixo: padrão `shadowCascades = 1` (`LightManager.h:251`); o máximo é 4; demais: hipótese | configuração; `passes_sombra` |
| Resolução do mapa | 1024 | 2048 | 2048 (até 4096) | baixo: padrão `mapSize = 1024` (`LightManager.h:240`); demais: hipótese | configuração |
| Filtro | PCF | PCF | PCF | PCF é o padrão do `ShadowType` (`Options.h:750-752`) | configuração |
| Memória estimada | ≈ 4 MB | ≈ 32 MB | ≈ 48 MB (até 192 MB) | N × lado² × 4 B (**formato do texel = hipótese**): 1 × 1024² × 4 = 4 MB; 2 × 2048² × 4 = 32 MB; 3 × 2048² × 4 = 48 MB; teto do alto 3 × 4096² × 4 = 192 MB (os 256 MB da versão anterior supunham 4 cascatas, que o alto não usa) | `textura_mb` |

VSM não entra no baixo por dois motivos, ambos nos headers do Filament 1.82.0: (1) o `elvsm` dobra a memória de todos os mapas de sombra (`LightManager.h:392-395`); (2) o VSM exige que **todo** renderable participante seja marcado como receptor **e** projetor de sombra, e só aceita desligar `castShadows` em objeto que não se auto-sombreia (chão plano) ou que também não recebe (`View.h:667-671`; `RenderableManager.h:406-410`). O jogo teria de revisar os `castShadows`/`receiveShadows` do cenário (`filament-hardware-fraco.md` §2.3).

## 8. AA e resolução

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| Resolução interna | 1280×720 fixa | 1920×1080, dinâmica | ≥ 1920×1080 | README; médio = hipótese | `quadro_ms` por resolução |
| AA | FXAA | FXAA, MSAA opcional | MSAA 4× ou TAA | FXAA é o padrão (`View.h:383`, `Options.h:729`); MSAA 4× no alto é hipótese | `gpu_ms` com FXAA, MSAA 2× e 4× |
| MSAA no GL 4.1 | desligado | opcional | ligado | existe no código do backend GL 4.1 (`OpenGLDriver.cpp:1104`, v1.82.0); **custo e driver real não foram medidos** | `gpu_ms` |
| Resolução dinâmica | desligada | ligada | opcional | exige `FrameInfo` válido (`Options.h:73-77`); FSR1 e SGSR pedem cena bem antialiasada (`Options.h:100-101`) | `FrameInfo` válido no GL 4.1? (verificar) |

## 9. Materiais

| Linha | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| `materiais` (objetos `Material` únicos) | ≤ 8 | ≤ 16 | ≤ 32 | hipótese | `materiais` |
| Programas GLSL (teto = N × 18) | ≤ 144 | ≤ 288 | ≤ 576 | 18 variantes por perfil no `lit-textured`, **medido** (`filament-hardware-fraco.md` §5, §7); o ubershader dos carros **não foi medido** | contar variantes carregadas (verificar) |
| `instancias_material` | ≤ 48 | ≤ 120 | ≤ 400 | hipótese | `instancias_material` |
| Clearcoat | desligado | só no carro do jogador | livre | a documentação do Filament diz que "dobra" o custo especular; sem número (`filament-hardware-fraco.md` §5) | `gpu_ms` com e sem |
| Transmissão, IOR, refração | desligados | desligados | livres | **sem custo documentado**; lacuna em `filament-hardware-fraco.md` §9 | `gpu_ms` com e sem |

Cada carro atual tem **53 a 59** instâncias de material. Um só carro já estoura o limite de 48 do baixo. Atlas por carro é pré-requisito.

## 10. Pós-processamento

Todos os custos são **hipótese**. Nenhuma fonte mede esses efeitos em GPU fraca (`referencias-visuais.md` §3).

| Efeito | Baixo | Médio | Alto | Origem | Campo da J00 |
|---|---|---|---|---|---|
| IBL (intensidade fixa) | ligado | ligado | ligado | `IndirectLight.h:269` | `gpu_ms` |
| Color grading | ligado | ligado | ligado | `View.h:485`; custo barato = hipótese | `gpu_ms` com e sem |
| Vinheta | ligado | ligado | ligado | `View.h:554`; hipótese | idem |
| Neblina | ligado | ligado | ligado | `View.h:526`; esconde o pop-in do cenário | idem |
| Bloom | desligado | ligado | ligado | `View.h:512` | idem |
| SSAO | desligado | opcional | ligado | `View.h:498` | idem |
| SSR | desligado | desligado | ligado | `View.h:412` | idem |

## 11. O que a J00 deve medir primeiro

Ordem pela alavanca sobre o orçamento:

1. **H4**: `quadro_ms` contra `max(cpu, gpu)` e `cpu + gpu`.
2. **H3**: `render_submissao` ÷ `draw_calls`.
3. **H1**: `gpu_ms` na 3060 contra os limites de §3.2: ≤ 1,5 ms passa em todo cenário; 1,5 a 1,9 só no Time Spy; 1,9 a 2,12 reprova só na GTX 660 e passa na 750 Ti (até 2,03) e na HD 7850 (até 2,12) pelo Time Spy; acima de 2,12 reprova em todo cenário Time Spy e FP32 do dossiê.
4. **H2**: `cpu_ms` por fase na máquina de dev.
5. `FrameInfo` válido no GL 4.1, para decidir se a resolução dinâmica é possível.
6. `gpu_ms` com cada efeito ligado e desligado: clearcoat, SSAO, bloom, MSAA 2× e 4×.

## 12. Hipóteses que mais pesam

| Hipótese | Por que pesa |
|---|---|
| **H1** (3060 é 6,6× a 9,2× mais rápida que o alvo) | define todo o limite de `gpu_ms` na máquina de dev (≤ 1,5 ms no baixo) |
| **H3** (5 µs por draw) | define o teto de 600 draws; a faixa de 0,38 a 10 µs move esse teto de ~7 800 a ~300 |
| **H4** (pipeline CPU/GPU) | se falhar, o baixo precisa de soma ≤ 16,7 ms e o orçamento atual não cabe |
| **H2** (CPU de dev = 2× o de 2012) | não pesquisado; muda o limite de CPU na máquina de dev |
| Custo do ubershader dos carros | não medido; os carros não usam o `lit-textured` |
| Custo de pós-processamento, clearcoat e transmissão em GPU fraca | sem fonte |
| Formato do texel e memória das sombras | hipótese de 4 B/texel |
| Definição do preset médio | o README não a traz |
| VRAM de 2 GB na 750 Ti | a placa existe em 1, 2 e 4 GB (`hardware-2014.md` §1); o jogo assume a de 2 GB; na de 1 GB os 512 MB cabem e sobram 512 MB, mas a reserva de desktop e driver não foi medida, então a folga é **não estimada** (hipótese) |

## 13. Risco do perfil integrado

O README prevê **Intel HD 4600 a 720p, 30 fps**. Pelas razões do Time Spy, a HD 4600 rende **≈ 1/6,5** da 750 Ti (derivado de `hardware-2014.md` §1, §4), com apenas 2× de tempo por quadro. O preset baixo provavelmente **não segura 30 fps** nela sem conteúdo mais barato. Este documento **não define orçamento próprio** para o integrado. Fica para a J00 medir e para uma onda posterior.

## 14. Calibração depois da J00

| Condição | Ação |
|---|---|
| `gpu_ms` na 3060 ≤ 1,5 e H3/H4 confirmados | o baixo está dentro do orçamento em todo cenário do dossiê; sobe o conteúdo até o limite |
| `gpu_ms` entre 1,5 e 1,9 | dentro só se valer o Time Spy; reprova o pior caso FP32 da 750 Ti: medir na 750 Ti antes de aceitar |
| `gpu_ms` entre 1,9 e 2,12 | reprova na GTX 660 (7,3×); passa na 750 Ti até 2,03 e na HD 7850 até 2,12 pelo Time Spy; reprova o pior caso FP32: medir na placa do perfil mínimo antes de cortar ou de aprovar |
| `gpu_ms` entre 2,12 e 6,1 | reprova em todo cenário Time Spy e FP32 do dossiê; passa só com fator real ≤ 14,0 ÷ `m`: medir em GPU real do perfil mínimo antes de cortar ou de aprovar |
| `gpu_ms` > 6,1 | reprova mesmo com o fator mais indulgente (2,3×): cortar conteúdo |
| H3 medido > 5 µs | reduz o teto de draws na proporção: `600 × 5 ÷ µs medido` |
| H4 falha | exige CPU + GPU ≤ 16,7 ms; reabre os limites de 3.2 e 3.3 |
| Efeito caro medido barato | sobe de preset (`referencias-visuais.md` §3, regra 3) |

## 15. Confronto do preset baixo com a J00.1

Iteração 3. Esta seção responde ao item 12 do `VEREDITO-2.md`: o teto estrutural do critério 2 era "nenhum limite tem medição". Agora existe a primeira linha de base.

**Estado da fonte.** Os números vêm de `docs/gauntlet/jogo/base/benchmark/*.json`: 6 arquivos, 5 repetições cada, commit `a0cd1b4f0bf9`, build Release `-O2`, preset `padrao`. A J00.1 **ainda não foi julgada**. Todo número desta seção é **"medido na J00.1, não julgado; contadores derivados, não do Filament"**: o campo `contadores.metodo` vale `derivado` em todos os contadores. Intervalos = menor e maior valor entre as 5 repetições; entre parênteses, a mediana das repetições (recalculados com `python3 -I` sobre os JSON em 16/12/2026).

**O que a medição é, e o que não é** (verificado em `docs/game/README.md:46-95` e `game/source/render/include/vehiclecraft/render/render-counters.hpp:48-51`):

- **A cena é a pista mais um carro.** Não tem os 8 carros distantes, nem cenário de cidade, nem corrida. Os limites de draws e triângulos do baixo foram escritos para a cena completa.
- **O "perfil mínimo" é uma RTX 3060 emulando o mínimo** (OpenGL, feature level 1, 1280×720). É um **proxy**, não uma GPU de 2014. A razão 3060 → placas de 2014 (H1) **continua hipótese**; nenhuma linha abaixo a confirma.
- **Sem vsync, janela fora da tela** (`vsyncs_perdidos: null`), passo fixo de 1/60 s, volta autopilotada.
- `quadro_ms` vai do latch do quadro até o fim de `flushAndWait`, que roda a cada quadro. Com isso CPU e GPU **não se sobrepõem por construção**: **esta medição não consegue decidir H4** (pipeline CPU/GPU).
- `draw_calls` = primitivas visíveis × (1 + luzes que projetam sombra): **inclui a passada de sombra** (356 = 2 × 178).
- `textura_mb` conta o nível-base RGBA8 de cada imagem, **sem a cadeia de mips** (`render-counters.hpp:48-51`), e inclui o cubemap do céu (6 × 64 × 64 × 4 bytes).
- A máquina **não estava livre**: o campo `load_average` das 30 repetições fica entre 5,73 e 8,20. O relatório da J00 atribui "parcialmente" a variação de p99/máximo a essa carga e diz que o quanto é hipótese (`ondas/J00-infraestrutura/RELATORIO-1.md:86`). Não conclua nada sobre p99/máximo além do que a tabela mostra.
- Não foi verificado se o preset `padrao` aplica os limites do baixo (1 cascata a 1024, FXAA, atlas): os contadores descrevem a cena carregada, qualquer que seja o preset.

### 15.1 Cada limite do baixo contra a J00.1

Cenas do perfil mínimo (OpenGL FL1, 1280×720): `evo-sedan` (arcade e simcade), `opala` e `popular-classico` (arcade). Quando um número varia entre cenas, a coluna mostra o intervalo entre cenas.

| Limite do baixo (§) | Valor | J00.1 · mínimo OpenGL FL1 720p | Leitura | Evidência que o limite tem agora |
|---|---|---|---|---|
| `gpu_ms` na 3060 (§3.2) | ≤ 1,5 (≤ 14,0 ÷ 9,2 = 1,52) | p50 **0,730 a 0,748**; p99 **0,85 a 1,13** em 19 das 20 repetições (mediana por cena 0,92 a 0,99); `opala` tem **1 repetição com p99 = 1,518**, acima de 1,5 e abaixo de 1,52 | Folga de ≈ 35 % no p99 típico; uma repetição encosta no limite arredondado. Com H1 (hipótese), p99 0,99 × 9,2 = 9,1 ms no alvo; 1,518 × 9,2 = 13,97 ms. A cena **não tem os 8 carros distantes nem o cenário**: a folga não se transfere à cena completa | Primeira medição em GPU real, **só na 3060**. Nenhum dado em GPU de 2014 |
| CPU `sim` (§3.3) | ≤ 3,0 no alvo; ≤ 1,5 no dev (÷ H2) | p50 **0,040 a 0,044** (mediana por cena); p99 ≤ **0,087** | Duas ordens de grandeza abaixo | Medido no PC de dev. H2 **segue sem fonte**; a tabela de §3.3 também **não diz qual percentil** (p50 ou p99) o limite cobre |
| CPU `sessao` | ≤ 1,0 no alvo; ≤ 0,5 no dev | p50 **0,002**; p99 ≤ **0,008** | Idem | Idem |
| CPU `render_submissao` | ≤ 3,5 no alvo; ≤ 1,75 no dev | p50 **0,084 a 0,094**; p99 **2,09 a 2,72** em `evo-sedan` (todas as 10 repetições acima de 1,75) e **1,14 a 1,35** em `opala` e `popular-classico` (abaixo) | O p50 passa com folga. O p99 de `evo-sedan` **excede** o equivalente de dev se o limite for lido como p99 | Não dá para dizer se o excesso é custo do carro ou carga da máquina (RELATORIO-1 da J00:86, hipótese) |
| CPU `ui` | ≤ 1,0 no alvo; ≤ 0,5 no dev | p50 **0,010 a 0,011**; p99 **0,06 a 1,05** (mediana de `evo-sedan` arcade 0,88); p99 acima de 0,5 em 13 das 20 repetições | O p50 passa; o p99 passa em parte das repetições e excede em outras | Mesma ressalva: sem percentil declarado em §3.3 |
| `draw_calls` (§4) | ≤ 600 (595 calculados) | **274 a 356** (`opala` 274, `popular-classico` 282, `evo-sedan` 356) | 46 % a 59 % do limite, **com a passada de sombra contada**. A cena não tem 8 × 3 draws de carros distantes nem extras | Primeiro contador do jogo; derivado da cena carregada, **não** de `FrameInfo` do Filament |
| `render_submissao` ÷ `draw_calls` (H3) | 5 µs por draw (faixa 0,38 a 10 µs) | p50 **0,26 a 0,31 µs por draw** no PC de dev; p99 de `evo-sedan` arcade **7,05 µs por draw** (mediana das 5 repetições; 6,24 a 7,44 por repetição) | O p50 fica **abaixo** da faixa 0,38 a 10 µs do dossiê. A CPU de dev não é a do alvo e H2 é hipótese: **não confirma nem derruba** os 5 µs | H3 passa a ter um número de dev. Nenhum número no CPU de 2014 |
| `triangulos` (§5) | ≤ 324 000 na passada de cor | **95 676 a 112 388** (pista + 1 carro) | 30 % a 35 % do limite. O contador **não** inclui a passada de sombra e **não** separa pista de carro | Derivado do índice da pista ÷ 3 mais as malhas do carro |
| `textura_mb` (§6) | ≤ 384 | **15,9 a 16,3** (nível-base, sem mips) | 4 % do limite. Com mips seria ≈ 21,2 a 21,7 (× 4/3), compatível com os 20,8 a 21,3 MB por carro com mips de `filament-hardware-fraco.md` §7.1: **hipótese**, não verificada, de que a pista contribui pouco | Contador **subestima** a memória real (sem mips) |
| `buffers_mb` | ≤ 128 | **5,70 a 6,42** | 4 % a 5 % do limite | Soma de bytes de vértices e índices de pista e carro |
| Textura + buffers (§6) | ≤ 512 | **21,6 a 22,7** (sem mips) | ≈ 4 % do limite | **Não mede VRAM** nem a reserva do sistema (sem fonte, §6) |
| `materiais` (§9) | ≤ 8 | **54 a 60** | **Excede 6,8× a 7,5×** o limite, só com pista + 1 carro | A J00.1 **confirma** que o conteúdo atual não cabe; o atlas por carro continua pré-requisito |
| `instancias_material` (§9) | ≤ 48 | **134 a 175** | **Excede 2,8× a 3,6×** o limite | Idem |
| Programas GLSL (§9) | ≤ 144 | **não medido** | O contador não existe na J00.1 | Segue em aberto (§11, item 6) |
| `passes_sombra` (§7) | 1 cascata a 1024 | **1** em todas as cenas | O contador conta **luzes direcionais que projetam sombra**, não cascatas nem resolução do mapa | **Não confirma** 1 cascata a 1024. Segue hipótese |
| AA (§8) | FXAA | sem contador | — | Sem evidência na J00.1 |

### 15.2 Perguntas que a J00.1 não responde

- **H4 (pipeline CPU/GPU).** Em `evo-sedan` arcade, `quadro_ms` p50 = 1,209 ms, enquanto CPU (soma dos p50: 0,041 + 0,002 + 0,093 + 0,011 = 0,147) mais GPU (0,737) dá 0,884 e o maior dos dois, 0,737. O quadro é **≈ 0,32 ms maior** que a soma. A causa **não está explicada** (hipótese: custo de sincronização e do driver em `flushAndWait`). Como `flushAndWait` roda a cada quadro, a medição não separa "soma" de "máximo".
- **Resolução.** GPU p50 de `evo-sedan` arcade: 0,829 ms em Vulkan FL3 a 1080p contra 0,737 ms em OpenGL FL1 a 720p, ou **1,125×** para **2,25×** os pixels. Mas o backend e o feature level mudaram junto: **não é uma medição limpa de escala por pixel**. A premissa de §1.1 (100 % do custo por pixel) fica como **limite superior conservador**, sem confirmação nem refutação.
- **Picos.** O `quadro_ms` máximo passa de 16,7 ms em **10 das 20 repetições** do perfil mínimo (1 a 4 por cena; chega a 26,9 ms em `opala`), embora o p99 fique em 4,0 a 5,3 ms. O limite de "pior 1 % ≤ 16,7 ms" é de p99 e passa na 3060; os picos isolados **não têm causa identificada** (carga da máquina é a hipótese da J00).
- **Perfil alto.** `evo-sedan` em Vulkan FL3 a 1080p tem GPU p99 de 0,95 ms contra o limite de 10,0 ms do alto na 3060 (§3.2); 356 draws contra 2 500; 112 388 triângulos contra 1,5 milhão. A comparação só vale sob a hipótese de que o alto ≈ a 3060, e a cena é a mesma incompleta.
- **GPU de 2014.** Nenhuma linha acima mede placa de 2014. Para o único dado de campo de uma placa do alvo, veja `referencias-visuais.md` §1.2 (GamersNexus, HD 7850 em GRID Autosport); ele não transfere para o nosso jogo.

### 15.3 O que muda nos limites

| Limite | Antes da J00.1 | Depois |
|---|---|---|
| GPU ≤ 1,5 ms na 3060 | sem medição | Passa no p99 típico (0,92 a 0,99) e encosta em 1 repetição (1,518), **numa cena incompleta** |
| Materiais ≤ 8, instâncias ≤ 48 | cálculo a partir de `filament-hardware-fraco.md` §7.1 | **Medido como excedido** (54 a 60 e 134 a 175): é o único limite que a J00.1 mostra violado |
| Draws ≤ 600, triângulos ≤ 324 mil | cálculo | Cena parcial dentro (46 a 59 % e 30 a 35 %); sem os 8 carros distantes não vale como confirmação |
| CPU por fase | hipótese | p50 com 1 a 2 ordens de folga no dev; p99 de `render_submissao` em `evo-sedan` e de `ui` excede o equivalente de dev. **Falta declarar o percentil** de cada limite em §3.3 |
| H1, H2, H4 | hipótese | **Continuam hipótese** |
| H3 | hipótese (5 µs) | Um ponto de dev (0,26 a 0,31 µs no p50), sem o alvo |

## Lacunas

- **Medições:** só existe a J00.1 (3060, cena de pista + 1 carro, não julgada, §15). Nenhuma medição em GPU de 2014. O texto "nenhum número foi medido" da versão anterior deixou de valer; o que continua verdade é "nenhum limite foi **confirmado**".
- H2 não foi pesquisado; os 2× são suposição de projeto.
- O texel das sombras e o custo do ubershader seguem como hipótese. A VRAM da 750 Ti foi respondida (1, 2 ou 4 GB); qual variante o usuário tem, não.
- O orçamento do perfil integrado (HD 4600) não foi calculado.
- Resolução e fps de jogos de corrida: respondidos em parte (GRID 2, GRID Autosport e F1 2013 na 750 Ti e na HD 4600, `referencias-visuais.md` §1.1; HD 7850 só no GRID Autosport a 1080p, §1.2). **Não encontrados** para R7 265 e, para a GTX 660, só há o Dirt: Showdown (placa com overclock de fábrica, preset Ultra, média ~70,5 fps a 1080p; `referencias-visuais.md` §1.1), nenhum no nosso perfil.
- A meta estendida 1080p60 do perfil mínimo recebeu orçamento **derivado** (§1.1), não medido. O README (`docs/gauntlet/jogo/README.md:63`) foi editado no commit `b7aca74` e hoje só aponta para este documento: **não cita fontes**, então não sobra resíduo de fonte sem URL nele. As fontes sem URL que existiam estavam em `hardware-2014.md` e são tratadas lá (N9, `RELATORIO-3.md`).
