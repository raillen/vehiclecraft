# Veredito — Onda J00, iteração 2
Juiz: Opus 5.5 (claude-opus-5-5), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 5581aa5

Escopo:
- Código C++/CMake/scripts: `git diff 11bf559..5581aa5 -- game/ .prumo/ docs/game/`. Só `5965662` e `3d33ad2` tocam `game/` nesse intervalo.
- Documentação e bases: `git diff 4cf0f9f..5581aa5 -- ROADMAP.md CHANGELOG.md docs/gauntlet/jogo/`.
- J01.5–J01.9 e `run.sh` ficam fora.
- Critérios julgados: 10, 11 e 12 (pesos 10, 4 e 5, renormalizados para 19).

Rodei tudo no `main` em `5581aa5`, sem tocar nos arquivos WIP de `src/generators/ground/car/` nem nos testes do estúdio. Por causa desse WIP, os binários reportam `5581aa516d5e-dirty`, e os `.glb` gerados têm 112 928 triângulos no evo-sedan (o TS commitado daria 112 388, como o RELATORIO declara). Toda a evidência é minha e está em [juiz-2/](juiz-2/).

Condição da máquina: livre o bastante. O load ficou em 0,97–1,13 no benchmark, 3,49–4,82 no verify e 0,99–1,20 na matriz de capturas.

## Portões

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde (com TSan e cppcheck) | **verde**. EXIT=0 em 2m05s. Sim limpo, clang-format OK, clang-tidy limpo (obrigatório), cppcheck 2.13.0 sem achados. ASan+UBSan: 233 312 asserções em 68 casos. TSan `[audio],[j00]`: 220 630 asserções em 21 casos. Debug e RelWithDebInfo compilam e passam no ctest. Política: autoteste 8/8 e "2 escape hatch(es)" | [juiz-2/verify-resumo.log](juiz-2/verify-resumo.log) |
| Nenhum teste removido, pulado ou afrouxado sem justificativa | **verde**. Os 4 casos `[j00]` "removidos" foram renomeados e reforçados: entraram tipos malformados, o GLB mínimo, o triple-buffer e o callback real do SDL. A asserção trivial `observed >= 0.0` saiu. Ressalva leve: o teste de `cameraPose` vira `WARN` e retorna se faltarem os ativos gerados (aqui eles existem e o teste rodou) | `git diff 11bf559..5581aa5 -- game/tests` |
| Determinismo bit a bit e os 9 aceites | **verde**. `[handling]`: 24 casos e 12 241 asserções. O diff de `game/source/sim` só tem 4 linhas de comentário (supressões do cppcheck), sem mudança de física. Em 30 repetições, `quadros` ficou idêntico entre repetições e igual à base (2948, 2444, 3621, 7213), com contadores idênticos | `vehiclecraft-tests "[handling]"`; [juiz-2/benchmark/](juiz-2/benchmark/) |
| Benchmark do perfil mínimo em Release, sem erro | **verde**. `--version` diz Release -O2, RelWithDebInfo -O2 e Debug -O0. O build Debug é recusado (exit 1) com mensagem em português. FL0 falha nos dois backends (exit 1) pedindo FL1. O stdout do OpenGL FL1 sem `--benchmark-out` saiu como JSON válido duas vezes (1855/1856 bytes) | [juiz-2/benchmark/cargas.log](juiz-2/benchmark/cargas.log) |
| p99 não piora > 3% contra a base | **verde**. As 6 configurações ficaram iguais ou melhores que a base (Δ de −2,2% a −76,5%). Ressalva: a base não se reproduz em 5 das 6 (D2-M1), então o portão hoje é permissivo demais | tabela de Desempenho |
| Capturas da matriz sem erro no console; `compare-race-hud.py` saída 0 | **verde**. `capture-matrix.py --matrix sentinelas --compare` deu EXIT=0 em 1m44s, com 26/26 dentro dos limites. Pior média: 1,589 (`direcao_orbit` popular-classico simcade). Pior pixels>40: 0,088% (`direcao_hood` popular-classico simcade). Os 26 `.console.log` têm 0 linhas de erro e o `compare-race-hud.py` deu saída 0. Ressalva leve: o resumo de avisos não conta uma classe de aviso do Filament (D2-L11) | [juiz-2/capture-matrix.log](juiz-2/capture-matrix.log), [juiz-2/console-descriptor-set.log](juiz-2/console-descriptor-set.log) |
| Regressão plantada é rejeitada | **verde**, numa cópia da base com `--base-dir` e `--captures-dir`. +4 global no chase opala arcade: média 4,299, saída 1. Bloco invertido de 160×120: pixels>40 = 2,118%, saída 1. Base ausente: 26 FALHA, saída 1. O D-L9 está corrigido | [juiz-2/regressao-plantada.log](juiz-2/regressao-plantada.log) |
| Normas `lang-cpp` (construções proibidas só com escape hatch) | **verde**. Plantei 7 casos numa cópia: `reinterpret_cast`, `new`, `delete`, `goto`, `#define`, anotação órfã e anotação removida. Todos deram exit 1 com a mensagem certa; a cópia limpa deu exit 0. Os 2 escape hatches `filament-window` caem nas linhas 450/935 (registro 449/934, dentro da tolerância ±10) | cópia temporária, já removida |
| Flags de Release | **verde**. `compile_commands.json` tem 682 entradas. As 48 próprias usam `-O2` e `-ffp-contract=off`, e nenhuma das 682 usa `-ffast-math`, `-O3` ou `-Ofast`. Configure com `CMAKE_BUILD_TYPE` vazio: exit 0 e o aviso de `CMakeLists.txt:27` | inspeção própria |
| Nenhuma dependência sem ADR; nenhuma afirmação sem evidência no RELATORIO | **verde, com ressalva**. Não entrou dependência nova. Três afirmações do RELATORIO não batem com o código (D2-L2, D2-L3). São imprecisões de detalhe sobre itens que de fato foram tratados, não afirmações centrais sem evidência. Por isso as contei como defeitos leves, não como portão vermelho | RELATORIO-2 §§ 2–3 |
| Sem regressão nas sentinelas | **verde** (ver capturas acima) | [juiz-2/sentinelas-contato-juiz2.jpg](juiz-2/sentinelas-contato-juiz2.jpg) |

