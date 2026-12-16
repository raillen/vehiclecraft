# Veredito — Onda J00, iteração 1
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-16 · Commit avaliado: d540ea5

Escopo: `git diff c5912fd..d540ea5`. Critérios julgados: 10, 11 e 12 (pesos 10, 4 e 5, renormalizados para 19). A auditoria de linha de base nos 12 critérios fica na última seção. Ela avalia o jogo inteiro em `d540ea5`, não só o diff, e não entra na nota da iteração.

Toda a evidência foi gerada por mim no worktree `/tmp/claude-judge-j00` (HEAD `d540ea5955ba`), sem reaproveitar arquivos de outro juiz, e está em [juiz-1/](juiz-1/). Condição da máquina: **não estava livre**. Outras threads rodavam um processo de GPU do Chrome headless com SwiftShader (~297% de CPU), os testes de outro juiz e o `vehiclecraft-game` da árvore principal. Não matei nada. O load average variou de 6 a 25 durante a sessão. Cada número de desempenho abaixo vem com o load em que foi medido.

## Portões

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde (com TSan e cppcheck) | **verde**. EXIT=0 em 3m25s, load 6,24 → 24,64. Sim limpo, clang-format OK, clang-tidy limpo, ctest 1/1, cppcheck 2.13.0 exit 0. ASan+UBSan: 233 181 asserções em 58 casos. TSan `[audio],[j00]`: 220 579 asserções em 16 casos. Autoteste da política: 8 casos. Política: "2 escape hatch(es)" | [juiz-1/verify.log](juiz-1/verify.log) |
| Nenhum teste removido, pulado ou afrouxado sem justificativa | **verde**. A única expectativa alterada foi `race-hud.test.cpp`, de −16,237 para −16,2253 com margem 0,01. Refiz a conta: −graus(wrap(−6)) = −16,2253. O teste foi **corrigido**, não afrouxado. `handling.test.cpp` só perdeu uma variável sem uso | diff dos dois arquivos |
| Determinismo bit a bit e os 9 aceites | **verde**. Os 9 aceites estão nos 24 casos de `handling.test.cpp`, dentro do verify. `quadros = 2948` e contadores idênticos em todas as 5 repetições de 3 execuções independentes, iguais à base | `juiz-1/benchmark/min_opengl-fl1_evo-arcade_{a,b,c}.json` |
| Benchmark do perfil mínimo em Release, sem erro | **verde**. `--version` diz "build Release, otimização -O2". O build Debug é recusado com mensagem didática | [juiz-1/benchmark/log.txt](juiz-1/benchmark/log.txt) |
| p99 não piora > 3% contra a base | **não se aplica**: esta iteração **cria** a base. Ressalva: com a base atual, o portão não é operável (D-M2) | tabela de Desempenho |
| Capturas da matriz sem erro no console; `compare-race-hud.py` exit 0 | **verde**, com ressalva. `capture-matrix.py --matrix sentinelas --compare`: EXIT=0 em 1m50s, load 7,83 → 8,76, 26 capturas dentro dos limites. Pior caso: orbit `popular-classico` simcade, média 1,741, 0,138% de pixels > 40. `compare-race-hud.py` exit 0. Abri o console de uma captura: nenhum erro, mas 124 avisos do Filament "sampler parameters not set" (D-M7) | [juiz-1/capture-matrix.log](juiz-1/capture-matrix.log), [juiz-1/compare-race-hud.log](juiz-1/compare-race-hud.log), [juiz-1/console-captura-chase-evo.log](juiz-1/console-captura-chase-evo.log) |
| lang-cpp: nenhuma construção proibida fora de escape hatch | **verde**. A política acha 2 escape hatches registrados, os 2 `reinterpret_cast` de janela do Filament. Plantei em cópias: anotação órfã → exit 1; `new` cru e `#define` → exit 1; anotação removida → exit 1 (cast fora de linha anotada e registro órfão); `reinterpret_cast` sem anotação → exit 1. A cópia sem planta sai com exit 0 | plantas em cópia no scratchpad; ver "O que procurei" |
| Nenhuma dependência sem ADR | **verde**. Nenhuma biblioteca nova é linkada. cppcheck e TSan são ferramentas, registradas na "Emenda J00" do ADR-34 | `docs/decisoes/adr-34-*.md` |
| Nenhuma afirmação sem evidência no RELATORIO | **verde**, com ressalva. Reproduzi as afirmações centrais: verify, determinismo com 2948 quadros, contadores 356/112 388, matriz com 26 capturas e pior caso 1,741, planta detectada. A evidência citada está em `/tmp/opencode/`, que é efêmero, e o HEAD citado é `a0cd1b4`, não `d540ea5` (D-M9) | RELATORIO-1 §§ 2–6 |
| Sem regressão nas sentinelas | **verde**. 26/26 dentro do limite contra a base criada por este commit | capture-matrix.log |

