# Orçamento final por preset (J01 · §5)

Onda J01 · 16/12/2026 · Pesquisador. Cada linha traz **valor**, **origem** (dossiê, header ou "hipótese") e o **campo da J00** que mede. Número sem fonte é **hipótese**. Regra GPL (ADR-36): nenhuma tabela ou constante de projeto GPL entrou aqui.

## Resposta curta

- **Preset baixo** (GTX 750 Ti / HD 7850 a 1280×720, 60 fps): GPU ≤ **14,0 ms**, CPU ≤ **8,5 ms** (sim 3,0 + sessão 1,0 + render 3,5 + UI 1,0), ≤ **600 draw calls**, ≤ **324 mil triângulos** na passada de cor, ≤ **512 MB** de textura e buffers, **1 cascata de sombra a 1024**, **FXAA**, ≤ **8 `Material`** únicos.
- Os carros atuais **não cabem** no baixo: 47 a 64 mil triângulos contra 40 mil para o carro do jogador; 115 a 156 draws por passada contra 20; 53 a 59 materiais por carro contra 48 no total.
- **Nenhum limite aqui é medido no jogo.** Todo número de CPU e GPU deriva de quatro hipóteses (H1 a H4, seção 2). A J00 as confirma ou derruba.
- O que **tem fonte**: especificações das GPUs, razões de desempenho, limites do GL 4.1, padrões do Filament, 18 variantes GLSL do `lit-textured` e as contagens de ativos dos carros. Tudo isso está nos quatro dossiês irmãos.

## 1. Definição dos presets

| Preset | Definição | Origem |
|---|---|---|
| Baixo | GTX 660 ou 750 Ti 2 GB, HD 7850 ou R7 265 2 GB; CPU de 4 núcleos de ~2012; 8 GB de RAM; 1280×720 a 60 fps; pior 1% dos quadros ≤ 16,7 ms | `docs/gauntlet/jogo/README.md` (perfil mínimo); `hardware-2014.md` §1 |
| Médio | GPU de **≈ 2× o perfil mínimo**, 1920×1080 a 60 fps, resolução dinâmica permitida | **hipótese de definição**: o README define só baixo e alto |
| Alto | GPU atual em Vulkan, ≥ 1920×1080, 60 fps | README (perfil alto); o fps do alto é **hipótese** |

O pior caso do baixo é a **750 Ti** (`hardware-2014.md` §1). O orçamento é calculado para ela.

## 2. Hipóteses-base

| # | Hipótese | Valor usado | Faixa ou fonte | O que a J00 faz |
|---|---|---|---|---|
| H1 | Fator de GPU: perfil mínimo ÷ RTX 3060 | **1/6** | faixa 1/2,3 a 1/7,3; `hardware-2014.md` §4 (razões do Time Spy e FP32) | mede `gpu_ms` na 3060 e compara com o limite equivalente |
| H2 | Fator de CPU: CPU de dev ÷ CPU de 2012, por thread | **2×** | **sem fonte, não pesquisado** (`hardware-2014.md` §4, §5) | mede `cpu_ms` por fase e divide o limite por H2 |
| H3 | Custo de CPU por draw call no perfil mínimo | **5 µs** | faixa 0,38 µs (NVIDIA, SIGGRAPH 2013) a 10 µs (fontes fracas); `tecnicas-orcamento.md` §1 | divide `cpu_ms.render_submissao` por `draw_calls` |
| H4 | CPU e GPU trabalham em pipeline (o tempo do quadro é o maior dos dois, não a soma) | **sim** | **sem fonte para o jogo**; é o comportamento de qualquer motor com fila de comandos, mas não foi medido aqui | compara `quadro_ms` com `max(cpu, gpu)` e com `cpu + gpu` |

Se H4 falhar, o baixo precisa de CPU + GPU ≤ 16,7 ms. O orçamento atual (8,5 + 14,0 = 22,5 ms) estouraria. A J00 decide isso primeiro.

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
| Fator de escala da 3060 para o alvo | 6 | 3 | 1 | H1 (baixo); médio = baixo ÷ 2 (hipótese de definição) | — |
| `gpu_ms` p99 equivalente **na RTX 3060** | **≤ 2,3** | **≤ 4,7** | **≤ 10,0** | 14,0 ÷ 6 = 2,33; 14,0 ÷ 3 = 4,67 | `gpu_ms.p99` medido na máquina de dev |

