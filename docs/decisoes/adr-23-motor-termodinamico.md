# ADR-23 — Núcleo termodinâmico do motor (ciclo 0-D) alimentando som, partida, backfire, espacialização e o dyno opcional

- **Status:** aceita (13/12/2026 — decisão do mantenedor registrada na tarefa; evidência em "Evidência")
- **Data:** 13/12/2026
- **Revisar se:** o núcleo termodinâmico passar a disputar o giro com a física de condução (ADR-21), se o custo por amostra estourar o orçamento do worklet em hardware alvo, ou quando a modelagem 3D do motor exigir a geometria interna real (cames, coletores) em vez da derivada por classe.
- **Relaciona-se com:** [ADR-21](adr-21-fisica-por-carro.md) (a física de condução segue arcade tabular; este núcleo não a substitui) · [ADR-22](adr-22-som-do-motor.md) (a síntese ganha fluxo físico, partida, backfire e espaço) · [ADR-01](adr-01-parametros-em-camadas.md) (o spec deriva de chaves `powertrain.*` existentes, sem campo novo no contrato).

## Contexto

O porte da primeira rodada (PR #9) sintetizava o escape de pulsos paramétricos (lobo de came × dreno × energia de carga). O mantenedor pediu o restante do engine-sim — "porte tudo que ainda falta" — e escolheu a **simulação termodinâmica inteira adaptada** ao projeto (opção C), porque motores serão modelados futuramente (geometria, painel, interior). Na mesma rodada, partida, backfire e espacialização — que o ADR-22 tinha como fora de escopo — entraram como itens da mesma entrega.

O engine-sim original resolve corpos rígidos (virabrequim/bielas/pistões como restrições) a milhares de passos por segundo, com gases 0-D por câmara fluindo por válvulas reais. Portar esse solver inteiro foi rejeitado (ver Alternativas); o que se porta é o **ciclo termodinâmico** que produz torque e fluxos, com a mesma estrutura de sinais (fluxo de escape por cilindro → coletor → escape; admissão → cilindros).

## Decisão

1. **Núcleo em `src/model/powertrain/thermo-engine.ts`** (puro, determinístico, headless):
   - Geometria exata de virabrequim-biela (volume, derivada para torque de gás), razão de compressão e perda de calor por classe/arranjo (boxer a ar perde mais).
   - Gás por cilindro (massa, temperatura, combustível): fluxos pelas válvulas por orifício compressível com os lobos harmônicos já portados (admissão 232°/9,2 mm, escape 236°/9,6 mm, centros em +450°/+270° após a ignição daquele cilindro).
   - Combustão de Wiebe (a=6,908, m=2) fração liberando `0,68 × LHV × massa de combustível` (o restante é dissociação/incompleta, `design-range`); avanço de ignição por rotação/carga; calor de parede proporcional ao excesso de temperatura.
   - Coletores de admissão (plenum com borboleta) e escape (volume por banco, saída pela ponteira) com pressões próprias — é a dinâmica que amacia/ritma o fluxo.
   - Spec derivada sem campo novo: deslocamento do **BMEP de pico por classe** sobre o torque de pico já ancorado (`deriveThermoEngineSpec`), curso/furo pela razão do arranjo, diâmetros de válvula/proporção do furo, áreas por ponteira de `powertrain.exhaustTipDiameterMm`.
2. **Integração com a física que já existe, sem trocar o dono do giro:**
   - **Som**: nos motores de pistão, os canais de escape/admissão passam a ser alimentados pelo fluxo do ciclo (somado por banco, como o buffer de staging do original), no lugar do pulso paramétrico. O rotativo mantém o caminho paramétrico (sem pistões não há ciclo 0-D de cilindro).
   - **Dyno**: `physics.dyno` ganha `engineModel: 'thermo'` (padrão `'table'`): a curva de torque da varredura em regime substitui a de tabela nas entradas do dyno, com `engineModel: 'thermo'` marcado no resultado. Elétrico e rotativo recusam com erro didático. Nada muda no caminho padrão (goldens e marcas intactos).
   - **Condução (ADR-21) inalterada**: o RPM continua vindo de `stepDrive`/dyno; o núcleo não integra o movimento do carro.
3. **Partida**: o `EngineSoundController` ganha rampa de arranque (cranking irregular ~320 rpm por 0,5 s, flare até a lenta em ~1,1 s, `isCranking` no controle); durante o crank não há combustão (fluxo de bombeamento + whine de arranque filtrado no sintetizador), e os primeiros fogos só entram acima de 55% da lenta.
4. **Backfire**: um pool determinístico de combustível não queimado acumula durante cortes de ignição e desacelerações quentes; ao fim do corte ou ao soltar o pé com carga recente, o pool vira um pop moldado (ataque de 4 ms, decaimento de 14 ms) injetado antes da convolução do escape — pop com corpo de tubo, não clique seco.
5. **Espacialização**: o player ganha ganho + `StereoPanner` entre o worklet e a saída; o viewport posiciona a ponteira real (socket `exhaust` do ativo, transformado ao mundo) contra a câmera a cada quadro (pan pelo lado, ganho pela distância `1/(1+d/14)`) e aplica Doppler sobre o RPM lido pela velocidade relativa câmera/carro. No dinamômetro o carro está parado e o efeito é só da câmera orbitando.

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Portar o solver C++ inteiro (corpos rígidos + gases a ~10 kHz) | Dezenas de milhares de linhas, outro regime de custo no navegador, e ganho zero na condução — o giro já vem calibrado da nossa física. O ciclo 0-D captura a parte que produz torque e fluxo. |
| Seguir só com o pulso paramétrico | Rejeitado pelo mantenedor nesta rodada: os motores futuros (modelagem 3D) precisam do ciclo como base, não de uma forma de pulso solta. |
| Trocar a curva do dyno pela termodinâmica como padrão | A varredura 0-D acerta as âncoras a ±25% (medido), pior que a tabela ancorada a ±15% das fontes primárias. Fica como modo opt-in comparável, não como verdade nova. |
| Espacializar dentro do worklet | O worklet é mono e agnóstico de cena; pan/ganho/Doppler moram no grafo da página (player) e a posição vem do viewport, que já conhece carro e câmera. |

## Consequências e limites

- **Rotativo segue paramétrico** (sem pistões não há ciclo de cilindro neste desenho); elétrico segue o zumbido do ADR-22.
- **Classe `work` (diesel) é modelada como ignição por vela** com taxa de compressão capeada em 12 — o torque se mantém pelo BMEP de 16 bar da derivação, mas o ciclo não é diesel de verdade.
- **O clássico `work` e os demais** calibram a varredura a ±25% das âncoras de tabela (medido: i4 +11%, boxer-4 +23%, i6 0%, V8 +11%); é faixa de sanidade de modelo 0-D, não a curva oficial.
- **Custo**: o ciclo roda por amostra de áudio com subpassos ≤2° de virabrequim; adapter de dyno roda a varredura inteira sob demanda. Nenhuma medição em hardware fraco ainda (mesmo risco do ADR-22).
- **Partida toca a cada entrada** no Dirigir/dinamômetro (novo controlador): é o ritual de ligar o carro; se enjoar, o ajuste é o tempo de rampa no controlador, não arquitetura.
- A **geometria interna real para o motor 3D** (cames, bielas, coletores desenhados) continua futura: o spec já carrega furo/curso/comprimentos de tubo derivados, mas nenhuma peça nova entra no GLB por este ADR.

## Evidência

- **Núcleo** (`tests/thermo-engine.test.ts`): spec do rotativo recusada; furo do i4 padrão na faixa do 1.0 TSI; motorando sem faísca fica na pressão de compressão (`CR^γ`, ~27 bar medidos); disparando, pico de 36–40 bar a 3.000 rpm; determinismo bit a bit; avanço hostil limitado sem travar; varredura com pico dentro de ±25% das quatro âncoras (i4 200, boxer-4 110, i6 392, V8 563 N·m).
- **Som** (`tests/engine-sound.test.ts`, 47 testes): fundamentais por arranjo com o fluxo do ciclo, partida do controlador (crank < 500 rpm → lenta em ~1,1 s), pop audível após corte longo sem estourar o clique do corte curto, pan/ganho espaciais puros.
- **Comando** (`tests/physics-commands.test.ts`): `engineModel: 'thermo'` roda 0–100 e dyno-pull com curva distinta da tabela; erro didático para valor inválido, elétrico e rotativo.
- **Suíte completa** em 13/12/2026: **1147 testes, 1145 passam, 0 falham, 2 `todo`** (as decisões pendentes de sempre); build limpo.
- **Navegador** (3020, headless+SwiftShader): Dirigir e sala de dinamômetro sem erros além do favicon pré-existente; WAVs de conferência em `captures/som-motor-v3/` (fora do commit) com lenta RMS 0,07–0,13 e picos ≤ 0,61.
- **Não verificado:** timbre ao ouvido (idem ADR-22), custo em hardware fraco, e a curva termodinâmica contra um dinamômetro real ponto a ponto (a faixa ±25% é contra as âncoras de tabela, não contra medição).