Teto de portão: 10.

## Desempenho

Rodei 5 repetições por execução, todas em Release `-O2`, na RTX 3060. Coluna "Base" = o JSON do implementador em `docs/gauntlet/jogo/base/benchmark/`. Todos os números da tabela são **medidos**. O fator para a GPU de 2014 continua **hipótese** (ORCAMENTO: ≤ 1,5 ms de GPU na 3060 no preset baixo, ainda não fechado).

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms p50/p99 | draws | tris | MB textura | Base | Δ p99 | Load |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mínimo emulado, evo arcade (exec. a) | release | OpenGL FL1 | 1280×720 | 1,833 | 7,399 | 30,853 | 93,6 (pior rep. 161) | 0,073/0,005/0,195/0,022 | 0,767/12,355 | 356 | 112 388 | 16,28 | p99 5,007 | +516% | 21,45–23,81 |
| Mínimo emulado, evo arcade (exec. b) | release | OpenGL FL1 | 1280×720 | 2,464 | 9,518 | 35,479 | 84,2 (pior 147) | — | 0,913/15,107 | 356 | 112 388 | 16,28 | p99 5,007 | +609% | 22,95–25,03 |
| Mínimo emulado, evo arcade (exec. c) | release | OpenGL FL1 | 1280×720 | 1,306 | 3,829 | 11,883 | 27,1 | 0,047/0,003/0,119/0,016 | 0,741/4,882 | 356 | 112 388 | 16,28 | p99 5,007 | +137% | 8,28–9,83 |
| Mínimo emulado, opala arcade | release | OpenGL FL1 | 1280×720 | 1,502 | 4,45 | 17,899 | 54,7 | — | 0,76/8,465 | 274 | 98 663 | 15,91 | p99 4,452 | +302% | 16,5–24,5 |
| Alto, evo arcade | release | Vulkan FL3 | 1920×1080 | 1,40 | 3,11 | 5,777 | 12,43 | — | 0,828/0,963 | 356 | 112 388 | 16,28 | p99 5,191 | +11% | 12,7–16,5 |
| Base do implementador, evo arcade | release | OpenGL FL1 | 1280×720 | 1,209 | 2,014 | 5,007 | 15,995 | — | 0,737/0,99 | 356 | 112 388 | 16,28 | — | — | 5,9–7,3 |

Carregamento: a 1425,7 ms (load ~22) · b 647,3 ms · c 326,9 ms (load ~9) · Vulkan 441,8 ms · base 320,9 ms.

Leitura:
- **Os contadores e o número de quadros são reprodutíveis.** Saíram idênticos nas três execuções e iguais à base.
- **Os tempos não são reprodutíveis nesta máquina.** O p99 sobe 137% com load ~9 e mais de 500% com load ~22, contra uma base colhida com load 5,9–7,3. No OpenGL, até o `gpu_ms` p99 infla sob carga de CPU (12–15 ms), então ele não é tempo puro de GPU.
- O p50 de GPU (0,74–0,91 ms) parece estável. Esse é o número que importa para o limite hipotético de 1,5 ms.
- Caminhos de erro conferidos: FL0 → exit 1, "o feature level 0 não é suportado pelos materiais do jogo (mínimo 1); use --feature-level 1". FL9 → "feature level `9` não existe. Use 0, 1, 2 ou 3". `car.xpto` → "carro `car.xpto` não existe. Disponíveis: …". Build Debug → "o benchmark exige um build otimizado (atual: Debug, otimização -O0)".

