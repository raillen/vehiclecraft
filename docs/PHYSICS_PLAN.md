# Plano — peso, suspensão, tração e motor por carro

Estado: **concluído (Fases 1–6 implementadas em 12–13/12/2026) — caminho A (arcade derivado, sem biblioteca)** · Fase 0 em [fichas de módulo](vehicles/modules/README.md) · Base: [dossiê de física](research/fisica-veicular.md) · Decisão: [ADR-21](decisoes/adr-21-fisica-por-carro.md) (`aceita`) · Referências externas: [7 repositórios avaliados](research/referencias-fisica-externas.md) (o que reescrever em cada fase está na seção 4 de lá).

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
    visualJounceMillimeters: number; // curso na tela antes do pneu tocar o arco (ADR-29 inclina a carroceria até ele)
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

### Fase 4b — Integração na direção (`stepDrive`)

- ✅ **Implementada em 13/12/2026** (sem bump de `generatorVersion`: nenhuma malha, receita nem golden muda; `tests/golden/` intacto).
- **Código:** `src/model/play/drive-dynamics.ts` (constantes calibradas, `driveDynamicsFromPhysicsSummary`, tipos do passo), `src/model/play/drive-dynamics-step.ts` (`stepDriveDynamics`, puro e determinístico, sem DOM), `src/model/play/drive-physics.ts` (`stepDrive` agora recebe o objeto nomeado `StepDriveInput`; `DriveBody` ganhou `dynamics`; `DriveState` ganhou `yawRateRadiansPerSecond`, `gearIndex`, as duas acelerações do passo anterior e a telemetria `engineRevolutionsPerMinute`, `gripUtilization` e `slipping`, todas zeradas no caminho arcade), `src/rendering/viewport/viewport.ts` (único cliente) e `src/model/physics/dyno.ts` (exporta as funções de marcha e de torque que o dinamômetro já usava, para o `stepDrive` reaproveitá-las sem copiar). `rotating-mass.ts` ficou intocado: o `TODO(human)` seguia devolvendo `1` (fechado no [ADR-31](decisoes/adr-31-massa-girante.md), 15/12/2026).
- **Dois caminhos.** Carro sem `metadata.physics`, ou com resumo inválido, segue o arcade da 4a **bit a bit** (`driveDynamicsFromPhysicsSummary` nunca lança: devolve `null` e o `stepDrive` cai no legado). Conferido contra o código do commit `825e9a8`: 48.084 passos (400 s aleatórios mais a lombada), 0 divergências; `tests/play.test.ts` fixa o estado final de 400 s aleatórios (semente 7, tolerância 1e-9). O carro com física passa nos mesmos cenários de `play.test.ts` que o arcade (acelerar, frear e ré, espelhamento, freio de mão, parede, não sair do asfalto, lombada), com tetos próprios por carro.
- **Modelo (um passo de 1/120 s):**
  - **Estado no referencial do carro** (`u` à frente, `v` lateral, `r` guinada). O chamador recompõe a velocidade de mundo no rumo **antigo**, e é isso que gera os termos `v·r` e `u·r`; escrevê-los na dinâmica os contaria duas vezes.
  - **Longitudinal:** força na roda = `T·G·η/r` pela marcha automática (sobe no corte, como o dinamômetro; desce só quando a marcha de baixo puxa 5 % mais forte, para não oscilar), limitada pelo círculo de atrito; arrasto `½ρ·CdA·u·|u|` com o `dragAreaSquareMeters` de `metadata.physics`; rolamento `Crr·m·g`; freio-motor `0,15·T·G·η/r` ao soltar o pedal; `rotationalMassFactor` só com o motor conectado. Tração dianteira, traseira ou nas quatro rodas vem de `drivenAxles`; AWD reparte a força pelas cargas dinâmicas dos eixos.
  - **Cargas:** transferência longitudinal `ΔN = m·a·h/L` e lateral por lado, com a aceleração do **passo anterior** (para a força não depender de si mesma no passo explícito); altura do CG = `centerOfMassMeters[1] − minGroundContactY/escala`, medida 0,5391 m nos três `pivotMode`.
  - **Pneu:** bicicleta com elipse de atrito por roda (redesenhado na calibração sim-cade, abaixo). Fração lateral `sin(C·atan(B·α))` (fórmula mágica sem curvatura, `C = 1,3`, pico em `α_pico = 9°`); se `hypot(Fx/μN, fração lateral) > 1` as duas forças escalam juntas; forças dianteiras giradas pelo esterço.
  - **Freios:** demanda `0,95·μ·m·g`, viés 0,65 na frente com o excedente do eixo saturado indo para o outro (estilo EBD); freio de mão trava o eixo traseiro (demanda `0,85·μ·N_traseira`, rigidez lateral traseira reduzida) e alimenta `slipping`.
  - **Baixa velocidade:** abaixo de 1 m/s mistura com a cinemática (`r` relaxa para `u·tanδ/L` a 10/s; `v` decai a 9/s), porque o ângulo de deriva de um carro parado não existe.
  - **Esterço:** abaixo de 3 m/s o ângulo da roda segue a tecla na taxa do arcade (`STEER_RATE`, 2,5 rad/s) e no alcance de `steerRangeRadians`; de 3 a 8 m/s mistura com o volante assistido, que acima disso mira o ângulo de deriva de pico (calibração sim-cade, abaixo).
  - **Ré:** 3/7 da força da 1ª marcha e teto de 6 m/s (o corte deixa ~0,01 m/s de sobra, então chega a −6,01).
