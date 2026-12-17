# Lições do gauntlet do jogo

O que funcionou, o que falhou e por quê. Uma entrada por lição, com data e onda.

## 16/12/2026 — Passo 0

- **`game/` e `cpp-game-kit/` estavam fora do git.** O `.gitignore` listava `game/build/`, `game/build-audio/` etc. um a um, e `build-l3` escapou. Trocado por `game/build*/` genérico (e `game/**/__pycache__/`). Lição: ignorar por padrão, não por lista.
- **Medidas antigas eram de `-O0`.** O build nunca teve `CMAKE_BUILD_TYPE`. Lição: todo número de desempenho traz o tipo de build junto; sem isso, não vale.

## 16/12/2026 — J00.1 e J01.1

- **A rota do modelo também acaba.** O DeepSeek pela rota `opencode-go` bateu o limite mensal no primeiro despacho; a rota `qwen-token-plan` é o mesmo modelo. Lição: registrar as rotas de reserva do mesmo modelo antes de começar (B-04).
- **O juiz também acaba.** O Opus 5.5 high caiu no limite de 5 h no primeiro veredito. Lição: não despachar juiz e pesquisador Claude ao mesmo tempo que outras sessões Claude pesadas; agendar a retomada no reset em vez de trocar de modelo (B-05).
- **O implementador corrigiu defeitos de base que achou no caminho** (teste do HUD com valor esperado errado, câmera do menu avançando em quadro pulado). Isso entra no RELATORIO como "defeito encontrado e tratado", e o juiz decide se a correção é legítima.
- **`*.log` é ignorado no repo.** Evidência em `.log` dentro do dossiê precisa de `git add -f`, ou de extensão `.txt`.
- **Pesquisa erra mais na aritmética do que nas fontes.** O pior defeito da J01.1 (D1) foi um limite derivado de uma faixa que o próprio dossiê contradizia. Lição: na pesquisa, pedir que cada limite derivado mostre a conta e a confronte com o pior caso da tabela.
- **Pesquisador também precisa da regra GPL.** A J01.1 trouxe uma constante de um projeto GPL-3.0 achada em busca (D7). Lição: o despacho do pesquisador repete que, de projeto GPL, só entra comportamento em palavras, e que a licença de cada fonte de código deve ser checada.
- **Aceite medível não relatado vira grave.** A J00.1 ignorou "funções novas ≤ 40 linhas úteis" sem dizer nada no RELATORIO, e isso sozinho limitou a nota a 7. Lição: o despacho pede que o RELATORIO liste cada aceite do PLANO com "cumprido (evidência)" ou "não cumprido (motivo)".
- **Benchmark determinístico em quadros não é determinístico em tempo.** Contadores e quadros se repetiram nas 15 execuções, mas o p99 variou mais de 500 % com a carga da máquina. A base de tempo só vale colhida com load baixo, registrado e verificado pelo próprio benchmark.
- **Regra nova só fecha o defeito quando chega a todo documento.** A §3.0 da J01.4 corrigiu o M1, mas a §11 e a §14 citavam o número sem citar a regra e ficaram com a faixa antiga (L1). Lição: ao declarar uma regra, o despacho pede um `grep` de cada número que ela governa no dossiê inteiro.
- **O ESTADO envelhece no commit do pesquisador.** Três iterações seguidas o juiz achou o cabeçalho velho. Lição: o orquestrador atualiza cabeçalho, rota do implementador e resumo do orçamento no próprio commit da entrega, antes de despachar o juiz.

## 17/12/2026 — J01.5 e retomada no `main` (`3d661ec`)