## Desempenho

Medianas das 5 repetições de cada configuração. Release `-O2`, RTX 3060, `--benchmark --benchmark-repeats 5 --mute`. O benchmark aplica `VisualQualityPreset::Performance` (mitigação do B-03), embora o JSON diga `"preset": "padrao"` (D2-L10).

Em todas as 30 repetições: `carga_alta: false`, `frames_skipped: 0` e `volta_completa: true`. O load de 1 minuto ficou em 0,97–1,13. O máx é o pior quadro entre as 5 repetições.

A coluna "Base" é a mediana de `docs/gauntlet/jogo/base/benchmark/*.json` (commit `3d33ad23e5f2-dirty`).

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms p50/p99 | draws | tris | MB textura | Base p99 | Δ p99 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo × arcade) | padrão (`Performance`) | OpenGL FL1 | 1280×720 | 1,185 | 1,256 | **1,358** | 3,995 | 0,040/0,002/0,095/0,010 | 0,716/0,781 | 356 | 112 928 | 16,28 | 1,388 | −2,2% |
| mínimo emulado (evo × simcade) | padrão (`Performance`) | OpenGL FL1 | 1280×720 | 1,188 | 1,249 | 1,326 | 2,246 | 0,041/0,002/0,095/0,011 | 0,726/0,777 | 356 | 112 928 | 16,28 | 3,421 | −61,2% |
| mínimo emulado (opala × arcade) | padrão (`Performance`) | OpenGL FL1 | 1280×720 | 1,144 | 1,209 | 1,287 | 5,304 | 0,039/0,002/0,084/0,010 | 0,726/0,792 | 274 | 99 199 | 15,91 | 3,438 | −62,6% |
| mínimo emulado (popular × arcade) | padrão (`Performance`) | OpenGL FL1 | 1280×720 | 1,162 | 1,227 | 1,274 | 2,020 | 0,038/0,002/0,085/0,010 | 0,726/0,797 | 282 | 96 174 | 15,91 | 5,410 | −76,5% |
| alto (evo × arcade) | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | 1,358 | 1,512 | 1,742 | 4,038 | 0,048/0,002/0,107/0,012 | 0,825/0,946 | 356 | 112 928 | 16,28 | 2,839 | −38,6% |
| alto (evo × simcade) | padrão (`Performance`) | Vulkan FL3 | 1920×1080 | 1,375 | 1,520 | 1,715 | 3,523 | 0,049/0,002/0,109/0,012 | 0,828/0,942 | 356 | 112 928 | 16,28 | 3,970 | −56,8% |

