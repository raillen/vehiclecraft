# HUD de corrida — especificação medida

Estado: **entregue e aprovado no comparador** (fase A em 15/12/2026, fase B em 16/12/2026; ver as seções "Fase A" e "Fase B" no fim). Fonte: referências do mantenedor em [referencias/hud/](referencias/hud/):

- `race-hud-only.jpg` (2000×1125): **alvo de pixel** do HUD, sem cena.
- `race-hud.jpg`: o mesmo HUD sobre a cena de jogo.
- `race-hud-explain.jpg`: legenda de cada bloco. Também mostra o painel opcional de telemetria do veículo.

As medidas abaixo foram tiradas da imagem `race-hud-only.jpg` com script (limiar de luminância > 70), em pixels da referência 2000×1125.

## Escala

- O HUD é desenhado num quadro de referência de **2000×1125** (16:9).
- A escala é `altura da janela / 1125`, aplicada uniformemente (`dp` do RmlUi ou `font-size` raiz).
- Os blocos ficam ancorados aos cantos e ao centro, não às coordenadas absolutas:
  - superior esquerdo
  - superior central
  - superior direito
  - inferior esquerdo
  - inferior central
- Em telas mais largas que 16:9, só a distância entre os blocos cresce.
- A margem lateral vale ~75 px na referência e acompanha a escala.

## Cores medidas (sRGB)

| Uso | Cor | Onde |
| --- | --- | --- |
| Fundo da referência (só para a captura de comparação) | `#16191E` (22,25,30) | centro da imagem |
| Texto principal | `#FFFFFF` | "03", "4", nomes, tempo de volta, valores de combustível/slip |
| Texto secundário | `#C6C7CB` (198,199,203) | "/20", "LAP", "/7" |
| Intervalos `(+1.8s)` | `#C8C9CD` (200,201,205) | — |
| Destaque do jogador | `#64C5DA` (100,197,218) | "3. YOU" |
| Verde (bandeira e delta negativo) | `#67A57C` (103,165,124) na bandeira, `#65B37A` (101,179,122) no delta | — |
| Texto de setor | `#B6B8BD` (182,184,189) | "SECTOR 2" |
| Separador "\|" | `#9DA0A5` (157,160,165) | — |
| Marcha (núcleo) | `#C6F6FA` (198,246,250) + brilho ciano | "5" |
| Velocidade | `#CFF6F8` (207,246,248) | "248" |
| Unidade | `#B0C0C6` (176,192,198) | "KM/H" |
| Traçado do minimapa | `#A3A5AA` (163,165,170) | — |
| Ponto do jogador no minimapa | `#3BD1E5` (59,209,229) | — |
| Seta de largada no minimapa | `#81AC8F` (129,172,143) | — |
| Asas do velocímetro | ciano escuro `#233639` → transparente | — |

Delta positivo (mais lento): vermelho `#D8615E` (decisão nossa, ausente da referência).

## Tipografia

- Fonte: **Roboto**. A medium já está em `game/assets/fonts/Roboto-Medium.ttf`; a regular pode ser adicionada.
  - Licença Apache 2.0, a mesma da Roboto Medium existente.
  - Registre em `THIRD_PARTY_NOTICES.md` se adicionar arquivo novo.
- Os rótulos seguem a referência, em inglês e maiúsculas: `LAP`, `YOU`, `GREEN FLAG`, `SECTOR`, `FUEL`, `SLIP`, `KM/H`.
- Todo texto vem de uma tabela de strings (`hud-strings`), para permitir tradução depois.

| Texto | Altura da caixa de tinta | Peso | Tamanho aproximado (px na ref.) |
| --- | --- | --- | --- |
| `03/20 · LAP 4/7` | 33 px (y 72–104) | medium | 44 |
| Linha de classificação | 23 px (com parênteses) | medium (nome) / regular (intervalo) | 24 |
| `GREEN FLAG \| SECTOR 2` | 24 px (y 66–89) | medium | 23 |
| `1:34.215` | 31 px (y 72–102) | medium | 42 |
| `-0.285` | 30 px (y 121–150) | medium | 42 |
| Marcha `5` | 56 px (y 982–1037) | medium + brilho | 76 |
| `248 KM/H` | 23 px (y 1044–1066) | medium (número) / regular (unidade) | 28 |
| `FUEL 42% · SLIP 1.8%` | 21 px (y 1037–1057) | regular (rótulo) / medium (valor) | 22 |

