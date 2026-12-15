# ADR-24 — Frear e virar no modo Dirigir: o contraesterço só segura quem gira demais, e o ESC não freia além do pneu

- **Status:** provisória (14/12/2026). Há testes em `tests/drive-physics.test.ts` e um teste no Chrome headless com SwiftShader. Falta o mantenedor dirigir em GPU real e julgar a sensação.
- **Data:** 14/12/2026
- **Complementa:** [ADR-21](adr-21-fisica-por-carro.md), na calibração sim-cade descrita na [Fase 4b do plano](../PHYSICS_PLAN.md#fase-4b--integração-na-direção-stepdrive). O carro arcade, sem `metadata.physics` ([ADR-18](adr-18-modo-dirigir.md)), não muda nenhum bit.
- **Complementada por:** [ADR-28](adr-28-drift-tracao.md) (drift segurado depois do freio de mão).
- **Revisar se:** entrar gamepad ou gatilho analógico, um modo de drift separado ou assistências que o jogador liga e desliga.

## Contexto

Quem freava e virava ao mesmo tempo via o carro "travar": ele parava de girar com a tecla ainda apertada. Medido no teste sem navegador, a partir de 69 km/h com S + A no carro padrão:

1. A traseira escapa aos ~0,5 s. É o trail braking: a frente carrega e a traseira alivia.
2. O volante assistido vê a traseira passar do pico e tira da frente todo o pedido de deriva (`oversteerShareOf` = 1). As rodas apontam para fora: −0,19 rad com ←/A apertado.
3. A frente sem deriva não faz força lateral. A traseira deslizando empurra o carro de volta para a reta. A guinada cai de 0,81 para 0,11 rad/s em 0,3 s.
4. O ESC freia a roda dianteira externa **somando** esse arrasto ao freio do ABS, que já estava no limite. O carro desacelera a 12,7 m/s² (1,3 g), com μ de 0,9.

Nos três tipos de tração, a 70 e a 100 km/h, a rotação mais lenta durante a frenagem caía para −0,05 a 0,38 do que o pneu sustenta (`r·u/μg`). A suíte da `main` não pegava isso: ela só exige 20° de giro em 2,5 s, e o carro gira o suficiente antes e depois da trava.

## Como as referências tratam isso

| Tema | Forza Horizon 4 | NFS Payback |
| --- | --- | --- |
| Assistência de esterço | O "Normal steering" mexe na inércia de guinada para dar estabilidade, o que custa agilidade. O ângulo das rodas cai com a velocidade e fica perto do pico de aderência do pneu. Há mais ângulo para contraesterçar do que para entrar na curva. | Esterço pesado e muito assistido. A deriva é corrigida pelo jogo. |
| Freio e curva | Com ABS, a roda não trava e ainda esterça. Freio e curva dividem a mesma aderência. | Frear em curva é lento. O padrão é frear e esterçar para iniciar o drift ("brake-to-drift"). |
| Transferência de peso | Simulada: frear carrega a frente, alivia a traseira e gira o carro (trail braking). | Fraca: jogadores dizem que o jogo "não liga" para peso. |
| Drift | Começa com freio de mão, trail braking ou alívio do acelerador. O jogador contraesterça, e a assistência ajuda. | Começa com um toque no freio ou no freio de mão. O contraesterço é automático e mantém o ângulo do drift, sem desfazê-lo. O acelerador dosa o ângulo. |

Nos dois jogos, a assistência **segura** a traseira, mas o carro continua girando para o lado pedido. Ela não zera a rotação enquanto o jogador ainda pede a curva. Esse é o comportamento que faltava.

Fontes: [Forza Support — FH4 Wheel Setup](https://support.forza.net/hc/en-us/articles/360002007867-FH4-Wheel-Setup-and-Tuning) (o site recusa leitura automática; trecho citado pela busca), [GTPlanet — Normal vs. Sim steering](https://www.gtplanet.net/forum/threads/normal-vs-sim-steering.278031/), [Forza Forums — steering assist](https://forums.forza.net/t/steering-assist-question/626263), [Forza Wiki — Driver Assists](https://forza.fandom.com/wiki/Driver_Assists), [solox.gg — FH4 controller settings](https://solox.gg/forza-horizon-4-controller-settings/), [Steam — How do I drift (Payback)](https://steamcommunity.com/app/1262580/discussions/0/3470612993466060989/), [TheXboxHub — Payback review](https://www.thexboxhub.com/need-speed-payback-review/), [Nexus Mods — Payback Handling Overhaul](https://www.nexusmods.com/needforspeedpayback/mods/156) (remove o "brake-to-drift" e o contraesterço automático, o que confirma que os dois vêm no jogo), [GamerMatters — Payback handling](https://gamermatters.com/need-for-speed-paybacks-handling-model-is-still-problematic-but-it-makes-for-fun-offroad-driving/), Beckman, *The Physics of Racing*, [parte 1 (transferência de peso)](https://www.tsracing.com/Techtips/Physics1.aspx) e [parte 7 (círculo de tração)](https://www.miata.net/sport/Physics/07-Circle.html).

## O que já estava certo na `main`

A calibração sim-cade já tinha o que o FH4 faz: o círculo de atrito por roda (frear ainda esterça), ABS, transferência de peso pelo centro de massa real, volante que mira o ângulo de pico e ESC que só corrige o sobre-esterço. Nada disso muda aqui.

## Decisão

Três ajustes, todos puros e determinísticos. Nenhum muda o carro arcade.

1. **O contraesterço automático só age quando o carro gira demais ou desliza fundo** (FH4 e Payback). Antes, `oversteerShareOf` dependia só de a traseira passar do pico. Agora esse valor é multiplicado pelo maior de dois fatores:
   - **giro acima do que o pneu sustenta:** `r·u / (μ·fator da superfície·g)` vai de 0,7 a 1,0 (`STEER_ASSIST_YAW_USE_*`);
   - **deslize fundo:** a deriva da carroceria vai de 10° a 18° (`STEER_ASSIST_SIDESLIP_*`).

   Uma traseira que escapa enquanto o carro gira no ritmo do pneu é rotação de trail braking. A frente continua pedindo o pico na direção da tecla, e o carro segue virando.
2. **O ESC freando já usa o freio que existe** (física de ESC real). Com o pedal apertado, o ESC primeiro passa a força de freio que já está no eixo dianteiro da roda interna para a externa. Isso gira o carro sem frear mais. Só o momento que sobra vira arrasto: `max(0, |M|/braço − freio dianteiro)`. O carro nunca desacelera acima do que o pneu segura.
3. **O ABS da traseira solta mais** (repartição de freio de um carro de rua). O piso da força de freio de um eixo saturado de lado cai de 30 % para 10 % só na traseira (`ANTILOCK_MINIMUM_REAR_BRAKE_SHARE`). A frente recebe o freio que a traseira deixa. A traseira recupera aderência em vez de prender o carro num drift de freio que não acaba. Esse drift aparecia nos testes com os itens 1 e 2: 26° a 30° de deriva.

As constantes são `design-range`, sem fonte. Os valores vêm de uma varredura em três carros (tração dianteira, integral e traseira) e duas velocidades. Os números estão em "Evidência".

## O que ficou de fora

- **Brake-to-drift como padrão (Payback).** Foi a parte mais criticada do jogo, e o NFS Heat a transformou em opção. Aqui, frear em curva gira o carro, mas quem segura um drift longo continua sendo o freio de mão.
- **ABS desligado e direção "Simulation" (FH4).** Roda travada não esterça, que era justamente o defeito relatado.
- **Assistências configuráveis pelo jogador.** Não há comando nem UI nova. Tudo segue a calibração única do modo Dirigir.
- **Oscilação em reta a ~5 m/s:** freando reto, por volta de 5 m/s, o volante oscilava sem tecla. **Resolvida em 15/12/2026:** sem tecla, a assistência apontava as rodas para onde o eixo dianteiro ia, o que zerava o deslize dianteiro e tirava o amortecimento da guinada. Agora as rodas só se alinham com a trajetória quando a deriva da carroceria passa de 4° (por completo a 10°); abaixo disso voltam ao centro. Medido depois de uma curva de 1 s a 15 m/s seguida de freio sem tecla: o volante fica em 0 (antes ±0,11–0,15 rad) e a guinada decai sem trocar de sinal, no padrão, no Fusca, no Evo e no RX-7. Teste "settles the wheel braking straight after a turn" em `tests/drive-physics.test.ts`.

## Consequências

- Frear e virar não trava mais a guinada, nos três tipos de tração. A rotação mais lenta, a 70 e a 100 km/h, sobe para 0,33–0,66 do limite do pneu; antes era −0,05 a 0,38.
- Freando em curva a 100 km/h por 2,5 s, o carro gira mais e desliza dentro do teto de 20°:

  | Carro | Giro antes → agora | Deriva antes → agora |
  | --- | --- | --- |
  | padrão (FWD) | 42° → 57° | 16,6° → 19,9° |
  | `car.evo-sedan` (AWD) | 49° → 63° | 11,3° → 13,6° |
  | `car.fusca` (RWD) | 55° → 61° | 12,5° → 9,0° |

- A desaceleração freando em curva fica entre 0,59 g e 0,80 g; antes ia de 0,88 g a 1,30 g, acima do μ do pneu. Em reta a frenagem não muda: o teste de 40–48 m a partir de 100 km/h continua passando.
- O carro de tração dianteira é o que fica mais perto do teto de 20° (19,9°). Mexer em `STEER_ASSIST_SIDESLIP_*` ou `ANTILOCK_MINIMUM_REAR_BRAKE_SHARE` pede rodar de novo a suíte "handling".

## Evidência

- `tests/drive-physics.test.ts`: o caso novo "braking and turning at 70/100 km/h keeps rotating into the turn, never past what the tires hold" roda nos três tipos de tração. Ele exige rotação mínima acima de 0,3 de `r·u/μg` e desaceleração máxima abaixo de μ. Na `main`, 6 de 6 falham; aqui, 6 de 6 passam. Os demais casos de "handling" e "stability", incluindo o carro arcade reproduzível bit a bit, seguem verdes.
- `npm test` em 14/12/2026: **1143 testes, 1141 passam, 0 falham, 2 `todo`** (as pendências da massa girante, que já existiam). `npm run build` limpo.
- Chrome headless com SwiftShader, servindo a build da worktree, com teclas reais pelo DevTools, a 5,5 quadros/s (máquina carregada). Depois de W, S + A desce 60 → 49 → 37 → 17 km/h com a câmera girando para a esquerda em todos os quadros, e o HUD em "perto do limite". A saída com W + A segue a curva. Console sem erros.
- **Não verificado:** a sensação ao volante em GPU real, que fica com o mantenedor.
