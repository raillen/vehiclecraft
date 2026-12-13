# Módulo `powertrain` (v5)

**v5 (Fase 1 da física, ADR-21):** duas chaves de escolha novas, `powertrain.enginePosition` (onde fica o motor) e `powertrain.drivenAxles` (qual eixo recebe a força), que a massa e a distribuição de peso consomem (`src/model/physics/mass.ts`). Nenhuma altera peça ou material, então a geometria é a mesma da v4; o bump de versão muda as sementes de textura. Os 12 cards usam ícone SVG próprio. A v6 (`outputClass`, `gearingProfile`) fica para a Fase 3.

**v4:** ponteiras com lábio enrolado e parede com espessura, mais um tubo interno escuro recuado visível pela boca (peça nova `powertrain.exhaust.bore`, slot `exhaust-bore`, preset `interior-dark`). Sem parâmetros novos; o bump de versão muda as sementes de textura do módulo (hashes de material de todas as peças `powertrain.*`).

**v3 (v0.4):** ponteiras com faixa de óxido de têmpera (variante `heat-tint`, porte de GLSL Studies thermal/02). Geometria igual à v2.

Código: `src/model/modules/powertrain.ts` · `src/generators/modules/powertrain.ts`. Decisão: [ADR-03](../../decisoes/adr-03-eletrico-variante.md).

## Escopo

Tipo de motorização e suas partes visíveis de fora: ponteiras de escapamento e tampa de recarga. Motor, bateria, radiador e transmissão não são modelados.

> **Lacuna registrada (12/12/2026):** potência, torque, rotação, relação de marchas e massa do conjunto não existem nas referências do projeto. As chaves propostas (posição do motor, eixos motrizes, classe de motor e perfil de marchas) estão na seção "Extensão proposta (v5, ADR-21)" abaixo e no [PHYSICS_PLAN](../../PHYSICS_PLAN.md). Os números dependem de fonte externa: potência, torque e rotação (lacuna 4) vêm de **fichas de fabricante**; marchas e relação final (lacuna 5) vêm da **mesma fonte**. Faixa provisória das marchas: 1ª 3,6–3,8, última 0,72–0,84, final 3,0–4,44 (`design-range`). Ver [dossiê, seção 6](../../research/fisica-veicular.md#6-lacunas-que-bloqueiam-números-de-verdade).

## Schema (`powertrain.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `powertrain.type` | part | combustion, hybrid, electric | combustion | weighted (3 : 1 : 1,5) |
| `powertrain.enginePosition` | part | front, front-mid, mid, rear (`ground.car` oferece só front e front-mid) | front | weighted (4 : 1 : 1 : 0,5), sorteada por último; oculto se elétrico |
| `powertrain.drivenAxles` | part | front, rear, all | front | weighted (3 : 2 : 1) |
| `powertrain.exhaustLayout` | part | single, dual-side, center-twin, quad-sport, jdm-angled | single | weighted (3 : 1 : 1 : 0,8 : 0,7); oculto se elétrico |
| `powertrain.exhaustTipDiameterMm` | int | 35–120 (passo 5) | 50 | triangular; oculto se elétrico |

## Derivado

`describePowertrainFeatures(parameters) → { hasExhaust, hasChargePort, needsCoolingIntake }`. Famílias usam para dicas semânticas, nunca para mudar escolhas do usuário.

## Sockets consumidos

- `ExhaustSocket { id, slot: left | center | right, position, direction }`: `single` usa `right`; `dual-side` usa `left` e `right`; `center-twin` usa `center` com duas ponteiras a ±0,68 diâmetro; `quad-sport` usa `left` e `right` com duas ponteiras por lado (diâmetro limitado a 0,068 m); `jdm-angled` usa `right`, com ponteira larga e chanfrada.
- `ChargePortSocket { id, position, normal, up }`: ocupado em `hybrid` e `electric`.

## Geometria e materiais

Ponteira (v4): duas peças. `powertrain.exhaust` (casco, `metal-dark` no `single`, `chrome` nos demais, variante `heat-tint`): barril, colar, parede e lábio enrolado em meia-cana (raio ~11% do diâmetro, 8 passos no LOD0, 2 no LOD1, degrau reto no LOD2). `powertrain.exhaust.bore` (tag `exhaust`, slot `exhaust-bore`, `interior-dark`): tubo interno recuado com fundo quase fechado, para a boca não parecer oca. Formato por layout, só pela geometria: `single` redonda; `dual-side` com boca chanfrada; `center-twin` oval (mais larga que alta); `quad-sport` com lábio mais fino e degrau menor; `jdm-angled` maior, lábio grosso, corte inclinado (yaw/pitch). Segmentos: 32 no LOD0, base 20 nos demais. A orientação continua pela direção do soquete (yaw). Tampa de recarga: retângulo arredondado 120 × 90 mm pintado na cor principal sobre uma fresta escura de 130 × 100 mm. Peças: `powertrain.exhaust` e `powertrain.exhaust.bore` (tag `exhaust`), `powertrain.charge-port.door` e `.seam` (tag `charge-port`).

## Testes exigidos

Elétrico: nenhuma peça `exhaust`, soquetes de escape vazios, tomada ocupada. Combustão: tomada vazia. Preset `car.eletrico-urbano` gera sem erros.

## Extensão proposta (v5, ADR-21)

Estado: **v5 implementada (Fase 1, 12/12/2026)**; v6 (`outputClass` e `gearingProfile`) segue como contrato proposto, sem código. Entra em duas versões (a v4 já é a do tubo interno do escapamento): **v5 na Fase 1** (`enginePosition` e `drivenAxles`, que a massa e o CG precisam) e **v6 na Fase 3** (`outputClass` e `gearingProfile`, que dependem das lacunas 4 e 5). Cada uma exige **bump do módulo** e do `generatorVersion` das famílias consumidoras (as sub-seeds dependem da versão do dono). Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md). Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md).