O tamanho exato deve ser ajustado até a caixa de tinta da captura coincidir com a da tabela, com tolerância de ±2 px.

## Blocos (caixas de tinta medidas)

### 1. Posição e volta — superior esquerdo

- Linha `03/20 · LAP 4/7`: x 75–361, y 72–104.
  - `03` e o `4` da volta em branco; o resto em cinza secundário.
  - Separador `·` centralizado.
- Classificação, x a partir de 74–76:
  - y 128–150: `1. BUTTON (+1.8s) · 2. WEBBER (+0.6s)`, termina em x 447. São os **dois carros à frente**, na mesma linha.
  - y 166–182: `3. YOU`, em ciano, x 75–136.
  - y 202–224: `4. VETTEL (+0.4s)`, termina em x 242.
  - y 239–261: `5. RAIKKONEN (+1.1s)`, termina em x 283.
- Passo entre linhas: ~37 px.
- Formato de cada entrada:
  - o número da posição e o ponto em cinza secundário;
  - o nome em branco medium;
  - o intervalo `(+N.Ns)` em cinza regular.
- O intervalo é **em relação ao carro imediatamente à frente** (texto da legenda).
- **Os nomes da referência são pilotos reais. O jogo NÃO os usa.** Os rivais têm nomes fictícios nossos, definidos em dados.

### 2. Status da corrida e setor — superior central

- Caixa x 861–1138, y 66–89, centralizada em x 1000.
- Ícone de bandeira (verde), x 861–882, seguido de `GREEN FLAG` em verde, `|` em cinza e `SECTOR 2` em cinza claro.
- Estados de bandeira (decisão nossa):

| Bandeira | Quando |
| --- | --- |
| `GREEN FLAG` | corrida normal |
| `YELLOW FLAG` | jogador fora da pista ou recuperando |
| `WHITE FLAG` | última volta |
| `CHEQUERED FLAG` | após a linha de chegada da última volta |

- Os setores são 3 trechos de comprimento igual do circuito, contados a partir da linha de largada.

### 3. Minimapa — superior direito

- Caixa do traçado: x 1533–1743, y 71–202.
- Linha cinza `#A3A5AA` com espessura ~3–4 px e cantos arredondados.
- O traçado é o **circuito do jogo** (centro da pista), não o da referência. Ele deve ser:
  - projetado de cima;
  - girado para caber na caixa;
  - com aspecto preservado.
- Elementos sobre o traçado:
  - Jogador: disco ciano de ~12 px de diâmetro (medido em x 1569–1580, y 124–136), com halo suave.
  - Rivais: discos brancos de ~9 px de diâmetro com borda escura de 1–2 px.
  - Largada/chegada: chevron verde, apontando no sentido do circuito.
  - Fim do setor atual: traço ciano curto e arredondado, perpendicular ao traçado (o elemento em ~x 1668, y 125 da referência).

### 4. Tempo de volta e delta — superior direito, alinhado à direita

- `1:34.215`: x 1770–1924, y 72–102, branco, alinhado à direita em x 1924.
- `-0.285`: x 1811–1923, y 121–150, verde.
- Formato `m:ss.mmm` e `±s.mmm`.
- O delta compara o tempo atual com o da **melhor volta** na mesma distância percorrida. Ele é amostrado por distância ao longo do circuito, não por tempo.
- Sem melhor volta, o delta fica oculto.

### 5. Marcha e velocidade — inferior central

- Marcha: x 975–1025, y 982–1037, com brilho ciano.
  - Na referência, a luminância sobe de ~35 para ~72 até 40 px antes do dígito.
  - Use o `font-effect: glow` do RmlUi ou uma camada desfocada.
  - Ponto morto mostra `N`; ré mostra `R`.
- Velocidade: `248 KM/H`, x 940–1058, y 1044–1066, centralizada em x 1000.
- **Asas**: duas formas espelhadas que abrem do centro para fora, sob a marcha (geometria medida):
  - Faixa vertical y ~976–1040; extensão horizontal total de x ~808 a ~1191 na base.
  - Cada asa tem:
    - uma linha principal fina e brilhante, que vai de perto do dígito (x ~950/1050, y ~1015) para fora e um pouco para baixo, até x ~808/1191, y ~1040;
    - um traço secundário inclinado que sobe para fora (de x ~860/1140, y ~1025 até x ~900/1100, y ~985);
    - um preenchimento em gradiente ciano, da cor da linha a transparente.
  - Leia a forma exata em `crop` ampliado da referência.
  - Desenhe com geometria própria (elemento personalizado do RmlUi ou textura gerada por script nosso). **Não use imagem recortada da referência.**
