# Veredito — Onda J00, iteração 3
Juiz: Opus 5.5 (claude-opus-5-5, high), instância nova de juiz · Data: 2026-12-17 · Commit avaliado: 0572187

Escopo:
- Iteração J00.3: `git diff 5af11c0..0572187`. O código e os scripts entraram em `12f15c6`; `0572187` só traz bases e documentos (`git diff 12f15c6 0572187 -- game/ .prumo/` vazio).
- Onda acumulada: `11bf559..0572187`, para os limites de tamanho de arquivo e de função.
- Critérios julgados: 10, 11 e 12 (pesos 10, 4 e 5, renormalizados para 19).

Rodei tudo no `main` em `0572187`, sem tocar no WIP de `src/generators/ground/car/` nem nos testes do estúdio. Por causa desse WIP, os binários reportam `0572187728db-dirty`. Toda a evidência é minha e está em [juiz-3/](juiz-3/).

Condição da máquina (12 núcleos, RTX 3060): load de 1 minuto 0,57–0,98 nas repetições aceitas, ~1,0 no verify (que satura os núcleos) e 0,85–0,97 na matriz de capturas. Duas rodadas de benchmark saíram com `carga_aceitavel: false` e foram refeitas (ver D3-L2).

## Portões

| Portão | Resultado | Evidência |
|---|---|---|
| `bash game/scripts/verify.sh` verde (com TSan e cppcheck) | **verde**. EXIT=0 em 1m59s. Sim limpo, clang-format, clang-tidy obrigatório, cppcheck 2.13.0. ASan+UBSan: 233 370 asserções em 75 casos. TSan `[audio],[j00]`: 220 688 asserções em 28 casos. Debug e RelWithDebInfo compilam e passam no ctest. Política: autoteste 8/8 e 2 escape hatches | [juiz-3/verify-resumo.log](juiz-3/verify-resumo.log) |
| Nenhum teste removido, pulado ou afrouxado sem justificativa | **verde**. Os testes de TSan do áudio foram movidos para `j00-audio-tsan.test.cpp`, não removidos. O `WARN + return` do teste de `cameraPose` virou `REQUIRE`. Release: 75 casos e 233 370 asserções | `git diff 5af11c0..0572187 -- game/tests`; `vehiclecraft-tests` |
| Determinismo bit a bit e os 9 aceites | **verde**. `[handling]`: 24 casos e 12 241 asserções. O diff de `game/source/sim` na onda inteira só tem 4 linhas de comentário. Em 30 repetições, `quadros` ficou idêntico entre repetições e igual à base (2948, 2444, 3621, 7213), com contadores idênticos | `vehiclecraft-tests "[handling]"`; [juiz-3/benchmark/](juiz-3/benchmark/) |
| Benchmark do perfil mínimo em Release, sem erro | **verde**. `--version`: Release -O2, RelWithDebInfo -O2, Debug -O0. Benchmark em Debug recusado (exit 1, mensagem em português). FL0 falha nos dois backends (exit 1). `--feature-level 7` e `abc` dão exit 2 com "feature level \`7\` não existe. Use 0, 1, 2 ou 3". `--benchmark-out` com pai inexistente, diretório ou vazio falha em 0,00 s, antes de medir. JSON em stdout válido no OpenGL e no Vulkan (1887 bytes cada) | [juiz-3/cli.log](juiz-3/cli.log) |
| p99 não piora > 3% contra a base | **verde**. As 6 configurações ficaram entre −1,52% e +2,91% da base (tabela abaixo). O D2-M1 está corrigido: a base agora se reproduz | tabela de Desempenho |
| Capturas da matriz sem erro no console; `compare-race-hud.py` saída 0 | **verde**. `capture-matrix.py --matrix sentinelas --compare`: EXIT=0, 26/26 dentro dos limites. Pior média 1,589 (`direcao_orbit` popular-classico simcade); pior pixels>40 0,107% (`direcao_hood` evo simcade). 0 linhas de erro nos 26 consoles. Avisos agora contados de verdade: 104 931 (103 892 `Descriptor set` + 1039 de sampler). `compare-race-hud.py` saída 0 | [juiz-3/capture-matrix-resumo.log](juiz-3/capture-matrix-resumo.log), [juiz-3/console-contagens.txt](juiz-3/console-contagens.txt) |
| Regressão plantada é rejeitada | **verde para os casos do PLANO**, com ressalva média. Numa cópia isolada (já apagada): +4 global → média 4,307, saída 1; base ausente → saída 1; bloco magenta 120×120 → 1,564%, saída 1. **Mas** apagar o minimapa, o velocímetro e a marcha de uma captura de direção passa com saída 0 (D3-M1) | [juiz-3/regressao-plantada.log](juiz-3/regressao-plantada.log), [juiz-3/regressao-hud-apagado.jpg](juiz-3/regressao-hud-apagado.jpg) |
| Normas `lang-cpp` (construções proibidas só com escape hatch) | **verde**. Plantei 6 casos numa cópia de `game/source` com o registro: `new`, `delete`, `goto`, `#define`, `reinterpret_cast` e a anotação removida. Todos deram exit 1 com a mensagem certa; a cópia limpa deu exit 0. Os 2 escape hatches caem nas linhas 432 e 917 (registro 431/916, dentro de ±10) | [juiz-3/politica-plantada.log](juiz-3/politica-plantada.log) |
| Flags de Release | **verde**. `compile_commands.json`: 683 entradas. As 49 próprias usam `-O2` e `-ffp-contract=off`; nenhuma das 683 usa `-ffast-math`, `-O3` ou `-Ofast` | inspeção própria |
| Nenhuma dependência sem ADR; nenhuma afirmação sem evidência no RELATORIO | **verde, com ressalva leve**. Não entrou dependência. A prova de regressão plantada é apresentada como executada na J00.3, mas o artefato é da J00.2 e não foi regravado (D3-L1). É imprecisão de proveniência, não afirmação central sem evidência: eu mesmo reproduzi os casos | RELATORIO-3 §3 e §7; `git log -- contato/regressao-plantada.txt` |
| Sem regressão nas sentinelas | **verde**. Minha folha de contato é idêntica byte a byte à do implementador (322 640 bytes): a matriz é determinística | [juiz-3/sentinelas-contato-juiz3.jpg](juiz-3/sentinelas-contato-juiz3.jpg) |