## Notas por critério

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 10 | Engenharia C++ | 6 | **O que está bom:** ferramentas limpas e exigidas pelo verify (cppcheck, ASan/UBSan, TSan, tidy, política com autoteste). RAII onde antes havia `new`/`delete` crus (`make_unique` + `release` nos callbacks do Filament). Erros didáticos em português nos caminhos novos. Testes de sucesso e erro para cada argumento novo (10 casos `[j00]`). Flags certas em todas as 39 unidades próprias (`-O2`, `-ffp-contract=off`, nenhum `-ffast-math` ou `-O3` nas 673 entradas). Arquivos novos ≤ 350 linhas (o maior tem 268). **Por que perde nota:** o aceite "nenhuma função nova acima de 40 linhas úteis" não foi cumprido nem relatado (D-G1). Há defeitos de correção no benchmark: o JSON no stdout do OpenGL sai poluído (D-M1); quadros pulados somem da amostra (D-M4); volta incompleta passa em silêncio (D-M5). Há leves espalhados: números mágicos do glTF, checagens duplicadas, escrita de arquivo sem checar, exceção fora do `try` | `benchmark.cpp`, `benchmark-measure.cpp`, `render-counters.cpp`, `command-line.cpp`; [juiz-1/benchmark/stdout-json-opengl.txt](juiz-1/benchmark/stdout-json-opengl.txt) |
| 11 | Arquitetura e contratos | 8 | A separação é boa. O benchmark mora em `app`, os contadores em `render`, o sim continua isolado (o verify proíbe includes de render no sim e passou). O `parseCommandLine` saiu de `game-application.cpp`, que encolheu 162 linhas. O esquema JSON é versionado (`schema: 1`) e documentado. A emenda ao ADR-34 cobre as ferramentas novas. O que tira nota: o binário de testes agora linka `vehiclecraft-render` e RmlUi, o que acopla os testes de unidade ao motor gráfico. O README do jogo descreve render → world/sim, mas render também depende de `race`. A mudança na sessão (`advanceOrbitCamera`) é pequena, mas toca câmera numa onda que tinha "não mudar câmera" fora do escopo. Fica justificada pelo determinismo das capturas, mas o RELATORIO não diz isso | `game/CMakeLists.txt`; `docs/game/README.md` (Arquitetura); `driving-session.cpp` |
| 12 | Documentação e retomada | 7 | O `docs/game/README.md` novo é completo (presets, benchmark e esquema, contadores e métodos, FL, câmeras, matriz, verify). `base/README.md` e a emenda ao ADR-34 estão claros. O RELATORIO tem a lista de arquivos e a tabela de desempenho. O que tira nota: no commit avaliado, o ESTADO ainda dizia commit `2f4bde4` e "Ainda sem número válido". LICOES não tinha entrada da J00. CHANGELOG e ROADMAP não foram tocados; o orquestrador corrigiu isso depois, em `35fecb0`, e julgo `d540ea5`. A evidência do RELATORIO aponta para `/tmp/opencode/` (efêmero) e para o HEAD errado. Um modelo novo retoma, mas não consegue reabrir a evidência depois de um reboot | `git show d540ea5:docs/gauntlet/jogo/ESTADO.md`; RELATORIO-1 |

Média ponderada: (6×10 + 8×4 + 7×5) ÷ 19 = 127 ÷ 19 = 6,68 · Teto pior critério: 7 · Teto defeitos: 7 (há grave) · Teto portão: 10 · **Nota final: 6,6**

## Defeitos