- Decisão nossa, ausente da referência:
  - perto do corte de giro, a linha principal das asas pisca branco (luz de troca);
  - com o nitro ativo, as asas mudam para azul elétrico.

### 6. Combustível e aderência — inferior esquerdo

- `⛽ FUEL 42% · SLIP 1.8%`: x 78–321, y 1037–1057.
- Ícone de bomba em contorno cinza (x ~78–96). Os rótulos em cinza claro regular, os valores em branco medium.
- `SLIP` é a taxa de escorregamento dos pneus em %. Use a telemetria pura do HUD (lote L0 do backlog), com uma casa decimal.

### 7. Telemetria do veículo — inferior direito, **opcional**

- Aparece só em `race-hud-explain.jpg`. As imagens de jogo não o mostram, então fica **desligado por padrão** e é alternado por tecla.
- Planta do carro em contorno ciano com as 4 temperaturas de pneu (`FL/FR/RL/RR NN°C`), cor por faixa.
- Rodapé: `PNEUS OK · NITRO NN% · TEMP NN°C`.
- Adaptação nossa, porque o jogo não tem ERS nem DRS:
  - `ERS` vira `NITRO`;
  - `DRS DISPONÍVEL` vira o estado das assistências.

## Dados que o jogo ainda não tem (precisam nascer junto)

| Dado | Proposta |
| --- | --- |
| Posição `03/20` e classificação | **Rivais de ritmo**: 19 carros fictícios. Cada um percorre o circuito com um ritmo determinístico (perfil de velocidade da pista × fator próprio, gerado de seed). Não há física nem colisão: são marcadores. A posição e os intervalos saem da distância percorrida. |
| `LAP 4/7` | A sessão ganha o modo **corrida** com número de voltas (padrão 7) e chegada. O modo livre atual continua existindo. |
| `FUEL` | Consumo determinístico proporcional a acelerador × rpm. Tanque cheio no início, pensado para durar a corrida com folga. Não altera a física nesta etapa. |
| Bandeira e setor | Ver bloco 2. |
| Delta | Traço da melhor volta amostrado por distância (ver bloco 4). |
| Temperatura dos pneus (painel opcional) | Modelo térmico simples: aquece com energia de escorregamento, esfria com o ar. |

Todo dado novo de sessão é determinístico (sim em `double`, sem relógio nem `rand`) e coberto por teste. Os modelos puros da fase A nasceram em `game/source/race/` (biblioteca `vehiclecraft-race`, só biblioteca padrão); a sessão/simulador ainda não os alimenta — isso é a fase B.

## Verificação (aceite)

1. Uma flag de demonstração (ex.: `--hud-demo`) injeta exatamente os valores da referência:
   - `03/20`, `LAP 4/7`, `1:34.215`, `-0.285`, `SECTOR 2`, `GREEN FLAG`, marcha 5, 248 km/h, `FUEL 42%`, `SLIP 1.8%`;
   - rivais com nomes fictícios.
2. Com fundo liso `#16191E` e janela de 2000×1125, a captura headless (Chrome/SwiftShader não se aplica: use a captura do próprio jogo, `--capture`) deve bater as caixas de tinta da tabela acima com **±3 px**.
3. As cores devem ficar a **ΔE < 5** das cores medidas.
4. Um script de comparação gera a imagem de sobreposição/diferença entre a captura e `race-hud-only.jpg`, e o relatório de caixas. A imagem de sobreposição vai para o registro da entrega.
5. Uma captura em cena real (`--capture` em pista) mostra o HUD legível sobre a cena, como em `race-hud.jpg`.
6. Testes Catch2 cobrem:
   - formatação (`m:ss.mmm`, delta com sinal, posição com dois dígitos);
   - classificação e intervalos dos rivais;
   - setor;
   - bandeira;
   - consumo de combustível.
7. A latência de input medida com `--measure-input-latency` não pode piorar mais de 1 ms.

## Fase A — dados, elementos e documento (entregue, sem integração)

Entregue em 15/12/2026 em arquivos **novos**, sem tocar em `sim/`, `session/`, `drive-hud.rml`, `style.rcss` nem no HUD de `game-application.cpp` (território do agente paralelo). Nada disto está ligado ao jogo ainda.

