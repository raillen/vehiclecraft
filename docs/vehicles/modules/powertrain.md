# Módulo `powertrain` (v7)

**v7 (som do motor por carro, ADR-22):** uma chave de escolha nova, `powertrain.engineLayout` (arranjo do motor: `i3`, `i4`, `i6`, `boxer-4`, `boxer-6`, `v6`, `v8-cross-plane`, `v8-flat-plane`, `v10`, `v12`, `rotary-2`), `type: 'part'` com cards de ícone SVG próprio (`engine-layout-*`), padrão `i4`, oculto no elétrico. Nenhuma altera peça ou material (`affects: 'metadata'`), então a geometria é a da v6; o bump muda as sementes do dono. A tabela de arranjos (cilindros, bancos, ângulo do V, virabrequim e ordem de ignição) mora em `src/model/powertrain/engine-layouts.ts` e alimenta hoje a síntese procedural do som (`src/core/audio/`, perfil em `src/model/powertrain/engine-sound-profile.ts`); foi desenhada para alimentar também o **motor 3D futuro** (modelagem junto do painel e do interior) sem trocar o parâmetro. O V8 existe em dois arranjos, cruzado e plano; o elétrico ganha um zumbido de inversor próprio em vez de fingir combustão. Decisão, alternativas e limites: [ADR-22](../../decisoes/adr-22-som-do-motor.md). Detalhes, fontes dos presets e a nota de uso futuro na geometria: seção "Arranjo do motor e som (v7)".

**v6 (Fase 3 da física, ADR-21):** duas chaves de escolha novas, `powertrain.outputClass` (classe de motor: `economy`, `standard`, `performance`, `high-performance`, `work`) e `powertrain.gearingProfile` (`short`, `medium`, `long`). Nenhuma altera peça ou material (`affects: 'metadata'`), então a geometria é a da v5; o bump de versão muda as sementes de textura e as sub-seeds do dono (todo sorteio de `powertrain.*` e de `car.*` muda). Os 8 cards novos usam ícone SVG próprio (`output-*` e `gearing-*`). O módulo só guarda a escolha: as tabelas de motor e de marchas ficam em `src/model/physics/engine.ts`, o deslocamento de massa por classe em `src/model/physics/mass.ts`, e o dinamômetro headless em `src/model/physics/dyno.ts`. Números, medidas e a decisão em aberto: seção "Tabelas e dinamômetro (v6)".

**v5 (Fase 1 da física, ADR-21):** duas chaves de escolha novas, `powertrain.enginePosition` (onde fica o motor) e `powertrain.drivenAxles` (qual eixo recebe a força), que a massa e a distribuição de peso consomem (`src/model/physics/mass.ts`). Nenhuma altera peça ou material, então a geometria é a mesma da v4; o bump de versão muda as sementes de textura. Os 12 cards usam ícone SVG próprio.

**v4:** ponteiras com lábio enrolado e parede com espessura, mais um tubo interno escuro recuado visível pela boca (peça nova `powertrain.exhaust.bore`, slot `exhaust-bore`, preset `interior-dark`). Sem parâmetros novos; o bump de versão muda as sementes de textura do módulo (hashes de material de todas as peças `powertrain.*`).

**v3 (v0.4):** ponteiras com faixa de óxido de têmpera (variante `heat-tint`, porte de GLSL Studies thermal/02). Geometria igual à v2.

Código: `src/model/modules/powertrain.ts` · `src/generators/modules/powertrain.ts`. Decisão: [ADR-03](../../decisoes/adr-03-eletrico-variante.md).

## Escopo

Tipo de motorização e suas partes visíveis de fora: ponteiras de escapamento e tampa de recarga. Motor, bateria, radiador e transmissão não são modelados.