| ID | Severidade | Local | Descrição | Evidência |
|---|---|---|---|---|
| D-G1 | grave | `render-counters.cpp`, `benchmark.cpp`, `command-line.cpp`, `render-engine.cpp` | O aceite do PLANO "nenhuma função nova acima de 40 linhas úteis" **não foi cumprido**, e o RELATORIO não diz nada. `extractGlbRenderStats` tem 86 linhas úteis, `buildBenchmarkDocument` 47 e `loadBenchmarkScene` 42. `parseCommandLine` foi para um arquivo novo e cresceu para 206 linhas, com blocos `requireValue` copiados. `RenderEngine::create` cresceu de ~95 para ~126. É grave e não bloqueante: o P8 foi atendido em parte (portões novos), mas um aceite medível foi ignorado sem justificativa | contagem própria das funções no diff |
| D-M1 | médio | `benchmark.cpp` (`runBenchmark`), OpenGL | `--benchmark` sem `--benchmark-out` no OpenGL escreve 20 linhas "sampler parameters not set" do Filament no stdout **antes** do JSON. O stdout não é JSON válido (JSONDecodeError no caractere 0). No Vulkan sai válido. Causa provável: o `dup2` volta o stdout sem esvaziar os buffers de C/C++. O README afirma que o log vai para o stderr, e isso é falso no OpenGL | [juiz-1/benchmark/stdout-json-opengl.txt](juiz-1/benchmark/stdout-json-opengl.txt), [juiz-1/benchmark/stdout-json.txt](juiz-1/benchmark/stdout-json.txt) |
| D-M2 | médio | `base/benchmark/`, portão de p99 | A base foi colhida com load 5,7–8,2 e não se reproduz: meu p99 ficou entre +137% e +609%. Não há controle de carga: nem limite de load para aceitar a medição, nem rejeição automática, nem repetição. Assim o portão "p99 ±3%" não consegue separar regressão de ruído | tabela de Desempenho |
| D-M3 | médio | `render-counters.cpp`, `RenderEngine::renderCounters` | Os contadores são um retrato estático da cena (todas as primitivas × (1 + luzes com sombra)), tirado uma vez depois do aquecimento. O PLANO pede "renderables visíveis". Com LOD e culling nas ondas futuras, esse número não vai mudar | `benchmark.cpp`; `render-counters.cpp` |
| D-M4 | médio | `benchmark-measure.cpp` (`measureFrame`) | Quando `beginFrame()` volta falso, o sim avança 2 passos e o quadro não entra na amostra. Um engasgo que faz o Filament pular quadros some do p99 em vez de aparecer | código |
| D-M5 | médio | `benchmark.cpp` (`runRepetitions`) | A volta que não termina em 300 s só gera erro se `frameCount == 0`. Uma volta incompleta passa em silêncio, e a mensagem "não completou nenhuma volta" não descreve o caso parcial | código |
| D-M6 | médio | `game/CMakeLists.txt` (git commit no configure) | O commit vem do configure e não tem marcador `-dirty`. Os JSONs da base dizem `a0cd1b4f0bf9`, mas o código medido não estava commitado. A proveniência do número fica errada | `base/benchmark/*.json` |
| D-M7 | médio | `capture-matrix.py`; materiais da pista e do carro | A matriz confere só o código de saída e a existência do arquivo, não o console. Uma captura tem 124 avisos "sampler parameters not set" (albedoMap da pista, mapas de clearCoat do carro). O aceite "sem erro no console" ficou sem verificação automática | [juiz-1/console-captura-chase-evo.log](juiz-1/console-captura-chase-evo.log) |
| D-M8 | médio | ESTADO, LICOES, CHANGELOG, ROADMAP | Desatualizados no commit avaliado (ver critério 12) | `git show d540ea5:<arquivo>` |
| D-M9 | médio | RELATORIO-1 | A evidência está em `/tmp/opencode/` (efêmero), e o HEAD citado é `a0cd1b4`, não `d540ea5` | RELATORIO-1 §§ 2–3 |
| D-L1 | leve | `render-counters.cpp` | Números mágicos do glTF (5120–5126) sem nome | código |
| D-L2 | leve | `benchmark.cpp`, `benchmark-assets.cpp` | A checagem `.vehicle.json` com `size() < 13` está duplicada; `ends_with` resolveria em um só lugar | código |
| D-L3 | leve | `render-engine.cpp`, `command-line.cpp` | A faixa do feature level é validada em dois lugares | código |
| D-L4 | leve | `render-engine.cpp`, `track-scene.cpp` | Tamanhos fixos no código: céu 6×64×64×4, textura da pista 256×256×4. `carMaterialInstanceCount` é igual ao número de primitivas: é suposição, não medição | código |
| D-L5 | leve | `benchmark.cpp` | O resultado da escrita do `ofstream` não é conferido depois do `<<` | código |
| D-L6 | leve | `render-counters.cpp` | `node.at("mesh").get<size_t>()` pode lançar `type_error` do nlohmann fora do `try` | código |
| D-L7 | leve | `benchmark-measure.cpp` (`appendGpuSample`) | Usa o frameId mais recente de `recentFrameTimings(8)` e pode repetir uma amostra velha | código |
| D-L8 | leve | `capture-matrix.py` | `shutil` importado sem uso; caminho do binário fixo em `build-release` | código |
| D-L9 | leve | `capture-matrix.py` (comparador) | Um desvio uniforme pequeno passa: +4 em todos os canais do chase evo deu média 4,427 com 0,171% > 40, ou seja, "ok". Plantas de +60 na região do carro e +8 global foram detectadas | [juiz-1/planta-juiz.log](juiz-1/planta-juiz.log); planta +4 refeita no scratchpad |
| D-L10 | leve | `verify.sh` | O clang-tidy é pulado em silêncio se não estiver instalado. Debug e RelWithDebInfo não são compilados | código |
| D-L11 | leve | `j00-infrastructure.test.cpp` | O teste TSan da caixa de áudio afirma `observed >= 0.0` (trivial) e usa uma thread própria, não o callback real do SDL. A caixa atômica por campo pode rasgar logicamente | código |
| D-L12 | leve | `check-source-policy.py` (autoteste) | O caso de anotação órfã também tem um cast sem anotação, então falha por dois motivos e não isola o que testa | código |
| D-L13 | leve | `build-info.hpp`, `CMakeLists.txt` | O rótulo de otimização vem do nome do build type, não das flags reais | código |
| D-L14 | leve | `cppcheck-suppressions.txt` | `useStlAlgorithm`, `passedByValue` e `constParameterReference` estão suprimidos globalmente (com motivo), não por linha | arquivo |
| D-L15 | leve | `game/CMakeLists.txt` | Mensagens sem acento ("esta vazio", "nao podem") | código |
| D-L16 | leve | `docs/game/README.md` (Arquitetura) | A direção de dependências omite render → race | doc |
| D-L17 | leve | `render-engine.cpp` | Os pacotes de material são carregados duas vezes (checagem de FL e uso) | código |
| D-L18 | leve | `driving-session.cpp` | O estado da câmera chase ainda muda dentro de `cameraPose`, inclusive em quadros pulados | código |

