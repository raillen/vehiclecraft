# Veredito — Onda J01, iteração 1
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-16 · Commit avaliado: 203e4b1

Escopo avaliado: `git diff da9ff84..203e4b1`. São 6 arquivos, todos de documentação: os 5 do dossiê em `docs/research/jogo/` e o `RELATORIO-1.md`. Conferido com `git diff --name-only da9ff84..203e4b1` e com `git diff --stat da9ff84..203e4b1 -- game/ src/ scripts/ package.json`, que sai vazio.

## Portões

Decisão sobre os portões de código. O diff da J01 não toca `game/`, `src/`, `scripts/` nem dependências. Os portões que medem código (verify.sh, determinismo, aceites, benchmark, capturas, normas lang-cpp e sentinelas) dariam em 203e4b1 exatamente o resultado da base da9ff84. Esse resultado não depende do que a J01 entregou.

Rodar agora na árvore de trabalho também não serviria. A árvore tem trabalho da J00 sem commit (`?? game/source/settings/`, `?? game/tests/visual-settings.test.cpp`) e builds rodando (load average 11,48 às 15:02 e 15,60 às 15:04). O resultado mediria a J00 pela metade e ainda competiria com o build dela. Por isso esses portões ficam **não se aplica**. Os portões que valem para uma onda sem código foram conferidos.

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde | não se aplica: onda sem código | o diff não toca `game/` (comando acima); a árvore atual tem a J00 em andamento |
| Determinismo bit a bit e 9 aceites | não se aplica: onda sem código | idem |
| Benchmark do perfil mínimo em Release, p99 sem piorar mais de 3% | não se aplica: `--benchmark` ainda não existe (entra na J00) | PLANO da J00; `ORCAMENTO.md:200` |
| Capturas da matriz e `compare-race-hud.py` | não se aplica: onda sem código | — |
| lang-cpp: nenhuma construção proibida | não se aplica: o diff não tem C++ | `git diff --name-only` |
| Nenhuma dependência sem ADR | **verde** | o diff não adiciona dependência |
| Nenhuma afirmação sem evidência no RELATORIO | **verde** | reproduzi `wc -l` (105/226/120/68/204, total 723), `grep -ci hipótese` (12/7/10/5/49) e `grep -c http` (6/5/10/6/0): batem com o RELATORIO §2. As 47–64 mil faces, as 115–156 primitivas e os 53–59 materiais também batem (recontagem própria, abaixo) |
| Sem regressão nas sentinelas | não se aplica: onda sem código | — |

Teto de portão: 10 (nenhum portão aplicável falhou).

## Desempenho

Não se aplica: onda sem código. Nada foi medido no jogo e o `--benchmark` só existe depois da J00. O dossiê não traz nenhum número de quadro apresentado como medido. Conferido em `filament-hardware-fraco.md:190` e `ORCAMENTO.md:9` e `:200`.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms | draws | tris | MB textura | Base | Δ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | — | — | — | — | — | — | — |

## Notas por critério

O PLANO limita a avaliação a dois critérios: o **2** (só "limites com fonte") e o **12**. Os pesos são renormalizados para 8 e 5.

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 2 | Orçamento de render (limites com fonte) | 6 | `ORCAMENTO.md` cobre os três presets e todas as linhas pedidas. As somas de triângulos fecham (324 mil / 600 mil / 1,5 mi), o CPU fecha em 8,5 / 10 / 11 ms e cada linha está marcada com origem ou "hipótese". **Mas** a regra de aprovação do proxy de GPU está errada (D1). O limite de 2,3 ms na 3060 não passa "em qualquer cenário de H1": com o 1/7,3 do próprio documento o limite seria 1,9 ms. A faixa de H1 deixa de fora a razão de FP32 que o próprio dossiê lista (D3). A justificativa do atlas atribui ao Filament uma fusão "por mesmo Material" que a fonte não diz (D5). E o VSM é descartado com um motivo invertido (D6). | `ORCAMENTO.md:49-51`, `:192`, `:26`, `:81`, `:122`; `hardware-2014.md:88-90` |
| 12 | Documentação e retomada | 7 | O dossiê é retomável: resposta curta por arquivo, tabelas de lacuna com o dono de cada uma, comandos de reprodução (`matinfo` e `curl` do backend GL) e campos de medição idênticos aos do PLANO da J00 (`quadro_ms`, `cpu_ms.render_submissao`, `passes_sombra`, `textura_mb`, `instancias_material`). As citações de header que conferi estão certas, com desvios de linha. Perde nota por perguntas do PLANO sem resposta (D2, D4), uma constante de projeto GPL-3.0 no texto que afirma não ter nenhuma (D7) e citações e números menores errados (D8 a D14). | `filament-hardware-fraco.md:192-202`; `docs/gauntlet/jogo/ondas/J00-infraestrutura/PLANO.md:46-53`; `referencias-visuais.md:128`, `:154` |