Contadores iguais em todas as repetições e iguais à base:
- `buffers_mb` 6,445 (evo) e 5,81/5,72;
- `materiais` 60;
- `instancias_material` 78;
- `passes_sombra` 1;
- `renderables_visiveis` 179/138/142, que é o único contador `"medido"`.

Tempo de carregamento: 218–316 ms.

A base só se reproduz na configuração em que foi colhida com load 0,69–0,76 (OpenGL evo arcade, Δ −2,2%). As outras 5 foram colhidas com load 1,44–2,33, que o limite de 4,0 aceita, e têm p95 e p99 de 2,5 a 4 vezes os meus. Detalhe no D2-M1.

O fator para a GPU-alvo de 2014 continua **hipótese**.

## Notas por critério

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 10 | Engenharia C++ | 8 | **O que está bom:** os portões de ferramenta passam (tidy obrigatório, cppcheck sem supressão global, ASan/UBSan, TSan e 5 presets). Sobram só 3 supressões `file:line` e 4 inline, todas com motivo. O D-G1 foi resolvido de verdade: `parseCommandLine` usa tabelas (`kFlagOptions`/`kValueOptions`) e as funções novas ficam ≤ 36 linhas úteis. O stdout JSON está correto. O triple-buffer SPSC do áudio está correto e foi testado com o callback real do SDL sob TSan. `cameraPose` é const e pura; a câmera orbit avança só no passo fixo. Os materiais são carregados uma vez. Os erros vêm em `std::expected` com mensagens em português. Os arquivos ficam ≤ 323 linhas fora das 3 exceções. **O que falta para 9:** o quadro pulado vira uma amostra *curta* (enviesa o p99 para baixo, D2-L1). `~RenderEngine` cresceu para 63 linhas úteis (D2-L4). O teste do flush tem uma checagem vazia (D2-L5). Há duplicação e um `error_code` ignorado em `benchmark-assets.cpp` (D2-L6). Há também um overflow de offset no leitor PNG (D2-L9) | `benchmark-measure.cpp`, `j00-infrastructure.test.cpp`, `benchmark-assets.cpp`, `render-counters.cpp`, contagem própria de funções antes/depois |
| 11 | Arquitetura e contratos | 9 | **O que está bom:** a direção de dependências do README, agora com `render → race`, bate com os includes. O `sim` está intacto e isolado (verify "sim limpo"). Saíram módulos coesos: `benchmark-report`, `benchmark-assets`, `driving-session-camera`, `driving-session-autopilot` e `feature-level.hpp`. O `driving-session.cpp` caiu de 434 para 278 linhas. Não entrou dependência nova nem mudou contrato versionado. A pista recebe o material lit já carregado, em vez de carregá-lo de novo. **O que falta para 10:** a faixa do feature level ainda tem a mensagem de erro em dois lugares, com "0, 1, 2 ou 3" fixo no texto (D2-L8). O preset visual que o benchmark realmente usa não está no contrato JSON (D2-L10) | `docs/game/README.md:192`, `feature-level.hpp`, `command-line.cpp`, `benchmark.cpp` |
| 12 | Documentação e retomada | 8 | **O que está bom:** ESTADO, ROADMAP, CHANGELOG, LICOES, BLOQUEIOS, README do jogo e base/README estão atualizados no commit avaliado, sem link relativo quebrado nos 9 documentos que conferi. A evidência fica no repositório (`contato/`) com o HEAD certo. O RELATORIO-2 segue o formato e marca medido/hipótese. Um modelo novo consegue retomar. **O que falta para 9:** o RELATORIO declara "funções novas/expandidas ≤ 38" (há uma de 63), cita uma função que não existe (`listVehicleContractPaths`) e chama `instancias_material` de "medido" quando o JSON diz "derivado" (D2-L2, D2-L3). A base de desempenho publicada não se reproduz (D2-M1). O total de avisos do console é relatado como "1039", mas são ~104 mil linhas de aviso do Filament (D2-L11) | RELATORIO-2 §§ 2–4, ESTADO, [juiz-2/console-descriptor-set.log](juiz-2/console-descriptor-set.log) |

Média ponderada: (8×10 + 9×4 + 8×5) ÷ 19 = 8,21 · Teto pior critério: 9 · Teto defeitos: 9 (médio) · Teto portão: 10 · **Nota final: 8,2**

