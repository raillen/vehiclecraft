# Hardware de 2014 — perfil mínimo do jogo C++ (J01 · §1)

Onda J01 · 16/12/2026 · Pesquisador. Pesquisa sem código. Regra: toda afirmação tem fonte; número sem fonte está marcado **hipótese**.

## Resposta curta

- As quatro GPUs do perfil mínimo têm de **1,3 a 1,9 TFLOPS** e de **86 a 179 GB/s**. A RTX 3060 de desenvolvimento tem 12,7 TFLOPS (boost) e 360 GB/s.
- A RTX 3060 é de **6,6× a 7,3×** mais rápida que as três placas de perfil mínimo medidas no Time Spy (HD 7850, 750 Ti, GTX 660) e de **6,8× a 9,2×** em FP32 puro. Fontes secundárias de jogos dão de 2,3× a 4,1×. A hipótese H1 (§4) usa o **intervalo 6,6× a 9,2×**; a antiga "1/6" era **otimista** para essas placas e foi retirada.
- **OpenGL 4.1 core é a base segura**: todas as GPUs do perfil têm OpenGL ≥ 4.3 hoje. O Vulkan é limitado: Kepler vai até 1.2, GCN 1.0 no Windows até 1.1, e a Intel HD 4600 não tem Vulkan no Windows.
- No Steam (consulta feita neste trabalho), GTX 750 Ti e Intel HD 4600 têm 0,16 % cada. As demais não aparecem na tabela geral.

## 1. Especificações

Fonte das especificações: Wikipedia, listas de GPUs, consultadas em 16/12/2026. O TechPowerUp respondeu 403 e não foi usado.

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
| GTX 660 (Kepler) | ramo R470. Windows: último Game Ready R470 GA5, 31/08/2021. Linux: 470.256.02, mai/2024 | 4.6 | até 1.2 (apiVersion 1.2.175), sem `VK_KHR_dynamic_rendering` | <https://nvidia.custhelp.com/app/answers/detail/a_id/3142>, VideoCardz (R470 GA5), Wikipedia (legado desde set/2021, segurança até set/2024) |
| GTX 750 Ti (Maxwell 1) | ramo R580, último para Maxwell/Pascal/Volta; segurança até out/2028 (uma fonte) | 4.6 | 1.3 listado | Phoronix e Tom's Hardware sobre o fim do suporte Maxwell/Pascal/Volta; o Linux 590 já os descarta |
| HD 7850 / R7 265 (GCN 1.0) | Adrenalin 22.6.1 Legacy, jun/2022, só Windows 10 | Windows: **4.6** desde o Adrenalin 18.4.1 (Wikipedia "Radeon HD 7000 series", infobox: "OpenGL 4.6 (GCN only, Windows 7+ and Adrenalin 18.4.1+, Linux)", nota para Geeks3D "AMD Adrenalin 18.4.1 Graphics Driver Released (OpenGL 4.6, Vulkan 1.1.70)"). Linux: **4.6** com Mesa `radeonsi` ≥ 20.0.0 (Gentoo Wiki "Radeon", linha Southern Islands: "OpenGL 4.6 requires media-libs/mesa 20.0.0 or higher") | Windows: 1.0 desde Crimson 16.3 e **1.1** desde Adrenalin 18.3.3 (teto 1.1; o infobox da Wikipedia diz 1.2, contradizendo o próprio corpo do artigo, **não resolvido**). Linux RADV: até 1.3 | igorslab, notícia do TechPowerUp, Wikipedia "Radeon HD 7000 series", Gentoo Wiki "Radeon" (<https://wiki.gentoo.org/wiki/Radeon>) |
| Intel HD 4600 (Haswell) | Windows: ramo gráfico **15.40** (último da 4ª geração). Página oficial da Intel (download 18369, "Intel Graphics Driver for Windows 15.40"): arquivo `win64_15.40.5171.exe`, data 5/2/2021, só Windows 10; a lista de produtos da página cita 4200, 4400 e 5000 mas **não** a HD 4600. A versão exata em uso é **divergente entre fontes** (Intel Community cita 15.40.7.64.4279; o nome do arquivo de notas da página oficial é 15.40.48.5171): **hipótese**, "ramo 15.40" é o que está sustentado (<https://www.intel.com/content/www/us/en/download/18369/intel-graphics-driver-for-windows-15-40.html>, <https://community.intel.com/t5/Graphics/Can-t-find-OpenGL-driver-for-4th-generation-Intel-HD-4600/m-p/1639079>) | Windows 4.3; macOS 4.1; Linux Mesa 4.5–4.6 | Windows: **sem Vulkan**. Linux: `hasvk` 1.0 incompleto | Wikipedia (lista Intel), Phoronix (OpenGL 4.5 desde Mesa 17.0), cinnabar-mc/cinnabar issue #3252 (Mesa 25.2.8, "Haswell Vulkan support is incomplete") |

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

- Esse fator **não vale para a CPU**. O CPU do perfil mínimo (4 núcleos de 2012) não foi pesquisado. A máquina de dev tem 12 threads e 4,47 GHz máx. (`lscpu`). O fator de CPU é a **hipótese H2** em `ORCAMENTO.md`.
- Para a HD 4600 o fator é 1/45 no Time Spy (**hipótese**; ela é meta de 720p30 e só OpenGL).
- Ele não é prova. Quando houver placa real, substituir.

## 5. Lacunas deste documento

| Lacuna | Efeito |
|---|---|
| VRAM da GTX 750 Ti | **respondida na iteração 2**: 1, 2 ou 4 GB conforme o modelo (Wikipedia "GeForce 700 series"). O projeto assume 2 GB; a variante de 1 GB, se existir no usuário, estoura o orçamento de 512 MB de textura + alvos (`ORCAMENTO.md` §6) e precisa de preset menor (**hipótese**) |
| Nível de OpenGL da GCN 1.0 | **respondida**: 4.6 no Windows (Adrenalin 18.4.1+) e no Linux (Mesa 20.0.0+); o piso do projeto (4.1) fica abaixo |
| Versão exata do driver Intel da HD 4600 | ramo 15.40 sustentado; versão exata divergente entre duas fontes (**hipótese**) |
| Resolução e fps de jogos de corrida nas placas do perfil | respondida só em parte: ver `referencias-visuais.md` §1.1 (GRID 2, GRID Autosport, F1 2013 na 750 Ti e na HD 4600). **Não encontrado** para GTX 660, HD 7850 e R7 265 |
| Versão Vulkan exigida pelo Filament | não pesquisada |
| CPU de 2012 (IPC, fator contra o CPU de dev) | não pesquisado |
| Valores de Steam | vindos de extração automática; reconferir |
| Clocks da GTX 660 | não usados (sem fonte) |
