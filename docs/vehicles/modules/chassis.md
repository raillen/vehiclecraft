# Módulo `chassis` (v1, implementado)

Namespace `chassis.*` · Versão 1 · Estado: implementado na Fase 1 do plano (12/12/2026); sem geometria, material, peça nem socket · Código: `src/model/modules/chassis.ts` · Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md) · Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md) · Procedimento: skill `.agents/skills/vehicle-module-authoring`.

## Escopo

**Resposta curta:** o `chassis` escolhe a estrutura do veículo e dá um ajuste fino de massa. Com isso (e com o conjunto motriz) a derivação calcula a **massa**, o **centro de massa** e a **distribuição de peso entre os eixos**. Não desenha nada.

- Dois controles: `chassis.structure` (cards) e `chassis.massTrimPercent` (slider).
- Fornece: massa, centro de massa, fração de peso no eixo dianteiro e inércia de guinada (`Iz`, implementada na Fase 4a em `src/model/physics/mass.ts`; o módulo só publica as escolhas). Pitch e roll seguem fora do resumo até um consumidor pedir.
- Consumidor previsto: `ground.car` (o módulo não o conhece; ADR-01). Outras famílias terrestres podem usar as mesmas chaves.
- Fora de escopo: rigidez torcional, dano, deformação, carga útil (passageiros e bagagem), aerodinâmica de assoalho.
- **Sem geometria nesta versão.** A estrutura não aparece na malha; ela só pesa.

## Referências

