# RELATORIO — J01 Pesquisa, iteração 2

Escrito pelo pesquisador (Sonnet 5.5, subagente). Não há código nesta onda. Tudo que consta como "medido" abaixo é leitura de fonte externa ou aritmética sobre ela; **nada foi medido no jogo** (o `--benchmark` é da J00).

## 1. Base e HEAD

- HEAD no início e no fim desta iteração: `1cb09b7` ("gauntlet(onda-01.1): dossiê de customização…"). O veredito avaliado é o `VEREDITO-1.md` (nota 6,3).
- Escrevi só em `docs/research/jogo/` e neste arquivo. **Não fiz commit.** As modificações já presentes no repositório fora dessas pastas (`rust-game-kit/`, `AGENTS.md`, `ROADMAP.md` e outras) não são minhas e não foram tocadas.

## 2. Comandos executados (saída real resumida)

| Comando ou consulta | Resultado |
|---|---|
| `grep -n` nos headers de `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/filament/` | `View.h:345` (texto de `setSampleCount`: "post-processing is disabled at FL0"), `View.h:456` (MSAA, mesmo aviso), `View.h:323` (`setTighterShadowCasterCullingEnabled`; `View.h:315` é só comentário), `View.h:374` ("Enabled by default", FXAA), `View.h:667-671` (restrição do VSM), `LightManager.h:276` (`cascadeSplitPositions`), `:392-394` (`elvsm` dobra a memória), `:400` (campo `elvsm`), `RenderableManager.h:406-410` (texto do VSM em `castShadows`), `:412`, `:417`, `Renderer.h:155`, `Options.h:95-105` |
| `gh api -H "Accept: application/vnd.github.raw" repos/google/filament/contents/RELEASE_NOTES.md?ref=v1.82.0` | 2051 linhas; linha 1021 = "## v1.23.2"; linha 1027 = "- engine: Merge identical backend `RenderPrimitives` together." |
| `matinfo game/build/materials/lit-textured.filamat` | GLSL, Vulkan e Metal: #0 a #35 por backend = 18 mobile + 18 desktop (versão 82) |
| `gh api repos/Gabrick75/fh2-recompiled` / `bozoslav/crabbyengine` / `Gondola-Bros-Entertainment/anima` / `brycejmurrin/f1-game` | licenças: GPL-3.0 / Apache-2.0 / MIT / NOASSERTION (sem licença declarada) |
| WebFetch Wikipedia "GeForce 700 series" | GTX 750 Ti com 1024, 2048 e 4096 MB |
| WebFetch Wikipedia "Radeon HD 7000 series", Geeks3D, Gentoo Wiki | OpenGL 4.6 na GCN 1.0: Windows (Adrenalin 18.4.1) e Linux (Mesa radeonsi ≥ 20.0.0). A Wikipedia traz Vulkan 1.1 e 1.2 para a mesma família: contradição **não resolvida** |
| WebFetch página 18369 da Intel (HD 4600) | arquivo `win64_15.40.5171.exe`; a lista de produtos da página cita 4200/4400/5000 e **não** 4600. Um post de comunidade cita 15.40.7.64.4279: divergente, tratado como hipótese |
| WebFetch Notebookcheck (GRID 2, GRID Autosport, F1 2013) | tabela com 750 Ti e HD 4600 (números em `referencias-visuais.md` §1.1) |
| WebFetch Steam `appid=47870` e `gamesystemrequirements.com` | NFS Hot Pursuit: CPU 2,0 GHz na Steam e 1,8 GHz no outro site (divergência); sem nível recomendado |
| WebFetch PCGamingWiki, Tom's Hardware, PC Gamer, Digital Foundry, TechPowerUp, NeoGAF | HTTP 403 ou só navegação do site; não usados como fonte |
| `gh api repos/brycejmurrin/f1-game/issues/2631` | issue com os contadores de Monza (153–165 draws; 255 827–342 723 triângulos) |
| Aritmética (calculadora de shell): 14,0÷7,3 = 1,92; 14,0÷6,9 = 2,03; 14,0÷6,6 = 2,12; 14,0÷9,2 = 1,52; 14,0÷2,3 = 6,09; 2,3×7,3 = 16,8; 2,3×9,2 = 21,2; 12 740÷1 388,8 = 9,17; 2 073 600÷921 600 = 2,25 | usados nos limites de `ORCAMENTO.md` §3.2 e §1.1 |
| `grep -rn "EnvMapFrequencyScale\|de 1 a 6\|PR #60\|PR #69" docs/research/jogo` | **nenhuma ocorrência** |
| `grep -n "2,3 ms" ORCAMENTO.md hardware-2014.md` | só 2 ocorrências, ambas na frase que **registra o erro** (`ORCAMENTO.md:8` e `:79`); nenhuma como limite |
| `git status --short docs/research/jogo docs/gauntlet/jogo` | 5 arquivos do dossiê modificados; este relatório novo |

