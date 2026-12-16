# PLANO — J00 Infraestrutura e linha de base

Onda: J00 · Slug: `infraestrutura` · Base: commit `2f4bde4` (linha de base do jogo no git) · Autor: orquestrador (Opus 5.5) · 16/12/2026

## Objetivo

Criar o que é preciso para **medir** antes de otimizar: build com otimização, benchmark determinístico com JSON, contadores de render, matriz de capturas com comparação contra a base, e um `verify.sh` com cppcheck e TSan. Nenhuma mudança visual ou física de comportamento entra nesta onda.

## Pedidos cobertos

P1 (medir o perfil mínimo com proxy honesto), P4 (ciclo julgado), P5 (documentação para retomada), P8 (padrões nos portões).

## Escopo fechado

### 1. Passo 0 (já feito pelo orquestrador; o juiz confere)
- `.gitignore` com `game/build*/` genérico; commit `2f4bde4` com `game/` e `cpp-game-kit/`, sem builds nem `game/assets/generated/`.

### 2. `game/CMakePresets.json`
- Presets de configuração `debug`, `release`, `relwithdebinfo`, `sanitizer` (ASan+UBSan), `tsan`, todos com Ninja e a toolchain `cpp-game-kit/toolchain/clang-libcxx.cmake`.
- `binaryDir` = `game/build-<preset>` (coberto pelo `.gitignore`).
- **Release = `-O2 -DNDEBUG`** (definir `CMAKE_CXX_FLAGS_RELEASE`/`CMAKE_C_FLAGS_RELEASE`; o padrão do CMake é `-O3`). `-ffp-contract=off` continua vindo da toolchain em todos os presets; nunca `-ffast-math`.
- Presets de build e de teste correspondentes (`cmake --build --preset release`, `ctest --preset release`).
- Um build sem preset continua funcionando, mas um `CMAKE_BUILD_TYPE` vazio passa a emitir aviso no configure.
- O binário reporta o tipo de build (por exemplo, `vehiclecraft-game --version` ou campo no JSON do benchmark), para que nenhum número sem otimização passe despercebido.

### 3. Modo `--benchmark`
- Volta completa do piloto automático com carro, estilo, backend, resolução e preset de qualidade fixos. Até a J05 não existem presets de qualidade: o campo sai como `"padrao"`.
- **Determinístico:** cada quadro renderizado avança um tempo de simulação fixo (1/60 s = 2 passos de 120 Hz), independentemente do relógio. Mesmos argumentos → mesma sequência de quadros e mesmos contadores.
- **Sem limite de vsync:** renderiza no swapchain offscreen (headless), para medir trabalho e não apresentação. `vsyncs_perdidos` sai `null` no offscreen; se um modo em janela for implementado, ele reporta o número real.
- `--benchmark-repeats N` (padrão 5) e `--benchmark-out <arquivo.json>`; sem `--benchmark-out`, o JSON vai para a saída padrão.
- Mede e grava o **tempo de carregamento** (do início do processo até o primeiro quadro da volta).
- Grava o load average (`/proc/loadavg`) no início e no fim de cada repetição.
- Erros de argumento com mensagem em português, código de saída diferente de 0, como os demais argumentos.

**JSON de saída** (documentar o esquema no README do jogo e versioná-lo com `"esquema": 1`):

```json
{
  "esquema": 1,
  "build": {"tipo": "Release", "otimizacao": "-O2", "commit": "<hash ou desconhecido>"},
  "config": {"carro": "car.evo-sedan", "estilo": "arcade", "backend": "vulkan", "feature_level": 3,
             "resolucao": [1280, 720], "preset": "padrao", "repeticoes": 5},
  "carregamento_ms": 0.0,
  "repeticoes": [
    {"load_average": [0.0, 0.0], "quadros": 0,
     "quadro_ms": {"p50": 0, "p95": 0, "p99": 0, "max": 0, "media": 0},
     "cpu_ms": {"sim": {"p50": 0, "p99": 0}, "sessao": {}, "render_submissao": {}, "ui": {}},
     "gpu_ms": {"p50": null, "p99": null},
     "vsyncs_perdidos": null}
  ],
  "contadores": {"draw_calls": 0, "triangulos": 0, "textura_mb": 0, "buffers_mb": 0,
                 "passes_sombra": 0, "materiais": 0, "instancias_material": 0,
                 "metodo": {"draw_calls": "derivado|medido", "...": "..."}},
  "agregado": {"quadro_ms_p99_mediana_das_repeticoes": 0}
}
```

