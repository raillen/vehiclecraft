# Hardware de 2014 — perfil mínimo do jogo C++ (J01 · §1)

Onda J01 · 16/12/2026 · iterações 4 e 5 em 17/12/2026 · Pesquisador. A iteração 5 acrescentou a **fonte secundária de H2** (CPU de 2012, §3 e lacunas) e a conferência do R7 265 com a página 1 do Tom's Hardware (§1). Pesquisa sem código. Regra: toda afirmação tem fonte; número sem fonte está marcado **hipótese**.

## Resposta curta

- As quatro GPUs do perfil mínimo têm de **1,3 a 1,9 TFLOPS** e de **86 a 179 GB/s**. A RTX 3060 de desenvolvimento tem 12,7 TFLOPS (boost) e 360 GB/s.
- A RTX 3060 é de **6,6× a 7,3×** mais rápida que as três placas de perfil mínimo medidas no Time Spy (HD 7850, 750 Ti, GTX 660) e de **6,8× a 9,2×** em FP32 puro. Fontes secundárias de jogos dão de 2,3× a 4,1×. A hipótese H1 (§4) usa o **intervalo 6,6× a 9,2×**; a antiga "1/6" era **otimista** para essas placas e foi retirada.
- **OpenGL 4.1 core é a base segura**: todas as GPUs do perfil têm OpenGL ≥ 4.3 hoje. O Vulkan é limitado: Kepler vai até 1.2; na GCN 1.0 no Windows o teto é **1.0 ou 1.1, não resolvido** (a própria Wikipedia se contradiz sobre o 1.1 e o infobox diz 1.2; ver §2); e a Intel HD 4600 não tem Vulkan no Windows.
- No Steam (consulta feita neste trabalho), GTX 750 Ti e Intel HD 4600 têm 0,16 % cada. As demais não aparecem na tabela geral.

## 1. Especificações

Fonte das especificações: Wikipedia, listas de GPUs, consultadas em 16/12/2026. O TechPowerUp respondeu 403 e não foi usado.

**Conferência cruzada do R7 265 e da HD 7850 (iteração 5).** A página 1 do review do R7 265 no Tom's Hardware (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748.html>, lida em 17/12/2026) traz a tabela de especificação das duas placas: R7 265 com 1 024 shaders, 64 TMUs, 32 ROPs, "up to 925 MHz" (base de 900 MHz), GDDR5 a 1 400 MHz, 256 bits, **179,2 GB/s**; HD 7850 com 860 MHz, GDDR5 a 1 200 MHz, **153,6 GB/s**. Confere com as duas linhas da tabela abaixo (shaders:TMU:ROP, banda e clocks). O texto diz que o R7 265 "sports the Radeon HD 7850's same configuration" e chama o chip de "Curaçao/Pitcairn" (mesmo silício; `referencias-visuais.md` §1.4). O rótulo "Pitcairn Pro" é do dossiê (Wikipedia) e **não aparece no Tom's**.

- NVIDIA: <https://en.wikipedia.org/wiki/List_of_Nvidia_graphics_processing_units>, <https://en.wikipedia.org/wiki/GeForce_600_series> e <https://en.wikipedia.org/wiki/GeForce_30_series>.
- AMD: <https://en.wikipedia.org/wiki/List_of_AMD_graphics_processing_units>.
- Intel: <https://en.wikipedia.org/wiki/List_of_Intel_graphics_processing_units>.