- **Constantes calibradas** (`design-range`; sem fonte primária, registradas na [lacuna 12](research/fisica-veicular.md#6-lacunas-que-bloqueiam-números-de-verdade)):

| Constante | Valor | Por quê |
|---|---|---|
| `TIRE_SLIP_ANGLE_AT_PEAK_RADIANS` | 9° (era 5°) | `dossie` desde a calibração sim-cade: faixa medida 9–11° (Stanford/Pacejka); os 5° só existiam para segurar o raio do arcade, papel que o volante assistido assumiu |
| `FULL_BRAKE_FRICTION_DEMAND_FRACTION` | 0,95 | com 1,0 a roda satura e não sobra aderência lateral; com 0,7 a frenagem passa de 48 m |
| `DEFAULT_BRAKE_FRONT_BIAS_RATIO` | 0,65 | não há `brake` em `VehiclePhysicsSummary` v1 (decisão Q3); com a redistribuição entre eixos o viés quase não muda a distância |
| `ENGINE_BRAKING_TORQUE_FRACTION` | 0,15 | sem fonte (nova lacuna 12); fração do torque de motor devolvida como freio ao soltar o pedal com `u > 0` |
| `HANDBRAKE_REAR_FORCE_FRACTION` / `…_CORNERING_STIFFNESS_FRACTION` | 0,85 / 1,6/9 | calibrado à mão: com o freio de mão a traseira desliza (`slipping`) em vez de só frear |
| `GEAR_DOWNSHIFT_FORCE_MARGIN_FRACTION` | 1,05 | histerese contra oscilação de marcha |
| `LOW_SPEED_YAW_RECOVERY_RATE_PER_SECOND` / `…_LATERAL_DAMPING_RATE_PER_SECOND` | 10 / 9 | mistura cinemática abaixo de 1 m/s |

- **Medições** (harness fora do repositório, mesmo código do `stepDrive`; "dino" é o dinamômetro da Fase 3, "passo" é o `stepDrive`; pneu `street`, μ 0,90, asfalto plano):

| Carro | 0–100 dino / passo | vmax dino / passo | Frenagem 100→0 | Raio a 10 km/h |
|---|---|---|---|---|
| `car.base` (hatch FWD) | 7,20 s / 7,20 s | 209,6 / 209,7 km/h | 44,6 m (grip máx. 1,00) | 4,15 m |
| `car.mini-classico` | 7,75 s / 7,75 s | 154,7 km/h | 44,5 m | 3,44 m |
| `car.picape-cabine-dupla` (AWD) | 8,17 s / 8,17 s | 184,4 km/h | 47,1 m | 4,94 m |
| `car.skyline-r34` (AWD) | 5,03 s / 5,03 s | 262,6 km/h | 44,9 m | 4,29 m |

  Medidas da Fase 4b, sem massa girante. Com o [ADR-31](decisoes/adr-31-massa-girante.md) (15/12/2026), o `car.base` faz 8,12 s no dinamômetro.

  - **Camada A (sensação):** ângulo da roda a 63 % do alcance a 60 km/h em **0,058 s** (faixa 0,052–0,078 s); raio a 30 km/h com meio esterço **12,01 m** contra o alvo de 10,81 m (±15 % de 10,81 = 9,19–12,43 m; passa pela margem estreita, ver achado (e)); raio a 10 km/h 4,15 m contra o alvo de 3,8 m ±10 % (3,42–4,18 m; o raio cinemático do eixo traseiro dá 3,72 m; +9 %, achado (f)); guinada final a 20 km/h 1,182 rad/s contra 1,306 do modelo cinemático (−9,5 %, dentro de ±25 %).
  - **Camada B (física):** 0–100 km/h **idêntico ao dinamômetro** nos quatro carros (±0,30 s); velocidade máxima dentro de ±5 % do dinamômetro; frenagem 100→0 em **40–48 m** nos quatro; raio mínimo em velocidade acima do limite `μ·g/u` (a 60 km/h: 37,15 m contra 31,5 m do limite; a 100 km/h: 104,41 m contra 87,4 m).
  - **Tração em μ 0,3** (carro com 65 % do peso na frente, 0–50 km/h): FWD 8,21 s, RWD 14,11 s, AWD 4,91 s. AWD vence.
  - **Picape × cupê:** diferença de 0–100 de pelo menos 1 s (8,17 contra 5,03 s).
  - **Determinismo:** mesma sequência de comandos, mesma saída em JSON (mesmo motor JS); fuzz de 400 s com 3 sementes em 4 carros termina finito, fora do asfalto 0 s, velocidade ≤ 80 m/s.
- **Achados e divergências em relação ao plano (13/12/2026):**
  - **(a)** A transferência lateral é por lado (`m·a·h/bitola · fração estática do eixo`, limitada a `N_eixo/2`), não `Δ/2` por roda.
  - **(b)** O ângulo da roda a 63 % do alcance a 60 km/h leva 0,058 s (faixa de aceite 0,052–0,078 s; o arcade dá ≈ 0,065 s); não investiguei a diferença de ~0,007 s. A guinada física, ao contrário da cinemática do arcade, responde depois do ângulo da roda (depende do ângulo de deriva).
  - **(c)** A guinada máxima a 30 km/h passa de `μ·g/u` (1,06 rad/s) no transiente; a Camada A de guinada é testada a 20 km/h.
  - **(d)** O viés 0,65 sozinho dá 50,7 m (fora de 40–48 m): entraram a redistribuição entre eixos e a demanda 0,95 (a especificação dizia 1,0, que dá 42,4 m mas sem aderência lateral ao frear).
  - **(e)** α_pico 5° é o limite da faixa 5–8°; com 6° o raio a 30 km/h chega a 12,43 m, exatamente no limite de +15 % e sem folga.
  - **(f)** O ponto integrado é o **CG** (a colisão e o render tratam (x, z) como o meio do carro), não o eixo traseiro do arcade: por isso o raio a 10 km/h é ~9 % maior (o raio cinemático do CG é ≈ 4,08 m).
  - **(g)** `previousLongitudinalAcceleration` guarda `du/dt` no referencial do carro (sem os termos `v·r`, que vêm da mudança de referencial).
  - **(h)** O aceite "RWD ganha" depende da distribuição de peso: com 65 % na frente o FWD larga melhor que o RWD em baixo μ; com 40 % na frente (f = 0,4) o RWD vence. AWD vence nos dois casos. O teste cobre as duas distribuições.
  - **(i)** `slipping` fica verdadeiro em curva normal porque a roda interna satura (a definição é por roda).
  - **(j)** A ré chega a −6,01 m/s (sobra do corte de força); os testes aceitam −6,1.
  - **(k)** A dinâmica trabalha em **escala 1** (decisão da 4a): `base.scaleMultiplier` só afeta o colisor.
  - **(l)** O julgamento de sensação em GPU real continua com o mantenedor (lacuna 10).
- **`shortcut:`** sem sensibilidade de carga do pneu (μ constante: o pneu não perde aderência com a carga); sem ABS e sem pedal analógico (freio é tudo ou nada, com demanda fixa); sem momento esquerda/direita (a demanda de cada eixo se divide por igual entre as duas rodas); o ponto integrado é o CG; escala 1; ré como 3/7 da força da 1ª marcha, sem marchas próprias. Trocar quando o jogo pedir simulação (lacuna 9, Pacejka, só por ADR novo).
- **Aceite reinterpretado:** a spec trocou "o carro de referência reproduz o arcade" por **duas camadas**: A (sensação do arcade preservada nos pontos medidos) e B (física real contra o dinamômetro). `tests/drive-physics.test.ts` (36 testes) cobre as duas, mais tração, entradas inválidas e estabilidade; `tests/play.test.ts` (28 testes) cobre o carro com e sem física e a regressão bit a bit do arcade. Mutações verificadas (sem freio-motor, α 6,5°, demanda de freio 0,7 fazem falhar os testes certos; viés 0,3 não falha nenhum, porque a redistribuição compensa).
- **Verificação no navegador:** Chrome headless com SwiftShader na porta 3060: HUD de 0 a 105 km/h, esterço dos dois lados, freio de mão e ré a 22 km/h; só o `404 /favicon.ico` no console. **Julgamento de sensação em GPU real segue do mantenedor.**
- **Arquivo `drive-dynamics-step.ts`:** 324 linhas, abaixo do limite brando de 350 do [CLEAN_CODE](CLEAN_CODE.md); os tipos do passo moram em `drive-dynamics.ts` para manter o passo curto.

### Fase 5 — Comandos, UI, exportação e visual (implementada em 13/12/2026) ✅

- **Comandos headless (`src/agent/commands.ts`):** `physics.describe` (sessão, `recipe` ou `presetId` sem aplicar, `includePerformance`), `physics.dyno` (`dyno-pull`, `zero-to-hundred`, `quarter-mile` sobre amostras determinísticas `simulateStraightLineRunWithSamples` / `clipSamplesToMark` em `src/model/physics/dyno.ts`, rejeitando `presetId`), `family.describe` com `recommendedRange?` (`recommendedRangesFor` em `ground/car/physics.ts`) nas 3 chaves de chassi/suspensão, e `session.setViewport` com `dynoMode` mutuamente exclusivo com `playMode` (`src/model/settings.ts`). As edições usam `recipe.patch` já existente (não foi criado `physics.patch` separado).
- **Grupo `chassis` e aba Chassi (`parameter-schema.ts`, `inspector.ts`, `studio-search.ts`):** grupo novo `chassis` ("Chassi e Suspensão") reunindo `chassis.*`, `suspension.*`, `powertrain.enginePosition` e `powertrain.drivenAxles` na 6ª aba (`Chassi`), com trilho de faixa recomendada + aviso âmbar não-bloqueante, leituras derivadas e avisos clicáveis (`CAR_MASS_OUT_OF_CLASS`, `CAR_SUSPENSION_ARCH_CLASH`).
- **Ficha técnica e Sala de dinamômetro 3D (`tech-sheet.ts`, `dyno-room.ts`, `dyno-chart.ts`, `dyno-scene.ts`, `viewport.ts`):** modal comparativo por preset com selos de procedência e linha de `Cd ± 0,02` (ou `CdA 0,67 m² (provisório)` fora de escopo); baia 3D com rolos nos eixos motrizes guiados por `wheelAngleRadians` e `rollerSpeedKilometersPerHour` (vibração visual derivada na cena, desligada por `prefers-reduced-motion`), gráfico SVG dual sondável por teclado e curva-fantasma só em sessão.
- **HUD do Dirigir (`drive-hud.ts`, `viewport.ts`):** velocidade, marcha (`n/total` ou `R`), barra de RPM com corte e aderência (`● firme` / `▲ perto do limite` / `■ patinando`) alimentados diretamente pelo `DriveState` da Fase 4b.
- **GLB (`src/export/glb.ts`):** grava `extras.vehiclecraft.physics` no nó raiz (omitido quando ausente no ativo), determinístico. `EngineBaySocket` segue fora de `metadata.sockets`.

### Fase 6 — Fechamento (13/12/2026) ✅

- Documentação (`README.md`, `ROADMAP.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `PHYSICS_PLAN.md`, fichas e dossiê de física) sincronizada; [ADR-21](decisoes/adr-21-fisica-por-carro.md) promovida a `aceita` com evidência de testes, build, verificador de links e captura em Chrome headless + SwiftShader. Pendências exclusivas do mantenedor permanecem abertas (`src/model/physics/rotating-mass.ts` `TODO(human)` e teste `todo` de 8–14 s em `tests/dyno.test.ts`, ambos fechados no ADR-31 em 15/12/2026, e julgamento subjetivo em GPU real — lacuna 10).
- **Pós-fechamento (13/12/2026), a pedido do mantenedor:** a sensação de derrapagem em excesso foi endereçada no código — o esterço passou a ser limitado pelo grip da superfície do eixo dianteiro (`STEER_GRIP_FRACTION` em `drive-physics.ts`, antes só o fade herdado do arcade pedia raios impossíveis a 60–100 km/h) e a pista ganhou superfícies por zona com fatores pesquisados ([dossiê](research/fisica-veicular.md#superfícies-da-pista--pesquisa-13122026), `surfaceAt` em `track.ts`, amostragem por eixo em `stepDrive` com injeção para testes). No mesmo lote a pista foi redesenhada como Interlagos (traçado do desenho de referência, ~20% mais larga, anéis de cascalho, cenário dos geradores FloraGen/PropCraft/PolyCraft — ver [CHANGELOG](../CHANGELOG.md)). A lacuna 10 fica **parcialmente** endereçada: os limites agora são físicos e medidos, mas o julgamento subjetivo ao volante continua com o mantenedor.
- **Calibração sim-cade (13/12/2026), a pedido do mantenedor ("direção bem próxima ao Forza Horizon 4"):** só a mecânica, sem nada do jogo. O teto `STEER_GRIP_FRACTION` saiu: limitava o ângulo da roda, mas deixava frear ou tirar o pé em curva rodar o carro, e a aceleração em curva ficava em 0,46 g.
  - **Pneu progressivo:** fórmula mágica sem curvatura (`C = 1,3`, pico em 9°); passado o pico, a força cai para ~0,89 do pico em vez de ficar plana.
  - **Elipse proporcional por roda:** a força longitudinal do eixo é dividida pela carga de cada roda; quando a soma passa do círculo, lateral e longitudinal escalam juntas (antes a longitudinal tinha prioridade e cortava a lateral).
  - **Assistências:** ABS (o freio por eixo cabe em `μN·max(0,3, √(1−f²))`, com repasse ao outro eixo), controle de tração (força motriz em `μN·max(0,2, √(1−f²))`) e ESC preditivo: deriva prevista em 0,3 s acima de 8° (pleno em 14°), crescendo e **para fora da guinada**; momento `Iz·8·β̇` até o grip dianteiro, com o arrasto da roda freada. Deriva do lado da guinada é a geometria de uma curva lenta fechada, não pião; sem esse filtro o ESC empurrava a guinada para dentro como catraca e o carro de tração dianteira rodava a 20 km/h.
  - **Volante assistido:** acima de 8 m/s a roda mira `atan2(v + a·a_y/u, u) + tecla·α_pico·(1 − sobre-esterço)`. Usa a guinada da **trajetória** (`a_y/u`), não a medida, porque mirar a medida anulava o amortecimento de guinada do pneu dianteiro e virava pêndulo. A parcela de sobre-esterço vai de 0 a 1 quando a traseira passa de 0,6 a 1,0 do pico (contraesterço automático); a taxa é `max(2,5/(1+(v/14)²), α_pico/0,2)`, e o retorno ao centro ou ao contraesterço é 3× mais rápido. Um passo que cruza o centro é dividido: até o zero na taxa de retorno, dali em diante na normal. Decidir só pelo sinal fazia o resíduo de 1e-15 rad de uma reta virar um lado mais rápido que o outro (`tests/play.test.ts`, "turns left and right, mirrored").
  - **Viés de estabilidade:** aderência lateral traseira ×1,08 (`design-range`), o leve subesterço no limite.
  - **HUD:** `slipping` e o "patinando" passam a valer acima de `SLIDING_GRIP_UTILIZATION = 1,1` (pneu 10 % além do pico); uma curva limpa no pico mede 1,00–1,05 e mostra "perto do limite".

| Constante | Valor | Procedência |
|---|---|---|
| `TIRE_SHAPE_FACTOR` | 1,3 | `dossie` (Pacejka, carro de passeio) |
| `REAR_LATERAL_GRIP_FACTOR` | 1,08 | `design-range` |
| `ANTILOCK_MINIMUM_BRAKE_SHARE` / `TRACTION_CONTROL_MINIMUM_DRIVE_SHARE` | 0,3 / 0,2 | `design-range` |
| `STABILITY_CONTROL_START_SIDESLIP_RADIANS` / `…_FULL_…` | 8° / 14° | `design-range` |
| `STABILITY_CONTROL_LOOKAHEAD_SECONDS` / `…_RATE_PER_SECOND` / `…_MINIMUM_SPEED_…` | 0,3 s / 8 / 5 m/s | `design-range` |
| `STEER_ASSIST_START_SPEED` / `…_FULL_SPEED` / `…_RAMP_SECONDS` / `…_UNWIND_RATE_FACTOR` | 3 m/s / 8 m/s / 0,2 s / 3 | `design-range` |
| `STEER_ASSIST_REAR_SLIP_START_SHARE` / `…_END_SHARE` | 0,6 / 1,0 | `design-range` |
| `STEER_ASSIST_YAW_USE_START_SHARE` / `…_END_SHARE` | 0,7 / 1,0 de `r·u/μg` | `design-range` ([ADR-24](decisoes/adr-24-freia-e-vira.md)) |
| `STEER_ASSIST_SIDESLIP_START_RADIANS` / `…_END_…` | 10° / 18° | `design-range` ([ADR-24](decisoes/adr-24-freia-e-vira.md)) |
| `ANTILOCK_MINIMUM_REAR_BRAKE_SHARE` | 0,1 | `design-range` ([ADR-24](decisoes/adr-24-freia-e-vira.md)) |
| `SLIDING_GRIP_UTILIZATION` | 1,1 | `design-range` |

  - **Medido** (teclas binárias, asfalto; padrão FWD / `car.evo-sedan` AWD / `car.fusca` RWD): deriva máxima com acelerador cheio em curva a 80 km/h 4,9° / 2,4° / 3,6° a 0,92 / 0,88 / 0,90 g; tirando o pé 6,9° / 6,8° / 7,2°; freando em curva a 100 km/h 16,6° / 11,3° / 12,5°, ainda virando 42° / 49° / 55°; slalom a 80 km/h 6,0° / 6,3° / 7,1°; freio de mão a 60 km/h 23,6° / 22,1° / 31,3° e reto de novo em ~1 s após soltar. Antes (commit `10e0b0a`), frear em curva e largar virando rodavam os três tipos de tração.
  - **Frear e virar ([ADR-24](decisoes/adr-24-freia-e-vira.md), 14/12/2026):** o contraesterço automático travava a guinada no trail braking. A rotação mais lenta caía para −0,05 a 0,38 do limite do pneu, e o ESC somava arrasto ao freio do ABS (até 1,3 g com μ 0,9). Agora a parcela de sobre-esterço só age com giro acima de 0,7–1,0 de `r·u/μg` ou deriva de 10–18°. Freando, o ESC passa o freio dianteiro da roda interna para a externa antes de somar arrasto, e o ABS traseiro mantém só 10 %. Freando em curva a 100 km/h, o carro gira 57° / 63° / 61°, com deriva de 19,9° / 13,6° / 9,0°. A rotação mínima fica em 0,33–0,66 do limite, com no máximo 0,80 g.
  - **Testes:** suíte "handling: assisted and recoverable on the keyboard" em `tests/drive-physics.test.ts` (6 manobras × 3 trações); a Camada A troca o teste de alcance por tempo de resposta (taxa do arcade parado, pico em ≤ 0,2 s a 60 e 120 km/h) e por "a mesma tecla faz curva mais aberta na grama"; o teste do limite do pneu passa a medir na velocidade que o carro de fato manteve (o FWD no limite não sustenta 60 km/h) e com o viés traseiro.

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
| 3 | **Direção arcade (resolvido na 4b: `stepDrive` recebe objeto nomeado e tem um caminho dinâmico; o arcade segue para carros sem `metadata.physics`):** `DriveBody = { wheelbase, halfLength, halfWidth }`; `driveBodyOf(metadata)`; `stepDrive(state, input, body, walls, dt)` recebe cinco argumentos. `rideHeight(x, z, heading, wheelbase)` é a altura do **terreno**, nome que vai colidir com a suspensão. Passo fixo do estúdio: 1/120 s. | `src/model/play/drive-physics.ts:27-31`, `:93`, `:160`, `:56` | 4 |
| 4 | **Não existe layout motriz:** o motor fica sempre na frente. `EngineBaySocket { id, origin, width, length, height }` não é `SocketKind`, não aparece em `metadata.sockets` nem no GLB, e só existe na frente. Na Fase 4a, `powertrain.enginePosition` liberou `mid` e `rear` na escolha manual (sem mudar a malha; `EngineBaySocket` segue na frente); na Fase 5 o contrato e a UI passaram a declarar esse atalho sem esconder as opções. | `src/model/modules/powertrain.ts` (`EngineBaySocket`) · `src/generators/ground/car/sockets.ts` (`engineBay`) | 1 ✅, 4a ✅, 5 ✅ |
| 5 | **Estimador de Cd implementado na Fase 4a:** `src/model/physics/aero.ts` e `src/model/families/ground/car/aero.ts`, conforme D.2. | [dossiê D.2](research/dossie-pesquisa.md) · `docs/IMPLEMENTATION_PLAN.md:113` | 4a ✅ |
| 6 | **`AssetMetadata` ganhou `physics?: VehiclePhysicsSummary` na Fase 4a e `extras.vehiclecraft.physics` no GLB na Fase 5:** montado por `assembly.ts` via opções de `finalize` e exportado no nó raiz em `src/export/glb.ts`. | `src/model/assets/contract.ts` (`VehiclePhysicsSummary`) · `src/generators/shared/assembly.ts` · `src/export/glb.ts` | 4a ✅, 5 ✅ |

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