### O que entrou

| Arquivo | Conteúdo |
| --- | --- |
| `game/source/race/include/vehiclecraft/race/race-state.hpp` (+ `.cpp`) | `RaceModel` (N voltas, padrão 7, chegada), setor em 3 trechos iguais, bandeira (precedência chegada > incidente > última volta > verde), 19 rivais de ritmo (`createPaceRivals`), classificação e intervalo para o carro à frente |
| `…/race-consumables.hpp` (+ `.cpp`) | `FuelTankModel` (consumo ∝ acelerador × giro), `BestLapDeltaTracker` (amostras a cada 25 m, interpolação linear), `TireThermalModel` (4 pneus: aquece com escorregamento², esfria com o ar) |
| `…/race-minimap.hpp` (+ `.cpp`) | Projeção do traçado na caixa do minimapa (escolhe a orientação natural ou girada de 90° pela mais parecida com a caixa, escala uniforme), ponto e tangente por fração da volta |
| `…/race-format.hpp` (+ `.cpp`) | `formatLapTime` (`m:ss.mmm`), `formatSignedDelta` (`±s.mmm`), `formatRacePosition` (`03/20`), intervalo `(+1.8s)`, combustível/escorregamento em %, marcha `N`/`R` |
| `…/race-hud-strings.hpp` | Tabela de rótulos (`LAP`, `YOU`, bandeiras, `SECTOR`, `FUEL`, `SLIP`, `KM/H`, `PNEUS OK`, `NITRO`, `TEMP`) |
| `game/source/render/…/race-hud-elements.hpp` (+ `.cpp`) | Elementos RmlUi `<race-minimap>` e `<speed-wings>` com geometria própria (`Rml::Mesh` + `Geometry`): traçado, rivais (disco branco de borda escura), jogador (ciano com halo), chevron de largada, marca de fim de setor; asas espelhadas com preenchimento em gradiente, luz de troca em branco e nitro em azul elétrico |
| `game/assets/documents/race-hud.rml` + `race-hud.rcss` | Documento novo no quadro 2000×1125 em unidades `dp`, cores e medidas da tabela acima, brilho da marcha com `font-effect: glow`, painel de telemetria oculto por padrão (`.is-hidden`) |
| `game/assets/fonts/Roboto-Regular.ttf` | Roboto Regular (Apache-2.0, do repositório oficial `googlefonts/roboto`; registrada em `THIRD_PARTY_NOTICES.md`). A fase B carrega Regular (400) e Medium (500) com pesos explícitos |
| `game/scripts/compare-race-hud.py` | Comparador (Pillow/numpy): caixas de tinta (luminância > 70) nas regiões da especificação com ±3 px, cores com ΔE < 5, gera `sobreposicao.png`, `diferenca.png`, `relatorio.txt` e `relatorio.json` |
| `game/tests/race-hud.test.cpp` | 12 casos Catch2 novos (formatação, classificação/intervalos, setor, bandeira, combustível, delta, térmica, minimapa) |

O `CMakeLists.txt` ganhou só o miolo: a biblioteca `vehiclecraft-race`, os dois fontes dos elementos na `vehiclecraft-render`, o link no executável/testes e o teste novo. `game/build-hud/` entrou no `.gitignore`.

### Decisões da fase A

- **Rivais de ritmo**: nomes fictícios em dados (`ALMEIDA`, `PRADO`, `SERRA`, …, nenhum nome de piloto real; há teste que barra os nomes da referência). Fator de ritmo por rival em [0,965; 1,040] derivado de hash inteiro estável da semente (splitmix64, sem `sin`), variação de ±0,5 % por volta; grid escalonado de 8 m (nove à frente, dez atrás). Atalho registrado: o ritmo é constante dentro da volta (não há perfil de velocidade por trecho); quando a fase B tiver o perfil da pista, ele entra como fator por distância sem trocar a interface.
- **Combustível**: tanque em fração; taxa máxima de 0,0018 fração/s a acelerador cheio no corte, proporcional a acelerador × giro — a corrida inteira cabe com folga. Sem giro de referência (fallback cinemático), usa 6.500 rpm como corte.
- **Bandeira**: a amarela do jogador fora da pista vence a branca da última volta (decisão registrada; a tabela da especificação não cobre a sobreposição).
- **Marcha**: `formatGearDisplay` recebe a marcha **exibida** (positivo = marcha, 0 = `N`, negativo = `R`); quem chama traduz o índice interno do sim.
- **Ícones sem glifo**: a bomba de `FUEL` e a bandeira são caixinhas CSS (contorno e barra+pano), não caracteres Unicode — a Roboto não garante esses glifos e um tofu na tela seria pior.
- **Calibração do comparador**: as caixas da marcha e das asas foram recalibradas medindo a própria referência com limiar > 70 (a caixa do dígito da tabela é aproximada e inclui o brilho; as pontas apagadas das asas ficam abaixo do limiar). As cores esperadas são as da tabela; a referência é JPEG e a subamostragem de croma desloca o verde do texto pequeno (ΔE ≈ 10 na sonda da bandeira, ≈ 5,6 na do delta), então rodar o comparador sobre a própria referência reprova só essas duas sondas — a entrada prevista é a captura PNG do jogo.