Leitura do 2,3 ms: com a faixa de H1 inteira, o equivalente do baixo vai de **1,9 ms** (1/7,3) a **6,1 ms** (1/2,3). Medir ≤ 2,3 ms na 3060 passa em qualquer cenário de H1. Entre 2,3 e 6,1 ms o resultado é **inconclusivo** e exige medir em GPU real do perfil mínimo ou em uma emulação melhor.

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
| **Total** `draw_calls` | **≤ 600** | **≤ 850** | **≤ 2 500** | 0,85 × 3,5 ms ÷ 5 µs = 595; 0,85 × 5,0 ÷ 5 µs = 850; 0,85 × 6,0 ÷ 2 µs = 2 550 | `draw_calls` |
| Carro do jogador, por passada | ≤ 20 | ≤ 40 | ≤ 160 | baixo: atlas, `tecnicas-orcamento.md` §2 (hipótese); alto: bate com os 115–156 atuais | `draw_calls` filtrado pelo carro (marcar na J00) |
| Carros a distância, cada | ≤ 3 | ≤ 6 | ≤ 20 | hipótese | idem |
| Pista + cenário | ≤ 300 | ≤ 450 | ≤ 1 200 | hipótese | `draw_calls` por categoria |
| Passada de sombra | ≤ 150 | ≤ 220 | ≤ 750 | hipótese | `draw_calls` na passada de sombra |
| Extras (UI 3D, partículas, céu) | ≤ 50 | ≤ 60 | ≤ 100 | hipótese | `draw_calls` restante |
| Soma das linhas acima (8 carros a distância no baixo e no médio, 12 no alto) | 544 | 818 | 2 450 | 20+24+300+150+50; 40+48+450+220+60; 160+240+1 200+750+100 | — |

Por que o baixo usa atlas: em GL 4.1 não existem multi-draw indirect nem SSBO (exigem GL 4.3). O Filament funde primitivas com o **mesmo** `Material`, então o ganho vem de unir materiais por atlas (`tecnicas-orcamento.md` §1 e §2; `filament-hardware-fraco.md` §6).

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
| **Total de recursos de GPU** | **≤ 512** | **≤ 1 024** | **≤ 2 048** | soma; a placa-alvo tem 2 GB (**VRAM da 750 Ti = hipótese**); a HD 4600 divide a RAM do sistema | soma dos dois |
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
| Memória estimada | ≈ 4 MB | ≈ 32 MB | ≈ 48 MB (até 256 MB) | N × lado² × 4 B (**formato do texel = hipótese**) | `textura_mb` |

VSM não entra no baixo: o `elvsm` dobra a memória de todos os mapas de sombra (`LightManager.h:392-395`) e o VSM restringe os renderables (`View.h` ≈ 665-682; `filament-hardware-fraco.md` §2.3).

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
3. **H1**: `gpu_ms` na 3060 contra o 2,3 ms do baixo.
4. **H2**: `cpu_ms` por fase na máquina de dev.
5. `FrameInfo` válido no GL 4.1, para decidir se a resolução dinâmica é possível.
6. `gpu_ms` com cada efeito ligado e desligado: clearcoat, SSAO, bloom, MSAA 2× e 4×.

## 12. Hipóteses que mais pesam

| Hipótese | Por que pesa |
|---|---|
| **H1** (1/6 da 3060) | define todo o limite de `gpu_ms` na máquina de dev |
| **H3** (5 µs por draw) | define o teto de 600 draws; a faixa de 0,38 a 10 µs move esse teto de ~7 800 a ~300 |
| **H4** (pipeline CPU/GPU) | se falhar, o baixo precisa de soma ≤ 16,7 ms e o orçamento atual não cabe |
| **H2** (CPU de dev = 2× o de 2012) | não pesquisado; muda o limite de CPU na máquina de dev |
| Custo do ubershader dos carros | não medido; os carros não usam o `lit-textured` |
| Custo de pós-processamento, clearcoat e transmissão em GPU fraca | sem fonte |
| Formato do texel e memória das sombras | hipótese de 4 B/texel |
| Definição do preset médio | o README não a traz |
| VRAM de 2 GB na 750 Ti | hipótese (`hardware-2014.md` §1) |

## 13. Risco do perfil integrado

O README prevê **Intel HD 4600 a 720p, 30 fps**. Pelas razões do Time Spy, a HD 4600 rende **≈ 1/6,5** da 750 Ti (derivado de `hardware-2014.md` §1, §4), com apenas 2× de tempo por quadro. O preset baixo provavelmente **não segura 30 fps** nela sem conteúdo mais barato. Este documento **não define orçamento próprio** para o integrado. Fica para a J00 medir e para uma onda posterior.

## 14. Calibração depois da J00

| Condição | Ação |
|---|---|
| `gpu_ms` na 3060 ≤ 2,3 e H3/H4 confirmados | o baixo está dentro do orçamento; sobe o conteúdo até o limite |
| `gpu_ms` entre 2,3 e 6,1 | inconclusivo: medir em GPU real do perfil mínimo antes de cortar |
| H3 medido > 5 µs | reduz o teto de draws na proporção: `600 × 5 ÷ µs medido` |
| H4 falha | exige CPU + GPU ≤ 16,7 ms; reabre os limites de 3.2 e 3.3 |
| Efeito caro medido barato | sobe de preset (`referencias-visuais.md` §3, regra 3) |

## Lacunas

- Nenhum número deste documento foi medido no jogo. Não existe `--benchmark` até a J00.
- H2 não foi pesquisado; os 2× são suposição de projeto.
- O texel das sombras, a VRAM da 750 Ti e o custo do ubershader seguem como hipótese.
- O orçamento do perfil integrado (HD 4600) não foi calculado.
- Resolução e fps dos jogos de corrida de 2010–2015 seguem "não pesquisados" em `referencias-visuais.md`.
