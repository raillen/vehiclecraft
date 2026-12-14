# ADR-25 — Dirigir como micro jogo em tela cheia, com pausa e saída por comando

- **Status:** provisória (14/12/2026). Há testes de comando e de telemetria, e o fluxo foi verificado no Chrome headless com SwiftShader (ver "Evidência"). Falta o mantenedor jogar em GPU real e aprovar o visual da HUD.
- **Data:** 14/12/2026
- **Altera:** o layout aprovado da interface (AGENTS.md, [ARCHITECTURE](../ARCHITECTURE.md#interface)) no modo Dirigir.
- **Complementa:** [ADR-18](adr-18-modo-dirigir.md) (modo Dirigir), [ADR-21](adr-21-fisica-por-carro.md) (física por carro) e [ADR-22](adr-22-som-do-motor.md) (o switch e o volume do som moram agora no menu de pausa).
- **Revisar se:** entrar cronômetro de volta, gamepad ou toque, ou se o mantenedor quiser voltar ao estúdio sem passar pelo menu.

## Contexto

O modo Dirigir mostrava o carro na pista, mas a interface do estúdio continuava na tela: barra superior, pílula, dock e um HUD pequeno com o botão de sair. O mantenedor pediu que o Dirigir vire um **micro jogo**. Ao clicar em Dirigir, a tela inteira vira o jogo, e só o botão "Sair" do menu de pausa volta ao estúdio.

A HUD segue uma referência de jogo de corrida, sem nada de competição: o projeto é *free-run*, então não há volta, posição, setores, placar, melhor tempo nem bandeira.

## Decisão

1. **Tela cheia, como a sala do dinamômetro.** Com `playMode` ligado, `syncLayout` (`src/ui/shell.ts`) esconde a barra superior, o painel, a pílula, o dock, a barra inferior e a bússola. O botão "Mostrar UI" também some. Só ficam o viewport, a HUD do jogo e, quando aberto, o menu de pausa.
2. **Pausa e saída são comandos** (`src/agent/commands.ts`):
   - `drive.pause { paused: boolean }` liga ou desliga `viewport.drivePaused`. Fora do Dirigir, falha com `DRIVE_NOT_ACTIVE`; um `paused` que não é booleano falha na borda.
   - `drive.exit` desliga `playMode` e a pausa juntos. Fora do Dirigir, também falha com `DRIVE_NOT_ACTIVE`.
   - `drivePaused` é estado de sessão (`ViewportSettings`), como `playMode`. O `session.setViewport` recusa a chave e manda usar `drive.pause`. Quando `playMode` desliga, a pausa zera junto.
3. **A física para de verdade na pausa.** Em `animatePlay` (`src/rendering/viewport/viewport.ts`), a pausa não acumula tempo e silencia o som. Na volta, o relógio recomeça do instante da retomada: o carro não pula o tempo parado.
4. **Teclado do jogo** (`onGameKeyDown` em `shell.ts`):
   - `Esc` alterna a pausa.
   - As teclas de direção só valem fora da pausa, e pausar solta as teclas presas.
   - Os atalhos do estúdio (`Ctrl+K`, `/`, `F`, `V`, `P`, `U`, desfazer e refazer) ficam desligados até sair.
5. **Menu de pausa** (`src/ui/drive-pause-menu.ts`):
   - Cartão do estúdio (`FLOAT_CARD`) com `role="dialog"`, `aria-modal` e foco preso dentro.
   - Itens: `Continuar` (com o foco), som do motor (os mesmos controles do ADR-22), "Câmera gira com o carro" (`cameraFollowsHeading`), a lista de controles e `Sair para o estúdio`.
6. **HUD do jogo** (`src/ui/drive-hud.ts`), sobre tokens próprios `--game-*` em `src/styles.css`:
   - **Embaixo à direita:** conta-giros circular de 270°, com zona vermelha e 10 luzes de troca. As luzes acendem a partir de 70 % do corte e piscam juntas aos 97 %. O centro mostra a marcha, km/h e rpm. Ao lado ficam as pílulas TCS, ABS e ESC, que acendem enquanto a assistência atua.
   - **Embaixo à esquerda:** os quatro pneus (DE, DD, TE, TD) com o percentual da aderência usada. Abaixo, a linha "Deriva X° | Tração …" com a divisão de força entre os eixos, e um radar de força G.
   - **Em cima à direita:** minimapa do circuito, desenhado de `TRACK_WALLS`, com a seta do carro.
   - **Em cima, no centro:** um lembrete de que `Esc` pausa.
   - Os números ficam escondidos dos leitores de tela; um rótulo do grupo leva o resumo, com as assistências ativas.
7. **Telemetria mínima na física** (`DriveTelemetry` em `src/model/play/drive-dynamics.ts`, preenchida em `drive-dynamics-step.ts`):
   - O passo já calculava tudo: a aderência usada por roda, a fração da força motriz na frente, e quando o ABS, o TCS e o ESC cortam ou atuam.
   - Agora ele só devolve esses valores. Nenhuma força, ordem de cálculo ou resultado da dinâmica mudou.
   - O carro arcade, sem `metadata.physics`, devolve a telemetria em repouso e a HUD mostra traços.

## Alternativas descartadas

- **Pausa e saída só na UI, sem comando.** Violaria a regra de que toda opção é comando do registro, e o agente não conseguiria pausar nem sair.
- **`drivePaused` livre no `session.setViewport`.** Abriria pausar fora do Dirigir. O comando próprio dá um erro didático (`DRIVE_NOT_ACTIVE`), e o `setViewport` aponta para ele.
- **Cronômetro, volta e posição, como na referência.** O mantenedor tirou: o circuito é *free-run*.
- **Ler aderência e assistências recalculando a física na UI.** Duplicaria regras e poderia divergir. O passo já tem os números, então devolvê-los custa poucas linhas.

## Consequências

- `Esc` no Dirigir deixa de sair direto: agora pausa. Sair exige dois passos (Esc, depois Sair), como pedido.
- Os pneus do mesmo eixo mostram o mesmo percentual, porque o modelo divide a força por eixo de forma simétrica. Uma diferença entre esquerda e direita só aparece se a física passar a tratar cada roda separada.
- As pílulas TCS e ABS acendem com frequência no carro padrão, porque arrancar com o pedal no fundo já satura o pneu dianteiro. É a física atual, não um defeito da HUD.

## Evidência

- `tests/commands.test.ts`: casos de sucesso e de falha de `drive.pause` e `drive.exit`.
- `tests/play.test.ts`:
  - Fluxo de pausa e saída, recusa de `drivePaused` no `setViewport` e limpeza ao sair.
  - Telemetria: repouso parado e no arcade; TCS na arrancada; ABS freando em curva; ESC acelerando em curva; quatro pneus; divisão de tração.
- `tests/ui-physics.test.ts`: escala do conta-giros, luzes de troca, divisão de tração, radar G, minimapa, seta e resumo falado com as assistências.
- `npm test`: 1158 testes, 1156 passam, 0 falham, 2 `todo` já existentes. `npm run build` limpo.
- Chrome headless com SwiftShader, com cliques e teclas reais (`captures/micro-jogo/`):
  - Ao entrar no Dirigir, a barra superior e o dock somem.
  - Com W e A, a HUD mostra 43 km/h em 1ª, com o TCS aceso.
  - `Esc` abre o menu com o foco em `Continuar`, e o texto da HUD não muda em 1,5 s.
  - `Esc` de novo retoma o jogo.
  - `Sair para o estúdio` devolve a barra superior e o dock.
  - O console fica sem erros.

## Não verificado

- O julgamento visual e a sensação em GPU real ficam com o mantenedor.