## Desempenho

Medianas das 5 repetições de cada configuração. Release `-O2`, RTX 3060, `--benchmark --benchmark-repeats 5 --mute`, `"preset_visual": "desempenho"` (mitigação do B-03, agora gravada no JSON).

Em todas as 30 repetições aceitas: `carga_aceitavel: true`, `frames_skipped: 0`, `volta_completa: true`. A coluna "Base" é a mediana de `docs/gauntlet/jogo/base/benchmark/*.json` (código `12f15c6`). O máx é o pior quadro entre as 5 repetições.

| Perfil | Preset | Backend | Resolução | p50 | p95 | p99 | máx | CPU ms (sim/sessão/render/UI) | GPU ms p50/p99 | draws | tris | MB textura | Base p99 | Δ p99 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mínimo emulado (evo × arcade) | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | 1,210 | 1,358 | **1,499** | 5,651 | 0,041/0,002/0,097/0,012 | 0,731/0,807 | 356 | 112 928 | 16,28 | 1,508 | −0,58% |
| mínimo emulado (evo × simcade) | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | 1,197 | 1,376 | 1,518 | 3,654 | 0,042/0,002/0,094/0,012 | 0,726/0,787 | 356 | 112 928 | 16,28 | 1,513 | +0,30% |
| mínimo emulado (opala × arcade) | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | 1,150 | 1,286 | 1,402 | 3,873 | 0,040/0,002/0,086/0,015 | 0,724/0,788 | 274 | 99 199 | 15,91 | 1,424 | −1,52% |
| mínimo emulado (popular × arcade) | padrão (`desempenho`) | OpenGL FL1 | 1280×720 | 1,178 | 1,323 | 1,453 | 2,931 | 0,038/0,002/0,087/0,011 | 0,728/0,808 | 282 | 96 174 | 15,91 | 1,412 | +2,91% |
| alto (evo × arcade) | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | 1,396 | 1,599 | 1,811 | 4,683 | 0,048/0,002/0,112/0,013 | 0,822/0,946 | 356 | 112 928 | 16,28 | 1,835 | −1,32% |
| alto (evo × simcade) | padrão (`desempenho`) | Vulkan FL3 | 1920×1080 | 1,402 | 1,600 | 1,807 | 3,616 | 0,050/0,002/0,114/0,014 | 0,827/0,945 | 356 | 112 928 | 16,28 | 1,785 | +1,28% |

