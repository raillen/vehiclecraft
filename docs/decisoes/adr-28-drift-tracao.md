# ADR-28 — Drift segurado depois do freio de mão, com a tração decidindo quanto o acelerador alimenta a deriva

- **Status:** provisória (14/12/2026). Há testes em `tests/drive-physics.test.ts` (ver "Evidência"). Falta o mantenedor dirigir em GPU real e julgar a sensação.
- **Data:** 14/12/2026
- **Complementa:** [ADR-24](adr-24-freia-e-vira.md) (frear e virar) e [ADR-21](adr-21-fisica-por-carro.md), na calibração sim-cade da [Fase 4b do plano](../PHYSICS_PLAN.md#fase-4b--integração-na-direção-stepdrive). O carro arcade, sem `metadata.physics` ([ADR-18](adr-18-modo-dirigir.md)), não muda nenhum bit.
- **Revisar se:** entrar gamepad ou gatilho analógico, um modo de drift que o jogador liga e desliga, ou assistências configuráveis.

## Contexto

O mantenedor relatou: puxando o freio de mão e virando para um lado, o carro logo "pende para o lado contrário", e isso atrapalha o drift. Pediu que a tração influencie a manobra.

Medido no teste sem navegador, a 60 km/h com A + freio de mão por 0,6 s, depois A + W:

1. A traseira escapa e o carro gira para a esquerda, como esperado.
2. Em ~0,4 s depois de soltar o freio de mão, a guinada **inverte** para cerca de −0,5 rad/s. O carro balança para a direita, como um pêndulo.
3. O efeito era igual nas três trações. A tração não mudava nada.

Três peças empurravam o carro de volta ao mesmo tempo:

- **O volante assistido contraesterçava até −23°.** Com a traseira deslizando, `oversteerShareOf` trocava o pedido da tecla pelo alinhamento com a direção de movimento, a partir de 10° de deriva.
- **O ESC freava a roda dianteira externa** para matar a guinada, assim que o freio de mão soltava.
- **O controle de tração cortava a força da traseira.** Sem patinar, a traseira recuperava aderência de uma vez e "puxava" o carro de volta. Por isso a tração não importava: o TCS igualava todas.

## Referência consultada

[drig-race-driver](https://github.com/PipeKnight/drig-race-driver) é GPL-3.0 e reimplementa um jogo comercial. O projeto é MIT, então **nenhum código foi copiado**. Só uma ideia foi conferida: o volante assistido mede a direção pelo eixo dianteiro, e a nossa física já faz isso.

## Decisão

1. **Uma trava de "drift segurado"** (`isDriftHeld` em `DriveState` e em `DynamicsControls`; `nextDriftHeld` em `src/model/play/drive-physics.ts`):
   - Liga quando o freio de mão é puxado acima da velocidade mínima do ESC.
   - Depois de soltar o freio de mão, continua enquanto o acelerador fica apertado e a deriva passa de 6°.
   - O freio, soltar o acelerador ou cair abaixo da velocidade mínima desligam a trava.
2. **Só a traseira perde o teto do TCS** (`longitudinalDemandOf` em `drive-dynamics-step.ts`). Assim a tração decide quanto o acelerador alimenta a deriva:
   - tração traseira: toda a força do motor vai para as rodas que deslizam;
   - integral: a parte da traseira;
   - dianteira: nada, porque o TCS da frente continua. Rodas dianteiras patinando só tirariam a direção.
3. **O ESC vira uma "guarda de guinada"** (`driftYawGuardOf`) enquanto a trava está ligada:
   - Se o carro gira para o lado da tecla, ela não faz nada.
   - Se gira contra a tecla, freia a roda traseira interna, até metade da aderência da traseira, para parar o balanço.
4. **O contraesterço automático abre a janela**: com a trava ligada, o volante só passa a alinhar com o movimento entre 25° e 40° de deriva, em vez de 10° a 18°. Abaixo de 25°, as rodas obedecem à tecla.

## Depois desta decisão

- **15/12/2026:** este modelo passa a ser o estilo **Sim-cade** do [ADR-30](adr-30-modos-de-direcao.md); o padrão do jogo vira o Arcade. A regra de saída não mudou.
- **15/12/2026:** com a massa girante do [ADR-31](adr-31-massa-girante.md), o drift segurado não paga o fator: as rodas já patinam e nada acelera junto com o carro. Sem isso o RX-7 perdia a vantagem sobre o carro de tração dianteira.

## O que ficou de fora

- **Um modo de drift que o jogador liga e desliga.** A trava liga sozinha com o freio de mão.
- **Diferencial autoblocante e embreagem.** A divisão de força segue a do ADR-21.
- **Gamepad e gatilho analógico**, que mudariam a regra de saída (acelerador parcial).

## Consequências

- O carro não balança mais para o lado oposto depois do freio de mão. A guinada mínima depois de soltá-lo fica entre −0,03 e −0,07 rad/s, contra −0,5 antes.
- A tração passa a importar: o RX-7 (traseira) segura o drift 2,57 s; o carro padrão (dianteira), 1,5 s.
- Fora da trava, nada muda: o ADR-24, o ESC preditivo e o TCS seguem iguais.
- A HUD do ADR-25 mostra TCS e ESC apagados durante o drift, porque eles não atuam.

## Evidência

- Probe sem navegador (60 km/h, A + freio de mão por 0,6 s, depois A + W por 3,4 s):

  | Carro (tração) | Guinada mínima depois de soltar (rad/s) | Drift segurado (s) |
  | --- | --- | --- |
  | padrão (dianteira) | −0,06 | 1,50 |
  | Evo / Skyline (integral) | −0,07 | 1,75 |
  | Fusca (traseira) | −0,07 | 1,42 |
  | RX-7 (traseira) | −0,05 | 2,57 |
  | Opala (traseira) | −0,03 | 2,18 |

  Antes da mudança, os cinco invertiam para cerca de −0,5 rad/s.
- Sem acelerador depois do freio de mão, nenhum carro roda: a deriva de pico fica entre 29° e 41° e o carro continua virando.
- `tests/drive-physics.test.ts`:
  - "handbrake turn held into the turn on the throttle never swings…" e "…off the throttle does not spin", para o padrão, o Evo e o Fusca;
  - o grupo "a drift held after the handbrake (ADR-28)", que compara o RX-7 com o carro padrão e confere quando a trava liga e desliga e que TCS e ESC ficam apagados.
  - Com o `src` antigo, 7 dos 11 casos novos falham. Com a mudança, todos passam.
- `npm test` em 14/12/2026: **1169 testes, 1167 passam, 0 falham, 2 `todo`**. `npm run build` limpo.
- **Não verificado:** a sensação ao volante em GPU real, que fica com o mantenedor.