| GPU | Arquitetura | Shaders : TMU : ROP | Memória | Banda | FP32 (GFLOPS) |
|---|---|---|---|---|---|
| GTX 660 | Kepler (GK106), set/2012 | 960 : 80 : 24 | 2 GB GDDR5 192 bits (há variantes de 1,5+0,5 GB e 3 GB) | 144,2 GB/s | 1 881,6 |
| GTX 750 Ti | Maxwell 1 (GM107) | 640 : 40 : 16 | 128 bits; **1 GB, 2 GB ou 4 GB** conforme o modelo (Wikipedia "GeForce 700 series", linha GTX 750 Ti: "1024 / 2048 / 4096" MB). O perfil do projeto assume a variante de **2 GB** | 86,4 GB/s | 1 305,6 (base) / 1 388,8 |
| Radeon HD 7850 | GCN 1.0 (Pitcairn Pro), mar/2012 | 1 024 : 64 : 32 | 2 GB GDDR5 256 bits | 153,6 GB/s | 1 761,3 (860 MHz) |
| Radeon R7 265 | GCN 1.0 (Pitcairn Pro), fev/2014 | 1 024 : 64 : 32 | 2 GB GDDR5 256 bits | 179,2 GB/s | 1 843,2 (900 MHz base, 925 boost) |
| Intel HD 4600 | Haswell GT2 | 160 shaders (20 EUs) : 20 : 2 | memória do sistema | 25,6 GB/s (DDR3 dual channel) | ≈ 368 — **hipótese derivada**: 160 × 2 × 1,15 GHz; a lista dá 350–1 150 MHz |
| RTX 3060 (referência de dev) | Ampere (GA106), fev/2021 | 3 584 : 112 : 48 | 12 GB GDDR6 192 bits | 360 GB/s | 9 462 (base) / 12 740 (boost) |

Razões derivadas (cálculo aberto, fonte = tabela acima):

| GPU | Banda ÷ 3060 | FP32 boost ÷ 3060 | ROP ÷ 3060 | TMU ÷ 3060 |
|---|---|---|---|---|
| GTX 750 Ti | 0,24 | 0,11 | 0,33 | 0,36 |
| GTX 660 | 0,40 | 0,15 | 0,50 | 0,71 |
| HD 7850 | 0,43 | 0,14 | 0,67 | 0,57 |
| R7 265 | 0,50 | 0,14 | 0,67 | 0,57 |

Leitura: a **GTX 750 Ti é a mais fraca nos dois eixos** (banda e FP32). Ela é a pior caso do perfil. Se ela fechar 16,7 ms, as outras três tendem a fechar (**hipótese**; confirmar quando houver placa real).

Cálculos de memória por quadro (aritmética, formato de pixel = hipótese de implementação):

- Banda da 750 Ti a 60 fps: 86,4 GB/s ÷ 60 = **1,44 GB por quadro**.
- A 720p (921 600 px): cor RGBA16F = 7,4 MB; profundidade de 4 bytes = 3,7 MB. A 1080p, RGBA16F = 16,6 MB.
- Mapa de sombra de 4 bytes por texel: 1024² = 4 MB; 2048² = 16 MB; 4096² = 64 MB.

## 2. API e driver hoje

