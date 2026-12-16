# Referências visuais (J01 · §4)

Onda J01 · 16/12/2026 · Pesquisador · iteração 2. Regra GPL (ADR-36): aqui só há **comportamento descrito em palavras** de jogos comerciais e abertos. Nenhum código, identificador, nome de parâmetro, constante ou valor foi copiado de projetos GPL. A licença de cada fonte de código consultada está no registro da §5. Número sem fonte está marcado **hipótese**, **não encontrado** ou **não pesquisado**.

## Resposta curta

- O perfil mínimo do jogo (GTX 660 / HD 7850, 2012–2014) é **compatível** com a GPU recomendada do Project CARS (2015), mas não é igual a ela: a Steam cita famílias inteiras ("GT600 series, AMD Radeon HD7000 series"), não um modelo (§1, leitura 1). Também é igual ou mais novo que a GPU recomendada de Need for Speed Most Wanted (2012).
- **Resolução e fps** de jogos de corrida de época foram achados só em parte (§1.1): GTX 750 Ti e HD 4600 em GRID 2 e GRID Autosport (médias de benchmark interno, não pior 1%). GTX 660, HD 7850 e R7 265: **não encontrado**.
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
| GRID 2 | ultra, 1920×1080, 4×MSAA | 54,1 | 12,5 | idem |
| GRID Autosport | baixo, 1024×768 | 262,4 | 89,65 | <https://www.notebookcheck.net/GRID-Autosport-Benchmarked.120113.0.html> |
| GRID Autosport | médio, 1366×768 | 153,6 | 32,3 | idem |
| GRID Autosport | alto, 1920×1080 | 100,1 | 17,2 | idem |
| GRID Autosport | ultra, 1920×1080, 4×MSAA | 52,6 | 12,5 | idem (o 12,5 repete o do GRID 2 ultra; pode ser piso da tabela, **hipótese**) |
| F1 2013 | quatro presets (resolução por preset não registrada nesta iteração) | sem dado | 50 / 31 / 25 / 13 | <https://www.notebookcheck.net/F1-2013-Benchmarked.103722.0.html> |

Leitura (cada passo com o cálculo): 2 073 600 ÷ 921 600 = 2,25 (pixels de 1080p sobre 720p); a 750 Ti a 1080p ultra com 4×MSAA tem média 54,1 e 52,6 fps nos dois GRID, ou seja, em jogos de 2013–2014 ela segura ≈ 60 fps de média em 1080p com MSAA, mas **média**, e os jogos não são este. A HD 4600 chega a ≈ 30 fps (29,8 e 32,3) em 1366×768 médio nos dois GRID; isso torna **plausível**, não demonstrado, o perfil integrado "720p30" para um jogo de 2013; para o jogo deste projeto, só a J00 mede.

PC Perspective, GTX 750 Ti review (<https://pcper.com/2014/02/nvidia-geforce-gtx-750-ti-review-maxwell-architecture-debuts-at-150/7/>): no GRID 2 ultra a 1080p, a R7 260X e a 750 Ti ficam "essentially tied"; os números estão só em gráficos, não no texto.

**Não encontrado** (buscado em Notebookcheck, PC Perspective, Tom's Hardware, PC Gamer, GPUCheck, PassMark): fps de **GTX 660, HD 7850 e R7 265** em qualquer jogo de corrida. Tom's Hardware e PC Gamer devolveram só a navegação do site.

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
| fps de GTX 660, HD 7850 e R7 265 em jogos de corrida | **não encontrado** (fontes buscadas na §1.1); o perfil mínimo continua sem medição em jogo real |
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
| `brycejmurrin/f1-game` (issue #2631: <https://github.com/brycejmurrin/f1-game/issues/2631>) | `tecnicas-orcamento.md` (Monza) | NOASSERTION (sem licença declarada) | só os números de contadores publicados na issue (fatos medidos); nenhum código |