## Defeitos

| ID | Severidade | Local (carro/estilo/preset/backend/tela/câmera/arquivo:linha) | Descrição | Evidência |
|---|---|---|---|---|
| D2-M1 | médio | `docs/gauntlet/jogo/base/benchmark/*.json`; limite `kMaximumAcceptableLoadAverage = 4.0` (`benchmark-measure.hpp`) | **Resíduo do D-M2.** A base só se reproduz no evo arcade OpenGL, colhido com load 0,69–0,76 (meu Δ: −2,2%). As outras 5 configurações foram colhidas com load 1,44–2,33. O limite de 4,0 as aceita como `carga_aceitavel`, mas o p99 delas é 2,5 a 4 vezes o meu com load ~1,0. Exemplo: OpenGL evo simcade, base 3,42 ms e eu 1,33 ms; até o p95 vai de 1,25 para 3,05. Em 5 das 6 configurações, uma regressão real de até ~+150% passaria pelo portão de +3%. O limite de carga não cumpre o objetivo pedido no VEREDITO-1, que era separar regressão de ruído | tabela de Desempenho; p99 por repetição em `base/benchmark/*.json` |
| D2-L1 | leve | `game/source/app/src/benchmark-measure.cpp:81-83` (`measureFrame`) | **Resíduo do D-M4.** Quando `beginFrame()` volta falso, a amostra gravada é o tempo da *tentativa* (sim + `beginFrame`, ~0,05 ms). O comentário diz "keep it as a stutter sample", mas um quadro pulado puxa os percentis para baixo, o contrário de um engasgo. `frames_skipped` torna o caso visível e deu 0 em 30 repetições, mas nenhum teste exercita esse caminho | código; [juiz-2/benchmark/](juiz-2/benchmark/) |
| D2-L2 | leve | RELATORIO-2 (D-L2 e D-L4) | O RELATORIO cita `listVehicleContractPaths` como unificada, e essa função não existe. Também diz que `instancias_material` é "78 medido", mas o JSON grava `"metodo": {"instancias_material": "derivado"}`. Ou o rótulo no código ou o texto está errado | `benchmark-assets.cpp`; [juiz-2/benchmark/min_opengl-fl1_evo-arcade.json](juiz-2/benchmark/min_opengl-fl1_evo-arcade.json) |
| D2-L3 | leve | RELATORIO-2 (aceite "funções ≤ 40") | O RELATORIO declara "funções novas/expandidas têm ≤ 38 linhas úteis", mas `RenderEngine::~RenderEngine` foi expandida (destrói `litMaterial_`) e tem 63 linhas úteis. A expansão em si está em D2-L4. O defeito aqui é a afirmação | contagem própria antes/depois (60 → 63) |
| D2-L4 | leve | `game/source/render/src/render-engine.cpp:325` (`~RenderEngine`) | Função pré-existente acima de 40 linhas que cresceu 3. Não é grave: é uma lista linear de `destroy` e as 3 linhas são a liberação obrigatória do recurso novo, sem lógica nova. Mesmo assim fere o aceite "expandida ≤ 40", e uma tabela de recursos (ou destrutores por grupo, como já foi feito no `create`) resolveria | código |
| D2-L5 | leve | `game/tests/j00-infrastructure.test.cpp:302-323`; `j00-benchmark-session.test.cpp:74-77` | A checagem `find("marcador-c")` é vazia: `"marcador-c"` é prefixo de `"marcador-cpp"`, então o caminho `fputs`/stdio nunca é verificado de forma independente. O caminho de arquivo temporário é fixo (`vehiclecraft-stdout-flush.log`), o que colide em execuções paralelas. O teste de `cameraPose` passa como `WARN` se faltarem os ativos gerados | código |
| D2-L6 | leve | `game/source/app/src/benchmark-assets.cpp:67-110` | `findDefaultCarIdentifier` e `findVehicleContractPath` duplicam o laço de `directory_iterator` e a carga do contrato. O `error_code` do iterador nunca é conferido, então um diretório ilegível vira "carro não existe" | código |
| D2-L7 | leve | `command-line.cpp` / `benchmark-report.cpp` (`writeBenchmarkDocument`) | `--benchmark-out /diretorio-inexistente/x.json` só falha (exit 1) **depois** das 5 voltas. O caminho não é validado antes de medir | execução própria |
| D2-L8 | leve | `game/source/app/src/command-line.cpp` (`applyFeatureLevel`); `feature-level.hpp` | A faixa já é centralizada em `validateFeatureLevelRange`, mas a mensagem "não existe. Use 0, 1, 2 ou 3" é montada em dois lugares e fixa no texto, sem usar `kMinimumFeatureLevel`/`kMaximumFeatureLevel` | código |
| D2-L9 | leve | `game/source/render/src/render-counters.cpp:120` (`pngPixelBytes`) | `offset + kPngIhdrMinimumBytes > bytes.size()` pode dar overflow com um `byteOffset` próximo de 2⁶⁴ num GLB forjado. A checagem passa e o `std::equal` lê fora do buffer. Os ativos são próprios, por isso é leve | código |
| D2-L10 | leve | `benchmark.cpp` (`buildBenchmarkDocument`), JSON `config.preset` | O benchmark mede com `VisualQualityPreset::Performance`, mas o JSON grava `"preset": "padrao"` e nenhum campo registra o preset visual de fato. Quem lê só o JSON entende que mediu o padrão interativo (`Qualidade`) | [juiz-2/benchmark/](juiz-2/benchmark/) |
| D2-L11 | leve | `game/scripts/capture-matrix.py` (`CONSOLE_WARNING_PATTERN`); preset `Qualidade` | **Resíduo do D-M7**, já presente no log do juiz-1, mas não apontado. Cada captura tem de 1 344 a 5 121 linhas do Filament `Descriptor set (handle=4294967295) binding=N was set between begin/endRenderPass`, por quadro, só no preset `Qualidade` (0 no benchmark `Performance`). O padrão de aviso não as reconhece, então o relatório diz "total de avisos: 1039" quando há 103 892 linhas desse aviso a mais. A causa (parâmetro de material alterado dentro do render pass) não foi investigada | [juiz-2/console-descriptor-set.log](juiz-2/console-descriptor-set.log) |
| D2-L12 | leve | `benchmark-measure.cpp` (`warmUpWithBlankRetry`) | Pré-existente. Um quadro conta como "não branco" se tiver qualquer byte ≠ 0. Com a cor de limpeza (0,35; 0,5; 0,7; 1,0), todo quadro lido passa, então o retry só detecta "não leu" e nunca "cena não desenhada" | código; `render-engine.cpp:483` |