| GPU | Último driver | OpenGL | Vulkan | Fontes |
|---|---|---|---|---|
| GTX 660 (Kepler) | ramo R470. Windows: último Game Ready R470 GA5, 31/08/2021. Linux: 470.256.02, mai/2024 | 4.6 | até 1.2 (apiVersion 1.2.175), sem `VK_KHR_dynamic_rendering` | <https://nvidia.custhelp.com/app/answers/detail/a_id/3142>; VideoCardz, 12/06/2021 (<https://videocardz.com/newz/nvidia-to-officially-end-driver-support-for-kepler-gpus-and-windows-7-8-8-1-on-august-31>; **página aberta e lida** em 16/12/2026: FAQ da NVIDIA "August 31, 2021 (R470 GA5)" e "critical security updates … desktop Kepler-series GPUs through September 2024"). **Notas de versão do 475.14 (R470, iteração 4): não encontrado.** Cinco nomes de arquivo tentados em `us.download.nvidia.com/Windows/475.14/` responderam 404; a GTX 660 no R470 segue sustentada só por VideoCardz e pela FAQ da NVIDIA citada por ele. Wikipedia "GeForce 700 series" (fonte wiki, linha 886: legado desde set/2021, segurança até set/2024; linha 29: Vulkan 1.2 para Kepler, citando developer.nvidia.com/vulkan-driver) |
| GTX 750 Ti (Maxwell 1) | ramo R580, último para Maxwell/Pascal/Volta. **Confirmado em PDF aberto na iteração 4:** notas de versão "Release 580 Driver for Windows, Version 581.80" (RN-08399-581.80_v01; <https://us.download.nvidia.com/Windows/581.80/581.80-win11-win10-release-notes.pdf>): a §2.2 "Existing Support" diz que o driver suporta OpenGL 4.6, Vulkan 1.4, DirectX 11 e 12 (lista do **driver**, só o OpenCL 3.0 é qualificado por "Maxwell and later"), e a Tabela 1 da §6.3 lista a **GeForce GTX 750 Ti** em "Supported NVIDIA Desktop Products". As notas **não** dizem que o Vulkan 1.4 vale na GM107. Segurança até out/2028: **via resumo de busca, não confirmado em página aberta** (Phoronix, Igor's Lab e OC3D deram HTTP 403 ao `curl` e ao WebFetch) | 4.6 | Maxwell como arquitetura: até **1.4** segundo o infobox e a nota da Wikipedia "GeForce 700 series" (fonte wiki, linhas 29 e 442, citando developer.nvidia.com/vulkan-driver e a lista de produtos conformes da Khronos). A versão exata na 750 Ti (GM107): **hipótese**. O "1.3 listado" da iteração 2 não tinha fonte e foi retirado | Phoronix <https://www.phoronix.com/news/NVIDIA-580-Linux-Driver-Last-HW> (R580 é o último ramo Linux para Maxwell/Pascal/Volta), Igor's Lab <https://www.igorslab.de/en/nvidia-releases-security-driver-582-78-maxwell-pascal-volta/> (driver de segurança 582.78; "out/2028") e OC3D <https://overclock3d.net/news/gpu-displays/nvidia-confirms-end-of-life-plans-for-its-maxwell-pascal-and-volta-gpus/>, as três **só por resumo de busca**. Tom's Hardware: **não encontrado** (1 busca; nenhuma URL sobre o fim do suporte Maxwell). "O Linux 590 já os descarta": inferência do Phoronix, **hipótese** |
| HD 7850 / R7 265 (GCN 1.0) | Adrenalin 22.6.1 Legacy, jun/2022. Windows 10 64 bits (resumo de busca da página de drivers da HD 7850 na AMD: "22.6.1 (WHQL)", 23/06/2022) e uma build separada para Windows 7 64 bits (a nota da build Windows 10, <https://www.amd.com/en/resources/support-articles/release-notes/RN-RAD-WIN-22-6-1.html>, **aberta na iteração 4**, não cita "HD 7000", "R7 265" nem "Legacy": ela **não comprova** o driver para estas placas; o resumo de busca continua sendo a única fonte do "Legacy" no Windows 10), cujas notas listam "AMD Radeon HD 7000, and HD 8000 Series" como compatíveis (**página aberta**: <https://www.amd.com/en/resources/support-articles/release-notes/RN-RAD-WIN-22-6-1-WIN7.html>) | Windows: **4.6** desde o Adrenalin 18.4.1 (Wikipedia "Radeon HD 7000 series", infobox: "OpenGL 4.6 (GCN only, Windows 7+ and Adrenalin 18.4.1+, Linux)", nota para Geeks3D "AMD Adrenalin 18.4.1 Graphics Driver Released (OpenGL 4.6, Vulkan 1.1.70)"). Linux: **4.6** com Mesa `radeonsi` ≥ 20.0.0 (Gentoo Wiki "Radeon", linha Southern Islands: "OpenGL 4.6 requires media-libs/mesa 20.0.0 or higher") | Windows: teto **1.0 ou 1.1, não resolvido**. (a) Wikipedia "Radeon HD 8000 series" (fonte wiki, linhas 59–60): "Vulkan 1.0 support for GCN 1.0 and higher with AMD Crimson 16.3 or higher" e "Vulkan 1.1 support for GCN 1.0 and higher with AMD Adrenalin 18.3.3 or higher"; o item do 1.1 cita as notas de versão 18.3.3 da AMD, que **não consegui confirmar** (a página respondeu 200, mas sem texto sobre Vulkan). (b) Wikipedia "Radeon HD 7000 series" (fonte wiki, linhas 44 e 60) **se contradiz**: um item diz "Vulkan 1.1 requires actual 2nd Gen. of GCN or higher (here only HD 7790)", citando a Khronos (submissão 318, abr/2018), e outro, "Vulkan 1.1 is supported for all with GCN Architecture using recent drivers". (c) O infobox dos dois artigos diz "Vulkan 1.2 (GCN, Windows)", mas o corpo restringe o 1.2 à GCN de 2ª geração com Adrenalin 20.1: **1.2 excluído** para a HD 7850 e a R7 265. "Crimson 16.3" e "Adrenalin 18.3.3" **não aparecem** no artigo HD 7000, só no HD 8000. Linux RADV: até 1.3 (HD 7000, fonte wiki, linha 62: "Vulkan 1.3 is available for GCN 1st Gen and higher with Mesa RADV on Linux") | Wikipedia "Radeon HD 7000 series" (<https://en.wikipedia.org/wiki/Radeon_HD_7000_series>) e "Radeon HD 8000 series" (<https://en.wikipedia.org/wiki/Radeon_HD_8000_series>), lidas na fonte wiki (`action=raw`) em 16/12/2026; Gentoo Wiki "Radeon" (<https://wiki.gentoo.org/wiki/Radeon>); TechPowerUp, "AMD Releases Adrenalin 22.6.1 Legacy Software for Older GPUs" (<https://www.techpowerup.com/296369/amd-releases-adrenalin-22-6-1-legacy-software-for-older-gpus>), **só resumo de busca** (a página abre um desafio anti-bot); igorslab sobre a GCN 1.0: **não encontrado** (1 busca; nenhuma URL sobre Vulkan na GCN 1.0) |
| Intel HD 4600 (Haswell) | Windows: ramo gráfico **15.40** (último da 4ª geração). Página oficial da Intel (download 18369, "Intel Graphics Driver for Windows 15.40"): arquivo `win64_15.40.5171.exe`, data 5/2/2021, só Windows 10; a lista de produtos da página cita 4200, 4400 e 5000 mas **não** a HD 4600. A versão exata em uso é **divergente entre fontes** (Intel Community cita 15.40.7.64.4279; o nome do arquivo de notas da página oficial é 15.40.48.5171): **hipótese**, "ramo 15.40" é o que está sustentado (<https://www.intel.com/content/www/us/en/download/18369/intel-graphics-driver-for-windows-15-40.html>, <https://community.intel.com/t5/Graphics/Can-t-find-OpenGL-driver-for-4th-generation-Intel-HD-4600/m-p/1639079>) | Windows 4.3; macOS 4.1; Linux Mesa 4.5–4.6 | Windows: **sem Vulkan**. Linux: `hasvk` 1.0 incompleto | **Mesa 17.0.0 (iteração 4):** as notas de versão (<https://docs.mesa3d.org/relnotes/17.0.0.html>, 13/02/2017) foram abertas e dizem "Intel Haswell now supports OpenGL 4.2" (i965); o parágrafo da mesma página sobre OpenGL 4.5 diz que o Mesa 17.0.0 implementa a API 4.5, mas que a versão relatada "depende do driver" e que alguns não suportam tudo; ele não nomeia Haswell. **Não sustentam "4.5 em Haswell desde 17.0"**; o 4.5 em Haswell vem de versão posterior do Mesa e **não foi verificado em página aberta** (`docs/features.txt` do Mesa: gitlab devolveu desafio anti-bot e `docs.mesa3d.org/features.html` e o espelho do GitHub responderam 404, **não encontrado**). Fontes: Wikipedia (lista Intel), Phoronix ("OpenGL 4.5 desde Mesa 17.0": **divergente, hipótese**; ver abaixo), cinnabar-mc/cinnabar issue #3252 (Mesa 25.2.8, "Haswell Vulkan support is incomplete") |

Consequências para o jogo:

- **OpenGL 4.1 core é o backend garantido** em todo o perfil, inclusive na integrada. Vulkan 1.0 não é garantido na integrada (Windows) e fica limitado a 1.1 ou 1.2 nas outras.
- O requisito mínimo de versão Vulkan do backend do Filament 1.82 **não foi pesquisado**. Antes de prometer Vulkan em Kepler ou GCN 1.0, conferir (lacuna para a J03).
- O backend OpenGL do jogo hoje está bloqueado pelo `BadMatch` de GLX/XWayland (spike J03, `docs/gauntlet/jogo/ESTADO.md`). Isso é do ambiente Linux de desenvolvimento, não do hardware.

## 3. Presença na pesquisa de hardware da Steam

Fonte: <https://store.steampowered.com/hwsurvey/videocard/>. A página foi lida por um modelo pequeno de extração; o mês exibido era novembro de 2026. **Reconferir** antes de citar em decisão de produto.

| GPU | Participação |
|---|---|
| GTX 750 Ti | 0,16 % |
| Intel HD 4600 | 0,16 % |
| GTX 660, GTX 650, HD 7850, R7 265 | não aparecem na tabela geral |
| RTX 3060 | 3,74 % (2º lugar) |

Leitura: o perfil mínimo é **cauda longa**. Ele existe por requisito do mantenedor (P1), não por mercado. Não há dado da Steam que justifique custo extra de engenharia para ele além do já pedido.

## 4. Fator de escala em relação à RTX 3060

A única GPU da máquina é a RTX 3060 (`lspci`: GA106). Todo número do perfil mínimo é **proxy**.

| Fonte | Medida | RTX 3060 ÷ GPU fraca |
|---|---|---|
| TopCPU, 3DMark Time Spy, dez/2026 (<https://www.topcpu.net/en/gpu-r/3dmark-time-spy>): 3060 = 8 754 | HD 7850 = 1 334 | 6,6× |
| idem | GTX 750 Ti = 1 276 | 6,9× |
| idem | GTX 660 = 1 194 | 7,3× |
| idem | HD 4600 = 195 | 45× |
| idem | R7 265 | não listada |
| GPUCheck, jogos a 1080p (cite como secundário; a página deu 403 ao WebFetch, valor vem de resumo de busca) | GTX 660 33,9 fps × 3060 124,3 fps | ≈ 3,7× |
| Technical.City (resumo de busca) | GTX 660 47 × 3060 110 | ≈ 2,3× |
| Notebookcheck (resumo de busca) | 3060 contra 750 Ti | ≈ 4,1× |
| Razão de FP32 boost (tabela acima) | 750 Ti 9,2×; GTX 660 6,8×; HD 7850 7,2×; R7 265 6,9× | 6,8× a 9,2× |

**Hipótese documentada (H1), reescrita na iteração 2.** O perfil mínimo rende de **1/6,6 a 1/9,2** da RTX 3060 em trabalho limitado pela GPU. Os números que sustentam isso, todos da tabela acima:

| Cenário | Fator (3060 ÷ placa) | Origem |
|---|---|---|
| **Time Spy das placas do perfil** | 6,6× (HD 7850), 6,9× (750 Ti), 7,3× (GTX 660) | 8 754 ÷ 1 334, 8 754 ÷ 1 276, 8 754 ÷ 1 194 |
| **Pior caso FP32** | 9,2× (750 Ti); 6,8× a 7,2× nas outras três | 12 740 ÷ 1 388,8 = 9,17 |
| **Extremo indulgente** | 2,3× | só a fonte secundária mais favorável (Technical.City, resumo de busca) |

- **O 1/6 antigo era otimista, não pessimista.** 6× é menor que todos os fatores do Time Spy das placas do perfil (6,6× a 7,3×) e menor que o FP32 da 750 Ti (9,2×): com 1/6 o jogo aprovaria 1,0 ms de GPU na 3060 como se valesse 6,0 ms no alvo, quando a 750 Ti o executa em 6,9 a 9,2 ms. Ele só era pessimista contra as fontes secundárias de jogo (2,3× a 4,1×), que são resumos de busca, **não** a medida das placas do perfil.
- **Escolha de projeto (hipótese):** o limite é decidido pelo **pior caso do próprio dossiê, 9,2× (750 Ti, FP32)**, com 6,6×–7,3× como cenário de Time Spy e 2,3× só como teto de "inconclusivo". As contas de `ORCAMENTO.md` §3.2 mostram os três.
- Time Spy é sintético (DirectX 12); o FP32 ignora banda, que na 750 Ti é 0,24× da 3060. Nenhum dos dois é a medida de **este jogo**: continua hipótese até haver placa real.

- Esse fator **não vale para a CPU**. O fator de CPU é a **hipótese H2** em `ORCAMENTO.md`, que desde a **iteração 5** tem **fonte secundária**: nota de uma thread do PassMark (PerformanceTest, resultados enviados por usuários), com o dev (Ryzen 5 5600G, 3178 pontos) contra três CPUs de 4 núcleos de 2012: i5-3570K (2044) = **1,55×**, i5-3330 (1715) = **1,85×**, FX-4300 (1479) = **2,15×**. O valor adotado, **2×**, fica dentro dessa faixa; as quatro páginas, a aritmética e o pior caso estão em `ORCAMENTO.md` §3.3. É métrica sintética de uma thread, **não foi medida no nosso jogo** e **o chip real do mínimo não é conhecido**. A máquina de dev tem 12 threads e 4,47 GHz máx. (`lscpu`).
- Para a HD 4600 o fator é 1/45 no Time Spy (**hipótese**; ela é meta de 720p30 e só OpenGL).
- Ele não é prova. Quando houver placa real, substituir.

## 5. Lacunas deste documento

| Lacuna | Efeito |
|---|---|
| VRAM da GTX 750 Ti | **respondida na iteração 2**: 1, 2 ou 4 GB conforme o modelo (Wikipedia "GeForce 700 series"). O projeto assume 2 GB; a variante de 1 GB, se existir no usuário, **comporta** o orçamento de 512 MB de recursos (`ORCAMENTO.md` §6) e deixa 512 MB para desktop, driver e alvos, com folga **não estimada**: falta a reserva do sistema e do driver, sem medição nem fonte (o mesmo texto está em `ORCAMENTO.md`, linhas 137 e 213) |
| Nível de OpenGL da GCN 1.0 | **respondida**: 4.6 no Windows (Adrenalin 18.4.1+) e no Linux (Mesa 20.0.0+); o piso do projeto (4.1) fica abaixo |
| Versão exata do driver Intel da HD 4600 | ramo 15.40 sustentado; versão exata divergente entre duas fontes (**hipótese**) |
| Resolução e fps de jogos de corrida nas placas do perfil | **respondida em parte, com dado medido nas três placas** (iteração 4): GRID 2 no Tom's Hardware a 1080p Ultra 8×MSAA com GTX 660 52,6/42,0 fps, R7 265 50,1/41,0 e HD 7850 47,7/36,0 (média/mínimo, lidos de gráfico em imagem, **não** pior 1 %; `referencias-visuais.md` §1.4). Também: GRID 2, GRID Autosport e F1 2013 na 750 Ti e na HD 4600 (§1.1); HD 7850 no GRID Autosport (§1.2); GTX 660 no Dirt: Showdown (§1.1, Legit Reviews; o Tom's só tem texto). A R7 265 só aparece no GRID 2. **Continua não encontrado:** fps a 720p nessas placas e pior 1 % |
| Versão Vulkan exigida pelo Filament | não pesquisada |
| CPU de 2012 (IPC, fator contra o CPU de dev) | **pesquisado em parte (iteração 5):** nota de uma thread do PassMark, faixa 1,55× a 2,15× (`ORCAMENTO.md` §3.3). **Continua sem resposta:** IPC medido no nosso jogo, número de núcleos que o jogo usa de fato e o chip real do perfil mínimo; Cinebench R23 apareceu só em resumo de busca e **não foi aberto nem citado** |
| Valores de Steam | vindos de extração automática; reconferir |
| Clocks da GTX 660 | não usados (sem fonte) |