Contadores iguais em todas as repetições e iguais à base: `buffers_mb` 6,445 (evo), 5,8104 (opala) e 5,7196 (popular); `materiais` 60; `instancias_material` 78 (evo); `passes_sombra` 1; `renderables_visiveis` 179/138/142 (o único rotulado "medido"). Carregamento: 278–378 ms.

Rodadas descartadas (guardadas com prefixo `descartada-carga_`):
- evo × arcade OpenGL, 1ª rodada: a carga subiu de 0,71 para 2,02 na 4ª repetição por fator externo (p99 3,495 e máx 58,26 ms nessa repetição). O sinal funcionou como deve.
- popular × arcade OpenGL, 1ª rodada: a carga subiu de 0,88 para 1,30 ao longo das 5 voltas de 7213 quadros, só com o próprio jogo e o desktop ocioso. Os p99 por repetição (1,355–1,440) são normais. É falso positivo (D3-L2).

O fator até a GPU alvo de 2014 continua hipótese (B-01). Nada desta iteração mexe no orçamento.

## Notas por critério

| # | Critério | Nota | Justificativa | Evidência (arquivo/captura) |
|---|---|---|---|---|
| 10 | Engenharia C++ | 9 | **O que está bom:** os 13 defeitos do VEREDITO-2 foram corrigidos no código, e conferi cada um. Quadro pulado vira engasgo somado ao próximo (`recordFrameAttempt`), com teste. `~RenderEngine` foi dividido em 4 destrutores por grupo. `pngPixelBytes` não estoura mais. Os contratos são lidos num laço só, com `error_code` conferido. `--benchmark-out` é validado antes de medir. O detector de quadro em branco exige variação real. O teste do flush usa marcadores independentes e caminho único. Nenhuma função nova ou expandida passa de 40 linhas úteis (maior: 37) e nenhum arquivo novo ou alterado passa de 350 fora das 3 exceções (maior: 326). Portões todos verdes. **O que falta para 10:** o comparador visual, que é a ferramenta de verificação da onda, não enxerga a remoção do HUD na vista de direção (D3-M1). Há utilitários de teste duplicados e um `dup2` sem conferência (D3-L4) | `benchmark-measure.cpp`, `render-engine.cpp`, `render-counters.cpp:120`, `benchmark-assets.cpp`, `capture-matrix.py:39-46`, [juiz-3/regressao-plantada.log](juiz-3/regressao-plantada.log) |
| 11 | Arquitetura e contratos | 9 | **O que está bom:** a faixa e as mensagens do feature level vêm das constantes, num lugar só (`feature-level.hpp`), e o `render-engine` usa o mesmo validador. O JSON do benchmark grava `preset_visual`. O `sim` continua isolado e intacto. Os módulos `benchmark-report`, `benchmark-assets` e `benchmark-measure` têm responsabilidade clara. Nenhuma dependência nova nem contrato versionado alterado. **O que falta para 10:** a validação de `--benchmark-out` acrescentou chamadas só POSIX (`::open` com `O_NONBLOCK`, `::access`) no módulo `app`, fora de qualquer fronteira de plataforma, e o ADR-34 tem Windows/macOS como próximos alvos (D3-L5) | `game/source/app/src/benchmark-report.cpp:3-4, 61, 83`; `docs/decisoes/adr-34-stack-cpp-filament.md:123-129` |
| 12 | Documentação e retomada | 9 | **O que está bom:** ESTADO, ROADMAP, CHANGELOG, LICOES, BLOQUEIOS, BACKLOG, README do jogo e base/README estão atualizados no commit avaliado. Os links relativos dos 10 documentos tocados funcionam. Todos os símbolos citados existem (`listVehicleContractPaths` saiu). O RELATORIO-3 bate com o que medi em verify, casos, asserções, flags, tamanhos e capturas. Um modelo novo retoma só pelos documentos. **O que falta para 10:** a prova de regressão plantada aparece como "em `12f15c6`", mas o arquivo é da J00.2 (D3-L1). A reprodutibilidade aparece como "dentro de ±3%" citando −3,54%, e o ESTADO não traz um hash no campo "Commit" (D3-L3). O README do jogo e o base/README afirmam que o limite de 1% pega mudança de HUD, o que é falso (parte do D3-M1) | RELATORIO-3 §3/§7, `base/README.md:11,15,28`, `docs/game/README.md:124`, `ESTADO.md:2` |