- **Efeito gráfico ligado por padrão fora do trilho derruba o perfil mínimo.** O commit `3d661ec` trouxe `defaultVisualSettings()` no preset `Qualidade` (MSAA 4×, anisotropia 16×, Bloom, GTAO, 3 cascatas 2048 px e motion blur), fazendo `gpu_ms` p50 saltar de `0,737` para `1,718 ms` e p99 de `0,990` para `2,386 ms` (pior `2,468 ms` — 5/5 acima até do teto de `2,12 ms` do Time Spy) com máquina quase livre (`load 1,37–1,67`), além de divergir 24/26 sentinelas da `base/`. Lição: recursos caros não podem entrar ligados por padrão no caminho do `--benchmark`/mínimo antes dos presets da J05; e ao retomar o trilho sempre rodar `verify.sh`, `--compare` e `--benchmark` antes de despachar.
- **Corte de limite durante conferência final do relatório.** O pesquisador J01.5 escreveu o relatório, rodou a conferência final das contagens e caiu no limite de 5 h antes de corrigir 4 números que divergiram. Lição: quando isso ocorrer, o orquestrador corrige apenas os números factuais com nota explícita antes de entregar ao juiz.
- **Substituição temporária de modelo e retomada pós-`main`.** Quando as três rotas do DeepSeek esgotaram (B-06) após `3d661ec` já ter commitado o menu de configurações no `main`, o mantenedor autorizou um `gemini-4-hydrogen` extra (`antigravity_ORI`); em vez de concluir `t3-28f44bc4` sobre uma base obsoleta, abrimos worktree novo sobre o `main` trazendo as correções válidas em modo leitura, evitando dupla integração.

## 17/12/2026 — J01.5 (veredito 9,0)

- **Referências por número de linha quebram ao editar o topo do arquivo (`VEREDITO-5` L1).** Inserir 2 linhas em `hardware-2014.md` deslocou a tabela de GPUs de `:24-25` para `:26-27`, deixando `:25` apontar para a GTX 750 Ti. Lição: sempre citar seção + nome da linha da tabela junto do número de linha e conferir as referências depois da última inserção.
- **Invariante determinístico serve de evidência indireta (`VEREDITO-5` L3).** Mesmo sem contador explícito de quadros pulados, `quadros` idêntico nas 5 repetições e entre OpenGL e Vulkan numa volta encerrada por tempo de simulação permite inferir (não contar diretamente) que nenhum quadro foi descartado.
- **Troca de método de contagem deve declarar as duas colunas (`VEREDITO-5` L4).** Mudar `grep -ic` para `grep -c` altera contagens de arquivos não modificados (`tecnicas-orcamento.md`: 10 → 8); publicar ambos (`-c` e `-ic`) ou preservar o mesmo método evita falsa variação.

## 17/12/2026 — J01.6 (veredito 9,0)

- **Pipe em tabela Markdown divide a célula mesmo dentro de crases (`VEREDITO-6` L1).** Em GFM, a quebra de colunas roda antes dos trechos `` `...` ``: `ORCAMENTO.md | sort -u` sem escape criou uma 5.ª célula descartada na renderização de `referencias-visuais.md:180`. Lição: sempre escapar pipes de comandos/regex como `\|` em células e checar contagem de colunas por linha.
- **Referência cruzada a código precisa citar o commit exato que já contém os arquivos (`VEREDITO-6` L2).** `a0cd1b4f0bf9` era anterior à J00.1 commitada (`d540ea5`), então os arquivos de benchmark só entraram no `d540ea5`. Ao inferir comportamento em código sobre JSON antigo, explicitar o commit que introduziu o arquivo e conferir `git diff <commit> HEAD`.

## 17/12/2026 — J01.7 (veredito 9,0)

- **Escape `\|` dentro de crase em tabela GFM some no texto renderizado (`VEREDITO-7` L1).** A divisão de tabela roda antes do código inline e consome a barra invertida antes do pipe. Um comando BRE com `\(h\|cpp\)` renderiza como `\(h|cpp\)` e devolve 0 em vez de 23. Lição: usar `-E` (`\.(h\|cpp)`) quando precisar de alternância em tabela (ou evitar `\|` dentro de regex usando `-e`) e sempre **rodar a string exatamente como ela aparece renderizada no HTML/GFM**, em vez de apenas contar células.

## 17/12/2026 — J01.8 (veredito 9,0)

- **Relatórios curtos também precisam de todas as seções do `FORMATOS.md` e `CHANGELOG.md` em dia (`VEREDITO-8` L2/L3).** Compactar seções 4–7 num bloco único quebrou o contrato de `FORMATOS.md` (faltaram "medido × hipótese" e "não verificado"), e entradas iniciais do `CHANGELOG.md` ficam defasadas se não forem atualizadas ao lado do `ESTADO.md` e `ROADMAP.md`. Lição: manter sempre os 8 itens do `FORMATOS.md` e sincronizar `CHANGELOG.md` em toda iteração julgada.