**Resposta curta:** o módulo ganha quatro chaves de escolha (todas cards, nenhuma muda a malha): onde fica o motor, quais eixos recebem tração, que classe de motor e que perfil de marchas. A física lê essas escolhas; o desenho não muda.

### Chaves novas

| Chave | Tipo | Opções | Default | Random |
| --- | --- | --- | --- | --- |
| `powertrain.enginePosition` | part | front, front-mid, mid, rear | front ⚠️ | weighted ⚠️ (4 : 1 : 1 : 0,5); oculto se elétrico — **v5, implementada** |
| `powertrain.drivenAxles` | part | front, rear, all | front ⚠️ | weighted ⚠️ (3 : 2 : 1) — **v5, implementada** |
| `powertrain.outputClass` | part | classes de motor, a definir com as fichas de fabricante (lacuna 4) | a definir | weighted; em elétrico vira potência e torque constantes — v6, pendente |
| `powertrain.gearingProfile` | part | short, medium, long | medium ⚠️ | weighted ⚠️; fixo no elétrico (uma só relação) — v6, pendente |

- **Layout em duas chaves, não em uma** (decisão de 12/12/2026). `enginePosition × drivenAxles` descreve FF, FR, FMR, MR, RR e AWD sem abreviar, e mantém a posição do motor no AWD. Alternativa descartada: uma chave única FF/FR/MR. A distribuição de peso sai de uma tabela indexada pelo par, na ficha do [chassis](chassis.md#valores-derivados).
- **Combinações sem sentido físico ficam indisponíveis** (implementado na v5): `drivenAxles = front` só com `enginePosition = front`; `front-mid`, `mid` e `rear` só com `rear` ou `all`. As duas chaves são deste módulo, então ele mesmo declara a regra (`availableWhen` e `unavailableHint` em português, de `src/model/assets/parameter-schema.ts`). O módulo não conhece a família nem o `chassis`. **Num elétrico a posição do motor não conta:** o controle fica oculto e as duas regras valem como satisfeitas (tração dianteira e posições de trás liberadas), porque a validação confere a disponibilidade de toda opção, visível ou não, e um valor guardado e oculto não pode gerar erro num controle que o jogador não vê. Voltar para combustão com uma combinação inválida mostra o erro no controle agora visível, com a dica. Em `ground.car` isso não chega a acontecer: a família guarda `front` na posição enquanto a motorização é elétrica (`normalizeCarParameters`, padrão do ADR-11), e `front` vale com qualquer tração.
- **Ordem do sorteio:** `enginePosition` é sorteada por último (`randomOrder: 1`), depois do tipo e da tração, para que a combinação sorteada seja sempre válida; o teste cobre 200 sementes.
- **`outputClass`** guarda a classe de motor (potência, torque, rotação de marcha lenta e de corte). Em elétrico a chave continua existindo, mas o motor vira potência e torque constantes (sem curva por rotação). Opções, default e valores ficam para as fichas de fabricante: lacuna 4.
- **`gearingProfile`** escolhe a escala de relações (curta, média, longa). Valores concretos: lacuna 5, mesma fonte do item anterior. Faixa provisória em `design-range`: 1ª 3,6–3,8, última 0,72–0,84, final 3,0–4,44.
- Todas as chaves levam `label` e `description` em português, `group: 'powertrain'`, `affects: 'metadata'` (nenhuma altera peça nem material) e `subSeedComponent` (`powertrain:<componente>`).
- **Nomes dos valores derivados** (no contrato `VehiclePhysics`, não aqui): `peakPowerKilowatts`, `peakTorqueNewtonMeters`, `torqueCurve`, `idleRevolutionsPerMinute`, `redlineRevolutionsPerMinute`, `finalDriveRatio`. Procedência de cada um: `design-range` até a lacuna 4 e a 5 fecharem.

### Override esperado do consumidor (`ground.car`)

O módulo aceita as quatro posições; o carro hoje só tem lugar para o motor **na frente**: o `EngineBaySocket` é uma caixa sob o capô ou o porta-malas dianteiro (`EngineBaySocket` em `src/model/modules/powertrain.ts`; preenchido como `engineBay` em `src/generators/ground/car/sockets.ts`). Por isso `ground.car` estreita `enginePosition` a `front` e `front-mid` (`allowedChoices`, **implementado**) **até existir socket de motor central ou traseiro**. Override só estreita (ADR-01). `mid` e `rear` ficam no módulo como dado, prontos para outra família.

Esse socket **não consta em `SocketKind`** (`src/model/assets/contract.ts`), portanto não entra em `metadata.sockets` nem no GLB. Se o motor central ou traseiro vier a existir, a ficha deve decidir se ele vira um tipo de socket exportável.

### Testes exigidos (Fases 1 e 3)

Na Fase 1 (v5), **feitos** em `tests/chassis-powertrain.test.ts`: isolamento e comando (sucesso e erro) para `enginePosition` e `drivenAxles`; `enginePosition` oculto no elétrico; combinações indisponíveis recusadas por `recipe.validate` com mensagem em português; 200 sementes de `recipe.randomize` sempre válidas. Na Fase 3 (v6), `tests/physics-powertrain.test.ts`:

- `P = T·ω` coerente em toda a curva; EV com torque constante até a rotação-base e depois potência constante;
- relações de marcha decrescentes da 1ª à última, e `short` com relação final maior que `long`;
- trocar `powertrain.*` não altera peças nem sub-seeds de outros módulos (isolamento);
- cada chave nova existe no registro de comandos, com teste de sucesso e de erro.

## Mudanças da v2 (ADR-09, ADR-11)

- Novos sockets: `FuelPortSocket` (tampa de combustível na lateral) e `EngineBaySocket` (bloco simples sob o capô aberto).