Contagem: bloqueante 0 · grave 1 · médio 9 · leve 18.

## O que procurei e não encontrei

- `-ffast-math`, `-Ofast` ou `-O3` em qualquer entrada do `compile_commands.json` do Release: nenhum.
- Uma unidade própria sem `-ffp-contract=off`: nenhuma (39/39).
- `reinterpret_cast`, `goto`, `new`/`delete` crus ou `#define` fora do registro: nenhum. As 4 plantas foram detectadas.
- Teste removido ou afrouxado: nenhum (o do HUD foi corrigido, conta refeita).
- Divergência de `quadros` ou de contadores entre execuções: nenhuma em 15 repetições do evo, mais opala e Vulkan.
- Benchmark rodando em build Debug: recusado.
- Captura fora do limite contra a base: nenhuma das 26.
- Arquivo novo acima de 350 linhas: nenhum.
- `game-application.cpp` crescendo mais de 40 linhas: não cresceu, perdeu 162.
- Preset que não configura: os 5 configuram. Debug e RelWithDebInfo compilam ("no work to do"), e o RelWithDebInfo usa `-O2` em todas as 687 entradas.
- Configure sem build type: gera o aviso de `CMakeLists.txt:27`.

## Pedidos do mantenedor: atendidos / faltando

| Pedido | Estado | Comentário |
|---|---|---|
| P1 (desempenho soberano, medir o perfil mínimo com proxy honesto) | **atendido em parte** | O benchmark existe, é determinístico, mede CPU por fase e GPU e grava JSON. Falta torná-lo honesto sob carga (D-M2) e não perder quadros pulados (D-M4) |
| P4 (ciclo julgado) | atendido | Este veredito e a linha do placar |
| P5 (documentação para retomada) | **atendido em parte** | README e ADR bons; ESTADO, LICOES, CHANGELOG e ROADMAP atrasados no commit; evidência efêmera (D-M8, D-M9) |
| P8 (padrões nos portões) | **atendido em parte** | cppcheck, TSan e política entraram no verify; o limite de 40 linhas por função foi ignorado (D-G1) |