## 17/12/2026 — J01.9 (veredito 9,3 — critério 12 = 10, J01 estacionada)

- **Parser HTML corrige células faltantes/extras por construção (`VEREDITO-9` observação).** Testar apenas `html_mismatches=0` no HTML gerado por `markdown_it` ou `marked` não detecta célula partida no Markdown bruto porque a especificação GFM normaliza cada `<tr>`. Lição: juntar sempre (1) contagem de pipes não escapados no Markdown bruto e (2) execução direta dos comandos extraídos do HTML renderizado.

## 17/12/2026 — J00.2 (integração no `main` após `limit-resume`)

- **`std::cout` precisa de `flush` antes de desfazer `dup2`.** O `slog` do Filament escreve no fluxo C++ em buffer enquanto `stdout` está redirecionado para `stderr`; sem `std::fflush(stdout)` e `std::cout.flush()` antes do `dup2`, avisos tardios vazam após a restauração e quebram o JSON puro em OpenGL sem `--benchmark-out`.
- **Sampler `albedoMap` não pode ficar sem bind em material que o declara.** A pista deixava `albedoMap` sem textura nos elementos sem textura dedicada; sempre vincular textura válida na criação da instância zera os avisos `LitTextured` em `--benchmark` e captura.
- **Estado de câmera no modo leitura deve ser puro (`const`).** Separar `cameraPose(..., previewPendingOrbitStep)` (`const`) de `commitCameraFrame(...)` impede mutação de estado em quadros pulados.
- **Mailbox de áudio por snapshot com buffer triplo fecha rasgo lógico no SPSC.** Substituir atômicos isolados relaxed por `AudioStateMailbox` SPSC lock-free entrega snapshot inteiro ao callback SDL real sem rasgo sob TSan.
- **Medição oficial no `main` só entra com `load_average` controlado e código já commitado.** Recolher os JSONs em dois tempos (primeiro commit do código C++/CMake, depois coleta com `load < 4,0` e commit da base/documentação) garante proveniência exata do `commit` nos JSONs e elimina divergência de worktree paralelo com `main`.

## 17/12/2026 — J00.2 (veredito 8,2 — `0` graves, `1` médio `D2-M1`, `12` leves)

- **Limite de `load_average = 4,0` deixa passar base ruidosa (`VEREDITO-2` D2-M1).** A `load 1,44–2,33` (`< 4,0`), 5 de 6 configurações bateram `p99` `2,84–5,41 ms`, enquanto o juiz a `load 0,97–1,13` mediu `1,27–1,74 ms`. Lição: baixar `kMaximumAcceptableLoadAverage` (`1,2`) e validar estabilidade entre corridas antes de congelar base do portão de `±3%`.
- **Quadro pulado isolado não pode gerar amostra curta (`VEREDITO-2` D2-L1).** Registrar o tempo de uma tentativa com `beginFrame() == false` puxa o p99 para baixo; acumular a duração pendente até o próximo quadro desenhado reflete o engasgo real.
- **Revisão mecânica de nomes e destrutores antes do commit (`VEREDITO-2` D2-L2/L3/L4).** Checar `grep` de toda função citada no `RELATORIO`, comparar cada chave `"metodo"` contra o JSON emitido e verificar funções pré-existentes expandidas como `~RenderEngine` evita defeitos leves triviais.

## 17/12/2026 — J00.3 (entrega integrada em `12f15c6` e coleta a `load ≤ 1,18`)

- **Coletar base com `load ≤ 1,2` estabiliza as 6 configurações.** Baixar `kMaximumAcceptableLoadAverage` para `1,2` e aguardar `load ~0,4–1,1` trouxe `evo-sedan × simcade` de `3,42 ms` para `1,51 ms` e `popular-classico` de `5,41 ms` para `1,41 ms`, com reprodutibilidade `−3,54%` a `−0,41%` sem regressão de `> +3%`.
- **Não compilar paralelamente antes de medir.** O `verify.sh` sobe o `load_average` temporariamente; no `main`, coletar os 6 JSONs antes (ou após pausa de 90 s) e rodar o `verify.sh` depois evita contaminação de p99.