- [Dossiê de física, §2.1 a §2.4](../../research/fisica-veicular.md#2-peso-centro-de-massa-e-distribuição): distribuição por layout, chassi e massa, transferência de carga, inércia.
- [Dossiê de pesquisa, §2.1 e §2.2](../../research/dossie-pesquisa.md): longarinas (~33 % dos registros nos EUA em 2020–21) e monobloco (~67 %); monobloco de carbono (< 80 kg contra ~300 kg em aço); skate elétrico (CG baixo, piso plano, AWD fácil); distribuição típica por layout.
- [Faixas de conferência dos repositórios externos](../../research/referencias-fisica-externas.md#5-faixas-para-conferir-os-nossos-números): entram só como `design-range`, nunca como `dossie`.

## Schema (`chassis.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `chassis.structure` | part | unibody, body-on-frame, space-frame, carbon-monocoque, skateboard | unibody | weighted ⚠️ (2 · 1 · 0,1 · 0,1 · 0,1) |
| `chassis.massTrimPercent` | int | −15 a +15 (passo 1) | 0 | fixed |

- **`chassis.structure`** é grade de cards com ícone SVG (`structure-*`), nunca dropdown; sem peça gerada para mostrar, o card usa só o ícone (`previewTags` vazio). Rótulos em português, curtos para caber na grade de três colunas (a descrição completa fica no tooltip): Monobloco, Longarinas, Espacial (estrutura espacial), Carbono (monocoque de carbono), Skate. Os pesos do sorteio são um ponto de partida ⚠️: monobloco 2 : longarinas 1 (proporção ~67 % × ~33 % do dossiê de pesquisa); as outras três são raras e entram com peso baixo até a família decidir.
- **`skateboard`** só faz sentido com `powertrain.type = electric` (bateria no assoalho). Essa regra **não mora aqui**: o módulo não conhece o `powertrain`. A família a declara como disponibilidade de escolha (`ChoiceAvailabilityOverride`, [ADR-11](../../decisoes/adr-11-estilos-portas-paineis.md)); em `ground.car` a dica é "O skate é a plataforma de carro elétrico, com a bateria no assoalho. Escolha Motorização Elétrica primeiro.". `recipe.validate` recusa o skate num carro a combustão (a dica explica); nos comandos de edição, a família corrige sozinha: em qualquer edição, `normalizeCarParameters` põe a posição do motor em `front` enquanto a motorização for elétrica (o controle fica oculto) e troca o skate por monobloco ao sair do elétrico, no padrão do [ADR-11](../../decisoes/adr-11-estilos-portas-paineis.md). Assim trocar Elétrico → Combustão nunca trava (decisão de 12/12/2026, depois da revisão da Fase 1).
- **`chassis.massTrimPercent`** soma ou tira até 15 % da massa derivada. Serve para o jogador "pesar" um carro sem trocar de estrutura. Sempre `fixed`: o sorteio não mexe nele (um trim aleatório esconderia a calibração da classe).
- Cada chave leva `label` e `description` em português, `unit`, `group`, `affects: 'metadata'` (nenhuma altera peça nem material) e `subSeedComponent` (`chassis:<componente>`) no schema. Até a Fase 4b as duas chaves ficaram provisoriamente no grupo `powertrain`; na **Fase 5** (13/12/2026) migraram para o grupo próprio **`chassis` ("Chassi e Suspensão")**, exibido na aba **Chassi**.

## Valores derivados

A derivação **não vive no módulo**: ela fica em `src/model/physics/mass.ts` (implementado na Fase 1), porque cruza `chassis` com `powertrain` e com as dimensões da família, e módulos não importam outros módulos (ADR-01). O módulo só publica as escolhas; a função recebe tudo por entrada.

| Valor | Fórmula | Procedência |
| --- | --- | --- |
| `massKilograms` | `densidade da classe × (C × L × A) × fator da estrutura + massa do conjunto motriz`, depois `× (1 + chassis.massTrimPercent / 100)` | `design-range`: faixa por classe na tabela abaixo (lacuna 1) |
| `frontWeightFraction` | tabela abaixo, indexada por `(powertrain.enginePosition, powertrain.drivenAxles)` | `dossie` (5 células) ou `design-range` ⚠️ (demais, incluindo o EV dual-motor) |
| `centerOfMass.x` | 0 (linha de centro) | `derived` |
| `centerOfMass.z` | `(frontWeightFraction − 0,5) × entre-eixos` | `derived` 🔢 |
| `centerOfMass.y` | `vão livre + fração da classe × (altura − vão livre) × fator de CG da estrutura` | `design-range` calibrado pelas bandas `dossie` da NHTSA (lacuna 2; ver nota abaixo) |
| `yawInertiaKilogramSquareMeters` (`Iz`) | `k · m · a · b` (`a·b = L²·f·(1 − f)`), com `k = 1,095` (carro), `1,055` (SUV), `0,949` (picape) | `derived` a partir das medianas `dossie` da NHTSA/SAE 1999-01-1336 (lacuna 8) |

- **Eixos e origem, no referencial interno do gerador:** +Y para cima, +Z para a frente, origem no chão, no centro do entre-eixos e na linha de centro. Por isso `z > 0` quer dizer "à frente do centro do entre-eixos". Exemplo conferido: 55/45 com entre-eixos de 2,48 m dá `z = +0,05 × 2,48 = +0,124 m`; o CG fica a `a = 1,116 m` do eixo dianteiro e a `b = 1,364 m` do traseiro.
- **Inércia de guinada (`deriveYawInertia`, Fase 4a, 13/12/2026).** `Iz = k · m · a · b` (`YAW_INERTIA_COEFFICIENTS`), com `a` e `b` as distâncias do CG aos eixos dianteiro e traseiro (`a·b = entre-eixos² · frontWeightFraction · (1 − frontWeightFraction)`). Os coeficientes `k` vêm das medianas medidas na base NHTSA/SAE 1999-01-1336 ([fontes](../../research/fisica-veicular.md#fontes)): carro de passeio **1,095**, SUV **1,055**, picape **0,949** (`dossie`). Devolve `null` junto com a distribuição quando o layout motriz é indisponível.
- **Referencial do contrato.** As fórmulas acima usam o referencial interno do gerador. A derivação converte `centerOfMassMeters` para o referencial pós-`finalize` (ADR-05: `base.pivotMode` e `base.forwardAxis`, em escala 1 independente de `base.scaleMultiplier`, `shortcut:` registrado em `src/model/assets/contract.ts`) antes de gravar em `metadata.physics`.
- **A classe de densidade vem do consumidor.** O módulo não define classes de massa: a família passa a densidade (e as três dimensões C, L, A) como entrada. Função com mais de três entradas recebe objeto nomeado: `deriveMass({ ... })`.
- **Fator da estrutura (`STRUCTURE_MASS_FACTOR`, `design-range`):** monobloco `1` (base de calibração das classes), longarinas `1,12`, estrutura espacial `0,90`, monocoque de carbono `0,78` (`1 − 0,30 × (1 − 0,27)` a partir da âncora `< 80 kg` vs `~300 kg` sobre parcela estrutural de ~30 %) e skate `0,96` (próximo de 1 porque a bateria já entra nos 450 kg do conjunto elétrico). Todos os valores seguem `design-range` até fechamento da lacuna 1.
- **Fator de CG da estrutura (`STRUCTURE_CENTER_OF_MASS_FACTOR`):** `design-range`. Só o skate difere (0,85: a bateria no assoalho baixa o CG); as demais estruturas valem 1.
- **Massa do conjunto motriz** (`design-range`, lacuna 1): combustão 180 kg, híbrido 260 kg, elétrico 450 kg. Desde a Fase 3 (13/12/2026) soma também um deslocamento por `powertrain.outputClass` (`OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS`, `design-range`, lacuna 4 aberta): `economy` −25 kg, `standard` 0, `performance` +35, `high-performance` +80, `work` +60. `shortcut:` a mesma tabela vale para combustão, híbrido e elétrico, trocar por uma tabela por tipo quando houver fonte. Como os presets ficam em `standard`, nenhum preset muda de massa. Detalhes na [ficha do powertrain](powertrain.md#extensão-v5-e-v6-adr-21).

### Distribuição de peso (`frontWeightFraction`)

Fração de peso no eixo dianteiro, por par `(enginePosition × drivenAxles)`. Híbrido usa as linhas de combustão; elétrico ignora `enginePosition` e usa a última linha.

| `enginePosition` | `drivenAxles = front` | `rear` | `all` |
| --- | --- | --- | --- |
| `front` | 0,65 (FF) `dossie` | 0,55 (FR) `dossie` | 0,55 ⚠️ `design-range` (célula `rear` da mesma linha) |
| `front-mid` | indisponível | 0,50 (FMR) `dossie` | 0,50 ⚠️ `design-range` |
| `mid` | indisponível | 0,45 (MR) `dossie` | 0,45 ⚠️ `design-range` |
| `rear` | indisponível | 0,35 (RR) `dossie` | 0,35 ⚠️ `design-range` |
| elétrico (sem posição) | 0,55 ⚠️ `design-range` (valor do FR; sem fonte própria) | 0,35 ⚠️ `design-range` (valor do RR; o dossiê só diz que se comporta como RR) | 0,50 ⚠️ `design-range` (EV dual-motor ≈ 50/50; o dossiê só diz que é AWD e que a distribuição varia) |

- **Combinações sem sentido físico ficam indisponíveis** (implementado): `drivenAxles = front` só com `enginePosition = front`. As duas chaves são do `powertrain`, então o próprio módulo declara a regra (`availableWhen` e `unavailableHint` em português). Só regras entre módulos (como `chassis.structure` × tipo de motor) ficam com a família. Num **elétrico** a posição do motor não conta (o controle fica oculto e a tabela a ignora): a tração dianteira e as posições de trás ficam disponíveis, para um valor guardado e oculto nunca gerar erro num controle que o jogador não vê.
- A célula `all` copia a célula `rear` da mesma linha até haver fonte. É atalho registrado: `shortcut: AWD sem fonte própria, trocar quando a lacuna 1 fechar`.
- O carro com motor no meio ou atrás já existe em `ground.car` desde a Fase 4a (`car.fusca` em `rear`, `car.formula-1` em `mid`), porque nenhum gerador lê `enginePosition`. O `EngineBaySocket` visual segue na frente (`shortcut:` registrado na [ficha do powertrain](powertrain.md#override-esperado-do-consumidor-groundcar)).

## Sockets consumidos

Nenhum. As dimensões (C, L, A, entre-eixos) e os eixos chegam como **entrada** da função de derivação; o módulo não lê socket nem chave de outro módulo.

## Geometria por LOD e materiais

Sem geometria nesta versão. Sem material, sem peça, sem tag.

## Pivôs

Nenhum.

## Testes (Fase 1)

Implementados em `tests/physics-mass.test.ts` (derivação, aviso, presets) e `tests/chassis-powertrain.test.ts` (módulo, disponibilidade, sorteio, isolamento, comandos); a migração 16 → 17 está em `tests/design-and-migration.test.ts`. Lista exigida:

- **Determinismo:** mesma receita, mesma massa e mesmo CG, bit a bit.
- **Soma por eixo:** carga no eixo dianteiro + carga no traseiro = `massKilograms` (tolerância de 1e-9 relativa).
- **Layout:** FF com mais de 60 % no eixo dianteiro; RR com menos de 40 %; EV dual-motor entre 48 % e 52 %.
- **Trim proporcional:** `massTrimPercent = +10` → massa 10 % maior que com 0 (tolerância de 1e-9 relativa); `−15` e `+15` aceitos, `±16` recusados com mensagem em português.
- **Estrutura:** carbono mais leve que monobloco, estrutura espacial entre carbono e monobloco, longarinas mais pesado que monobloco e skate próximo de monobloco com a mesma entrada; `skateboard` recusado quando a família o declara indisponível.
- **Diagnóstico:** `CAR_MASS_OUT_OF_CLASS` (aviso em português, com `hint` e `path`) quando a massa sai da faixa da classe.
- **Isolamento (skill `vehicle-module-authoring`):** trocar `chassis.*` não altera peças nem sub-seeds de outros módulos; o módulo gera sem erro numa família que não o conhece.
- **Comando:** `chassis.structure` e `chassis.massTrimPercent` existem no registro de comandos, cada um com teste de sucesso e de erro.
- **Inércia de guinada e recalibração (Fase 4a):** `Iz = k·m·a·b` bate com as medianas NHTSA (`1,095`, `1,055`, `0,949`), preenchida em todos os presets e `null` quando o layout motriz é indisponível; alturas do CG dentro das bandas p10–p90 da NHTSA (tolerância ±15 mm em `hatch-city` e `coupe-sport`, `car.aventureiro` avaliado na banda SUV, `car.formula-1` e `car.pioneiro-1900` isentos); pisos de massa de SUV (1.200 kg) e sedã (1.100 kg).

## Lacunas registradas

> **Lacuna 1 parcialmente fechada (Fase 4a, 13/12/2026):** o piso do SUV baixou de 1.400 para **1.200 kg** com âncora primária `dossie` (VW T-Cross 200 TSI 1.252 kg, presskit VW), e o piso do sedã baixou de 1.150 para **1.100 kg** em `design-range` (conferido pelo Chevrolet Opala 1970, 1.125 kg na *Quatro Rodas*, fonte secundária). As densidades por classe, fatores de estrutura e massas do conjunto motriz seguem `design-range` (ver [fontes](../../research/fisica-veicular.md#fontes)).

> **Lacuna 2 recalibrada (Fase 4a, 13/12/2026):** as frações de altura do CG foram ajustadas às bandas p10–p90 medidas na base NHTSA/SAE 1999-01-1336 (carros de passeio 0,511–0,561 m, SUV 0,600–0,752 m, picape 0,547–0,706 m; ver [fontes](../../research/fisica-veicular.md#fontes)). Nota de método: **a NHTSA mede com motorista a bordo, enquanto a nossa massa é sem motorista**; como `hatch-city` (0,506–0,566 m) e `coupe-sport` (0,501–0,572 m) têm presets nos dois extremos da banda de carros usando uma única fração por classe, adotamos tolerância de ±15 mm nesses dois segmentos (`tests/physics-mass.test.ts`), mantendo a fração marcada `design-range` (e o `car.aventureiro`, hatch elevado, conferido na banda de SUV).

> **Lacuna 8 fechada (Fase 4a, 13/12/2026):** `Iz = k · m · a · b` implementada em `src/model/physics/mass.ts` (`deriveYawInertia`) com as medianas NHTSA/SAE 1999-01-1336 (`1,095` carro, `1,055` SUV, `0,949` picape, `dossie`).

> **Lacuna registrada (12/12/2026):** só cinco células da tabela de distribuição têm fonte (FF, FR, FMR, MR, RR). As colunas `all`, os elétricos (motor único e dual-motor) e as combinações indisponíveis são proposta nossa. Dono: Fase 1 + fonte externa.

> **Corrigido na revisão da Fase 1 (12/12/2026):** dois presets saíam da faixa: `car.eletrico-urbano` (1.420 kg contra 850–1.350 kg) e `car.picape-trabalho` (1.269 kg contra 1.600–2.700 kg). O erro era da faixa, não do preset: citadinos elétricos reais pesam de 1,3 a 1,55 t, e a picape compacta (classe Strada/Saveiro) de 1,1 a 1,25 t. As faixas passaram a hatch urbano 850–1.550 kg e picape 1.050–2.700 kg, ainda `design-range` (lacuna 1); os 20 presets cabem na própria classe, sem exceção no teste.

> **Corrigido ao trazer a `main` (13/12/2026):** os presets clássicos do PR #5 trouxeram o Mini clássico (sedã de 3,05 m, ~620 kg no carro real), que caía na classe Sedã (1.150–1.850 kg). Duas mudanças, ainda `design-range`: para a massa, uma sedã com menos de 4 m conta como **Hatch urbano** (mesmo limite de comprimento do classificador de proporções), e o piso do Hatch urbano desce para **550 kg** (citadinos clássicos: Mini 1959 ~620 kg, Fiat 500 1957 ~500 kg). Os 29 presets cabem na própria classe.

## Decisões das Fases 1 e 4a

- **Classe de massa = segmento de proporção.** A família reaproveita `classifyProportionSegment` (`ground/car/proportions.ts`, extraído de `index.ts` sem mudar o comportamento); cockpit aberto conta como cupê esportivo (`shortcut: trocar se surgir classe roadster`). Tabela por classe em `ground/car/physics.ts` (atualizada na Fase 4a, 13/12/2026):

| Classe | Densidade (kg/m³) | Fração da altura do CG | Faixa de massa (kg) | Grupo NHTSA (`Iz` e banda de CG) |
| --- | --- | --- | --- | --- |
| Hatch urbano | 90 | 0,297 | 550–1.550 | `car` (1,095; CG 0,511–0,561 ± 0,015 m) |
| Hatch | 100 | 0,307 | 1.000–1.650 | `car` (1,095; CG 0,511–0,561 m) |
| Sedã | 103 | 0,30 | 1.100–1.850 | `car` (1,095; CG 0,511–0,561 m) |
| Perua | 104 | 0,29 | 1.250–1.950 | `car` (1,095; CG 0,511–0,561 m) |
| Cupê esportivo | 115 | 0,343 | 1.050–1.800 | `car` (1,095; CG 0,511–0,561 ± 0,015 m) |
| SUV | 105 | 0,31 | 1.200–2.400 (`dossie` no piso) | `suv` (1,055; CG 0,600–0,752 m) |
| Picape | 90 | 0,30 | 1.050–2.700 | `pickup` (0,949; CG 0,547–0,706 m) |

- **Volume = comprimento × largura × altura do carro** (`car.lengthMeters`, `car.widthMeters`, `car.heightMeters`); entre-eixos = distância entre os eixos do layout.
- **O aviso `CAR_MASS_OUT_OF_CLASS`** vive na família (`massOutOfClassWarning`), é só aviso, tem `path = parameters.chassis.massTrimPercent` e é pulado quando a combinação do motor é indisponível.
- **Trim não sorteia** (`fixed`), pelo motivo acima. **Sem `generators/modules/chassis.ts`:** o módulo não gera peça, e o registro de módulos da família já o lista em `metadata.modules`.
- **`part.preview` devolve vazio sem gerar um carro** quando o card não tem `previewTags` (os 12 cards novos usam só o ícone); antes cada card sem peça regeneraria o carro inteiro a cada atualização das miniaturas.

## Versionamento

O módulo nasceu na versão 1 e entrou na composição de `ground.car` logo depois do `powertrain`; o `generatorVersion` da família subiu de 16 para 17 (as sub-seeds dependem da versão do dono). Mudança futura de contrato do módulo = bump de versão e de `generatorVersion` das famílias consumidoras.