## 3. Defeitos do veredito anterior

| ID | Situação | Evidência |
|---|---|---|
| D1 (grave) | **corrigido** | `ORCAMENTO.md:8`: limite na 3060 para o baixo **≤ 1,5 ms** (14,0 ÷ 9,2 = 1,52); 1,5–1,9 só vale se o Time Spy for a razão certa (14,0 ÷ 7,3 = 1,92); acima de 1,9 reprova nos cenários medidos; acima de 6,1 (14,0 ÷ 2,3) reprova até a hipótese leniente. `:67` (tabela §3.2), `:79` ("Erro da versão anterior (corrigido)": 2,3 × 7,3 = 16,8 e 2,3 × 9,2 = 21,2), `:195` (§11 item 3), a tabela de calibração da §14 e `:204` (§12). Cada passa/não passa traz o cálculo |
| D2 | **corrigido em parte** | `referencias-visuais.md:28` (§1.1): fps de 750 Ti e HD 4600 em GRID 2 e GRID Autosport (Notebookcheck, com preset, resolução e URL por linha) e F1 2013 só na HD 4600. **Não corrigido:** GTX 660, HD 7850, R7 265 e os demais jogos da tabela §1 ficaram "não encontrado", com as fontes buscadas listadas na §1.1. Os números são médias de benchmark interno, não pior 1% (dito no arquivo) |
| D3 | **corrigido** | `hardware-2014.md:8` (Resposta curta: 3060 é 6,6× a 7,3× mais rápida no Time Spy e 6,8× a 9,2× no FP32), `:90-99` (H1 reescrita; "o 1/6 antigo era otimista, não pessimista"; tabela de cenários) e `ORCAMENTO.md` §2 (linha de H1) |
| D4 | **corrigido em parte** | VRAM da 750 Ti: `hardware-2014.md:23` e `:110` (1, 2 ou 4 GB; Wikipedia). OpenGL da GCN 1.0: `:52` e `:111` (4.6 no Windows e no Linux). Driver Intel: `:53` e `:112` (ramo 15.40; versão exata divergente entre as duas fontes, marcada hipótese). **Não resolvido:** Vulkan 1.1 × 1.2 da GCN 1.0 no Windows (a fonte se contradiz) |
| D5 | **corrigido** | `ORCAMENTO.md:111`: "O Filament funde **primitivas idênticas**", com `RELEASE_NOTES.md:1027` (seção v1.23.2, linha 1021, tag v1.82.0); alinhado a `tecnicas-orcamento.md` |
| D6 | **corrigido** | `filament-hardware-fraco.md:73` (todo participante precisa ser receptor **e** projetor; `View.h:667-671`, `RenderableManager.h:406-410`; `elvsm` dobra a memória, `LightManager.h:392-395`; o texto admite que a frase anterior dizia o contrário) e `ORCAMENTO.md:152` (motivos do VSM reescritos) |
| D7 | **corrigido** | `grep` sem ocorrência de `EnvMapFrequencyScale`, "de 1 a 6" ou "PR #60/#69". `referencias-visuais.md:3` (regra GPL reescrita), `:56` e `:73` (só comportamento em palavras) e `:94` (§5, registro de licenças: `fh2-recompiled` GPL-3.0, `crabbyengine` Apache-2.0, `anima` MIT, `f1-game` NOASSERTION). Licenças conferidas por `gh api` |
| D8 | **corrigido** | `filament-hardware-fraco.md:32` (`View.h:345-347` e `View.h:456-458`, lidos nos headers) |
| D9 | **corrigido** | `filament-hardware-fraco.md:46` (`View.h:323`) e a linha do `cascadeSplitPositions` com `LightManager.h:276` |
| D10 | **corrigido** | `filament-hardware-fraco.md:148` (Metal: 18 por perfil, 36 no arquivo, conferido com `matinfo`) |
| D11 | **corrigido** | `ORCAMENTO.md:101` e `:107-109`: o 595 da fórmula é arredondado para 600 de forma declarada (e 2 550 → 2 500; médio 850); a soma do médio passa a usar 10 carros a distância e dá 830 ≤ 850, igual à tabela de triângulos |
| D12 | **corrigido** | `ORCAMENTO.md:150`: "≈ 48 MB (até 192 MB)" = 3 cascatas × 4096² × 4 B |
| D13 | **corrigido** | `referencias-visuais.md:26` (leitura 3: seis jogos na tabela; Assetto Corsa recomenda 6 núcleos AMD) e as leituras 1 e 2 que qualificam "GT600 series, AMD Radeon HD7000 series" como famílias; a Resposta curta passa de "é a GPU recomendada" a "é compatível" |
| D14 | **corrigido em parte** | URLs e licença em `tecnicas-orcamento.md:63` (crabbyengine PR #100), `:86` (anima PR #190; ambiente Apple M2 Debug, resolução não informada), `:103` (Monza → issue #2631 do `brycejmurrin/f1-game`; contadores amostrados, sem GPU) e `:109` (conclusão rebaixada: não traz tempo de quadro); NFS Hot Pursuit em `referencias-visuais.md:15` (Steam e `gamesystemrequirements.com`; a divergência de CPU está registrada). Meta 1080p60: `ORCAMENTO.md:23` (§1.1) dá orçamento derivado (≤ 1,5 ms, ≤ 1,9 só no Time Spy; conteúdo ≤ 0,67 ms a 720p se 100 % do custo for por pixel). **Não corrigido:** `docs/gauntlet/jogo/README.md:63` continua sem URLs para suas fontes; está fora da minha área de escrita e é do mantenedor |

## 4. Tabela de desempenho

Não há medição. Limites do preset **baixo** (750 Ti / HD 7850, 1280×720, 60 fps) revistos nesta iteração, de `ORCAMENTO.md` §3.2 (`:67`):

| Item | Limite no alvo | Equivalente na RTX 3060 | Base do cálculo | Situação |
|---|---|---|---|---|
| GPU, pior caso FP32 (limite adotado) | ≤ 14,0 ms | **≤ 1,5 ms** | 14,0 ÷ 9,2 = 1,52 | hipótese H1 (razão de FP32 da 750 Ti, 12 740 ÷ 1 388,8 = 9,17) |
| GPU, Time Spy da GTX 660 | ≤ 14,0 ms | ≤ 1,9 ms | 14,0 ÷ 7,3 = 1,92 | TopCPU, dez/2026; 3060 = 8 754, GTX 660 = 1 194 |
| GPU, leniente | ≤ 14,0 ms | ≤ 6,1 ms | 14,0 ÷ 2,3 = 6,09 | fontes secundárias de jogos (2,3× a 4,1×), por resumo de busca |
| CPU | ≤ 8,5 ms | — | sim 3,0 + sessão 1,0 + render 3,5 + UI 1,0 | hipóteses H2 e H4; **H2 (CPU 2× mais rápida) segue sem fonte** |
| Draw calls | ≤ 600 | — | fórmula 595, arredondado e declarado | hipótese H3 (5 µs por draw) |
| Meta estendida 1080p60 | ≤ 14,0 ms | ≤ 1,5 ms a 1080p | 2 073 600 ÷ 921 600 = 2,25; conteúdo ≤ 0,67 ms a 720p | derivado, não medido |

## 5. Capturas

Não se aplica (onda de pesquisa).

## 6. Números marcados como medido × hipótese

- **Lido de fonte externa (não medido por mim):** Time Spy do TopCPU (3060, 750 Ti, HD 7850, GTX 660, HD 4600); fps do Notebookcheck (§1.1 de `referencias-visuais.md`); VRAM da 750 Ti (Wikipedia); nível de OpenGL da GCN 1.0; contagem de shaders do `matinfo`; linhas dos headers do Filament 1.82.0.
- **Aritmética própria:** todos os limites equivalentes na 3060, os 595 draws, 830, 192 MB e 2,25×.
- **Hipótese:** H1 como escolha de projeto (pior caso 9,2×); H2 (CPU 2×; sem fonte); H3 (5 µs por draw); H4 (CPU e GPU em pipeline); custo do ubershader, do pós-processamento e do clearcoat em GPU fraca; versão exata do driver Intel; variante (notebook ou desktop) da HD 4600 do Notebookcheck; variante de 1 GB da 750 Ti.
- Contagem de "hipótese" por arquivo (`grep -ci`): `filament-hardware-fraco.md` 7, `hardware-2014.md` 13, `ORCAMENTO.md` 50, `referencias-visuais.md` 7, `tecnicas-orcamento.md` 10. Linhas com URL (`grep -c http`): 5, 8, 1, 13 e 13. O `ORCAMENTO.md` continua remetendo às fontes dos outros quatro arquivos.

## 7. O que não foi verificado e por quê

- **fps de GTX 660, HD 7850 e R7 265** em jogo de corrida: não encontrado (Notebookcheck é de notebooks; PC Perspective só tem gráficos; Tom's Hardware, PC Gamer, GPUCheck e PassMark não devolveram dado utilizável).
- **Vulkan da GCN 1.0 no Windows** (1.1 ou 1.2): a Wikipedia se contradiz e não achei segunda fonte.
- **Versão exata do último driver Intel para a HD 4600:** a página 18369 da Intel não lista o 4600; só o ramo 15.40 está sustentado.
- **H2:** a velocidade da CPU de desenvolvimento frente à de 2012 não foi pesquisada nesta iteração (o veredito não a incluiu na lista de trabalho).
- **Faixa exata de modelos de "GT600 series" e "HD7000 series":** só qualifiquei a leitura; não reconferi as famílias.
- **Resolução por preset do F1 2013** (Notebookcheck): não registrada.
- **Fontes bloqueadas (403):** PCGamingWiki, Digital Foundry/Eurogamer, TechPowerUp, NeoGAF. As afirmações que dependiam delas continuam "via resumo de busca" e de baixa confiança.
- **`docs/gauntlet/jogo/README.md:63`:** fora da minha área; fica para o mantenedor.
- **Risco principal:** o limite de ≤ 1,5 ms na 3060 depende de H1 (razão FP32 da 750 Ti); se a razão real em jogo for outra, o limite muda. Só a J00 (medição na GPU emulada) fecha isso.

## 8. Arquivos tocados nesta iteração

- `docs/research/jogo/hardware-2014.md`
- `docs/research/jogo/filament-hardware-fraco.md`
- `docs/research/jogo/tecnicas-orcamento.md`
- `docs/research/jogo/referencias-visuais.md`
- `docs/research/jogo/ORCAMENTO.md`
- `docs/gauntlet/jogo/ondas/J01-pesquisa/RELATORIO-2.md` (este arquivo, novo)