- `quadro_ms` = do início do quadro (latch) até a conclusão na GPU do quadro (ou retorno do `flushAndWait`), para que o tempo de GPU não fique fora.
- `gpu_ms` pelo `FrameInfo` do Filament quando o backend o fornecer; senão `null` com o motivo registrado no README.

### 4. Contadores de render
- Draw calls, triângulos, memória de textura (MB), memória de buffers de vértice/índice (MB), passes de sombra, materiais e instâncias de material.
- Se o Filament 1.82 não expuser um contador na API pública (conferir nos headers e citar o arquivo), **derive** de dados da cena (por exemplo: primitivas de renderables visíveis × passes; triângulos pela contagem de índices; MB pelas dimensões e formato das texturas carregadas). Cada contador declara seu `metodo` (`medido` ou `derivado`) no JSON e no README.
- Os contadores são determinísticos: dois benchmarks com os mesmos argumentos dão os mesmos números.
- Testes: sucesso (cena conhecida → contagem esperada) e erro (entrada inválida, por exemplo resolução zero ou carro inexistente, com mensagem em português).

### 5. Perfil mínimo emulado
- Backend OpenGL (4.1 core) com o `FeatureLevel` mais baixo do Filament 1.82 que renderiza a cena atual. Os níveis estão em `~/.cache/vehiclecraft-cpp/filament-1.82.0/include/backend/DriverEnums.h` (`FEATURE_LEVEL_0` = ES 2.0 … `FEATURE_LEVEL_3`).
- Argumento `--feature-level 0|1|2|3`, com erro em português se o backend não suportar.
- Registrar qual é o menor nível que funciona com os materiais atuais e o que quebra abaixo dele (captura como evidência).
- Se o OpenGL offscreen continuar devolvendo quadro em branco às vezes (README do jogo › Limites conhecidos), o benchmark detecta e reporta, em vez de medir quadro vazio. A correção em janela é da J03.

### 6. Matriz de capturas com comparação contra a base
- Script `game/scripts/capture-matrix.py` (Python 3 com Pillow e NumPy, já instalados e já usados por `compare-race-hud.py`).
- Matriz `sentinelas`: carros `car.evo-sedan`, `car.opala`, `car.popular-classico` × estilos `arcade`, `simcade` × telas menu, direção a 4 s de piloto automático, pausa, `--hud-demo` × câmeras perseguição, capô e órbita (na tela de direção) × backend Vulkan, 1280×720. Telas que não dependem do carro ou do estilo (menu, `--hud-demo`) rodam uma vez.
- Se a câmera não for selecionável por argumento, criar `--camera chase|hood|orbit` (com teste de sucesso e de erro).
- Saída em `captures/jogo/<matriz>/<data-hora>/` (fora do git) e uma **folha de contato JPEG de até 400 KB** por matriz.
- `--compare`: compara cada captura com `docs/gauntlet/jogo/base/` (diferença média por pixel e porcentagem de pixels acima de um limiar; documentar os dois limites e por quê). Código de saída diferente de 0 quando algum par passa do limite ou quando falta a base.
- `--update-base` grava uma base nova (JPEG) em `docs/gauntlet/jogo/base/`. Nesta onda o implementador gera a **base candidata**; ela vira base aprovada quando o veredito da J00 não apontar defeito nela.
- Também roda `python3 game/scripts/compare-race-hud.py` sobre a captura do `--hud-demo`.
- Prova de detecção: o RELATORIO mostra uma mudança plantada (por exemplo, cor do céu alterada num build temporário, ou uma imagem adulterada) sendo detectada pelo `--compare`, e a mudança desfeita.

### 7. `verify.sh` com cppcheck e TSan
- Usar os presets (`release` para o build `-Werror` principal, `sanitizer`, `tsan`).
- **cppcheck** (já instalado em `/usr/bin/cppcheck`) sobre `game/source` e `game/tests`, com `compile_commands.json`, falhando em achado nos nossos arquivos. Supressões só com motivo escrito num arquivo de supressões versionado.
- **TSan** sobre o binário de testes, cobrindo pelo menos o caminho do áudio (thread + atômicos). Se não existir teste que exercite a troca entre threads, criar um (sucesso) e um de erro onde fizer sentido.
- A ferramenta é externa e não é linkada, mas é dependência de verificação nova: registrar versão e licença numa **emenda ao ADR-34** (seção de ferramentas de verificação).
- O passo que confere escape hatches (item 8).

### 8. `.prumo/escape-hatches.json`
- Registrar as 2 anotações existentes (`PRUMO:ESCAPE_HATCH[filament-window]` em `game/source/render/src/render-engine.cpp`), com arquivo, linha aproximada, construção liberada, motivo e dono.
- `verify.sh` falha se houver anotação no código sem registro, registro sem anotação, ou `reinterpret_cast` fora de uma linha anotada. Conferir também por grep `goto`, `new `/`delete ` crus e `#define` de constante nos nossos arquivos (com teste de que o grep pega um caso plantado num arquivo temporário).