Contagem: bloqueante 0 · grave 0 · médio 1 · leve 12.

## O que procurei e não encontrei

- `-ffast-math`, `-O3` ou `-Ofast` em qualquer das 682 entradas do Release: nenhuma. Unidade própria sem `-ffp-contract=off`: nenhuma (48/48).
- Construção proibida fora de escape hatch: nenhuma. Os 7 plantios foram detectados.
- Mudança de física: nenhuma. O diff do `sim` só tem comentários; `[handling]` 24/24.
- Divergência de `quadros` ou de contadores entre repetições, ou contra a base: nenhuma em 30 repetições.
- Quadro pulado, volta incompleta ou carga alta nas minhas 30 repetições: nenhum.
- Linha de erro nos 26 consoles: nenhuma. Captura fora do limite: nenhuma (pior média 1,589).
- Planta que passa no comparador: nenhuma (+4 global, bloco e base ausente foram rejeitados).
- Arquivo novo ou alterado acima de 350 linhas fora das 3 exceções: nenhum (maior: 323).
- Função **nova** acima de 40 linhas úteis: nenhuma (maior: 36). Função longa pré-existente que cresceu: só `~RenderEngine` (D2-L4). `runInteractiveLoop`, `buildTrackScene`, `CarModel::applyPose` e `DrivingSession::carPose` ficaram iguais ou encolheram.
- `game-application.cpp` crescendo: não cresceu (2234 linhas).
- stdout do OpenGL contaminado antes do JSON: não; JSON válido nas duas execuções.
- `albedoMap` ligado à pista mudando a imagem: não. `textureStrength` padrão 0, e o shader faz `mix(1, amostra, 0) = 1`.
- Câmera orbit avançando em quadro pulado ou dependendo da taxa de quadros: não. Ela avança no `stepOnce` (passo fixo) e só em pré-visualização no menu.
- Link relativo quebrado em README do jogo, base/README, ESTADO, LICOES, BLOQUEIOS, RELATORIO-2, ROADMAP, CHANGELOG ou ADR-34: nenhum.
- Evidência do RELATORIO-2 em diretório temporário efêmero: nenhuma (o D-M9 está corrigido).

