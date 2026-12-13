# Plano — peso, suspensão, tração e motor por carro

Estado: **aprovado — caminho A (arcade derivado, sem biblioteca), escolhido pelo mantenedor em 12/12/2026** · Fase 0 em [fichas de módulo](vehicles/modules/README.md) · Base: [dossiê de física](research/fisica-veicular.md) · Decisão: [ADR-21](decisoes/adr-21-fisica-por-carro.md) (provisória até ter evidência) · Referências externas: [7 repositórios avaliados](research/referencias-fisica-externas.md) (o que reescrever em cada fase está na seção 4 de lá).

**Resposta curta:** seis fases, cada uma entrega algo testável sozinho. A física continua arcade e pura; os números de cada carro passam a ser **derivados da receita** em vez de constantes globais. Começamos por suspensão e direção, onde já temos dados confiáveis, e deixamos motor e pneu para depois, onde faltam fontes.

## 0. Princípios (vêm do AGENTS.md)

- **Headless e determinístico:** a derivação vive em `src/model/` (sem DOM, sem Three.js, sem `Math.random`, sem relógio).
- **Três camadas (ADR-01):** `chassis` e `suspension` são módulos novos; `powertrain` ganha chaves e `wheel-set` ganha só derivados (μ e Crr saem de `wheels.treadPattern`); a família `ground.car` só liga tudo em `composeVehicleSchema`.
- **Escolha de parte = card** (`type: 'part'`, com miniatura ou ícone SVG). Valor contínuo = slider, toggle ou cor.
- **Toda opção é comando** de `src/agent/commands.ts`, com teste de sucesso e de erro.
- **Diagnósticos em português** (`message`, `hint`, `path`, `relatedPaths`).
- **Sem dependência nova.** Número sem fonte entra como padrão ⚠️ e fica na ficha do módulo.
- **Padrão de engenharia (seção do AGENTS.md):** quem escreve código carrega a skill `engineering-standards`. Na física isso pesa em três pontos: nome com unidade por extenso (`springRateNewtonsPerMeter`, não a forma abreviada), constante nomeada para cada número de domínio e no máximo 3 parâmetros por função (acima disso, objeto nomeado). As diferenças entre a skill e as regras locais estão em [CLEAN_CODE](CLEAN_CODE.md#padrão-de-engenharia-global).

## 1. Modelo de dados proposto

### 1.1 Entradas (parâmetros)

| Módulo | Chaves (proposta) | Tipo de controle | Ficha |
|---|---|---|---|
| `chassis` (novo) | `chassis.structure` (monobloco, longarinas, espacial, carbono, skate) · `chassis.massTrimPercent` (−15…+15 %) | cards, slider | [chassis](vehicles/modules/chassis.md) |
| `suspension` (novo) | `suspension.frontType` · `suspension.rearType` (MacPherson, duplo A, multi-link, eixo rígido, eixo de torção) · `suspension.travelClass` (esportivo, hatch/sedã, SUV, picape) · `suspension.rideFrequencyHertz` · `suspension.dampingRatio` (a altura de rodagem vem da família: em `ground.car`, `car.groundClearanceMeters`) | cards ×3, slider ×2 | [suspension](vehicles/modules/suspension.md) |
| `powertrain` (extensão: v5 na Fase 1, v6 na Fase 3) | `powertrain.enginePosition` (front, front-mid, mid, rear; oculta no elétrico) · `powertrain.drivenAxles` (front, rear, all) · `powertrain.outputClass` (classe de motor; no elétrico vira potência e torque constantes) · `powertrain.gearingProfile` (short, medium, long; fixo no elétrico) | cards | [powertrain](vehicles/modules/powertrain.md#extensão-v5-e-v6-adr-21) |
| `wheel-set` (extensão) | nenhuma chave nova: o coeficiente de atrito e o de rolamento saem de `wheels.treadPattern` (`wheels.compound` foi descartado) | — | [wheel-set](vehicles/modules/wheel-set.md#extensão-adr-21) |

Decisões de desenho, já tomadas em 12/12/2026:

- **Layout motriz em duas chaves** (`enginePosition` e `drivenAxles`), no `powertrain`. Alternativa descartada: uma chave única FF/FR/MR, que abrevia e perde a posição do motor no AWD. A distribuição de peso vem de uma tabela indexada pelo par (ficha do [chassis](vehicles/modules/chassis.md#valores-derivados)). O rascunho anterior (uma chave de layout no `chassis` e outra de tração no `powertrain`) deixa de existir; `car.drivetrainLayout` e `car.frameType` (P2-1 do [plano de implementação](IMPLEMENTATION_PLAN.md)) passam a apontar para essas chaves e para `chassis.structure`, em vez de nascerem como parâmetros próprios da família.
- **Pneu:** o atrito vem de `wheels.treadPattern` (4 valores no código). Não há `wheels.compound`.
- **Quatro fichas** têm os schemas, limites, padrões e a procedência de cada número. **Este plano não conta parâmetros** (o teste `docs-drift` confere as contagens de `README`, `ROADMAP` e `ground.car.md`).

### 1.2 Saída derivada (`metadata.physics`, campo opcional novo)

> **Nota (Fase 4a):** o trecho abaixo é o rascunho original do plano (pré-4a). A forma realmente implementada está em `VehiclePhysicsSummary` (`version: 1`) em `src/model/assets/contract.ts`, resumida na Fase 4a abaixo (`centerOfMassMeters` como tupla, `yawInertiaKilogramSquareMeters`, `frontTrackMeters`/`rearTrackMeters`, `tire`, `engine`, `gearing`, `aero` opcional e `suspension`; sem `brake` na v1 — na Fase 4b usa-se `DEFAULT_BRAKE_FRONT_BIAS_RATIO = 0,65` se não houver campo próprio).

```ts
/** Contrato proposto. `schemaVersion` sobe a cada mudança incompatível. */
interface VehiclePhysics {
  schemaVersion: number;
  // massa e geometria de carga
  massKilograms: number;
  centerOfMass: { x: number; y: number; z: number }; // metros, mesmo quadro dos pivôs
  frontWeightFraction: number;       // 0..1, vem do par (enginePosition, drivenAxles)
  inertiaKilogramSquareMeters: { pitch: number; yaw: number; roll: number };
  // suspensão (por eixo)
  axle: ReadonlyArray<{
    id: string;
    axlePositionMeters: number;      // ao longo de metadata.axes.forward, a partir da origem do ativo
    springRateNewtonsPerMeter: number;      // taxa na roda (wheel rate), ver abaixo
    dampingNewtonSecondsPerMeter: number;   // c = 2ζ√(k·m)
    jounceTravelMillimeters: number;
    reboundTravelMillimeters: number;
    archGapMillimeters: number;      // o consumidor passa o vão visual (ground.car: car.archClearanceMm)
    casterDegrees: number;
    kingpinInclinationDegrees: number;
    camberDegrees: number;
    toeMillimeters: number;
    steer?: { innerMaxSteerDegrees: number; outerMaxSteerDegrees: number }; // Ackermann derivado
  }>;
  // tração
  tire: { frictionCoefficient: number; rollingResistanceCoefficient: number; radiusMeters: number };
  // motor e transmissão
  powertrain: {
    peakPowerKilowatts: number;
    peakTorqueNewtonMeters: number;
    torqueCurve: ReadonlyArray<{ revolutionsPerMinute: number; torqueNewtonMeters: number }>;
    idleRevolutionsPerMinute: number;
    redlineRevolutionsPerMinute: number;
    gearRatios: readonly number[];
    finalDriveRatio: number;
    efficiency: number;              // 0..1
    drivenAxles: readonly string[];  // ids de eixo, expandidos de powertrain.drivenAxles
  };
  brake: { maxTorqueNewtonMeters: number; frontBiasRatio: number };
  aero: { dragAreaSquareMeters: number }; // CdA; o coeficiente de sustentação (Cl) fica fora do escopo
  // procedência: por número, de onde veio. Chave = caminho do campo (`tire.frictionCoefficient`).
  provenance: Readonly<Record<string, 'dossie' | 'design-range' | 'derived'>>;
}
```

- `provenance` impede que um valor ⚠️ passe por medido. **Faixa provisória usa `design-range`, nunca `dossie`.** Aparece na ficha, no `asset.inspect` e na exportação.
- Os campos de inércia nos três eixos, curva de torque com marcha lenta e corte, freio, CdA e posição dos eixos existem porque o consumidor real, o drive-game, os lê (lista completa em [referências externas, seção 7](research/referencias-fisica-externas.md#7-o-drive-game-como-consumidor-do-vehiclecraft)). Barras estabilizadoras e μ por eixo ficam de fora até o jogo pedir.
- A forma exata passa pelo **Revisor de contratos** (muda `model/assets/contract.ts`).

**Convenção de eixos e unidades**

- **Eixos:** os do [ADR-05](decisoes/adr-05-coordenadas-pivos.md): mão direita, +Y para cima, +Z para a frente do veículo, +X para a esquerda do motorista; origem no chão, no centro do entre-eixos e na linha de centro. O ativo declara o destino em `metadata.axes` (`up: '+y'`, `forward`, `handedness: 'right'`, `unit: 'meter'`). Posições (`centerOfMass`, `axlePositionMeters`) usam o **mesmo quadro dos pivôs depois do `finalize`**: origem por `base.pivotMode` e frente por `base.forwardAxis`. `axlePositionMeters` é a distância com sinal ao longo de `metadata.axes.forward`. A ordem da inércia é a do consumidor: `pitch` (em torno do eixo lateral), `yaw` (vertical), `roll` (longitudinal).
- **Unidades:** SI (metro, quilograma, segundo, newton, watt). Exceções declaradas no nome: ângulos em graus (`…Degrees`), curso, vão e convergência em milímetros (`…Millimeters`, como no dossiê), rotação em `…RevolutionsPerMinute`, frequência em hertz. Razões (`…Fraction`, `…Ratio`, `…Coefficient`) não têm unidade. Toda taxa é **por segundo**, nunca "por passo": o estúdio integra a 1/120 s e o drive-game a 1/240 s ([armadilha 12](research/referencias-fisica-externas.md#6-armadilhas-que-valem-para-a-nossa-fase-4)).
- **Pergunta fechada na Fase 4a (13/12/2026):** `VehiclePhysicsSummary` em `metadata.physics` descreve sempre o carro em **escala 1** e sem motorista, independente de `base.scaleMultiplier` (`shortcut:` registrado em `src/model/assets/contract.ts`); a colisão continua vindo de `bounds`. `centerOfMassMeters` acompanha `pivotMode` e `forwardAxis` no `finalize`.

**Rigidez: taxa na roda × taxa de rodagem (resolvido em 12/12/2026)**

- A frequência que o usuário ajusta (`suspension.rideFrequencyHertz`) é a de **rodagem** (*ride rate*: mola e pneu em série). Daí `k = m·(2π·f)²`, com `m` a massa suspensa por roda, e `c = 2ζ·√(k·m)` com **a mesma** taxa. Usar a taxa da roda no amortecimento é erro conhecido de um dos repositórios avaliados ([referências externas, seção 3.3](research/referencias-fisica-externas.md)).
- O que o contrato carrega em `springRateNewtonsPerMeter` é a **taxa na roda** (*wheel rate*, medida na roda e não na mola). Entre as duas vale `1/kr = 1/kw + 1/kt`, com `kt` a rigidez vertical do pneu. **Não há fonte para `kt`**; na v1 `kw = kr` (atalho registrado na ficha da [suspensão](vehicles/modules/suspension.md#valores-derivados)).
- A taxa da mola real é `springRate = wheelRate / motionRatio²`. Só documental: o jogo não modela a alavanca.

**Quem fornece cada entrada.** A derivação **não lê chave de família** (ADR-01): o vão visual (`archGapMillimeters`) e o vão livre chegam da família como entrada de `derivePhysics`.

## 2. Fases

Cada fase termina com `npm test` e `npm run build` verdes e docs no mesmo trabalho.

### Fase 0 — Decisões, fichas e conflito de dados (sem código de runtime)

- ✅ 12/12/2026 — Mantenedor respondeu a pergunta do ADR-21: **caminho A** (arcade derivado, sem biblioteca). O caminho B só volta por ADR novo.
- ✅ 12/12/2026 — Conflito de rigidez do dossiê (seção 3.5) resolvido: a rigidez deriva da **frequência de rodagem** (seção 1.2); o curso serve só para os limites de jounce e rebound e para o vão de arco.
- ✅ 12/12/2026 — Conferência do layout motriz: **não existe no código** (o motor fica sempre na frente e o `EngineBaySocket` só existe na frente). Decisão: duas chaves do `powertrain` (`enginePosition`, `drivenAxles`), seção 1.1.
- Fichas escritas em 12/12/2026: [chassis](vehicles/modules/chassis.md) e [suspension](vehicles/modules/suspension.md) (novas), [powertrain](vehicles/modules/powertrain.md) e [wheel-set](vehicles/modules/wheel-set.md) (atualizadas). Revisadas pelo Verificador de docs e pelo Revisor de contratos em 12/12/2026 (16 achados, todos aplicados).
- **Aceite:** fichas completas; **lacunas 1–11** listadas com dono na [seção 6 do dossiê](research/fisica-veicular.md#6-lacunas-que-bloqueiam-números-de-verdade); ADR-21 com resposta do mantenedor (feito).

### Fase 1 — Massa, CG e distribuição

- ✅ **Implementada em 12/12/2026** (`generatorVersion` 17; `chassis` v1; `powertrain` v5). Código: `src/model/physics/mass.ts` (derivação pura), `src/model/families/ground/car/physics.ts` (classes de massa e aviso), `src/model/modules/chassis.ts` e `powertrain.ts`. Testes: `tests/physics-mass.test.ts` e `tests/chassis-powertrain.test.ts`; os totais da suíte completa estão no [CHANGELOG](../CHANGELOG.md).
- **Fator de estrutura (`STRUCTURE_MASS_FACTOR`, `design-range`):** tabela preenchida em 13/12/2026 (`unibody` 1, `body-on-frame` 1,12, `space-frame` 0,90, `carbon-monocoque` 0,78, `skateboard` 0,96); os testes de estrutura em `tests/physics-mass.test.ts` foram destravados e passam.
- **Achado corrigido na revisão:** `car.eletrico-urbano` (1.420 kg) e `car.picape-trabalho` (1.269 kg) caíam fora da faixa provisória da classe. O erro era da faixa: as faixas viraram hatch urbano 850–1.550 kg (citadinos elétricos reais, 1,3–1,55 t) e picape 1.050–2.700 kg (picape compacta, 1,1–1,25 t), ainda `design-range`. Todos os presets cabem na classe. Ao trazer a `main` (PR #5, 13/12/2026), o Mini clássico (sedã de 3,05 m) pedia mais um ajuste: sedã com menos de 4 m pesa como Hatch urbano, e o piso dessa classe desce para 550 kg ([chassis](vehicles/modules/chassis.md#valores-derivados)).
- **Normalização (decisão local, padrão do ADR-11):** num elétrico a posição do motor fica em `front`; ao sair do elétrico o skate vira monobloco. Sem isso, trocar Elétrico → Combustão travava a edição num controle oculto.
- `src/model/physics/mass.ts`: `deriveMass({ ... })` e `deriveCenterOfMass({ ... })`, puros, com **objeto nomeado** (dimensões, estrutura, trim de massa, tipo do motor, `enginePosition`, `drivenAxles`; a classe do motor refina a massa na Fase 3).
- **`powertrain` v5 entra nesta fase** (a v4 saiu no PR #4, com o tubo do escapamento): `enginePosition` e `drivenAxles`, com bump do módulo, bump do `generatorVersion` de `ground.car` e testes de isolamento. `outputClass` e `gearingProfile` ficam para a v6, na Fase 3.
- A distribuição dianteira/traseira vem da **tabela indexada pelo par** (`enginePosition`, `drivenAxles`): cinco células com fonte no dossiê ✅, o resto ⚠️ (ficha do [chassis](vehicles/modules/chassis.md#valores-derivados)). Altura do CG por classe ⚠️ (lacuna 2).
- Aviso `CAR_MASS_OUT_OF_CLASS` quando a massa derivada ficar fora da faixa da classe.
- **Achado (lacuna 2):** a altura do CG de SUV e picape passa de 0,58 m, o teto da faixa provisória do dossiê: 0,653 m no `car.suv-urbano` e 0,634 m e 0,711 m nas duas picapes. A fração da altura por classe segue `design-range` até haver fonte.
- **Aceite:** `tests/physics-mass.test.ts` — determinismo; soma por eixo = massa total; FF > 60% na frente, RR < 40%; EV dual-motor ≈ 50/50. **Atendido** (FF acima de 60% na frente, RR elétrico abaixo de 40%, EV integral entre 48% e 52% na frente); os 29 presets cabem na faixa da própria classe, sem exceção.

### Fase 2 — Suspensão e direção

- ✅ **Implementada em 12/12/2026** (`generatorVersion` 18; `suspension` v1; `wheel-set` segue na v7). Código: `src/model/modules/suspension.ts` (schema com 5 chaves no grupo provisório `powertrain`), `src/model/physics/suspension.ts` (`deriveSuspension`, `deriveAckermannOuterSteerDegrees`, `deriveVisualJounceMillimeters`), `src/model/families/ground/car/physics.ts` (`deriveCarSuspension`, `suspensionArchClashWarning`) e `CAR_MAX_STEER_DEGREES` em `src/model/families/ground/car/layout.ts`.
- `deriveSuspension({ ... })`: `k = m·(2πf)²`, `c = 2ζ√(kr·m)` com a **mesma** taxa, `δ = g/(2πf)²` (`g = 9,81`), curso físico (65 % jounce / 35 % rebound do ponto médio da classe), curso visual limitado a `vão + 10 − 5 mm`, ângulos por classe, trilha mecânica `r·tan(caster)` e Ackermann 100 % (`cot δext − cot δint = bitola/entre-eixos`; 0 → 0).
- **Vão de arco e aviso `CAR_SUSPENSION_ARCH_CLASH`:** a constante morta `ARCH_CLEARANCE_METERS` foi removida de `layout.ts`. O aviso confere se `car.archClearanceMm` atinge o mínimo do vão de projeto da classe (`sport` 20, `hatch-sedan` 30, `suv` 40, `pickup` 40 mm); nenhum preset dispara e o golden de geometria não mudou.
- > **Lacuna 11 decidida (12/12/2026):** opção **(b)** implementada (curso visual limitado à folga e curso físico separado). Conta completa e decisão na [ficha da suspensão](vehicles/modules/suspension.md#lacunas-registradas).
- > **Lacuna 6 (12/12/2026), aberta e sem bloquear:** frequência de rodagem e ζ seguem `design-range` (1,5 Hz e 0,31) por decisão do mantenedor; buscar fonte externa depois, sem mudar o contrato.
- **Fonte única de esterço máximo:** as três constantes anteriores (34° em `drive-motion.ts`, 35° em `drive-physics.ts`, 35° em `sockets.ts`) deram lugar a `CAR_MAX_STEER_DEGREES = 35` em `layout.ts`; o `AxleSocket.maxSteerDegrees` (mantém o nome, vale como esterço interno) preenche os limites do pivô `wheel.<eixo>.<lado>.steer`, e `drive-physics.ts` (`driveBodyOf`) e `animation.ts`/`drive-motion.ts` leem diretamente esses limites.
- **Aceite:** `tests/physics-suspension.test.ts` — assentamento `δ = m·g/k` (1 %); Ackermann 35° → 26,0° (bitola 1,55 / entre-eixos 2,48; ±0,05°) e 0 → 0; amortecimento com a mesma taxa; curso visual ≤ vão + 5; folga radial ≥ 10 mm (N11) e zero erros em N12; `CAR_SUSPENSION_ARCH_CLASH`; uma fonte só de esterço máximo; isolamento; comandos e 200 sementes válidas. **Atendido.**

### Fase 3 — Pneu, motor e dinamômetro headless

- ✅ **Implementada em 13/12/2026** (`generatorVersion` 19; `powertrain` v6; `wheel-set` segue na v7, sem bump). Código: `src/model/modules/powertrain.ts` (`powertrain.outputClass` e `powertrain.gearingProfile`, cards só-ícone, `affects: 'metadata'`), `src/model/physics/tire.ts` (`deriveTire`, μ e Crr por `treadPattern`), `src/model/physics/engine.ts` (`deriveEngine`, `deriveGearing`), `src/model/physics/dyno.ts` (`runDynoPull`, `simulateStraightLineRun`), `src/model/physics/mass.ts` (deslocamento de massa por classe) e `src/model/families/ground/car/drivetrain.ts` (`deriveCarDrivetrain`, com o CdA provisório de 0,67 m²). Testes: `tests/physics-powertrain.test.ts` e `tests/dyno.test.ts`; os totais da suíte estão no [CHANGELOG](../CHANGELOG.md).
- `deriveTire({ treadPattern, tireRadiusMeters })` com μ e Crr `design-range` por `wheels.treadPattern` (lacuna 3); `deriveEngine({ ... })` com curva de quatro pontos (combustão) ou torque constante + potência constante (elétrico); `deriveGearing({ ... })` com cinco relações por `gearingProfile` (lacunas 4 e 5). Todas as tabelas, as curvas e as medições estão na [ficha do powertrain](vehicles/modules/powertrain.md#tabelas-e-dinamômetro-v6).
- Tudo marcado com procedência: tabela = `design-range`, conta = `derived`. Nenhum valor entra como "dossiê" sem fonte.
- **Dinamômetro headless (nasce aqui, em `src/model/physics/dyno.ts`):** `runDynoPull` (curva de torque e potência, no motor e na roda) e `simulateStraightLineRun` (0–100 km/h, 400 m, velocidade no fim dos 400 m, velocidade máxima). Funções puras, determinísticas, sem DOM nem Three.js, passo fixo de 1/120 s. É o que a Fase 4 reaproveita no `stepDrive` e a Fase 5 mostra na sala 3D.
- **Massa por classe:** `OUTPUT_CLASS_MASS_OFFSET_KILOGRAMS` (−25 a +80 kg, `design-range`) entra em `deriveMass`; os presets ficam em `standard`, então a massa de nenhum muda.
- **Aceite:** `tests/physics-powertrain.test.ts` — `P = T·ω` coerente; EV: torque constante até a rotação-base e potência constante depois; relações monotônicas; `r_roda` do 205/55R16 = 0,316 m. **Atendido.** `tests/dyno.test.ts` — determinismo; efeito de marcha, estrutura, tração e piso; sanidade do carro padrão: velocidade máxima 160–230 km/h (**atendido**, 205,7) e 400 m do `performance` em 13–17 s (**atendido**, 13,43 s); 0–100 km/h em 8–14 s (**não atendido**: 6,92 s, ver abaixo).
- > **Decisão em aberto para o mantenedor (13/12/2026):** o 0–100 do carro padrão (`standard`/`medium`, hatch de 1.020 kg) mede **6,92 s**, abaixo da faixa de 8–14 s pedida. As tabelas **não foram mudadas para passar**; o teste fica como `todo`. Opções (a) acrescentar tempo de troca de marcha (cerca de 0,6 s no 0–100), (b) baixar a potência da classe `standard` (hoje 100 kW) ou (c) manter e ajustar a faixa de sanidade: 12 dos 29 presets (todos a combustão, de 1.269 kg para cima) já caem dentro dela. Números completos na ficha do powertrain.
- **Achado fora do escopo (13/12/2026) — corrigido na v20:** o aumento de `CAR_GENERATOR_VERSION` re-sorteia todos os `car.*`, e a semente `rand-35` do teste de randomização geral passava a gerar `GEOM_WINDING_MISMATCH` na moldura da porta (`glazing` v4). Corrigido na v20 (`glazing` v5: cosseno > 0,5 no recuo + guarda `hasFoldedFaces` nas molduras; `tests/glazing.test.ts`).

### Fase 4a — Fontes primárias, estimador de Cd, motorização por preset e `metadata.physics`

- ✅ **Implementada em 13/12/2026** (`generatorVersion` 20; módulos sem bump de versão).
- **Fontes primárias ([fontes](research/fisica-veicular.md#fontes)):** μ `street` 0,90 e Crr `street` 0,0085 (`dossie`); μ `slick` 1,50 (`dossie`); `all-terrain` (0,85 / 0,0095), `semi-slick` (1,05 / 0,0090) e Crr de `slick` (0,0080) recalibrados em `design-range`. Piso de massa do SUV baixado para 1.200 kg (`dossie`, VW T-Cross 1.252 kg) e do sedã para 1.100 kg (`design-range`). Frações de CG ajustadas às bandas p10–p90 medidas na NHTSA/SAE 1999-01-1336 (carros 0,511–0,561 m, SUV 0,600–0,752 m, picape 0,547–0,706 m; com tolerância ±15 mm onde uma fração atende presets nos extremos). Inércia de guinada `Iz = k·m·a·b` implementada em `src/model/physics/mass.ts` (`deriveYawInertia`, medianas NHTSA `1,095` carro, `1,055` SUV, `0,949` picape, `dossie`). Tabelas de motor com âncoras primárias a ±15 % viraram `dossie` (`economy`, `standard`, `performance`, `high-performance` a combustão e `standard` elétrico); `long` teve a relação final elevada de 3,00 para `3,60` para entrar no envelope primário (1ª total `12,96` em 12,7–19,8) e os três perfis passaram a `dossie`.
- **Estimador de Cd v1 (P1-3, dossiê D.2):** `src/model/physics/aero.ts` (puro) + `src/model/families/ground/car/aero.ts` (bases, deltas com regra de referência, curva do difusor, avisos `CAR_CD_OUT_OF_SCOPE` e `CAR_CD_HIGH`), substituindo o CdA fixo de 0,67 m² em `drivetrain.ts` (que fica só como fallback dos carros fora do escopo).
- **Motorização dos 29 presets:** cada preset ganhou `powertrain.*` coerente com seu carro real (`src/model/presets.ts`, `tests/preset-powertrain.test.ts`), liberando `mid` e `rear` na escolha manual de `ground.car` (`randomWeightsWhen` mantém `mid: 0, rear: 0` no sorteio). `car-geometry.json` permaneceu intacto.
- **Contrato (`metadata.physics`):** `VehiclePhysicsSummary` (`version: 1`) adicionado como campo opcional em `AssetMetadata` (`src/model/assets/contract.ts`, sem importar física nem famílias); preenchido por `deriveCarPhysicsSummary` via `assembly.ts` (`centerOfMassMeters` transformado para o referencial do ativo em escala 1). Ainda fora de `extras` do GLB e de comandos (Fase 5).

### Fase 4b — Integração na direção (`stepDrive`) (pendente)

- `DriveBody` (hoje `{ wheelbase, halfLength, halfWidth }`) **cresce** para carregar o `VehiclePhysicsSummary` de `metadata.physics`; `driveBodyOf(metadata)` o preenche.
- `stepDrive`: força na roda = `T·G·η/r`, limitada por `μ·N_motriz`; arrasto aerodinâmico `½ρv²CdA` com o `dragAreaSquareMeters` de `metadata.physics` (ou fallback 0,67 m²); transferência de carga longitudinal e lateral; subesterço/sobresterço sai do par (`enginePosition`, `drivenAxles`).
- `stepDrive` recebe cinco argumentos hoje: ao mudar, passa a receber **objeto nomeado**. `rideHeight` (altura do **terreno** sob os eixos) vira `groundHeightAt`, para não colidir com o vocabulário de suspensão (`groundHeight` já existe no arquivo: conferir o nome final).
- Inércia nos três eixos: a guinada (`Iz`) já está calibrada e exposta em `metadata.physics.yawInertiaKilogramSquareMeters` (Fase 4a).
- O carro de referência reproduz a sensação atual dentro de tolerância (`play.test.ts` verde).
- **Aceite:** `tests/drive-physics.test.ts` — FWD perde tração dianteira ao acelerar forte; RWD ganha; AWD vence os dois na largada; picape mais lenta que esportivo em 0–100; determinismo bit a bit. Verificação no navegador com SwiftShader; o **julgamento de sensação é do mantenedor em GPU real** (lacuna 10, pendência herdada do ADR-18).

### Fase 5 — Comandos, UI, exportação e visual

- Comandos: `physics.describe`, `physics.patch` (ou chaves nos comandos existentes) e `physics.dyno` (roda `runDynoPull` e `simulateStraightLineRun` da Fase 3 e devolve o resultado), cada um com teste de sucesso e de erro; UI como cliente.
- **Sala de dinamômetro 3D:** cena à parte, em que o carro gerado roda sobre rolos e a curva de torque e potência é desenhada ao vivo a partir de `runDynoPull`. A cena só desenha; toda conta vem do núcleo headless da Fase 3, e a sala chama `physics.dyno` como qualquer outro cliente. Referência visual: https://www.youtube.com/watch?v=E8wKh2PYsVE
- **Grupo de UI novo `chassis` ("Chassi e Suspensão")** em `ParameterGroupId` (hoje 11 grupos e nenhum de chassi): uma aba no painel Personalização, com cards. Só entra aqui; antes disso as chaves usam os grupos existentes.
- Contrato: `metadata.physics` (`VehiclePhysicsSummary` v1) entrou em `AssetMetadata` na Fase 4a; aqui entram os `extras` do GLB. O `EngineBaySocket` continua **fora** de `metadata.sockets` (não é `SocketKind`; a posição do motor vem de `powertrain.enginePosition`, não do socket).
- Exportação: `extras` do GLB com `vehiclecraft.physics` (determinístico), no formato que o drive-game lê.
- Visual opcional: roda sobe e desce com a suspensão (animação do ADR-18 pendente), camber visível.
- **Aceite:** teste de comando por comando; round-trip de receita; captura WebGL.

### Fase 6 — Fechamento

- ROADMAP, CHANGELOG, fichas; ADR-21 → `aceita` (com testes e capturas citados) **ou nova decisão por ADR se o caminho B voltar**; Verificador de docs passa.

## 3. Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| Massa/potência/μ sem fonte | Carro "estranho" por razão errada | Procedência por número; padrão ajustável; **lacunas 1–11 têm dono** (dossiê, seção 6) |
| Vão de arco por classe | O padrão de `car.archClearanceMm` continua **32 mm**; o golden só muda se o padrão por classe mudar presets | Fase 2 isolada, regravação intencional, nota no CHANGELOG; lacuna 11 (jounce × vão) tratada antes de ligar o aviso |
| Contrato de ativo ganha campo | Importação de receitas antigas | Campo **opcional**; `migrateRecipe` não precisa mudar; Revisor de contratos |
| Sensação de direção piora | Carro-padrão deixa de ser divertido | Calibração: o carro de referência reproduz o comportamento atual (Fase 4) |
| Escopo cresce para simulação | Prazo | ADR-21 fixa o limite arcade; Pacejka e multicorpo só por novo ADR |

### 3.1 Achados de código

Conferidos em 12/12/2026 no worktree desta branch (base `5365d54`). Cada um tem a fase que o resolve.

| # | Achado | Onde | Fase |
|---|---|---|---|
| 1 | **O vão de arco já é parâmetro:** `car.archClearanceMm`, inteiro 15–70, padrão 32, grupo `body`, `randomPolicy: 'fixed'`, sub-seed `ground.car:stance`; a descrição já dá faixas por classe. A constante morta `ARCH_CLEARANCE_METERS = 0.032` foi **removida na Fase 2** (`layout.ts`). `archRadius = tireRadius + archClearance` alimenta recorte do arco, para-choque, aero, interior e a casca da caixa de roda (`interior/floor-wells.ts`); na Fase 2 o curso visual fica separado do físico (lacuna 11, opção b). | `src/model/families/ground/car/schema.ts` · `…/layout.ts` | 2 ✅ |
| 2 | **`MAX_STEER` unificado na Fase 2:** antes havia 3 fontes (34° em `drive-motion.ts`, 35° em `drive-physics.ts`, `maxSteerDegrees: 35` no socket do carro); agora há uma só (`CAR_MAX_STEER_DEGREES = 35` em `layout.ts`), propagada pelos limites do pivô `wheel-steer` para `drive-physics.ts` e `animation.ts`/`drive-motion.ts`. Só o eixo dianteiro esterça. | `src/model/families/ground/car/layout.ts` · `src/generators/ground/car/sockets.ts` · `src/model/play/drive-physics.ts` · `src/generators/shared/drive-motion.ts` | 2 ✅ |
| 3 | **Direção arcade:** `DriveBody = { wheelbase, halfLength, halfWidth }`; `driveBodyOf(metadata)`; `stepDrive(state, input, body, walls, dt)` recebe cinco argumentos. `rideHeight(x, z, heading, wheelbase)` é a altura do **terreno**, nome que vai colidir com a suspensão. Passo fixo do estúdio: 1/120 s. | `src/model/play/drive-physics.ts:27-31`, `:93`, `:160`, `:56` | 4 |
| 4 | **Não existe layout motriz:** o motor fica sempre na frente. `EngineBaySocket { id, origin, width, length, height }` não é `SocketKind`, não aparece em `metadata.sockets` nem no GLB, e só existe na frente. Na Fase 4a, `powertrain.enginePosition` liberou `mid` e `rear` na escolha manual (sem mudar a malha; `EngineBaySocket` segue na frente). | `src/model/modules/powertrain.ts` (`EngineBaySocket`) · `src/generators/ground/car/sockets.ts` (`engineBay`) | 1 ✅, 4a ✅, 5 |
| 5 | **Estimador de Cd implementado na Fase 4a:** `src/model/physics/aero.ts` e `src/model/families/ground/car/aero.ts`, conforme D.2. | [dossiê D.2](research/dossie-pesquisa.md) · `docs/IMPLEMENTATION_PLAN.md:113` | 4a ✅ |
| 6 | **`AssetMetadata` ganhou `physics?: VehiclePhysicsSummary` na Fase 4a:** montado por `assembly.ts` via opções de `finalize`. Os `extras` do GLB ainda ficam para a Fase 5. | `src/model/assets/contract.ts` (`VehiclePhysicsSummary`) · `src/generators/shared/assembly.ts` · `src/export/glb.ts` | 4a ✅, 5 |

Linhas do `assembly.ts` e demais citações valem para a base `5365d54`; revalidar ao implementar se a `main` andou.

## 4. Papéis de subagente (AGENTS.md, máximo 2 em paralelo)

| Fase | Quem | Entrada |
|---|---|---|
| 0 | eu + mantenedor | este plano, dossiê |
| 1–3 | **Autor de módulo** (um por módulo) | FOUNDATION, ficha do módulo, skill `vehicle-module-authoring` (que manda carregar também `engineering-standards`) |
| 2, 4 | **Implementador de família** (`ground.car`) | AGENTS.md (inclui a seção "Padrão de engenharia"), ficha da família, `tests/car.test.ts` |
| antes de aceitar 1–3 | **Revisor de contratos** | diff + ADR-01/05 + FOUNDATION |
| 6 | **Verificador de docs** | diff + docs |

## 5. O que fica de fora

Dano e colisão com resposta de massa, câmbio manual e embreagem, diferencial, ESP/ABS, aerodinâmica com Cl, multicorpo, modelo de pneu Pacejka, físicas de outras famílias (moto, barco, avião). Qualquer um vira ADR próprio.