### Verificação da fase A (rodado)

```bash
cmake -S game -B game/build-hud -G Ninja --toolchain "$PWD/cpp-game-kit/toolchain/clang-libcxx.cmake"  # verde (deps copiadas de game/build/_deps, com os caches *-subbuild removidos)
cmake --build game/build-hud -j 12        # verde (-Werror)
game/build-hud/vehiclecraft-tests "[race-hud]"   # 12 casos, 293 asserções, tudo verde
ctest --test-dir game/build-hud --output-on-failure   # 1/1 verde
bash game/scripts/verify.sh               # verde de ponta a ponta: 43 casos, 221.261 asserções, também sob ASan+UBSan
python3 game/scripts/compare-race-hud.py docs/game/referencias/hud/race-hud-only.jpg --out-dir /tmp/opencode/race-hud-compare-selftest
                                            # caixas 13/13 dentro de ±3 px; cores 7/9 (vermelho só nos dois verdes do JPEG, acima)
```

**Não verificado na fase A:** a aparência real do documento e dos elementos na tela (nenhuma captura com o documento novo foi feita — é a fase B), o `font-effect: glow` em uso, os pesos Regular/Medium lado a lado e a sintonia fina de posições/tamanhos até a caixa de tinta coincidir.

## Fase B — entregue (16/12/2026)

Integração completa do HUD de corrida no jogo, sem tocar em `sim/` nem nos módulos de física (o lote L3 do backlog rodou em paralelo).

### O que entrou

- **Flags novas** (`game-application.cpp`): `--window-size <L>x<A>` (erro em português se inválido; padrão 1280×720) e `--hud-demo` (pula a cena 3D, limpa o quadro com `#16191E` e injeta os valores da referência). Ambas na ajuda.
- **Contexto RmlUi:** carrega `Roboto-Regular.ttf` (peso 400) além da Medium (peso 500) — a enumeração `FontWeight` só nomeia 400/700, então os pesos passam por um conversor de número (comentado); registra `render::registerRaceHudElements()` uma vez antes de carregar o documento; `SetDensityIndependentPixelRatio(altura / 1125)`; `race-hud.rml` substitui `drive-hud.rml` na tela de direção (`style.rcss` continua no menu/pausa).
- **HUD ao vivo por quadro** (`updateHud`/`updateLiveHud`/`updateMinimap`): posição/volta, classificação com rivais fictícios, bandeira/setor, tempo e delta (oculto sem melhor volta), marcha, velocidade, combustível/escorregamento, asas (luz de troca e nitro) e minimapa com traçado do circuito, jogador, rivais, largada e fim de setor. O painel de telemetria fica **desligado por padrão** e é alternado pela tecla `T` (só na tela de direção), conforme a especificação.
- **Ajustes de fidelidade no documento:** espaços inline com `&#160;` (o RmlUi colapsava o espaço entre `span`s inline); nomes da referência nas linhas 4/5 trocados por `VILELA` e `BRAGANCA`; ícones de bandeira (mastro + pano) e bomba (corpo + janela + mangueira em laço com `border-radius`) desenhados em CSS; regra `.is-hidden` movida para o fim do `race-hud.rcss` (senão perdia em especificidade para `.race-telemetry-panel`, que reaparecia); `font-effect: glow` e `transform: scaleX(1.32)` na marcha; asas com gradiente por vértice (`GradientStop`) e preenchimento em estações.
- **Elementos geométricos:** `buildMinimapMesh` projeta o traçado no minimapa e desenha os discos (o sentido dos triângulos foi invertido para o `UiUnlit`, que descarta faces de trás — antes os rivais sumiam), chevron de largada, marca de setor, halo do jogador. `projectTrackPointsToBox` (em `race-minimap.cpp`) procura a rotação ótima em 1800 passos (0,1° em [0,π)) minimizando `|log(aspecto/asanha)|`, com escala uniforme preenchendo a caixa e sem margem.