## Regressões em relação ao veredito anterior

Não se aplica: é o primeiro veredito da J00.

## Para chegar a 10

1. Quebrar `extractGlbRenderStats`, `buildBenchmarkDocument`, `loadBenchmarkScene` e `parseCommandLine` em funções ≤ 40 linhas úteis. No `parseCommandLine`, uma tabela de opções resolve: nome → aridade → função que aplica. Fazer o mesmo, no que o diff aumentou, em `RenderEngine::create`.
2. Esvaziar os buffers (`std::fflush(stdout)`, `std::cout.flush()`) antes de restaurar o `dup2`, e testar que o stdout do OpenGL é JSON válido.
3. Gravar o load average no JSON (já existe) **e** recusar ou marcar a repetição quando o load passar de um limite documentado. Recolher a base nessa condição.
4. Contar quadros pulados (`frames_skipped`) e tratá-los como amostra de engasgo, não como ausência.
5. Falhar quando a volta não fecha em 300 s, com mensagem própria.
6. Marcar `-dirty` no commit do JSON, ou ler o commit em tempo de execução.
7. Fazer o `capture-matrix.py` guardar o console de cada captura e falhar em linha de erro (e listar avisos).
8. Atualizar ESTADO, LICOES, CHANGELOG e ROADMAP no mesmo commit, e guardar a evidência do RELATORIO no repositório (`contato/`) com o HEAD certo.
9. Limpar os leves D-L1 a D-L18.

## Validações humanas pendentes

- Nenhuma própria desta onda (infraestrutura). As da auditoria estão abaixo.

---

## Auditoria de linha de base (jogo inteiro em `d540ea5`, 12 critérios)

Não entra na nota da iteração. Serve de ponto de partida para as próximas ondas. Fontes: os benchmarks acima, a folha de contato das 26 sentinelas ([juiz-1/sentinelas-contato-juiz.jpg](juiz-1/sentinelas-contato-juiz.jpg)) e as capturas em tamanho cheio em `juiz-1/`.