Média ponderada: (9×10 + 9×4 + 9×5) ÷ 19 = 9,00 · Teto pior critério: 10 · Teto defeitos: 9 (médio) · Teto portão: 10 · **Nota final: 9,0**

## Defeitos

| ID | Severidade | Local (carro/estilo/preset/backend/tela/câmera/arquivo:linha) | Descrição | Evidência |
|---|---|---|---|---|
| D3-M1 | médio | `game/scripts/capture-matrix.py:39-46` (`MAX_CHANGED_PIXEL_FRACTION = 0.01`); afirmação em `docs/game/README.md:124` e `docs/gauntlet/jogo/base/README.md:11`; tela de direção, câmera chase, Vulkan 1280×720 | **O comparador não detecta o HUD sumindo na vista principal.** Numa cópia isolada da corrida, apaguei o minimapa (145×95) de `direcao_chase_car.opala_simcade`: 0,182% de pixels > 40, saída 0. Apaguei também o velocímetro e a marcha (280×90): 0,325%, saída 0 com 26/26 "dentro dos limites". Um bloco de 80×80 no menu (0,696%) também passa. O comentário do script e os dois READMEs dizem que o limite de 1% "pega mudança localizada (carro, câmera, HUD)". O ruído medido é ≤ 0,107%, então há folga para um limite bem menor. Hoje, um defeito que seria grave (HUD ausente na vista principal de captura obrigatória) passaria pelo portão "sem regressão nas sentinelas". Não é grave porque não existe tal defeito hoje e os casos do PLANO (+4 global, bloco grande, base ausente) são rejeitados | [juiz-3/regressao-plantada.log](juiz-3/regressao-plantada.log), [juiz-3/regressao-hud-apagado.jpg](juiz-3/regressao-hud-apagado.jpg) |
| D3-L1 | leve | `RELATORIO-3.md` §3 itens 57–59 e §7 linha 117; `docs/gauntlet/jogo/base/README.md:15` | O RELATORIO-3 diz "Capturas sentinela e regressão plantada em `12f15c6`" e lista `contato/regressao-plantada.txt` como tocado no `HEAD`. Mas o arquivo foi gravado pela última vez em `5581aa5` (J00.2) e não está no stat de `0572187`. Os números (4,192 e 25,120) são os da J00.2. Como a matriz é determinística, os números provavelmente se repetiriam, mas não há artefato desta iteração | `git log -- docs/gauntlet/jogo/ondas/J00-infraestrutura/contato/regressao-plantada.txt` |
| D3-L2 | leve | `game/source/app/src/benchmark-measure.hpp:15` (`kMaximumAcceptableLoadAverage = 1.2`); `benchmark-report.cpp:93` | O limite é absoluto, mas o benchmark sozinho ocupa ~105% de um núcleo (amostrado a cada 5 s). Numa volta longa, o load de 1 minuto sobe para perto de 1, e o popular × arcade foi marcado com load 1,30 sem nenhuma outra carga além do desktop ocioso. Os p99 das 5 repetições estavam normais (1,355–1,440). A falha é segura (força repetir), mas o limite tem pouca folga e não leva em conta a carga do próprio processo nem os 12 núcleos | [juiz-3/benchmark/load-amostrado.txt](juiz-3/benchmark/load-amostrado.txt), [juiz-3/benchmark/descartada-carga_min_opengl-fl1_1280x720_popular-classico_arcade.json](juiz-3/benchmark/descartada-carga_min_opengl-fl1_1280x720_popular-classico_arcade.json) |
| D3-L3 | leve | `base/README.md:28`, `RELATORIO-3.md:23`, `LICOES.md:68`; `ESTADO.md:2` | A reprodutibilidade é declarada "dentro de ±3%" citando Δ de −3,54% (fora de ±3% em módulo; "no pior sentido" não está definido em lugar nenhum). Só 3 das 6 configurações tiveram repetição de controle. Minha medição fecha a questão: as 6 ficaram em −1,52% a +2,91%. À parte, o campo "Commit" do cabeçalho do ESTADO é prosa ("J00.3 integrada e medida no `main` (`12f15c6` + bases/relatório)…"), não o hash pedido em FORMATOS | este veredito, tabela de Desempenho; `docs/gauntlet/jogo/FORMATOS.md:55` |
| D3-L4 | leve | `game/tests/j00-infrastructure.test.cpp:64-80, 99`; `game/tests/j00-benchmark-session.test.cpp:26-40` | `uniqueTempPath`/`TempPathGuard` e `uniqueBenchmarkTempPath`/`BenchmarkTempGuard` são o mesmo utilitário copiado nos dois arquivos de teste. Em `captureFlushedStdout`, o `::dup2` que restaura o stdout não tem o retorno conferido: se falhar, os testes seguintes escrevem no arquivo temporário já removido | código |
| D3-L5 | leve | `game/source/app/src/benchmark-report.cpp:3-4, 61, 83` | `validateExistingOutputTarget` e `validateMissingOutputTarget` usam `<fcntl.h>`/`<unistd.h>` (`::open` com `O_NONBLOCK`, `::close`, `::access`) direto no módulo `app`. Hoje só o Linux é alvo verificado, mas o ADR-34 lista Windows/macOS como próximo spike, e essa é a segunda unidade do `app` presa a POSIX (o `dup` do `benchmark.cpp` já existia). O motivo (não travar em FIFO) é bom; falta isolá-lo atrás de uma função de plataforma ou registrar o limite | código; `docs/decisoes/adr-34-stack-cpp-filament.md:123-129` |