Média ponderada: (8×6 + 5×7) ÷ 13 = 6,38 · Teto pior critério: 7 · Teto defeitos: 7 (há grave) · Teto portão: 10 · **Nota final: 6,3**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| D1 | **grave** | `ORCAMENTO.md:51` e `:192` (§3.2 e §14) | O documento afirma que "medir ≤ 2,3 ms na 3060 passa em qualquer cenário de H1", e a calibração diz "≤ 2,3 → o baixo está dentro do orçamento". É falso pela faixa do próprio documento. Com 1/7,3, o limite equivalente é 14,0 ÷ 7,3 = **1,92 ms**. Com a razão de FP32 da GTX 750 Ti, eleita pior caso (`ORCAMENTO.md:20`, 12 740 ÷ 1 388,8 = 9,2×), o limite é **1,52 ms**. Nesses cenários, 2,3 ms na 3060 viram 16,8 ms e 21 ms na placa-alvo, acima de 14 ms e até de 16,7 ms. A zona "inconclusiva" começa em 1,9 ms, não em 2,3 ms. É uma conclusão falsa apresentada como fato, no proxy do critério soberano (P1): aprovaria um orçamento de GPU que estoura no pior caso. | aritmética sobre `ORCAMENTO.md:26`, `:47-51` e `hardware-2014.md:80-88` |
| D2 | médio | `referencias-visuais.md:128`, `:133-140`, `:184` (pergunta §4 do PLANO) | O PLANO pede **resolução, fps e recursos gráficos** dos jogos de corrida que rodavam no perfil mínimo. Todas as linhas de resolução e fps estão "não pesquisado". A tabela traz requisitos de sistema, não desempenho no hardware. A meta "os 5 arquivos respondem a todas as perguntas" não foi cumprida. A lacuna está declarada, por isso o defeito é médio e não grave. | PLANO §4; `referencias-visuais.md` §1 |
| D3 | médio | `hardware-2014.md:88-90`; `ORCAMENTO.md:26` | A "faixa plausível" de H1 (1/2,3 a 1/7,3) exclui as razões de FP32 que a mesma tabela lista (6,8× a 9,2×). O texto também chama 1/6 de escolha "pessimista", mas ela é **otimista** frente ao Time Spy das duas placas do baixo (750 Ti 6,9×, HD 7850 6,6×). Ela só é pessimista frente às fontes secundárias de jogos (2,3× a 4,1×), que vieram de resumo de busca. O enquadramento contradiz os dados do dossiê e é a origem de D1. | `hardware-2014.md:80-90`; TopCPU conferido por mim (3060 = 8 754, 750 Ti = 1 276, HD 7850 = 1 334, GTX 660 = 1 194, HD 4600 = 195) |
| D4 | médio | `hardware-2014.md:23`, `:52-53`, `:100-101` (pergunta §1 do PLANO) | Perguntas de API e driver ficaram sem resposta: nível de OpenGL da GCN 1.0 no Windows ("não encontrado"), OpenGL da GCN 1.0 no Linux ("não pesquisado") e versão do driver Intel ("não pesquisada"). A VRAM da 750 Ti ficou como "hipótese", mas a fonte já usada no dossiê (Wikipedia) a traz: a página "GeForce 700 series" lista 1024/2048/4096 MB para a GTX 750 Ti. | WebFetch de <https://en.wikipedia.org/wiki/GeForce_700_series> em 16/12/2026 |
| D5 | médio | `ORCAMENTO.md:81` | "O Filament funde primitivas com o **mesmo** `Material`" não é o que diz a fonte citada. O RELEASE_NOTES 1.23.2 diz "Merge identical backend `RenderPrimitives` together" (`RELEASE_NOTES.md:1027`, tag v1.82.0). O próprio `tecnicas-orcamento.md:29` e `:36` diz que são primitivas **idênticas** e que o Filament "não une draws de mesh diferentes". A frase sustenta a estratégia de atlas do baixo com uma afirmação sem fonte e contraditória dentro do dossiê. | `RELEASE_NOTES.md` baixado de `raw.githubusercontent.com/google/filament/v1.82.0/` |
| D6 | médio | `filament-hardware-fraco.md:73`; `ORCAMENTO.md:122` | O dossiê diz que o VSM "restringe renderables a só receber sombra". O header diz o contrário: o VSM proíbe marcar renderables **só como receptores**, e todo participante deve ser receptor **e** projetor (`View.h:665-670`; `RenderableManager.h:406-408`). O motivo dado no orçamento para descartar o VSM no baixo está invertido. A memória dobrada pelo `elvsm` (`LightManager.h:392-395`) continua sendo motivo válido. | headers em `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/filament/` |
| D7 | médio | `referencias-visuais.md:154` (e o cabeçalho na `:3`) | O dossiê cita o identificador de configuração `EnvMapFrequencyScale` e sua faixa "de 1 a 6", tirados de PRs do `Gabrick75/fh2-recompiled`. Esse projeto é **GPL-3.0** (`gh api repos/Gabrick75/fh2-recompiled`: `"license":"GPL-3.0"`, "unofficial static recompilation of Forza Horizon 2"). O PLANO e o ADR-36 proíbem constantes de projeto GPL e mandam descrever só o comportamento em palavras. O cabeçalho do arquivo ainda afirma "sem … valores copiados de projetos GPL". O volume é pequeno e não entrou em código, por isso o defeito é médio. | `referencias-visuais.md:3`, `:154`; PLANO, "Regras" |
| D8 | leve | `filament-hardware-fraco.md:32` | O fato "no nível 0 o pós-processamento fica desligado" é citado como `View.h:355-391`, mas esse trecho não fala de FL0. O texto está em `View.h:456-458` ("post-processing is disabled at FL0"). | `View.h` |
| D9 | leve | `filament-hardware-fraco.md:46`, `:55` | Linhas aproximadas erradas: `setTighterShadowCasterCullingEnabled` está em `View.h:323`, não em ≈ 315; `cascadeSplitPositions` está em `LightManager.h:276`, não em ≈ 262. | `grep -n` nos headers |
| D10 | leve | `filament-hardware-fraco.md:148` | "Metal: 36 por perfil" está errado. O `matinfo` mostra 36 shaders Metal no total, 18 mobile e 18 desktop, ou seja 18 por perfil, como no GLSL e no Vulkan. | `matinfo game/build/materials/lit-textured.filamat` (arquivo de 15/12, anterior ao commit) |
| D11 | leve | `ORCAMENTO.md:68`, `:73`, `:79` | O limite do baixo (600) passa da própria fórmula, `floor(0,85 × 3,5 ÷ 0,005) = 595`. Já o alto arredonda para baixo (2 550 → 2 500). A soma do médio usa 8 carros a distância, mas a tabela de triângulos (`:92`) usa 10. Com 10, a soma dá 830, ainda ≤ 850. | aritmética |
| D12 | leve | `ORCAMENTO.md:120` | A memória de sombra do alto vai "até 256 MB", o que supõe 4 cascatas de 4096². O próprio alto define 3 cascatas (`:116-117`), o que dá no máximo 192 MB. | aritmética |
| D13 | leve | `referencias-visuais.md:144`, `:146` | Dois problemas. (a) "Os quatro jogos pedem CPU de 2 a 4 núcleos": a tabela tem seis jogos, e o Assetto Corsa recomenda 6 núcleos AMD (`:139`). (b) A Steam do Project CARS recomenda "GT600 series, AMD Radeon HD7000 series". Isso abrange de GT 610 a GTX 690, então "o perfil mínimo é o alvo recomendado" é inferência além da fonte. A fonte em si foi conferida e o texto bate. | WebFetch da página da Steam (appid 234630) |
| D14 | leve | `tecnicas-orcamento.md:63`, `:86`, `:103`; `referencias-visuais.md:135`; `docs/gauntlet/jogo/README.md:63` | Fontes sem URL ou caminho ("Monza em Three.js", "PR anima #190", "crabbyengine PR #100", requisitos do NFS Hot Pursuit). Todas estão marcadas como fracas, mas não dá para reproduzir. Além disso, a "meta estendida 1080p60" do perfil mínimo, prevista no README, não recebe orçamento: o médio redefine 1080p para uma GPU 2× mais forte, sem conciliar as duas coisas. | leitura |

