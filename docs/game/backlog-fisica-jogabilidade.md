# Backlog de física e jogabilidade — jogo C++ (semi-sim e arcade)

Data: 15/12/2026. Escopo: `game/` (sim + sessão + app), comparado com [handling-spec.md](handling-spec.md).
Método: código do repositório, a ficha de dirigibilidade e dinâmica veicular pública (Gillespie; Pacejka; princípios de semi-sim/arcade). Nenhum repositório GPL-3.0 (`drig-race-driver`, `overbright`) foi aberto, clonado ou consultado; nenhuma constante/tabela de jogo comercial foi copiada. O que é **medido** está marcado como tal; propostas de ajuste e causas não isoladas em experimento estão marcadas como **hipótese**.

## Resumo

- O arcade está quebrado por um bug de **caça de marcha** (`1↔2` perto do redline): 243 trocas em 20 s, 71,1% do tempo em corte de tração, topo de 88,2 km/h no Evo e volta de 54,45 s contra 34,84 s do semi-sim — o arcade não é "mais lento por natureza"; ele perde tração o tempo todo.
- A física semi-sim está mais madura (relaxação, carga, elipse, assists, voo), mas tem lacunas de acabamento: pouso sem absorção, lombada que não lança, yaw aéreo muito permissivo no semi-sim e baixa velocidade com deriva lateral excessiva.
- O arcade tem três lacunas de sensação fora do bug: relaxação de pneu desligada (degrau de aderência entre 2° e 4° de volante), sensibilidade à carga/queda ao deslizar desligadas (uso de aderência satura em 4,00) e saída de drift instantânea no Evo (0,01 s) mas presa no Opala (5,9° após 3 s).
- Ferramentas e feedback ainda são rasos: o piloto automático não controla velocidade (freia 2,6% no arcade), o HUD só mostra volta/velocidade/marcha/rpm/nitro e não há áudio, vibração ou telemetria de deriva/aderia.
- O backlog abaixo prioriza P0 (corrigir a caixa do arcade), P1 (repor tração/sensação e instrumentos de medição) e P2 (acabamento de vertical, baixa velocidade, drift, câmera e fluxo), em lotes pequenos que compilam e testam sozinhos.

## Estado medido

Ambiente: Linux, clang 18 + libc++ com sysroot em `/home/raillen/.cache/vehiclecraft-cpp/sysroot/usr/lib/llvm-18/`; build existente em `game/build/` e `game/build-sanitizer/`. Todos os comandos abaixo foram executados nesta árvore; nada foi declarado verde sem saída observada.

### Build, testes e verificação

| Comando | Resultado real |
|---|---|
| `cd game/build && ctest --output-on-failure` | `1/1 Test #1: vehiclecraft-tests ... Passed 2.39 sec` (depois do `verify.sh`: `3.38 sec`) |
| `./game/build/vehiclecraft-tests -s "9. the autopilot completes a lap in both styles"` | `estilo=arcade tempo de simulação=54.45`; `estilo=simcade tempo de simulação=34.8417` |
| `bash game/scripts/verify.sh` | exit 0: clang-format limpo, sim sem includes proibidos, build `-Werror` ok, clang-tidy limpo, ctest 1/1 passed (3.38 s), `build-sanitizer` → `All tests passed (378 assertions in 21 test cases)`, `verify.sh concluído: tudo verde` (saída em `/tmp/opencode/verify.out`) |
| `timeout 150 ./game/build/vehiclecraft-game --autopilot --style simcade` | 2021 quadros, média 2,44 ms, pior 71,64 ms, **volta 0:35.0** |
| `timeout 180 ./game/build/vehiclecraft-game --autopilot --style arcade` | 3342 quadros, média 2,10 ms, pior 34,25 ms, **volta 0:57.2** |
| `./game/build/vehiclecraft-game --help` | flags: `--backend vulkan\|opengl`, `--car <id>`, `--style arcade\|simcade`, `--autopilot`, `--capture`, `--capture-seconds`, `--capture-screen menu\|drive\|pause`, `--quit-after-seconds`, `--latency-mode low\|vsync`, `--measure-input-latency`; controles W/S/A/D, Espaço freio de mão, N/Shift nitro (arcade), E/Q marchas manuais (semi-sim), R reinicia, C câmera, Esc pausa |

`npm run game:assets` não foi necessário: os assets exportados em `game/assets/generated/` já estão presentes e os testes de contrato/piloto passaram. Dados físicos lidos desses assets:

| Carro | Massa | Peso frente | Entre-eixos / bitola | `I_z` | Tração | μ | Motor | Câmbio (final) | CdA | Pneu r |
|---|---|---|---|---|---|---|---|---|---|---|
| `car.evo-sedan` | 1459,38 kg | 55% | 2,65 m / 1,547 m | 2777,48 | AWD | 0,9 | 392 N·m @3000, 206 kW @6200, redline 7000 | 3,8-2,2-1,45-1,05-0,84 (4,44) | 0,592 | 0,3266 m |
| `car.opala` | 1347,44 kg | 55% | 2,67 m / 1,561 m | 2603,29 | RWD | 0,9 | 190 N·m @4000, 100 kW, redline 6500 | 3,7-2,05-1,35-1,0-0,8 (3,9) | 0,6283 | 0,3003 m |
| `car.popular-classico` | 878,03 kg | 65% | — | — | — | — | — | — | — | — |

Os três assets não trazem `liftAreaSquareMeters`; o código cai no fallback `kFallbackLiftAreaSquareMeters = 0.25` (`drive-dynamics.hpp:71`).

### Sondas numéricas (fora do repositório, em `/tmp/opencode`)

Harness C++23 compilado contra `game/build/libvehiclecraft-sim.a` (e `libvehiclecraft-session.a`/`libvehiclecraft-world.a` para sessão): `/tmp/opencode/physics-probe.cpp`, `session-probe.cpp`, `drift-probe.cpp`; saídas em `physics-probe.out`, `session-probe.out`, `drift-probe.out`. São medições isoladas do modelo (passo fixo de 120 Hz), não testes de produção.

**Causa raiz do arcade lento (medido).** `GEARTRACE` com acelerador pleno por 20 s a partir do repouso:

| Carro / estilo | Trocas em 20 s | Passos em corte de troca | Marcha final | Velocidade final |
|---|---|---|---|---|
| evo arcade | 243 | 71,1% | 1 | 88,2 km/h |
| opala arcade | 205 | 75,0% | 1 | 51,0 km/h |

O automático sobe de marcha em `redline − 100 rpm` (`drive-dynamics-step.cpp:149-153`, `drive-dynamics.hpp:91`) e, no passo seguinte, desce de volta porque `forceAtGearNewtons(gear−1) > 1.05 · forceAtGearNewtons(gear)` (`drive-dynamics-step.cpp:156-160`, `kGearDownshiftForceMarginFraction = 1.05` em `drive-dynamics.hpp:53`). Cada troca reabre `kArcadeShiftDurationSeconds = 0.08` **só no arcade** (`drive-dynamics-step.cpp:164-166`). O semi-sim não abre corte no automático (`:164` exige `isArcadeStyle`), por isso anda normalmente.

**Aceleração e ponta (medido):**

| Cenário | 0–100 km/h | Velocidade em 60 s | Topo 20 s com nitro |
|---|---|---|---|
| evo arcade | nunca atinge | 88,2 km/h | 88,3 km/h |
| evo semi-sim | 5,78 s (marcha 2, 5224 rpm) | 231,1 km/h | — (nitro só existe no arcade) |
| opala arcade | nunca atinge | 51,0 km/h | 92,1 km/h |
| opala semi-sim | 10,85 s (marcha 2, 4650 rpm) | 194,4 km/h | — |

Nitro no arcade: `88,2 → 88,3 km/h` no Evo (ganho ~0,1 km/h) porque o corte de troca anula quase todo o ganho; no Opala o nitro sobe de 51,0 para 92,1 km/h ao esticar a 1ª marcha, mas o teste de aceite nº 7 (`handling.test.cpp:297-323`) só exige `withNitro > withoutNitro`, então passa mesmo com o bug.

**Yaw a degrau a 20 m/s, volante cheio mantido (medido):**

| Carro / estilo | Yaw 1 s | Yaw 3 s | Pico yaw | t90 | Deriva máx | G lateral máx | Acel. yaw máx | Vel. final |
|---|---|---|---|---|---|---|---|---|
| evo arcade | 0,319 | 0,368 | 0,541 rad/s | 0,12 s | 3,2° | 1,50 g | 3,4 rad/s² | 106,3 km/h |
| evo semi-sim | 0,215 | 0,278 | 0,463 rad/s | 0,12 s | 4,1° | 1,31 g | 2,8 rad/s² | 112,1 km/h |
| opala arcade | 0,425 | 0,437 | 0,579 rad/s | 0,14 s | 3,5° | 1,43 g | 3,5 rad/s² | 87,3 km/h |
| opala semi-sim | 0,366 | 0,314 | 0,490 rad/s | 0,12 s | 5,0° | 1,23 g | 2,8 rad/s² | 91,5 km/h |