## O que procurei e não encontrei

- Benchmark contaminado aceito como bom: nenhum. As 30 repetições aceitas têm load ≤ 0,98, e as duas rodadas com carga alta foram marcadas `carga_aceitavel: false`.
- Base que não se reproduz: nenhuma. As 6 ficaram dentro de ±3% (pior: +2,91%).
- Divergência de `quadros` ou de contadores entre repetições, ou contra a base: nenhuma.
- Quadro pulado ou volta incompleta: nenhum.
- `-ffast-math`, `-O3` ou `-Ofast` no Release: nenhum (683 entradas). Unidade própria sem `-ffp-contract=off`: nenhuma (49/49).
- Construção proibida fora de escape hatch: nenhuma. Os 6 plantios foram detectados.
- Mudança de física: nenhuma. Minhas sondas no sim-cade (pista de aceleração, frenagem, círculo constante a 40 e 70 km/h, lombada de 8 cm a 60 km/h, muro a 54 km/h e 30°) nos 3 carros não deram NaN, desvio na frenagem reta nem atravessamento do muro. Exemplos: frenagem de 100 a 0 em 44,5–44,9 m, círculo a ~0,85 g, centro do carro parado a ≥ 2 m do muro. O arcade foi sondado só como não-regressão (P9) | [juiz-3/sonda-fisica.log](juiz-3/sonda-fisica.log), [juiz-3/sonda-fisica.cpp](juiz-3/sonda-fisica.cpp) |
- Linha de erro nos 26 consoles: nenhuma. Captura fora do limite: nenhuma.
- Defeito visual nas 26 capturas: abri a folha de contato e as capturas de chase e do `--hud-demo`. Menu, HUD, minimapa, velocímetro, posições, pausa e as 3 câmeras dos 3 carros × 2 estilos estão desenhados, sem quadro em branco ou corrompido. O capô ocupando a metade de baixo na câmera hood é o A-G4 da auditoria, fora da J00.
- Função nova ou expandida acima de 40 linhas úteis em `11bf559..0572187`: nenhuma (maior: 37). Funções longas pré-existentes só encolheram ou ficaram iguais (`buildTrackScene` 280→276, `CarModel::applyPose` 79→77, `updateMotionBlurVector` 43→37). `~RenderEngine` ficou com ~9.
- Arquivo novo ou alterado acima de 350 linhas fora das 3 exceções: nenhum (maior: 326).
- Mensagem de erro em inglês ou sem dica no CLI: nenhuma nos 9 casos que testei.
- Link relativo quebrado nos 10 documentos tocados: nenhum. Símbolo citado que não existe: nenhum.
- Caminho `/tmp` em arquivo commitável: nenhum na iteração.

