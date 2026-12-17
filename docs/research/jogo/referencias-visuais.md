# Referências visuais (J01 · §4)

Onda J01 · 17/12/2026 · Pesquisador · iteração 5 (a iteração 4 acrescentou o GRID 2 do Tom's Hardware, §1.4, e fechou a lacuna do R7 265; a iteração 5 **reconciliou o nome Curaçao × Pitcairn** com a página 1 do mesmo review (L8), registrou o limite "platform-bound" da página 7 e o efeito dele nas razões entre placas (L9) e completou na §5 a linha do `google/filament` com `Options.h`, `OpenGLDriver.cpp` e `IndirectLight.h` (L10)). Regra GPL (ADR-36): aqui só há **comportamento descrito em palavras** de jogos comerciais e abertos. Nenhum código, identificador, nome de parâmetro, constante ou valor foi copiado de projetos GPL. A licença de cada fonte de código consultada está no registro da §5. Número sem fonte está marcado **hipótese**, **não encontrado** ou **não pesquisado**.

## Resposta curta

- O perfil mínimo do jogo (GTX 660 / HD 7850, 2012–2014) é **compatível** com a GPU recomendada do Project CARS (2015), mas não é igual a ela: a Steam cita famílias inteiras ("GT600 series, AMD Radeon HD7000 series"), não um modelo (§1, leitura 1). Também é igual ou mais novo que a GPU recomendada de Need for Speed Most Wanted (2012).
- **Resolução e fps** de jogos de corrida de época foram achados só em parte. Notebookcheck (§1.1): GTX 750 Ti e HD 4600 em GRID 2, GRID Autosport e F1 2013 (médias do benchmark interno, não pior 1%). GamersNexus (§1.2): **HD 7850 1 GB** e GTX 750 Ti no GRID Autosport a 1080p, com média, "1% low" e mínimo (números lidos de gráficos em imagem). Tom's Hardware (§1.4, **iteração 4**): **GRID 2** a 1080p Ultra com SSAO e 8×MSAA em **R7 265 (50,1 fps de média, 41,0 de mínimo), GTX 660 (52,6 / 42,0) e HD 7850 (47,7 / 36,0)**, valores lidos de gráfico em imagem; é **média e mínimo, não pior 1 %**. **GTX 660 com Dirt: Showdown** (corrida): só o ponto da Legit Reviews, placa **com overclock de fábrica**, preset Ultra, média ~70,5 fps a 1920×1080 (§1.1); o Tom's tem a página do Dirt: Showdown, mas **só texto** (sem fps lido). **R7 265: achado só no GRID 2 do Tom's**; em nenhum outro jogo de corrida lido.
- **O que cada preset liga**: nenhuma fonte lida traz a lista por preset do GRID 2 ou do GRID Autosport. Há a lista de opções, a ordem de custo no port Linux/Mac e os valores do preset "high" por captura de tela (§1.3).
- Sensação de "topo" com pouco custo vem de **iluminação assada**, **IBL**, **color grading** e **reflexos baratos**. Cada um está mapeado ao recurso do Filament (arquivo:linha) na §3.

## 1. Requisitos publicados de corridas de 2010–2015

| Jogo | Ano | GPU mínima | CPU / RAM mínimas | GPU / CPU recomendadas | Resolução e fps | Fonte |
|---|---|---|---|---|---|---|
| Need for Speed: Hot Pursuit | 2010 | 256 MB, DX 9.0c com Shader Model 3.0 (Steam); a lista de equivalentes (X1950 / HD 2400 / GeForce 7) vem do segundo site | Steam: Core 2 Duo 2,0 GHz ou Athlon X2 64 2,4 GHz; 1 GB (XP) / 1,5 GB (Vista, 7). Segundo site: Core 2 Duo **1,8** GHz; 1,5 GB (XP) / 2 GB (Vista, 7). **CPU diverge entre as duas páginas** (2,0 × 1,8 GHz); nenhuma foi reconferida em fonte primária | a Steam não publica nível recomendado; o segundo site também não | não encontrado | Steam <https://store.steampowered.com/app/47870/Need_for_Speed_Hot_Pursuit/> (lida por WebFetch); <https://gamesystemrequirements.com/game/need-for-speed-hot-pursuit-2010>. PCGamingWiki respondeu HTTP 403 e não foi usada |
| Need for Speed: Most Wanted | 2012 | 8800 GT / HD 3870 512 MB | não registrado | GTX 560 / HD 6950 1 GB, quad-core, 4 GB | não encontrado | <https://www.neoseeker.com/news/19477-need-for-speed-most-wanted-pc-system-requirements-revealed/> |
| GRID 2 | 2013 | Intel HD 3000 / HD 2600 / GeForce 8600 | Core 2 Duo 2,4 GHz, 2 GB | Intel 5200 / HD 6000 / GTX 500 1 GB, i7 ou Bulldozer, 4 GB | ver §1.1 (benchmark da Notebookcheck) | <https://help.steampowered.com/en/wizard/HelpWithGameTechnicalIssue?appid=44350> |
| Project CARS | 2015 | GTX 260 / HD 5770 | Q8400 / Phenom II X4 940, 4 GB | "GT600 series, AMD Radeon HD7000 series" (DX11), i7 3700 / FX-8350, 8 GB | não encontrado | mesma página da Steam, `appid=234630` |
| Assetto Corsa | 2014 | DX10.1 (HD 6450 / GT 460) | Athlon X2 2,8 GHz ou Core 2 Duo 2,4 GHz, 2 GB | R9 290X / GTX 970 (DX11), 6 núcleos AMD ou quad Intel, 6 GB | não encontrado | <https://store.steampowered.com/app/244210/Assetto_Corsa/> |
| Trackmania 2 Stadium | 2013 | 256 MB, PS 2.0 / Intel HD 2000 | não registrado | não registrado | não encontrado | Steam; um fórum diz que seus lightmaps são "só sombras" (**fraca**) |

Leituras diretas (qualificadas na iteração 2):

1. O **Project CARS** pede como recomendada "GT600 series, AMD Radeon HD7000 series": são **famílias**, não modelos, e cada uma abrange placas mais fracas e mais fortes que a GTX 660 / HD 7850 (faixa exata de cada família **não reconferida** nesta iteração). A GTX 660 é GT 600 e a HD 7850 é HD 7000 (`hardware-2014.md` §1), logo o perfil mínimo do jogo está **dentro** da recomendada do Project CARS. Isso **não** a torna equivalente: a página não diz que a recomendada rode a 60 fps, nem a que resolução.
2. Em 2013, o **GRID 2** aceitava como mínimo uma Intel HD 3000. A HD 4600 é a GPU do perfil integrado deste jogo; a HD 3000 ser mínima do GRID 2 indica só que a HD 4600 (mais nova) atende o **mínimo publicado** de 2013, não que rode o jogo a 30 fps (a medição está na §1.1).
3. Das CPUs recomendadas registradas na tabela: Need for Speed Most Wanted pede quad-core; GRID 2, "i7 ou Bulldozer" (número de núcleos não informado na fonte); Project CARS, i7 3700 / FX-8350; **Assetto Corsa recomenda 6 núcleos AMD** (ou quad Intel). Os seis jogos da tabela têm mínimos de 2 a 4 núcleos, mas a recomendada do Assetto Corsa passa de 4: o perfil mínimo (4 núcleos de 2012) cobre a opção Intel quad e **fica abaixo** da opção AMD de 6 núcleos.

### 1.1 Resolução e fps em hardware de época (D2)

Fonte única de números: benchmarks da Notebookcheck (médias do benchmark interno de cada jogo, **não** pior 1%, portanto não comparáveis ao critério "pior 1% ≤ 16,7 ms" do perfil). Variante da HD 4600 (notebook ou desktop) **não verificada**: os clocks podem diferir (hipótese).

| Jogo | Preset e resolução | GTX 750 Ti (fps) | Intel HD 4600 (fps) | URL |
|---|---|---|---|---|
| GRID 2 | baixo, 1024×768 | 191,9 | 56,4 | <https://www.notebookcheck.net/GRID-2-Benchmarked.94039.0.html> |
| GRID 2 | médio, 1366×768 | 152,3 | 29,8 | idem |
| GRID 2 | alto, 1366×768, 2×MSAA | 144 | 22,7 | idem |
| GRID 2 | ultra, 1920×1080, 4×MSAA | 54,1 | ≤ 12,5 (piso, ver abaixo) | idem |
| GRID Autosport | baixo, 1024×768 | 262,4 | 89,65 | <https://www.notebookcheck.net/GRID-Autosport-Benchmarked.120113.0.html> |
| GRID Autosport | médio, 1366×768 | 153,6 | 32,3 | idem |
| GRID Autosport | alto, 1920×1080 | 100,1 | 17,2 | idem |
| GRID Autosport | ultra, 1920×1080, 4×MSAA | 52,6 | ≤ 12,5 (piso, ver abaixo) | idem |
| F1 2013 | baixo, 1024×768 | sem dado | 50 | <https://www.notebookcheck.net/F1-2013-Benchmarked.103722.0.html> |
| F1 2013 | médio, 1366×768 | sem dado | 31 | idem |
| F1 2013 | alto, 1366×768, 2×MSAA | sem dado | 25 | idem |
| F1 2013 | ultra, 1920×1080, 4×MSAA | sem dado | 13 | idem (a página do F1 2013 não declara piso; **não verificado**) |

**Piso de 12,5 fps (N7, resolvido).** O 12,5 do ultra da HD 4600 repete nas duas páginas do GRID e é **piso do benchmark interno**, não medição: a página do GRID 2 diz "the integrated benchmark cannot measure frame rates below 12.5 fps" e a do GRID Autosport diz "at this time, the integrated benchmark is not able to record frame rates below 12.5 fps" (texto lido em 16/12/2026 nas duas páginas, baixadas com `curl`, HTTP 200). A leitura correta é "HD 4600 em ultra: **≤ 12,5 fps**, valor real desconhecido". A página do GRID Autosport ainda registra que execuções repetidas variaram até 15 %. As resoluções por preset do F1 2013 saem dos cabeçalhos da tabela dessa página (baixo 1024×768 "Ultra Low Preset"; médio 1366×768; alto 1366×768 "2x MSAA"; ultra 1920×1080 "4x MSAA"). A mesma página diz que o preset mais baixo "should be avoided at all costs" por causa de plateia ausente e sombras fracas, e que de médio para cima o jogo "looks relatively good" (descrição em palavras, só do F1 2013).

Leitura (cada passo com o cálculo): 2 073 600 ÷ 921 600 = 2,25 (pixels de 1080p sobre 720p); a 750 Ti a 1080p ultra com 4×MSAA tem média 54,1 e 52,6 fps nos dois GRID, ou seja, em jogos de 2013–2014 ela segura ≈ 60 fps de média em 1080p com MSAA, mas **média**, e os jogos não são este. A HD 4600 chega a ≈ 30 fps (29,8 e 32,3) em 1366×768 médio nos dois GRID; isso torna **plausível**, não demonstrado, o perfil integrado "720p30" para um jogo de 2013; para o jogo deste projeto, só a J00 mede.

PC Perspective, GTX 750 Ti review (<https://pcper.com/2014/02/nvidia-geforce-gtx-750-ti-review-maxwell-architecture-debuts-at-150/7/>): no GRID 2 ultra a 1080p, a R7 260X e a 750 Ti ficam "essentially tied"; os números estão só em gráficos, não no texto. **Reaberta em 17/12/2026: nenhum número novo**; a leitura "R7 260X" (e não R7 265) vem do extrator de página e **não foi reconferida** na imagem.

**Não encontrado** (buscado em Notebookcheck, PC Perspective, Tom's Hardware, PC Gamer, GPUCheck, PassMark, TechPowerUp, TechSpot, Guru3D, Hardware Canucks e GamersNexus): fps de **R7 265** em qualquer jogo de corrida **exceto** o GRID 2 do Tom's (§1.4); de **GTX 660** em qualquer jogo de corrida **exceto** o Dirt: Showdown abaixo e o GRID 2 do Tom's (§1.4); e de **HD 7850** em qualquer jogo de corrida **exceto** o GRID Autosport da §1.2 e o GRID 2 do Tom's (§1.4). As páginas de GRID 2, GRID Autosport e F1 2013 da Notebookcheck não listam GTX 660 nem HD 7850 (as linhas mais próximas são GTX 660 Ti e GTX 660M no F1 2013, que **não** são as mesmas placas). Na iteração 3, Tom's Hardware e PC Gamer devolveram só a navegação do site ao WebFetch; na iteração 4 as páginas do Tom's foram baixadas completas com `curl` (HTTP 200, 17/12/2026) e lidas (§1.4); PC Gamer segue **não lido**. A GPUCheck respondeu HTTP 403 a `curl` e a WebFetch nas três páginas do GRID 2 (16/12/2026); um resumo de busca citou 51,8 fps (HD 7850) e 51,3 fps (GTX 660) no GRID 2 ultra a 1080p, mas essa página **não foi lida**, o método (medido ou estimado) é desconhecido e **o número não é usado** neste dossiê. Buscas por "GRID 2 performance test" em TechPowerUp, TechSpot, Guru3D e Hardware Canucks devolveram só análises gerais das duas placas, sem GRID 2.

**Dirt: Showdown, GTX 660 (achado desta iteração, 16/12/2026).** Legit Reviews, 13/09/2012, página 7 ("Dirt: Showdown"; lida por `curl`, HTTP 200): benchmark interno do jogo no preset **Ultra**; EVGA GTX 660 SC **70,6 fps** e MSI GTX 660 OC **70,5 fps** a 1920×1080 (o texto da própria fonte escreve "1920×1024" para a EVGA, erro de digitação dela; a MSI está como 1920×1080), e 88,3 / 88,4 fps a 1280×1024. URL: <https://www.legitreviews.com/nvidia-geforce-gtx-660-video-card-review-w-msi-and-evga_2023/7>. **Limites que impedem de usar o número como piso do jogo:** (a) as duas placas são **de fábrica com overclock** (SC e OC), não a GTX 660 de referência; (b) a página diz que o jogo foi rodado "com e sem" Global Illumination e Advanced Lighting, que, nas palavras da página, têm "massive performance penalties" (penalidade de desempenho enorme), mas **não diz a qual dos dois casos pertence cada número**; (c) é **média**, não 1 % low nem mínimo; (d) o preset é o mais pesado, não o mínimo; (e) o Dirt: Showdown não é o jogo de corrida do nosso perfil, é só um exemplo de época do mesmo gênero e do mesmo estúdio de GRID. Uma busca citou ainda que a GTX 660 ficou 22 % abaixo da HD 7850 no Showdown (TechSpot, <https://www.techspot.com/review/572-nvidia-geforce-gtx-660/page7.html>), mas a página respondeu **HTTP 403** a `curl` e **só o resumo de busca foi visto**: **não usado**. Nenhum número de F1 2012 foi achado (o resumo de busca da TweakTown fala em desempenho "forte" sem fps; página **não lida**). **Tom's Hardware, GTX 660 / GTX 650, página 9 "DiRT Showdown"** (<https://www.tomshardware.com/reviews/geforce-gtx-660-geforce-gtx-650-benchmark,3297-9.html>, `curl` HTTP 200, 17/12/2026): só texto; o gráfico de fps **não foi localizado** no HTML baixado, portanto **nenhum fps do Tom's é usado** para o Dirt: Showdown e os 70,6 / 70,5 fps acima seguem sendo só os da Legit Reviews.

### 1.2 GRID Autosport no GamersNexus: GTX 750 Ti e HD 7850 a 1080p

Fonte: <https://gamersnexus.net/game-bench/1548-grid-autosport-gpu-benchmark> (texto e imagens baixados com `curl`, HTTP 200, em 16/12/2026). **Os números abaixo foram lidos por mim nos dois gráficos em imagem do artigo** (`grid-autosport-bench-high.jpg` e `grid-autosport-bench-ultra.jpg`), não de texto; o texto do artigo só cita R9 290X, R7 250X, R9 270X e GTX 770 em frases soltas. Condições declaradas no artigo: i5-3570K a 4,4 GHz, 16 GB a 2133 MHz, placa Z77, monitor 1920×1080 de 120 Hz, V-Sync desligado, três execuções de cada teste com o benchmark interno do jogo, medição por FRAPS e análise por FRAFS, drivers NVIDIA 340.43 beta e AMD 14.7. A CPU é **overclockada**, portanto mais forte que a CPU do perfil mínimo.

| Preset (1080p) | Placa | Média (fps) | "1% Time Low" (fps) | Mínimo (fps) | "1% low" em ms (1000 ÷ fps) |
|---|---|---|---|---|---|
| **high** | GTX 750 Ti 2 GB | 94 | 76 | 69 | 13,2 |
| **high** | **HD 7850 1 GB** | **86** | **71** | **67** | **14,1** |
| **high** | R7 250X 1 GB | 59 | 50 | 42 | 20,0 |
| **max** (ultra + Global Illumination + SSAO + Advanced Lighting + 4×MSAA) | GTX 750 Ti 2 GB | 48 | 38 | 36 | 26,3 |
| **max** | **HD 7850 1 GB** | **46,5** | **37** | **31,5** | **27,0** |
| **max** | R7 250X 1 GB | 31 | 25 | 22 | 40,0 |

Leitura (cada passo com o cálculo):

- 1000 ÷ 71 = 14,1 ms: no preset **high** a HD 7850 ficaria dentro de 16,7 ms no "1% low" do GamersNexus (71 ≥ 60 fps). Isso é **compatível** com o critério de pior 1% do perfil, mas a definição de "1% Time Low" do FRAFS **não foi conferida** (tratada como aproximação do pior 1%, **hipótese**), o jogo não é este, a CPU está a 4,4 GHz e a resolução é 1080p, não 720p. Não transfere para o nosso jogo.
- 1000 ÷ 37 = 27,0 ms: no **max** (4×MSAA mais Global Illumination, SSAO e Advanced Lighting) a mesma placa fica fora de 16,7 ms. Só a J00 diz o que o nosso jogo custa.
- Concordância com a Notebookcheck na 750 Ti (§1.1, i7-3770K desktop): alto 1080p 100,1 contra 94 aqui (diferença de (100,1 − 94) ÷ 100,1 = 6 %) e ultra 4×MSAA 52,6 contra 48 do "max" (8,7 %). A ordem de grandeza coincide; que os presets sejam os mesmos é **hipótese** (as páginas não dizem).
- A 750 Ti fica à frente da HD 7850: 86 ÷ 94 = 0,91 no high e 46,5 ÷ 48 = 0,97 no max. No Time Spy a razão é a oposta (o fator da RTX 3060 é 6,9 para a 750 Ti e 6,6 para a HD 7850, ou seja, a HD 7850 aparece 4,5 % mais forte). **A ordem entre as duas placas depende da carga**, o que reforça manter H1 como faixa e não como número (`ORCAMENTO.md` §2).

### 1.3 O que cada opção e cada preset liga (GRID 2 e GRID Autosport)

**Lista por preset: não encontrada.** Nenhuma das fontes lidas diz quais recursos o GRID 2 ou o GRID Autosport ligam em cada preset. O que existe, com fonte:

| Fato | Fonte |
|---|---|
| GRID 2 tem "several presets" e o benchmark da Notebookcheck usa quatro (ultra baixo, médio, alto, ultra); GRID Autosport tem cinco ("Ultra Low to Ultra") e "more than 20 options". Anti-aliasing do Autosport: CMAA, MSAA, (Q)CSAA (NVIDIA) e EQAA (AMD) | Notebookcheck, as duas páginas da §1.1 |
| Preset **high** do GRID Autosport, lido na captura do menu (`grid-autosport-gfx2.jpg`, sem legenda; identificado como "high" por inferência, pois todos os valores são High): Night Lighting, Shadows, Particles, Crowd, Cloth, Ambient Occlusion, Ground Cover, Vehicle Details, Track, Trees, Objects, Vehicle Reflections, Water, Texture Quality, Shader Quality e Anisotropic Filtering em **High**; Advanced Fog, Skidmarks e Smoke Shadows **ligados**; Soft Ambient Occlusion, Advanced Lighting, Global Illumination e Advanced Blending (Intel) **desligados** | GamersNexus, imagem do artigo |
| Configuração **max** do GamersNexus: parte do "ultra" e liga Global Illumination, SSAO e Advanced Lighting, com 4×MSAA. A captura `grid-autosport-gfx.jpg` (sem legenda) mostra a maioria em Ultra, Soft AO e Global Illumination ligados, Cloth, Texture Quality e Shader Quality em High | GamersNexus, texto e imagem |
| "Enabling Global Illumination has a relatively heavy impact on framerate"; Vehicle Reflections é citada por "its impact on FPS output"; Soft Ambient Occlusion (SSAO) sombreia as bordas do veículo e efeitos de ambiente. Sem número de custo | GamersNexus, texto |
| Ordem de custo (maior ganho ao reduzir primeiro) no **port Linux** da Feral: Resolution, VSync, Multisampling, Ambient Occlusion, Soft Ambient Occlusion, Shadows, Shader Quality, Anisotropic Filtering, Smoke Shadows, Advanced Lighting, Global Illumination, Texture Quality, Night Lighting, Advanced Fog, Particles, Crowd, Cloth, Ground Cover, Vehicle Details, Track, Trees, Objects, Vehicle Reflections (23ª), Water, Rear-view Mirror, Skidmarks. Multisampling: 16×MSAA mais lento, 8× mais rápido, desligado o mais rápido | Feral Interactive, ReadMe do GRID Autosport para Linux: <https://www.feralinteractive.com/en/readmes/gridautosport/latest/linux/> (WebFetch, 16/12/2026) |
| GRID 2: os efeitos (sol, reflexos, fumaça, faíscas) são descritos como "high-end"; **sem** lista por preset | Notebookcheck, página do GRID 2 |

**Divergência a registrar:** o GamersNexus (Windows) destaca Vehicle Reflections como setting de impacto notável, e a Feral (Linux) a põe em 23º de 26 na ordem de custo. A ordem da Feral vale para um **port** em outra API e outro driver; **não** serve como ordem de custo do original nem do nosso jogo. Serve só como lista de **quais recursos** o motor de Codemasters expunha como opções de qualidade em 2013–2014: resolução, MSAA, AO (e uma variante "soft"), sombras, iluminação avançada, iluminação global, reflexos do veículo, sombras de fumaça, neblina avançada, partículas, multidão, tecido, vegetação rasteira, água, marcas de pneu e espelho retrovisor.

### 1.4 GRID 2 no Tom's Hardware: R7 265, GTX 660 e HD 7850 a 1080p (iteração 4)

Fonte: Don Woligroski, "AMD Radeon R7 265 Review: Curaçao Slides In At $150", Tom's Hardware, 13/02/2014, página 7 "Results: Grid 2" (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748-7.html>); condições da página 2 (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748-2.html>); especificação e nome do chip na página 1 (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748.html>, iteração 5). Páginas baixadas com `curl` (HTTP 200) e lidas em 17/12/2026. Condições declaradas: preset **Ultra**, SSAO ("soft ambient occlusion") ligado, **8×MSAA**, 1920×1080; drivers Catalyst 14.1 beta 6 e GeForce 334.67 beta; CPU Intel Core i5-2550K (Sandy Bridge) com overclock a 4,2 GHz; Windows 8 Pro x64. **Os fps abaixo foram lidos por mim no gráfico em imagem "Grid 2 Frame Rate"** (o CDN do site; leitura visual, não texto); a única frase de texto da página que traz número é "The Radeon R7 265 never falls below 41 FPS at this maxed-out setting", que **confirma em texto** o mínimo de 41 da R7 265.

| Placa | Média (fps) | Mínimo (fps) | 1000 ÷ mínimo (ms) |
|---|---|---|---|
| R9 270 | 58,2 | 46,0 | 21,7 |
| **GTX 660** | **52,6** | **42,0** | 23,8 |
| **R7 265** | **50,1** | **41,0** | 24,4 |
| **HD 7850** | **47,7** | **36,0** | 27,8 |
| R7 260X | 44,9 | 35,0 | 28,6 |
| GTX 650 Ti Boost | 44,8 | 34,0 | 29,4 |
| GTX 650 Ti | 35,8 | 28,0 | 35,7 |

Leitura (cada passo com o cálculo):

- **R7 265 contra HD 7850:** 50,1 ÷ 47,7 = 1,050 (+5,0 % na média) e 41 ÷ 36 = 1,139 no mínimo. Por especificação, 1 843,2 ÷ 1 761,3 = 1,0465 de GFLOPS FP32 (`hardware-2014.md` §1, linhas "Radeon HD 7850" e "Radeon R7 265", `:26-27`). A diferença de +5,0 % medida e de +4,6 % por especificação coincidem; a conta por especificação passa a ser **apoio**, e o dado do Tom's a **medição de um jogo de 2013** (hipótese de leitura: o R7 265 é uma HD 7850 com clock maior).
- **GTX 660 contra R7 265:** 52,6 ÷ 50,1 = 1,050; ordem coincide com a das §1.1 e §1.2 (a 750 Ti é próxima da HD 7850). **A ordem entre as placas depende do jogo**, como já estava registrado na §1.2.
- **Limites para usar o número:** (a) é **média e mínimo de fps**, **não** "pior 1 %"; o mínimo é um quadro só e não vale como p99; (b) o jogo de 2013 não é este; (c) 1080p Ultra com 8×MSAA é uma carga muito acima da nossa: 1920×1080 tem 2,25× os pixels de 1280×720 (cálculo da §1.1) e o 8×MSAA multiplica ainda a banda de memória; **não transferível** como piso do nosso jogo; (d) a CPU está com overclock; (e) leitura de imagem tem erro de leitura que não foi quantificado. (f) **o próprio Tom's diz que o GRID 2 é limitado pela plataforma** (iteração 5, L9): na página 7, "[GRID 2] is a good-looking game, we know it to be more platform-bound than anything else. As a result, we're able to crank up the title's Ultra preset, enable soft ambient occlusion, and turn on 8x MSAA" (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748-7.html>), numa CPU i5-2550K com overclock a 4,2 GHz. **Efeito nas razões entre placas:** se uma parte do tempo de quadro é CPU/plataforma e **igual para as três placas**, essa parte entra igual em todas e **comprime** as razões; as razões medidas (R7 265 ÷ HD 7850 = 1,050; GTX 660 ÷ R7 265 = 1,050; GTX 660 ÷ HD 7850 = 52,6 ÷ 47,7 = 1,103) são, portanto, um **limite inferior da diferença real de GPU**, não uma medida pura de GPU. Duas consequências: (1) **não** vale usar essas razões para ordenar placas em um jogo nosso, que é limitado por GPU em 720p mínimo; a ordem das §1.1 e §1.2 (que o próprio dossiê já registrou como dependente do jogo) segue valendo; (2) o mínimo de 36 a 42 fps do Tom's tem um **teto de CPU** que não se aplica ao nosso jogo, cujo CPU está medido à parte (`ORCAMENTO.md` §3.3). O Tom's **não publica** quanto do quadro é CPU, então a **compressão não tem tamanho conhecido**: é hipótese qualitativa, apoiada na frase da página. Serve apenas para dizer que **as três placas do perfil mínimo seguram ≥ 36 fps de mínimo num jogo de corrida de 2013 em 1080p Ultra 8×MSAA**, o que torna **plausível, não demonstrado**, que o perfil mínimo segure 60 fps a 720p num jogo bem mais leve: só a J00 mede.
- **"Frame Time Variance" do Tom's** (R7 265: média 0,4 ms, percentil 75 em 0,5, percentil 95 em 1,0; HD 7850 0,4 / 0,5 / 1,0; GTX 660 0,3 / 0,5 / 1,1) mede a **variação** entre quadros, **não** o tempo de quadro; o tempo de quadro dessas placas não é publicado e, por isso, **não** substitui o pior 1 %. A página diz: "measured frame time variance is low in this game".
- **Divergência de nome, reconciliada na iteração 5 (L8).** O Tom's chama o R7 265 de "Curaçao-based" no resumo e de "Pitcairn's Second Lease On Life" no título; `hardware-2014.md` usa "Pitcairn Pro" (1 024:64:32). A **página 1** do mesmo review (<https://www.tomshardware.com/reviews/radeon-r7-265-review,3748.html>, lida em 17/12/2026) desfaz a dúvida em quatro passos:
  1. **É o mesmo chip, com nome comercial novo.** O texto diz "the Curaçao GPU (formerly named Pitcairn)" (ao falar do R9 270) e passa a escrever "Curaçao/Pitcairn" para o chip do R7 265 ("we've managed to overclock the Curaçao/Pitcairn GPU"); o título da página ("Pitcairn's Second Lease On Life") diz o mesmo. "Curaçao" e "Pitcairn" são, portanto, **o mesmo silício**, e a divergência era só de nome.
  2. **A configuração é a da HD 7850.** O review diz que o R7 265 "sports the Radeon HD 7850's same configuration", com "Four of Curaçao/Pitcairn's Compute Units are disabled, leaving 16" (**16 CUs, 1 024 shaders e 64 unidades de textura**); a tabela da página lista **1 024 shaders, 64 TMUs, 32 ROPs**, barramento de 256 bits. Isso coincide com `hardware-2014.md` §1, linhas "Radeon HD 7850" e "Radeon R7 265" (`:26-27`, 1 024 : 64 : 32).
  3. **O que muda é o clock, a memória e a potência.** R7 265: "up to 925 MHz" (base de 900 MHz), GDDR5 a 1 400 MHz, **179,2 GB/s**, 150 W; HD 7850: 860 MHz, GDDR5 a 1 200 MHz, **153,6 GB/s**, 130 W. O review resume: "an overclocked Radeon HD 7850", com "up to 1.89 TFLOPS of FP32". O dossiê usa **1 843,2 GFLOPS** (`hardware-2014.md` §1, linha "Radeon R7 265", `:27`); 1,89 TFLOPS é o valor com o boost de 925 MHz (1 024 × 2 × 0,925 = 1,894 TFLOPS) e 1 843,2 é o valor com 900 MHz (1 024 × 2 × 0,900); **as duas conferem com a especificação**, a diferença é só o clock usado.
  4. **"Pitcairn Pro" fica como rótulo do dossiê, não como nome do review.** O Tom's não usa "Pitcairn Pro"; o que a página confirma é Pitcairn = Curaçao e a configuração da HD 7850. O rótulo "Pro" vem de `hardware-2014.md` (fonte lá registrada) e **não foi conferido de novo** nesta iteração.
  Efeito prático: a conta de `R7 265 ÷ HD 7850` desta seção deixa de ser só "hipótese de leitura" e passa a ter **a configuração confirmada pela fonte** (mesmo chip, mesma contagem de unidades, clock e memória maiores); a razão medida (+5,0 %) e a de especificação (+4,6 % de GFLOPS; +16,7 % de banda: 179,2 ÷ 153,6 = 1,1667) **continuam consistentes**, e a banda maior do R7 265 não aparece como ganho grande no GRID 2, o que combina com o limite (f) abaixo.

## 2. O que as fontes dizem sobre desempenho e recursos (em palavras)

| Jogo | Comportamento descrito | Fonte | Confiança |
|---|---|---|---|
| Need for Speed: Hot Pursuit (2010) | Entrevista da Digital Foundry com a Criterion: com Core 2 Duo + GeForce 8800 GT, o *Burnout Paradise* roda em 1080p60; em PCs fracos o gargalo pode ser a CPU mais do que a GPU; o motor roda a 60 Hz. PCGamingWiki: a carga se concentra no primeiro núcleo da CPU | repost da entrevista no NeoGAF (<https://www.neogaf.com/threads/tech-interview-with-criterion-on-need-for-speed-hot-pursuit.402695/>, deu 403; **via resumo de busca**) | média-baixa |
| Forza Motorsport 4 (2011, Xbox 360) | Projeção dos faróis com sombras é pesada; corrida noturna a 60 fps exige compromisso; chuva foi cortada para manter a fidelidade. Sem contagem de polígonos | Prima Games (<https://primagames.com/news/tech-analysis-forza-motorsport-4-1411180>) | média |
| Forza Horizon 2 (2014) | A versão Xbox One tem luzes dinâmicas, feita pela Playground. Um projeto de fãs relata um cubemap de reflexo dinâmico redesenhado a cada quadro, com a frequência de atualização ajustável por um parâmetro (nome e valores **não reproduzidos**, ADR-36). A análise "making of" da Digital Foundry (Forward+ com MSAA) **não abriu** | Wikipedia; repositório `Gabrick75/fh2-recompiled` (**fonte de fã, GPL-3.0, §5; peso baixo**) | baixa |
| Gran Turismo 5 (2010) | Carros premium com ≈ 500 000 polígonos (modo foto, duvidoso) e carros padrão herdados do GT4 com ≈ 4 000 | NeoGAF (`tecnicas-orcamento.md` §6) | baixa |

## 3. O que dá sensação de topo com este orçamento

Colunas de custo são **hipótese** (nenhuma fonte mede o custo desses efeitos em GPU fraca) até a J00 medir o `gpu_ms` com cada um ligado e desligado.

| Recurso | Para quê | Disponível no Filament (arquivo:linha) | No jogo hoje | Preset sugerido |
|---|---|---|---|---|
| Iluminação assada nos mapas do GLB (cavidade, ferrugem; AO se vier) | profundidade nas peças sem luz em tempo real | mapas já vêm no GLB (ADR-02/16) | sim, nos carros | baixo, médio, alto |
| IBL (iluminação por imagem) com intensidade fixa | reflexos e luz ambiente coerentes | `IndirectLight.h:269` (`setIntensity`) | sim: IBL gradiente procedural (30 000) mais skybox; também há KTX 2k de garagem em `build/assets` | baixo, médio, alto |
| Color grading | imagem "de filme" com uma única passada | `View.h:485` (`setColorGrading`); `ColorGrading.h`; NEON no 1.71.6 | não configurado | baixo, médio, alto (custo = hipótese) |
| Vinheta | foco no centro | `View.h:554`; `Options.h:404` | não | baixo (hipótese: barata) |
| Neblina | profundidade e esconde o pop-in do cenário | `View.h:526`; `Options.h:206` | não | baixo, médio, alto |
| Bloom | brilho de faróis e céu | `View.h:512`; `Options.h:142` | não | médio, alto |
| AO em espaço de tela | contato carro × chão | `View.h:498`; `Options.h:440` (resolução padrão 0,5) | não | médio (opcional), alto |
| Reflexos em espaço de tela | reflexo no asfalto molhado | `View.h:412`; `Options.h:684` | não | alto |
| Cubemap dinâmico por quadro | reflexo do cenário no carro | **não verificado** no Filament; o único relato é uma fonte de fã (FH2 recompilado, GPL-3.0): cubemap dinâmico redesenhado a cada quadro, sem número reproduzido aqui | não | **lacuna**: alternativa é IBL fixo por pista |
| Projeção dos faróis com sombra | noite | custo "pesado" no Forza 4 (Prima Games) | não | fora do preset baixo (hipótese) |

Regras para decidir o que entra no baixo:

1. Entra o que é custo de **textura ou de uma passada de tela cheia barata**: IBL, color grading, vinheta, neblina.
2. Fica fora o que dobra o custo por pixel dos materiais (clearcoat nos carros, `Material` com transmissão) ou exige passada extra de tela (SSAO, SSR, bloom).
3. O que a J00 provar barato no perfil emulado sobe de preset.

## 4. Lacunas

| Lacuna | Efeito |
|---|---|
| fps de **GTX 660 e R7 265** em jogos de corrida | **Parcialmente respondida (iteração 4).** **R7 265 e GTX 660:** GRID 2 do Tom's (§1.4: 1080p Ultra 8×MSAA, média 50,1 e 52,6 fps; mínimo 41,0 e 42,0; leitura de gráfico em imagem, **média e mínimo, não pior 1 %**). **GTX 660:** também o Dirt: Showdown da §1.1 (placa com overclock de fábrica, preset Ultra, média ~70,5 fps a 1080p, mistura GI ligada/desligada não identificada). **Continua sem resposta:** fps de **R7 265** em qualquer outro jogo de corrida; Dirt: Showdown do Tom's (só texto); nenhum em jogo do nosso perfil. A **HD 7850** aparece no GRID Autosport da §1.2 e no GRID 2 do Tom's (§1.4); o perfil mínimo continua sem medição em jogo real nosso |
| fps do GRID 2 e do GRID Autosport para GTX 660 e HD 7850 na GPUCheck | **bloqueado** (HTTP 403 a `curl` e a WebFetch, 16/12/2026); o número visto em resumo de busca **não é usado** |
| Lista de recursos ligados por preset (GRID 2, GRID Autosport, F1 2013) | **não encontrada** (§1.3); só a lista de opções, a ordem de custo do port Linux e as capturas do menu no "high" |
| Definição de "1% Time Low" do FRAFS (GamersNexus) | não conferida; o dossiê a trata como aproximação do pior 1%, **hipótese** |
| Resolução e fps de NFS HP, NFS MW, Project CARS e Assetto Corsa em qualquer GPU | não encontrado |
| Número de núcleos da CPU recomendada do GRID 2 | a fonte só diz "i7 ou Bulldozer" |
| Digital Foundry (Eurogamer, bloqueado para o WebFetch) | resumos de busca só como apoio |
| NeoGAF, TechPowerUp, PCGamingWiki (403) | idem |
| Custo em GPU fraca de color grading, bloom, vinheta, SSAO | J00 |
| Notebookcheck mede média, não pior 1% | os fps da §1.1 não validam o critério de pior 1% |

## 5. Licenças das fontes de código consultadas

Registro pedido pelo veredito 1 (D7). Só **fatos e comportamento em palavras** foram aproveitados; nenhum código, identificador, constante ou tabela foi copiado.

| Repositório | Onde é usado | Licença (campo `license` de `gh api repos/<dono>/<nome>`) | O que foi aproveitado |
|---|---|---|---|
| `Gabrick75/fh2-recompiled` | §2 e §3 deste arquivo | **GPL-3.0** | só a existência de um cubemap dinâmico redesenhado por quadro, descrito em palavras (ADR-36) |
| `bozoslav/crabbyengine` (PR #100: <https://github.com/bozoslav/crabbyengine/pull/100>) | `tecnicas-orcamento.md` | Apache-2.0 | a descrição do PR (padrão de dithering de LOD aplicado igual nas três passadas) |
| `Gondola-Bros-Entertainment/anima` (PR #190: <https://github.com/Gondola-Bros-Entertainment/anima/pull/190>) | `tecnicas-orcamento.md` | MIT | números de medição citados na descrição do PR |
| `brycejmurrin/f1-game` (issue #2631: <https://github.com/brycejmurrin/f1-game/issues/2631>) | `tecnicas-orcamento.md` (Monza) | NOASSERTION (sem licença declarada) | só os números de contadores publicados na issue (fatos medidos); nenhum código. Os números estão só no **histórico de edição** da issue (revisão de 03/11/2026 09:10:54 UTC), não no corpo atual (`tecnicas-orcamento.md` §6) |
| `sceneview/sceneview` (`docs/docs/performance.md`: <https://github.com/sceneview/sceneview/blob/main/docs/docs/performance.md>) | `filament-hardware-fraco.md` (§8), `tecnicas-orcamento.md` (§2.1) | Apache-2.0 | só a recomendação, em palavras, de fundir geometria estática e reduzir nós antes de exportar; nenhum código |
| `KhronosGroup/glTF` (issue #1278: <https://github.com/KhronosGroup/glTF/issues/1278>) | `tecnicas-orcamento.md` (§2.1) | NOASSERTION (campo `license` do GitHub devolve "Other", sem identificador SPDX) | só a observação, em palavras, de que concatenar índices funde draws e de que malhas com skinning não fundem; nenhum código |
| `cinnabar-mc/cinnabar` | `hardware-2014.md` (§2, linha da Intel HD 4600) | NOASSERTION ("Other") | só a frase de que o suporte Vulkan do Haswell está incompleto (issue #3252, Mesa 25.2.8); nenhum código |
| `google/filament` (cabeçalhos 1.82.0, RELEASE_NOTES e **um arquivo de código-fonte**, `OpenGLDriver.cpp`) | `filament-hardware-fraco.md`, `tecnicas-orcamento.md` (§2.1), `referencias-visuais.md` (§3: `IndirectLight.h:269`, `View.h`, `Options.h`), `ORCAMENTO.md` (§3.2 `Renderer.h:92`; §4 `RELEASE_NOTES.md:1027`; §7 `LightManager.h`, `Options.h:750-752`, `View.h:667-671`, `RenderableManager.h:406-410`; §8 `View.h:383`, `Options.h:729`, `Options.h:73-77`, `Options.h:100-101` e **`OpenGLDriver.cpp:1104`**; §10 **`IndirectLight.h:269`** e `View.h` nas linhas de pós-processamento) | Apache-2.0 | só o que os cabeçalhos e as notas de versão **afirmam** sobre níveis de recurso, sombras, antisserrilhado, resolução dinâmica e pós-processamento, citado com `arquivo:linha`; **`OpenGLDriver.cpp:1104` é código-fonte, não cabeçalho** (`filament/backend/src/opengl/OpenGLDriver.cpp`, v1.82.0): dele só se aproveita o fato, dito em palavras (comentário em `OpenGLDriver.cpp:1104-1105`, registrado em `filament-hardware-fraco.md` §8), de que o backend GL 4.1 usa um caminho próprio para texturas multiamostra, **sem copiar código**; nenhum código copiado (a biblioteca já é a base do jogo, ADR-34). Conferência de `arquivo:linha` em duas contagens. (1) `grep -o '[A-Za-z_.-]*\.\(h\|cpp\):[0-9-]*' ORCAMENTO.md \| sort -u` devolve **23** entradas: **19** citações em **7** arquivos do Filament (`Renderer.h`, `LightManager.h`, `Options.h`, `View.h`, `RenderableManager.h`, `OpenGLDriver.cpp`, `IndirectLight.h`) e **4** do jogo (`benchmark-measure.cpp:48-50`, `benchmark-measure.cpp:151`, `benchmark.cpp:65` e `render-engine.cpp:472`; as três últimas entraram depois, com a ressalva D-M4 da iteração 6 e a linha do B-03 em `ORCAMENTO.md` "Lacunas", de `38fc7e8`; antes eram 20); esse `grep` **não pega** `RELEASE_NOTES.md`, que não termina em `.h` nem `.cpp`. (2) `RELEASE_NOTES.md:1027` é conferido à parte; com ele, são **20** citações distintas do Filament em **8** arquivos de `google/filament`, todos nomeados nesta linha |

Conferência feita em 16/12/2026 com `gh api repos/<dono>/<nome> --jq '[.full_name,.license.spdx_id,.license.name]'` para os oito repositórios da tabela. **Aviso:** `bozoslav/crabbyengine` agora redireciona para `ponkoengine/ponko` (Apache-2.0, mesma licença); o PR #100 está citado com o endereço antigo, que o GitHub ainda redireciona. Sem licença declarada (NOASSERTION), nada além de fatos curtos foi aproveitado.