**Varredura de volante em regime, 20 m/s, velocidade fixada (`SWEEP evo`, medido):**

| Volante | Arcade: deriva/β | Arcade: G lat / uso de aderência | Semi-sim: deriva/β | Semi-sim: G lat / uso |
|---|---|---|---|---|
| 1° | 0,6° / 0,1° | 0,27 g / 0,24 | 0,8° / 0,2° | 0,26 g / 0,30 |
| 2° | 1,3° / 0,2° | 0,53 g / 0,46 | 1,8° / 0,6° | 0,53 g / 0,59 |
| 4° | **30,3° / 28,2°** | **1,41 g / 3,38** | 14,3° / 11,7° | 0,88 g / 1,59 |
| 6° | 45,0° / 40,2° | 1,20 g / 4,00 | 17,2° / 12,6° | 0,87 g / 1,92 |
| 10° | 58,3° / 49,2° | 1,25 g / 4,00 | 19,8° / 11,1° | 0,83 g / 2,20 |
| 14° | 67,2° / 54,0° | 1,29 g / 4,00 | 16,3° / 3,7° | 0,83 g / 1,81 |

O arcade salta de 5,24 m/s² (2°, deriva 1,3°) para 10,81 m/s² (4°, deriva 30,3°) e satura o uso de aderência em **4,00** (teto de reporte) contra 1,59–2,20 do semi-sim.

**Entrada/saída de drift com freio de mão + contraesterço em pulsos (4 s, `DRIFTF`, medido):**

| Cenário | Entra em deriva | Tempo na banda 20–40° | Deriva máx | Duração do drift | Nitro | Saída para <5° |
|---|---|---|---|---|---|---|
| evo arcade | passo 14 | 1,08 s | 30,3° | 1,64 s | 0,50 → 0,69 | **0,01 s** |
| evo semi-sim | nunca (máx 10,9°) | 0,00 s | 10,9° | — | 0,50 → 0,50 | — |
| opala arcade | passo 14 | 2,97 s | 32,1° | 3,95 s | 0,50 → 0,59 | **não volta em 3 s (5,9°)** |
| opala semi-sim | nunca (máx 11,5°) | 0,00 s | 11,5° | — | 0,50 → 0,50 | — |

**Frenagem 100–0 km/h (medido):** arcade com e sem ABS idênticos: 2,67 s / 36,2 m, pico 10,8 m/s² (ABS sempre ligado no arcade por desenho); semi-sim ABS on: 3,32 s / 45,0 m / 8,7 m/s²; semi-sim ABS off: 4,23 s / 56,6 m / 8,7 m/s² (25,8% mais longo).

**Baixa velocidade, volante cheio após 1 s (medido):**

| Velocidade | Arcade: raio / β / yaw | Semi-sim: raio / β / yaw | Ackermann |
|---|---|---|---|
| 1 m/s | 3,65 m / **−21,5°** / 15,1°/s | 3,68 m / **−21,5°** / 14,7°/s | 3,78 m |
| 3 m/s | 3,82 m / −20,4° / 44,3°/s | 3,85 m / −20,2° / 44,6°/s | 3,78 m |
| 6 m/s | 3,98 m / −17,0° / 85,9°/s | 4,54 m / −13,7° / 75,2°/s | 3,78–4,11 m |

Parado por 1 s: volante 35,0°, yaw 0,0000 rad/s, velocidade 0,000 m/s. O volante não chega aos 38° da ficha porque passa pela média móvel e pelo ganho; a 1 m/s a deriva de −21,5° mostra que o modelo dinâmico já está totalmente ativo na faixa de manobra de garagem.

**Voo, pouso e lombada (medido):** queda de 1 m a 10 m/s: 53 passos (0,442 s) no ar, último `vv` aéreo −4,33 m/s, `vvAfterLanding = 0,00`, `heightAfter = −1,000`. Yaw inicial 0,4 rad/s após 0,5 s no ar: arcade cai para 0,054 rad/s; semi-sim fica em 0,400 rad/s. Yaw inicial 1,0 rad/s: permanece 1,000 rad/s nos dois (o amortecimento só age abaixo de 0,5 rad/s). Lombada de 0,16 m a 30 m/s: `maxVv` 2,42 m/s (arcade) / 2,46 m/s (semi-sim), altura máx 0,080/0,079 m, **0 passos aéreos** (a lombada é mais baixa que `kGroundDropOffMeters = 0.2`).

**Sessão com piloto automático no Evo (medido):**

| Estilo | Volta | Passos | Vel. máx | Vel. média | Tempo com freio | Tempo com acelerador |
|---|---|---|---|---|---|---|
| arcade | 54,45 s | 6534 | 96,6 km/h | 60,4 km/h | 2,6% | 97,4% |
| semi-sim | 34,84 s | 4181 | 136,7 km/h | 96,2 km/h | 8,0% | 92,0% |

O piloto automático (`driving-session.cpp:305-327`) só freia quando `|erro de curso| > 0.55 rad && forwardSpeed > 11`, sem curva de velocidade-alvo; por isso quase não freia e usa quase 100% de acelerador.

## Lacunas código × `docs/game/handling-spec.md`

| Ficha (linha) | Código (arquivo:linha) | O que existe hoje | Classificação |
|---|---|---|---|
| §2.5 câmbio arcade (126-127): automático, troca 100 rpm abaixo do redline, corte 0,08 s | `drive-dynamics-step.cpp:122-168`; `drive-dynamics.hpp:53,89-92` | Sobe 100 rpm abaixo do redline e desce logo em seguida porque só compara força com margem 1,05; caça marcha; corte de 0,08 s a cada troca só no arcade | **Medido** (`GEARTRACE`): contradiz o resultado esperado da ficha (§2.5 e §2.4) |
| §2.4 nitro (120-124): ×1,45 de torque e limitador +12% | `drive-dynamics-step.cpp:588-597`; `drive-physics.cpp:479-485` (fallback cinemático); `handling.test.cpp:297-323` | Código aplica ×1,45/+12%, mas o corte de troca mascara o ganho; teste nº 7 aceita qualquer ganho > 0 | **Medido**: 88,2 vs 88,3 km/h no Evo; teste frouxo |
| §1.1 relaxação do pneu (36-39) | `drive-dynamics-step.cpp:192-201` | Semi-sim usa comprimento 0,45 m com passo exato; **arcade retorna o ângulo cinemático direto** (`:195-197`) | **Medido** (`SWEEP`): degrau de 1,3°→30,3° de deriva entre 2° e 4° no arcade. A ficha §2 não pede relaxação no arcade; lacuna de sensação, não contradição literal |
| §1.2 sensibilidade à carga (41-43) e §1.3 queda ao deslizar (45-47) | `drive-dynamics-step.cpp:565` (`isLoadSensitivityApplied = !isArcadeStyle`), `:444` (`slideDrop` só com sensibilidade) | Semi-sim aplica; arcade desliga as duas | **Medido** (`SWEEP`): uso de aderência satura em 4,00 no arcade. A ficha §2 não manda aplicar no arcade; lacuna de sensação |
| §2.1 direção arcade (81-88) | `drive-physics.cpp:269-397` | Média móvel de 0,5 s, ângulo por velocidade, ganho, contraesterço automático, taxa 170°/s com reforço de toque, Ackermann | **Medido** (`LOWSPD`, `YAWFULL`): implementado; porém a 1 m/s β = −21,5° e volante 35° (não 38°) |
| §2.2 drift (90-105) | `drive-physics.cpp:410-438,474-477,583-586`; `drive-dynamics-step.cpp:498-...` | Rampa traseira 20/s para 0,5 e volta 1,5/s; estado 15°/5° acima de 12 m/s; assistente 2,0/s + captura 4,0/s; aderência traseira `0,85−0,22·share` | **Medido** (`DRIFTF`): Evo sai do drift em 0,01 s; Opala não sai de <5° em 3 s; banda 1,08 s (Evo) e 2,97 s (Opala) |
| §2.3 aderência e estabilidade (111-118) | `drive-dynamics-step.cpp:49-60,68,84,492-494,546-552,603-629`; `drive-physics.cpp:844-847` | μ×1,25, teto de yaw 9/14 rad/s², downforce ×2, TCS/ESC/ABS sempre ligados, ESC a 25° | **Medido/Inspeção**: arcade freia 36,2 m contra 45,0 m do semi-sim; assistências não podem ser desligadas no arcade (por ficha) |
| §2.3 amortecimento no ar (114-116) + §2.6 ambos os estilos (129-141) | `drive-physics.cpp:839-847` | `stepDrive` sobrescreve `isAirborne` e só aplica damping de yaw no arcade (`request.drivingStyle == Arcade`) e só com `|yaw| < 0,5 rad/s` | **Medido** (`AIRYAW`): semi-sim 0,400→0,400; 1,0 rad/s não decai em nenhum estilo. A ficha §2.6 diz "o amortecimento de yaw da §2.3 se aplica" sob título "ambos os estilos" — o código diverge no estilo e a ficha é ambígua acima de 0,5 rad/s |
| §2.6 pouso e voo (129-137): "ao tocar o chão, altura volta ao terreno e velocidade vertical zera" | `drive-physics.cpp:690-713` | Zera `vv` e `isAirborne` no pouso (`:698-704`) sem restituição/compressão; em contato calcula `vv = Δh/dt` (`:710-713`) e segue o solo | **Medido** (`AIR`, `BUMP`): `vvAfterLanding = 0`; lombada de 0,16 m não lança (`0` passos aéreos). Pouso rígido está conforme a letra da ficha, mas sem sensação de impacto |
| §1.5 assistências como penalidade (52-63) | `drive-dynamics-step.cpp:535-552,703-705`; `drive-dynamics.hpp:61-62` | ABS off trava após 0,3 s, perde 25% de aderência e frente cai para 10% lateral | **Medido** (`BRAKE`): distância 45,0→56,6 m (+25,8%) com mesmo pico de 8,7 m/s² |
| §1.4 downforce (49-50) | `drive-dynamics-step.cpp:77-88` | `F_down` por `v²`, 45/55, aplicada às cargas dos eixos | **Inspeção**: implementado, mas só depende de `v²` (sem pitch/inclinação) |
| §1.7 teto de yaw (68-69) | `drive-dynamics-step.cpp:82-88,682-690` | Tetos 7/11 rad/s², +40% contraesterçando | **Inspeção**: cabe; não aparece nos experimentos como violação |
| §1.8/§1.9 câmbio e burnout semi-sim (71-75) | `drive-dynamics-step.cpp:131-145`; `drive-physics.cpp:410-423` | Manual com corte de 0,15 s, ré abaixo de 0,3 m/s, limitador; burnout abaixo de 4 m/s em tração traseira/integral | **Inspeção**: implementado |
| Aceite nº 7 e nº 9 (155,157) | `handling.test.cpp:297-323,435-454` | Teste de nitro só compara `>`; teste de volta só exige terminar | **Medido**: nenhum limite de ganho de nitro nem de tempo de volta; o bug de caixa passa despercebido |
| Ferramenta de volta (fora da ficha) | `driving-session.cpp:305-327` | `autopilotInput` sem controle de velocidade; freia só com erro de curso > 0,55 rad e v > 11 m/s | **Medido** (`SESSION`): freio 2,6%/8,0%, acelerador 97,4%/92,0% |
| HUD e feedback (fora da ficha) | `drive-hud.rml:7-22`; `game-application.cpp:987-1031`; `chase-camera.cpp:44-88` | HUD mostra volta, velocidade, marcha/rpm, nitro, carro/estilo; sem deriva/aderia/assistências; câmera com FOV 52→66° linear e sem shake/impacto; sem áudio no app (`grep` em `game/source` não acha código de áudio) | **Medido/Inspeção** |