| # | Critério | Peso | Nota | Justificativa |
|---|---|---|---|---|
| 1 | Desempenho no perfil mínimo | 16 | 5 | GPU p50 de 0,74 ms e p99 de 0,99 ms (base, load ~7) no OpenGL FL1 720p: dentro do limite **hipotético** de 1,5 ms. O p99 de quadro foi 5,0 ms na base. Porém o máximo (16–18 ms na base; 27–161 ms sob carga) passa de 2× a mediana fora do carregamento, e a máquina nunca esteve livre. Não há meta medida para a GPU de 2014 |
| 2 | Orçamento de render | 8 | 4 | 356 draws e 112 mil triângulos cabem nos limites hipotéticos do ORCAMENTO (≈ 600 draws, 324 mil triângulos). Mas há 60 materiais para um limite de 8, nenhum LOD, e os contadores não são de renderables visíveis |
| 3 | Iluminação, sombras e pós | 12 | 5 | Sol com sombra padrão, céu e IBL procedurais, ACES, FXAA. Coerente, mas genérico. Ainda há serrilhado nas zebras. As sombras não têm ajuste por preset (não há presets) |
| 4 | Carros no jogo | 8 | 5 | Os carros leem bem no chase. Na vista hood o capô ocupa ~45% da metade de baixo da tela e esconde a pista. Há samplers de clearCoat sem textura atribuída (avisos do Filament) |
| 5 | Pista e mundo | 7 | 4 | Cenário de caixas com sombreamento plano, grama sem textura, só o carro projeta sombra visível. A pista lê, o mundo não |
| 6 | Escalabilidade gráfica | 6 | 2 | Não há presets baixo/médio/alto nem resolução dinâmica. OpenGL e Vulkan funcionam, e o FL é escolhido pela CLI |
| 7 | Física — dirigibilidade | 12 | 6 | Os 9 aceites estão verdes no sim-cade, a única regra até a J11 pelo P9. Não rodei sondas próprias de dirigibilidade nesta onda, que é de infraestrutura |
| 8 | Física — robustez e determinismo | 6 | 6 | Determinismo confirmado por quadros e contadores e por um teste dedicado. O teste compara 16 campos, não faz `memcmp` do estado inteiro. A colisão com o muro existe. O custo do passo agora é medido (sim p50 0,04–0,07 ms) |
| 9 | Sensação e retorno | 6 | 4 | A câmera hood esconde a pista. O HUD é pequeno a 720p, e "XX. YOU" em ciano tem pouco contraste. Existe ferramenta de latência, mas não há meta medida aqui. O timbre do áudio é validação humana |
| 10 | Engenharia C++ | 10 | 6 | Como no veredito. Na base há outras funções longas: `makeGradientSkyCubemap` 84 linhas, `~RenderEngine` 77, `game-application.cpp` com 1989 linhas |
| 11 | Arquitetura e contratos | 4 | 7 | Sim isolado e checado pelo verify. A direção das dependências quase bate com o README (omite render → race). `game-application.cpp` segue como módulo-deus de 1989 linhas |
| 12 | Documentação e retomada | 5 | 7 | Como no veredito |

Média ponderada da auditoria: (5×16 + 4×8 + 5×12 + 5×8 + 4×7 + 2×6 + 6×12 + 6×6 + 4×6 + 6×10 + 7×4 + 7×5) ÷ 100 = 507 ÷ 100 = 5,07 · Teto pior critério: 3 (critério 6 = 2) · Teto defeitos: 7 (há grave) · **Nota da auditoria pela fórmula A.4: 3,0**. A média sem tetos é 5,07. O teto vem do critério 6, que ainda não existe.

Defeitos graves de linha de base (bloqueantes: nenhum):

| ID | Critério | Descrição |
|---|---|---|
| A-G1 | 1 | Picos de quadro acima de 2× a mediana fora do carregamento (máx. 16–18 ms com p50 de 1,2 ms na base). O desempenho no hardware de 2014 não foi medido nem fechado (o fator é hipótese) |
| A-G2 | 2 | 60 materiais para um limite de 8 e nenhum LOD: os carros não cabem no preset baixo como está |
| A-G3 | 6 | Não há presets nem resolução dinâmica: o critério 6 inteiro ainda não existe |
| A-G4 | 4/9 | A câmera hood esconde a pista com o capô (vista principal) |
| A-G5 | 5 | Mundo de caixas com sombreamento plano e grama sem textura na vista principal |

Médios de linha de base: avisos de sampler sem textura em pista e carro; HUD pequeno e com pouco contraste a 720p; serrilhado das zebras com FXAA; determinismo testado por subconjunto de campos, sem `memcmp`; `game-application.cpp` com 1989 linhas.

Validações humanas pendentes da auditoria: timbre do áudio; sensação das câmeras em movimento; leitura da pista a 200 km/h numa tela real.
