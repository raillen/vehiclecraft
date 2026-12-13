# Módulo `chassis` (v1, implementado)

Namespace `chassis.*` · Versão 1 · Estado: implementado na Fase 1 do plano (12/12/2026); sem geometria, material, peça nem socket · Código: `src/model/modules/chassis.ts` · Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md) · Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md) · Procedimento: skill `.agents/skills/vehicle-module-authoring`.

## Escopo

**Resposta curta:** o `chassis` escolhe a estrutura do veículo e dá um ajuste fino de massa. Com isso (e com o conjunto motriz) a derivação calcula a **massa**, o **centro de massa** e a **distribuição de peso entre os eixos**. Não desenha nada.

- Dois controles: `chassis.structure` (cards) e `chassis.massTrimPercent` (slider).
- Fornece: massa, centro de massa, fração de peso no eixo dianteiro (derivados em `src/model/physics/mass.ts`; o módulo só publica as escolhas). A inércia vem na Fase 4 (lacuna 8).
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
- Cada chave leva `label` e `description` em português, `unit`, `group`, `affects: 'metadata'` (nenhuma altera peça nem material) e `subSeedComponent` (`chassis:<componente>`) no schema. O grupo de UI "Chassi e Suspensão" só nasce na Fase 5 do plano; até lá as duas chaves ficam **provisoriamente no grupo `powertrain`** (aba Motorização, logo abaixo do trem de força).

## Valores derivados

A derivação **não vive no módulo**: ela fica em `src/model/physics/mass.ts` (implementado na Fase 1), porque cruza `chassis` com `powertrain` e com as dimensões da família, e módulos não importam outros módulos (ADR-01). O módulo só publica as escolhas; a função recebe tudo por entrada.

| Valor | Fórmula | Procedência |
| --- | --- | --- |
| `massKilograms` | `densidade da classe × (C × L × A) × fator da estrutura + massa do conjunto motriz`, depois `× (1 + chassis.massTrimPercent / 100)` | `design-range`: faixa por classe na tabela abaixo (lacuna 1) |
| `frontWeightFraction` | tabela abaixo, indexada por `(powertrain.enginePosition, powertrain.drivenAxles)` | `dossie` (5 células) ou `design-range` ⚠️ (demais, incluindo o EV dual-motor) |
| `centerOfMass.x` | 0 (linha de centro) | `derived` |
| `centerOfMass.z` | `(frontWeightFraction − 0,5) × entre-eixos` | `derived` 🔢 |
| `centerOfMass.y` | `vão livre + fração da classe × (altura − vão livre) × fator de CG da estrutura` | `design-range` (lacuna 2) |
| `inertiaKilogramSquareMeters` | adiado para a Fase 4 | lacuna 8 |