## Backlog priorizado

Legenda: **[F]** física/sensação; **[G]** jogabilidade/game feel. Todos os números de ajuste são **valores iniciais propostos (hipótese)** a validar no teste de aceite; onde há número medido, ele está indicado.

### P0 — o jogo precisa andar

#### F1. Caixa automática do arcade sem caça de marcha [F] — P0 — **feito (lote L1, 15/12/2026)**
- **Evidência:** histerese de redução (rpm da marcha menor ≤ 0,82·redline efetivo e força > 1,15×), tempo mínimo de 0,5 s na marcha (`timeInCurrentGearSeconds` em `DriveState`) e guarda de nunca reduzir acima do corte, em `selectGearOf`. Teste novo com os carros reais do contrato: Evo 4 trocas/1,7 % de corte em 20 s (antes 243/71,1 %), 0–100 em 5,96 s, 231,1 km/h em 60 s; Opala 3 trocas/1,3 %, 0–100 em 11,05 s, 194,0 km/h; nitro a 20 s soma +25,9/+19,2 km/h. Valores registrados no §2.5 da ficha.
- **Problema (medido):** 243 trocas/20 s no Evo, 71,1% do tempo em corte, 0–100 nunca, topo 88,2 km/h; 205 trocas/75,0% no Opala, topo 51,0 km/h; nitro quase nulo (88,2→88,3 km/h); volta arcade 54,45 s vs 34,84 s semi-sim. Causa: `selectGearOf` sobe a `redline−100` e desce no passo seguinte por comparar só força com margem 1,05, e abre 0,08 s de corte a cada troca no arcade.
- **Proposta (hipótese):** adicionar histerese de descida por rpm **e** força em `selectGearOf`: descer de marcha só se `rpmNaMarchaMenor(v) ≤ 0.82 · redline` (Evo ≤ 5740 rpm; Opala ≤ 5330 rpm) **e** `forca(marcha−1) > 1.15 · forca(marcha)`; manter subida em `redline−100` (spec §2.5). Manter corte 0,08 s nas trocas legítimas (então ~4–6 trocas até 60 s, não centenas). Comentar a histerese em `drive-dynamics.hpp` junto de `kGearDownshiftForceMarginFraction` e registrar o novo valor ajustado na ficha §2.5.
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`selectGearOf`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp` (novo `kArcadeDownshiftMaximumRedlineShare` ou rpm fixo), `game/tests/handling.test.cpp` (novo teste), `docs/game/handling-spec.md` (§2.5).
- **Teste de aceite (Catch2, arcade, acelerador pleno 20 s do repouso, Evo e Opala):** `trocas ≤ 8`; `passosEmCorte ≤ 10%`; Evo `0–100 ≤ 6,5 s`, `topo60s ≥ 210 km/h`; Opala `0–100 ≤ 12,0 s`, `topo60s ≥ 180 km/h`; marcha final ≥ 3 em 20 s. Fortalecer o teste nº 7: velocidade a 4 s com nitro ≥ sem nitro + 8 km/h (em km/h, não só `>`).
- **Risco:** médio — muda o ritmo do arcade e a volta (deve ficar próxima ou mais rápida que o semi-sim); recalibrar baseline do teste 9 após G1. O fallback cinemático (`stepArcadeModel`) tem sua própria lógica de nitro e não deve ser afetado pelo automático.

### P1 — sensação e medição confiável

#### F2. Relaxação de pneu no arcade [F] — P1 — **feito (lote L2, 15/12/2026)**
- **Evidência e divergência medida:** `kArcadeTireRelaxationLengthMeters = 0.30` no mesmo passo exato do §1.1. A varredura em regime refeita com a rotação do quadro do passo completo emulada (velocidade refeita na heading antiga, heading girado por `yaw·dt`) **não reproduz** o salto 2°→4° da sonda original (deriva 30,3°, uso 3,38): em regime o arcade já era suave (0,43 g a 2°, 0,76 g a 4°, uso 0,88 a 4°) — a relaxação não altera o regime, só o transitório. O teste novo cobre justamente o transitório (63 % da força em `σ/v ± 30 %`) e a varredura em regime; o teste 5 de drift continua verde (2,7 s na banda).
- **Problema (medido):** `SWEEP` a 20 m/s salta de 2,62→5,24→10,81 m/s² entre 1°, 2° e 4° de volante; deriva/β salta de 1,3°/0,2° para 30,3°/28,2°; `gripUse` 3,38 e satura em 4,00 de 6° a 14°. O arcade usa ângulo cinemático direto (`drive-dynamics-step.cpp:195-197`).
- **Proposta (hipótese):** no arcade, usar o mesmo filtro de relaxação com comprimento menor (`kArcadeTireRelaxationLengthMeters = 0.30` m; 0,45 m no semi-sim), salvando os ângulos relaxados no mesmo estado de `DynamicsMotion`; manter `kMinimumSlipSpeed = 1.0`. Isso deve suavizar a entrada e aproximar a curva de resposta do semi-sim em regime, sem o atraso de 0,45 m.
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`relaxedSlipAnglesOf`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp`, `game/tests/handling.test.cpp` (novo teste de varredura), `docs/game/handling-spec.md` (§2.1/§2.2).
- **Teste de aceite (varredura 1–14°, 20 m/s, velocidade fixa, arcade Evo):** `latAccel` em 2° entre 0,45 e 0,65 g; em 4° entre 0,75 e 1,05 g; deriva em 4° ≤ 15°; nenhum degrau de `latAccel` > 35% entre ângulos adjacentes de 1°; `gripUse` máximo ≤ 2,2 em 4° e ≤ 2,5 em 14°. Manter teste 5 (drift 20–40° por ≥2 s).
- **Risco:** médio — pode reduzir a agilidade inicial do arcade e alterar o equilíbrio do drift; se o teste 5 cair abaixo de 2 s, subir o assistente de drift (item F9) em vez de encurtar a relaxação.