### 9. Linha de base medida (em Release)
- Benchmark com 5 repetições, máquina o mais livre possível (load average no RELATORIO) para:

  | Perfil | Backend | Feature level | Resolução | Carros × estilos |
  |---|---|---|---|---|
  | Mínimo emulado | OpenGL | o menor que funciona (item 5) | 1280×720 | `car.evo-sedan` × arcade, simcade; `car.opala` × arcade; `car.popular-classico` × arcade |
  | Alto | Vulkan | 3 | 1920×1080 | `car.evo-sedan` × arcade, simcade |

- Gravar os JSONs em `docs/gauntlet/jogo/base/benchmark/` (base de benchmark para o portão de p99 ±3 %).
- Tabela no RELATORIO no formato de [FORMATOS](../../FORMATOS.md) (seção Desempenho), cada número marcado "medido" ou "hipótese".

### 10. Documentação
- `docs/game/README.md`: como rodar com presets, o modo `--benchmark` e seu esquema JSON, os contadores e seus métodos, `--feature-level`, `--camera`, a matriz de capturas, o `verify.sh` novo.
- Emenda ao ADR-34 (ferramentas de verificação: cppcheck, TSan).
- `RELATORIO-1.md` no formato de [FORMATOS](../../FORMATOS.md), com a lista exata de arquivos tocados.

## Fora do escopo (não fazer nesta onda)

- Otimizar qualquer coisa, mudar visual, física, câmera ou HUD.
- Decompor `game-application.cpp` (é a J02). **Mas** o código novo vai para módulos próprios (por exemplo `source/app/src/benchmark-*.cpp`, `source/render/src/render-counters.cpp`), com só os ganchos mínimos no `game-application.cpp`; ele não pode crescer mais que ~40 linhas líquidas.
- Consertar o OpenGL em janela (J03).

## Critérios aplicáveis à nota da J00

- **10 Engenharia C++**, **11 Arquitetura e contratos**, **12 Documentação e retomada** (pesos renormalizados).
- O juiz verifica: os presets compilam e o Release é `-O2`; o benchmark roda, é determinístico nos contadores e recusa build sem otimização (ou o marca); a matriz de capturas roda, produz folha de contato legível e detecta a mudança plantada; o `verify.sh` roda cppcheck e TSan; o registro de escape hatches pega uma anotação órfã.

## Auditoria de linha de base (não entra na nota da J00)

O juiz da J00 faz também a **auditoria de linha de base nos 12 critérios**, com nota e defeitos por critério, numa seção própria do VEREDITO-1 ("Auditoria de linha de base"), com a linha do placar `"tipo":"auditoria"`. Os defeitos graves da auditoria viram itens do BACKLOG antes das ondas que dependem deles.

## Metas mensuráveis (aceite da J00)

| Meta | Como verificar |
|---|---|
| `cmake --preset release && cmake --build --preset release` verde, flags com `-O2` e `-ffp-contract=off`, sem `-ffast-math` | `compile_commands.json` do `build-release` |
| `bash game/scripts/verify.sh` verde com as etapas cppcheck, TSan e escape hatches | saída completa no RELATORIO |
| Benchmark: 2 execuções iguais dão contadores idênticos e o mesmo número de quadros | `diff` dos campos `contadores` e `quadros` |
| Benchmark gravado para toda a matriz do item 9 | JSONs em `base/benchmark/` |
| Matriz `sentinelas` roda sem erro no console e detecta a mudança plantada | log do script e código de saída |
| `compare-race-hud.py` com saída 0 | log |
| Nenhum arquivo novo acima de 350 linhas; nenhuma função nova acima de 40 linhas úteis | `wc -l` e revisão |
| Testes novos de sucesso e de erro para cada argumento/comportamento novo | `ctest` |

## Matriz de capturas e benchmark desta onda

- Capturas: matriz `sentinelas` (item 6), Vulkan, 1280×720, e o `--hud-demo` a 2000×1125.
- Benchmark: tabela do item 9.

## Riscos conhecidos

- Outra thread ("CAR PHYSICS") pode editar `game/` ao mesmo tempo ([B-03](../../BLOQUEIOS.md)). Não reverta mudanças que você não fez; use só os diretórios `build-<preset>`; liste no RELATORIO exatamente os arquivos que tocou.
- O OpenGL offscreen às vezes devolve quadro em branco: detectar e reportar.