- **Eixos e origem, no referencial interno do gerador:** +Y para cima, +Z para a frente, origem no chão, no centro do entre-eixos e na linha de centro. Por isso `z > 0` quer dizer "à frente do centro do entre-eixos". Exemplo conferido: 55/45 com entre-eixos de 2,48 m dá `z = +0,05 × 2,48 = +0,124 m`; o CG fica a `a = 1,116 m` do eixo dianteiro e a `b = 1,364 m` do traseiro.
- **Referencial do contrato.** As fórmulas acima usam o referencial interno do gerador. A derivação converte para o referencial pós-`finalize` (ADR-05: `base.pivotMode` e `base.forwardAxis`; a escala está em aberto no [plano §1.2](../../PHYSICS_PLAN.md#12-saída-derivada-metadataphysics-campo-opcional-novo)) antes de gravar em `metadata.physics`.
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
- O carro com motor no meio ou atrás só existe como dado até a família oferecer socket de motor central ou traseiro (override de `ground.car` na ficha do powertrain).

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

## Lacunas registradas

> **Lacuna registrada (12/12/2026):** não existe massa por carro, nem por classe, nem por estrutura no repositório. A faixa 800–1780 kg é `design-range` dos repositórios externos; os fatores de estrutura e a massa do conjunto motriz estão sem número. Dono: o mantenedor aprova a fonte (lacuna 1 do [dossiê](../../research/fisica-veicular.md#6-lacunas-que-bloqueiam-números-de-verdade)). Enquanto isso, a Fase 1 usa a faixa provisória e marca cada número `design-range`.

> **Lacuna registrada (12/12/2026):** a altura do CG não existe em nenhuma fonte do projeto. A faixa 0,30–0,58 m é `design-range`. Dono: Fase 1 + fonte externa (lacuna 2).

> **Lacuna registrada (12/12/2026):** só cinco células da tabela de distribuição têm fonte (FF, FR, FMR, MR, RR). As colunas `all`, os elétricos (motor único e dual-motor) e as combinações indisponíveis são proposta nossa. Dono: Fase 1 + fonte externa.

> **Corrigido na revisão da Fase 1 (12/12/2026):** dois presets saíam da faixa: `car.eletrico-urbano` (1.420 kg contra 850–1.350 kg) e `car.picape-trabalho` (1.269 kg contra 1.600–2.700 kg). O erro era da faixa, não do preset: citadinos elétricos reais pesam de 1,3 a 1,55 t, e a picape compacta (classe Strada/Saveiro) de 1,1 a 1,25 t. As faixas passaram a hatch urbano 850–1.550 kg e picape 1.050–2.700 kg, ainda `design-range` (lacuna 1); os 20 presets cabem na própria classe, sem exceção no teste.

> **Corrigido ao trazer a `main` (13/12/2026):** os presets clássicos do PR #5 trouxeram o Mini clássico (sedã de 3,05 m, ~620 kg no carro real), que caía na classe Sedã (1.150–1.850 kg). Duas mudanças, ainda `design-range`: para a massa, uma sedã com menos de 4 m conta como **Hatch urbano** (mesmo limite de comprimento do classificador de proporções), e o piso do Hatch urbano desce para **550 kg** (citadinos clássicos: Mini 1959 ~620 kg, Fiat 500 1957 ~500 kg). Os 29 presets cabem na própria classe.

## Decisões da Fase 1

- **Classe de massa = segmento de proporção.** A família reaproveita `classifyProportionSegment` (`ground/car/proportions.ts`, extraído de `index.ts` sem mudar o comportamento); cockpit aberto conta como cupê esportivo (`shortcut: trocar se surgir classe roadster`). Tabela por classe em `ground/car/physics.ts`, tudo `design-range`:

| Classe | Densidade (kg/m³) | Fração da altura do CG | Faixa de massa (kg) |
| --- | --- | --- | --- |
| Hatch urbano | 90 | 0,29 | 550–1.550 |
| Hatch | 100 | 0,29 | 1.000–1.650 |
| Sedã | 103 | 0,29 | 1.150–1.850 |
| Perua | 104 | 0,29 | 1.250–1.950 |
| Cupê esportivo | 115 | 0,27 | 1.050–1.800 |
| SUV | 105 | 0,31 | 1.400–2.400 |
| Picape | 90 | 0,31 | 1.050–2.700 |

- **Volume = comprimento × largura × altura do carro** (`car.lengthMeters`, `car.widthMeters`, `car.heightMeters`); entre-eixos = distância entre os eixos do layout.
- **O aviso `CAR_MASS_OUT_OF_CLASS`** vive na família (`massOutOfClassWarning`), é só aviso, tem `path = parameters.chassis.massTrimPercent` e é pulado quando a combinação do motor é indisponível.
- **Trim não sorteia** (`fixed`), pelo motivo acima. **Sem `generators/modules/chassis.ts`:** o módulo não gera peça, e o registro de módulos da família já o lista em `metadata.modules`.
- **`part.preview` devolve vazio sem gerar um carro** quando o card não tem `previewTags` (os 12 cards novos usam só o ícone); antes cada card sem peça regeneraria o carro inteiro a cada atualização das miniaturas.

## Versionamento

O módulo nasceu na versão 1 e entrou na composição de `ground.car` logo depois do `powertrain`; o `generatorVersion` da família subiu de 16 para 17 (as sub-seeds dependem da versão do dono). Mudança futura de contrato do módulo = bump de versão e de `generatorVersion` das famílias consumidoras.