#### F3. Sensibilidade à carga e queda ao deslizar no arcade [F] — P1 — **feito (lote L2, 15/12/2026)**
- **Evidência:** `kArcadeLoadSensitivity = 0.08` (banda [0,80; 1,12]) e `kArcadeSlideGripDrop = 0.08` aplicados nos dois eixos do arcade (`AxleInput` carrega ganho/banda/queda); μ×1,25 mantido. Na varredura em regime o uso de aderência fica ≤ 0,88 a 4° e ≤ 1,48 a 14° (teto de aceite 2,2/2,5); o teste 5 de drift e a frenagem reta seguem verdes. Valores no §2.3 da ficha.
- **Problema (medido):** no arcade `isLoadSensitivityApplied = !isArcadeStyle` (`drive-dynamics-step.cpp:565`) desliga a sensibilidade à carga e `slideDrop` (`:444`); o resultado é `gripUse` 3,38–4,00 em deriva (vs 1,59–2,20 no semi-sim) e aderência que não cai ao deslizar, dando o "liga/desliga" de 2°→4°.
- **Proposta (hipótese):** aplicar no arcade sensibilidade à carga com ganho reduzido (`kArcadeLoadSensitivity = 0.08`, piso 0,80/teto 1,12 vs 0,75/1,15 do semi-sim) e queda ao deslizar `kArcadeSlideGripDrop = 0.08` (vs 0,12). Manter μ×1,25 da ficha §2.3.
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`axleSetOf`, `axleForcesOf`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp`, `handling.test.cpp`, `docs/game/handling-spec.md` (§2.3).
- **Teste de aceite (varredura + frenagem em curva arcade):** em 4°–14° a 20 m/s, `gripUse ≤ 2,5`, `latAccel` entre 8,0 e 10,0 m/s²; frenar Reto 100–0 mantém distância ≤ 40 m; no teste de drift, a deriva permanece 20–40° por ≥2 s; em curva com acelerador pleno, a velocidade lateral não cresce após 3 s (β estável ou decrescente).
- **Risco:** médio — mexe no limite de aderência do arcade; reduzir a velocidade em curva se o carro ficar "grudado" demais ou submisso em excesso.

#### F4. Física vertical: pouso com absorção, yaw no ar e lombada que lança [F] — P1 — **feito (lote L3, 16/12/2026)**
- **Evidência:** `kLandingRestitution = 0.12`, `kLandingImpactMinimumVerticalSpeedMetersPerSecond = 1.5` e `landingImpulseMetersPerSecond` no `DriveState` (zerado a cada passo; pouso de 1 m a 10 m/s: impacto 4,4145 m/s, `vv` pós-pouso 0,52974 m/s = 0,12×, 10 passos seguintes no chão). Yaw aéreo nos dois estilos: 4,0/s abaixo de 0,5 rad/s e 0,8/s acima (0,4 → 0,054 rad/s e 1,0 → 0,670 rad/s em 0,5 s). Crista: voo quando a aceleração implícita do solo cai abaixo de `−kCrestLaunchMinimumDownwardAccelerationMetersPerSecondSquared = −2·g = −19,62 m/s²` (o limiar 2g evita as dobras da grade bilinear do terreno, ~−14 m/s²; a lombada a 30 m/s passa de −35 m/s²): 40 passos aéreos nos dois estilos, `maxVv = 1,77 m/s`, altura máxima 0,177 m (≤0,35). Pista plana com amostras do circuito (terreno achatado) e autopilot 10 s: 0 passos aéreos e `vv` no solo 0 nos dois estilos. O teste 8 (determinismo bit a bit) inclui o novo campo. `[handling]` 24 casos/12 241 asserções e suíte completa 47 casos/233 112 asserções verdes; clang-format `--dry-run --Werror` limpo. Voltas de 2ª volta (teste 9): sim-cade 38,6917 s (igual ao baseline), arcade 46,575 s (baseline 46,83 s; razão 1,204). CLI `--autopilot --mute` (1ª volta): sim-cade 0:40,642, arcade 0:48,992. Valores e detalhes no §2.3/§2.6 da ficha.
- **Problema (medido):** pouso zera `vv` instantaneamente sem restituição/compressão (`drive-physics.cpp:698-704`); yaw aéreo no semi-sim não decai (`AIRYAW`: 0,4→0,400; ficha §2.6 diz que o amortecimento da §2.3 se aplica a ambos, mas o código restringe ao arcade em `drive-physics.cpp:844-847`); acima de 0,5 rad/s nenhum estilo amortece (1,0→1,0); lombada de 0,16 m a 30 m/s gera `vv` 2,4 m/s no solo e 0 passos aéreos (`BUMP`).
- **Proposta (hipótese):** (a) aplicar o amortecimento de yaw no ar aos dois estilos, com taxa 4,0/s abaixo de 0,5 rad/s e 0,8/s acima (teto de perda até 30% por segundo); (b) no pouso com `|vv| > 1,5 m/s`, guardar `landingImpulseMetersPerSecond` (para atitude/câmera/HUD) e devolver restituição `0,12` uma única vez, com `kGroundContactToleranceMeters` mantido, sem reentrar em voo no passo seguinte; (c) liberar voo quando a aceleração vertical implícita do solo cair mais rápido que `g` (ou reduzir o limiar da lombada para 0,12 m de queda de curvatura, mantendo `kGroundDropOffMeters = 0.2` para degraus); alvo inicial `≥ 6` passos aéreos e `maxVv ≥ 1,5 m/s` na lombada a 30 m/s.
- **Arquivos afetados:** `game/source/sim/src/drive-physics.cpp` (`updateVerticalMotion`, `stepDrive`, `stepArcadeModel`), `game/source/sim/include/vehiclecraft/sim/drive-physics.hpp` (estado de impacto), `handling.test.cpp`, `docs/game/handling-spec.md` (§1.6/§2.6).
- **Teste de aceite (Catch2):** queda de 1 m a 10 m/s: no pouso `vv` fica entre `−0,15·vv` e `0` e `isAirborne == false`; nos 10 passos seguintes o carro permanece no chão; yaw 0,4 rad/s após 0,5 s no ar ≤ 0,10 rad/s no arcade e ≤ 0,10 no semi-sim; yaw 1,0 rad/s após 0,5 s ≤ 0,70 rad/s nos dois; lombada a 30 m/s: `airborneSteps ≥ 6`, `maxVv ≥ 1,5 m/s`, altura máx ≤ 0,35 m; em pista plana normal (amostras do circuito), 0 passos aéreos em 10 s de autopilot.
- **Risco:** médio — restituição pode causar quique duplo ou instabilidade em terreno irregular; manter o pouso determinístico e testar células de terreno a 40 m/s. A câmera/atitude precisam consumir o impulso sem virar balanço.

#### F5. Baixa velocidade: eliminar deriva lateral de manobra e respeitar o lock de 38° [F] — P1/P2 (baixo custo)
- **Problema (medido):** a 1 m/s e 3 m/s com volante cheio, β = −21,5°/−20,4° nos dois estilos (`LOWSPD`); a 1 m/s o raio de 3,65–3,68 m está abaixo do Ackermann (3,78 m) e o carro desliza de lado em velocidade de estacionamento. `kinematicBlendOf = |v|/1.0` atinge 1,0 já a 1,0 m/s (`drive-dynamics-step.cpp:186-188`), então o modelo dinâmico domina cedo demais; o volante estabiliza em 35° em vez de 38° (média móvel + ganho).
- **Proposta (hipótese):** alargar a transição cinemático→dinâmico para `v ∈ [1,5; 5,0]` m/s no semi-sim e `[1,0; 3,5]` no arcade (`kinematicBlendOf` com rampa suave); limitar β abaixo de 3 m/s via `lowSpeedWeight` mais forte (recuperação de yaw de 10/s para 14/s e amortecimento lateral de 9/s para 14/s abaixo de 3 m/s); no volante parado, manter o alvo de 38° já que o ganho de média deve atingi-lo com 1 s de tecla segurada (revisar `nextArcadeSteerAngle`/`keyTarget`).
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`kinematicBlendOf`, `integrateMotion`), `game/source/sim/src/drive-physics.cpp` (`steerSmoothingOf`, `nextArcadeSteerAngle`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp`, `handling.test.cpp`, `docs/game/handling-spec.md` (§2.1.2).
- **Teste de aceite (Catch2, 1, 3 e 6 m/s, volante cheio, 2 s):** em 1 e 3 m/s `|β| ≤ 4°` e raio dentro de ±5% de `L/tan(δ)` (Ackermann); em 6 m/s β entre −16° e −5° e raio ≤ 5% acima do atual (sem ficar mais manhoso que hoje); parado por 1 s: volante entre 37° e 38° nos dois estilos e `yaw == 0`.
- **Risco:** baixo/médio — carro fica mais "trilho" em manobras lentas, mas é o comportamento esperado em estacionamento; pode mascarar drift a baixa velocidade se a transição for longa demais (limitar a 3,5–5 m/s).