## Pedidos do mantenedor: atendidos / faltando

| Pedido | Estado | Comentário |
|---|---|---|
| P1 (desempenho soberano, medir o perfil mínimo com proxy honesto) | **atendido** | Base reproduzível sob carga baixa, quadro pulado conta como engasgo, preset visual gravado. Resta a folga fina do limite de carga (D3-L2) |
| P4 (ciclo julgado) | atendido | Este veredito e a linha do placar |
| P5 (documentação para retomada) | atendido | Documentos atualizados no commit; restam as imprecisões D3-L1 e D3-L3 |
| P8 (padrões nos portões) | atendido | Tidy obrigatório, cppcheck, ASan/UBSan, TSan, 5 presets, política com autoteste, limites cumpridos. O comparador visual precisa de mais sensibilidade (D3-M1) |
| P9 (física: só sim-cade em J08–J10, arcade congelado) | atendido (não se aplica a mudanças) | Nenhuma mudança de física nesta iteração |

## Regressões em relação ao veredito anterior

Nenhuma. Nota: 8,2 → 9,0.

Dos 13 defeitos do VEREDITO-2:
- D2-M1 corrigido: limite de carga em 1,2 e base que reproduzi nas 6 configurações.
- D2-L1, D2-L2, D2-L3, D2-L4, D2-L5, D2-L6, D2-L7, D2-L8, D2-L9, D2-L10, D2-L11 e D2-L12 corrigidos. No D2-L11, a causa do aviso `Descriptor set` no preset `Qualidade` foi registrada no BACKLOG (J05 e Médios), com o total real agora relatado.

O D3-M1 não é regressão: o limite de 1% é o mesmo desde a J00.2, e os casos plantados pelo juiz anterior eram grandes o bastante para passar do limite.

## Para chegar a 10

1. **Fazer o comparador pegar o HUD sumindo** (D3-M1). Uma opção é medir a fração de pixels alterados por bloco (por exemplo, 32×32 ou 64×64) e reprovar se algum bloco passar de um limite. Outra é baixar o limite global para perto de 0,3% (ruído medido ≤ 0,107%). Provar com o minimapa e o velocímetro apagados numa captura de direção (saída 1) e com a matriz limpa (saída 0). Corrigir o comentário do script, o `docs/game/README.md` e o `base/README.md` para o que o limite de fato garante.
2. **Regravar a prova de regressão plantada desta iteração**, ou corrigir o texto para dizer que ela é da J00.2 (D3-L1).
3. **Dar folga ao limite de carga** (D3-L2). Por exemplo: descontar a carga do próprio processo, usar um limite relativo aos núcleos, ou comparar o load inicial de cada repetição. Documentar a regra.
4. **Acertar o texto da reprodutibilidade** ("±3%" com −3,54%) e pôr o hash no campo "Commit" do ESTADO (D3-L3).
5. **Unificar os utilitários de caminho temporário** dos testes num cabeçalho de teste comum e conferir o retorno do `dup2` que restaura o stdout (D3-L4).
6. **Isolar as chamadas POSIX** da validação de `--benchmark-out` atrás de uma função de plataforma, ou registrar o limite de portabilidade no ADR/BACKLOG (D3-L5).

## Validações humanas pendentes

- Nenhuma própria desta onda (infraestrutura).
- Continuam abertas as validações de hardware real de 2014 (B-01, H1/H2), fora do alcance deste juiz.