## Pedidos do mantenedor: atendidos / faltando

| Pedido | Estado | Comentário |
|---|---|---|
| P1 (desempenho soberano, medir o perfil mínimo com proxy honesto) | **atendido em parte** | O benchmark é determinístico, recusa Debug, mede CPU por fase e GPU, conta quadros pulados, valida a volta e marca carga. Falta uma base que se reproduza sob o limite de carga (D2-M1) e uma amostra de quadro pulado que conte como engasgo (D2-L1) |
| P4 (ciclo julgado) | atendido | Este veredito e a linha do placar |
| P5 (documentação para retomada) | atendido | Documentos atualizados no commit, evidência permanente em `contato/`; restam as imprecisões D2-L2/L3 |
| P8 (padrões nos portões) | atendido | Clang-tidy obrigatório, cppcheck por linha, TSan, 5 presets, política com autoteste isolado e limite de função cumprido nas funções novas |
| P9 (física: só sim-cade em J08–J10, arcade congelado) | atendido (não se aplica a mudanças) | Nenhuma mudança de física nesta iteração |

## Regressões em relação ao veredito anterior

Nenhuma. Nota: 6,6 → 8,2.

Dos 28 defeitos do VEREDITO-1:
- D-G1 corrigido. Resta só a expansão do destrutor (D2-L4).
- D-M1, D-M3, D-M5, D-M6, D-M8 e D-M9 corrigidos.
- D-M2 corrigido em parte (D2-M1).
- D-M4 corrigido em parte (D2-L1).
- D-M7 corrigido em parte (D2-L11).
- D-L1, D-L3, D-L4, D-L5, D-L6, D-L7, D-L8, D-L9, D-L10, D-L11, D-L12, D-L13, D-L14, D-L15, D-L16, D-L17 e D-L18 corrigidos.
- D-L2 corrigido no `ends_with`, mas sobrou duplicação (D2-L6).

Nenhum portão ficou vermelho, nenhuma captura saiu do limite e o p99 não piorou em nenhuma configuração.

## Para chegar a 10

1. **Recolher a base sob carga baixa de verdade.** Baixar `kMaximumAcceptableLoadAverage` para um valor que a própria medição sustente (por exemplo ≤ 1,2, ou uma regra relativa aos núcleos livres), ou repetir até 5 repetições estáveis. Recolher de novo as 6 configurações e mostrar que um juiz reproduz o p99 dentro de ±3% (D2-M1).
2. **Fazer o quadro pulado contar como engasgo.** Por exemplo, somar o tempo da tentativa pulada ao próximo quadro desenhado, ou gravar o intervalo desde o último quadro apresentado. Testar o caminho com um `beginFrame` falso (D2-L1).
3. **Corrigir o RELATORIO.** Tirar `listVehicleContractPaths`, alinhar "medido"/"derivado" de `instancias_material` com o JSON e corrigir a contagem de funções. Reduzir `~RenderEngine` para ≤ 40 linhas úteis (D2-L2, D2-L3, D2-L4).
4. **Corrigir o teste do flush** com marcadores que não sejam prefixo um do outro, e usar um caminho temporário único (D2-L5).
5. **Unificar o laço de contratos** em `benchmark-assets.cpp` e conferir o `error_code` (D2-L6).
6. **Validar `--benchmark-out` antes de medir** (D2-L7). Montar a mensagem do FL a partir das constantes, num lugar só (D2-L8).
7. **Proteger `pngPixelBytes` contra overflow**: comparar `offset > size - minimo` (D2-L9).
8. **Gravar no JSON o preset visual realmente usado** (`"preset_visual": "performance"`) (D2-L10).
9. **Reconhecer "Descriptor set ... was set between begin/endRenderPass"** no `CONSOLE_WARNING_PATTERN`, relatar o total real e registrar no BACKLOG a investigação da causa no preset `Qualidade` (D2-L11).
10. **Detectar quadro em branco de verdade**: comparar com a cor de limpeza ou exigir uma variância mínima (D2-L12).

## Validações humanas pendentes

- Nenhuma própria desta onda (infraestrutura).
- Continuam abertas as validações de hardware real de 2014 (B-01, H1/H2), fora do alcance deste juiz.