#### G1. Piloto automático com controle de velocidade e linha de corrida [G] — P1 — **feito (lote L0, 15/12/2026)**
- **Evidência:** `autopilotInput` com perseguição pura (lookahead `6 + 0,55·v`) e velocidade-alvo por perfil de frenagem sobre a curvatura das tangentes do circuito no arco real (`v² = v_curva² + 2·a·d`, `a = 5,0`; alvos laterais 7,0 sim-cade / 6,5 arcade). Teste 9 reescrito: 2 voltas nos dois estilos, freio 20,9 % e desvio máximo 2,2 m no sim-cade; arcade com desvio máximo ~7,3 m (excursão de linha com tecla binária; causa registrada no CHANGELOG). Tempos de 2ª volta: sim-cade 38,69 s; arcade 46,83 s (razão 1,21, teto do teste 1,30 — o ≤1,05 da proposta não foi atingido; ver CHANGELOG).
- **Problema (medido):** `autopilotInput` (`driving-session.cpp:305-327`) só freia com `|headingError| > 0.55 && forwardSpeed > 11`, sem velocidade-alvo; resultado: freio 2,6% (arcade) / 8,0% (semi-sim), acelerador 97,4%/92,0%, volta 54,45 vs 34,84 s. Sem ele não há como comparar voltas entre estilos ou medir regressões de forma justa.
- **Proposta (hipótese):** trocar o alvo de heading por perseguição pura com lookahead `max(6, 0.35·v + 4)` m e alvo de velocidade por curvatura à frente: `v_alvo = min(v_max, sqrt(a_lat_alvo / |κ|))`, com `a_lat_alvo = 6,0 m/s²` (semi-sim) e `7,5 m/s²` (arcade), `v_max = 55 m/s`; frear se `v > v_alvo + 1,0` com modulação proporcional (limitada a 1) e acelerar se `v < v_alvo − 0,5`; curva de κ calculada por 3 pontos do centerline a `3 + 0,25·v` m.
- **Arquivos afetados:** `game/source/session/src/driving-session.cpp` (`autopilotInput`), `game/session` header se expor helper, `game/tests/handling.test.cpp` (teste 9 passa a medir tempos), `docs/game/README.md` se o comportamento documentado mudar.
- **Teste de aceite (Catch2, circuito `circuit.json`, Evo, 2 voltas):** ambos os estilos completam 2 voltas; afastamento máximo do centerline ≤ 2,5 m; fração de passos com freio entre 5% e 25% e com acelerador entre 55% e 90%; velocidade máxima ≥ 150 km/h em ambos; após F1, **volta arcade ≤ 1,05 × volta semi-sim** e ambas finitas; tempos gravados em `INFO` como baseline.
- **Risco:** médio — é a ferramenta usada pelo teste 9 e por futuras regressões; o autopilot deve continuar determinístico e sem estado além de `DriveState` (pode guardar estado em `DrivingSession` se necessário). Não usar para esconder regressões: o teste deve ter limites superiores, não só "completa".

#### G2. HUD de telemetria de dirigibilidade e assistências [G] — P1 — **parte pura feita (lote L0, 15/12/2026); visual mínimo à espera do redesenho do HUD**
- **Evidência:** função pura `sim::driveTelemetryViewOf(state, redline)` + `GripUtilizationBand` (faixas 0,90/1,10), deriva em graus, duração do drift, ABS/TCS/ESC do passo, luz de troca (300 rpm abaixo do redline efetivo ou `shiftTimer > 0`), com teste Catch2 dedicado. Campos mínimos ligados no HUD (`hud-sideslip-value`, `hud-grip-value`/`hud-grip-fill`, `hud-drift-value`, `hud-assist-abs|tcs|esc`, `hud-shift-light`, `hud-lap-delta`): a apresentação final é do redesenho seguinte do HUD, que deve consumir a mesma função.
- **Problema (medido):** `drive-hud.rml:7-22` e `game-application.cpp:987-1031` só mostram volta, velocidade, marcha/rpm, nitro, carro e estilo. Não há indicação de deriva, uso de aderência, estado do drift, atuação de ABS/TCS/ESC nem luz de troca, então o jogador não enxerga por que o carro saiu de frente/traseira nem aprende a pilotar.
- **Proposta (hipótese):** acrescentar uma faixa discreta no HUD (canto inferior direito): `Deriva: N°` (β de `forwardSpeedOf`/sideslip), barra de aderência `gripUtilization` (verde <0,90, âmbar 0,90–1,10, vermelho >1,10), `Drift: Ns` quando `arcadeDrift` ativo, 4 LEDs de assistência (ABS/TCS/ESC/limite) que acendem só no passo em que a assistência/clamp age, e luz de troca piscando quando `rpm ≥ redline − 300` (ou `shiftTimer > 0`). Manter tudo desligável por opção.
- **Arquivos afetados:** `game/assets/documents/drive-hud.rml`, `game/assets/documents/style.rcss`, `game/source/app/src/game-application.cpp` (bindings de HUD), `game/source/session/src/driving-session.cpp` se expor β/atuação, `handling.test.cpp` (teste de formatação/limiares), `docs/game/README.md`.
- **Teste de aceite:** (1) teste Catch2 de função pura que converte `DriveState` em `{"deriva","aderencia","assistAbs","assistTcs","assistEsc","shiftLight"}`: em `gripUse < 0.9` verde, entre 0,9 e 1,1 âmbar, >1,1 vermelho; `shiftLight` liga com `rpm ≥ 6700` no Evo; (2) captura headless com `--backend vulkan` + SwiftShader (`--capture-screen drive --capture /tmp/opencode/hud.png`) e verificação de que os elementos existem/não ficam vazios e a faixa ocupa < 18% da largura; (3) nenhum elemento adicional aparece no modo menu/pausa.
- **Risco:** baixo — custo de RmlUi desprezível; risco de poluição visual se a faixa for grande (usar fonte 11–12 px e opacidade 0,8; medir com captura em 1280×720 e 1920×1080).

#### G3. Câmera com velocidade, inclinação e impacto [G] — P1
- **Problema (inspeção/medido):** `chaseViewOf` (`chase-camera.cpp:70-88`) interpola FOV 52→66° linearmente com `pace = min(1, v/28)` e distância 8→9,5 m; não há kick de impacto de pouso/lombada, shake de velocidade, nem compensação de rolagem da carroceria; `chaseState_.heightMeters` só segue `car.yMeters` suavizado. Em pouso de 1 m o carro congela em altura sem transição visual.
- **Proposta (hipótese):** FOV 52→70° com curva `52 + 18·pace^1,4` (satura em 70° a 40 m/s) e suavização adicional de 0,35 s via `state.pace` (já existe `kPaceSmoothSeconds = 0.55`, manter); adicionar trauma de câmera determinístico: `trauma += 0,25·clamp(|landingImpulse|/4,0,0,1)` no pouso e `0,08` ao passar na lombada, decaindo `1,8/s`, com offset vertical `0,05 m · trauma · ruído(t)` onde `ruído` é seno determinístico de `simulationTime` (sem `random`); `0,35` de inclinação lateral de câmera proporcional a `bodyAttitude.rollRadians` (limitada a ±4°). Expor opção `Intensidade da câmera` (0–100%, padrão 70%).
- **Arquivos afetados:** `game/source/sim/src/chase-camera.cpp`, `game/source/sim/include/vehiclecraft/sim/chase-camera.hpp`, `game/source/session/src/driving-session.cpp` (`cameraPose`), `game/tests/handling.test.cpp` (teste de câmera), `docs/game/handling-spec.md` se virar contrato do sim.
- **Teste de aceite (Catch2, câmera pura `updateChaseCamera`/`chaseViewOf`):** `fov(v=0) = 52° ± 0,5`; `fov(v=28) ≥ 64°`; `fov(v=60) ≤ 70,5°`; após evento de pouso com impulso 4 m/s, o offset de trauma é > 0,03 m no passo seguinte e < 0,005 m após 1,5 s; com `amplitude = 0`, saída idêntica à câmera atual (determinismo bit a bit no teste 8).
- **Risco:** baixo/médio — shake pode causar desconforto; padrão modesto (70%) e opção de desligar; não alterar a física.

### P2 — acabamento, consistência e fluxo