Contagem: bloqueante 0 · grave 1 · médio 6 · leve 7.

## O que procurei e não encontrei

- **Headers do Filament.** Conferi linha a linha `DriverEnums.h:130-159` (FEATURE_LEVEL_CAPS e enum), `Engine.h:435`, `:602-605`, `:786-823`, `:839`, `:949`, `LightManager.h:238-418` (todos os padrões de `ShadowOptions`: mapSize 1024, 1 cascata, splits, bias, stable, lispsm, polygonOffset, contact shadows, `elvsm`, `shadowBulbRadius`), `Options.h:73-103` (resolução dinâmica, SGSR, FSR1, aviso contra FXAA), `:420-433` (`RenderQuality`), `:729` (FXAA padrão), `:750` (PCF padrão; PCSS = EVSM), `Renderer.h:92-126`, `:155-160`, `:220`, `Material.h:377`, `MaterialProvider.h:153-158`, `:239`, `:250` e `TextureProvider.h:178`. Tudo certo, exceto D6, D8 e D9.
- **Backend GL v1.82.0.** `OpenGLContext.cpp:126-132` (`multisample_texture` com GL desktop FL ≥ 1), `OpenGLDriver.cpp:1104-1105` (comentário sobre GL 4.1 e `glTexImage2DMultisample`) e `:2020` (`glRenderbufferStorageMultisample`) conferem.
- **RELEASE_NOTES v1.82.0.** `variantFilter: [vsm]` (1.82.0), instanciação automática (1.25.1) e "identical RenderPrimitives" (1.23.2) conferem.
- **Código do jogo em 203e4b1.** `render-engine.cpp:237-239` (interval 1), `:248` (sombra ligada), `:273-279` (SUN com `castShadows`, sem `ShadowOptions`) e `car-model.cpp:61` (ubershader) conferem.
- **Medições.** `matinfo`: 18 variantes por perfil (12 vs + 6 fs), nível 1, `uv0`/`tangents`/`position`, blocos de 53 719 B e arquivo de 617 279 B, tudo confere (exceto D10). Recontei os GLB com script próprio (`python3 -I`, só leitura do bloco JSON e do IHDR): 115/119/156 primitivas, 50 474/47 487/64 199 triângulos, 53/53/59 materiais, 126/126/133 imagens, mesmas dimensões e extensões `KHR_materials_clearcoat`/`ior`/`emissive_strength`. A memória de textura dá 15,56–15,94 MiB sem mips e 20,7–21,3 MiB com mips, o que confere (o dossiê escreve MB onde é MiB). Os GLB não mudaram depois do commit.
- **Fontes web.** Pesquisa da Steam de nov/2026: 750 Ti 0,16 %, HD 4600 0,16 %, RTX 3060 3,74 % em 2º lugar; GTX 660, HD 7850 e R7 265 ausentes. TopCPU Time Spy: todos os valores conferem e a R7 265 não aparece. PDF da Khronos SIGGRAPH 2013: "99 000 drawcalls … > 38 ms (CPU bound)", "> 14 ms", "< 3 ms", "1.8 ms with occlusion culling", Quadro K5000; 38 ms ÷ 99 000 = 0,38 µs confere. Documentação de materiais do Filament: "effectively doubles the cost of specular computations" e anisotropia "slightly more expensive" conferem. Project CARS na Steam: requisitos conferem. Vulkan 1.1 na GCN 1.0 no Windows tem apoio da Wikipedia (Radeon HD 8000/7000 series).
- **Especificações e razões.** Recalculei GFLOPS (960×2×0,98; 640×2×1,02/1,085; 1024×2×0,86/0,9; 3584×2×1,32/1,777), as bandas, as razões de banda, FP32, ROP e TMU, e os alvos de render (720p RGBA16F 7,37 MB; 1080p 16,6 MB). Tudo confere.
- **Somas do orçamento.** Triângulos 40 000 + 64 000 + 120 000 + 100 000 = 324 000 (e médio e alto também fecham); CPU 3,0 + 1,0 + 3,5 + 1,0 = 8,5; draws 20 + 24 + 300 + 150 + 50 = 544; 9 carros × 21 MiB ≈ 190 MB; HD 4600 ≈ 1/6,5 da 750 Ti. Tudo fecha. A soma CPU + GPU (22,5 ms > 16,7 ms) **está declarada** como risco de H4 (`ORCAMENTO.md:31`, `:176`), não escondida.
- **Campos da J00.** Os nomes usados em `ORCAMENTO.md` existem no esquema do PLANO da J00 (`PLANO.md:46-53`).
- **Código ou tabela GPL.** Não há código nem tabela de projeto GPL. Achei uma constante (D7). Não há números de dirigibilidade nem referência aos projetos do ADR-36.

