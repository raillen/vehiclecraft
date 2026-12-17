# ADR-36 — Física do jogo em C++: fonte da verdade no game (substitui a paridade com o TS)

- **Status:** aceita provisória (15/12/2026). Complementa o [ADR-34](adr-34-stack-cpp-filament.md) (stack C++) e a
  [especificação de dirigibilidade](../game/handling-spec.md).
- **Data:** 15/12/2026
- **Complementa:** ADR-21 a ADR-31 (modelo de física do modo Dirigir do estúdio, que fica congelado), ADR-34.
- **Revisar se:** o modo Dirigir do estúdio voltar a ser alvo de desenvolvimento ativo, ou a sensação ao volante
  exigir um modelo que o núcleo C++ não comporte.

## Contexto

A primeira versão do game C++ portou o modelo de física do modo Dirigir do estúdio TypeScript passo a passo, com
teste de paridade dourada em 1e-9 (`game/tests/golden-parity.test.cpp`). O porte cumpriu o papel de provar a
stack (ADR-34), mas virou âncora: a dirigibilidade nova — semi-sim com relaxação de pneu, sensibilidade à carga,
câmbio manual, assists desligáveis; arcade sobre o modelo dinâmico com direção suavizada, rampa de aderência do
freio de mão, assistente de drift e nitro — não tem correspondente no TS, e manter dois modelos em paridade
bit a bit custaria cada ajuste duas vezes.

As referências de sensação são jogos de corrida comerciais (semi-sim: um clássico de 2008 e um arcade-sim
moderno; arcade: um clássico de tunning dos anos 2000). A documentação de reimplementações abertas deles é
GPL-3.0 e o projeto é MIT: nenhum código, tabela ou constante desses projetos entra aqui. Trabalhamos só por
comportamento descrito em palavras, com valores de ajuste próprios (ver a proveniência na ficha de
dirigibilidade). Quem implementa não abre os repositórios de referência.

## Decisão

1. **O C++ é a fonte da verdade da física do jogo.** O núcleo de simulação em `game/source/sim` evolui sozinho,
   guiado pela [especificação de dirigibilidade](../game/handling-spec.md) e pelos seus testes de aceite
   (`game/tests/handling.test.cpp`). Valores de ajuste que mudam para fechar um critério são registrados na
   própria ficha, com o motivo.
2. **O modo Dirigir do estúdio TS fica congelado** no modelo dos ADR-21 a ADR-31. Nada em `src/model/play`
   muda por causa do game; o estúdio segue como ferramenta de modelagem e exportação pelo contrato v1.
3. **A paridade dourada sai.** Removidos `game/tests/golden-parity.test.cpp`, `game/tests/golden/`, o gerador
   `scripts/game-golden.ts` e o script `game:golden`. Determinismo bit a bit e piloto automático continuam
   testados, agora sem fixture dourada (carro sintético no teste; assets exportados para contrato/piloto).
4. **O arcade troca o modelo cinemático pelo dinâmico.** Os dois estilos rodam `DriveDynamics` com assistências
   próprias por cima; o modelo cinemático atual fica só como fallback para carro sem resumo físico utilizável.
   O estado de drift do ADR-30 continua como estado de jogo, agora mantido pelas forças (rampa de aderência
   traseira, assistente de drift, aderência traseira no drift).
5. **Regra de licença permanente:** referências de sensação são comportamento observável, nunca código,
   tabelas ou nomes dos jogos/projetos de referência em identificadores. Constantes novas nascem como valores
   de ajuste nossos, com proveniência `design-range` nos comentários.

## Alternativas rejeitadas

- **Manter a paridade TS ⇄ C++:** pagaria cada ajuste de dirigibilidade duas vezes e prenderia o game ao
  modelo congelado do estúdio.
- **Portar a física dos projetos GPL-3.0:** incompatível com a licença MIT do projeto.
- **Manter o arcade cinemático separado:** dois modelos de movimento para o mesmo carro; o drift cinemático
  escrevia a trajetória em vez de emergir das forças.

## Consequências

- **Ganha-se:** um único modelo para evoluir, testes de aceite comportamentais no lugar de paridade numérica,
  e liberdade de ajuste registrada na ficha.
- **Perde-se:** a rede de segurança de comparar com o TS a cada mudança; regressões de sensação só aparecem
  nos testes de aceite e ao volante.
- **Ackermann na pose:** o ângulo de Ackermann (§2.1.7 da ficha) é calculado no estado
  (`steerAngleLeft/RightRadians`), levado em `CarPose` e consumido pelo render em cada pivô `wheel-steer`
  (esquerdo pela origem no eixo do carro); o fallback cinemático também o calcula, além do nitro.
- **Física vertical e interpolação (15/12/2026):** `DriveState` ganha altura, velocidade vertical, inclinação do
  solo e `isAirborne`; em contato o carro segue o terreno (quedas de até 0,2 m por passo são absorvidas pela
  suspensão), acima disso voa balisticamente com gravidade e arrasto até pousar, sem forças de pneu/freio nem
  assistente de drift; no ar o yaw em baixa (§2.3) é amortecido a 4/s. O fallback cinemático ganha a rampa do
  freio de mão, o estado de drift e o bônus de nitro por drift. A sessão guarda o estado anterior ao passo fixo
  e interpola pose, atitude e curso das rodas para o render (`interpolationFraction()`), sem alterar a simulação
  determinística de 120 Hz.

## Evidência (15/12/2026)

- `bash game/scripts/verify.sh` verde: formato, build `-Werror`, clang-tidy, ctest e ASan+UBSan —
  337 asserções em 15 casos de teste, incluindo os 9 testes de aceite da ficha de dirigibilidade.
- Piloto automático headless completa a volta nos dois estilos: arcade 63,5 s, sim-cade 36,7 s
  (carro padrão do contrato, `vehiclecraft-game --autopilot --style arcade|simcade`).
- Capturas Vulkan headless da pausa (toggles de assistência) e da direção com a barra de nitro conferidas.
- Sensação ao volante em GPU real e entrada física de teclado/gamepad: **não verificadas** nesta sessão
  (mesma limitação já registrada para a primeira versão).
- Rodada de 15/12/2026 (Ackermann na pose e nitro no fallback cinemático): `verify.sh` verde com 351 asserções
  em 17 casos; piloto automático no teste 9: arcade 54,45 s, sim-cade 34,84 s (a medição de 63,5/36,7 s acima
  não se repetiu nesta rodada; o caminho dinâmico do Evo não foi alterado).
- Rodada de 15/12/2026 (física vertical, fallback cinemático com drift e interpolação visual): `verify.sh`
  verde com 378 asserções em 21 casos; piloto automático no teste 9: arcade 54,45 s, sim-cade 34,84 s;
  execução com janela Vulkan após a tolerância de queda de 0,2 m: arcade 57,8 s (3429 quadros), sim-cade
  35,9 s (2133 quadros). A tolerância foi necessária porque as células do terreno exportado chegam a
  ~0,11 m/passo a 40 m/s e lançavam o carro em voo a cada passo (volta de 54,45 s → 64,0 s) antes de ajustá-la.