> **Lacunas 4 e 5 parcialmente fechadas (Fase 4a, 13/12/2026):** potência e torque de pico das quatro classes a combustão de passeio (`economy`, `standard`, `performance`, `high-performance`), do elétrico `standard` e as três tabelas de marchas (`short`, `medium`, `long`) têm âncora primária de fabricante a ±15 % ([fontes](../../research/fisica-veicular.md#fontes)) e passam a `dossie`. Ficam em `design-range`: combustão `work` (Hilux 150 kW / 500 N·m está +20 % / +16 %, fora da banda), elétricos `economy`/`performance`/`high-performance`/`work`, marcha lenta, corte, rotações dos picos, eficiência, relação única elétrica e a massa por classe. A relação final do perfil `long` subiu de `3,00` para `3,60` para entrar no envelope primário (1ª total `12,96` em 12,7–19,8). Ver seção "Tabelas e dinamômetro (v6)" e [dossiê, seção 6](../../research/fisica-veicular.md#6-lacunas-que-bloqueiam-números-de-verdade).

## Schema (`powertrain.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `powertrain.type` | part | combustion, hybrid, electric | combustion | weighted (3 : 1 : 1,5) |
| `powertrain.enginePosition` | part | front, front-mid, mid, rear (`ground.car` libera todas com `randomWeightsWhen` 4 : 1 : 0 : 0) | front | weighted (4 : 1 : 1 : 0,5), sorteada por último; oculto se elétrico |
| `powertrain.drivenAxles` | part | front, rear, all | front | weighted (3 : 2 : 1) |
| `powertrain.outputClass` | part | economy, standard, performance, high-performance, work | standard | weighted (3 : 4 : 1,5 : 0,5 : 1); `ground.car` troca os pesos pela carroceria; `metadata` |
| `powertrain.gearingProfile` | part | short, medium, long | medium | weighted (1 : 3 : 1); oculto se elétrico; `metadata` |
| `powertrain.engineLayout` | part | i3, i4, i6, boxer-4, boxer-6, v6, v8-cross-plane, v8-flat-plane, v10, v12, rotary-2 | i4 | weighted por classe de motor (sorteada depois dela, `randomOrder: 2`); oculto se elétrico; `metadata` — **v7** |
| `powertrain.exhaustLayout` | part | single, dual-side, center-twin, quad-sport, jdm-angled | single | weighted (3 : 1 : 1 : 0,8 : 0,7); oculto se elétrico |
| `powertrain.exhaustTipDiameterMm` | int | 35–120 (passo 5) | 50 | triangular; oculto se elétrico |

## Derivado

`describePowertrainFeatures(parameters) → { hasExhaust, exhaustSlots, hasChargePort, needsCoolingIntake }`. Famílias usam para dicas semânticas e para casar a carroceria com o módulo, nunca para mudar escolhas do usuário. `exhaustSlots` (16/12/2026) lista os sockets que as ponteiras ocupam (tabela `EXHAUST_LAYOUT_SLOTS` no modelo: `single` e `jdm-angled` → direita; `dual-side` e `quad-sport` → esquerda e direita; `center-twin` → centro; elétrico → nenhum). O `ground.car` abre o recorte do para-choque só nesses sockets. A tabela saiu do gerador para o modelo sem mudar a saída do módulo, por isso não houve bump de `POWERTRAIN_MODULE_VERSION`.

## Sockets consumidos

- `ExhaustSocket { id, slot: left | center | right, position, direction }`: `single` usa `right`; `dual-side` usa `left` e `right`; `center-twin` usa `center` com duas ponteiras a ±0,68 diâmetro; `quad-sport` usa `left` e `right` com duas ponteiras por lado (diâmetro limitado a 0,068 m); `jdm-angled` usa `right`, com ponteira larga e chanfrada.
- `ChargePortSocket { id, position, normal, up }`: ocupado em `hybrid` e `electric`.

## Geometria e materiais

Ponteira (v4): duas peças. `powertrain.exhaust` (casco, `metal-dark` no `single`, `chrome` nos demais, variante `heat-tint`): barril, colar, parede e lábio enrolado em meia-cana (raio ~11% do diâmetro, 8 passos no LOD0, 2 no LOD1, degrau reto no LOD2). `powertrain.exhaust.bore` (tag `exhaust`, slot `exhaust-bore`, `interior-dark`): tubo interno recuado com fundo quase fechado, para a boca não parecer oca. Formato por layout, só pela geometria: `single` redonda; `dual-side` com boca chanfrada; `center-twin` oval (mais larga que alta); `quad-sport` com lábio mais fino e degrau menor; `jdm-angled` maior, lábio grosso, corte inclinado (yaw/pitch). Segmentos: 32 no LOD0, base 20 nos demais. A orientação continua pela direção do soquete (yaw). Tampa de recarga: retângulo arredondado 120 × 90 mm pintado na cor principal sobre uma fresta escura de 130 × 100 mm. Peças: `powertrain.exhaust` e `powertrain.exhaust.bore` (tag `exhaust`), `powertrain.charge-port.door` e `.seam` (tag `charge-port`).

## Testes exigidos

Elétrico: nenhuma peça `exhaust`, soquetes de escape vazios, tomada ocupada. Combustão: tomada vazia. Preset `car.eletrico-urbano` gera sem erros.

## Extensão (v5 e v6, ADR-21)

Estado: **v5 implementada (Fase 1, 12/12/2026) e v6 implementada (Fase 3, 13/12/2026)**. Entra em duas versões (a v4 já é a do tubo interno do escapamento): **v5 na Fase 1** (`enginePosition` e `drivenAxles`, que a massa e o CG precisam) e **v6 na Fase 3** (`outputClass` e `gearingProfile`, com as lacunas 4 e 5 ainda abertas e os números em `design-range`). Cada uma exige **bump do módulo** e do `generatorVersion` das famílias consumidoras (as sub-seeds dependem da versão do dono). Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md). Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md).