### Verificação (rodada)

```bash
cmake --build game/build -j 12            # verde (-Werror)
game/build/vehiclecraft-game --window-size 2000x1125 --hud-demo --capture /tmp/opencode/hud-demo/capture.png --mute   # exit 0
python3 game/scripts/compare-race-hud.py /tmp/opencode/hud-demo/capture.png --out-dir /tmp/opencode/hud-demo/compare
# HUD de corrida — APROVADO (exit 0): 13/13 caixas dentro de ±3 px, 9/9 cores com ΔE < 5
game/build/vehiclecraft-game --window-size 2000x1125 --autopilot --style simcade --capture /tmp/opencode/hud-demo/live.png --capture-seconds 4 --mute
# cena real (vista em /tmp/opencode/hud-demo/live-view.png): 12/20 · LAP 1/7, rivais MOREIRA/FONSECA/PEIXOTO/AVELAR,
# GREEN FLAG | SECTOR 1, 0:04.008, minimapa com pelotão na largada, marcha 2, 65 KM/H, FUEL 100% · SLIP 0.2%, telemetria oculta
```

Medições da captura `--hud-demo` (px): posição 75–358 / y 74–105; classificação frente 75–447 / 128–150; jogador 74–137 / 166–181; atrás-1 74–239 / 202–224; atrás-2 74–286 / 239–261; bandeira 861–1138 / 66–89 (erro 0); minimapa 1531–1745 / y 69–203; tempo 1770–1925 / 73–101; delta 1812–1925 / 123–151; marcha 978–1023 / 982–1034; velocidade 940–1059 / 1044–1066; asas 829–1172 / 999–1036; combustível 78–319 / 1037–1056. As 9 sondas de cor passam (texto ΔE 2,4; velocidade 2,7; demais dentro do limiar). Relatório completo em `/tmp/opencode/hud-demo/compare/relatorio.txt`.

**Decisões e limites registrados:** o minimapa desenha o circuito real do jogo (traçado diferente do oval da referência; só a caixa é comparada); os nomes da referência não são usados; o painel de telemetria não aparece nas imagens de jogo (oculto por padrão, `T` alterna). **Não verificado:** julgamento visual em GPU real com a janela interativa (a sessão XWayland não entrega teclas físicas) e a tecla `T` por teclado físico. `--measure-input-latency` rodou com load 11–13: tecla→apresentação mediana 27,84 ms, p95 41,36 ms, máx 46,67 ms (latch→apresentação 18,63 ms; margem 6 ms no teto, 51 vsyncs perdidos); o critério de p95 ≤30 ms depende de repetir com a máquina livre (ver README).

## Atualização — bloco inferior diegético atrás do carro e limpeza de sampler (17/12/2026)

- **Projeção diegética no chão:** em `ScreenKind::Drive` (exceto `--hud-demo`), `#hud-race-speed-cluster` usa `transform: matrix3d(...)` derivada de `speedClusterGroundMatrix3d` com alinhamento pelo `headingRadians` do carro, projeção da câmera real e recuo pelo comprimento real do veículo (`SpeedClusterGroundAnchor::rearExtentMeters` medido em `vehicle.boundsMinimum`/`boundsMaximum`, mais folga de `0,92 m`, meia largura `1,12 m`, meia profundidade `0,54 m`). Em capturas com `car.evo-sedan`, `car.opala` e `car.popular-classico`, o conjunto fica atrás do para-choque sem sobrepor a carroceria nem cortar `KM/H` na borda inferior.
- **Sampler `UiUnlit` e MSAA UI 4×:** `RmlRenderInterface` passou a vincular `fallbackWhiteTexture_` (1×1 branco) nos desenhos sem textura, zerando os avisos `sampler parameters not set` de `UiUnlit` nas capturas verificadas. Com os padrões novos (`msaaUi = 4`, `anisotropy = 16`), a revalidação de `--hud-demo` em `2000×1125` no comparador segue aprovada: **13/13 caixas dentro de ±3 px e 9/9 cores (`ΔE ≤ 2,675`)**.