## Pedidos do mantenedor: atendidos / faltando

- **P1** (desempenho em GPU de 12 anos): **atendido em parte**. Os limites existem, cobrem os três presets e estão marcados com origem. A regra do proxy de GPU está errada (D1, D3). Não marco como bloqueante porque o pedido em si (limites com fonte ou hipótese para o perfil mínimo) foi entregue; o erro está na regra de decisão, e é grave.
- **P2** (gráfico de ponta no orçamento): **atendido em parte**. As técnicas e o mapeamento para recursos do Filament estão feitos. Faltam resolução e fps das referências (D2).
- **P5** (retomada por outro modelo): atendido para o dossiê (critério 12).
- **P4, P6, P7, P8**: não são objeto desta onda.

## Regressões em relação ao veredito anterior

Não se aplica: iteração 1, sem veredito anterior.

## Para chegar a 10

1. **D1.** Corrigir a regra do proxy. O limite que "passa em qualquer cenário" deve vir do pior fator aceito (14,0 ÷ 7,3 = 1,9 ms; ou 1,5 ms se a razão de FP32 da 750 Ti ficar na faixa). A zona inconclusiva vai desse valor até 6,1 ms. Atualizar `ORCAMENTO.md` §3.2 (`:51`) e §14 (`:192-193`).
2. **D3.** Reescrever H1: incluir ou excluir a razão de FP32 com justificativa, e chamar o 1/6 do que ele é frente ao Time Spy da 750 Ti e da HD 7850 (otimista).
3. **D2.** Responder resolução e fps de pelo menos dois jogos de 2010–2015 em GPU da classe do perfil mínimo, com fonte por número, ou marcar cada célula como hipótese com o motivo de não haver fonte acessível.
4. **D4.** Preencher o nível de OpenGL da GCN 1.0 (Windows e Linux) e a versão do último driver Intel para Haswell. Trocar a "hipótese" da VRAM da 750 Ti pela fonte (Wikipedia, "GeForce 700 series": 1/2/4 GB).
5. **D5.** Corrigir `ORCAMENTO.md:81` para "primitivas idênticas" (RELEASE_NOTES 1.23.2) e alinhar com `tecnicas-orcamento.md:36`.
6. **D6.** Corrigir a descrição do VSM em `filament-hardware-fraco.md:73` e `ORCAMENTO.md:122`: todo participante deve ser receptor e projetor.
7. **D7.** Remover o identificador `EnvMapFrequencyScale` e a faixa 1–6. Descrever só o comportamento ("relato de fã de cubemap dinâmico redesenhado por quadro") e registrar que a fonte é GPL-3.0.
8. **D8, D9.** Corrigir as linhas citadas (`View.h:456-458`, `:323`; `LightManager.h:276`).
9. **D10.** Metal: 18 por perfil (36 no total).
10. **D11.** Fazer o limite do baixo obedecer à fórmula (595) ou declarar o arredondamento, e usar o mesmo número de carros a distância no médio nas duas tabelas.
11. **D12.** Memória de sombra do alto com 3 cascatas (máximo 192 MB) ou subir as cascatas do alto para 4.
12. **D13.** Corrigir "quatro jogos" e "2 a 4 núcleos", e qualificar a leitura de "GT600 series".
13. **D14.** Dar URL ou caminho às fontes fracas, ou removê-las. Conciliar a "meta estendida 1080p60" do perfil mínimo com o preset médio.

## Validações humanas pendentes

- Nenhuma GPU do perfil mínimo está disponível (`lspci`: só GA106). Todo limite de GPU depende de H1 até haver placa real ou um proxy melhor. Isso não pune a onda: é a validação humana prevista no README, seção 5.
- A pesquisa da Steam de nov/2026 foi conferida por mim (WebFetch); reconferir na data de qualquer decisão de produto.
