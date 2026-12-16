# Referências visuais (J01 · §4)

Onda J01 · 16/12/2026 · Pesquisador · iteração 3. Regra GPL (ADR-36): aqui só há **comportamento descrito em palavras** de jogos comerciais e abertos. Nenhum código, identificador, nome de parâmetro, constante ou valor foi copiado de projetos GPL. A licença de cada fonte de código consultada está no registro da §5. Número sem fonte está marcado **hipótese**, **não encontrado** ou **não pesquisado**.

## Resposta curta

- O perfil mínimo do jogo (GTX 660 / HD 7850, 2012–2014) é **compatível** com a GPU recomendada do Project CARS (2015), mas não é igual a ela: a Steam cita famílias inteiras ("GT600 series, AMD Radeon HD7000 series"), não um modelo (§1, leitura 1). Também é igual ou mais novo que a GPU recomendada de Need for Speed Most Wanted (2012).
- **Resolução e fps** de jogos de corrida de época foram achados só em parte. Notebookcheck (§1.1): GTX 750 Ti e HD 4600 em GRID 2, GRID Autosport e F1 2013 (médias do benchmark interno, não pior 1%). GamersNexus (§1.2): **HD 7850 1 GB** e GTX 750 Ti no GRID Autosport a 1080p, com média, "1% low" e mínimo (números lidos de gráficos em imagem). **GTX 660**: só um ponto, **Dirt: Showdown** (corrida) numa GTX 660 **com overclock de fábrica**, preset Ultra, média ~70,5 fps a 1920×1080 (Legit Reviews, §1.1, "Dirt: Showdown"). **R7 265: não encontrado** em nenhuma fonte lida.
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

PC Perspective, GTX 750 Ti review (<https://pcper.com/2014/02/nvidia-geforce-gtx-750-ti-review-maxwell-architecture-debuts-at-150/7/>): no GRID 2 ultra a 1080p, a R7 260X e a 750 Ti ficam "essentially tied"; os números estão só em gráficos, não no texto.

**Não encontrado** (buscado em Notebookcheck, PC Perspective, Tom's Hardware, PC Gamer, GPUCheck, PassMark, TechPowerUp, TechSpot, Guru3D, Hardware Canucks e GamersNexus): fps de **R7 265** em qualquer jogo de corrida; de **GTX 660** em qualquer jogo de corrida **exceto** o Dirt: Showdown abaixo; e de **HD 7850** em qualquer jogo de corrida **exceto** o GRID Autosport da §1.2. As páginas de GRID 2, GRID Autosport e F1 2013 da Notebookcheck não listam GTX 660 nem HD 7850 (as linhas mais próximas são GTX 660 Ti e GTX 660M no F1 2013, que **não** são as mesmas placas). Tom's Hardware e PC Gamer devolveram só a navegação do site. A GPUCheck respondeu HTTP 403 a `curl` e a WebFetch nas três páginas do GRID 2 (16/12/2026); um resumo de busca citou 51,8 fps (HD 7850) e 51,3 fps (GTX 660) no GRID 2 ultra a 1080p, mas essa página **não foi lida**, o método (medido ou estimado) é desconhecido e **o número não é usado** neste dossiê. Buscas por "GRID 2 performance test" em TechPowerUp, TechSpot, Guru3D e Hardware Canucks devolveram só análises gerais das duas placas, sem GRID 2.

**Dirt: Showdown, GTX 660 (achado desta iteração, 16/12/2026).** Legit Reviews, 13/09/2012, página 7 ("Dirt: Showdown"; lida por `curl`, HTTP 200): benchmark interno do jogo no preset **Ultra**; EVGA GTX 660 SC **70,6 fps** e MSI GTX 660 OC **70,5 fps** a 1920×1080 (o texto da própria fonte escreve "1920×1024" para a EVGA, erro de digitação dela; a MSI está como 1920×1080), e 88,3 / 88,4 fps a 1280×1024. URL: <https://www.legitreviews.com/nvidia-geforce-gtx-660-video-card-review-w-msi-and-evga_2023/7>. **Limites que impedem de usar o número como piso do jogo:** (a) as duas placas são **de fábrica com overclock** (SC e OC), não a GTX 660 de referência; (b) a página diz que o jogo foi rodado "com e sem" Global Illumination e Advanced Lighting, que, nas palavras da página, têm "massive performance penalties" (penalidade de desempenho enorme), mas **não diz a qual dos dois casos pertence cada número**; (c) é **média**, não 1 % low nem mínimo; (d) o preset é o mais pesado, não o mínimo; (e) o Dirt: Showdown não é o jogo de corrida do nosso perfil, é só um exemplo de época do mesmo gênero e do mesmo estúdio de GRID. Uma busca citou ainda que a GTX 660 ficou 22 % abaixo da HD 7850 no Showdown (TechSpot, <https://www.techspot.com/review/572-nvidia-geforce-gtx-660/page7.html>), mas a página respondeu **HTTP 403** a `curl` e **só o resumo de busca foi visto**: **não usado**. Nenhum número de F1 2012 foi achado (o resumo de busca da TweakTown fala em desempenho "forte" sem fps; página **não lida**).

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
| fps de **GTX 660 e R7 265** em jogos de corrida | **R7 265: não encontrado**. **GTX 660:** só o Dirt: Showdown da §1.1 (placa com overclock de fábrica, preset Ultra, média ~70,5 fps a 1080p, mistura GI ligada/desligada não identificada); nenhum em jogo do nosso perfil (lista de fontes buscadas na §1.1). A **HD 7850** só aparece no GRID Autosport da §1.2 (leitura de gráfico em imagem, 1080p, CPU a 4,4 GHz); o perfil mínimo continua sem medição em jogo real nosso |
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
| `google/filament` (cabeçalhos 1.82.0, RELEASE_NOTES) | `filament-hardware-fraco.md`, `tecnicas-orcamento.md` (§2.1) | Apache-2.0 | só o que os cabeçalhos e as notas de versão **afirmam** sobre níveis de recurso, sombras e antisserrilhado, citado com `arquivo:linha`; nenhum código copiado (a biblioteca já é a base do jogo, ADR-34) |

Conferência feita em 16/12/2026 com `gh api repos/<dono>/<nome> --jq '[.full_name,.license.spdx_id,.license.name]'` para os oito repositórios da tabela. **Aviso:** `bozoslav/crabbyengine` agora redireciona para `ponkoengine/ponko` (Apache-2.0, mesma licença); o PR #100 está citado com o endereço antigo, que o GitHub ainda redireciona. Sem licença declarada (NOASSERTION), nada além de fatos curtos foi aproveitado.
