# Especificação de dirigibilidade do jogo C++ (semi-sim e arcade)

Status: **implementada** (15/12/2026). Fonte da verdade da física do jogo C++ a partir do [ADR-36](../decisoes/adr-36-fisica-do-jogo-em-cpp.md).
Os 9 testes de aceite passam em `game/tests/handling.test.cpp`; os valores de ajuste alterados na implementação
estão registrados ao fim de cada seção afetada.

## Proveniência e licença (ler antes de implementar)

As referências de **sensação** são *Race Driver: GRID* (2008) e *Forza Horizon 4* para o semi-sim, e *Need for Speed Underground 2* para o arcade. Lemos a documentação de dois projetos GPL-3.0 que reimplementam esses jogos: [drig-race-driver](https://github.com/PipeKnight/drig-race-driver) (GRID) e [overbright](https://github.com/j0braun/overbright) (NFSU2).

O VehicleCraft é MIT. Por isso:

- **Nenhum código, tabela ou constante desses projetos entra aqui.** Esta ficha descreve *comportamentos* com palavras nossas. Os números são **nossos valores de ajuste**, na mesma ordem de grandeza do comportamento observado, e podem mudar no teste ao volante.
- Quem implementa **não abre** os repositórios de referência. Trabalha só com esta ficha.
- Nomes, marcas, carros, pistas e arte desses jogos não entram no projeto. Só a mecânica.

## Princípios comuns

- Passo fixo de 120 Hz, determinístico, sem relógio nem aleatoriedade (regra do kit).
- Entradas de teclado são binárias. A **suavização da entrada** (média móvel e taxa de giro do volante) é o que dá a sensação de "volante" no teclado; ela faz parte da física e é testada.
- Cada mecânica tem um valor `kNome` próprio, com comentário de uma linha dizendo o que faz e `design-range` como proveniência.

## Entradas novas

| Entrada | Teclado | Controle | Usada em |
|---|---|---|---|
| Nitro | `N` ou `Shift` esquerdo | botão A / Cruz | arcade |
| Subir / descer marcha (câmbio manual) | `E` / `Q` | RB / LB | semi-sim |
| Alternar câmbio automático/manual | menu de pausa | menu de pausa | semi-sim |
| Assistências TCS / ESP / ABS | menu de pausa | menu de pausa | semi-sim |

## 1. Semi-sim (GRID 2008 + Forza Horizon 4)

Evolui o modelo `Simcade` atual (pneu progressivo, elipse de atrito, ABS/TCS/ESC, contraesterço assistido). O alvo é um carro **com peso**, em que a transferência de carga muda o equilíbrio, mas que perdoa: a derrapagem é progressiva e recuperável.

### 1.1 Relaxação do pneu (GRID)
O ângulo de deriva de cada eixo **não salta** para o valor cinemático: ele o persegue com comprimento de relaxação `kTireRelaxationLengthMeters = 0.45`.
`dα/dt = (|v_eixo| / σ) · (α_cinemático − α)`, com `|v_eixo|` limitado por baixo em 1 m/s. Integre com o passo exato (`α += (α_cin − α)·(1 − exp(−|v|·dt/σ))`) para ser estável. O estado `α` dianteiro e traseiro entra em `DynamicsMotion`.
**Efeito:** a frente responde com um atraso curto e natural; trocas rápidas de direção não são "digitais".

### 1.2 Sensibilidade à carga
O coeficiente de atrito de cada roda cai com a carga: `μ_efetivo = μ · (1 − kLoadSensitivity · (N/N_estático − 1))`, `kLoadSensitivity = 0.12`, limitado a `[0.75·μ, 1.15·μ]`.
**Efeito:** frear entrando na curva dá aderência à frente (tira da traseira); acelerar na saída faz o inverso. É o que dá vida à transferência de carga.

### 1.3 Queda ao deslizar
Quando o uso da elipse de atrito passa de 1, a força volta para a elipse e ainda cai: `fator = 1 − kSlideGripDrop · clamp(uso − 1, 0, 1)`, `kSlideGripDrop = 0.12`.
FH4 é generoso: a queda é pequena, então o carro desliza mas não "solta" de vez.

### 1.4 Downforce
`F_down = 0.5 · 1.225 · ClA · v²`, dividida 45 % frente / 55 % traseira. `ClA` vem do resumo físico quando houver; sem ele, `kFallbackLiftAreaSquareMeters = 0.25`. Soma às cargas verticais antes do pneu.

### 1.5 Assistências como penalidade quando desligadas (GRID)
As três ligadas por padrão. Desligar não remove o modelo atual; acrescenta o comportamento cru:

| Assistência desligada | Efeito |
|---|---|
| Controle de tração | Desliga o limitador de tração atual. Além disso, com acelerador pleno abaixo de 15 m/s, as rodas motrizes perdem até `kRawWheelspinGripLoss = 0.35` da aderência longitudinal e lateral (máximo parado, zero a 15 m/s). Dá patinada e saída de traseira em tração traseira. |
| Controle de estabilidade | Desliga o ESC atual. O teto de yaw do §1.7 sobe para `kYawRateCeilingNoStability`. |
| Freio assistido (ABS) | Desliga o ABS. Freio pleno **sem** acelerador por mais de `kLockupDelaySeconds = 0.3` trava as rodas: aderência × `(1 − kLockedGripLoss = 0.25)` e a força lateral da frente cai para 20 %, então o carro segue reto. Soltar o freio destrava na hora. |

**Valor ajustado na implementação (15/12/2026):** a fração lateral da frente com as rodas travadas é **10 %**
(`kLockedFrontLateralShare = 0.1`), não 20 %. Com 20 %, no teste de aceite nº 1 a guinada residual ficava em
~35 % da guinada com ABS ao fim de 0,5 s de frenagem em curva estabelecida; com 10 %, fica em ~23 %.

### 1.6 Direção assistida no teclado (GRID)
Já existe (ADR-28: o contraesterço mede a direção pelo eixo dianteiro). Mantenha. Acrescente a **suavização de entrada** do §2.1 (mesmos parâmetros, `kSteerRateDegreesPerSecond = 150` no semi-sim).

### 1.7 Teto de yaw (Forza)
Limite a aceleração angular de yaw a `kYawAccelerationCeilingRadiansPerSecondSquared = 7` (com ESC) e `11` (sem ESC). Contraesterçando com deriva acima de 0,1 rad, o teto sobe 40 %. Isso corta o "pião instantâneo" sem matar o drift.

### 1.8 Câmbio
Automático por padrão (o atual). Manual: `E`/`Q` ou RB/LB sobem e descem, ré abaixo da primeira com o carro quase parado. No manual, o motor bate no limitador (corte de injeção no `redline`). Troca leva `kShiftDurationSeconds = 0.15` sem tração. *(“Quase parado” operacionalizado como |v| ≤ 0,3 m/s, a mesma banda morta do pedal de freio.)*

### 1.9 Burnout na largada
Acelerador **e** freio juntos abaixo de 4 m/s: as rodas da frente seguram, as motrizes traseiras giram (rpm sobe, força nula, telemetria marca derrapagem). Só em tração traseira ou integral.

## 2. Arcade (NFSU2)

**Troca o modelo cinemático atual** pelo modelo dinâmico (`DriveDynamics`), com assistências de arcade por cima. O carro passa a ter câmbio, rpm e yaw de verdade. O estado de drift do ADR-30 continua existindo como estado de jogo (HUD, pontuação futura), mas é **mantido pelas forças** abaixo, não por cinemática.

### 2.1 Direção (o coração da sensação)
1. **Média da entrada:** guarde a média móvel da entrada de direção numa janela de `kSteerInputWindowSeconds = 0.5` (amostrada a cada passo). Segurar a tecla faz a média crescer ao longo de meio segundo.
2. **Ângulo máximo pela velocidade:** `maxAngle(v)` interpolado de `kSteerLockAtRestDegrees = 38` parado até `kSteerLockAtTopSpeedDegrees = 3.5` a 75 m/s (curva suave, mais rápida no começo: use `38 · (1 / (1 + v/9)) ` limitado por baixo em 3,5).
3. **Ganho da média:** o ângulo é `maxAngle × ganho(|média|)`, com ganho de 1 (média 0) a `1.3` (média 1). Tocar a tecla vira pouco; segurar vira mais.
4. **Bônus de pedal:** sem acelerador o ângulo cresce até 40 %; freando, até 60 %. O bônus some com a velocidade (100 % parado, 30 % a 60 m/s).
5. **Contraesterço automático:** se a entrada tem sinal oposto à deriva do carro durante um drift, ou se |deriva| > ângulo pedido, o ângulo vira `min(|deriva|, 45°) × c(|entrada|)`, `c` de 0,5 a 0,95. As rodas apontam para onde o carro vai.
6. **Teto e taxa:** ângulo final limitado a 45°. As rodas se aproximam do alvo a `kSteerRateDegreesPerSecond = 170`, × fator da velocidade (1 parado, 0,35 a 60 m/s), × **reforço de toque**: por 0,15 s depois de apertar ou inverter a tecla, a taxa vale até 1,5×.
7. Ackermann: a roda interna vira δ, a externa `L·δ / (L + δ·W)`. A pose (`CarPose`) leva os dois ângulos e o render os aplica no pivô `wheel-steer` esquerdo e direito; o fallback cinemático também preenche os dois (trilha = 2 × meia largura).

### 2.2 Freio de mão e drift
1. Freio de mão aplica força só atrás (como hoje).
2. **Rampa de aderência traseira:** um fator `rearGripFactor` em `DriveState` cai a `20/s` até 0,5 com o freio de mão seguro e volta a `1,5/s` até 1 ao soltar. Ele multiplica a aderência lateral traseira. Um toque curto já solta a traseira; soltar devolve a aderência em menos de meio segundo.
3. **Estado de drift:** entra com |deriva| > 15° acima de 12 m/s; sai abaixo de 5°. (Substitui o gatilho atual do ADR-30, mantendo o tipo `ArcadeDrift`.)
4. **Assistente de drift:** com o carro em drift, duas ou mais rodas no chão e `deriva × yaw > 0` (a traseira está saindo), aplique um torque de yaw contrário `−k · g(|deriva|) · ω`, `k = 6 · I_z` por segundo, `g` de 0 (0°) passando por 0,45 (30°) até 1 (60°+). Isso segura o ângulo sem deixar virar pião.
5. **Aderência traseira no drift:** durante o drift, a aderência lateral traseira vale `0,95 − 0,2 · clamp(|deriva|/45°, 0, 1)`. Acelerar no drift empurra a traseira para fora; tirar o pé fecha a curva.
6. O alvo de ~30° do ADR-30 vira **consequência**: com acelerador e contraesterço, o equilíbrio entre 2.2.4 e 2.2.5 deve parar entre 20° e 40°.

**Valores ajustados na implementação (15/12/2026):** com `k = 6` constante e a aderência de 2.2.5 como escrita,
o equilíbrio de 2.2.6 **não existe** entre 20° e 40°: o torque do assistente a `ω` de equilíbrio exigiria da
dianteira mais força do que o pneu entrega (a transferência de carga do acelerador piora a conta). Ajustes:
`k` base de **2,0/s** (`kDriftAssistantYawDampingPerSecond`), com termo de captura de **+4,0/s** que entra
acima de 0,8 rad/s de yaw e satura em 1,6 rad/s — o teto continua sendo os 6/s da ficha, mas só na captura de
um pião iminente; e a aderência traseira no drift vale **`0,85 − 0,22 · clamp(|deriva|/45°, 0, 1)`**. Com
isso o teste de aceite nº 5 fica 2,7 s na banda de 20–40° (pilotando com pulsos de contraesterço), sem passar
de 41,2°.

**Fallback cinemático (implementado em 15/12/2026):** o carro sem resumo físico utilizável continua no
`stepArcadeModel` cinemático, agora com a rampa de `rearGripFactor` de 2.2.2, o estado `arcadeDrift` por
`nextArcadeDrift` (2.2.3), a duração do drift e o bônus de nitro de 2.4 e Ackermann (§2.1.7).

### 2.3 Aderência e estabilidade
- Aderência base de arcade: `μ × 1.25` (pneu de arcade).
- **Relaxação do pneu no arcade (lote L2, backlog F2):** o semi-sim usa 0,45 m (§1.1); o arcade persegue o ângulo cinemático sobre **`kArcadeTireRelaxationLengthMeters = 0.30` m**, com o mesmo passo exato. Em regime permanente a relaxação não muda a força (o ângulo relaxado converge ao cinemático); o efeito é no transitório — um toque de tecla não salta o pneu para o escorregamento cheio num passo.
- **Sensibilidade à carga e queda ao deslizar no arcade (lote L2, backlog F3):** ligadas com ganhos reduzidos — `kArcadeLoadSensitivity = 0.08` (banda `[0.80, 1.12]`, contra 0,12 e `[0.75, 1.15]` do semi-sim) e `kArcadeSlideGripDrop = 0.08` (contra 0,12).
- **Contraesterço automático só com movimento (ajuste do lote L2):** o override do §2.1.5 exige `|v| > 3 m/s`; abaixo disso o quociente de deriva é ruído numérico (o carro mal translada) e a direção é só a tecla suavizada.
- **Teto de yaw:** aceleração angular de yaw limitada a 9 rad/s²; ao contraesterçar com deriva acima de 0,1 rad, 14 rad/s².
- **Amortecimento de giro em baixa e no ar (lote L3, backlog F4):** nos dois estilos, no ar (`isAirborne`) o yaw
  decai exponencialmente a `kAirborneLowYawDampingPerSecond = 4,0/s` abaixo de
  `kAirborneLowYawLimitRadiansPerSecond = 0,5 rad/s` e a `kAirborneHighYawDampingPerSecond = 0,8/s` acima
  (teto de perda ~30 %/s na faixa alta). Medido em 0,5 s de voo: yaw 0,4 → 0,054 rad/s nos dois estilos;
  yaw 1,0 → 0,670 rad/s nos dois.
- Downforce do §1.4 com `ClA × 2`.
- TCS, ESC e ABS sempre ligados e sem menu. A deriva que o ESC corrige começa em 25° (para não matar o drift).

### 2.4 Nitro
- Garrafa de 0 a 1, cheia na largada e no começo de cada volta.
- Segurando `N`: gasta `1/5` por segundo (5 s de garrafa), torque do motor × `1.45`, e o limitador de velocidade sobe 12 %. *(A garrafa só drena com o acelerador apertado; sem acelerador não há torque a multiplicar.)*
- Recarga lenta fora do uso: `+0,02/s` e `+0,1` a cada drift concluído com mais de 1,5 s.
- HUD: barra de nitro no canto, com o mesmo estilo dos outros mostradores.

### 2.5 Câmbio e motor
Automático sempre. Troca 100 rpm abaixo do redline. Sem corte longo: troca de 0,08 s.

**Valores ajustados na implementação (lote L1, backlog F1):** a redução de marcha do automático do arcade
exige **histerese dupla** — a marcha menor só entra se o rpm dela ficar abaixo de
`kArcadeDownshiftMaximumRedlineShare = 0.82` do redline (com o limitador levantado pelo nitro incluso) **e**
se a força dela superar a atual por `kArcadeDownshiftForceMarginFraction = 1.15`; cada marcha é segurada por
no mínimo **`kArcadeMinimumGearHoldSeconds = 0.5` s** (`timeInCurrentGearSeconds` em `DriveState`). Nunca se
reduz para uma marcha que passaria do corte na velocidade atual (válido também no semi-sim automático).
Sem isso a caixa caçava 1↔2 perto do redline: medido antes, 243 trocas e 71,1 % do tempo em corte em 20 s de
aceleração plena no Evo (topo de 88,2 km/h, 0–100 nunca); depois, 4 trocas, 1,7 % em corte, 0–100 em 5,96 s e
231,1 km/h em 60 s (Opala: 205 → 3 trocas, 75,0 % → 1,3 %, 0–100 em 11,05 s, 194,0 km/h; nitro a 20 s soma
+25,9 km/h no Evo e +19,2 km/h no Opala, contra ~0 km/h antes no Evo).

### 2.6 Física vertical e voo (ambos os estilos)
O estado do carro (`DriveState`) carrega `heightMeters`, `verticalVelocityMetersPerSecond`, `groundSlope`,
`isAirborne` e `landingImpulseMetersPerSecond` (física em 15/12/2026; pouso, lançamento por crista e filtro visual
do lote L3 em 16/12/2026, backlog F4/F10):
- **Em contato**, a altura segue o terreno sob os eixos (inclinação em `groundSlope`) e descidas de até
  `kGroundDropOffMeters = 0.2` por passo são absorvidas pela suspensão (as células do terreno exportado chegam a
  ~0,11 m/passo a 40 m/s). A velocidade vertical de acompanhamento do solo é limitada a
  `±kMaximumGroundFollowVerticalSpeedMetersPerSecond = 1,5 m/s` (F10); um degrau abrupto não reporta `vv` de
  lançamento.
- **Crista/lombada (F4):** em contato, sem queda de degrau, com `vv > 0` e `landingImpulseMetersPerSecond == 0`, o
  carro passa a balístico quando a aceleração vertical implícita do solo
  `(vv_acompanhamento − vv_anterior)/dt` cai abaixo de
  `−kCrestLaunchMinimumDownwardAccelerationMetersPerSecondSquared`, com o limiar em **2·g = 19,62 m/s²**
  (desvio em relação a “mais rápido que g” da proposta: as dobras da grade bilinear de 8 m do terreno geram picos
  de ~14 m/s² e lançamentos curtos em pista normal; a lombada de 0,16 m a 30 m/s passa de −35 m/s²). Na lombada a
  30 m/s, medido nos dois estilos: 40 passos aéreos, `maxVv = 1,77 m/s`, `maxVv` no solo = 1,5 m/s, altura máxima
  0,177 m (limite 0,35 m).
- **Em voo** (queda maior que `kGroundDropOffMeters`, crista ou já em voo): gravidade de 9,81 m/s² e, no ar, só
  atua o arrasto aerodinâmico — sem pneu, freio, inclinação ou lombada; `groundSlope` congela, o assistente de
  drift desliga e o amortecimento de yaw da §2.3 (4,0/s abaixo de 0,5 rad/s, 0,8/s acima) se aplica aos dois
  estilos.
- **Pouso (F4):** quando a balística encontra o chão, `landingImpulseMetersPerSecond` recebe a velocidade de
  impacto (`|vv|`, zerado a cada passo) se `|vv| > kLandingImpactMinimumVerticalSpeedMetersPerSecond = 1,5 m/s`;
  nesse caso o `vv` pós-pouso é a restituição única `kLandingRestitution = 0,12 × |vv|` para cima (senão zera), e o
  passo seguinte permanece em contato (o impulso não reabre voo). Medido na queda de 1 m a 10 m/s: impacto
  4,4145 m/s, `vv` pós-pouso 0,52974 m/s (0,12×), impulso 4,4145 m/s, 10 passos seguintes no chão.
- **Filtro visual da altura (F10):** `DrivingSession::stepAttitudeAndWheels` mantém uma mola/amortecedor de 2ª
  ordem sobre `state_.heightMeters` com `ω = 9,0 rad/s` e `ζ = 1,0` (criticamente amortecido) em
  `visualHeightMeters_`/`visualVerticalVelocityMetersPerSecond_`; `carPose` e `cameraPose` usam essa altura
  visual e a física (`DriveState::heightMeters`) não muda. O valor difere do `ω=18, ζ=0,7` sugerido porque, com
  a balística de F4 (pico físico 0,177 m), `ω=18, ζ=0,7` deixava o pico visual em ~0,177 m e estourava o teto de
  0,12 m de F10; com `ω=9, ζ=1` o pico medido na lombada a 30 m/s fica em 0,117 m (arcade) e 0,119 m (sim-cade),
  sem inversão negativa (mínimo 0) e passo máximo ~0,0047 m (limite de 0,01 m em 1 cm).
- **Interpolação visual:** a sessão guarda o estado anterior ao último passo fixo e `carPose`/`cameraPose`
  interpolam pose, altura (visual), atitude e curso das rodas pela fração do passo pendente
  (`interpolationFraction()`, usada pelo laço interativo); a simulação continua em 120 Hz determinísticos e
  `interpolation = 1` devolve o estado atual exato.

## Testes de aceite (Catch2, `game/tests/handling.test.cpp`)

Cada item é um teste com comandos gravados em passo fixo:

| # | Cenário | Esperado |
|---|---|---|
| 1 | Semi-sim, freio pleno sem ABS a 25 m/s por 0,5 s, virando | rodas travadas: yaw < 30 % do mesmo cenário com ABS |
| 2 | Semi-sim RWD, acelerador pleno parado sem TCS | uso de aderência traseira > 1 nos primeiros 0,5 s; com TCS, ≤ 1,05 |
| 3 | Semi-sim, troca rápida de direção a 20 m/s | |yaẅ| nunca acima do teto do §1.7 |
| 4 | Semi-sim, relaxação | após um degrau de direção, a força lateral dianteira atinge 63 % do valor final em `σ/v` ± 20 % |
| 5 | Arcade, freio de mão 0,4 s + virar a 25 m/s, depois acelerador e contraesterço por 3 s | entra em drift e a deriva fica entre 20° e 40° por pelo menos 2 s, sem pião (deriva < 80°) |
| 6 | Arcade, tecla de direção tocada 1 passo vs. segurada 0,6 s | ângulo segurado > 1,2× o tocado; ângulo a 50 m/s < 25 % do ângulo parado |
| 7 | Arcade, nitro | velocidade a 4 s com nitro ≥ sem nitro + 8 km/h; garrafa vazia após 5 s e nitro sem efeito |
| 8 | Ambos | determinismo: mesma sequência, mesmo estado bit a bit (o teste atual continua) |
| 9 | Ambos | piloto automático com controle de velocidade completa 2 voltas: freio/acelerador em frações medidas, desvio da linha e razão arcade/sim-cade ≤ 1,30 (medido 1,21 após L2) |

**Testes além dos 9 (lotes L0–L2):** caixa automática do arcade sem caça 1↔2 nos carros reais do contrato
(F1: trocas, fração em corte, 0–100, topo em 60 s e ganho de nitro em 20 s); relaxação transitória do arcade
(a força dianteira atinge 63 % em `σ/v ± 30 %` com `σ = 0.30` m, F2); varredura em regime a 20 m/s com
velocidade fixada e rotação do quadro emulada (F2/F3: aceleração lateral suave até o pico do pneu, sem salto
de deriva; medido no Evo arcade 0,43 g a 2° e 0,76 g a 4° de volante, uso de aderência 0,88 a 4° e 1,48 a 14°);
visão de telemetria do HUD como função pura (`driveTelemetryViewOf`: faixas de aderência em 0,90/1,10, luz de
troca a 300 rpm do redline, assistências que agiram no passo, duração do drift — G2); física vertical do L3
(F4/F10): queda de 1 m e restituição/impulso de pouso, yaw aéreo a 0,4 e 1,0 rad/s em 0,5 s nos dois estilos,
lombada de 0,16 m a 30 m/s (≥6 passos aéreos, contenção de `vv` no solo, altura/impulso visual 0,06–0,12 m,
atitude e câmera finitas) e pista plana com autopilot 10 s (0 passos aéreos, `vv` no solo ≤0,5 m/s; o terreno de
`circuit.json` foi achatado porque as ondulações exportadas já geram ~0,75 m/s de `vv` a 22 m/s). O teste 8 inclui
`landingImpulseMetersPerSecond` no estado bit a bit.
O piloto automático (`DrivingSession::autopilotInput`, backlog G1) persegue a linha de centro com lookahead
`6 + 0.55·v` m e controla a velocidade por um perfil de frenagem sobre a curvatura à frente
(`v² = v_curva² + 2·a·d`, `a = 5,0 m/s²`, alvo lateral de 7,0 m/s² no sim-cade e 6,5 m/s² no arcade, teto de
55 m/s): freia acima do alvo +1 m/s, acelera abaixo de −0,5 m/s e rola na faixa. A curvatura usa as tangentes
do circuito sobre o arco real (o espaçamento dos samples varia). Tempos de volta medidos com esse piloto
(2ª volta, Evo): sim-cade 38,69 s (freio 20,9 %, desvio máximo 2,2 m); arcade 47,88 s após o L1, 46,83 s após
o L2 e 46,58 s após o L3 (razão 1,204; freio 2,1 %, desvio máximo 7,37 m — a causa medida é a excursão de linha
do arcade com a tecla binária, não o conjunto motriz, que após o L1 tem o mesmo 0–100/topo do sim-cade em reta).
O `vehiclecraft-game --autopilot` imprime a 1ª volta (largada parada): 0:40,642 no sim-cade e 0:48,992 no arcade.

O teste de paridade com o TypeScript (`golden-parity.test.cpp`) saiu junto com `tests/golden/`: a física do jogo deixou de ser porte do TypeScript (ADR-36). Os testes de contrato e de piloto usam os assets exportados (`npm run game:assets`). Além dos 9 testes de aceite, `handling.test.cpp` cobre voo sobre queda, amortecimento de yaw no ar, rampa/drift do fallback cinemático e interpolação visual.