#### F6. Drift arcade com histerese e recuperação [F] — P2
- **Problema (medido):** Evo sai do drift em 0,01 s (`DRIFTF exitTo<5 = 0.01 s`), enquanto o Opala fica com 5,9° de deriva 3 s após soltar (`exitTo<5 = não volta`), e o `SWEEP` mostra β de 40–54° com `gripUse` em 4,00 de 6° a 14° — o carro vive no limite entre "colado" e "pião".
- **Proposta (hipótese):** no arcade, usar histerese de estado 15° entra / 8° sai (`kArcadeDriftExitSideslipRadians = 8°`) e rampa de retorno do fator de aderência traseira 0,9/s (em vez de 1,5/s) para não chicotear; limitar a deriva máxima com o assistente de drift a 45° (aumentar a captura acima de 0,9 rad/s para 6,0/s, saturando em 1,4 rad/s) e manter `g` de 0,45 a 30°; no Opala RWD, adicionar 0,05 de aderência lateral traseira base no drift para evitar o "cola e não sai".
- **Arquivos afetados:** `game/source/sim/src/drive-physics.cpp` (`kArcadeDriftExitSideslipRadians`, `kRearGripRisePerSecond`, `nextArcadeDrift`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp` (constantes do assistente), `handling.test.cpp` (teste 5 + teste novo com Opala), `docs/game/handling-spec.md` (§2.2.3–2.2.5).
- **Teste de aceite (Catch2, DRIFTF para Evo e Opala em arcade):** ambos entram em drift e ficam na banda 20–40° por `≥ 1,5 s` (Evo) e `≥ 2,5 s` (Opala); deriva máxima < 60°; após soltar acelerador/contraesterço, `|deriva| < 5°` em até 1,0 s nos dois; nenhum passo com `gripUse` reportado acima de 2,5 no drift; teste 5 existente continua passando.
- **Risco:** médio — mexer no equilíbrio do drift muda o teste 5 e a sensação de "soltar a traseira"; validar com G2 (HUD de deriva) para ajustar com leitura objetiva.

#### F7. Acoplamento de carga com aceleração do passo atual [F] — P2
- **Problema (inspeção/hipótese):** `axleLoadsOf` usa `motion.previousLongitudinalAccelerationMetersPerSecondSquared` (`drive-dynamics-step.cpp:711`), a transferência lateral usa `motion.previousLateralAcceleration...` (`:562`) e a taxa de deriva do ESC usa o mesmo valor anterior (`:616`). Isso atrasa a transferência em 1 passo (8,3 ms) e faz o equilíbrio depender do passo; em ressonância com a rigidez lateral em curvas rápidas pode gerar oscilação de aderência.
- **Proposta (hipótese):** manter as acelerações anteriores apenas como estado de saída, mas calcular as cargas do passo com uma predição de meio passo (`a_pred = a_prev + 0.5·dt·(a_prev − a_prevprev)`) ou com a aceleração do passo anterior corrigida; alternativa mais simples e determinística: rodar o passo dinâmico com subpasso interno de 60 Hz → 120 Hz? Não: testar convergência primeiro. Proposta inicial: usar `a_prev + 0.5 * dt * jerk` com `jerk` limitado a ±40 m/s³ no eixo lateral e ±30 m/s³ no longitudinal.
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`stepDriveDynamics`, `axleSetOf`, `stabilityActionOf`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp` (`DynamicsMotion`).
- **Teste de aceite:** comparar `SWEEP evo semi-sim` a 20 m/s, 4° e 8°, rodando o mesmo passo a 120 Hz vs 240 Hz (duas chamadas por passo ou harness): diferença de `yawRate` e `latAccel` em regime < 3%; degrau de volante a 20 m/s: pico de `yawRate` sem ultrapassar 10% do valor de regime; determinismo bit a bit (teste 8) preservado.
- **Risco:** baixo/médio — predição de meio passo pode amplificar ruído numérico em superfície irregular; limitar `jerk` e manter fallback para `a_prev`.

#### F8. Frenagem: separar sensação de ABS ligado/desligado e calibrar arcade × semi-sim [F] — P2
- **Problema (medido):** semi-sim ABS off percorre 56,6 m contra 45,0 m com ABS (+25,8%), mas com o **mesmo pico** de 8,7 m/s²; o arcade para em 36,2 m (pico 10,8 m/s²), 20% mais curto que o semi-sim com o mesmo μ base, pois μ×1,25 multiplica a frenagem junto com a curva. O jogador que desliga ABS sente pouco a travação (só mais distância), e o arcade freia "melhor" que o semi-sim.
- **Proposta (hipótese):** (a) no semi-sim sem ABS, aumentar `kLockedGripLoss` de 0,25 para 0,32 (alvo 60–63 m, +33–40%) e reduzir a força lateral da frente travada de 0,1 para 0,05 para tornar o "seguir reto" mais evidente; (b) no arcade, aplicar o fator 1,25 à aderência **lateral** e limitar o ganho longitudinal de frenagem a 1,10 (ou aplicar `kArcadeFrictionFactor` só à velocidade máxima e não à frenagem), alvo 39–41 m (entre semi-sim ABS e atual); (c) feedback de travamento no HUD/G2.
- **Arquivos afetados:** `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp` (`kLockedGripLoss`, `kLockedFrontLateralShare`, novo fator arcade de freio), `game/source/sim/src/drive-dynamics-step.cpp` (`effectiveFrictionCoefficientOf`, `axleForcesOf`), `handling.test.cpp`, `docs/game/handling-spec.md` (§1.5, §2.3).
- **Teste de aceite (Catch2, Evo, 100–0 km/h em reta):** semi-sim ABS on 43–47 m; semi-sim ABS off 58–64 m (razão 1,30–1,42×); arcade 38–42 m; pico semi-sim ABS on entre 8,4 e 9,0 m/s²; no teste nº 1 (freio sem ABS virando), yaw residual < 25% do ABS (≤ 30%).
- **Risco:** baixo/médio — altera constantes documentadas na ficha (atualizar tabela de ajustes); revise o teste de burnout/lockup para não travar em curvas lentas.

#### F9. Downforce sensível à atitude (pitch/mergulho) [F] — P2
- **Problema (inspeção):** `axleLoadsOf` (`drive-dynamics-step.cpp:77-88`) calcula downforce só por `v²` e reparte 45/55 fixo; a atitude da carroceria (`body-attitude.cpp`, pitch/roll visual) e a inclinação do terreno (`groundSlope`) não influenciam as cargas aerodinâmicas. Em frenagem/aceleração e subidas/descidas o equilíbrio não muda com o pitch, e o downforce do arcade (×2) cresce sem custo de arrasto coerente.
- **Proposta (hipótese):** modular a repartição conforme `groundSlope` e a atitude: `frontShare = clamp(0.45 + 0.35·sin(slope) + 0.5·pitchAero, 0.30, 0.60)` onde `pitchAero` é um pitch estimado por `a_long` (`−a_long·h_cg/(g·L)` limitado a ±0,04 rad) ou usar `bodyAttitude_.pitchRadians` se a sessão passar a atitude; adicionar arrasto induzido `CdA_ind = 0.08·ClA_total` (0,08 fixo) ao arrasto total. Valores iniciais conservadores para não dominar o semi-sim.
- **Arquivos afetados:** `game/source/sim/src/drive-dynamics-step.cpp` (`axleLoadsOf`), `game/source/sim/include/vehiclecraft/sim/drive-dynamics.hpp`, `game/source/session/src/driving-session.cpp` se passar atitude, `handling.test.cpp`, `docs/game/handling-spec.md` (§1.4, §2.3).
- **Teste de aceite:** em túnel de passo fixo a 30 m/s: downforce total em subida de 5° > reta > descida de 5° em pelo menos 5% na carga dianteira; em frenagem plena a 30 m/s o eixo dianteiro recebe ≥ 3% mais downforce que em aceleração plena; arrasto total em 50 m/s cresce ≤ 2% em relação a hoje (não estragar velocidade máxima); determinismo preservado.
- **Risco:** baixo — efeito pequeno se calibrado com conservadorismo; não deixar o downforce virar o fator dominante sobre o pneu (limitar share a ±0,15).

#### F10. Lombada/terreno: não confundir impacto visual com voo e limitar `vv` no solo [F] — P2 — **feito (lote L3, 16/12/2026)**
- **Evidência:** `kMaximumGroundFollowVerticalSpeedMetersPerSecond = 1.5` limita o `vv` de contato nos dois estilos e o filtro de 2ª ordem da altura visual em `DrivingSession::stepAttitudeAndWheels` usa `ω = 9,0 rad/s, ζ = 1,0` (em vez de 18/0,7: com a balística de F4, 18/0,7 deixava pico visual ~0,177 m, acima do teto 0,12 m de F10). Lombada de 0,16 m a 30 m/s: `maxVv` no solo 1,5 m/s (≤1,6); pico visual 0,116552 m no arcade e 0,11934 m no sim-cade (faixa 0,06–0,12); mínimo visual 0 (sem inversão negativa) e passo máximo 0,00458/0,00465 m (≤0,01); atitude, pose e câmera finitas. Em pista plana (terreno de `circuit.json` achatado), `maxVv` no solo 0 e 0 passos aéreos em 10 s; a balística de F4 segue intacta (queda de 1 m e voo de 40–41 passos na lombada). O terreno exportado original tem ondulações que geram ~0,75 m/s de `vv` a 22 m/s, por isso o critério de pista plana usa as alturas zeradas.
- **Problema (medido):** em contato, `nextState.verticalVelocityMetersPerSecond = (ground.heightMeters − state.heightMeters)/dt` (`drive-physics.cpp:710-713`); sobre a lombada a 30 m/s isso gera `vv` de 2,42–2,46 m/s no solo (`BUMP`), que alimenta atitude/câmera como se o carro tivesse sido lançado, sem suspensão nem voo. Também não há limite para `vv` quando o solo sobe abruptamente (degrau de 0,11 m por célula a 40 m/s).
- **Proposta (hipótese):** limitar `vv` no solo a `min(max(vv, −kMaxGroundFollowVerticalSpeed), kMaxGroundFollowVerticalSpeed)` com 1,5 m/s e filtrar a altura visual da carroceria com mola/amortecedor (usar o mesmo `body-attitude` ou um filtro de 2ª ordem `ω=18 rad/s, ζ=0,7` em `DrivingSession::stepAttitudeAndWheels`); a `vv` real de lançamento só sai de F4 (balística). A lombada continua gerando impulso visual (altura 0,08 m) e HUD/câmera do G3, mas não um `vv` de 2,4 m/s.
- **Arquivos afetados:** `game/source/sim/src/drive-physics.cpp` (`updateVerticalMotion`), `game/source/session/src/driving-session.cpp` (filtro visual/atitude), `game/source/sim/include/vehiclecraft/sim/drive-physics.hpp`, `handling.test.cpp`, `docs/game/handling-spec.md` (§2.6).
- **Teste de aceite:** lombada a 30 m/s: `maxVv` reportado no solo ≤ 1,6 m/s; altura visual (câmera/pose) suavizada com pico entre 0,06 e 0,12 m e sem inversão de sinal acima de 1 cm entre passos consecutivos; em pista plana normal, `maxVv` do solo ≤ 0,5 m/s; pouso de F4 continua com a balística intacta.
- **Risco:** baixo — só afeta apresentação/estado vertical em contato; não mexer na detecção de queda (`kGroundDropOffMeters = 0.2`).

#### G4. Áudio procedural do motor, câmbio e pneus [G] — P2
- **Problema (medido):** não há nenhum código de áudio em `game/source` (busca por `audio|sound|SDL_OpenAudio` só acha `SDL_` de janela); o jogo é mudo. Sem RPM/troca/deriva audíveis, metade do feedback de velocidade e de corte de marcha se perde, e o bug F1 (corte de 0,08 s em 71% do tempo) passaria despercebido no ouvido.
- **Proposta (hipótese):** camada de áudio mínima em `game/source/platform`/`app` (SDL3 audio stream, sem dependência nova): motor com síntese subtrativa simples 2 osciladores (frequência base `rpm/60 · cilindros/2`, Evo 4 cil → 2ª ordem, Opala 6 cil se aplicável) + filtro passa-baixa proporcional à carga (`isThrottlePressed`), ganho proporcional a `0,25 + 0,75·carga`; ruído de pneu/deriva proporcional a `|β|` acima de 8° e a `gripUtilization`; clique/baque de troca e nitro (ruído filtrado) no início de `shiftTimer`/`isNitroActive`; tudo determinístico no tempo de simulação, volume mestre no menu de pausa. Inicial: 44,1 kHz mono, 256 amostras por buffer, latência ≤ 25 ms.
- **Arquivos afetados:** `game/source/platform` ou `game/source/app` (novo módulo de áudio), `game/source/app/src/game-application.cpp` (inicialização/volume), `game/CMakeLists.txt` (SDL3 audio já vem com SDL), `docs/game/README.md`, teste em `game/tests/handling.test.cpp` ou teste próprio de síntese pura.
- **Teste de aceite:** teste de função pura `renderEngineSample(rpm, throttle, dt)` (Catch2): frequência fundamental medida por zero-crossing a 3000 rpm dentro de ±3% de `3000/60·2 = 100 Hz`; RMS com acelerador pleno ≥ 2× RMS com acelerador solto; em `shiftTimer > 0` com corte, amplitude cai ≥ 20%; teste de integração: `--autopilot --capture` não quebra sem dispositivo de áudio (fallback silencioso) e inicializa em ≤ 100 ms.
- **Risco:** baixo (opcional/desligável), mas adiciona superfície de plataforma; manter o núcleo de síntese no sim/session sem SDL para ser testável e determinístico.
- **Feito em 15/12/2026** (módulo próprio em `game/source/audio/`, fora do sim; o núcleo de síntese não conhece SDL): fundamental `rpm/60 · cilindros/2` com pulsos de escape por ordem de disparo, passa-baixa por carga, gate de ignição no corte de troca/limitador, blip na redução e estalo de escape; cilindros lidos de `powertrain.engineLayout` da receita (campo aditivo no loader do contrato), padrão documentado de 4. Pneus: rolamento + chiado proporcional à severidade derivada (aderência, ângulos de escorregamento, deriva, freio de mão, burnout, travamento) por superfície (asfalto/zebra/grama do circuito), freio e sopro de nitro. Ponte SDL3 fina com caixa atômica (callback sem alocação/lock), volume mestre com mudo em menu/pausa, `--mute`, e fallback silencioso com aviso sem dispositivo. **Evidência:** `game/build-audio` — `[audio]` 6 casos/220 518 asserções (fundamental a 1500/3000/6000 rpm dentro de 5%, chiado monotônico e zero parado, sem NaN/picos > 1, determinístico) e `ctest` 1/1 verde; clang-format limpo nos arquivos novos/alterados e clang-tidy limpo neles. Latência de entrada (`--measure-input-latency`, máquina carregada): **antes** poll mediana 6,65 ms / submissão 8,30 ms; **depois** com som 8,59 / 11,26 ms contra o controle `--mute` do mesmo momento 8,96 / 11,11 ms — delta atribuível ao áudio ≈ 0,15 ms na submissão (orçamento de 1 ms/quadro cumprido); duas corridas contaminadas por um Chrome headless alheio recém-lançado (73 e 28 eventos, um travamento de ~1 s) foram descartadas e refeitas. Headless sem dispositivo (`SDL_AUDIODRIVER` inválido): aviso, captura salva, exit 0. `bash game/scripts/verify.sh` verde na segunda corrida (a primeira parou na formatação do trabalho paralelo em `sim/`/`session/`/HUD, formatado pelo agente vizinho em seguida; exit 0, 220 924 asserções em 28 casos sob ASan+UBSan incluídos). **Não verificado:** escuta do timbre (mantenedor).

#### G5. Controles: zona morta/curva de gamepad, vibração e mapa de teclas [G] — P2
- **Problema (inspeção/medido):** `gamepadDriveInput` (`game-application.cpp:805-822`) transforma o analógico em binário com corte ±0,35 (sem zona morta progressiva, sem curva, sem vibração); gatilhos viram binário > 8000; não há rebinding nem tela de controles; a direção do teclado depende da média móvel de 0,5 s (ficha §2.1) mas o gamepad joga do mesmo jeito binário, desperdiçando o analógico.
- **Proposta (hipótese):** expor `SteerInput` contínuo em `DriveInput` (novo campo `double steerAxis ∈ [−1,1]`, opcional; teclado continua binário e é fundido com a média móvel), com zona morta radial 0,08 e curva `sign(x)·|x|^1,6`; gatilhos como `throttleAxis`/`brakeAxis` contínuos com rampa de 60 ms; vibração SDL3 (`SDL_RumbleGamepad`) com pulsos curtos: 120 ms / 0,6 no início do corte de troca, 150 ms / 0,4 no pouso, 80 ms / 0,25 na lombada; manter um helper puro `mapGamepadSteer(axisX)` testável; rebinding fica como P3 se não houver tempo (fora deste backlog).
- **Arquivos afetados:** `game/source/sim/include/vehiclecraft/sim/drive-physics.hpp` (`DriveInput`), `game/source/sim/src/drive-physics.cpp` (fusão do eixo analógico), `game/source/app/src/game-application.cpp` (gamepad/rumble), `game/tests/handling.test.cpp` (teste de `mapGamepadSteer` e rampa), `docs/game/handling-spec.md` ("Entradas novas").
- **Teste de aceite:** `mapGamepadSteer(0,05) == 0`; `mapGamepadSteer(1) == 1`; monotônico e ímpar em `[−1,1]`; com `steerAxis = 0,5` constante, o ângulo de volante em 1 s fica entre o binário e 0,6× o binário; vibração: com gamepad ausente, nenhuma chamada quebra (retorno silencioso); teste de determinismo com `steerAxis = 0` bit a bit igual ao atual.
- **Risco:** médio — mexer em `DriveInput` e na suavização pode alterar todos os testes de aceite existentes; garantir que teclado (`steerAxis` ausente/0) produza exatamente o comportamento atual (teste 8).

#### G6. Fluxo de volta: recuperação na pista, contagem e histórico de voltas [G] — P2
- **Problema (medido/inspeção):** `R` chama `resetToStart()` (`game-application.cpp:886-888`, `driving-session.cpp:107-118`), que devolve o carro à grade e zera a volta inteira; não há como voltar à pista depois de capotar/atolar sem perder o stint, nem contagem de largada, nem histórico das últimas voltas na sessão (só atual/última/melhor). O nitro é reabastecido a cada volta (`driving-session.cpp:152-168`), mas o estado de reinício não é visualmente explicado.
- **Proposta (hipótese):** separar `R` (reinício total, mantém comportamento atual) de `T` ou `Backspace` (recuperar na pista: posiciona no sample de centerline mais próximo, heading tangente, velocidade zero, preserva tempo de volta e histórico, com penalidade de 3 s adicionada à volta); adicionar estado `formationSeconds` de 3 s antes do início da contagem de volta (carro parado, timer não corre); guardar vetor das 5 últimas voltas no `DrivingSession` e mostrar no HUD ou tela de pausa; pausa mantém `paused` sem avançar o tempo de simulação (verificar se hoje já ocorre).
- **Arquivos afetados:** `game/source/session/include/vehiclecraft/session/driving-session.hpp`, `game/source/session/src/driving-session.cpp`, `game/source/app/src/game-application.cpp`, `game/assets/documents/drive-hud.rml` (ou `pause.rml`), `game/tests/handling.test.cpp`/teste de sessão, `docs/game/README.md`.
- **Teste de aceite (Catch2 de `DrivingSession`):** `resetToStart()` devolve posição/heading/velocidade iguais ao estado inicial e zera `lastLapTimeSeconds`; `recoverToTrack()` deixa o carro a ≤ 0,5 m do centerline, `forwardSpeed == 0`, mesmo `lapNumber` e adiciona exatamente 3,0 s ao tempo corrente da volta; histórico mantém no máximo 5 voltas em ordem decrescente de tempo; nos 3 s de formação o tempo de volta não avança e não há movimento com acelerador.
- **Risco:** baixo/médio — penalidade e formação mudam o teste 9/volta do autopilot; isolar atrás de flag ou ligar formação apenas no modo interativo (`--autopilot` sem formação) para não quebrar medições.

#### G7. Pausa e acessibilidade: opções de assistência, câmera e HUD [G] — P2
- **Problema (inspeção):** o menu de pausa (`game-application.cpp:661-760`) só permite alternar estilo, assistências (só semi-sim) e câmbio; não há controle de intensidade de câmera, tamanho/opacidade de HUD, unidades (km/h vs mph), nem toggles para arcade (assistências forçadas por ficha §2.3). Cores do HUD (verde/âmbar/vermelho propostas em G2) precisam de alternativa para daltonismo.
- **Proposta (hipótese):** adicionar ao `pause.rml` sliders `Intensidade da câmera` (0–100%, padrão 70%), `Opacidade do HUD` (40–100%, padrão 85%) e `Unidades` (km/h/mph); em G2 usar também ícones/posição além de cor (barra + rótulo "LIMITE"), nunca só cor; persistir durante a sessão em memória (sem arquivo); manter toggles de assistência do semi-sim e exibir "Assistências fixas no arcade" como texto informativo.
- **Arquivos afetados:** `game/assets/documents/pause.rml`, `game/assets/documents/style.rcss`, `game/source/app/src/game-application.cpp`, `game/tests/` (teste de conversão de unidade e limites de opção), `docs/game/README.md`.
- **Teste de aceite:** teste Catch2 de `formatSpeed(ms, unit)` (km/h 100 → "100"; mph 100 km/h → "62"); valores de opção clampados em [0,100] e [40,100] com fallback para padrão; captura headless da pausa em 1280×720 confirma que os três controles estão dentro da área visível e focáveis por teclado (Tab) — verificação por snapshot de acessibilidade/ordem de ids no RML (`pause-camera-intensity`, `pause-hud-opacity`, `pause-units`).
- **Risco:** baixo — UI apenas; não alterar simulação nem determinismo.

## Ordem recomendada (lotes pequenos que compilam e testam sozinhos)

Cada lote é um commit (ou PR pequeno) com `npm test`/`build` + `bash game/scripts/verify.sh` verdes, teste novo incluído e ficha/README atualizados no mesmo lote quando o ajuste entrar na spec. A ordem abaixo foi pensada para que cada lote desbloqueie a medição do próximo.

| Lote | Itens | Por que nesta ordem | Verificação mínima do lote |
|---|---|---|---|
| **L0 — Base de medição — feito (15/12/2026)** | G2 (parte pura: função de telemetria + ids no HUD), G1 (controle de velocidade do autopilot), fortalecer testes 7 e 9 | Sem autopilot com velocidade-alvo, todo número de volta dos lotes seguintes fica contaminado pelo freio de 2,6%; a função pura do HUD nasce testável antes da UI | Catch2 com formatação HUD, teste 9 com limites de tempo e fração de freio; captura `drive` em SwiftShader antes/depois; baseline novo de voltas registrado em `INFO` |
| **L1 — P0 caixa do arcade — feito (15/12/2026)** | F1 | Corrige a causa raiz do arcade lento e do nitro nulo; muda o baseline de voltas, então vem antes de qualquer tuning de handling | `ctest` + `verify.sh`; novos asserts de `GEARTRACE`/0–100/topo/nitro (seção F1); rodar `vehiclecraft-game --autopilot` nos dois estilos e comparar voltas |
| **L2 — Aderência arcade — feito (15/12/2026)** | F2 (relaxação), F3 (carga/slideDrop) | Juntos suavizam a transição 2°→4° e removem a saturação de `gripUse`; separá-los em dois commits se o teste 5 oscilar | Teste de varredura SWEEP + teste 5 de drift; captura de telemetria (G2) em curva; medir volta arcade × semi-sim |
| **L3 — Vertical e ar — feito (16/12/2026)** | F4 (pouso, yaw aéreo, lombada), F10 (limitar `vv` no solo + filtro visual) | F4 decide quando há voo; F10 só faz sentido depois que a balística de F4 existe, para não misturar impacto visual com lançamento | Feito: `vehiclecraft-tests "[handling]"` 24 casos/12 241 asserções e suíte completa 47 casos/233 114 asserções verdes (16/12/2026, `verify.sh` completo verde com clang-tidy e ASan+UBSan); testes de pouso/yaw/lombada/pista plana e atitude/câmera finitas; clang-format limpo; voltas 2ª (teste 9) sim-cade 38,6917 s e arcade 46,575 s; CLI 1ª volta 0:40,642 / 0:48,992 |
| **L4 — Baixa velocidade e drift** | F5 (baixa velocidade), F6 (histerese/recuperação de drift) | Ambos mexem em `drive-physics.cpp` e no estado de drift; F5 primeiro para o carro não deslizar em manobra, F6 depois para o equilíbrio 20–40° | Testes LOWSPD, DRIFTF (Evo e Opala), teste 5; verificar teste de determinismo 8 bit a bit |
| **L5 — Carga, freio e aero** | F7 (predição de meio passo), F8 (frenagem ABS/arcade), F9 (downforce com atitude) | Ajustes finos de balanço; F7 muda o equilíbrio dos sweep, então medir de novo F2/F3/F5/F6 depois | Sweep 120 Hz vs 240 Hz (<3%), BRAKE 100–0 (seção F8), testes de downforce em subida/descida, `verify.sh` |
| **L6 — Câmera, áudio e controles** | G3 (câmera), G5 (gamepad/rumble), G4 (áudio) | Feedbacks de apresentação que dependem de F4 (landingImpulse) e F1 (shiftTimer) já estáveis; G5 pode entrar antes ou junto de G3 se o gamepad estiver disponível para teste manual | Testes de câmera/síntese/mapeamento; `--measure-input-latency` antes/depois para garantir que áudio/rumble não adicionam latência > 1 ms; captura headless |
| **L7 — Fluxo e opções** | G6 (recuperação, formação, histórico), G7 (pausa/acessibilidade) | Só UI/sessão; independe dos ajustes de física e fecha a experiência de volta | Testes de sessão (reset, recover, penalidade, histórico, formação) e de opções; capturas `menu`/`drive`/`pause`; `verify.sh` completo |

Observações finais para quem executar o backlog:

- **Licença:** todo o trabalho acima usa apenas a ficha do repositório e dinâmica veicular pública; não abrir nem copiar `drig-race-driver`/`overbright` (GPL-3.0).
- **Determinismo:** novos campos de estado (`landingImpulse`, `steerAxis`, trauma de câmera) precisam entrar em `DriveState`/`ChaseState` e preservar o teste 8 (`handling.test.cpp`, bit a bit). Nada de `rand`, relógio ou hash com `sin` dentro de `sim`; a câmera pode usar seno de tempo de simulação por ser determinística, ou melhor, um estado de ruído atualizado por passo.
- **Orçamento:** cada lote deve mudar o mínimo de arquivos; se um item P2 ameaçar o orçamento do lote, mova-o para um lote próprio em vez de misturar.
- **O que não foi verificado nesta auditoria:** não rodei os lotes nem alterei código de produção/testes; os valores de tuning de F1–F10 e G1–G7 são hipóteses até os testes de aceite serem escritos e passarem. As medições de sessão usam autopilot atual (sem controle de velocidade) e, por isso, os tempos absolutos de volta não servem como baseline de jogabilidade — só a comparação entre estilos e a causa raiz do câmbio estão confirmadas.