**Resposta curta:** o módulo ganha quatro chaves de escolha (todas cards, nenhuma muda a malha): onde fica o motor, quais eixos recebem tração, que classe de motor e que perfil de marchas. A física lê essas escolhas; o desenho não muda.

### Chaves novas

| Chave | Tipo | Opções | Default | Random |
| --- | --- | --- | --- | --- |
| `powertrain.enginePosition` | part | front, front-mid, mid, rear | front ⚠️ | weighted ⚠️ (4 : 1 : 1 : 0,5); oculto se elétrico — **v5, implementada** |
| `powertrain.drivenAxles` | part | front, rear, all | front ⚠️ | weighted ⚠️ (3 : 2 : 1) — **v5, implementada** |
| `powertrain.outputClass` | part | economy, standard, performance, high-performance, work | standard `dossie` | weighted ⚠️ (3 : 4 : 1,5 : 0,5 : 1); em elétrico vira torque constante e depois potência constante — **v6, implementada; fontes na Fase 4a** |
| `powertrain.gearingProfile` | part | short, medium, long | medium `dossie` | weighted ⚠️ (1 : 3 : 1); oculto no elétrico (uma só relação) — **v6, implementada; fontes na Fase 4a** |

- **Layout em duas chaves, não em uma** (decisão de 12/12/2026). `enginePosition × drivenAxles` descreve FF, FR, FMR, MR, RR e AWD sem abreviar, e mantém a posição do motor no AWD. Alternativa descartada: uma chave única FF/FR/MR. A distribuição de peso sai de uma tabela indexada pelo par, na ficha do [chassis](chassis.md#valores-derivados).
- **Combinações sem sentido físico ficam indisponíveis** (implementado na v5): `drivenAxles = front` só com `enginePosition = front`; `front-mid`, `mid` e `rear` só com `rear` ou `all`. As duas chaves são deste módulo, então ele mesmo declara a regra (`availableWhen` e `unavailableHint` em português, de `src/model/assets/parameter-schema.ts`). O módulo não conhece a família nem o `chassis`. **Num elétrico a posição do motor não conta:** o controle fica oculto e as duas regras valem como satisfeitas (tração dianteira e posições de trás liberadas), porque a validação confere a disponibilidade de toda opção, visível ou não, e um valor guardado e oculto não pode gerar erro num controle que o jogador não vê. Voltar para combustão com uma combinação inválida mostra o erro no controle agora visível, com a dica. Em `ground.car` isso não chega a acontecer: a família guarda `front` na posição enquanto a motorização é elétrica (`normalizeCarParameters`, padrão do ADR-11), e `front` vale com qualquer tração.
- **Ordem do sorteio:** `enginePosition` é sorteada por último (`randomOrder: 1`), depois do tipo e da tração, para que a combinação sorteada seja sempre válida; o teste cobre 200 sementes.
- **`outputClass`** guarda a classe de motor (potência, torque, rotação de marcha lenta e de corte). Em elétrico a chave continua existindo, mas o motor tem torque constante até a rotação-base e potência constante depois. Valores: tabelas da v6 abaixo, com procedência mista (`dossie` onde há âncora primária a ±15 % e `design-range` no restante; lacuna 4).
- **`gearingProfile`** escolhe a escala de relações (curta, média, longa). Valores: tabela da v6 abaixo, dentro do envelope primário da lacuna 5 (1ª total 12,7–19,8; última total 2,1–3,9; final 2,87–5,06). No elétrico a chave fica oculta: o valor guardado não é lido, porque o motor tem uma só relação.
- **Override do consumidor (`ground.car`):** só os pesos do sorteio de `outputClass` seguem a carroceria (`randomWeightsWhen`, mesmo padrão de `suspension.travelClass`): picape sorteia `work` primeiro e nunca `economy`; SUV, `standard` primeiro; as demais, `standard` e `economy`. O usuário escolhe qualquer classe em qualquer carroceria. Não estreita nem amplia opções.
- `enginePosition` e `drivenAxles` ficam em `group: 'chassis'` (aba **Chassi**, desde a Fase 5 em 13/12/2026); as demais chaves ficam em `group: 'powertrain'`. Todas levam `label` e `description` em português, `affects: 'metadata'` (para as chaves de física) e `subSeedComponent` (`powertrain:<componente>`).
- **Nomes dos valores derivados** (no contrato `VehiclePhysicsSummary`, `src/model/assets/contract.ts`): `peakPowerKilowatts`, `peakTorqueNewtonMeters`, `torqueCurve`, `idleRevolutionsPerMinute`, `redlineRevolutionsPerMinute`, `finalDriveRatio`. Procedência: `peakPowerKilowatts`, `peakTorqueNewtonMeters`, `gearRatios` e `finalDriveRatio` seguem a procedência da linha na tabela (`dossie` com âncora primária a ±15 % ou `design-range`); `torqueCurve` é `derived`; `idleRevolutionsPerMinute`, `redlineRevolutionsPerMinute` e `efficiency` seguem `design-range`.

### Override esperado do consumidor (`ground.car`)

O módulo aceita as quatro posições. Na Fase 1–3, `ground.car` estreitava `enginePosition` a `front` e `front-mid` (`allowedChoices`) porque o `EngineBaySocket` só existe na frente. Na Fase 4a (13/12/2026), conferimos no código que nenhum gerador lê `powertrain.enginePosition` — a posição do motor não altera nenhuma malha. Por decisão local registrada na ficha do carro, `ground.car` liberou `mid` e `rear` na escolha manual (para os presets `car.fusca` com motor traseiro e `car.formula-1` com motor central) e manteve o estreitamento no **sorteio** via `randomWeightsWhen: () => ({ front: 4, 'front-mid': 1, mid: 0, rear: 0 })`, evitando que carros aleatórios virem motor central ou traseiro por acaso. O `EngineBaySocket` continua sob o capô dianteiro (`shortcut:` o bloco visual do cofre não acompanha `mid`/`rear` até haver socket dedicado).

Esse socket **não consta em `SocketKind`** (`src/model/assets/contract.ts`), portanto não entra em `metadata.sockets` nem no GLB.

### Tabelas e dinamômetro (v6)

**Regra de procedência (Fase 4a, 13/12/2026):** uma linha das tabelas abaixo recebe `ProvenanceLabel` `dossie` quando uma ficha primária de fabricante ([fontes](../../research/fisica-veicular.md#fontes)) tem potência e torque de pico (motores) ou totais da 1ª e da última marcha (câmbios) dentro de **±15 %** da linha; caso contrário segue `design-range`. Marcha lenta, corte, rotações de pico, eficiência da transmissão, relação única elétrica e o corte elétrico ficam em `design-range` (não constam das fichas ou variam por calibração); as curvas, picos medidos na curva e tempos do dinamômetro são `derived`. Código: `src/model/physics/engine.ts` (curvas e marchas), `tire.ts` (μ e Crr, ver [wheel-set](wheel-set.md)), `mass.ts` (massa por classe), `rotating-mass.ts` (fator de massa girante de Gillespie, `1 + 0,04 + 0,0025·relação²`, [ADR-31](../../decisoes/adr-31-massa-girante.md)), `aero.ts` (estimador de Cd) e `dyno.ts` (dinamômetro, com amostras temporais desde a Fase 5). A família junta tudo em `deriveCarDrivetrain` (`src/model/families/ground/car/drivetrain.ts`), publica no contrato `metadata.physics` (`src/model/families/ground/car/physics-summary.ts`) e expõe nos `extras.vehiclecraft.physics` do GLB e nos comandos `physics.describe` / `physics.dyno` (Fase 5).

**Tabela 1 — motor de combustão** (o híbrido usa a curva da combustão da mesma classe; `shortcut:` sem assistência elétrica modelada). Curva por quatro pontos ligados por retas: marcha lenta = 0,60 × torque de pico; torque de pico; potência de pico (`T = P / ω`); corte = 0,92 × `P / ω` do corte. O pico de potência e o de torque que a função devolve são **medidos** na curva (varredura de 50 rpm), não copiados da tabela.

| Classe | Potência alvo (kW) | Torque de pico (N·m) | Giro do torque de pico (rpm) | Giro da potência de pico (rpm) | Marcha lenta (rpm) | Corte (rpm) | Procedência e âncora primária (±15 %) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `economy` | 60 | 110 | 3.500 | 5.800 | 850 | 6.300 | `dossie` — Hyundai HB20 1.0 12V flex: 58,8 kW / 100,0 N·m |
| `standard` | 100 | 190 | 4.000 | 6.000 | 800 | 6.500 | `dossie` — VW 1.0 TSI (T-Cross 200 TSI etanol): 94 kW / 200 N·m |
| `performance` | 206 | 392 | 3.000 | 6.200 | 850 | 7.000 | `dossie` — VW Golf GTI 2.0 TSI (169 kW / 350 N·m); Nissan RB26DETT (206 kW / 392 N·m). **Em recalibração (16/12/2026):** era 180 / 340; ver nota abaixo |
| `high-performance` | 330 | 540 | 4.800 | 7.000 | 900 | 7.800 | `dossie` — Ford Mustang GT 5.0 V8: 358 kW / 563 N·m |
| `work` | 120 | 420 | 1.800 | 3.600 | 750 | 4.500 | `design-range` — Hilux 1GD-FTV 2.8 (150 kW / 500 N·m) fica +20 % / +16 % fora da banda |

**Recalibração da classe `performance` em andamento (16/12/2026, escolha do mantenedor):** com a massa girante do [ADR-31](../../decisoes/adr-31-massa-girante.md), três presets esportivos passavam do limite de 6,5 s no 0–100: `car.evo-sedan` 6,68 s, `car.skyline-r34` 6,88 s e `car.conversivel-roadster` 6,87 s. Nenhum controle do preset resolvia (marchas, aro e aerofólio mudam ≤ 0,06 s), então a linha subiu para a ponta RB26 da própria âncora, 206 kW / 392 N·m. Resultado: Evo 5,78 s · R34 5,96 s · roadster 6,17 s · hot-hatch 4,98 s · RX-7 5,23 s · envelopado 6,09 s, e `tests/preset-powertrain.test.ts` passa.

A mudança fica no código, mas **três testes ainda falham** e voltam a ser trabalhados depois da modelagem:

| Teste | Falha | O que falta decidir |
| --- | --- | --- |
| `tests/physics-powertrain.test.ts:187` — `performance` rotulada `dossie` só a ±15 % da âncora primária | 206 kW fica 22 % acima do Golf GTI (169 kW), que é a âncora primária | trocar a âncora primária para o RB26 (206 kW / 392 N·m, então 0 %) ou rebaixar a linha para `design-range` |
| `tests/drive-physics.test.ts:566` — drift com acelerador dura mais na tração traseira potente que na dianteira | traseira 1,43 s, dianteira 1,52 s | recalibrar o drift do [ADR-28](../../decisoes/adr-28-drift-tracao.md) para o torque maior |
| `tests/drive-physics.test.ts:572` — drift de tração traseira seguro no ângulo e alinhado no fim | sobram 14,1° de deriva no fim | idem: com 392 N·m o acelerador mantém a deriva além do que o carro devolve |

O modo Dirigir do estúdio está congelado nos ADR-21–31 (o jogo C++ é a fonte da verdade da física, [ADR-36](../../decisoes/adr-36-fisica-do-jogo-em-cpp.md)). Por isso o ajuste do drift precisa decidir se mexe no `src/model/play` ou só nos testes.

**Elétrico:** torque constante até a rotação-base (`P / T`, em rpm), depois potência constante; marcha lenta 0; corte de 14.000 rpm para todas as classes (`design-range`: nenhuma ficha aberta de fabricante publica a rotação máxima).

| Classe | Potência (kW) | Torque (N·m) | Rotação-base (rpm) | Procedência e âncora primária |
| --- | --- | --- | --- | --- |
| `economy` | 70 | 220 | ≈ 3.040 | `design-range` (sem âncora primária aberta nessa faixa) |
| `standard` | 150 | 310 | ≈ 4.620 | `dossie` — BYD Dolphin Plus (150,0 kW / 310 N·m); confere Nissan Leaf 2026 (159,6 kW / 353,9 N·m) |
| `performance` | 260 | 450 | ≈ 5.520 | `design-range` |
| `high-performance` | 450 | 750 | ≈ 5.730 | `design-range` (Tesla Model 3 Performance 380 kW / 751 N·m é secundária) |
| `work` | 220 | 550 | ≈ 3.820 | `design-range` |

**Tabela 3 — marchas** (5 à frente na combustão e no híbrido; elétrico: uma relação `[1]` e final 9,0, ignorando `gearingProfile`, `design-range`). Eficiência da transmissão: 0,85 (combustão e híbrido), 0,90 (elétrico), `design-range`. Na Fase 4a, a relação final do `long` subiu de `3,00` para **`3,60`** (menor valor redondo que coloca a 1ª total dentro do envelope primário de 12,7–19,8; antes dava `10,80`).

| Perfil | Relações 1ª → 5ª | Final | Totais 1ª / 5ª | Procedência e âncora primária (±15 %) |
| --- | --- | --- | --- | --- |
| `short` | 3,80 · 2,20 · 1,45 · 1,05 · 0,84 | 4,44 | 16,87 / 3,73 | `dossie` — Hyundai HB20 1.0 manual: totais 19,79 / 3,92 |
| `medium` | 3,70 · 2,05 · 1,35 · 1,00 · 0,80 | 3,90 | 14,43 / 3,12 | `dossie` — Mazda MX-5 2020 manual: totais 14,58 / 2,87 |
| `long` | 3,60 · 1,95 · 1,28 · 0,95 · 0,72 | 3,60 | 12,96 / 2,59 | `dossie` — Hyundai HB20 1.0T automático: totais 14,89 / 2,62 |

**Massa por classe** (somada à massa do conjunto motriz; mesma tabela para os três tipos, `shortcut:` trocar quando houver fonte): `economy` −25 kg · `standard` 0 · `performance` +35 · `high-performance` +80 · `work` +60. Nos presets da Fase 4a, cada preset escolhe a sua `outputClass` coerente com o carro real.

**Dinamômetro (`src/model/physics/dyno.ts`).** Funções puras e determinísticas, entrada por objeto nomeado:

- `runDynoPull`: curva do motor a cada 100 rpm (da marcha lenta; de 500 rpm no elétrico) até o corte, e a mesma puxada na roda na **marcha de dinamômetro** (a relação mais próxima de 1,0: a 4ª na combustão, a única no elétrico). Devolve torque e potência de motor e de roda (`potência na roda = potência × η`) e os quatro picos.
- `simulateStraightLineRun`: 0–100 km/h, 400 m (402,336 m), velocidade no fim dos 400 m e velocidade máxima; cada um `number | null` se não for alcançado em 60 s. Passo fixo de 1/120 s (o do estúdio), Euler explícito; troca de marcha no corte, sem tempo de troca; na largada da combustão a embreagem patina (`rpm = max(rpm pela velocidade, rpm do torque de pico)`, `shortcut:`); limite de tração `μ · N_motriz` com transferência longitudinal `ΔN = m·a·h/L`, usando a aceleração do **passo anterior** (a do passo atual dependeria da própria força: laço algébrico); a força do motor dividida por `rotationalMassFactor(overallRatio)` antes do limite de tração (`src/model/physics/rotating-mass.ts`, [ADR-31](../../decisoes/adr-31-massa-girante.md)); a aceleração usa a massa simples; resistência `Crr·m·g + ½·ρ·CdA·v²` com ρ = 1,225 kg/m³; velocidade máxima por varredura de 0,1 km/h (a maior em que alguma marcha, entre a marcha lenta e o corte, ainda empurra mais que a resistência).
- **CdA (lacuna 7):** desde a Fase 4a, `deriveCarDrivetrain` usa o `dragAreaSquareMeters` calculado pelo [estimador de Cd v1](../families/ground.car.md#aerodinâmica) (`0,66 m²` no carro padrão, `Cd = 0,32`); só os carros recusados pelo estimador (`car.formula-1`, cockpit aberto, réplica pioneira) caem em `CAR_FALLBACK_DRAG_AREA_SQUARE_METERS = 0,67 m²` (`design-range`, `shortcut:`).

**Medido no carro padrão** (`car.createDefaultRecipe`: hatch 1.020 kg com a classe `standard`, combustão, tração dianteira, marcha `medium`, pneu `street` com μ 0,90 / Crr 0,0085, `Cd = 0,32` / `CdA = 0,66 m²`, com a massa girante; atualizado com o ADR-31 em 15/12/2026):

| Classe | Massa (kg) | 0–100 (s) | 400 m (s) | Vel. no 400 m (km/h) | Vel. máx. (km/h) | Pico de potência na roda (kW @ rpm) |
| --- | --- | --- | --- | --- | --- | --- |
| `economy` | 995 | 14,32 | 19,75 | 118,6 | 172,6 | 50,7 @ 5.750 |
| `standard` | 1.020 | 8,12 | 16,00 | 143,4 | 209,6 | 85,0 @ 6.000 |
| `performance` | 1.055 | 6,07 | 14,10 | 174,0 | 246,5 | 152,4 @ 6.250 |
| `high-performance` | 1.100 | 5,97 | 13,35 | 203,9 | 274,7 | 280,5 @ 7.000 |
| `work` | 1.080 | 6,79 | 15,04 | 154,1 | 158,5 | 101,9 @ 3.650 |

Leituras que não são óbvias da tabela: com μ = 0,90 do pneu `street` (era 1,05 na Fase 3) e tração dianteira, o `high-performance` quase não ganha do `performance` no 0–100 (5,97 s contra 6,07 s) porque ambos patinam na largada; com tração `rear` o `high-performance` faz 5,89 s e com `all` faz 3,26 s. A massa girante (ADR-31) pesa mais nas classes fracas, que não patinam: o `economy` foi de 10,98 para 14,32 s. A velocidade máxima do `work` (158,5 km/h) segue limitada pelo corte na 5ª marcha (4.500 rpm), não pelo arrasto. No elétrico todas as classes param em 170,9 km/h, o corte de 14.000 rpm com a relação única 9,0 (`electric` `standard` em 1.290 kg faz 7,10 s no 0–100).

**Sanidade do carro padrão e decisão do mantenedor.** Alvos pedidos para `standard`/`medium`: velocidade máxima entre 160 e 230 km/h (**passa**: 209,6) e 400 m do `performance` entre 13 e 17 s (**passa**: 13,89 s); 0–100 entre 8 e 14 s (**passa desde o ADR-31**, 15/12/2026: 8,12 s com a massa girante; antes 7,20 s). As tabelas **não foram alteradas para passar**. O teste `reaches 100 km/h between 8 and 14 s` deixou de ser `todo` em `tests/dyno.test.ts`. Entre os 29 presets com suas motorizações reais da Fase 4a, 16 caem dentro da faixa de 8–14 s (de 8,17 s na `car.picape-cabine-dupla` a 12,30 s no `car.pioneiro-1900`) e 13 ficam abaixo de 8 s (de 3,16 s no `car.formula-1` a 7,94 s no `car.aventureiro`). Opções em aberto para decidir junto com o fator de massa girante em `src/model/physics/rotating-mass.ts` (`TODO(human)`): o fator de massa girante aumenta a massa equivalente nas marchas baixas (alongando o 0–100), e pode ainda combinar com tempo de troca de marcha ou ajuste da faixa de sanidade.

### Testes exigidos (Fases 1, 3 e 4a)

Na Fase 1 (v5), **feitos** em `tests/chassis-powertrain.test.ts`: isolamento e comando (sucesso e erro) para `enginePosition` e `drivenAxles`; `enginePosition` oculto no elétrico; combinações indisponíveis recusadas por `recipe.validate` com mensagem em português; 200 sementes de `recipe.randomize` sempre válidas. Na Fase 3 (v6), **feitos** em `tests/physics-powertrain.test.ts` e `tests/dyno.test.ts`. Na Fase 4a (13/12/2026), atualizados em `tests/chassis-powertrain.test.ts`, `tests/physics-powertrain.test.ts`, `tests/dyno.test.ts` e `tests/preset-powertrain.test.ts`:

- `P = T·ω` coerente em toda a curva; pico medido a menos de 3 % do alvo de cada classe; EV com torque constante até a rotação-base e depois potência constante (1 %);
- procedência `dossie` exatamente quando há âncora primária dentro de ±15 % (`economy`, `standard`, `performance`, `high-performance` a combustão; `standard` elétrico; os três perfis de marcha a combustão), e `design-range` nos demais;
- relações de marcha decrescentes da 1ª à última, `short > medium > long` na final, e totais da 1ª (12,7–19,8) e da última marcha (2,1–3,9) dentro do envelope primário;
- toda opção de `outputClass`, de `gearingProfile` e de `treadPattern` tem linha nas tabelas (o teste falha se alguém acrescentar uma opção sem linha);
- trocar `outputClass` ou `gearingProfile` não altera peças nem sub-seeds de outros módulos (isolamento), e o módulo compõe numa família de brinquedo que não conhece o chassi nem o conjunto de rodas;
- `ground.car` libera todas as 4 posições em `powertrain.enginePosition` (e `chassis-powertrain.test.ts` verifica `mid`/`rear` aceitos com tração traseira/integral e recusados com dianteira);
- `part.select` e `recipe.patch` com sucesso e erro para as duas chaves; `gearingProfile` oculto no elétrico; 200 sementes de `recipe.randomize` válidas; pesos de `outputClass` seguem a carroceria;
- migração v18 → v19 e v19 → v20 (`tests/design-and-migration.test.ts`);
- dinamômetro e presets (`tests/dyno.test.ts`, `tests/preset-powertrain.test.ts`): determinismo bit a bit; `short` acelera mais que `long` e `long` gira menos a 120 km/h na última marcha; carbono vence longarinas; `all` vence `front` no 0–100 com `high-performance`; a picape `work` perde para o hatch `performance`; CdA vem do estimador de Cd (e usa fallback 0,67 m² só quando recusado); todos os 29 presets com suas escolhas reais e tempos em 0–100/400 m/velocidade máxima.

## Arranjo do motor e som (v7, ADR-22)

**Estado: implementada (13/12/2026).** A chave guarda **quantos cilindros há, como se dispõem e em que ordem disparam**; hoje quem lê é o sintetizador de som do carro, amanhã é a geometria do motor.

**A tabela (`src/model/powertrain/engine-layouts.ts`)** é dado puro, sem família nem áudio: para cada arranjo, `cylinderCount` (rotores no rotativo), `arrangement` (`inline`/`boxer`/`v`/`rotary`), `bankCount`, `bankAngleDegrees` (180° no boxer, o ângulo do V, `null` com um banco só), `crankshaftType` e `firingEvents` (cilindro, banco e ângulo de virabrequim dentro dos 720° do ciclo quatro tempos — a soma dos intervalos é sempre 720°, testado). São **exatamente os campos de que o futuro bloco 3D precisa**: cilindros por banco e ângulo entre bancos dizem onde cada cilindro nasce; o tipo de virabrequim (`flat-plane`, `cross-plane`, `three-plane`, `split-pin`, `five-plane`, `eccentric`) diz o desenho dos mancais; a ordem de ignição já traz a sequência de fases. Quando o motor virar malha (com o painel e o interior), a geometria lê a mesma tabela — o parâmetro não muda, só ganha leitor novo. `shortcut:` o `v6` é o 60° even-fire de passeio (split-pin), não o 90° de um F1 atual; o rotativo é simplificado a dois rotores e quatro pulsos por ciclo do eixo excêntrico.

**O V8 tem dois virabrequins porque o som (e o desenho) são outros.** Cruzado: bancos `01011010` (um banco dispara duas vezes seguidas — o ronco irregular americano). Plano: bancos `01010101` (alternância perfeita — o grito regular de corrida), embora os intervalos sejam os mesmos 90°. Dois ids e o campo `crankshaftType` separados custam uma linha de tabela cada; fundir os dois apagaria as duas coisas. Os presets clássicos americanos levam o cruzado.

**No elétrico, o arranjo some e o som muda de natureza.** A chave fica oculta por disponibilidade (`visibleWhen`, dado do módulo — nunca `if` na UI) e `ground.car` fixa o padrão `i4` enquanto elétrico (`normalizeCarParameters`), para o controle invisível nunca guardar um V12 fantasma. O perfil elétrico ignora o arranjo e o sintetizador (`src/core/audio/electric-motor-synthesizer.ts`) toca um **zumbido de inversor**: parciais de 6ª/12ª/18ª ordem do eixo, ganho crescente com rotação e acelerador, silêncio parado. Decidido em vez de silêncio total (ADR-22): o elétrico continua reconhecível como elétrico sem fingir escapamento.

**O som deriva da receita, sem campo novo no contrato.** `deriveEngineSoundProfile` (`src/model/powertrain/engine-sound-profile.ts`) combina o arranjo com o `VehiclePhysicsSummary` que o ativo já traz (marcha lenta e corte das curvas da v6) e com `powertrain.exhaustLayout`/`exhaustTipDiameterMm` (dois canais de escape só quando o arranjo tem dois bancos **e** o escape os separa; ponta maior = mais abertura/brilho). Nada entra em `AssetMetadata` nem no GLB: som é sessão, não receita.

**Arranjo dos presets** (`src/model/presets.ts`; o teste `tests/engine-layouts.test.ts` pinha o valor efetivo dos 29 a partir da receita). Só quem difere do padrão `i4` é escrita explícita no preset; os demais combustão (incluindo o Evo, Lancer Evolution X 2.0 turbo em linha) ficam no padrão, que é o arranjo verdadeiro deles:

| Preset | Arranjo | Fonte (carro real que o preset representa) |
| --- | --- | --- |
| `car.fusca` | `boxer-4` | VW Fusca 1300/1500: flat-four refrigerado a ar, dois cilindros por lado |
| `car.opala` | `i6` | Chevrolet Opala: seis em linha GM (250/4100) longitudinal |
| `car.hot-hatch` | `i3` | Toyota GR Yaris: 1.6 turbo de três cilindros |
| `car.tuner-rx7` | `rotary-2` | Mazda RX-7 FD: rotativo 13B de dois rotores |
| `car.skyline-r34` | `i6` | Nissan Skyline GT-R (BNR34): RB26DETT seis em linha |
| `car.conversivel-roadster` | `i6` | Roadster esportivo de seis em linha (referência BMW Z3/Z4) |
| `car.cupe-classico` | `v8-cross-plane` | Cupê clássico americano de V8 small-block, virabrequim cruzado |
| `car.perua` | `v8-cross-plane` | Perua grande de V8 americano cruzado |
| `car.suv-urbano` | `i3` | SUV urbano 1.0 turbo de três cilindros (classe T-Cross 200 TSI) |
| `car.formula-1` | `v6` | Monoposto de F1: V6 turbo híbrido (even-fire de passeio, `shortcut:` acima) |
| `car.eletrico-urbano` | `i4` (guardado) | Elétrico: controle oculto e valor fixado no padrão; o perfil ignora o arranjo |

**Sorteio:** a classe de motor (`outputClass`) decide o que é plausível — econômico nunca sorteia V12, `high-performance` é o único que sorteia plano/V10/V12 (pesos em `ENGINE_LAYOUT_RANDOM_DRAW`, `src/model/modules/powertrain.ts`; o i4 vale para todas as classes). Ordem de ignição e virabrequins de passeio conferidos contra os scripts do engine-sim (`assets/engines/atg-video-2`: 2JZ, GM LS, Ferrari F136, Lexus LFA, V6 even-fire) — ver ADR-22.

## Mudanças da v2 (ADR-09, ADR-11)

- Novos sockets: `FuelPortSocket` (tampa de combustível na lateral) e `EngineBaySocket` (bloco simples sob o capô aberto).
