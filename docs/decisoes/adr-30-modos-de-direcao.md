# ADR-30 — Dois estilos de direção no Dirigir: Arcade, com o drift como estado do jogo, e Sim-cade, com o drift pelos pneus

- **Status:** provisória (15/12/2026). Há testes em `tests/drive-physics.test.ts` e `tests/drive.test.ts`. Rodou no navegador sem erro; falta o mantenedor julgar a sensação em GPU real (ver "Evidência").
- **Data:** 15/12/2026
- **Complementa:** [ADR-28](adr-28-drift-tracao.md) (drift segurado pelos pneus), que passa a ser o estilo Sim-cade, e [ADR-25](adr-25-dirigir-micro-jogo.md) (menu de pausa).
- **Altera:** `ViewportSettings` ganha `drivingStyle` (`'arcade' | 'simcade'`, padrão `'arcade'`), mudado por `session.setViewport`. `DriveState` ganha `arcadeDrift`. `StepDriveInput` ganha `drivingStyle` opcional (padrão `'simcade'`, o modelo que os testes de física medem).
- **Revisar se:** entrar gamepad com gatilho analógico, um terceiro estilo, ou se o Sim-cade ganhar a melhoria registrada em "Próximo passo".

## Contexto

O ADR-28 deixa o drift nascer dos pneus: o freio de mão solta a traseira e o acelerador alimenta a deriva conforme a tração. É fiel, mas exige dosar acelerador e contraesterço com teclas binárias.

O mantenedor pediu, em 15/12/2026, dois estilos escolhidos no menu de pausa:

- **"Arcade com drift como estado"**, a prioridade agora;
- **"Sim-cade"**, o modelo do ADR-28, com a melhoria registrada para depois.

Jogos de corrida arcade (a família Ridge Racer, o OutRun 2, o Need for Speed recente) tratam o drift como um estado do jogo. Uma regra de entrada liga o estado, o jogo sustenta o ângulo e uma regra de saída o desliga. Os pneus não decidem.

## Decisão

1. **Configuração.** `drivingStyle` em `ViewportSettings`, padrão `'arcade'`. A validação recusa outro valor com mensagem em português. O menu de pausa ganha a seção "Estilo de direção", um rádio segmentado `Arcade / Sim-cade` com uma linha de descrição.
2. **Entrada do drift arcade.** Freio de mão com uma tecla de direção, acima da velocidade mínima do ESC e sem o freio de serviço. A direção do drift fica travada na tecla.
3. **Enquanto vale** (`arcadeDrift.phase = 'held'`), o jogo escreve o movimento em vez dos pneus:
   - a trajetória gira a `ω = direção · min(μ·g·0,9 / v, 1,5 rad/s)`, a curva que a aderência aguentaria;
   - o ângulo da carroceria com a trajetória (β) vai ao alvo a 1,5 rad/s. O alvo padrão é 30°;
   - a velocidade só perde: 1 m/s² com acelerador, 3 m/s² sem ele, mais 3 m/s² com o freio de mão;
   - as rodas mostram o contraesterço, apontando para a trajetória (`−β`, limitado ao esterço máximo);
   - a aceleração lateral `v·ω` fica no estado, então a carroceria rola no drift (ADR-29) sem código a mais;
   - marcha, rpm, som e telemetria continuam vindo de `stepDriveDynamics`.
4. **Saída.** Soltar a tecla, apertar a outra, o freio de serviço ou cair abaixo da velocidade mínima. Então começa a fase `recovering`: a trajetória para de girar e β volta a 0 a 1,5 rad/s. Abaixo de 1° o estado some e os pneus assumem um carro alinhado.
5. **Troca de lado.** Freio de mão com a outra tecla, mesmo no meio de um drift, começa um drift novo para o outro lado.
6. **Sim-cade** é o ADR-28 sem mudança: a trava segue enquanto o acelerador fica apertado e a deriva passa de 6°.
7. **Fora do drift, o Arcade usa os pneus** como o Sim-cade, mas o freio de mão sem drift só trava a traseira (não liga a trava do ADR-28).
8. **Constantes** em `drive-physics.ts`, com rótulo `design-range` (ajustadas pela sensação de jogos arcade, não medidas).

## Próximo passo (Sim-cade)

Registrado para depois, a pedido do mantenedor:

- acelerador parcial (gamepad) dosando a deriva, em vez de liga e desliga;
- contraesterço do jogador somando ao da assistência, em vez de substituí-lo;
- regra de saída pela taxa de guinada, não só pelo ângulo de 6°.

## O que ficou de fora

- **Pontuação ou medidor de drift** (estilo de jogos de drift). Não há placar no Dirigir (ADR-25).
- **Drift arcade nos carros sem `metadata.physics`.** O modelo arcade antigo não tem estado de drift e segue igual.
- **Colisão como saída.** Bater no muro durante o drift não o encerra; o muro só corrige a posição.
- **Lombadas durante o drift arcade.** A cinemática ignora a rampa da lombada (`shortcut`: a lombada é curta; vale rever se a pista ganhar relevo).

## Consequências

- O padrão do jogo passa a ser o Arcade. Quem quer o modelo do ADR-28 escolhe Sim-cade no menu de pausa.
- Os testes de física continuam medindo o Sim-cade, porque `stepDrive` usa `'simcade'` quando o estilo não vem.
- Há um único `TODO(human)` novo: `arcadeDriftTargetSideslipRadians` em `drive-physics.ts`. Ele devolve o alvo constante de 30° até o mantenedor decidir como o ângulo responde à velocidade e ao acelerador.

## Evidência

- `tests/drive-physics.test.ts`, grupo "arcade drift (ADR-30)":
  - entra com freio de mão e tecla a 70 km/h, para o lado da tecla; não entra a 2 m/s nem sem tecla;
  - segurado só com a tecla, fica a 30° ± 2°, gira para o lado do drift, contraesterça (< −0,3 rad), rola (> 3 m/s² lateral) e perde menos de 4 m/s;
  - soltar a tecla endireita: em 1 s o estado some e sobra menos de 2° de deriva;
  - o freio e a outra tecla encerram; freio de mão com a outra tecla troca de lado;
  - o Sim-cade nunca liga o estado arcade.
- `tests/drive.test.ts`: o estilo começa em `arcade`, troca para `simcade` e recusa `"simulação"` com a mensagem "Estilo de direção…".
- Os 6 testes do ADR-28 que dependiam da regra de saída voltaram a passar no Sim-cade (veja o [ADR-31](adr-31-massa-girante.md) sobre o drift e a massa girante).
- **Navegador** (Chrome, porta 3022, painel oculto, 15/12/2026):
  - o menu de pausa mostra "Estilo de direção" e troca entre Arcade e Sim-cade (`aria-checked` confere);
  - um drift arcade por teclas simuladas entrou, rolou a carroceria até 2,5° e, ao soltar a tecla, a deriva caiu para menos de 1°;
  - nenhum erro no console.
- **Não verificado:** a sensação ao volante em GPU real. Com o painel oculto, o quadro roda lento e o carro saiu da pista, então o ângulo segurado no circuito não foi julgado no navegador.
