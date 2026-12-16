# Referências visuais (J01 · §4)

Onda J01 · 16/12/2026 · Pesquisador. Regra GPL (ADR-36): aqui só há **comportamento descrito em palavras** de jogos comerciais e abertos. Sem código, tabelas de constantes ou valores copiados de projetos GPL. Número sem fonte está marcado **hipótese** ou **não pesquisado**.

## Resposta curta

- O perfil mínimo do jogo (GTX 660 / HD 7850, 2012–2014) é **a GPU recomendada** do Project CARS (2015) e é igual ou mais novo que a GPU recomendada de Need for Speed Most Wanted (2012). Ou seja: jogos de corrida dessa época rodavam nessa classe de hardware.
- **Resolução e fps desses jogos não foram pesquisados** (as fontes achadas só trazem requisitos de sistema). As colunas estão marcadas "não pesquisado".
- Sensação de "topo" com pouco custo vem de **iluminação assada**, **IBL**, **color grading** e **reflexos baratos**. Cada um está mapeado ao recurso do Filament (arquivo:linha) no fim.

## 1. Requisitos publicados de corridas de 2010–2015

| Jogo | Ano | GPU mínima | CPU / RAM mínimas | GPU / CPU recomendadas | Resolução e fps | Fonte |
|---|---|---|---|---|---|---|
| Need for Speed: Hot Pursuit | 2010 | 256 MB, DX9 SM 3.0 (X1950 / HD 2400 / GeForce 7) | Core 2 Duo 1,8 GHz | não registrado | não pesquisado | requisitos publicados do jogo (URL específica não registrada; reconferir). PCGamingWiki: <https://www.pcgamingwiki.com/wiki/Need_for_Speed:_Hot_Pursuit> |
| Need for Speed: Most Wanted | 2012 | 8800 GT / HD 3870 512 MB | não registrado | GTX 560 / HD 6950 1 GB, quad-core, 4 GB | não pesquisado | <https://www.neoseeker.com/news/19477-need-for-speed-most-wanted-pc-system-requirements-revealed/> |
| GRID 2 | 2013 | Intel HD 3000 / HD 2600 / GeForce 8600 | Core 2 Duo 2,4 GHz, 2 GB | Intel 5200 / HD 6000 / GTX 500 1 GB, i7 ou Bulldozer, 4 GB | não pesquisado | <https://help.steampowered.com/en/wizard/HelpWithGameTechnicalIssue?appid=44350> |
| Project CARS | 2015 | GTX 260 / HD 5770 | Q8400 / Phenom II X4 940, 4 GB | **GT 600 / HD 7000 (DX11)**, i7 3700 / FX-8350, 8 GB | não pesquisado | mesma página da Steam, `appid=234630` |
| Assetto Corsa | 2014 | DX10.1 (HD 6450 / GT 460) | Athlon X2 2,8 GHz ou Core 2 Duo 2,4 GHz, 2 GB | R9 290X / GTX 970 (DX11), 6 núcleos AMD ou quad Intel, 6 GB | não pesquisado | <https://store.steampowered.com/app/244210/Assetto_Corsa/> |
| Trackmania 2 Stadium | 2013 | 256 MB, PS 2.0 / Intel HD 2000 | não registrado | não registrado | não pesquisado | Steam; um fórum diz que seus lightmaps são "só sombras" (**fraca**) |

Leituras diretas:

- O **Project CARS** pede como recomendada a geração "GT 600 / HD 7000". A GTX 660 é GT 600 e a HD 7850 é HD 7000 (`hardware-2014.md` §1). O perfil mínimo do jogo é, portanto, o **alvo recomendado** de um simulador exigente de 2015.
- Em 2013, o **GRID 2** aceitava como mínimo uma Intel HD 3000, mais fraca que a HD 4600 (`hardware-2014.md`). A HD 4600 é a GPU do perfil integrado deste jogo.
- Os quatro jogos pedem **CPU de 2 a 4 núcleos**; o perfil mínimo (4 núcleos de 2012) está na faixa recomendada de 2012–2015.

## 2. O que as fontes dizem sobre desempenho e recursos (em palavras)

| Jogo | Comportamento descrito | Fonte | Confiança |
|---|---|---|---|
| Need for Speed: Hot Pursuit (2010) | Entrevista da Digital Foundry com a Criterion: com Core 2 Duo + GeForce 8800 GT, o *Burnout Paradise* roda em 1080p60; em PCs fracos o gargalo pode ser a CPU mais do que a GPU; o motor roda a 60 Hz. PCGamingWiki: a carga se concentra no primeiro núcleo da CPU | repost da entrevista no NeoGAF (<https://www.neogaf.com/threads/tech-interview-with-criterion-on-need-for-speed-hot-pursuit.402695/>, deu 403; **via resumo de busca**) | média-baixa |
| Forza Motorsport 4 (2011, Xbox 360) | Projeção dos faróis com sombras é pesada; corrida noturna a 60 fps exige compromisso; chuva foi cortada para manter a fidelidade. Sem contagem de polígonos | Prima Games (<https://primagames.com/news/tech-analysis-forza-motorsport-4-1411180>) | média |
| Forza Horizon 2 (2014) | A versão Xbox One tem luzes dinâmicas, feita pela Playground. Um projeto de fãs relata até 6 faces de cubemap redesenhadas por quadro (`EnvMapFrequencyScale` de 1 a 6). A análise "making of" da Digital Foundry (Forward+ com MSAA) **não abriu** | Wikipedia; PR #60/#69 do repositório `Gabrick75/fh2-recompiled` (**fonte de fã, peso baixo**) | baixa |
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
| Cubemap dinâmico por quadro | reflexo do cenário no carro | **não verificado** no Filament; o único relato é uma fonte de fã (FH2, 6 faces por quadro) | não | **lacuna**: alternativa é IBL fixo por pista |
| Projeção dos faróis com sombra | noite | custo "pesado" no Forza 4 (Prima Games) | não | fora do preset baixo (hipótese) |

Regras para decidir o que entra no baixo:

1. Entra o que é custo de **textura ou de uma passada de tela cheia barata**: IBL, color grading, vinheta, neblina.
2. Fica fora o que dobra o custo por pixel dos materiais (clearcoat nos carros, `Material` com transmissão) ou exige passada extra de tela (SSAO, SSR, bloom).
3. O que a J00 provar barato no perfil emulado sobe de preset.

## 4. Lacunas

| Lacuna | Efeito |
|---|---|
| Resolução e fps de NFS HP, NFS MW, GRID 2, Project CARS no hardware mínimo | colunas "não pesquisado" |
| URL de requisitos do NFS Hot Pursuit | reconferir antes de citar |
| Digital Foundry (Eurogamer, bloqueado para o WebFetch) | resumos de busca só como apoio |
| NeoGAF, TechPowerUp (403) | idem |
| Custo em GPU fraca de color grading, bloom, vinheta, SSAO | J00 |
